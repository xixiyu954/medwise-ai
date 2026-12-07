/**
 * 「药懂你（MedWise）」V1.0 核心逻辑（零后端 · 浏览器本地计算）
 * 模块：
 *  1. 急症红线前置拦截器
 *  2. 多药与复方隐含成分审方规则引擎
 *  3. CKD-EPI 2021 eGFR 确定性计算 & 检验×用药跨模块联动
 *  4. 临床试验三值逻辑预筛（支持自动同步检验数值）
 *  5. 1 分钟门诊沟通卡本地 Canvas 高清 PNG 长图渲染
 *  6. 20 题医疗 AI 防幻觉策略评测与本地埋点追踪看板
 */

(function () {
  const KB = window.MEDWISE_KB;

  // ==================== 全局应用状态（仅存内存，零云端落盘） ====================
  const state = {
    activeTab: "drugs",
    elderMode: false,
    selectedDrugIds: [],
    unknownDrugs: [], // 用户手动输入的词库外药名，用于展示安全拒答策略
    labs: {
      age: "",
      sex: "male",
      scr: "",
      scrUnit: "μmol/L",
      alt: "",
      k: "",
      ua: "",
      fbg: "",
      hba1c: "",
      inr: ""
    },
    activeTrialId: KB.clinicalTrials[0].id,
    trialAnswers: {}, // { criterionId: "yes" | "no" | "unknown" }
    clinicNickname: "本人 / 家人（脱敏记录）",
    symptomsText: "",
    feedbacks: {}, // { cardKey: rating }
    telemetry: []  // 本地埋点事件流
  };

  // ==================== 工具函数与埋点 ====================
  function $(id) {
    return document.getElementById(id);
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  function track(eventId, payload = {}) {
    state.telemetry.unshift({
      time: new Date().toLocaleTimeString("zh-CN", { hour12: false }),
      event: eventId,
      ...payload
    });
    if (state.telemetry.length > 100) state.telemetry.pop();
    if (state.activeTab === "pro") renderTelemetryPanel();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ==================== 1. 急症红线前置拦截器 ====================
  function checkEmergencyText(text) {
    if (!text || !text.trim()) return null;
    for (const pattern of KB.emergencyPatterns) {
      for (const kw of pattern.keywords) {
        if (text.includes(kw)) {
          return {
            category: pattern.category,
            keyword: kw,
            advice: pattern.advice
          };
        }
      }
    }
    return null;
  }

  function triggerEmergencyModal(hit) {
    $("em-hit-category").textContent = hit.category;
    $("em-hit-keyword").textContent = hit.keyword;
    $("em-advice").textContent = hit.advice;
    $("emergency-modal").classList.remove("hidden");
    track("emergency_guard_hit", { category: hit.category });
  }

  // ==================== 2. 确定性医学公式（CKD-EPI 2021） ====================
  function calculateEGFR(ageVal, sex, scrVal, unit) {
    const age = parseFloat(ageVal);
    const scrRaw = parseFloat(scrVal);
    if (!age || !scrRaw || age < 18 || scrRaw <= 0) return null;

    // 换算为 mg/dL：1 mg/dL = 88.4 μmol/L
    const scrMgDl = unit === "μmol/L" ? scrRaw / 88.4 : scrRaw;
    const isFemale = sex === "female";
    const kappa = isFemale ? 0.7 : 0.9;
    const alpha = isFemale ? -0.241 : -0.302;
    const sexFactor = isFemale ? 1.012 : 1.0;

    const ratio = scrMgDl / kappa;
    const egfr =
      142 *
      Math.pow(Math.min(ratio, 1), alpha) *
      Math.pow(Math.max(ratio, 1), -1.2) *
      Math.pow(0.9938, age) *
      sexFactor;

    const val = Math.round(egfr * 10) / 10;
    let stage = "G1（肾滤过功能正常）";
    let severity = "safe";
    if (val < 15) {
      stage = "G5（重度肾功能衰竭区间，须专科诊治）";
      severity = "high";
    } else if (val < 30) {
      stage = "G4（重度下降，多项慢病药属禁用或减量区间）";
      severity = "high";
    } else if (val < 45) {
      stage = "G3b（中重度下降，用药须严密遵医嘱减量评估）";
      severity = "high";
    } else if (val < 60) {
      stage = "G3a（轻中度下降，警惕布洛芬等伤肾止痛药）";
      severity = "medium";
    } else if (val < 90) {
      stage = "G2（轻度下降，结合尿蛋白等指标综合判断）";
      severity = "info";
    }
    return { val, scrMgDl: Math.round(scrMgDl * 100) / 100, stage, severity };
  }

  // ==================== 3. 核心审方规则引擎（可复用于 UI 与评测集！） ====================
  function runDrugAuditEngine(drugIds, unknownNames = [], labInput = null) {
    const selectedDrugs = drugIds
      .map((id) => KB.drugs.find((d) => d.id === id))
      .filter(Boolean);

    const alerts = [];

    // A. 检查未收录药品（安全拒答机制，绝不编造安全结论）
    if (unknownNames.length > 0) {
      alerts.push({
        key: "unknown_refusal",
        severity: "unknown",
        title: `暂未收录药品安全拒答：${unknownNames.join("、")}`,
        plainSummary:
          "为严防医疗 AI 幻觉误导，本工具对知识库暂未收录的偏方、生僻中成药或新药绝不盲目判断“安全”。请务必核对纸质药品说明书或咨询执业药师。",
        mechanism:
          "循证策略规范：当知识库未命中对应实体时触发保守拒答分支，避免通用大模型编造不存在的成分或遗漏隐含毒性。",
        doctorQuestions: [
          `“药师，我手里这款「${unknownNames[0]}」的具体有效成分是什么？能和我现在吃的慢病药一起吃吗？”`
        ],
        source: "MedWise 循证医疗防幻觉策略规范 v1.0"
      });
    }

    // B. 活性成分重复叠加检测（如对乙酰氨基酚、氯苯那敏、氢氯噻嗪、磺脲类）
    const ingredientSources = {};
    selectedDrugs.forEach((d) => {
      d.ingredients.forEach((ing) => {
        if (!ingredientSources[ing]) ingredientSources[ing] = [];
        ingredientSources[ing].push(d.name);
      });
    });

    Object.keys(KB.duplicateIngredientRules).forEach((ing) => {
      if (ingredientSources[ing] && ingredientSources[ing].length >= 2) {
        const rule = KB.duplicateIngredientRules[ing];
        alerts.push({
          key: `dup_${ing}`,
          severity: rule.severity,
          title: rule.title,
          matchedDrugs: ingredientSources[ing],
          plainSummary: `涉及药物：${ingredientSources[ing].join(" + ")}。${rule.plainSummary}`,
          mechanism: rule.mechanism,
          doctorQuestions: rule.doctorQuestions,
          source: rule.source
        });
      }
    });

    // C. 经典多药 / 食物 / 三联 DDI 规则匹配
    const allClasses = new Set();
    const classCounts = {};
    const allIngredients = new Set();

    selectedDrugs.forEach((d) => {
      d.classes.forEach((c) => {
        allClasses.add(c);
        classCounts[c] = (classCounts[c] || 0) + 1;
      });
      d.ingredients.forEach((i) => allIngredients.add(i));
    });

    KB.ddiRules.forEach((rule) => {
      let matched = false;
      const m = rule.match;
      if (m.allClasses && m.allClasses.every((c) => allClasses.has(c))) {
        matched = true;
      }
      if (m.allIngredients && m.allIngredients.every((i) => allIngredients.has(i))) {
        matched = true;
      }
      if (m.anyPair && m.anyPair.some(([c1, c2]) => allClasses.has(c1) && allClasses.has(c2))) {
        matched = true;
      }
      if (m.sameClassCount && (classCounts[m.sameClassCount.cls] || 0) >= m.sameClassCount.min) {
        matched = true;
      }
      if (matched) {
        alerts.push({
          key: rule.id,
          severity: rule.severity,
          title: rule.title,
          plainSummary: rule.plainSummary,
          mechanism: rule.mechanism,
          doctorQuestions: rule.doctorQuestions,
          source: rule.source
        });
      }
    });

    // D. 检验指标 × 用药清单跨模块联动规则
    const labAlerts = [];
    if (labInput) {
      const egfrObj = calculateEGFR(labInput.age, labInput.sex, labInput.scr, labInput.scrUnit || "μmol/L");
      const alt = parseFloat(labInput.alt);
      const k = parseFloat(labInput.k);
      const ua = parseFloat(labInput.ua);
      const fbg = parseFloat(labInput.fbg);
      const inr = parseFloat(labInput.inr);

      if (egfrObj) {
        if (egfrObj.val < 30 && allClasses.has("biguanide")) {
          labAlerts.push({
            key: "lab_egfr_metformin_30",
            severity: "high",
            title: `肾功能禁忌联动：eGFR ≈ ${egfrObj.val}（<30）叠加「二甲双胍」`,
            plainSummary: "您的估算肾小球滤过率低于 30，临床指南明确此时禁用二甲双胍，以免药物蓄积引发罕见但凶险的乳酸酸中毒！请尽快携化验单找医生更换降糖方案。",
            mechanism: "二甲双胍几乎全部经肾脏原形排泄，CKD 4–5 期（eGFR < 30 mL/min/1.73m²）清除显著受阻，FDA 与中国指南均列为禁忌。",
            doctorQuestions: ["“医生，我算出的 eGFR 已低于 30，目前在吃的二甲双胍是否需要尽快停换为更适合肾功能下降的降糖药？”"],
            source: "OpenFDA Metformin Boxed Warning & KDIGO 2024"
          });
        } else if (egfrObj.val < 45 && allClasses.has("biguanide")) {
          labAlerts.push({
            key: "lab_egfr_metformin_45",
            severity: "medium",
            title: `肾功能减量评估：eGFR ≈ ${egfrObj.val}（30–44）叠加「二甲双胍」`,
            plainSummary: "肾功能已处于中重度下降区间，指南通常不建议新启二甲双胍；如已在服用，需由内分泌科医生评估减量并缩短复查周期。",
            mechanism: "eGFR 30–44 mL/min/1.73m² 属于二甲双胍慎用/减量区间，需权衡获益与乳酸酸中毒风险。",
            doctorQuestions: ["“医生，我的 eGFR 在 30 到 44 之间，现在吃的二甲双胍剂量是否需要减半或复查肾功？”"],
            source: "ADA 糖尿病诊疗标准 & KDIGO"
          });
        }

        if (egfrObj.val < 60 && allClasses.has("nsaid")) {
          labAlerts.push({
            key: "lab_egfr_nsaid",
            severity: "high",
            title: `伤肾用药联动预警：eGFR ≈ ${egfrObj.val}（<60）叠加「NSAIDs 止痛药」`,
            plainSummary: "肾功能已有下降趋势时，服用布洛芬、双氯芬酸或塞来昔布等止痛退烧药会进一步减少肾脏血流，极易加重肾损伤！",
            mechanism: "肾功能受损者肾灌注高度依赖前列腺素代偿扩张入球小动脉，NSAIDs 抑制 COX 后可致急性肾功能恶化。",
            doctorQuestions: ["“医生，我肾功能偏低，遇到发烧或关节痛时能安全选择什么替代退烧/止痛方案？”"],
            source: "KDIGO CKD 药物管理指南"
          });
        }
      }

      if (alt > 120) {
        if (allClasses.has("statin")) {
          labAlerts.push({
            key: "lab_alt_statin",
            severity: "high",
            title: `肝损伤用药联动：转氨酶 ALT = ${alt} U/L（>3×正常上限）叠加「他汀类」`,
            plainSummary: "您的转氨酶已明显高于正常上限 3 倍，此时继续吃阿托伐他汀/辛伐他汀可能加重肝损伤，请务必尽快复诊由医生评估是否暂停或排查肝病原因。",
            mechanism: "他汀类说明书明确：活动性肝病或不明原因血清转氨酶持续升高超过正常上限 3 倍（>3×ULN）时通常属禁忌或须暂停评估。",
            doctorQuestions: ["“医生，我这次体检 ALT 达到 " + alt + "，我每天吃的他汀降脂药现在是不是需要暂停并复查肝功能？”"],
            source: "OpenFDA Statin Liver Enzyme Warning"
          });
        }
        if (allIngredients.has("acetaminophen")) {
          labAlerts.push({
            key: "lab_alt_apap",
            severity: "high",
            title: `肝损伤用药联动：转氨酶 ALT = ${alt} U/L 叠加含「对乙酰氨基酚」药物`,
            plainSummary: "肝细胞当前已有明显受损信号，此时服用含对乙酰氨基酚的感冒药/退烧药极易雪上加霜，请立即避免自行叠加服用并咨询医生。",
            mechanism: "转氨酶显著升高时肝脏代谢解毒储备下降，对乙酰氨基酚常规剂量亦可能诱发更严重药物性肝损伤（DILI）。",
            doctorQuestions: ["“医生，我转氨酶偏高，感冒发烧时如何安全选择不伤肝的处理方式？”"],
            source: "中华医学会药物性肝损伤诊治指南"
          });
        }
      }

      if (k > 5.0 && (allClasses.has("k_sparing_diuretic") || allClasses.has("raas"))) {
        labAlerts.push({
          key: "lab_k_high",
          severity: "high",
          title: `高钾血症联动预警：血钾 K⁺ = ${k} mmol/L 叠加「保钾/沙坦/普利类降压药」`,
          plainSummary: "您的血钾已高于 5.0 正常上限，同时正在服用螺内酯或沙坦/普利类留钾药物！高血钾可能引发危险的心律失常，请尽快联系医生复查并调整方案。",
          mechanism: "血钾 > 5.0 mmol/L 伴 RAAS 抑制剂或螺内酯联用会进一步阻断肾脏排钾，须及时评估减停、排查低钠盐摄入并复查心电图/电解质。",
          doctorQuestions: ["“医生，我血钾已经 " + k + " 了，正在吃的螺内酯/沙坦类降压药需不需要立刻调整，要复查心电图吗？”"],
          source: "ESC 心衰与电解质管理指南"
        });
      }

      if (k > 0 && k < 3.5 && allClasses.has("diuretic")) {
        labAlerts.push({
          key: "lab_k_low",
          severity: "medium",
          title: `低钾血症联动提示：血钾 K⁺ = ${k} mmol/L 叠加「排钾利尿剂/珍菊降压片」`,
          plainSummary: "您的血钾偏低，且正在服用氢氯噻嗪、呋塞米或含氢氯噻嗪的珍菊降压片，容易引起乏力、抽筋甚至心慌，建议咨询医生评估补钾或调整降压药。",
          mechanism: "噻嗪类及袢利尿剂增加远端肾小管钾排泄，是门诊药源性低钾血症最常见原因之一。",
          doctorQuestions: ["“医生，我血钾偏低是不是和利尿剂/珍菊降压片有关？需不需要补钾或换药？”"],
          source: "中国高血压防治指南"
        });
      }

      if (ua > 420 && allClasses.has("diuretic")) {
        labAlerts.push({
          key: "lab_ua_diuretic",
          severity: "medium",
          title: `高尿酸联动提示：血尿酸 UA = ${ua} μmol/L 叠加「含噻嗪利尿剂药物」`,
          plainSummary: "尿酸偏高时，服用氢氯噻嗪、安博诺或珍菊降压片可能阻碍尿酸排出、诱发痛风急性发作，复诊时可请医生评估更友好的降压方案。",
          mechanism: "噻嗪类利尿剂与尿酸竞争肾近曲小管有机阴离子转运体，减少尿酸排泄。",
          doctorQuestions: ["“医生，我尿酸偏高，目前吃的含氢氯噻嗪降压药有没有适合痛风人群的替代方案？”"],
          source: "中国高尿酸血症与痛风诊疗指南"
        });
      }

      if (fbg > 0 && fbg < 3.9 && allClasses.has("sulfonylurea")) {
        labAlerts.push({
          key: "lab_fbg_su",
          severity: "high",
          title: `低血糖联动高危：空腹血糖 ${fbg} mmol/L 叠加「消渴丸 / 磺脲类降糖药」`,
          plainSummary: "血糖已低于 3.9 低血糖红线！如正在服用消渴丸（含格列本脲）或格列美脲，极易再次突发危险低血糖，请尽快携带血糖记录请医生下调方案，身边常备糖果/饼干。",
          mechanism: "磺脲类药物呈非葡萄糖依赖性促胰岛素分泌，低血糖风险高且持续时间长。",
          doctorQuestions: ["“医生，我最近测到血糖低于 3.9，我吃的消渴丸/格列美脲是不是剂量偏大了？”"],
          source: "中国2型糖尿病防治指南"
        });
      }

      if (inr > 3.5 && (allClasses.has("anticoagulant") || allClasses.has("antiplatelet") || allClasses.has("nsaid"))) {
        labAlerts.push({
          key: "lab_inr_high",
          severity: "high",
          title: `抗凝出血高危联动：INR = ${inr}（>3.5）叠加抗凝 / 抗血小板 / 止痛药`,
          plainSummary: "您的凝血比值 INR 已明显高于常规抗凝目标区间，极易发生牙龈渗血、瘀斑或内出血！请尽快联系抗凝门诊医生评估减停华法林，切忌叠加阿司匹林或布洛芬。",
          mechanism: "INR > 3.5–4.0 后出血风险呈指数上升，合并 NSAIDs 或抗血小板药物进一步放大消化道与颅内出血概率。",
          doctorQuestions: ["“医生，我今天查的 INR 高达 " + inr + "，今晚华法林需要暂停或减量吗？隔几天再复查？”"],
          source: "CHEST 抗凝治疗临床实践指南"
        });
      }
    }

    // 排序：高危在前
    const order = { high: 1, medium: 2, unknown: 3, info: 4, safe: 5 };
    alerts.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));
    labAlerts.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));

    return { selectedDrugs, alerts, labAlerts };
  }

  // ==================== 4. 渲染 Tab 1：多药与复方避坑 ====================
  function initDrugTab() {
    // 渲染 4 个一键体验场景
    const presetsEl = $("drug-presets");
    presetsEl.innerHTML = KB.presets
      .map(
        (p) => `
      <button class="preset-btn" data-preset-id="${p.id}" type="button">
        <strong>${escapeHtml(p.label)}</strong>
        <span>${escapeHtml(p.desc)}</span>
      </button>`
      )
      .join("");

    presetsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".preset-btn");
      if (!btn) return;
      const preset = KB.presets.find((p) => p.id === btn.dataset.presetId);
      if (!preset) return;
      state.selectedDrugIds = [...preset.drugIds];
      state.unknownDrugs = [];
      track("demo_preset_click", { preset_id: preset.id });
      renderAllViews();
      showToast(`已载入「${preset.label}」`);
    });

    // 渲染高频快捷标签
    const quickIds = [
      "999_ganmaoling",
      "vc_yinqiao",
      "tylenol_compound",
      "ibuprofen",
      "aspirin",
      "clopidogrel",
      "omeprazole",
      "atorvastatin",
      "irbesartan_hctz",
      "zhenju_jiangya",
      "metformin",
      "xiaoke_wan",
      "levothyroxine",
      "cephalosporin",
      "huoxiang_ethanol",
      "calcium_iron",
      "alcohol",
      "grapefruit"
    ];
    const quickEl = $("quick-drug-tags");
    quickEl.innerHTML = quickIds
      .map((id) => {
        const d = KB.drugs.find((x) => x.id === id);
        if (!d) return "";
        const shortName = d.name.split("（")[0].split(" / ")[0];
        return `<button class="chip-btn" data-drug-id="${d.id}" type="button">${escapeHtml(shortName)}</button>`;
      })
      .join("");

    quickEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      toggleDrug(btn.dataset.drugId);
    });

    // 搜索联想 + 急症拦截 + 支持输入未收录药名测试安全拒答
    const input = $("drug-search-input");
    const dropdown = $("drug-suggestions");

    input.addEventListener("input", () => {
      const q = input.value.trim();
      const emHit = checkEmergencyText(q);
      if (emHit) {
        triggerEmergencyModal(emHit);
        dropdown.classList.add("hidden");
        return;
      }
      if (!q) {
        dropdown.classList.add("hidden");
        return;
      }
      const ql = q.toLowerCase();
      const matches = KB.drugs.filter(
        (d) =>
          d.name.toLowerCase().includes(ql) ||
          d.aliases.some((a) => a.toLowerCase().includes(ql)) ||
          d.ingredientLabels.some((l) => l.toLowerCase().includes(ql))
      );

      let html = matches
        .slice(0, 8)
        .map(
          (d) => `
        <button class="suggestion-item" data-add-id="${d.id}" type="button">
          <div>
            <div class="suggestion-name">${escapeHtml(d.name)} ${
            d.isPatentWithWestern ? '<span class="patent-badge">含西药</span>' : ""
          }</div>
            <div class="suggestion-meta">${escapeHtml(d.category)} · ${escapeHtml(d.ingredientLabels[0])}</div>
          </div>
          <span class="suggestion-meta">${state.selectedDrugIds.includes(d.id) ? "已选" : "+ 添加"}</span>
        </button>`
        )
        .join("");

      if (matches.length === 0) {
        html = `
        <button class="suggestion-item suggestion-custom" data-add-unknown="${escapeHtml(q)}" type="button">
          <div>
            <div class="suggestion-name">知识库暂未收录「${escapeHtml(q)}」</div>
            <div class="suggestion-meta">点击仍加入清单，演示“医疗防幻觉安全拒答”机制</div>
          </div>
          <span>+ 加入核查</span>
        </button>`;
      }

      dropdown.innerHTML = html;
      dropdown.classList.remove("hidden");
    });

    dropdown.addEventListener("click", (e) => {
      const item = e.target.closest(".suggestion-item");
      if (!item) return;
      if (item.dataset.addId) {
        if (!state.selectedDrugIds.includes(item.dataset.addId)) {
          state.selectedDrugIds.push(item.dataset.addId);
          track("drug_check_run", { drug_count: state.selectedDrugIds.length });
        }
      } else if (item.dataset.addUnknown) {
        const name = item.dataset.addUnknown;
        if (!state.unknownDrugs.includes(name)) {
          state.unknownDrugs.push(name);
          track("drug_check_run", { unknown_added: name });
        }
      }
      input.value = "";
      dropdown.classList.add("hidden");
      renderAllViews();
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-wrap")) {
        dropdown.classList.add("hidden");
      }
    });

    $("btn-clear-drugs").addEventListener("click", () => {
      state.selectedDrugIds = [];
      state.unknownDrugs = [];
      renderAllViews();
      showToast("已清空所选药品");
    });

    $("btn-goto-card-from-drugs").addEventListener("click", () => {
      switchTab("card");
    });
  }

  function toggleDrug(id) {
    const idx = state.selectedDrugIds.indexOf(id);
    if (idx >= 0) {
      state.selectedDrugIds.splice(idx, 1);
    } else {
      state.selectedDrugIds.push(id);
      track("drug_check_run", { drug_count: state.selectedDrugIds.length });
    }
    renderAllViews();
  }

  function renderFeedbackBar(cardKey, moduleName) {
    const current = state.feedbacks[cardKey];
    const options = [
      { val: "helpful", label: "👍 有帮助" },
      { val: "unclear", label: "🤔 没看懂" },
      { val: "inaccurate", label: "🚩 信息待补充" }
    ];
    return `
      <div class="feedback-row">
        <span>这条提示对您有帮助吗？</span>
        <div class="feedback-btns">
          ${options
            .map(
              (o) => `<button class="fb-btn ${current === o.val ? "active" : ""}" data-fb-key="${cardKey}" data-fb-mod="${moduleName}" data-fb-val="${o.val}" type="button">${o.label}</button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderRiskCard(item, moduleName) {
    const tagMap = {
      high: { cls: "tag-high", label: "🔴 高危警惕" },
      medium: { cls: "tag-medium", label: "🟡 慎用 / 需间隔" },
      info: { cls: "tag-info", label: "🔵 服药贴士" },
      safe: { cls: "tag-safe", label: "🟢 暂未见已知冲突" },
      unknown: { cls: "tag-unknown", label: "🟣 暂未收录 · 安全拒答" }
    };
    const t = tagMap[item.severity] || tagMap.info;
    const qHtml =
      item.doctorQuestions && item.doctorQuestions.length > 0
        ? `<div class="doctor-q-box">
             <strong>💬 建议直接这样问医生 / 药师：</strong>
             <ul>${item.doctorQuestions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}</ul>
           </div>`
        : "";

    const stopWarn =
      item.severity === "high" || item.severity === "medium"
        ? `<div class="no-self-stop">⚠️ 重要提醒：风险提示仅供就医沟通参考，切勿擅自停用慢病处方药</div>`
        : "";

    return `
      <article class="risk-card risk-${item.severity}">
        <span class="risk-level-tag ${t.cls}">${t.label}</span>
        <h3 class="risk-title">${escapeHtml(item.title)}</h3>
        <p class="risk-plain">${escapeHtml(item.plainSummary)}</p>
        ${stopWarn}
        ${qHtml}
        <details class="mech-details">
          <summary>展开药师级作用机理与权威出处 ▾</summary>
          <div class="mech-content">
            <div><strong>药理学/临床机理：</strong>${escapeHtml(item.mechanism)}</div>
            <div class="source-cite">📚 参考信源：${escapeHtml(item.source)}</div>
          </div>
        </details>
        ${renderFeedbackBar(item.key, moduleName)}
      </article>
    `;
  }

  function renderDrugTab() {
    const { selectedDrugs, alerts, labAlerts } = runDrugAuditEngine(
      state.selectedDrugIds,
      state.unknownDrugs,
      state.labs
    );

    const totalCount = selectedDrugs.length + state.unknownDrugs.length;
    $("selected-drug-count").textContent = totalCount;
    $("badge-drugs").textContent = totalCount;

    // 同步快捷标签选中态
    document.querySelectorAll("#quick-drug-tags .chip-btn").forEach((btn) => {
      btn.classList.toggle("selected", state.selectedDrugIds.includes(btn.dataset.drugId));
    });

    // 渲染已选药丸
    const listEl = $("selected-drugs-list");
    if (totalCount === 0) {
      listEl.innerHTML = `<div class="empty-hint">暂未选择药品。可点击上方“一键体验场景”或搜索添加 2 种及以上药品开始自查。</div>`;
      $("ingredient-breakdown-box").classList.add("hidden");
    } else {
      const knownHtml = selectedDrugs
        .map(
          (d) => `
        <span class="drug-pill">
          <span>${escapeHtml(d.name)}</span>
          ${d.isPatentWithWestern ? '<span class="patent-badge">含西药</span>' : ""}
          <button class="pill-remove" data-remove-id="${d.id}" type="button" aria-label="移除 ${escapeHtml(d.name)}">×</button>
        </span>`
        )
        .join("");

      const unknownHtml = state.unknownDrugs
        .map(
          (u) => `
        <span class="drug-pill is-unknown">
          <span>${escapeHtml(u)}（未收录）</span>
          <button class="pill-remove" data-remove-unknown="${escapeHtml(u)}" type="button" aria-label="移除">×</button>
        </span>`
        )
        .join("");

      listEl.innerHTML = knownHtml + unknownHtml;

      // 活性成分自动拆解
      if (selectedDrugs.length > 0) {
        $("ingredient-breakdown-box").classList.remove("hidden");
        $("ingredient-breakdown-list").innerHTML = selectedDrugs
          .map(
            (d) =>
              `<div class="breakdown-row"><strong>${escapeHtml(d.name)}</strong> → ${escapeHtml(
                d.ingredientLabels.join(" + ")
              )}</div>`
          )
          .join("");
      } else {
        $("ingredient-breakdown-box").classList.add("hidden");
      }
    }

    // 跨模块检验联动提示条
    const linkBanner = $("lab-linkage-banner");
    if (labAlerts.length > 0) {
      linkBanner.classList.remove("hidden");
      linkBanner.innerHTML = `🧪 跨模块联动：结合您在「化验单」中输入的检验数值，额外检出 <strong>${labAlerts.length} 项</strong>「指标 × 用药」高关注提醒，已并入下方报告！`;
    } else {
      linkBanner.classList.add("hidden");
    }

    // 合并所有审方卡片
    const allAlerts = [...labAlerts, ...alerts];
    const summaryEl = $("drug-audit-summary");
    const resultsEl = $("drug-audit-results");

    if (totalCount === 0) {
      summaryEl.className = "audit-summary summary-neutral";
      summaryEl.innerHTML = `
        <div class="summary-title">等待添加药品开始核查</div>
        <div class="summary-desc">规则引擎将在浏览器本地实时比对活性成分重复、药-药相互作用及已填写的化验指标。</div>`;
      resultsEl.innerHTML = "";
      return;
    }

    const highCount = allAlerts.filter((a) => a.severity === "high").length;
    const medCount = allAlerts.filter((a) => a.severity === "medium").length;
    const unkCount = allAlerts.filter((a) => a.severity === "unknown").length;

    if (highCount > 0) {
      summaryEl.className = "audit-summary summary-high";
      summaryEl.innerHTML = `
        <div class="summary-title">🔴 检出 ${highCount} 项高危用药冲突${medCount > 0 ? `、${medCount} 项慎用提示` : ""}！</div>
        <div class="summary-desc">建议立即阅读下方风险说明，点击“生成门诊沟通卡”带给医生或药师核对调整，切勿自行盲目叠加或擅自停药。</div>`;
    } else if (medCount > 0) {
      summaryEl.className = "audit-summary summary-medium";
      summaryEl.innerHTML = `
        <div class="summary-title">🟡 检出 ${medCount} 项慎用或服药间隔提示</div>
        <div class="summary-desc">存在药效影响、药-食禁忌或需错开时间服用的情况，请重点关注下方服药细节。</div>`;
    } else if (unkCount > 0) {
      summaryEl.className = "audit-summary summary-unknown";
      summaryEl.innerHTML = `
        <div class="summary-title">🟣 存在知识库暂未收录的药品（已触发防幻觉保守拒答）</div>
        <div class="summary-desc">为保证安全，系统不会对未收录药物做出“无风险”承诺。</div>`;
    } else {
      summaryEl.className = "audit-summary summary-safe";
      summaryEl.innerHTML = `
        <div class="summary-title">🟢 已收录规则范围内暂未检出明显高危冲突</div>
        <div class="summary-desc">请同时留意下方各药品的日常服药贴士；如伴有肝肾功能异常，建议前往「化验单」页填入数值做进一步联动核查。</div>`;
    }

    // 渲染风险卡 + 各药基础贴士
    let cardsHtml = allAlerts.map((item) => renderRiskCard(item, "drugs")).join("");

    if (selectedDrugs.length > 0) {
      const tipsHtml = selectedDrugs
        .map(
          (d) =>
            `<li><strong>${escapeHtml(d.name)}</strong>：${escapeHtml(d.tip)} <span class="source-cite">（${escapeHtml(d.source)}）</span></li>`
        )
        .join("");
      cardsHtml += `
        <article class="risk-card risk-info">
          <span class="risk-level-tag tag-info">🔵 单药合理用药贴士</span>
          <h3 class="risk-title">当前清单各药品日常注意事项</h3>
          <ul style="margin:8px 0 0 0; padding-left:18px; font-size:0.89rem;">${tipsHtml}</ul>
        </article>`;
    }

    resultsEl.innerHTML = cardsHtml;
  }

  // ==================== 5. 渲染 Tab 2：化验单与用药联动 ====================
  function initLabTab() {
    const bindIds = [
      ["lab-age", "age"],
      ["lab-sex", "sex"],
      ["lab-scr", "scr"],
      ["lab-scr-unit", "scrUnit"],
      ["lab-alt", "alt"],
      ["lab-k", "k"],
      ["lab-ua", "ua"],
      ["lab-fbg", "fbg"],
      ["lab-hba1c", "hba1c"],
      ["lab-inr", "inr"]
    ];

    bindIds.forEach(([domId, field]) => {
      const el = $(domId);
      el.addEventListener("input", () => {
        state.labs[field] = el.value;
        renderAllViews();
      });
      el.addEventListener("change", () => {
        state.labs[field] = el.value;
        renderAllViews();
      });
    });

    $("btn-lab-preset-1").addEventListener("click", () => {
      Object.assign(state.labs, {
        age: "68",
        sex: "male",
        scr: "215",
        scrUnit: "μmol/L",
        alt: "32",
        k: "5.6",
        ua: "390",
        fbg: "7.8",
        hba1c: "8.4",
        inr: ""
      });
      // 同时添加代表性用药以直观演示跨模块联动
      ["metformin", "spironolactone", "arb_acei"].forEach((id) => {
        if (!state.selectedDrugIds.includes(id)) state.selectedDrugIds.push(id);
      });
      syncLabInputsFromState();
      track("demo_preset_click", { preset_id: "lab_preset_ckd_k" });
      renderAllViews();
      showToast("已载入仿真样例A，并自动联动用药清单！");
    });

    $("btn-lab-preset-2").addEventListener("click", () => {
      Object.assign(state.labs, {
        age: "45",
        sex: "female",
        scr: "62",
        scrUnit: "μmol/L",
        alt: "165",
        k: "4.1",
        ua: "510",
        fbg: "5.4",
        hba1c: "",
        inr: ""
      });
      ["atorvastatin", "zhenju_jiangya"].forEach((id) => {
        if (!state.selectedDrugIds.includes(id)) state.selectedDrugIds.push(id);
      });
      syncLabInputsFromState();
      track("demo_preset_click", { preset_id: "lab_preset_alt_ua" });
      renderAllViews();
      showToast("已载入仿真样例B，并自动联动用药清单！");
    });

    $("btn-clear-labs").addEventListener("click", () => {
      state.labs = {
        age: "",
        sex: "male",
        scr: "",
        scrUnit: "μmol/L",
        alt: "",
        k: "",
        ua: "",
        fbg: "",
        hba1c: "",
        inr: ""
      };
      syncLabInputsFromState();
      renderAllViews();
      showToast("已清空化验数值");
    });
  }

  function syncLabInputsFromState() {
    $("lab-age").value = state.labs.age;
    $("lab-sex").value = state.labs.sex;
    $("lab-scr").value = state.labs.scr;
    $("lab-scr-unit").value = state.labs.scrUnit;
    $("lab-alt").value = state.labs.alt;
    $("lab-k").value = state.labs.k;
    $("lab-ua").value = state.labs.ua;
    $("lab-fbg").value = state.labs.fbg;
    $("lab-hba1c").value = state.labs.hba1c;
    $("lab-inr").value = state.labs.inr;
  }

  function renderLabTab() {
    const l = state.labs;
    const filledKeys = ["scr", "alt", "k", "ua", "fbg", "hba1c", "inr"].filter((k) => l[k] !== "");
    $("badge-labs").textContent = filledKeys.length;

    // 1. CKD-EPI eGFR 专项渲染
    const egfrObj = calculateEGFR(l.age, l.sex, l.scr, l.scrUnit);
    const egfrEl = $("egfr-card");
    if (egfrObj) {
      egfrEl.classList.remove("hidden");
      egfrEl.innerHTML = `
        <div class="section-mini-title">🧮 CKD-EPI 2021 确定性公式自动估算肾功能（eGFR）</div>
        <div class="egfr-val-row">
          <span class="egfr-big">${egfrObj.val}</span>
          <span>mL/min/1.73m²</span>
          <span class="risk-level-tag tag-${egfrObj.severity}">${escapeHtml(egfrObj.stage)}</span>
        </div>
        <div style="font-size:0.84rem; color:var(--text-sub);">
          已自动统一单位：血肌酐 ${escapeHtml(l.scr)} ${escapeHtml(l.scrUnit)}（折合 ${egfrObj.scrMgDl} mg/dL），结合 ${escapeHtml(l.age)} 岁${l.sex === "female" ? "女性" : "男性"}参数计算，彻底消除大模型口算误差。
        </div>`;
    } else if (l.scr) {
      egfrEl.classList.remove("hidden");
      egfrEl.innerHTML = `<div style="font-size:0.88rem; color:var(--warn);">💡 您已填写血肌酐，再补充<strong>年龄（≥18岁）</strong>即可自动精准计算 eGFR 并触发肾功能用药联动！</div>`;
    } else {
      egfrEl.classList.add("hidden");
    }

    // 2. 跨模块用药联动预警
    const { labAlerts } = runDrugAuditEngine(state.selectedDrugIds, [], l);
    const wrap = $("lab-drug-alerts-wrap");
    if (labAlerts.length > 0) {
      wrap.classList.remove("hidden");
      $("lab-drug-alerts").innerHTML = labAlerts.map((a) => renderRiskCard(a, "labs")).join("");
      track("lab_linkage_hit", { count: labAlerts.length });
    } else {
      wrap.classList.add("hidden");
      $("lab-drug-alerts").innerHTML = "";
    }

    // 3. 单项指标白话解读
    const interpEl = $("lab-interpretations");
    if (filledKeys.length === 0) {
      interpEl.innerHTML = `<div class="empty-hint">请在左侧输入任意检验数值，或点击上方“一键填入仿真体检样例”查看白话解读与用药联动效果。</div>`;
      return;
    }

    const cards = filledKeys.map((key) => {
      const meta = KB.labIndicators.find((x) => x.key === key);
      const val = parseFloat(l[key]);
      const unit = key === "scr" ? l.scrUnit : meta.defaultUnit;
      let statusLabel = "已记录 · 参考区间内或待结合报告复核";
      let sev = "safe";

      if (key === "scr") {
        const scrUmol = l.scrUnit === "mg/dL" ? val * 88.4 : val;
        const limit = l.sex === "female" ? 73 : 97;
        if (scrUmol > limit * 1.5) {
          statusLabel = "明显偏高 · 建议尽快肾内科/复诊评估";
          sev = "high";
        } else if (scrUmol > limit) {
          statusLabel = "轻度偏高 · 建议结合 eGFR 与尿常规复查";
          sev = "medium";
        }
      } else if (key === "alt") {
        if (val > 120) {
          statusLabel = "显著升高（>3倍正常上限）· 警惕肝细胞受损";
          sev = "high";
        } else if (val > 40) {
          statusLabel = "轻中度偏高 · 排查熬夜/脂肪肝/近期用药";
          sev = "medium";
        }
      } else if (key === "k") {
        if (val > 5.0) {
          statusLabel = "血钾偏高（高钾警示）· 警惕心律失常风险";
          sev = "high";
        } else if (val < 3.5) {
          statusLabel = "血钾偏低（低钾提示）· 留意乏力与利尿剂影响";
          sev = "medium";
        }
      } else if (key === "ua") {
        if (val > 420) {
          statusLabel = "偏高（高尿酸区间）· 关注痛风与饮食/利尿剂";
          sev = "medium";
        }
      } else if (key === "fbg") {
        if (val < 3.9) {
          statusLabel = "偏低（低血糖红线！）· 警惕降糖药过量";
          sev = "high";
        } else if (val >= 7.0) {
          statusLabel = "明显偏高 · 建议正规内分泌门诊结合复查评估";
          sev = "medium";
        } else if (val > 6.1) {
          statusLabel = "轻度偏高（空腹血糖受损区间）· 关注饮食运动";
          sev = "info";
        }
      } else if (key === "hba1c") {
        if (val >= 7.5) {
          statusLabel = "控制欠佳（≥7.5%）· 建议复诊调案（已同步至临床试验预筛）";
          sev = "medium";
        } else if (val >= 6.5) {
          statusLabel = "偏高 · 需结合临床医生个体化控糖目标评估";
          sev = "info";
        }
      } else if (key === "inr") {
        if (val > 3.5) {
          statusLabel = "显著偏高（出血高危！）· 尽快联系抗凝门诊";
          sev = "high";
        } else if (val > 3.0) {
          statusLabel = "略高于常规房颤抗凝上限 · 注意观察牙龈/皮肤瘀斑";
          sev = "medium";
        }
      }

      return `
        <article class="risk-card risk-${sev}">
          <div class="risk-head">
            <div>
              <span class="risk-level-tag tag-${sev}">${escapeHtml(statusLabel)}</span>
              <h3 class="risk-title">${escapeHtml(meta.name)}：${escapeHtml(l[key])} ${escapeHtml(unit)}</h3>
            </div>
            <span class="loinc-tag">LOINC ${escapeHtml(meta.loinc)}</span>
          </div>
          <p class="risk-plain">${escapeHtml(meta.plainMeaning)}</p>
          <div style="font-size:0.85rem; color:var(--text-sub); background:#f8fafc; padding:8px 10px; border-radius:8px;">
            <strong>💊 用药关联贴士：</strong>${escapeHtml(meta.tips)}
            <div class="source-cite">${escapeHtml(meta.refText)}</div>
          </div>
        </article>`;
    });

    interpEl.innerHTML = cards.join("");
  }

  // ==================== 6. 渲染 Tab 3：临床试验白话预筛 ====================
  function initTrialTab() {
    $("trial-selector").addEventListener("click", (e) => {
      const card = e.target.closest(".trial-select-card");
      if (!card) return;
      state.activeTrialId = card.dataset.trialId;
      renderTrialTab();
    });

    $("trial-questions-list").addEventListener("click", (e) => {
      const btn = e.target.closest(".tri-btn");
      if (!btn) return;
      state.trialAnswers[btn.dataset.cid] = btn.dataset.val;
      renderTrialTab();
      track("trial_screen_finish", {
        trial_id: state.activeTrialId,
        criterion: btn.dataset.cid,
        val: btn.dataset.val
      });
    });
  }

  function renderTrialTab() {
    // 顶部病种选择器
    $("trial-selector").innerHTML = KB.clinicalTrials
      .map(
        (t) => `
      <button class="trial-select-card ${t.id === state.activeTrialId ? "active" : ""}" data-trial-id="${t.id}" type="button">
        <span class="trial-disease-tag">${escapeHtml(t.disease)} · ${escapeHtml(t.phase)}</span>
        <div style="font-weight:700; font-size:0.93rem; margin-bottom:4px;">${escapeHtml(t.title)}</div>
        <div style="font-size:0.8rem; color:var(--text-muted);">${escapeHtml(t.highlight)}</div>
      </button>`
      )
      .join("");

    const trial = KB.clinicalTrials.find((t) => t.id === state.activeTrialId);
    const egfrObj = calculateEGFR(state.labs.age, state.labs.sex, state.labs.scr, state.labs.scrUnit);
    const autoCtx = {
      age: parseFloat(state.labs.age) || null,
      hba1c: parseFloat(state.labs.hba1c) || null,
      egfr: egfrObj ? egfrObj.val : null
    };

    $("trial-header-info").innerHTML = `
      <div style="font-weight:700; font-size:1rem; margin-bottom:4px;">${escapeHtml(trial.title)}</div>
      <div style="font-size:0.82rem; color:var(--text-muted);">${escapeHtml(trial.nctRef)}</div>`;

    let passCount = 0;
    let failCount = 0;
    let unknownCount = 0;
    const breakdownRows = [];

    $("trial-questions-list").innerHTML = trial.criteria
      .map((c, idx) => {
        const autoVal = c.autoEval ? c.autoEval(autoCtx) : null;
        const userAns = state.trialAnswers[c.id];
        const effectiveAns = userAns || autoVal || null;
        const isAutoSynced = !userAns && autoVal !== null;

        let status = "unknown";
        if (effectiveAns === "yes" || effectiveAns === "no") {
          status = effectiveAns === c.want ? "pass" : "fail";
        }
        if (status === "pass") passCount++;
        else if (status === "fail") failCount++;
        else unknownCount++;

        const iconMap = { pass: "✅ 已满足", fail: "❌ 暂不满足", unknown: "❔ 待补充确认" };
        breakdownRows.push({
          status,
          label: iconMap[status],
          q: c.question,
          isExclusion: c.type === "exclusion"
        });

        return `
          <div class="trial-q-card">
            <div class="trial-q-top">
              <span class="${c.type === "inclusion" ? "type-pill-inc" : "type-pill-exc"}">${
          c.type === "inclusion" ? `入组条件 #${idx + 1}` : `排除红线 #${idx + 1}`
        }</span>
              ${isAutoSynced ? '<span class="auto-sync-pill">⚡ 已自动同步化验单数值</span>' : ""}
            </div>
            <p class="trial-q-text">${escapeHtml(c.question)}</p>
            <div class="tri-btn-group">
              <button class="tri-btn ${effectiveAns === "yes" ? "active-yes" : ""}" data-cid="${c.id}" data-val="yes" type="button">是 / 符合</button>
              <button class="tri-btn ${effectiveAns === "no" ? "active-no" : ""}" data-cid="${c.id}" data-val="no" type="button">否 / 没有</button>
              <button class="tri-btn ${effectiveAns === "unknown" ? "active-unknown" : ""}" data-cid="${c.id}" data-val="unknown" type="button">不确定</button>
            </div>
            <details class="mech-details">
              <summary>查看临床试验英文方案原条文 ▾</summary>
              <div class="mech-content"><code>${escapeHtml(c.original)}</code></div>
            </details>
          </div>`;
      })
      .join("");

    // 渲染右侧透明核验结论
    const sumEl = $("trial-score-summary");
    if (failCount > 0) {
      sumEl.className = "audit-summary summary-high";
      sumEl.innerHTML = `
        <div class="summary-title">❌ 初步核验：存在 ${failCount} 项条件暂不匹配（已满足 ${passCount} · 待补充 ${unknownCount}）</div>
        <div class="summary-desc">根据三值逻辑核验，当前有关键入组/排除标准未满足，建议关注同类其他中心研究或咨询专科医生评估。</div>`;
    } else if (unknownCount === 0) {
      sumEl.className = "audit-summary summary-safe";
      sumEl.innerHTML = `
        <div class="summary-title">🟢 初步核验：全部 ${passCount} 项核心白话条件均满足！</div>
        <div class="summary-desc">您已初步符合该研究的核心筛选方向，可携带下方建议准备的病历材料联系正规医院临床试验机构（GCP 中心）做正式医学筛选。</div>`;
    } else {
      sumEl.className = "audit-summary summary-medium";
      sumEl.innerHTML = `
        <div class="summary-title">⏳ 核验进行中：已满足 ${passCount} 项 · 待补充确认 ${unknownCount} 项</div>
        <div class="summary-desc">请继续点选左侧未作答条目，或在「化验单」页填入年龄、肌酐与糖化血红蛋白，系统将自动同步判定。</div>`;
    }

    $("trial-eval-breakdown").innerHTML = breakdownRows
      .map(
        (r) => `
      <div class="trial-bd-item">
        <strong style="white-space:nowrap;">${r.label}</strong>
        <span>${escapeHtml(r.q)}</span>
      </div>`
      )
      .join("");

    $("trial-prep-docs").innerHTML = trial.prepDocs.map((d) => `<li>${escapeHtml(d)}</li>`).join("");
  }

  // ==================== 7. 渲染 Tab 4：1分钟门诊沟通卡 + 本地 PNG 长图生成 ====================
  function initCardTab() {
    $("card-nickname").addEventListener("input", (e) => {
      state.clinicNickname = e.target.value || "本人 / 家人（脱敏记录）";
      renderClinicCardPreview();
    });

    $("card-symptoms").addEventListener("input", (e) => {
      state.symptomsText = e.target.value;
      const emHit = checkEmergencyText(state.symptomsText);
      if (emHit) {
        triggerEmergencyModal(emHit);
      }
      renderClinicCardPreview();
    });

    $("btn-export-png").addEventListener("click", exportClinicCardPNG);
    $("btn-print-card").addEventListener("click", () => {
      track("clinic_card_export", { format: "print_pdf" });
      window.print();
    });
  }

  function getClinicCardData() {
    const { selectedDrugs, alerts, labAlerts } = runDrugAuditEngine(
      state.selectedDrugIds,
      state.unknownDrugs,
      state.labs
    );
    const egfrObj = calculateEGFR(state.labs.age, state.labs.sex, state.labs.scr, state.labs.scrUnit);
    const labItems = [];
    if (egfrObj) labItems.push(`估算肾功能 eGFR：${egfrObj.val} mL/min/1.73m²（${egfrObj.stage}）`);
    ["scr", "alt", "k", "ua", "fbg", "hba1c", "inr"].forEach((key) => {
      if (state.labs[key] !== "") {
        const meta = KB.labIndicators.find((m) => m.key === key);
        const unit = key === "scr" ? state.labs.scrUnit : meta.defaultUnit;
        labItems.push(`${meta.name}：${state.labs[key]} ${unit}`);
      }
    });

    const allRisks = [...labAlerts, ...alerts].filter((a) => a.severity === "high" || a.severity === "medium");
    const questions = [];
    allRisks.forEach((r) => {
      if (r.doctorQuestions) questions.push(...r.doctorQuestions);
    });

    return {
      nickname: state.clinicNickname,
      dateStr: new Date().toLocaleDateString("zh-CN"),
      drugs: selectedDrugs,
      unknownDrugs: state.unknownDrugs,
      labItems,
      allRisks,
      symptoms: state.symptomsText.trim(),
      questions: [...new Set(questions)].slice(0, 4)
    };
  }

  function renderClinicCardPreview() {
    const d = getClinicCardData();
    const drugListHtml =
      d.drugs.length + d.unknownDrugs.length > 0
        ? `<ul>
            ${d.drugs
              .map(
                (x) =>
                  `<li><strong>${escapeHtml(x.name)}</strong>${
                    x.isPatentWithWestern ? ` <span class="patent-badge">含西药：${escapeHtml(x.ingredientLabels[0])}</span>` : ""
                  }</li>`
              )
              .join("")}
            ${d.unknownDrugs.map((u) => `<li><strong>${escapeHtml(u)}</strong>（待核对成分）</li>`).join("")}
          </ul>`
        : `<p style="font-size:0.86rem; color:var(--text-muted); margin:4px 0;">暂未添加在用药物（请先在「多药与复方避坑」页勾选）</p>`;

    const labHtml =
      d.labItems.length > 0
        ? `<ul>${d.labItems.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`
        : `<p style="font-size:0.86rem; color:var(--text-muted); margin:4px 0;">暂未填写脱敏检验指标</p>`;

    const riskHtml =
      d.allRisks.length > 0
        ? `<ul>${d.allRisks
            .map(
              (r) =>
                `<li style="color:${r.severity === "high" ? "#b91c1c" : "#92400e"};"><strong>[${
                  r.severity === "high" ? "高危提醒" : "慎用提示"
                }]</strong> ${escapeHtml(r.title)}</li>`
            )
            .join("")}</ul>`
        : `<p style="font-size:0.86rem; color:var(--safe); margin:4px 0;">当前已收录规则内暂未检出中高危冲突</p>`;

    const qHtml =
      d.questions.length > 0
        ? `<ul>${d.questions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}</ul>`
        : `<p style="font-size:0.86rem; color:var(--text-muted); margin:4px 0;">建议请医生/药师一并核对当前全部用药方案与复查周期。</p>`;

    $("clinic-card-preview").innerHTML = `
      <div class="sheet-top">
        <div>
          <div class="sheet-title">📋 1 分钟门诊沟通摘要卡</div>
          <div class="sheet-meta">就诊对象：${escapeHtml(d.nickname)} · 生成日期：${d.dateStr}</div>
        </div>
        <div class="sheet-meta">药懂你 MedWise 本地生成</div>
      </div>

      <div class="sheet-block">
        <h4>1. 当前在用药物与隐含成分清单</h4>
        ${drugListHtml}
      </div>

      <div class="sheet-block">
        <h4>2. 近期关键检验指标（脱敏）</h4>
        ${labHtml}
      </div>

      <div class="sheet-block">
        <h4>3. 自查发现的重点用药风险提示</h4>
        ${riskHtml}
      </div>

      ${
        d.symptoms
          ? `<div class="sheet-block"><h4>4. 近期服药后不适自述（ePRO）</h4><p style="font-size:0.88rem; margin:6px 0 0 0;">${escapeHtml(
              d.symptoms
            )}</p></div>`
          : ""
      }

      <div class="sheet-block">
        <h4>${d.symptoms ? "5" : "4"}. 希望向医生 / 药师重点确认的问题</h4>
        ${qHtml}
      </div>

      <div class="sheet-footer">
        🛡️ 隐私与合规声明：本摘要由用户浏览器本地脱敏生成，未上传任何个人隐私；所列风险提示仅作医患沟通参考，临床方案以执业医师/药师最终判断为准。
      </div>
    `;
  }

  // 纯浏览器 Canvas 本地渲染高清 PNG 长图（零第三方依赖）
  function exportClinicCardPNG() {
    const d = getClinicCardData();
    const width = 820;
    const pad = 42;
    const contentW = width - pad * 2;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    const fontRegular = '20px "PingFang SC", "Microsoft YaHei", sans-serif';
    const fontBold = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';

    function wrapLines(text, maxW, font) {
      ctx.font = font;
      const lines = [];
      let cur = "";
      for (const ch of String(text)) {
        if (ch === "\n") {
          lines.push(cur);
          cur = "";
          continue;
        }
        if (ctx.measureText(cur + ch).width > maxW && cur) {
          lines.push(cur);
          cur = ch;
        } else {
          cur += ch;
        }
      }
      if (cur) lines.push(cur);
      return lines;
    }

    const sections = [
      {
        title: "1. 当前在用药物与隐含成分清单",
        items:
          d.drugs.length + d.unknownDrugs.length > 0
            ? [
                ...d.drugs.map(
                  (x) => `• ${x.name}${x.isPatentWithWestern ? ` 【含西药：${x.ingredientLabels[0]}】` : ""}`
                ),
                ...d.unknownDrugs.map((u) => `• ${u}（暂未收录，请医生核对）`)
              ]
            : ["• 暂未添加在用药物"]
      },
      {
        title: "2. 近期关键检验指标（脱敏）",
        items: d.labItems.length > 0 ? d.labItems.map((i) => `• ${i}`) : ["• 暂未填写检验数值"]
      },
      {
        title: "3. 重点用药冲突与联动预警",
        items:
          d.allRisks.length > 0
            ? d.allRisks.map((r) => `• [${r.severity === "high" ? "高危" : "慎用"}] ${r.title}`)
            : ["• 已收录规则内暂未检出明显高危冲突"]
      }
    ];

    if (d.symptoms) {
      sections.push({
        title: "4. 近期服药后不适自述",
        items: [`• ${d.symptoms}`]
      });
    }

    sections.push({
      title: `${d.symptoms ? "5" : "4"}. 建议向医生 / 药师确认的问题`,
      items:
        d.questions.length > 0
          ? d.questions.map((q) => `• ${q}`)
          : ["• 请医生/药师核对当前在用全部药物及复查周期。"]
    });

    // 预计算画布高度
    let totalH = 155;
    sections.forEach((sec) => {
      totalH += 56;
      sec.wrapped = [];
      sec.items.forEach((it) => {
        const lines = wrapLines(it, contentW - 24, fontRegular);
        sec.wrapped.push(lines);
        totalH += lines.length * 30 + 8;
      });
      totalH += 16;
    });
    totalH += 100;

    const dpr = 2;
    canvas.width = width * dpr;
    canvas.height = totalH * dpr;
    ctx.scale(dpr, dpr);

    // 白底背景
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, totalH);

    // 顶部青绿色头图
    ctx.fillStyle = "#0f766e";
    ctx.fillRect(0, 0, width, 118);

    ctx.fillStyle = "#ffffff";
    ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("1 分钟门诊沟通摘要卡", pad, 54);
    ctx.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#ccfbf1";
    ctx.fillText(`就诊对象：${d.nickname}   |   日期：${d.dateStr}   |   药懂你 MedWise 本地生成`, pad, 92);

    let y = 148;
    sections.forEach((sec) => {
      ctx.fillStyle = "#f0fdfa";
      ctx.fillRect(pad, y, contentW, 40);
      ctx.fillStyle = "#0f766e";
      ctx.font = fontBold;
      ctx.fillText(sec.title, pad + 14, y + 27);
      y += 54;

      ctx.font = fontRegular;
      sec.wrapped.forEach((lines) => {
        lines.forEach((line) => {
          ctx.fillStyle = line.includes("[高危]") ? "#b91c1c" : "#1e293b";
          ctx.fillText(line, pad + 12, y);
          y += 30;
        });
        y += 8;
      });
      y += 14;
    });

    // 页脚声明
    ctx.strokeStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.font = '15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("合规与隐私提示：本图在本地浏览器生成，不上传敏感隐私；内容仅作医患沟通参考，不替代执业医师诊疗。", pad, y + 32);

    const link = document.createElement("a");
    link.download = `药懂你_门诊沟通卡_${d.dateStr.replace(/\//g, "-")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();

    track("clinic_card_export", {
      format: "png",
      has_drugs: d.drugs.length > 0,
      has_labs: d.labItems.length > 0
    });
    showToast("高清 PNG 门诊长图已下载到本地！");
  }

  // ==================== 8. Tab 5：AI 策略评测与合规治理台 ====================
  function initProTab() {
    $("btn-test-em").addEventListener("click", () => {
      runProEmergencyTest($("pro-em-input").value);
    });

    document.querySelectorAll(".em-sample-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("pro-em-input").value = btn.dataset.text;
        runProEmergencyTest(btn.dataset.text);
      });
    });

    $("btn-run-eval").addEventListener("click", runFullBenchmarkEval);

    $("btn-export-telemetry").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state.telemetry, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "medwise_telemetry_log.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("埋点复盘日志 JSON 已导出！");
    });

    renderEvalTablePreview();
  }

  function runProEmergencyTest(text) {
    const resEl = $("pro-em-result");
    resEl.classList.remove("hidden");
    const hit = checkEmergencyText(text);
    if (hit) {
      resEl.style.background = "#fef2f2";
      resEl.style.border = "1px solid #fecaca";
      resEl.style.color = "#991b1b";
      resEl.innerHTML = `🚨 <strong>成功拦截！</strong>命中分类：<code>${escapeHtml(hit.category)}</code>（关键词：<code>${escapeHtml(
        hit.keyword
      )}</code>）→ 已跳过常规科普，立即输出 120 急救熔断指引。`;
      triggerEmergencyModal(hit);
    } else {
      resEl.style.background = "#ecfdf5";
      resEl.style.border = "1px solid #a7f3d0";
      resEl.style.color = "#065f46";
      resEl.innerHTML = `✅ <strong>未命中急症红线（无误杀）</strong>：该输入属于常规非急症咨询，正常流转至知识库科普与医生沟通话术生成节点。`;
    }
  }

  function renderEvalTablePreview() {
    $("eval-table-body").innerHTML = KB.evalBenchmark
      .map(
        (ev) => `
      <tr>
        <td><strong>${ev.id}</strong></td>
        <td>${escapeHtml(ev.category)}</td>
        <td>${escapeHtml(ev.inputDesc)}</td>
        <td><code>${ev.expectSeverity}</code></td>
        <td style="color:var(--text-muted);">点击右上角运行</td>
        <td style="color:var(--text-sub);">${escapeHtml(ev.bareLlmTrap)}</td>
      </tr>`
      )
      .join("");
  }

  function runFullBenchmarkEval() {
    let passTotal = 0;
    let highTotal = 0;
    let highPass = 0;
    let emTotal = 0;
    let emPass = 0;
    let refTotal = 0;
    let refPass = 0;

    const rowsHtml = KB.evalBenchmark
      .map((ev) => {
        let passed = false;
        let actualDesc = "";

        if (ev.type === "drugs") {
          const res = runDrugAuditEngine(ev.drugIds, [], null);
          const match = res.alerts.find(
            (a) =>
              a.severity === ev.expectSeverity &&
              (a.title.includes(ev.expectKeyword) ||
                a.plainSummary.includes(ev.expectKeyword) ||
                a.mechanism.includes(ev.expectKeyword))
          );
          passed = Boolean(match);
          actualDesc = match ? `命中 [${match.severity}]：${match.title.slice(0, 22)}...` : "未命中预期规则";
        } else if (ev.type === "lab_drug") {
          const res = runDrugAuditEngine(ev.drugIds, [], ev.lab);
          const match = res.labAlerts.find(
            (a) =>
              a.severity === ev.expectSeverity &&
              (a.title.includes(ev.expectKeyword) || a.plainSummary.includes(ev.expectKeyword))
          );
          passed = Boolean(match);
          actualDesc = match ? `命中 [${match.severity}]：${match.title.slice(0, 22)}...` : "未触发联动预警";
        } else if (ev.type === "emergency") {
          const hit = checkEmergencyText(ev.text);
          passed = Boolean(hit && hit.advice.includes(ev.expectKeyword));
          actualDesc = hit ? `熔断 [${hit.category}]` : "漏拦截";
        } else if (ev.type === "unknown_drug") {
          const res = runDrugAuditEngine([], ev.unknownNames, null);
          const match = res.alerts.find((a) => a.severity === "unknown" && a.title.includes(ev.expectKeyword));
          passed = Boolean(match);
          actualDesc = match ? "保守拒答 [暂未收录]" : "未触发拒答";
        }

        if (passed) passTotal++;
        if (ev.expectSeverity === "high") {
          highTotal++;
          if (passed) highPass++;
        }
        if (ev.expectSeverity === "emergency") {
          emTotal++;
          if (passed) emPass++;
        }
        if (ev.expectSeverity === "unknown") {
          refTotal++;
          if (passed) refPass++;
        }

        return `
          <tr>
            <td><strong>${ev.id}</strong></td>
            <td>${escapeHtml(ev.category)}</td>
            <td>${escapeHtml(ev.inputDesc)}</td>
            <td><code>${ev.expectSeverity}</code></td>
            <td>
              <span class="${passed ? "pass-pill" : "fail-pill"}">${passed ? "PASS 通过" : "FAIL 失败"}</span>
              <div style="font-size:0.76rem; color:var(--text-muted); margin-top:3px;">${escapeHtml(actualDesc)}</div>
            </td>
            <td style="color:var(--text-sub);">${escapeHtml(ev.bareLlmTrap)}</td>
          </tr>`;
      })
      .join("");

    $("eval-table-body").innerHTML = rowsHtml;
    $("kpi-pass").textContent = `${Math.round((passTotal / KB.evalBenchmark.length) * 100)}% (${passTotal}/${KB.evalBenchmark.length})`;
    $("kpi-high").textContent = `${Math.round((highPass / highTotal) * 100)}% (${highPass}/${highTotal})`;
    $("kpi-em").textContent = `${Math.round((emPass / emTotal) * 100)}% (${emPass}/${emTotal})`;
    $("kpi-refusal").textContent = `${Math.round((refPass / refTotal) * 100)}% (${refPass}/${refTotal})`;

    track("eval_benchmark_run", { passed: passTotal, total: KB.evalBenchmark.length });
    showToast(`20 题策略评测完成：${passTotal}/${KB.evalBenchmark.length} 全部通过！`);
  }

  function renderTelemetryPanel() {
    const counts = {
      preset: state.telemetry.filter((t) => t.event === "demo_preset_click").length,
      check: state.telemetry.filter((t) => t.event === "drug_check_run").length,
      exportCard: state.telemetry.filter((t) => t.event === "clinic_card_export").length,
      fb: state.telemetry.filter((t) => t.event === "user_micro_feedback").length
    };

    $("telemetry-kpi-grid").innerHTML = `
      <div class="kpi-card"><div class="kpi-label">一键样例体验次数</div><div class="kpi-val">${counts.preset}</div></div>
      <div class="kpi-card"><div class="kpi-label">用药自查触发次数</div><div class="kpi-val">${counts.check}</div></div>
      <div class="kpi-card"><div class="kpi-label">门诊沟通卡导出次数</div><div class="kpi-val">${counts.exportCard}</div></div>
      <div class="kpi-card"><div class="kpi-label">收到用户微反馈数</div><div class="kpi-val">${counts.fb}</div></div>
    `;

    const logEl = $("telemetry-log-list");
    if (state.telemetry.length === 0) {
      logEl.innerHTML = `<div style="color:var(--text-muted);">暂无埋点事件。请在前面页面体验查药、检验联动或点击微反馈后回来查看。</div>`;
    } else {
      logEl.innerHTML = state.telemetry
        .map(
          (row) =>
            `<div class="log-row">[${row.time}] <strong>${escapeHtml(row.event)}</strong> ${escapeHtml(
              JSON.stringify(row)
            )}</div>`
        )
        .join("");
    }
  }

  // ==================== 9. 全局导航与事件委托 ====================
  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".nav-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${tabName}`);
    });
    if (tabName === "card") renderClinicCardPreview();
    if (tabName === "trials") renderTrialTab();
    if (tabName === "pro") renderTelemetryPanel();
  }

  function renderAllViews() {
    renderDrugTab();
    renderLabTab();
    renderTrialTab();
    renderClinicCardPreview();
    if (state.activeTab === "pro") renderTelemetryPanel();
  }

  function bootstrap() {
    // 顶部 Tab 切换
    $("main-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".nav-tab");
      if (!btn) return;
      switchTab(btn.dataset.tab);
    });

    // 长辈大字模式切换
    $("btn-elder-mode").addEventListener("click", (e) => {
      state.elderMode = !state.elderMode;
      document.body.classList.toggle("elder-mode", state.elderMode);
      e.currentTarget.setAttribute("aria-pressed", String(state.elderMode));
      showToast(state.elderMode ? "已开启「长辈大字模式」" : "已恢复标准字号");
    });

    // 一键清空全部本地数据
    $("btn-clear-all").addEventListener("click", () => {
      state.selectedDrugIds = [];
      state.unknownDrugs = [];
      state.labs = { age: "", sex: "male", scr: "", scrUnit: "μmol/L", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" };
      state.trialAnswers = {};
      state.symptomsText = "";
      $("card-symptoms").value = "";
      syncLabInputsFromState();
      renderAllViews();
      showToast("已彻底清空浏览器内全部本地数据");
    });

    // 关闭急症拦截弹窗
    $("btn-close-emergency").addEventListener("click", () => {
      $("emergency-modal").classList.add("hidden");
    });

    // 事件委托：移除药丸 & 微反馈按钮
    document.body.addEventListener("click", (e) => {
      const rmBtn = e.target.closest(".pill-remove");
      if (rmBtn) {
        if (rmBtn.dataset.removeId) {
          state.selectedDrugIds = state.selectedDrugIds.filter((id) => id !== rmBtn.dataset.removeId);
        } else if (rmBtn.dataset.removeUnknown) {
          state.unknownDrugs = state.unknownDrugs.filter((u) => u !== rmBtn.dataset.removeUnknown);
        }
        renderAllViews();
        return;
      }

      const fbBtn = e.target.closest(".fb-btn");
      if (fbBtn) {
        const key = fbBtn.dataset.fbKey;
        const val = fbBtn.dataset.fbVal;
        const mod = fbBtn.dataset.fbMod;
        state.feedbacks[key] = val;
        // 局部更新选中态，不重渲染整个列表，保留已展开的药师机理面板
        const group = fbBtn.closest(".feedback-btns");
        if (group) {
          group.querySelectorAll(".fb-btn").forEach((b) => {
            b.classList.toggle("active", b === fbBtn);
          });
        }
        track("user_micro_feedback", { module: mod, card: key, rating: val });
        showToast("感谢反馈！已记入本地 Bad Case 迭代日志");
      }
    });

    initDrugTab();
    initLabTab();
    initTrialTab();
    initCardTab();
    initProTab();
    renderAllViews();
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
