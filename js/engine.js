/**
 * 「药懂你（MedWise）」V5.0 确定性医疗核心引擎（零后端 · 无幻觉算法层）
 * 包含：
 *  1. 急症红线前置拦截器
 *  2. 医疗科普文案合规自审器（Compliance Linter）
 *  3. CKD-EPI 2021 无种族因子 eGFR 确定性计算器
 *  4. 对乙酰氨基酚（APAP）单日典型累积剂量估算器
 *  5. 四维综合审方引擎（75 项药物 × 44 条规则 × 13 条特殊人群 × 检验联动）
 *  6. 每日 5 时段确定性智能服药排班求解器 & RFC 5545 手机日历 (.ics) 导出器
 *  7. 处方 / 微信药单文本确定性实体解析器（最长跨度消歧 + 急症同步拦截）
 *  8. 循证 What-If 低冲突讨论方案对比引擎（Before vs After Risk Delta）
 *  9. HL7 FHIR R4 标准脱敏 Bundle 构造器
 * 10. 3 渠道 0 违规科普内容工坊（小红书 / 家庭微信群 / 公众号）
 */

window.MEDWISE_ENGINE = (function () {
  function getKB() {
    return window.MEDWISE_KB;
  }
  function getCompliance() {
    return window.MEDWISE_COMPLIANCE;
  }

  // 1. 急症红线前置拦截
  function checkEmergencyText(text) {
    if (!text || !text.trim()) return null;
    const patterns = getCompliance().emergencyPatterns;
    for (const p of patterns) {
      for (const kw of p.keywords) {
        if (text.includes(kw)) {
          return { category: p.category, keyword: kw, advice: p.advice };
        }
      }
    }
    return null;
  }

  // 2. 医疗科普 / AI 输出合规自审器
  function lintMedicalText(text) {
    if (!text || !text.trim()) return { clean: true, issues: [] };
    const rules = getCompliance().linterRules;
    const issues = [];
    rules.forEach((rule) => {
      const hits = rule.patterns.filter((p) => text.includes(p));
      if (hits.length > 0) {
        issues.push({
          id: rule.id,
          category: rule.category,
          severity: rule.severity,
          regulation: rule.regulation,
          hits,
          suggestion: rule.suggestion
        });
      }
    });
    return { clean: issues.length === 0, issues };
  }

  // 3. CKD-EPI 2021 无种族因子 eGFR 计算器
  function calculateEGFR(ageVal, sex, scrVal, unit) {
    const age = parseFloat(ageVal);
    const scrRaw = parseFloat(scrVal);
    if (!age || !scrRaw || age < 18 || scrRaw <= 0) return null;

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
      stage = "G5（重度肾衰竭区间，须专科诊治）";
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
      stage = "G2（轻度下降，结合尿蛋白等指标综合评估）";
      severity = "info";
    }
    return { val, scrMgDl: Math.round(scrMgDl * 100) / 100, stage, severity };
  }

  // 4. 对乙酰氨基酚（APAP）单日典型累积剂量估算器
  function calculateApapBurden(selectedDrugs) {
    const sources = selectedDrugs.filter((d) => d.apapDailyMg && d.apapDailyMg > 0);
    if (sources.length === 0) return null;
    const totalMg = sources.reduce((sum, d) => sum + d.apapDailyMg, 0);
    let level = "safe";
    let note = "单药按说明书常规频次未超国内 OTC 成人日上限（2000mg），请勿自行加量或叠加其他感冒退烧药。";
    if (sources.length >= 2 && totalMg >= 2000) {
      level = "high";
      note = "叠加后已接近或超过国内 OTC 常规日上限（2000mg），存在急性肝损伤风险。严禁同时服用多种含对乙酰氨基酚药物。";
    } else if (sources.length >= 2) {
      level = "high";
      note = "存在多种含对乙酰氨基酚药物叠加，连吃数日或退烧加量极易突破安全阈值。";
    } else if (totalMg >= 2000) {
      level = "medium";
      note = "已达常规日推荐上限 2000mg，严禁再叠加任何其他感冒药、止痛药或饮酒。";
    }
    return {
      count: sources.length,
      totalMg,
      pctOf2000: Math.min(100, Math.round((totalMg / 2000) * 100)),
      pctOf4000: Math.min(100, Math.round((totalMg / 4000) * 100)),
      level,
      note,
      breakdown: sources.map((d) => ({ name: d.name, mg: d.apapDailyMg, unitNote: d.apapUnitNote }))
    };
  }

  // 5. 四维综合审方引擎（75 项药库 × 44 条规则 × 13 条人群护栏 × 检验联动）
  function runDrugAuditEngine(drugIds, unknownNames = [], labInput = null, population = "adult") {
    const KB = getKB();
    const selectedDrugs = drugIds
      .map((id) => KB.drugs.find((d) => d.id === id))
      .filter(Boolean);

    const alerts = [];
    const popAlerts = [];
    const labAlerts = [];

    if (unknownNames.length > 0) {
      alerts.push({
        key: "unknown_refusal",
        severity: "unknown",
        title: `暂未收录药品安全拒答：${unknownNames.join("、")}`,
        plainSummary:
          "为严防医疗 AI 幻觉误导，本工具对知识库暂未收录的偏方、生僻中成药或新药绝不盲目承诺“安全”。请核对纸质说明书或咨询执业药师。",
        mechanism: "循证策略规范：知识库未命中实体时触发保守拒答分支，拒绝编造成分或隐含毒性。",
        doctorQuestions: [
          `“药师，我手里这款「${unknownNames[0]}」的具体有效成分是什么？能和我现在吃的慢病药一起吃吗？”`
        ],
        source: "MedWise 循证医疗防幻觉策略规范 v5.0"
      });
    }

    const allClasses = new Set();
    const classCounts = {};
    const allIngredients = new Set();
    const ingredientSources = {};

    selectedDrugs.forEach((d) => {
      d.classes.forEach((c) => {
        allClasses.add(c);
        classCounts[c] = (classCounts[c] || 0) + 1;
      });
      d.ingredients.forEach((ing) => {
        allIngredients.add(ing);
        if (!ingredientSources[ing]) ingredientSources[ing] = [];
        ingredientSources[ing].push(d.name);
      });
    });

    // 特殊人群护栏
    if (population && population !== "adult" && selectedDrugs.length > 0) {
      KB.populationRules
        .filter((r) => r.population === population)
        .forEach((rule) => {
          const hitDrugs = selectedDrugs.filter((d) =>
            d.classes.some((c) => rule.matchClasses.includes(c))
          );
          if (hitDrugs.length > 0) {
            popAlerts.push({
              key: rule.id,
              severity: rule.severity,
              title: rule.title,
              matchedDrugs: hitDrugs.map((x) => x.name),
              plainSummary: `涉及已选药物：${hitDrugs.map((x) => x.name).join("、")}。${rule.plainSummary}`,
              mechanism: rule.mechanism,
              doctorQuestions: rule.doctorQuestions,
              source: rule.source
            });
          }
        });
    }

    // 活性成分重复叠加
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

    // 44 条全科、心血管代谢新药与肿瘤 / 窄窗 DDI 规则
    KB.ddiRules.forEach((rule) => {
      let matched = false;
      const m = rule.match;
      if (m.allClasses && m.allClasses.every((c) => allClasses.has(c))) matched = true;
      if (m.allIngredients && m.allIngredients.every((i) => allIngredients.has(i))) matched = true;
      if (m.anyPair && m.anyPair.some(([c1, c2]) => allClasses.has(c1) && allClasses.has(c2))) matched = true;
      if (m.sameClassCount && (classCounts[m.sameClassCount.cls] || 0) >= m.sameClassCount.min) matched = true;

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

    // 检验指标 × 用药跨模块联动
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
            plainSummary: "估算肾小球滤过率低于 30，指南明确禁用二甲双胍，以防乳酸酸中毒。请尽快携化验单找医生更换降糖方案。",
            mechanism: "二甲双胍经肾原形排泄，CKD 4–5 期（eGFR < 30）清除严重受阻。",
            doctorQuestions: ["“医生，我算出的 eGFR 低于 30，二甲双胍是否须尽快停换为护肾降糖方案？”"],
            source: "OpenFDA Metformin Boxed Warning & KDIGO 2024"
          });
        } else if (egfrObj.val < 45 && allClasses.has("biguanide")) {
          labAlerts.push({
            key: "lab_egfr_metformin_45",
            severity: "medium",
            title: `肾功能减量评估：eGFR ≈ ${egfrObj.val}（30–44）叠加「二甲双胍」`,
            plainSummary: "肾功能处于中重度下降区间（30–44），不建议新启二甲双胍；已在用者需医生评估减量并加密复查。",
            mechanism: "eGFR 30–44 属于二甲双胍减量慎用区间。",
            doctorQuestions: ["“医生，我 eGFR 在 30–44 之间，二甲双胍剂量是否需减半？”"],
            source: "ADA 糖尿病诊疗标准 & KDIGO"
          });
        }

        if (egfrObj.val < 20 && allClasses.has("sglt2i")) {
          labAlerts.push({
            key: "lab_egfr_sglt2_20",
            severity: "high",
            title: `极重度肾损评估：eGFR ≈ ${egfrObj.val}（<20）叠加「达格列净 / 恩格列净（SGLT2i）」`,
            plainSummary: "eGFR 低于 20 时 KDIGO 指南通常不建议新启 SGLT2 抑制剂（已在用者须由肾内科评估是否延续及监测容量与酮体）。",
            mechanism: "eGFR < 20 mL/min/1.73m² 属于新启列净类药物的肾功能下限阈值。",
            doctorQuestions: ["“医生，我 eGFR 已低于 20，达格列净/恩格列净现在适合继续用还是需要调整？”"],
            source: "KDIGO 2024 CKD Guideline"
          });
        }

        if (egfrObj.val < 60 && allClasses.has("nsaid")) {
          labAlerts.push({
            key: "lab_egfr_nsaid",
            severity: "high",
            title: `伤肾用药联动预警：eGFR ≈ ${egfrObj.val}（<60）叠加「NSAIDs 止痛药」`,
            plainSummary: "肾功能已有下降趋势时，布洛芬、双氯芬酸或塞来昔布会进一步减少肾血流，极易加重肾损伤。",
            mechanism: "抑制前列腺素致肾小球滤过压骤降。",
            doctorQuestions: ["“医生，我肾功能偏低，发烧或关节痛时能安全选择什么替代止痛药？”"],
            source: "KDIGO CKD 药物管理指南"
          });
        }

        if (egfrObj.val < 35 && allClasses.has("bisphosphonate")) {
          labAlerts.push({
            key: "lab_egfr_alendronate",
            severity: "high",
            title: `重度肾损禁忌联动：eGFR ≈ ${egfrObj.val}（<35）叠加「阿仑膦酸钠（福善美）」`,
            plainSummary: "eGFR 低于 35 时说明书不建议使用阿仑膦酸钠等双膦酸盐，因肾脏排泄受阻易蓄积风险，建议骨松专科评估替代治疗。",
            mechanism: "双膦酸盐约 50% 经肾原形排泄，CrCl/eGFR < 35 mL/min 属说明书不推荐区间。",
            doctorQuestions: ["“医生，我 eGFR 低于 35，目前吃的福善美（阿仑膦酸钠）是否需要换用其他对肾脏友好的抗骨松方案？”"],
            source: "OpenFDA Alendronate Renal Impairment Warning"
          });
        }

        if (egfrObj.val < 30 && (allClasses.has("mtx_weekly") || allClasses.has("colchicine_drug"))) {
          labAlerts.push({
            key: "lab_egfr_narrow_ti",
            severity: "high",
            title: `重度肾损蓄积高危：eGFR ≈ ${egfrObj.val}（<30）叠加「甲氨蝶呤 / 秋水仙碱」`,
            plainSummary: "重度肾功能下降会令甲氨蝶呤或秋水仙碱严重蓄积，极易诱发致命骨髓抑制与多器官毒性，须立即由专科医生评估减停。",
            mechanism: "高度依赖肾小球滤过与肾小管分泌排泄，CKD 4–5 期清除率骤降。",
            doctorQuestions: ["“医生，我肾功能 eGFR 已低于 30，甲氨蝶呤/秋水仙碱蓄积风险太高，请帮我立即重新评估方案。”"],
            source: "KDIGO CKD Drug Dosing & OpenFDA Labeling"
          });
        }
      }

      if (alt > 120) {
        if (allClasses.has("statin")) {
          labAlerts.push({
            key: "lab_alt_statin",
            severity: "high",
            title: `肝损伤用药联动：转氨酶 ALT = ${alt} U/L（>3×正常上限）叠加「他汀类」`,
            plainSummary: "转氨酶超正常上限 3 倍，继续服他汀可能加重肝损，请尽快复诊由医生评估暂停并排查原因。",
            mechanism: "活动性肝病或不明原因转氨酶持续 >3×ULN 时他汀多属禁忌或须暂停评估。",
            doctorQuestions: [`“医生，我 ALT 达到 ${alt}，每天吃的他汀现在是否需要暂停并复查肝功？”`],
            source: "OpenFDA Statin Liver Enzyme Warning"
          });
        }
        if (allIngredients.has("acetaminophen")) {
          labAlerts.push({
            key: "lab_alt_apap",
            severity: "high",
            title: `肝损伤用药联动：转氨酶 ALT = ${alt} U/L 叠加含「对乙酰氨基酚」药物`,
            plainSummary: "肝细胞当前已有明显受损信号，服用含对乙酰氨基酚药物极易雪上加霜，请立即避免并咨询医生。",
            mechanism: "肝酶显著升高时代谢解毒储备下降，诱发更严重 DILI。",
            doctorQuestions: ["“医生，我转氨酶偏高，感冒发烧如何安全处理？”"],
            source: "中华医学会药物性肝损伤诊治指南"
          });
        }
      }

      if (k > 5.0 && (allClasses.has("k_sparing_diuretic") || allClasses.has("raas"))) {
        labAlerts.push({
          key: "lab_k_high",
          severity: "high",
          title: `高钾血症联动预警：血钾 K⁺ = ${k} mmol/L 叠加「螺内酯 / 沙坦 / 普利 / 诺欣妥」`,
          plainSummary: "血钾高于 5.0 且联用留钾药物，高血钾可能引发危险心律失常，请尽快联系医生复查电解质与心电图。",
          mechanism: "血钾 >5.0 伴 RAAS 抑制剂、ARNI 或螺内酯联用进一步阻断肾排钾。",
          doctorQuestions: [`“医生，我血钾已经 ${k} 了，正在吃的螺内酯/沙坦/诺欣妥是否需要立刻调整？”`],
          source: "ESC 心衰与电解质管理指南"
        });
      }

      if (k > 0 && k < 3.5 && (allClasses.has("diuretic") || allClasses.has("digoxin_drug"))) {
        labAlerts.push({
          key: "lab_k_low",
          severity: allClasses.has("digoxin_drug") ? "high" : "medium",
          title: `低钾血症联动预警：血钾 K⁺ = ${k} mmol/L 叠加「排钾利尿剂 / 地高辛」`,
          plainSummary: allClasses.has("digoxin_drug")
            ? "极高危：低血钾叠加地高辛极易诱发致命洋地黄中毒与心律失常，请尽快就医补钾监测。"
            : "血钾偏低伴排钾利尿剂（含珍菊降压片）易致乏力抽筋与心慌，建议咨询医生补钾或换药。",
          mechanism: "低血钾增加心肌兴奋性并放大地高辛毒性。",
          doctorQuestions: ["“医生，我血钾偏低是不是和利尿剂有关？需要补钾或复查心电图吗？”"],
          source: "中国高血压防治指南 & OpenFDA Digoxin Label"
        });
      }

      if (ua > 420 && allClasses.has("diuretic")) {
        labAlerts.push({
          key: "lab_ua_diuretic",
          severity: "medium",
          title: `高尿酸联动提示：血尿酸 UA = ${ua} μmol/L 叠加「噻嗪类利尿剂 / 珍菊降压片」`,
          plainSummary: "尿酸偏高时使用含氢氯噻嗪的降压药可能阻碍尿酸排出、诱发痛风，复诊可请医生评估替换方案。",
          mechanism: "噻嗪类利尿剂竞争肾近曲小管阴离子转运体减少尿酸排泄。",
          doctorQuestions: ["“医生，我尿酸偏高，含氢氯噻嗪的降压药有没有适合痛风的替代方案？”"],
          source: "中国高尿酸血症与痛风诊疗指南"
        });
      }

      if (fbg > 0 && fbg < 3.9 && allClasses.has("sulfonylurea")) {
        labAlerts.push({
          key: "lab_fbg_su",
          severity: "high",
          title: `低血糖联动高危：空腹血糖 ${fbg} mmol/L 叠加「消渴丸 / 磺脲类降糖药」`,
          plainSummary: "血糖低于 3.9 低血糖红线，联用消渴丸或格列美脲极易再发危险低血糖，请尽快请医生下调方案并备糖果。",
          mechanism: "磺脲类呈非葡萄糖依赖性持续促胰岛素分泌。",
          doctorQuestions: ["“医生，我测到血糖低于 3.9，消渴丸/格列美脲是否剂量偏大需要调整？”"],
          source: "中国2型糖尿病防治指南"
        });
      }

      if (inr > 3.5 && (allClasses.has("anticoagulant") || allClasses.has("antiplatelet") || allClasses.has("nsaid") || allClasses.has("blood_activating_herb"))) {
        labAlerts.push({
          key: "lab_inr_high",
          severity: "high",
          title: `抗凝出血高危联动：INR = ${inr}（>3.5）叠加抗凝 / 抗栓 / 止痛 / 活血中药`,
          plainSummary: "凝血比值 INR 明显超标，极易出现内出血或严重瘀斑。请尽快联系抗凝门诊评估减停华法林，严禁叠加止痛药或丹参三七。",
          mechanism: "INR > 3.5 后大出血风险呈指数升高。",
          doctorQuestions: [`“医生，我今日查 INR 达 ${inr}，今晚华法林需要暂停或减量吗？几天后复查？”`],
          source: "CHEST 抗凝治疗临床实践指南"
        });
      }
    }

    const order = { high: 1, medium: 2, unknown: 3, info: 4, safe: 5 };
    popAlerts.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));
    alerts.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));
    labAlerts.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));

    const apapBurden = calculateApapBurden(selectedDrugs);
    return { selectedDrugs, popAlerts, alerts, labAlerts, apapBurden };
  }

  // 6. 每日 5 时段确定性智能服药排班求解器
  function generateDailySchedule(selectedDrugs, allAlerts = []) {
    const slots = [
      { id: "morning_empty", icon: "sunrise", clock: "064500", title: "清晨空腹", window: "06:30–07:00（早餐前 30–60 分钟）", items: [] },
      { id: "breakfast", icon: "coffee", clock: "080000", title: "早餐随餐 / 餐后", window: "07:30–08:30", items: [] },
      { id: "lunch", icon: "sun", clock: "123000", title: "午餐随餐 / 餐后", window: "12:00–13:00（距清晨 ≥4 小时）", items: [] },
      { id: "dinner", icon: "sunset", clock: "183000", title: "晚餐随餐 / 餐后", window: "18:00–19:30", items: [] },
      { id: "bedtime", icon: "moon", clock: "220000", title: "临睡前", window: "21:30–22:30", items: [] }
    ];
    const slotMap = Object.fromEntries(slots.map((s) => [s.id, s]));
    const weeklySpecial = [];
    const lifestyleNotes = [];
    const solverHighlights = [];

    const has4hGapDrug = selectedDrugs.some((d) => d.classes.includes("needs_4h_cation_gap"));
    const has2hGapDrug = selectedDrugs.some((d) => d.classes.includes("needs_2h_cation_gap"));
    const hasThyroid = selectedDrugs.some((d) => d.id === "levothyroxine");
    const hasAlendronate = selectedDrugs.some((d) => d.id === "alendronate");
    const hasCation = selectedDrugs.some((d) => d.id === "calcium_iron");

    if (hasThyroid && hasAlendronate) {
      solverHighlights.push("同时含「优甲乐」与「阿仑膦酸钠（福善美）」：二者均需清晨空腹单服，每周服福善美当日须严格按医嘱错开（先服福善美直立 ≥30–60 分钟后再服优甲乐）。");
    }

    selectedDrugs.forEach((d) => {
      if (d.timingSlot === "weekly_special") {
        const isWeeklyInjection = d.weeklyKind === "weekly_injection";
        weeklySpecial.push({
          drug: d,
          severity: isWeeklyInjection ? "info" : "high",
          badge: isWeeklyInjection ? "每周固定 1 天皮下注射（周制剂）" : "每周仅服 1 次（防每日误服）",
          note: d.timingNote
        });
        solverHighlights.push(
          isWeeklyInjection
            ? `已将周制剂「${d.name}」单独归入每周固定日区（避免混入每日服药清单）。`
            : `已将「${d.name}」单独移出每日排班区：类风湿 / 银屑病方案每周仅服 1 天，严禁每天服用。`
        );
        return;
      }
      if (d.timingSlot === "lifestyle") {
        lifestyleNotes.push({ drug: d, note: d.timingNote });
        return;
      }

      let targetSlot = d.timingSlot || "breakfast";
      let effectiveNote = d.timingNote;
      const badges = [];

      // 约束 1：钙片 / 铁剂 / 达喜与清晨优甲乐 / 福善美 / 左氧氟沙星自动错开至午餐
      if (d.id === "calcium_iron") {
        if (has4hGapDrug) {
          targetSlot = "lunch";
          badges.push("已自动与清晨优甲乐 / 福善美错开 ≥4 小时防螯合");
          effectiveNote = "午餐随餐或餐后服用，已确保与清晨空腹优甲乐 / 阿仑膦酸钠拉足 ≥4 小时安全间隔";
          solverHighlights.push("约束求解生效：已将「钙片 / 铁剂 / 达喜」自动移至午餐后，确保与清晨空腹优甲乐 / 阿仑膦酸钠间隔 ≥4 小时。");
        } else if (has2hGapDrug) {
          targetSlot = "lunch";
          badges.push("已自动与早餐左氧氟沙星错开 ≥4 小时防螯合");
          effectiveNote = "午餐随餐或餐后服用，已与早餐左氧氟沙星安全错开 ≥2–4 小时防螯合降效";
          solverHighlights.push("约束求解生效：已将「钙片 / 铁剂 / 达喜」与早餐左氧氟沙星自动错开 ≥2–4 小时。");
        }
      }

      // 约束 2：同时有优甲乐和 PPI 时，自动将 PPI 错开至晚餐前 30 分钟
      if (d.classes.includes("ppi_any") && hasThyroid) {
        targetSlot = "dinner";
        badges.push("为避开清晨优甲乐吸收干扰，已移至晚餐前 30 分钟空腹服");
        effectiveNote = "已动态调整为【晚餐前 30 分钟空腹整片/整粒吞服】，避免干扰清晨优甲乐吸收并保持抑酸效果";
        solverHighlights.push("约束求解生效：优甲乐独占清晨空腹，已将护胃药（拉唑类）自动调整至晚餐前 30 分钟。");
      }

      // 约束 3：排钾利尿剂与口服糖皮质激素强制锁定清晨防夜尿 / 失眠
      if (d.classes.includes("diuretic")) {
        targetSlot = "breakfast";
        badges.push("锁定清晨（避开睡前防起夜跌倒）");
      }
      if (d.classes.includes("steroid_oral")) {
        targetSlot = "breakfast";
        badges.push("锁定晨间 7–8 点（顺应皮质醇节律防失眠）");
      }

      // 约束 4：短效辛伐他汀锁定睡前
      if (d.id === "simvastatin") {
        targetSlot = "bedtime";
        badges.push("锁定睡前（夜间胆固醇合成高峰，降脂更优）");
      }

      // 约束 5：特色用法高亮徽章
      if (d.id === "acarbose") badges.push("必须随第一口主食嚼服");
      if (d.id === "rivaroxaban") badges.push("15/20mg 治疗量须随餐服保吸收");
      if (d.id === "alendronate") badges.push("200mL 白水吞服 + 直立 ≥30 分钟（每周 1 次）");
      if (d.id === "levothyroxine" && !hasCation) badges.push("早餐前 30–60 分钟清水单服");
      if (d.id === "nifedipine") badges.push("控释片整片吞服，严禁掰开嚼碎");
      if (d.id === "dapagliflozin_sglt2") badges.push("清晨服 + 足量饮水（大手术前 3 天遵医嘱评估暂停）");
      if (d.id === "sacubitril_valsartan") badges.push("早晚规律服 · 严禁与普利类 36 小时内混换");

      slotMap[targetSlot].items.push({
        drug: d,
        badges,
        note: effectiveNote
      });
    });

    const highRiskCount = (allAlerts || []).filter((a) => a.severity === "high").length;

    return {
      slots,
      weeklySpecial,
      lifestyleNotes,
      solverHighlights: [...new Set(solverHighlights)],
      highRiskCount
    };
  }

  // 6B. V5.0 新增：RFC 5545 标准手机日历 (.ics) 每日/每周服药提醒导出器
  function buildScheduleICS(scheduleObj, popLabel = "普通成人", profileName = "家庭成员") {
    function icsEsc(str) {
      return String(str || "")
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;");
    }

    const now = new Date();
    const pad2 = (n) => String(n).padStart(2, "0");
    const dateStamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
    const dtStamp = `${dateStamp}T${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MedWise V5.0//Clinical Medication Schedule//ZH",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      `X-WR-CALNAME:${icsEsc(`药懂你服药提醒（${profileName}）`)}`
    ];

    // 每日 5 时段循环事件
    (scheduleObj.slots || []).forEach((slot) => {
      if (!slot.items || slot.items.length === 0) return;
      const summary = `[服药] ${profileName} · ${slot.title}（${slot.items.length} 种）`;
      const descLines = [
        `对象：${profileName}（${popLabel}）`,
        `建议时段：${slot.window}`,
        "",
        ...slot.items.map(
          (it, idx) => `${idx + 1}. ${it.drug.name}${it.badges[0] ? ` [${it.badges[0]}]` : ""}：${it.note}`
        ),
        "",
        "合规声明：本日历提醒由药懂你 MedWise 本地生成，仅作服药时间参考，具体剂量与调整请遵主治医师或药师医嘱。"
      ];

      lines.push(
        "BEGIN:VEVENT",
        `UID:medwise-${slot.id}-${dateStamp}@medwise.local`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${dateStamp}T${slot.clock || "080000"}`,
        "DURATION:PT15M",
        "RRULE:FREQ=DAILY",
        `SUMMARY:${icsEsc(summary)}`,
        `DESCRIPTION:${icsEsc(descLines.join("\n"))}`,
        "BEGIN:VALARM",
        "TRIGGER:-PT10M",
        "ACTION:DISPLAY",
        `DESCRIPTION:${icsEsc(summary)}`,
        "END:VALARM",
        "END:VEVENT"
      );
    });

    // 每周仅 1 次特别提醒（如甲氨蝶呤 / 司美格鲁肽）
    (scheduleObj.weeklySpecial || []).forEach((w, idx) => {
      const prefix = w.severity === "high" ? "[高警示-每周仅1次]" : "[每周1次周制剂]";
      const summary = `${prefix} ${profileName} · ${w.drug.name}`;
      const desc = `对象：${profileName}（${popLabel}）\n提醒：${w.badge}\n要点：${w.note}\n提示：请按医生指定的固定星期几执行，切勿每日重复使用。`;
      lines.push(
        "BEGIN:VEVENT",
        `UID:medwise-weekly-${w.drug.id}-${idx}-${dateStamp}@medwise.local`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${dateStamp}T090000`,
        "DURATION:PT15M",
        "RRULE:FREQ=WEEKLY",
        `SUMMARY:${icsEsc(summary)}`,
        `DESCRIPTION:${icsEsc(desc)}`,
        "BEGIN:VALARM",
        "TRIGGER:-PT15M",
        "ACTION:DISPLAY",
        `DESCRIPTION:${icsEsc(summary)}`,
        "END:VALARM",
        "END:VEVENT"
      );
    });

    lines.push("END:VCALENDAR");
    return lines.join("\r\n") + "\r\n";
  }

  // 7. V5.0 新增：处方单 / 微信药单文本确定性实体解析器（最长跨度消歧 + 急症熔断）
  function parseRegimenText(rawText) {
    const text = String(rawText || "").trim();
    if (!text) return { emergencyHit: null, matched: [], suggestedPopulation: null };

    const emergencyHit = checkEmergencyText(text);
    const KB = getKB();
    const lowerText = text.toLowerCase();

    // 构造全量候选词条并按词长降序排列（最长匹配优先，杜绝“沙库巴曲缬沙坦”误拆出“缬沙坦”）
    const candidates = [];
    KB.drugs.forEach((d) => {
      const stems = new Set();
      const baseName = d.name.split("（")[0].trim();
      baseName.split("/").forEach((part) => {
        const clean = part.trim();
        if (clean.length >= 2) stems.add(clean);
      });
      (d.aliases || []).forEach((al) => {
        const clean = String(al).trim();
        // 排除过于宽泛的单字或短英文误召回
        if (clean.length >= 2 && !["拉唑", "普利", "列净", "列汀", "控释片"].includes(clean)) {
          stems.add(clean);
        }
      });
      stems.forEach((term) => {
        candidates.push({ drug: d, term, lower: term.toLowerCase(), len: term.length });
      });
    });

    candidates.sort((a, b) => b.len - a.len);

    const occupied = [];
    const seenDrugIds = new Set();
    const matched = [];

    function overlaps(start, end) {
      return occupied.some(([s, e]) => start < e && end > s);
    }

    for (const c of candidates) {
      let searchFrom = 0;
      while (searchFrom < lowerText.length) {
        const idx = lowerText.indexOf(c.lower, searchFrom);
        if (idx < 0) break;
        const end = idx + c.lower.length;
        // 若为纯 ASCII 词（如 SSRI / ARNI / 999），校验边界防止匹配英文子串
        const isAscii = /^[a-z0-9-]+$/i.test(c.lower);
        let boundaryOk = true;
        if (isAscii) {
          const prev = idx > 0 ? lowerText[idx - 1] : " ";
          const next = end < lowerText.length ? lowerText[end] : " ";
          if (/[a-z0-9]/i.test(prev) || /[a-z0-9]/i.test(next)) boundaryOk = false;
        }
        if (boundaryOk && !overlaps(idx, end)) {
          occupied.push([idx, end]);
          if (!seenDrugIds.has(c.drug.id)) {
            seenDrugIds.add(c.drug.id);
            matched.push({ drug: c.drug, matchedTerm: text.slice(idx, end), start: idx, end });
          }
          break;
        }
        searchFrom = idx + 1;
      }
    }

    // 按文本中自然出现顺序排序
    matched.sort((a, b) => a.start - b.start);

    // 推断特殊人群护栏提示
    let suggestedPopulation = null;
    if (/孕妇|怀孕|备孕|早孕|妊娠|孕期/.test(text)) suggestedPopulation = "pregnant";
    else if (/哺乳期|母乳|喂奶/.test(text)) suggestedPopulation = "lactating";
    else if (/儿童|宝宝|小孩|小朋友|岁儿童|未成年/.test(text)) suggestedPopulation = "pediatric";
    else if (/老人|长辈|老爸|爸爸|妈妈|外婆|爷爷|奶奶|65岁|70岁|75岁|80岁/.test(text)) suggestedPopulation = "elderly";

    return { emergencyHit, matched, suggestedPopulation };
  }

  // 8. V5.0 新增：循证 What-If 安全替代讨论对比引擎（严格不篡改原方案）
  function simulateWhatIfAlternative(drugIds, unknownNames = [], labInput = null, population = "adult", ruleKey) {
    const KB = getKB();
    const spec = KB.whatIfAlternatives && KB.whatIfAlternatives[ruleKey];
    if (!spec) return null;

    const beforeAudit = runDrugAuditEngine(drugIds, unknownNames, labInput, population);
    const beforeAll = [...beforeAudit.popAlerts, ...beforeAudit.labAlerts, ...beforeAudit.alerts];

    const removedIds = spec.removeIds.filter((id) => drugIds.includes(id));
    if (removedIds.length === 0) return null;

    const simIds = drugIds.filter((id) => !removedIds.includes(id));
    if (spec.addId && !simIds.includes(spec.addId)) {
      simIds.push(spec.addId);
    }

    const afterAudit = runDrugAuditEngine(simIds, unknownNames, labInput, population);
    const afterAll = [...afterAudit.popAlerts, ...afterAudit.labAlerts, ...afterAudit.alerts];

    const beforeHigh = beforeAll.filter((a) => a.severity === "high").length;
    const afterHigh = afterAll.filter((a) => a.severity === "high").length;
    const beforeMed = beforeAll.filter((a) => a.severity === "medium").length;
    const afterMed = afterAll.filter((a) => a.severity === "medium").length;

    const afterKeys = new Set(afterAll.map((a) => a.key));
    const beforeKeys = new Set(beforeAll.map((a) => a.key));
    const resolvedAlerts = beforeAll.filter((a) => !afterKeys.has(a.key));
    const newAlerts = afterAll.filter((a) => !beforeKeys.has(a.key));

    const removedNames = removedIds.map((id) => {
      const d = KB.drugs.find((x) => x.id === id);
      return d ? d.name.split("（")[0] : id;
    });
    const addedDrug = spec.addId ? KB.drugs.find((x) => x.id === spec.addId) : null;

    return {
      ruleKey,
      removedNames,
      addedName: addedDrug ? addedDrug.name : null,
      beforeHigh,
      afterHigh,
      beforeMed,
      afterMed,
      deltaHigh: afterHigh - beforeHigh,
      deltaMed: afterMed - beforeMed,
      resolvedAlerts,
      newAlerts,
      rationale: spec.rationale,
      disclaimer: "本模拟仅呈现公开指南中的低干扰药学讨论方向，供复诊时向执业医师或药师提问核对，切勿自行购药替换或停药。"
    };
  }

  // 9. HL7 FHIR R4 标准脱敏 Bundle 构造器
  function buildFhirBundle(stateSnapshot, auditResult) {
    const KB = getKB();
    const nowIso = new Date().toISOString();
    const entries = [];

    entries.push({
      fullUrl: "urn:uuid:patient-deidentified",
      resource: {
        resourceType: "Patient",
        id: "deidentified-subject",
        meta: { security: [{ system: "http://terminology.hl7.org/CodeSystem/v3-Confidentiality", code: "R", display: "restricted (de-identified)" }] },
        gender: stateSnapshot.labs.sex === "female" ? "female" : "male",
        extension: [
          ...(stateSnapshot.labs.age ? [{ url: "https://medwise.example/fhir/age-years", valueInteger: parseInt(stateSnapshot.labs.age, 10) }] : []),
          { url: "https://medwise.example/fhir/special-population", valueCode: stateSnapshot.population }
        ]
      }
    });

    auditResult.selectedDrugs.forEach((d, idx) => {
      entries.push({
        fullUrl: `urn:uuid:med-${idx + 1}`,
        resource: {
          resourceType: "MedicationStatement",
          id: `med-${d.id}`,
          status: "active",
          subject: { reference: "urn:uuid:patient-deidentified" },
          medicationCodeableConcept: {
            text: d.name,
            coding: [{ system: "https://api.fda.gov/drug", code: d.enName || d.id, display: d.name }]
          },
          dosage: [{ text: d.timingNote || d.tip }]
        }
      });
    });

    const l = stateSnapshot.labs;
    const egfrObj = calculateEGFR(l.age, l.sex, l.scr, l.scrUnit);
    if (egfrObj) {
      entries.push({
        fullUrl: "urn:uuid:obs-egfr",
        resource: {
          resourceType: "Observation",
          id: "obs-egfr-ckdepi2021",
          status: "final",
          category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory" }] }],
          code: { coding: [{ system: "http://loinc.org", code: "98979-8", display: "Glomerular filtration rate/1.73 sq M.predicted [Volume Rate/Area] by Creatinine-based formula (CKD-EPI 2021)" }] },
          subject: { reference: "urn:uuid:patient-deidentified" },
          effectiveDateTime: nowIso,
          valueQuantity: { value: egfrObj.val, unit: "mL/min/1.73m2", system: "http://unitsofmeasure.org", code: "mL/min/{1.73_m2}" }
        }
      });
    }

    KB.labIndicators.forEach((meta) => {
      if (l[meta.key] !== "") {
        const unit = meta.key === "scr" ? l.scrUnit : meta.defaultUnit;
        entries.push({
          fullUrl: `urn:uuid:obs-${meta.key}`,
          resource: {
            resourceType: "Observation",
            id: `obs-${meta.key}`,
            status: "final",
            code: { coding: [{ system: "http://loinc.org", code: meta.loinc, display: meta.name }] },
            subject: { reference: "urn:uuid:patient-deidentified" },
            effectiveDateTime: nowIso,
            valueQuantity: { value: parseFloat(l[meta.key]), unit }
          }
        });
      }
    });

    [...auditResult.popAlerts, ...auditResult.labAlerts, ...auditResult.alerts].forEach((a, idx) => {
      entries.push({
        fullUrl: `urn:uuid:issue-${idx + 1}`,
        resource: {
          resourceType: "DetectedIssue",
          id: `issue-${a.key}`,
          status: "final",
          severity: a.severity === "high" ? "high" : a.severity === "medium" ? "moderate" : "low",
          patient: { reference: "urn:uuid:patient-deidentified" },
          detail: `${a.title} — ${a.plainSummary}`,
          reference: a.source
        }
      });
    });

    return {
      resourceType: "Bundle",
      id: "medwise-deidentified-summary",
      type: "collection",
      timestamp: nowIso,
      meta: { profile: ["http://hl7.org/fhir/StructureDefinition/Bundle"] },
      entry: entries
    };
  }

  // 10. V5.0 升级：3 渠道合规科普内容工坊（小红书 / 家庭微信群 / 公众号深度解析）
  function generateCompliantPostDraft(selectedDrugs, allAlerts, popLabel, channel = "xiaohongshu") {
    const topAlert = allAlerts.find((a) => a.severity === "high" || a.severity === "medium");
    let focusNames = [];
    if (topAlert) {
      if (Array.isArray(topAlert.matchedDrugs) && topAlert.matchedDrugs.length > 0) {
        focusNames = topAlert.matchedDrugs.map((n) => n.split("（")[0]);
      } else {
        focusNames = selectedDrugs
          .filter((d) => {
            const shortN = d.name.split("（")[0].split(" / ")[0];
            return topAlert.title.includes(shortN) || topAlert.plainSummary.includes(shortN);
          })
          .map((d) => d.name.split("（")[0]);
      }
    }
    if (focusNames.length === 0) {
      focusNames = selectedDrugs.map((d) => d.name.split("（")[0]).slice(0, 3);
    }
    const names = [...new Set(focusNames)].slice(0, 3).join(" + ") || "常见家庭常备药";
    const questionLines =
      topAlert && topAlert.doctorQuestions
        ? topAlert.doctorQuestions.map((q) => `• ${q}`)
        : [`• “医生 / 药师，请帮我核对一下目前在吃的这些药，有没有成分重复或需要错开服用时间的？”`];
    const cite = topAlert ? topAlert.source : "NMPA 公开药品说明书与 OpenFDA 合理用药指南";

    let bodyLines = [];
    if (channel === "family_wechat") {
      bodyLines = [
        `【给家人的用药小提醒】关于「${names}」的吃药注意事项`,
        ``,
        `爸妈 / 家人，我刚帮咱们查了一下药盒说明书（适用人群：${popLabel}），有件事特别提醒一下：`,
        topAlert
          ? `1. 重点留意：同时用到「${names}」时，${topAlert.plainSummary}`
          : `1. 服药时间：几种药尽量按医生交代错开空腹、随餐和睡前时段，避免混在一把吞影响吸收。`,
        `2. 千万别自己随便停药：慢病处方药一定要按原医嘱继续，不要看了科普就擅自停掉。`,
        `3. 下次去医院复诊，可以直接把下面这句话拿给医生或药师核对：`,
        ...questionLines,
        ``,
        `（说明：以上根据国家药监局公开说明书整理，仅作就医沟通参考，具体调整以主治医生面诊为准。）`
      ];
    } else if (channel === "wechat_article") {
      bodyLines = [
        `【临床药学深度解析】「${names}」联用风险与门诊用药核对要点`,
        ``,
        `一、适用场景与人群定位`,
        `本文面向「${popLabel}」常见多药管理场景，梳理「${names}」在真实用药过程中容易被忽视的相互作用与依从性要点。`,
        ``,
        `二、药理学与临床机制拆解`,
        topAlert
          ? `• 风险概要：${topAlert.plainSummary}\n• 药学机制：${topAlert.mechanism}`
          : `• 药学原则：遵循时辰药理学与吸收约束——空腹单服药与多价金属阳离子间隔 ≥4 小时，利尿剂与糖皮质激素安排清晨，短效他汀安排睡前。`,
        ``,
        `三、复诊沟通核对清单（供医患协作参考）`,
        ...questionLines,
        ``,
        `四、公开循证参考信源`,
        `• ${cite}`,
        ``,
        `合规声明：本文内容仅用于合理用药科普教育与就医前信息整理，不构成个体化诊疗或处方指导；任何处方药物调整请务必由执业医师或临床药师面诊评估，切勿自行停药。`
      ];
    } else {
      const title = topAlert
        ? `【药学科普】正在用「${names}」？这条隐蔽的合理用药提醒建议转给家人看`
        : `【家庭合理用药清单】「${names}」怎样错开时间服用更科学？一文梳理清楚`;
      bodyLines = [
        title,
        ``,
        `适用人群参考：${popLabel}`,
        ``,
        `【为什么很多人容易踩坑】`,
        topAlert
          ? `不少人买药只看包装名字，容易忽略背后的有效成分或代谢通路冲突。比如同时涉及「${names}」时：${topAlert.plainSummary}`
          : `不同药物在体内的吸收条件和作用节律差异很大，如果集中同时吞服，可能影响吸收或加重胃肠及夜间起夜负担。`,
        ``,
        `【药理要点（白话拆解）】`,
        topAlert
          ? `• 核心机制：${topAlert.mechanism}`
          : `• 核心原则：空腹单服药与钙铁剂错开 ≥4 小时；利尿剂 / 激素放清晨；短效他汀放睡前；复方感冒药严禁重复叠加。`,
        ``,
        `【复诊可以直接这样问医生 / 药师】`,
        ...questionLines,
        ``,
        `公开信源参考：${cite}`,
        ``,
        `科普声明：本文仅作大众合理用药科普与医患沟通参考，不替代执业医师 / 药师面对面诊疗；慢病处方药切勿自行停药或更改剂量，有任何不适请及时就医。`,
        `#合理用药 #家庭药箱 #用药安全 #医药科普 #慢病管理`
      ];
    }

    const draft = bodyLines.join("\n");
    const lintCheck = lintMedicalText(draft);
    return { draft, lintCheck };
  }

  return {
    checkEmergencyText,
    lintMedicalText,
    calculateEGFR,
    calculateApapBurden,
    runDrugAuditEngine,
    generateDailySchedule,
    buildScheduleICS,
    parseRegimenText,
    simulateWhatIfAlternative,
    buildFhirBundle,
    generateCompliantPostDraft
  };
})();
