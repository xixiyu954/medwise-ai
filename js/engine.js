/**
 * 「药懂你（MedWise）」V2.5 确定性医疗核心引擎（零后端 · 无幻觉算法层）
 * 包含：
 *  1. 急症红线前置拦截器
 *  2. 医疗科普文案合规自审器（Compliance Linter）
 *  3. CKD-EPI 2021 无种族因子 eGFR 确定性计算器
 *  4. 对乙酰氨基酚（APAP）单日典型累积剂量估算器
 *  5. 多药 × 复方成分 × 特殊人群（孕/哺/儿/Beers 2023）× 检验指标四维审方引擎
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

  // 2. 医疗科普 / AI 输出合规自审器（Compliance Linter）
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
    let note = "单药按说明书常规频次未超国内 OTC 成人日上限（2000mg），但请勿自行加量或叠加其他感冒退烧药。";
    if (sources.length >= 2 && totalMg >= 2000) {
      level = "high";
      note = "叠加后已接近或超过国内 OTC 常规日上限（2000mg），且存在明显急性肝损伤风险！严禁同时服用多种含对乙酰氨基酚药物！";
    } else if (sources.length >= 2) {
      level = "high";
      note = "存在多种含对乙酰氨基酚药物叠加！哪怕单次看起来剂量不大，连吃数日或叠加退烧加量极易突破安全阈值！";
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

  // 5. 四维综合审方规则引擎
  function runDrugAuditEngine(drugIds, unknownNames = [], labInput = null, population = "adult") {
    const KB = getKB();
    const selectedDrugs = drugIds
      .map((id) => KB.drugs.find((d) => d.id === id))
      .filter(Boolean);

    const alerts = [];
    const popAlerts = [];
    const labAlerts = [];

    // A. 未收录药品保守拒答（防幻觉）
    if (unknownNames.length > 0) {
      alerts.push({
        key: "unknown_refusal",
        severity: "unknown",
        title: `暂未收录药品安全拒答：${unknownNames.join("、")}`,
        plainSummary:
          "为严防医疗 AI 幻觉误导，本工具对知识库暂未收录的偏方、生僻中成药或新药绝不盲目承诺“安全”。请核对纸质说明书或咨询执业药师。",
        mechanism:
          "循证策略规范：当知识库未命中对应实体时触发保守拒答分支，避免通用大模型编造成分或遗漏隐含毒性。",
        doctorQuestions: [
          `“药师，我手里这款「${unknownNames[0]}」的具体有效成分是什么？能和我现在吃的慢病药一起吃吗？”`
        ],
        source: "MedWise 循证医疗防幻觉策略规范 v2.5"
      });
    }

    // 汇总全部类别与成分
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

    // B. 特殊人群安全护栏（孕妇/哺乳/儿童/65岁+Beers）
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

    // C. 活性成分重复叠加检测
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

    // D. 26 条经典 DDI / 三联 / 中西药 / 饮食相互作用规则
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

    // E. 检验指标 × 用药跨模块联动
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
            plainSummary: "您的估算肾小球滤过率低于 30，临床指南明确此时禁用二甲双胍，以防乳酸酸中毒！请尽快携化验单找医生更换降糖方案。",
            mechanism: "二甲双胍几乎全部经肾脏原形排泄，CKD 4–5 期（eGFR < 30 mL/min/1.73m²）清除显著受阻。",
            doctorQuestions: ["“医生，我算出的 eGFR 低于 30，目前在吃的二甲双胍是否需要尽快停换为护肾降糖方案？”"],
            source: "OpenFDA Metformin Boxed Warning & KDIGO 2024"
          });
        } else if (egfrObj.val < 45 && allClasses.has("biguanide")) {
          labAlerts.push({
            key: "lab_egfr_metformin_45",
            severity: "medium",
            title: `肾功能减量评估：eGFR ≈ ${egfrObj.val}（30–44）叠加「二甲双胍」`,
            plainSummary: "肾功能处于中重度下降区间（30–44），指南通常不建议新启二甲双胍；已在用者需医生评估减量并加密复查。",
            mechanism: "eGFR 30–44 mL/min/1.73m² 属于二甲双胍减量慎用区间。",
            doctorQuestions: ["“医生，我的 eGFR 在 30–44 之间，二甲双胍剂量需要减半或调整吗？”"],
            source: "ADA 糖尿病诊疗标准 & KDIGO"
          });
        }

        if (egfrObj.val < 60 && allClasses.has("nsaid")) {
          labAlerts.push({
            key: "lab_egfr_nsaid",
            severity: "high",
            title: `伤肾用药联动预警：eGFR ≈ ${egfrObj.val}（<60）叠加「NSAIDs 止痛药」`,
            plainSummary: "肾功能已有下降趋势时，服用布洛芬、双氯芬酸或塞来昔布会进一步减少肾脏血流，极易加重肾损伤！",
            mechanism: "肾功受损者肾灌注高度依赖前列腺素代偿扩张入球小动脉，NSAIDs 抑制 COX 致肾小球滤过压骤降。",
            doctorQuestions: ["“医生，我肾功能偏低，发烧或关节痛时应选什么更安全的替代止痛退烧药？”"],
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
            plainSummary: "转氨酶已明显高于正常上限 3 倍，此时继续服他汀可能加重肝损，请尽快复诊由医生评估暂停并排查原因。",
            mechanism: "活动性肝病或不明原因血清转氨酶持续升高 >3×ULN 时，他汀类多属禁忌或须暂停评估。",
            doctorQuestions: [`“医生，我 ALT 达到 ${alt}，每天吃的他汀现在是否需要暂停并复查肝功能？”`],
            source: "OpenFDA Statin Liver Enzyme Warning"
          });
        }
        if (allIngredients.has("acetaminophen")) {
          labAlerts.push({
            key: "lab_alt_apap",
            severity: "high",
            title: `肝损伤用药联动：转氨酶 ALT = ${alt} U/L 叠加含「对乙酰氨基酚」药物`,
            plainSummary: "肝细胞当前已有明显受损信号，服用含对乙酰氨基酚的感冒退烧药极易雪上加霜，请立即避免叠加并咨询医生。",
            mechanism: "肝酶显著升高时代谢解毒储备下降，对乙酰氨基酚常规剂量亦可能诱发药物性肝损伤（DILI）。",
            doctorQuestions: ["“医生，我转氨酶偏高，感冒发烧如何安全处理？”"],
            source: "中华医学会药物性肝损伤诊治指南"
          });
        }
      }

      if (k > 5.0 && (allClasses.has("k_sparing_diuretic") || allClasses.has("raas"))) {
        labAlerts.push({
          key: "lab_k_high",
          severity: "high",
          title: `高钾血症联动预警：血钾 K⁺ = ${k} mmol/L 叠加「螺内酯 / 沙坦 / 普利类」`,
          plainSummary: "血钾高于 5.0 且联用留钾药物，高血钾可能引发危险心律失常，请尽快联系医生复查电解质与心电图并调整方案。",
          mechanism: "血钾 >5.0 伴 RAAS 抑制剂或螺内酯联用进一步阻断肾排钾。",
          doctorQuestions: [`“医生，我血钾已经 ${k} 了，正在吃的螺内酯/沙坦类是否需要立刻调整？”`],
          source: "ESC 心衰与电解质管理指南"
        });
      }

      if (k > 0 && k < 3.5 && (allClasses.has("diuretic") || allClasses.has("digoxin_drug"))) {
        labAlerts.push({
          key: "lab_k_low",
          severity: allClasses.has("digoxin_drug") ? "high" : "medium",
          title: `低钾血症联动预警：血钾 K⁺ = ${k} mmol/L 叠加「排钾利尿剂 / 地高辛」`,
          plainSummary: allClasses.has("digoxin_drug")
            ? "极高危！血钾偏低同时服用地高辛极易立刻诱发致命性洋地黄中毒与心律失常，请尽快就医补钾监测！"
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
          plainSummary: "尿酸偏高时使用含氢氯噻嗪的降压药可能阻碍尿酸排出、诱发痛风，复诊可请医生评估痛风友好方案。",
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
          plainSummary: "血糖低于 3.9 低血糖红线！联用消渴丸或格列美脲极易再发危险低血糖，请尽快请医生下调方案并随身备糖果。",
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
          plainSummary: "凝血比值 INR 明显超标，极易出现内出血或严重瘀斑！请尽快联系抗凝门诊评估减停华法林，严禁叠加止痛药或丹参三七。",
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

  return {
    checkEmergencyText,
    lintMedicalText,
    calculateEGFR,
    calculateApapBurden,
    runDrugAuditEngine
  };
})();
