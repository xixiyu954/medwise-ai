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

  // 5. 五维综合审方引擎（75 项药库 × 44 条规则 × 13 条人群护栏 × CPIC PGx 基因 × 检验联动）
  function runDrugAuditEngine(drugIds, unknownNames = [], labInput = null, population = "adult", pgxMarkers = []) {
    const KB = getKB();
    const selectedDrugs = drugIds
      .map((id) => KB.drugs.find((d) => d.id === id))
      .filter(Boolean);

    const alerts = [];
    const popAlerts = [];
    const pgxAlerts = [];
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
            title: `重度肾损禁忌联动：eGFR ≈ ${egfrObj.val}（<35）叠加「阿仑膦酸钠 / 唑来膦酸（密固达）」`,
            plainSummary: "eGFR 低于 35 时严禁使用唑来膦酸（防急性肾小管坏死肾衰）且不建议用阿仑膦酸钠，建议骨松专科评估肾脏友好替代方案。",
            mechanism: "双膦酸盐经肾原形排泄，CrCl/eGFR < 35 mL/min 属明确禁忌或不推荐区间。",
            doctorQuestions: ["“医生，我 eGFR 低于 35，福善美/密固达这类双膦酸盐肾损禁忌，骨质疏松该如何调整方案？”"],
            source: "OpenFDA Reclast & Fosamax Renal Impairment Contraindication"
          });
        }

        if (egfrObj.val < 30 && allClasses.has("denosumab_drug")) {
          labAlerts.push({
            key: "lab_egfr_denosumab",
            severity: "high",
            title: `FDA 2024 黑框低钙红线：eGFR ≈ ${egfrObj.val}（<30）叠加「地舒单抗（普罗力）」`,
            plainSummary: "CKD 4–5 期重度肾损患者注射地舒单抗极易诱发危及生命的严重低钙血症（手足抽搐、喉痉挛与心律失常）！注射前必须先查血钙、维生素 D、PTH 并由专科评估足量补钙！",
            mechanism: "重度 CKD 伴肾性骨病高转换状态下强力抑制破骨吸收引发骨饥饿与血钙断崖骤降。",
            doctorQuestions: ["“医生，我 eGFR 低于 30，打地舒单抗（普罗力）前是否必须先查血钙、维 D 和甲状旁腺激素并在注射后严密复查血钙？”"],
            source: "FDA 2024 Prolia (Denosumab) Boxed Warning for Severe Hypocalcemia in Advanced CKD"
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

        // V9.0 新增多专科肾功能联动（Paxlovid / 达比加群 / 非奈利酮 / 碳酸锂 / 普瑞巴林 / 恩替卡韦 / 胰岛素）
        if (egfrObj.val < 60 && allClasses.has("paxlovid_ritonavir")) {
          const isBan = egfrObj.val < 30;
          labAlerts.push({
            key: "lab_egfr_paxlovid",
            severity: "high",
            title: isBan
              ? `重度肾损禁用红线：eGFR ≈ ${egfrObj.val}（<30）叠加「Paxlovid（奈玛特韦/利托那韦）」`
              : `中度肾损减半剂量警示：eGFR ≈ ${egfrObj.val}（30–59）叠加「Paxlovid」`,
            plainSummary: isBan
              ? "FDA 与国内说明书明确：eGFR < 30 重度肾功能不全不推荐使用 Paxlovid，请感染科改选不受肾清除限制的抗病毒方案！"
              : "eGFR 处于 30–59 区间时，Paxlovid 必须由医生下调为减量包装（奈玛特韦 150mg + 利托那韦 100mg q12h），切勿按常规两片奈玛特韦服用！",
            mechanism: "奈玛特韦主要经肾原形排泄，中重度肾损下血药浓度倍增。",
            doctorQuestions: ["“医生，我估算 eGFR 偏低，开具 Paxlovid 是不是必须按肾功能减半剂型或改选其他抗病毒药？”"],
            source: "FDA Paxlovid Prescribing Information (Renal Dosing)"
          });
        }

        if (egfrObj.val < 30 && allClasses.has("dabigatran_capsule")) {
          labAlerts.push({
            key: "lab_egfr_dabigatran",
            severity: "high",
            title: `重度肾损抗凝禁用：eGFR ≈ ${egfrObj.val}（<30）叠加「达比加群酯 / 阿哌沙班」`,
            plainSummary: "达比加群约 80% 经肾排出，eGFR < 30 属明确禁忌以防致命大出血；阿哌沙班在重度肾损下亦须专科严格核定减量或换药！",
            mechanism: "肾清除受阻致直接抗凝药血浆暴露量显著攀升。",
            doctorQuestions: ["“医生，我 eGFR 低于 30，目前的新型口服抗凝药是否需停用达比加群或调整为更安全的抗凝方案？”"],
            source: "ESC 房颤抗凝指南 & OpenFDA Pradaxa Label"
          });
        }

        if (egfrObj.val < 25 && allClasses.has("finerenone_drug")) {
          labAlerts.push({
            key: "lab_egfr_finerenone",
            severity: "high",
            title: `糖肾新药启动红线：eGFR ≈ ${egfrObj.val}（<25）叠加「非奈利酮（可申达）」`,
            plainSummary: "指南与说明书不建议在 eGFR < 25 时启动非奈利酮治疗，以防严重高血钾与肾功能急性波动，请肾内科专科评估。",
            mechanism: "终末期肾损排钾能力显著受限，MRA 高钾风险倍增。",
            doctorQuestions: ["“医生，我目前 eGFR 低于 25，非奈利酮是否需要暂停并密切监测血钾？”"],
            source: "KDIGO 2024 CKD Guideline & OpenFDA Kerendia Label"
          });
        }

        if (egfrObj.val < 60 && (allClasses.has("lithium_drug") || allClasses.has("gabapentinoid") || allClasses.has("hbv_antiviral"))) {
          labAlerts.push({
            key: "lab_egfr_specialty_renal",
            severity: allClasses.has("lithium_drug") ? "high" : "medium",
            title: `肾清除蓄积警示：eGFR ≈ ${egfrObj.val}（<60）叠加「碳酸锂 / 加巴喷丁普瑞巴林 / 恩替卡韦」`,
            plainSummary: "上述药物主要经肾脏原形排泄！eGFR < 60 易致碳酸锂中毒、普瑞巴林重度嗜睡跌倒，eGFR < 50 时恩替卡韦须拉长给药间隔，请专科重新核定剂量！",
            mechanism: "肾小球滤过率下降直接延长肾排泄型药物清除半衰期。",
            doctorQuestions: ["“医生，我目前 eGFR 低于 60，碳酸锂/普瑞巴林/恩替卡韦是否需要下调剂量或拉长间隔？”"],
            source: "KDIGO CKD Drug Dosing & OpenFDA Labeling"
          });
        }

        if (egfrObj.val < 30 && allClasses.has("insulin_drug")) {
          labAlerts.push({
            key: "lab_egfr_insulin",
            severity: "high",
            title: `重度肾损低血糖红线：eGFR ≈ ${egfrObj.val}（<30）叠加「胰岛素注射笔」`,
            plainSummary: "肾脏负责降解约 30%–40% 的外源胰岛素！重度肾功下降会令胰岛素在体内作用时间明显延长，极易突发夜间严重低血糖，常须内分泌科下调单位数！",
            mechanism: "肾小管胰岛素降解及肾糖异生代偿双双下降。",
            doctorQuestions: ["“医生，我 eGFR 降到 30 以下后，目前胰岛素注射单位是否需要适当减量并加密测睡前与夜间血糖？”"],
            source: "KDIGO Diabetes in CKD Guideline"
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
        if (allClasses.has("hepatotoxic_high")) {
          labAlerts.push({
            key: "lab_alt_specialty_hepato",
            severity: "high",
            title: `专科药物性肝损联动：ALT = ${alt} U/L（>3×正常上限）叠加「异烟肼 / 来氟米特 / 甲亢药」`,
            plainSummary: "抗结核异烟肼、风湿来氟米特与甲亢抗甲状腺药均属高肝损警戒药物！ALT 超正常上限 3 倍须立即联系专科医生评估停药保肝与换药！",
            mechanism: "药物或其活性代谢物诱发肝细胞坏死或胆汁淤积型 DILI。",
            doctorQuestions: [`“医生，我复查 ALT 已达 ${alt}，目前用的异烟肼/来氟米特/甲亢药是否必须立即暂停并护肝处理？”`],
            source: "中华医学会药物性肝损伤诊治指南 & OpenFDA Boxed Warnings"
          });
        }
      }

      if (k > 5.0 && (allClasses.has("k_sparing_diuretic") || allClasses.has("raas"))) {
        labAlerts.push({
          key: "lab_k_high",
          severity: "high",
          title: `高钾血症联动预警：血钾 K⁺ = ${k} mmol/L 叠加「非奈利酮 / 螺内酯 / 沙坦 / 普利 / 诺欣妥」`,
          plainSummary: "血钾高于 5.0 且联用留钾药物，高血钾可能引发危险心律失常，请尽快联系医生复查电解质与心电图（非奈利酮在 K⁺ > 5.5 须立即暂停）。",
          mechanism: "血钾 >5.0 伴 RAAS 抑制剂、ARNI、螺内酯或非奈利酮联用进一步阻断肾排钾。",
          doctorQuestions: [`“医生，我血钾已经 ${k} 了，正在吃的非奈利酮/螺内酯/沙坦/诺欣妥是否需要立刻调整？”`],
          source: "KDIGO 2024 & ESC 心衰与电解质管理指南"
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

    // 药物基因组学 CPIC PGx 精准护栏（V7.0）
    if (Array.isArray(pgxMarkers) && pgxMarkers.length > 0 && selectedDrugs.length > 0 && Array.isArray(KB.pgxRules)) {
      const markerSet = new Set(pgxMarkers);
      const selectedIdSet = new Set(selectedDrugs.map((d) => d.id));
      KB.pgxRules.forEach((rule) => {
        if (markerSet.has(rule.markerId)) {
          const hitDrugs = selectedDrugs.filter((d) => (rule.matchDrugIds || []).includes(d.id));
          if (hitDrugs.length > 0 && selectedIdSet.size > 0) {
            pgxAlerts.push({
              key: rule.id,
              severity: rule.severity,
              title: rule.title,
              matchedDrugs: hitDrugs.map((x) => x.name),
              plainSummary: `涉及在用药物：${hitDrugs.map((x) => x.name).join("、")}。${rule.plainSummary}`,
              mechanism: rule.mechanism,
              doctorQuestions: rule.doctorQuestions,
              source: rule.source
            });
          }
        }
      });
    }

    const order = { high: 1, medium: 2, unknown: 3, info: 4, safe: 5 };
    popAlerts.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));
    pgxAlerts.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));
    alerts.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));
    labAlerts.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));

    const apapBurden = calculateApapBurden(selectedDrugs);
    return { selectedDrugs, popAlerts, pgxAlerts, alerts, labAlerts, apapBurden };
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
        const isPeriodicInjection = d.weeklyKind === "periodic_injection";
        weeklySpecial.push({
          drug: d,
          severity: isWeeklyInjection ? "info" : "high",
          badge: isPeriodicInjection
            ? d.id === "denosumab"
              ? "每 6 个月皮下注射 1 次（严禁逾期延迟防反跳骨折）"
              : "每年静脉滴注 1 次（非每日用药）"
            : isWeeklyInjection
            ? "每周固定 1 天皮下注射（周制剂）"
            : "每周仅服 1 次（防每日误服）",
          note: d.timingNote
        });
        solverHighlights.push(
          isPeriodicInjection
            ? `已将长效抗骨松注射剂「${d.name}」移出每日表（${d.id === "denosumab" ? "每 6 个月严禁推迟超 7 个月防反跳椎体骨折" : "每年 1 次需先核查 eGFR ≥ 35"}）。`
            : isWeeklyInjection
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

      // 约束 1：钙片 / 铁剂 / 达喜 / 孕期铁剂与清晨优甲乐 / 福善美 / 左氧氟沙星自动错开至午餐
      if (d.id === "calcium_iron" || d.id === "folic_acid_iron_prenatal") {
        if (has4hGapDrug) {
          targetSlot = "lunch";
          badges.push("已自动与清晨优甲乐 / 福善美错开 ≥4 小时防螯合");
          effectiveNote = "午餐随餐或餐后服用，已确保与清晨空腹优甲乐 / 阿仑膦酸钠拉足 ≥4 小时安全间隔";
          solverHighlights.push(`约束求解生效：已将「${d.name.split("（")[0]}」自动移至午餐后，确保与清晨空腹优甲乐 / 阿仑膦酸钠间隔 ≥4 小时。`);
        } else if (has2hGapDrug) {
          targetSlot = "lunch";
          badges.push("已自动与早餐抗菌药/左旋多巴错开 ≥2–4 小时防螯合");
          effectiveNote = "午餐随餐或餐后服用，已与早餐药物安全错开 ≥2–4 小时防金属离子螯合降效";
          solverHighlights.push(`约束求解生效：已将「${d.name.split("（")[0]}」与早餐药物自动错开 ≥2–4 小时。`);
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
      if (d.id === "entecavir") {
        targetSlot = "bedtime";
        badges.push("严格空腹（距餐前餐后 ≥2 小时，切勿擅停）");
      }
      if (d.id === "levodopa_benserazide") badges.push("餐前 30–60 分钟空腹（避开高蛋白肉蛋奶）");
      if (d.id === "smecta_montmorillonite") {
        targetSlot = "lunch";
        badges.push("两餐间温水单服 · 与其他口服药错开 ≥2 小时");
        if (selectedDrugs.length > 1) {
          solverHighlights.push("约束求解生效：已将「蒙脱石散（思密达）」隔离至两餐间单服，严防物理吸附同服处方药导致失效。");
        }
      }
      if (d.id === "tamsulosin") {
        targetSlot = "bedtime";
        badges.push("锁定睡前整粒吞服 · 防起夜头晕摔倒");
      }
      if (d.id === "montelukast") {
        targetSlot = "bedtime";
        badges.push("锁定睡前服用 · 留意情绪与睡眠变化");
      }
      if (d.id === "tiotropium_lama") badges.push("吸入用胶囊 · 严禁口服吞咽");
      if (d.id === "ics_laba_inhaler") badges.push("每次吸入后务必清水彻底漱口吐出");
      if (d.id === "apixaban_dabigatran") badges.push("达比加群胶囊严禁拆开或咀嚼");
      if (d.id === "doxycycline_minocycline") badges.push("200mL 水直立吞服 ≥30 分钟 · 避奶制品与暴晒");
      if (d.id === "bismuth_pectin") badges.push("餐前 30 分钟温水单服（大便发黑属正常反应）");
      if (d.id === "timolol_eyedrop") badges.push("滴后按压内眼角泪囊 1–2 分钟 · 开封限用 28 天");
      if (d.id === "latanoprost_eyedrop") {
        targetSlot = "bedtime";
        badges.push("锁定睡前 1 滴 · 开封室温限用 28 天");
      }
      if (d.id === "oxymetazoline_nasal") badges.push("连续使用严限 ≤3–7 天（防药物性鼻炎反跳）");
      if (d.id === "progesterone_dydrogesterone") {
        targetSlot = "bedtime";
        badges.push("锁定睡前远离高脂餐（防眩晕跌倒）");
      }
      if (d.id === "topical_steroid_strong") badges.push("面部/婴幼儿皮肤勿久涂 · 严禁涂抹真菌癣");
      if (d.id === "tacrolimus_ointment") badges.push("外用期间避饮酒与暴晒（防面部潮红灼热）");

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

    // V7.0 Pharmacogenomic Observations (LOINC PGx)
    if (Array.isArray(stateSnapshot.pgxMarkers) && stateSnapshot.pgxMarkers.length > 0 && Array.isArray(KB.pgxMarkers)) {
      stateSnapshot.pgxMarkers.forEach((mid) => {
        const meta = KB.pgxMarkers.find((m) => m.id === mid);
        if (!meta) return;
        entries.push({
          fullUrl: `urn:uuid:obs-pgx-${meta.id}`,
          resource: {
            resourceType: "Observation",
            id: `obs-pgx-${meta.id}`,
            status: "final",
            category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory" }] }],
            code: { coding: [{ system: "http://loinc.org", code: meta.loinc, display: meta.label }] },
            subject: { reference: "urn:uuid:patient-deidentified" },
            effectiveDateTime: nowIso,
            valueString: meta.label
          }
        });
      });
    }

    [...(auditResult.pgxAlerts || []), ...auditResult.popAlerts, ...auditResult.labAlerts, ...auditResult.alerts].forEach((a, idx) => {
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

    // V8.0 ePRO AdverseEvent Resources (Patient-Reported Suspect ADR Log)
    if (Array.isArray(stateSnapshot.eproLogs) && stateSnapshot.eproLogs.length > 0) {
      stateSnapshot.eproLogs.slice(0, 10).forEach((ev, idx) => {
        entries.push({
          fullUrl: `urn:uuid:ae-${idx + 1}`,
          resource: {
            resourceType: "AdverseEvent",
            id: `ae-${ev.symptomId || idx + 1}-${idx + 1}`,
            actuality: "actual",
            subject: { reference: "urn:uuid:patient-deidentified" },
            date: ev.date || nowIso,
            event: { text: ev.symptomLabel || ev.symptomId || "患者自报服药后不适" },
            seriousness: {
              coding: [
                {
                  system: "http://terminology.hl7.org/CodeSystem/adverse-event-seriousness",
                  code: ev.hasRedFlag ? "Serious" : "Non-serious"
                }
              ]
            },
            suspectEntity: (ev.suspectDrugs || []).map((dn) => ({
              instance: { display: dn }
            }))
          }
        });
      });
    }

    // V8.0 Medication Adherence Observation (LOINC 71799-1)
    if (stateSnapshot.adherenceLog && typeof stateSnapshot.adherenceLog === "object" && Object.keys(stateSnapshot.adherenceLog).length > 0) {
      const schedForAdh = generateDailySchedule(auditResult.selectedDrugs || [], []);
      const adhSummary = evaluateAdherenceLog(stateSnapshot.adherenceLog, schedForAdh.slots);
      if (adhSummary.loggedCount > 0) {
        entries.push({
          fullUrl: "urn:uuid:obs-adherence-7d",
          resource: {
            resourceType: "Observation",
            id: "obs-adherence-7d",
            status: "final",
            category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "survey" }] }],
            code: { coding: [{ system: "http://loinc.org", code: "71799-1", display: "Medication adherence 7-day proportion (%)" }] },
            subject: { reference: "urn:uuid:patient-deidentified" },
            effectiveDateTime: nowIso,
            valueQuantity: { value: adhSummary.adherencePct, unit: "%", system: "http://unitsofmeasure.org", code: "%" },
            note: [{ text: adhSummary.summaryText }]
          }
        });
      }
    }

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

  // 11. V6.0 新增：临床漏服补服确定性决策引擎（严防双倍补服事故）
  function evaluateMissedDose(drugId, delayBucket = "mid_2_6h") {
    const KB = getKB();
    const drug = KB.drugs.find((d) => d.id === drugId);
    if (!drug) return null;

    const cls = new Set(drug.classes || []);
    const isShort = delayBucket === "under_2h";
    const isMid = delayBucket === "mid_2_6h";
    const isLong = delayBucket === "over_6h";

    // 默认遵循“半程补服、严禁双倍”原则
    let actionLevel = isLong ? "skip_next" : "take_now";
    let headline = isLong
      ? "建议直接跳过本次漏服，下次按原剂量正常服用（严禁双倍）"
      : "一般可在想起时尽快补服 1 次，之后恢复原规律时间";
    let guidance = isLong
      ? "已距原定服药时间较久或临近下一次服药，此时补服易致血药浓度叠加过量。请跳过漏服剂量，下次切勿吃双倍药量。"
      : "尚未超过两次服药间隔的一半，通常可尽快补服一次；如存在胃部不适或血压血糖波动，请按医嘱观察。";
    let source = "国家药监局公开药品说明书 · 临床药学半程补服共识";

    if (drug.id === "acarbose") {
      actionLevel = "skip_next";
      headline = "若本餐已吃完，直接跳过本次漏服（餐后补服几乎无效）";
      guidance = "阿卡波糖须随第一口主食嚼服才可延缓碳水吸收；若已进餐结束再补吃既起不到控餐后血糖作用，又徒增腹胀排气。下顿正常随第一口饭服，严禁加倍。";
      source = "NMPA 阿卡波糖（拜唐苹）说明书";
    } else if (drug.id === "warfarin") {
      actionLevel = isLong ? "skip_next" : "take_now";
      headline = isLong
        ? "已临近次日服药：直接跳过漏服，严禁次日吃双倍华法林"
        : "若仍在当天想起可尽快补服一次，并记录漏服日期供复查 INR 参考";
      guidance = "华法林属极窄治疗窗抗凝药，补吃双倍极易引发致命大出血！若次日才发现漏服，直接跳过漏服剂量，按原剂量继续，若连续漏服 ≥2 天请立即联系抗凝门诊。";
      source = "CHEST 抗凝指南 & OpenFDA Warfarin Medication Guide";
    } else if (drug.id === "rivaroxaban") {
      actionLevel = isLong ? "skip_next" : "take_now";
      headline = isLong
        ? "已接近次日服药时间：跳过漏服，切勿一次服用双倍剂量"
        : "想起时可尽快补服（15/20mg 尽量随餐），当日不超过医嘱总剂量";
      guidance = "利伐沙班常规每日 1 次（房颤预防卒中）方案如当天漏服可尽快补服一次，次日恢复正常规律，绝不可为弥补漏服而一次吃两倍药量。";
      source = "OpenFDA Xarelto (Rivaroxaban) Prescribing Information";
    } else if (cls.has("sulfonylurea")) {
      actionLevel = isShort ? "take_now" : "skip_next";
      headline = isShort
        ? "刚错过餐前不久且正准备进食：可立即随餐补服"
        : "已过餐点或临近下顿：直接跳过，严禁加倍补服防致命低血糖";
      guidance = "消渴丸、格列美脲等磺脲类呈持续促胰岛素分泌，空腹补服或加倍服用极易诱发严重低血糖昏迷（尤其 65 岁+长辈）。跳过漏服并正常监测指尖血糖即可。";
      source = "中国2型糖尿病防治指南 & NMPA 说明书";
    } else if (drug.id === "levothyroxine") {
      actionLevel = isShort ? "take_now" : "skip_next";
      headline = isShort
        ? "仍在清晨空腹状态（未吃早餐）：可立即清水单服补吃"
        : "已进食早餐或至下午：建议跳过本次，次日清晨空腹正常服（切勿自行双倍）";
      guidance = "左甲状腺素半衰期长达约 7 天，偶漏 1 次不会立刻引起甲功剧烈波动；进食后补服会显著降低吸收。冠心病及老年患者严禁次日自行补吃双倍，以免诱发心悸心绞痛。";
      source = "ATA 甲状腺功能减退诊疗指南 & 优甲乐说明书";
    } else if (drug.id === "alendronate") {
      actionLevel = "caution_consult";
      headline = "每周 1 次制剂：可在次日清晨空腹补服 1 次，严禁同日服 2 片";
      guidance = "若错过本周固定服药日，记住在【次日清晨空腹】用 ≥200mL 白开水整片吞服并直立 ≥30 分钟，随后恢复原定每周那一天；绝不可在同一天吃两片！";
      source = "OpenFDA Fosamax (Alendronate) Weekly Dosing Guide";
    } else if (drug.id === "methotrexate_ra") {
      actionLevel = "caution_consult";
      headline = "高警示每周 1 次用药：超 2 天勿自行补服，严禁一周连服两天";
      guidance = "类风湿/银屑病方案甲氨蝶呤每周仅服 1 天。如晚了 1–2 天内想起可按医嘱补服，若已超过 2 天或接近下周，请直接跳过并咨询风湿科医生，绝对禁止连续两天服药或加倍！";
      source = "ISMP 高警示药品规范 & NMPA 甲氨蝶呤安全警示";
    } else if (drug.id === "semaglutide_glp1") {
      actionLevel = "caution_consult";
      headline = "每周 1 次周制剂：延迟 ≤5 天可补打，距下次 <2 天则跳过";
      guidance = "司美格鲁肽每周固定 1 天注射。若距原定注射日不超过 5 天，可尽快补注 1 次；若超过 5 天（距下一次原定注射不足 48 小时），请跳过本次，按原计划正常注射下一次。";
      source = "OpenFDA Ozempic / Wegovy Missed Dose Instructions";
    } else if (drug.id === "osimertinib") {
      actionLevel = "skip_next";
      headline = "奥希替尼（泰瑞沙）说明书明确：漏服直接跳过，不补服";
      guidance = "OpenFDA 与国内说明书明确指出：若漏服一次奥希替尼，请勿补服漏掉的剂量，只需在原定下一次时间照常服用单次剂量即可（严禁双倍剂量以防 QTc 延长与间质性肺病风险）。";
      source = "OpenFDA Tagrisso (Osimertinib) Prescribing Information";
    } else if (cls.has("oncology_ph_sensitive") || cls.has("oncology_cdk46")) {
      actionLevel = isLong ? "skip_next" : "caution_consult";
      headline = "肿瘤靶向药：距下次服药不足 12 小时直接跳过，绝不双倍补服";
      guidance = "吉非替尼/厄洛替尼或 CDK4/6 抑制剂若距下一次原定时间不足 12 小时，请直接跳过漏服剂次；严禁为追赶疗效一次吃两倍剂量，以免放大骨髓抑制、皮疹或肝肺毒性。";
      source = "OpenFDA Iressa / Ibrance & NCCN 口服靶向药依从性指南";
    } else if (cls.has("transplant_cni")) {
      actionLevel = isShort ? "caution_consult" : "skip_next";
      headline = "移植窄窗免疫抑制剂：临近下次严格跳过，并记录以便复查血药谷浓度";
      guidance = "他克莫司/环孢素每 12 小时准点服用。若刚错过 2 小时内一般可联系移植团队确认补服；若超过数小时请直接跳过切勿双倍，以防急性肾毒与震颤，并告知随访医生。";
      source = "KDIGO 肾移植随访用药指南 & OpenFDA Prograf Label";
    } else if (drug.id === "oral_contraceptive") {
      actionLevel = isLong ? "caution_consult" : "take_now";
      headline = isLong
        ? "漏服超 12–24 小时：按说明书补服并在随后 7 天加用屏障避孕"
        : "漏服 12 小时内：立即补服 1 片，避孕保护通常不受影响";
      guidance = "短效口服避孕药对漏服时长高度敏感：12 小时内立即补服 1 片且次日按原时间继续；若超过 12–24 小时或连漏 2 片，须按包装说明书补服并在未来 7 天联合使用避孕套。";
      source = "WHO 避孕药漏服处理指南（SPR）";
    } else if (cls.has("beta_blocker")) {
      actionLevel = isLong ? "skip_next" : "take_now";
      headline = isLong
        ? "临近下次服药：跳过漏服切勿双倍（同时切勿连续停药防反跳）"
        : "短时漏服可尽快补服一次，监测心率血压";
      guidance = "美托洛尔/比索洛尔补服双倍易诱发严重心动过缓与头晕；但次日务必照常恢复服用，绝不可自行连续停药以免引发反跳性心绞痛。";
      source = "ESC 心血管用药指南 & 倍他乐克说明书";
    } else if (drug.id === "entecavir") {
      actionLevel = isLong ? "skip_next" : "take_now";
      headline = isLong ? "已临近次日服药：跳过本次，次日严格空腹恢复（切勿双倍或断药）" : "可在距餐 ≥2 小时空腹状态下尽快补服 1 次";
      guidance = "恩替卡韦须严格空腹（餐前/餐后均 ≥2 小时）；切勿擅自连续停药防急性重症乙肝反跳，也切勿吃双倍剂量。";
      source = "OpenFDA Baraclude (Entecavir) Prescribing Information";
    } else if (drug.id === "apixaban_dabigatran") {
      actionLevel = isLong ? "skip_next" : "take_now";
      headline = isLong ? "距下一次服药不足 6 小时：直接跳过，严禁双倍或拆开达比加群胶囊" : "距下一次服药 ≥6 小时可尽快整粒补服 1 次";
      guidance = "达比加群/阿哌沙班为每日 2 次抗凝药，绝不可为补漏而一次服双倍；达比加群胶囊绝不可拆开撒粉服！";
      source = "OpenFDA Pradaxa / Eliquis Missed Dose Guidance";
    } else if (drug.id === "lithium") {
      actionLevel = isLong ? "skip_next" : "caution_consult";
      headline = "极窄窗锂盐：临近下次直接跳过，绝对严禁双倍补服防致命锂中毒";
      guidance = "碳酸锂治疗窗极窄，双倍剂量极易引起剧烈震颤、呕吐与中枢神经毒性；仅在刚错过不久时按原单次量补服，并保持正常饮水。";
      source = "OpenFDA Lithium Carbonate Medication Guide";
    } else if (drug.id === "insulin_basal_rapid") {
      actionLevel = "caution_consult";
      headline = "高警示胰岛素：餐时胰岛素不进食切勿补打，基础胰岛素按医嘱时间窗且严禁双倍";
      guidance = "漏打餐时胰岛素若已吃完很久切勿盲目补打防严重低血糖；基础胰岛素延迟数小时内需结合指尖血糖遵内分泌科方案补打，绝不可一次加倍！";
      source = "ADA & 中国糖尿病胰岛素使用规范";
    } else if (drug.id === "levodopa_benserazide") {
      actionLevel = isLong ? "skip_next" : "take_now";
      headline = isLong ? "距下次服药不足 2 小时：跳过本次，严禁双倍补服防异动症" : "可尽快空腹补服 1 次，之后恢复规律间隔";
      guidance = "左旋多巴双倍剂量易诱发严重不自主舞动（异动症）与低血压；切勿连续擅自停药以免触发帕金森高热综合征。";
      source = "中国帕金森病治疗指南 & NMPA 美多芭说明书";
    } else if (drug.timingSlot === "lifestyle") {
      actionLevel = "skip_next";
      headline = "该项属于饮食或生活避坑因子，不适用漏服补服规则";
      guidance = "请重点留意该饮食/生活因子与您在用处方药之间的代谢冲突。";
      source = "MedWise 临床药学规则引擎";
    }

    return {
      drug,
      delayBucket,
      actionLevel,
      headline,
      guidance,
      noDoubleDoseRule: true,
      source
    };
  }

  // 12. V6.0 新增：围术期 / 增强 CT 造影 / 拔牙胃肠镜 / 生病日（SADMANS）风险雷达
  function evaluateProcedureSafety(drugIds, labInput = null, scenarioId = "contrast_ct") {
    const KB = getKB();
    const selectedDrugs = drugIds
      .map((id) => KB.drugs.find((d) => d.id === id))
      .filter(Boolean);

    const egfrObj = labInput ? calculateEGFR(labInput.age, labInput.sex, labInput.scr, labInput.scrUnit || "μmol/L") : null;
    const items = [];

    const byClass = (clsName) => selectedDrugs.filter((d) => (d.classes || []).includes(clsName));
    const namesOf = (arr) => arr.map((d) => d.name.split("（")[0]).join("、");

    if (scenarioId === "contrast_ct") {
      const met = byClass("biguanide");
      if (met.length > 0) {
        items.push({
          key: "proc_ct_metformin",
          severity: "high",
          drugs: met.map((d) => d.name),
          title: `碘对比剂检查关键提醒：${namesOf(met)}（检查当日及后 48 小时评估暂停）`,
          summary:
            egfrObj && egfrObj.val < 60
              ? `当前估算 eGFR ≈ ${egfrObj.val}（<60），做增强 CT 或动脉造影时指南强建议检查前暂停二甲双胍，并在检查后满 48 小时复查肾功能稳定后再由医生确认恢复，严防乳酸酸中毒。`
              : "接受碘对比剂增强 CT 或血管造影时，尤其合并肾功能下降或动脉造影，通常需在检查当日及后 48 小时暂停二甲双胍并复查肾功后恢复。",
          question: "“医生，我一直在吃二甲双胍，这次做增强 CT / 造影需要提前停药并在检查后 48 小时复查肌酐再恢复吗？”",
          source: "ESUR 对比剂安全指南 & KDIGO 2024 & OpenFDA Metformin Label"
        });
      }
      const nsaids = byClass("nsaid");
      if (nsaids.length > 0) {
        items.push({
          key: "proc_ct_nsaid",
          severity: "high",
          drugs: nsaids.map((d) => d.name),
          title: `叠加对比剂肾损伤警示：${namesOf(nsaids)}（检查前后 24–48 小时尽量避开）`,
          summary: "布洛芬、双氯芬酸等 NSAIDs 会收缩肾入球小动脉，叠加碘对比剂显著升高急性肾损伤（CA-AKI）风险，检查前后请配合医生充分饮水/补液水化。",
          question: "“医生，做增强检查前后两天我是不是要先避开布洛芬这类止痛药并多喝水？”",
          source: "KDIGO AKI 预防指南"
        });
      }
      const hydrationDrugs = [...byClass("sglt2i"), ...byClass("diuretic"), ...byClass("raas")];
      if (hydrationDrugs.length > 0) {
        items.push({
          key: "proc_ct_volume",
          severity: "medium",
          drugs: hydrationDrugs.map((d) => d.name),
          title: `检查前后水化与肾功评估：${namesOf(hydrationDrugs)}`,
          summary: "利尿剂、列净类（SGLT2i）及沙坦/普利类在血容量不足时可能放大对比剂肾负担，检查前请主动告知影像科与主治医生核对是否需当日暂缓及加强水化。",
          question: "“医生，我吃着利尿剂/降压药/列净类，做增强检查当天早上需要正常吃还是先暂停并多喝水？”",
          source: "ACR Manual on Contrast Media & KDIGO"
        });
      }
    } else if (scenarioId === "dental_endoscopy") {
      const warf = byClass("anticoagulant");
      if (warf.length > 0) {
        items.push({
          key: "proc_dental_warfarin",
          severity: "high",
          drugs: warf.map((d) => d.name),
          title: `操作前抗凝出血红线：${namesOf(warf)}（常须提前 3–5 天评估与复查 INR）`,
          summary: "拔牙或胃肠镜切息肉属有创出血操作，切勿隐瞒抗凝史或自行擅停！请提前 1 周联系口腔/消化与心内科确认是否调整华法林、是否需肝素桥接及术前复查 INR。",
          question: "“医生，我长期吃华法林，这次拔牙/做胃肠镜切息肉前几天要停药？术前 INR 要降到多少以内？”",
          source: "CHEST 围术期抗栓管理指南"
        });
      }
      const doac = byClass("doac");
      if (doac.length > 0) {
        items.push({
          key: "proc_dental_doac",
          severity: "high",
          drugs: doac.map((d) => d.name),
          title: `操作前新型抗凝药评估：${namesOf(doac)}（常须提前 24–48 小时评估暂停）`,
          summary: "利伐沙班等 DOAC 依操作出血风险与您的肾功能（eGFR），通常需术前暂停 1–2 天并在创面止血稳妥后再恢复，切勿自行决定停复药时间。",
          question: "“医生，我在吃利伐沙班，结合我的肾功能，这次操作前要停几天、做完多久可以恢复吃？”",
          source: "ESC / PAUSE 围术期 DOAC 管理共识"
        });
      }
      const ap = byClass("antiplatelet");
      if (ap.length > 0) {
        items.push({
          key: "proc_dental_antiplatelet",
          severity: "high",
          drugs: ap.map((d) => d.name),
          title: `抗血小板药严禁擅停警示：${namesOf(ap)}（须心内与操作科室联合评估）`,
          summary: "尤其是冠脉支架术后或卒中二级预防人群，自行停用阿司匹林/氯吡格雷可能诱发致命支架血栓！单纯拔牙常可带阿司匹林操作，息肉切除等中高出血风险需提前 5–7 天由医生统筹评估氯吡格雷。",
          question: "“医生，我因为心脏/血管原因在吃阿司匹林或氯吡格雷，这次操作需要停吗？能不能保留单抗操作？”",
          source: "BSG/ESGE 消化内镜抗栓指南 & ACC/AHA 围术期共识"
        });
      }
      const bisp = byClass("antiresorptive_bone");
      if (bisp.length > 0) {
        items.push({
          key: "proc_dental_mronj",
          severity: "high",
          drugs: bisp.map((d) => d.name),
          title: `口腔拔牙/种牙专属高危盲区：${namesOf(bisp)}（警惕颌骨坏死 MRONJ）`,
          summary: "拔牙、种植牙等涉及颌骨创伤的操作前，必须第一时间告知牙医您正在使用双膦酸盐（福善美/密固达）或地舒单抗（普罗力），以防药物相关性颌骨坏死（地舒单抗切勿擅自推迟停打防反跳骨折）！",
          question: "“牙医，我在使用福善美/普罗力/密固达抗骨松，拔牙/种牙前需要怎么评估操作窗口与口腔预防？”",
          source: "AAOMS 2022 药物相关性颌骨坏死立场声明"
        });
      }
      const herbs = byClass("blood_activating_herb");
      if (herbs.length > 0) {
        items.push({
          key: "proc_dental_herb",
          severity: "medium",
          drugs: herbs.map((d) => d.name),
          title: `活血中药渗血风险：${namesOf(herbs)}（操作前通常建议提前 7 天暂停）`,
          summary: "丹参、银杏叶、三七粉具有抗血小板及活血效应，容易导致拔牙窝或息肉创面渗血不止，请提前告知医生并在术前 7 天遵医嘱暂停。",
          question: "“医生，我平时在吃丹参/三七/银杏叶，做操作前是不是要提前一周停掉？”",
          source: "围术期草药与中成药管理专家共识"
        });
      }
    } else if (scenarioId === "general_surgery") {
      const sglt2 = byClass("sglt2i");
      if (sglt2.length > 0) {
        items.push({
          key: "proc_surg_sglt2",
          severity: "high",
          drugs: sglt2.map((d) => d.name),
          title: `全麻择期手术强停药红线：${namesOf(sglt2)}（术前至少提前 3 天停用）`,
          summary: "FDA 与 ADA 明确警示：SGLT2 抑制剂在手术应激与禁食期极易诱发隐匿致命的“正常血糖糖尿病酮症酸中毒（euDKA）”，择期手术前至少提前 3 天（艾托格列净 4 天）遵医嘱暂停！",
          question: "“医生，我在吃达格列净/恩格列净，择期手术前是不是必须提前 3 天停药并在术后恢复进食后再启用？”",
          source: "FDA Drug Safety Communication & ADA Perioperative Standards"
        });
      }
      const glp1 = byClass("glp1_weekly");
      if (glp1.length > 0) {
        items.push({
          key: "proc_surg_glp1",
          severity: "high",
          drugs: glp1.map((d) => d.name),
          title: `麻醉反流误吸警戒：${namesOf(glp1)}（周制剂术前评估提前 1 周暂停）`,
          summary: "ASA 麻醉医师协会围术期共识警示：司美格鲁肽等 GLP-1RA 显著延迟胃排空，即使术前禁食也可能存留胃内容物，增加全麻反流误吸风险，请提前与麻醉科沟通周制剂停药安排！",
          question: "“麻醉医生，我每周在打司美格鲁肽，手术前一周是否需要暂停注射并在术前配合胃超声评估？”",
          source: "ASA 2023–2024 Consensus Guidance on GLP-1 Receptor Agonists"
        });
      }
      const bleeders = [...byClass("anticoagulant"), ...byClass("doac"), ...byClass("antiplatelet"), ...byClass("blood_activating_herb")];
      if (bleeders.length > 0) {
        items.push({
          key: "proc_surg_bleeding",
          severity: "high",
          drugs: bleeders.map((d) => d.name),
          title: `围术期出血与血栓平衡核查：${namesOf(bleeders)}`,
          summary: "涉及抗凝、抗血小板或活血中药，术前常需主刀、麻醉与心内科共同制定停药窗口（如华法林约 5 天、氯吡格雷 5–7 天、利伐沙班 24–48h、丹参三七 7 天），切勿自行盲目停换。",
          question: "“医生，清单里的抗凝/抗血小板/活血中药分别在手术前第几天停、术后何时安全恢复？”",
          source: "CHEST & ESC 围术期心血管与抗栓管理指南"
        });
      }
      const holdFast = [...byClass("biguanide"), ...byClass("sulfonylurea")];
      if (holdFast.length > 0) {
        items.push({
          key: "proc_surg_glycemic",
          severity: "medium",
          drugs: holdFast.map((d) => d.name),
          title: `术前禁食降糖药调整：${namesOf(holdFast)}`,
          summary: "手术当日禁食水期间通常暂停口服磺脲类（防术中低血糖）与二甲双胍（防应激缺氧乳酸酸中毒），由住院医生按血糖监测方案平稳过渡。",
          question: "“医生，手术当天早上禁食期间，我的二甲双胍/降糖药是不是暂时停服？”",
          source: "中国围术期血糖管理专家共识"
        });
      }
      const keepMeds = [...byClass("beta_blocker"), ...byClass("steroid_oral"), ...byClass("thyroid")];
      if (keepMeds.length > 0) {
        items.push({
          key: "proc_surg_keep",
          severity: "info",
          drugs: keepMeds.map((d) => d.name),
          title: `通常不宜骤停的关键维持药：${namesOf(keepMeds)}`,
          summary: "β 阻滞剂（防反跳心梗）、长期口服激素（防围术期肾上腺危象）与优甲乐在手术日晨通常不建议擅自停服，请向麻醉师确认手术晨能否抿一小口白水照常送服。",
          question: "“麻醉医生，我的倍他乐克/激素/优甲乐手术当天早上是否用少量白水照常吃？”",
          source: "ESC 2022 Non-Cardiac Surgery Guidelines"
        });
      }
      const vegfr = byClass("oncology_vegfr");
      if (vegfr.length > 0) {
        items.push({
          key: "proc_surg_vegfr",
          severity: "high",
          drugs: vegfr.map((d) => d.name),
          title: `抗血管生成靶向药围术期红线：${namesOf(vegfr)}（术前评估暂停防切口裂开与出血）`,
          summary: "仑伐替尼/索拉非尼抑制血管新生，择期大手术前常须由肿瘤科与主刀共同评估提前至少 1 周暂停，待术后切口完全愈合后再恢复。",
          question: "“医生，我在吃仑伐替尼/索拉非尼，做手术前需要提前几天暂停以防切口不愈合？”",
          source: "OpenFDA Lenvima & Nexavar Impaired Wound Healing Warning"
        });
      }
      const alpha1 = byClass("alpha1_blocker");
      if (alpha1.length > 0) {
        items.push({
          key: "proc_surg_ifis",
          severity: "medium",
          drugs: alpha1.map((d) => d.name),
          title: `眼科白内障手术经典盲区：${namesOf(alpha1)}（必告眼科防术中虹膜松弛综合征 IFIS）`,
          summary: "服用或曾服用坦索罗辛（哈乐）极易在白内障超声乳化手术中诱发虹膜松弛脱出（IFIS），术前务必主动告知眼科医生提前准备专用术中器械！",
          question: "“眼科医生，我吃过坦索罗辛（哈乐），做白内障手术前是不是需要专门按 IFIS 预案准备？”",
          source: "AUA / AAO Cataract Surgery IFIS Advisory"
        });
      }
      const ins = byClass("insulin_drug");
      if (ins.length > 0) {
        items.push({
          key: "proc_surg_insulin",
          severity: "medium",
          drugs: ins.map((d) => d.name),
          title: `手术禁食日胰岛素调整：${namesOf(ins)}（餐时暂停、基础常减量而非盲目全停）`,
          summary: "禁食期间须停用餐时速效胰岛素防低血糖，但 1 型或胰岛功能差患者的基础长效胰岛素常按医嘱下调 20%–30% 而非彻底停用，以防围术期酮症酸中毒。",
          question: "“医生，手术前一天晚上和手术当天早上，我的基础胰岛素应该打原来的几成剂量？”",
          source: "中国围术期血糖管理专家共识"
        });
      }
      const vteEst = byClass("vte_risk_drug");
      if (vteEst.length > 0) {
        items.push({
          key: "proc_surg_estrogen_vte",
          severity: "medium",
          drugs: vteEst.map((d) => d.name),
          title: `围术期静脉血栓（VTE）评估：${namesOf(vteEst)}`,
          summary: "口服雌激素（补佳乐等）叠加大型择期手术或术后长期卧床会升高下肢深静脉血栓与肺栓塞风险，请提前与主刀/妇科评估术前 4 周是否需暂调或加用血栓预防。",
          question: "“医生，我在吃戊酸雌二醇，这次大型手术前是否需要提前暂停或加强防血栓措施？”",
          source: "ACOG & CHEST 围术期静脉血栓预防指南"
        });
      }
    } else if (scenarioId === "sick_day") {
      // KDIGO / NHS / Diabetes Canada SADMANS 7 大生病日法则
      const sadmansDefs = [
        { cls: "sulfonylurea", code: "S - 磺脲类", reason: "呕吐腹泻无法正常进食时，磺脲类（含消渴丸）仍持续刺激胰岛素分泌，极易引发致命低血糖！" },
        { cls: "acei_only", code: "A - 普利类 (ACEI)", reason: "脱水低血容量时扩张肾出球小动脉，急剧降低肾小球滤过压并诱发急性肾损伤与高血钾。" },
        { cls: "diuretic", code: "D - 利尿剂", reason: "腹泻高热已大量失水，继续利尿会加重脱水、休克低血压与电解质紊乱（低钾/低钠）。" },
        { cls: "biguanide", code: "M - 二甲双胍", reason: "严重脱水导致肾排泄骤降时，二甲双胍易蓄积引发危及生命的乳酸酸中毒！" },
        { cls: "raas", code: "A - 沙坦 / 诺欣妥", reason: "急性脱水期继续阻断 RAAS 系统易诱发急性肾功能恶化与严重高血钾。", excludeCls: "acei_only" },
        { cls: "nsaid", code: "N - NSAIDs 止痛药", reason: "发烧脱水时服用布洛芬/双氯芬酸会雪上加霜收缩肾血流，导致急性肾小管缺血损伤。" },
        { cls: "sglt2i", code: "S - 列净类 (SGLT2i)", reason: "发烧呕吐进食差时极易诱发隐匿的正常血糖酮症酸中毒（euDKA）与重度容量不足！" }
      ];

      sadmansDefs.forEach((def) => {
        const hits = selectedDrugs.filter(
          (d) => (d.classes || []).includes(def.cls) && (!def.excludeCls || !(d.classes || []).includes(def.excludeCls))
        );
        if (hits.length > 0) {
          items.push({
            key: `sickday_${def.cls}`,
            severity: ["biguanide", "sglt2i", "sulfonylurea", "nsaid"].includes(def.cls) ? "high" : "medium",
            drugs: hits.map((d) => d.name),
            title: `生病日法则 [${def.code}]：${namesOf(hits)}`,
            summary: `${def.reason} 当出现持续呕吐、腹泻超过 24 小时或高热无法正常饮水进食时，请及时联系医生确认是否临时暂停 24–48 小时直至恢复饮食饮水。`,
            question: `“医生，我现在发烧/拉肚子吃不下东西，清单里的「${namesOf(hits)}」是不是按生病日法则先暂停一两天，等能正常喝水吃饭再恢复？”`,
            source: "KDIGO 2024 Sick-Day Guidance & Diabetes Canada SADMANS"
          });
        }
      });

      const lith = byClass("lithium_drug");
      if (lith.length > 0) {
        items.push({
          key: "sickday_lithium",
          severity: "high",
          drugs: lith.map((d) => d.name),
          title: `脱水锂中毒急症红线：${namesOf(lith)}`,
          summary: "高热大汗、呕吐或腹泻导致血容量不足与丢钠时，肾脏会大量重吸收锂离子引发急性致命锂中毒！请及时补液并联系精神科医生评估查血锂与临时调量。",
          question: "“医生，我现在发烧腹泻脱水，正在吃的碳酸锂是不是需要立刻查血锂并评估临时调整？”",
          source: "OpenFDA Lithium Dehydration Toxicity Warning"
        });
      }
      const insSick = byClass("insulin_drug");
      if (insSick.length > 0) {
        items.push({
          key: "sickday_insulin",
          severity: "high",
          drugs: insSick.map((d) => d.name),
          title: `生病日切勿擅停基础胰岛素：${namesOf(insSick)}（防酮症酸中毒 DKA）`,
          summary: "感染发热应激常使血糖反向飙升！即使吃不下饭，也绝不可擅自彻底停用基础胰岛素，须每 2–4 小时监测指尖血糖并必要时查血酮/尿酮。",
          question: "“医生，我生病发烧食欲差，基础胰岛素如何保底注射、血糖或血酮超多少要立刻急诊？”",
          source: "ADA & ISPAD Sick-Day Insulin Management"
        });
      }
    }

    const order = { high: 1, medium: 2, info: 3 };
    items.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));
    return { scenarioId, items, drugCount: selectedDrugs.length };
  }

  // 13. V6.0 新增：家庭药箱近效期与开封稳定性检查引擎
  function evaluateCabinetExpiry(selectedDrugs, expiryMap = {}, refDateStr = null) {
    const now = refDateStr ? new Date(refDateStr) : new Date();
    const alerts = [];
    let expiredCount = 0;
    let soonCount = 0;
    let stabilityCount = 0;

    (selectedDrugs || []).forEach((d) => {
      const rec = expiryMap[d.id];
      if (!rec) return;

      if (rec.expMonth && /^\d{4}-\d{2}$/.test(rec.expMonth)) {
        const [yr, mo] = rec.expMonth.split("-").map((x) => parseInt(x, 10));
        // 药品效期至该月最后一天
        const expDate = new Date(yr, mo, 0, 23, 59, 59);
        const diffDays = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) {
          expiredCount++;
          alerts.push({
            drugId: d.id,
            drugName: d.name,
            severity: "high",
            tag: "已过期严禁服用",
            text: `「${d.name}」标注有效期至 ${rec.expMonth}（已过期），药效下降且降解产物可能增毒，请立即移出药箱并按有害垃圾规范处理。`
          });
        } else if (diffDays <= 90) {
          soonCount++;
          alerts.push({
            drugId: d.id,
            drugName: d.name,
            severity: "medium",
            tag: `临期预警（剩 ${diffDays} 天）`,
            text: `「${d.name}」将于 ${rec.expMonth} 到期（不足 90 天），建议下次慢病复诊时提前补配新效期药品。`
          });
        }
      }

      if (rec.opened) {
        if (d.id === "nitrate") {
          stabilityCount++;
          alerts.push({
            drugId: d.id,
            drugName: d.name,
            severity: "high",
            tag: "开封挥发失效红线",
            text: "「硝酸甘油片」极易挥发见光失效！棕色瓶开封后通常仅稳定 3–6 个月（远短于瓶身原始效期），急救药失效后果严重，请定期更换新瓶并勿贴身高温存放。"
          });
        } else if (d.id === "semaglutide_glp1") {
          stabilityCount++;
          alerts.push({
            drugId: d.id,
            drugName: d.name,
            severity: "medium",
            tag: "开封注射笔限期",
            text: "「司美格鲁肽注射笔」首次启用后在 ≤30℃ 室温或冷藏通常限用 6 周（42–56 天，以包装说明书为准），严禁冷冻。"
          });
        } else if (d.id === "insulin_basal_rapid") {
          stabilityCount++;
          alerts.push({
            drugId: d.id,
            drugName: d.name,
            severity: "high",
            tag: "开封胰岛素笔 28 天限期",
            text: "「胰岛素注射笔」首次启封后在 ≤30℃ 室温仅稳定 28 天（4 周），请务必在笔身标注启封日期！严禁冷冻或高温暴晒，超期药效衰减易致血糖失控。"
          });
        } else if (d.id === "apixaban_dabigatran") {
          stabilityCount++;
          alerts.push({
            drugId: d.id,
            drugName: d.name,
            severity: "high",
            tag: "达比加群吸潮失效红线",
            text: "「达比加群酯胶囊」极易吸潮水解失效！必须保留在原装防潮铝箔或密封原瓶内（开瓶后限 4 个月），切勿提前拆入普通分药盒，更绝对禁止拆开胶囊！"
          });
        } else if (d.id === "timolol_eyedrop" || d.id === "latanoprost_eyedrop") {
          stabilityCount++;
          alerts.push({
            drugId: d.id,
            drugName: d.name,
            severity: "high",
            tag: "滴眼液开封 28 天限期红线",
            text: `「${d.name}」开瓶启封后极易受微生物污染或药效下降！无论瓶身原始效期多长，启封超过 28 天（4 周）必须丢弃更换新瓶。`
          });
        } else if (d.id === "oxymetazoline_nasal") {
          stabilityCount++;
          alerts.push({
            drugId: d.id,
            drugName: d.name,
            severity: "medium",
            tag: "鼻喷连用 ≤7 天红线",
            text: "「羟甲唑啉鼻喷雾剂」连续使用严禁超过 3–7 天！超期长期喷鼻极易诱发顽固反跳性鼻塞（药物性鼻炎）。"
          });
        } else if (["aspirin", "levothyroxine", "alendronate"].includes(d.id)) {
          stabilityCount++;
          alerts.push({
            drugId: d.id,
            drugName: d.name,
            severity: "info",
            tag: "防潮稳定性提示",
            text: `「${d.name}」开封后请密闭干燥避光保存；若发现片剂受潮裂片、变色或阿司匹林散发出明显刺鼻醋酸味（已水解变质），切勿继续服用。`
          });
        }
      }
    });

    const order = { high: 1, medium: 2, info: 3 };
    alerts.sort((a, b) => (order[a.severity] || 9) - (order[b.severity] || 9));
    return { alerts, expiredCount, soonCount, stabilityCount };
  }

  // 14. V6.0 新增：零后端隐私脱敏分享 Hash 编解码器（严格剥离姓名/症状自由文本，仅存 URL #fragment）
  function encodeShareHash(stateSnapshot) {
    const cleanLabs = {};
    const labKeys = ["age", "sex", "scr", "scrUnit", "alt", "k", "ua", "fbg", "hba1c", "inr"];
    if (stateSnapshot && stateSnapshot.labs) {
      labKeys.forEach((k) => {
        const v = stateSnapshot.labs[k];
        if (v !== undefined && v !== null && String(v).trim() !== "") {
          if (k === "sex" && v === "male" && !stateSnapshot.labs.scr && !stateSnapshot.labs.age) return;
          if (k === "scrUnit" && v === "μmol/L" && !stateSnapshot.labs.scr) return;
          cleanLabs[k] = String(v).trim();
        }
      });
    }
    // 严格脱敏：绝不编码 nickname、symptomsText 或自定义真实姓名！
    const payload = {
      v: 6,
      p: stateSnapshot.population || "adult",
      d: Array.isArray(stateSnapshot.selectedDrugIds) ? stateSnapshot.selectedDrugIds.slice(0, 20) : [],
      l: cleanLabs
    };
    const jsonStr = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(jsonStr);
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    const b64 = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `#mw=${b64}`;
  }

  function decodeShareHash(hashStr) {
    try {
      const s = String(hashStr || "").trim();
      const idx = s.indexOf("mw=");
      if (idx < 0) return null;
      let b64 = s.slice(idx + 3).split("&")[0];
      if (!b64 || b64.length > 4000) return null;
      b64 = b64.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const obj = JSON.parse(new TextDecoder().decode(bytes));
      if (!obj || obj.v !== 6 || !Array.isArray(obj.d)) return null;

      const KB = getKB();
      const validPopIds = new Set(KB.populations.map((p) => p.id));
      const validDrugIds = new Set(KB.drugs.map((d) => d.id));
      const population = validPopIds.has(obj.p) ? obj.p : "adult";
      const drugIds = [...new Set(obj.d.filter((id) => validDrugIds.has(id)))];
      const labs = { age: "", sex: "male", scr: "", scrUnit: "μmol/L", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" };
      if (obj.l && typeof obj.l === "object") {
        Object.keys(labs).forEach((k) => {
          if (obj.l[k] !== undefined && obj.l[k] !== null) labs[k] = String(obj.l[k]).slice(0, 12);
        });
      }
      return { population, drugIds, labs };
    } catch (_) {
      return null;
    }
  }

  // 15. V7.0 新增：儿童按体重退烧安全剂量核对计算器（含月龄红线 + 成人单次上限封顶）
  function calculatePediatricFeverDose(weightKgVal, ageBand = "over_6m") {
    if (ageBand === "under_3m") {
      return {
        blocked: true,
        severity: "high",
        headline: "3 月龄以下婴儿发热属儿科急症红线，严禁自行喂服退烧药",
        guidance: "未满 3 个月婴儿体温 ≥38.0℃ 可能提示严重细菌感染，请立即前往医院儿科急诊评估，切勿居家自行喂服对乙酰氨基酚、布洛芬或任何复方感冒药。",
        source: "中国 0 至 5 岁儿童病因不明急性发热诊断和处理指南 & AAP"
      };
    }

    const kg = parseFloat(weightKgVal);
    if (!kg || kg < 3 || kg > 80) {
      return {
        invalid: true,
        headline: "请输入有效儿童体重（3–80 kg，注意区分公斤 kg 与斤）"
      };
    }

    const round1 = (n) => Math.round(n * 10) / 10;
    // 对乙酰氨基酚：10–15 mg/kg/次，国内常规单次成人封顶 500 mg，间隔 4–6 小时，24h ≤ 4 次
    const apapMinMg = Math.min(500, Math.round(kg * 10));
    const apapMaxMg = Math.min(500, Math.round(kg * 15));
    const apapCapped = kg * 15 > 500;
    const apap = {
      name: "对乙酰氨基酚（扑热息痛 / 泰诺林）",
      minMg: apapMinMg,
      maxMg: apapMaxMg,
      capped: apapCapped,
      interval: "每次间隔 4–6 小时，24 小时最多 4 次",
      drops100: `${round1(apapMinMg / 100)}–${round1(apapMaxMg / 100)} mL`,
      susp32: `${round1(apapMinMg / 32)}–${round1(apapMaxMg / 32)} mL`
    };

    // 布洛芬：仅限 ≥6 月龄！5–10 mg/kg/次，单次成人封顶 400 mg，间隔 6–8 小时，24h ≤ 4 次
    let ibuprofen = null;
    if (ageBand === "over_6m") {
      const ibuMinMg = Math.min(400, Math.round(kg * 5));
      const ibuMaxMg = Math.min(400, Math.round(kg * 10));
      ibuprofen = {
        allowed: true,
        name: "布洛芬（美林）",
        minMg: ibuMinMg,
        maxMg: ibuMaxMg,
        capped: kg * 10 > 400,
        interval: "每次间隔 6–8 小时，24 小时最多 4 次",
        drops40: `${round1(ibuMinMg / 40)}–${round1(ibuMaxMg / 40)} mL`,
        susp20: `${round1(ibuMinMg / 20)}–${round1(ibuMaxMg / 20)} mL`
      };
    } else {
      ibuprofen = {
        allowed: false,
        name: "布洛芬（美林）",
        reason: "3–6 月龄婴儿不建议使用布洛芬，退热请优先遵医嘱选用对乙酰氨基酚单方制剂。"
      };
    }

    return {
      blocked: false,
      invalid: false,
      weightKg: kg,
      ageBand,
      apap,
      ibuprofen,
      safetyRules: [
        "单选一种退烧药即可，指南不推荐常规联合或交替使用对乙酰氨基酚与布洛芬（极易错算过量）。",
        "务必核对药瓶正面标注浓度（滴剂浓缩度是混悬液的 2–3 倍，切勿混用刻度滴管）。",
        "严禁给儿童发热使用阿司匹林（防致命瑞氏综合征）或成人复方感冒药；持续高热超 3 天、抽搐、精神萎靡请立刻就医。"
      ],
      source: "中国儿童急性发热诊疗指南 & WHO 儿童合理用药规范"
    };
  }

  // 16. V7.0 新增：基于在用药物的个性化慢病复查与监测时间轴（+ 复查日历 ICS）
  function generateMonitoringPlan(selectedDrugs, labInput = null) {
    const drugs = selectedDrugs || [];
    const egfrObj = labInput ? calculateEGFR(labInput.age, labInput.sex, labInput.scr, labInput.scrUnit || "μmol/L") : null;
    const plan = [];

    const hasId = (id) => drugs.some((d) => d.id === id);
    const byClass = (cls) => drugs.filter((d) => (d.classes || []).includes(cls));
    const names = (arr) => arr.map((d) => d.name.split("（")[0]).join("、");

    if (hasId("warfarin")) {
      plan.push({
        key: "mon_warfarin",
        priority: "high",
        intervalDays: 28,
        tests: "凝血功能 INR（国际标准化比值）",
        frequency: "调量期每 3–7 天；稳定达标（2.0–3.0）后每 4 周",
        drugs: "华法林钠",
        reason: "窄治疗窗抗凝药，饮食维 K 变化或加用抗菌药/中药时均须提前加测 INR 防大出血或血栓。"
      });
    }

    const mtx = byClass("mtx_weekly");
    if (mtx.length > 0) {
      plan.push({
        key: "mon_mtx",
        priority: "high",
        intervalDays: 30,
        tests: "血常规（白细胞 / 血小板）+ 肝功能（ALT/AST）+ 肾功能",
        frequency: "启药前 3 个月每 2–4 周；稳定后每 8–12 周",
        drugs: names(mtx),
        reason: "早期捕捉骨髓抑制与肝毒性信号，切记每周仅服 1 天并遵医嘱次日补叶酸。"
      });
    }

    const cni = byClass("transplant_cni");
    if (cni.length > 0) {
      plan.push({
        key: "mon_transplant",
        priority: "high",
        intervalDays: 30,
        tests: "他克莫司 / 环孢素血药谷浓度（C0）+ 肾功能 + 血钾 + 血糖血压",
        frequency: "遵移植科随访周期定期监测（换药或加用其他药时须复测）",
        drugs: names(cni),
        reason: "血药浓度过高致急性肾毒与震颤，过低致移植物排异风险。"
      });
    }

    if (hasId("amiodarone")) {
      plan.push({
        key: "mon_amiodarone",
        priority: "high",
        intervalDays: 180,
        tests: "甲状腺功能（TSH/FT4）+ 肝功能 + 心电图（QTc）+ 肺部影像",
        frequency: "每 6 个月规律复查（新发干咳气短随时查肺）",
        drugs: "胺碘酮",
        reason: "含碘量高且组织半衰期长，须规律排查甲亢/甲减、肝酶升高与肺纤维化。"
      });
    }

    const onc = drugs.filter((d) => ["osimertinib", "cdk46_inhibitor", "gefitinib_erlotinib"].includes(d.id));
    if (onc.length > 0) {
      plan.push({
        key: "mon_oncology",
        priority: "high",
        intervalDays: 30,
        tests: "心电图（QTc）/ 血常规（中性粒细胞）/ 肝功能与肺部症状随访",
        frequency: "每 1–3 个疗程按肿瘤随访计划复查",
        drugs: names(onc),
        reason: "奥希替尼重点防范 QTc 延长与间质性肺病；CDK4/6 重点监测中性粒细胞减少；一代 TKI 留意肝功。"
      });
    }

    const raasElec = [...byClass("raas"), ...byClass("k_sparing_diuretic"), ...byClass("diuretic")];
    if (raasElec.length > 0) {
      const uniq = [...new Map(raasElec.map((d) => [d.id, d])).values()];
      plan.push({
        key: "mon_raas_k",
        priority: "medium",
        intervalDays: 90,
        tests: "血钾（K⁺）+ 血肌酐 / eGFR + 居家血压",
        frequency: "启药或调量后 1–2 周复查；稳定后每 3–6 个月",
        drugs: names(uniq),
        reason: "沙坦 / 普利 / 诺欣妥 / 螺内酯严防高钾与肌酐骤升；排钾利尿剂严防低血钾与高尿酸。"
      });
    }

    const met = byClass("biguanide");
    if (met.length > 0) {
      const freq = egfrObj && egfrObj.val < 60 ? "eGFR < 60 建议每 3–6 个月复查肾功；服药 >2 年定期查维生素 B12" : "每年复查 eGFR 肾功能；长期服药 >2 年建议查血清维生素 B12";
      plan.push({
        key: "mon_metformin",
        priority: egfrObj && egfrObj.val < 60 ? "high" : "medium",
        intervalDays: egfrObj && egfrObj.val < 60 ? 90 : 180,
        tests: "肾功能（eGFR）+ 糖化血红蛋白（HbA1c）+ 血清维生素 B12",
        frequency: freq,
        drugs: names(met),
        reason: "eGFR 决定二甲双胍安全减停边界（<45 减量、<30 禁用）；长期服药易引起 B12 缺乏致手脚麻木。"
      });
    }

    const statins = byClass("statin");
    if (statins.length > 0) {
      plan.push({
        key: "mon_statin",
        priority: "medium",
        intervalDays: 90,
        tests: "血脂四项（LDL-C）+ 肝功能（ALT/AST）+ 伴肌痛时查肌酸激酶（CK）",
        frequency: "启药或调量后 4–12 周复查；达标后每 6–12 个月",
        drugs: names(statins),
        reason: "评估降脂是否达标并早期排查 >3×ULN 肝酶异常或他汀相关肌病。"
      });
    }

    if (hasId("levothyroxine")) {
      plan.push({
        key: "mon_thyroid",
        priority: "medium",
        intervalDays: 60,
        tests: "甲状腺功能（TSH / FT4）",
        frequency: "启药或调量后 6–8 周复查；达标稳定后每 6–12 个月",
        drugs: "左甲状腺素钠（优甲乐）",
        reason: "TSH 达到稳态约需 6 周；孕期甲减通常须按医嘱每 4 周加密监测。"
      });
    }

    if (hasId("digoxin")) {
      plan.push({
        key: "mon_digoxin",
        priority: "high",
        intervalDays: 60,
        tests: "血钾 + 血镁 + 肾功能 + 必要时地高辛血药谷浓度",
        frequency: "调量或联用利尿剂后 1–2 周复查；稳定后定期随访",
        drugs: "地高辛",
        reason: "低钾低镁或肾功下滑极易诱发洋地黄中毒与恶性心律失常。"
      });
    }

    // V9.0 新增六大临床专科关键随访监测计划
    if (hasId("lithium")) {
      plan.push({
        key: "mon_lithium",
        priority: "high",
        intervalDays: 30,
        tests: "血锂谷浓度（末次服药后 12h 抽血，目标 0.6–1.2 mmol/L）+ 肾功能 eGFR + 甲功 TSH",
        frequency: "启药/调量后 5–7 天查血锂；稳定后每 3–6 个月查血锂、肾功与甲功",
        drugs: "碳酸锂片",
        reason: "极窄治疗窗心境稳定剂，防锂中毒及长期锂相关性甲减与肾浓缩功能受损。"
      });
    }

    if (hasId("finerenone")) {
      plan.push({
        key: "mon_finerenone",
        priority: "high",
        intervalDays: 28,
        tests: "血钾（K⁺）+ 肾功能（eGFR）+ 尿白蛋白/肌酐比值（UACR）",
        frequency: "启药或调量后 4 周必复查血钾与 eGFR；随后每 4 个月随访",
        drugs: "非奈利酮（可申达）",
        reason: "K⁺ ≤ 4.8 可考虑维持或上调，K⁺ > 5.5 须立即由医生评估暂停防高钾心律失常。"
      });
    }

    if (hasId("propylthiouracil_methimazole")) {
      plan.push({
        key: "mon_antithyroid",
        priority: "high",
        intervalDays: 28,
        tests: "甲状腺功能（FT3/FT4/TSH）+ 血常规（粒细胞）+ 肝功能",
        frequency: "启药初期每 4 周查甲功；服药期间一旦发烧伴咽痛须当日急查血常规",
        drugs: "甲巯咪唑 / 丙硫氧嘧啶",
        reason: "监测甲亢控制进度并第一时间捕捉致命粒细胞缺乏症或药物性肝损。"
      });
    }

    const hepatoSpec = drugs.filter((d) => ["leflunomide", "isoniazid"].includes(d.id));
    if (hepatoSpec.length > 0) {
      plan.push({
        key: "mon_hepato_spec",
        priority: "high",
        intervalDays: 30,
        tests: "肝功能（ALT / AST / 胆红素）+ 血常规",
        frequency: "治疗前 6 个月每月复查肝功与血常规，后续遵专科周期随访",
        drugs: names(hepatoSpec),
        reason: "来氟米特与抗结核异烟肼均属高肝毒性警戒药，早期发现 ALT > 3×ULN 避免重度肝损伤。"
      });
    }

    if (hasId("linezolid")) {
      plan.push({
        key: "mon_linezolid",
        priority: "high",
        intervalDays: 7,
        tests: "血常规（重点关注血小板计数与血红蛋白）",
        frequency: "疗程超过 14 天须每周复查一次血常规",
        drugs: "利奈唑胺",
        reason: "连续用药 >2 周骨髓抑制与血小板骤降风险显著升高。"
      });
    }

    if (hasId("lenvatinib_sorafenib")) {
      plan.push({
        key: "mon_vegfr",
        priority: "high",
        intervalDays: 14,
        tests: "每日居家血压 + 尿常规（尿蛋白）+ 肝功能与甲状腺功能",
        frequency: "用药前 2 周每周查血压，每 2–4 周查尿常规与肝功",
        drugs: "仑伐替尼 / 索拉非尼",
        reason: "抗血管生成靶向药极高频诱发高血压与蛋白尿，早干预可保障足量持续抗肿瘤治疗。"
      });
    }

    const boneCa = drugs.filter((d) => ["denosumab", "calcitriol_vitd"].includes(d.id));
    if (boneCa.length > 0) {
      plan.push({
        key: "mon_bone_calcium",
        priority: "high",
        intervalDays: 90,
        tests: "血清钙（Ca²⁺）+ 血磷 + 25-OH 维生素 D + 肾功能 eGFR",
        frequency: hasId("denosumab")
          ? "地舒单抗每 6 个月按时注射前必查（严禁逾期延迟 >7 个月）；骨化三醇定期查血钙防高钙"
          : "启药后 1–3 个月查血钙血磷，稳定后每 3–6 个月随访",
        drugs: names(boneCa),
        reason: "地舒单抗严防 CKD 低钙血症与逾期反跳椎体骨折；骨化三醇严防高血钙与肾结石。"
      });
    }

    return plan;
  }

  function buildMonitoringICS(planItems, profileName = "家庭成员") {
    function icsEsc(str) {
      return String(str || "")
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;");
    }
    const pad2 = (n) => String(n).padStart(2, "0");
    const fmtDate = (d) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
    const now = new Date();
    const dtStamp = `${fmtDate(now)}T${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MedWise V7.0//Clinical Lab Monitoring Schedule//ZH",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      `X-WR-CALNAME:${icsEsc(`药懂你复查监测提醒（${profileName}）`)}`
    ];

    (planItems || []).forEach((it, idx) => {
      const target = new Date(now.getTime() + (it.intervalDays || 90) * 24 * 60 * 60 * 1000);
      const summary = `[慢病复查] ${profileName} · ${it.tests}`;
      const desc = `涉及用药：${it.drugs}\n复查项目：${it.tests}\n建议周期：${it.frequency}\n临床意义：${it.reason}\n提示：请空腹或遵医嘱提前预约复查，具体周期以主治医生为准。`;
      lines.push(
        "BEGIN:VEVENT",
        `UID:medwise-mon-${it.key}-${idx}-${fmtDate(now)}@medwise.local`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${fmtDate(target)}T083000`,
        "DURATION:PT30M",
        `SUMMARY:${icsEsc(summary)}`,
        `DESCRIPTION:${icsEsc(desc)}`,
        "BEGIN:VALARM",
        "TRIGGER:-P1D",
        "ACTION:DISPLAY",
        `DESCRIPTION:${icsEsc(`明日复查提醒：${it.tests}`)}`,
        "END:VALARM",
        "END:VEVENT"
      );
    });

    lines.push("END:VCALENDAR");
    return lines.join("\r\n") + "\r\n";
  }

  // 17. V8.0 新增：不良反应反向溯源引擎（ePRO 症状 → 当前药单疑似诱发药因果排查 + 红旗急诊升级）
  function attributeAdverseSymptom(selectedDrugs, symptomId, pgxMarkers = []) {
    const KB = getKB();
    const drugs = selectedDrugs || [];
    const pgxSet = new Set(pgxMarkers || []);
    const symMeta = (KB.adrSymptoms || []).find((s) => s.id === symptomId) || { id: symptomId, label: symptomId, short: symptomId };

    const culprits = [];
    const addCulprit = (drug, priority, likelihood, mechanism, action, redFlag = false) => {
      if (culprits.some((c) => c.drugId === drug.id)) return;
      culprits.push({
        drugId: drug.id,
        drugName: drug.name,
        priority,
        likelihood,
        mechanism,
        action,
        redFlag
      });
    };

    const hasCls = (d, c) => (d.classes || []).includes(c);

    drugs.forEach((d) => {
      if (symptomId === "dry_cough") {
        if (d.id === "osimertinib" || d.id === "amiodarone" || d.id === "methotrexate_ra") {
          addCulprit(
            d,
            "high",
            "高危肺部信号（须优先排除 ILD）",
            `「${d.name}」存在药物性间质性肺病（ILD / 肺炎）黑框警示，若干咳伴新发气短、活动后胸闷或低热不可按普通感冒处理。`,
            "请尽快联系肿瘤/心内/风湿专科评估肺部高分辨 CT 与血氧，切勿拖延观察。",
            true
          );
        } else if (d.id === "acei_pril" || hasCls(d, "acei_only")) {
          addCulprit(
            d,
            "medium",
            "高频典型副作用（约 5–20%）",
            "普利类（ACEI）抑制缓激肽降解导致气道刺激性干咳（夜间平卧加重、常无痰），抗生素与普通止咳药通常无效。",
            "切勿自行骤停降压药；复诊可询问心内科是否替换为缓激肽蓄积极低的沙坦类（ARB）。",
            false
          );
        } else if (d.id === "ics_laba_inhaler") {
          addCulprit(
            d,
            "medium",
            "吸入局部刺激 / 声嘶鹅口疮排查",
            "吸入激素若未在每次吸药后彻底清水漱口并吐出，咽喉药物沉积易致咽痒干咳、声音嘶哑或口腔白膜（鹅口疮）。",
            "立刻规范“吸入后彻底漱口吐水”动作；若伴口腔白斑或呼吸困难请呼吸科复查。",
            false
          );
        }
      } else if (symptomId === "muscle_pain") {
        if (hasCls(d, "statin")) {
          const pgxBoost = d.id === "simvastatin" && pgxSet.has("slco1b1_dec");
          addCulprit(
            d,
            "high",
            pgxBoost ? "极高危（叠加 SLCO1B1 基因易感）" : "重点警惕他汀相关肌病",
            pgxBoost
              ? "您已标注 SLCO1B1 减功能基因型且在服辛伐他汀，外周肌肉暴露量显著升高，肌痛与横纹肌溶解风险倍增。"
              : "他汀类（尤其联用强 CYP3A4 抑制剂或高剂量时）可引起对称性近端肌痛、乏力，罕见但严重的横纹肌溶解可致酱油色尿与急性肾衰。",
            "建议尽快抽血查肌酸激酶（CK）与肝功能；如伴深茶色/酱油色尿或极度无力请立刻急诊！",
            true
          );
        } else if (d.id === "colchicine") {
          addCulprit(
            d,
            "high",
            "高危神经肌病警示",
            "秋水仙碱蓄积（尤其合并肾功下降或联用他汀/克拉霉素）可诱发严重肌无力、神经肌病与骨髓抑制。",
            "请尽快联系医生评估 CK、血常规与肾功能，切勿自行加量。",
            true
          );
        }
      } else if (symptomId === "ankle_edema") {
        if (hasCls(d, "ccb")) {
          addCulprit(
            d,
            "medium",
            "高频典型副作用（约 5–15%）",
            "地平类（氨氯地平/硝苯地平）优先扩张外周微动脉而静脉扩张较弱，导致毛细血管静水压升高，常表现为双侧脚踝下午/傍晚凹陷性水肿。",
            "切勿自行停药或乱加利尿剂；复诊可请医生评估联合沙坦/普利类（可扩张微静脉显著减轻水肿）或调整方案。",
            false
          );
        } else if (hasCls(d, "nsaid") || d.id === "prednisone") {
          addCulprit(
            d,
            "medium",
            "水钠潴留诱因",
            "NSAIDs 止痛药或口服糖皮质激素会抑制肾脏排钠排水，诱发下肢浮肿、血压升高甚至加重心衰。",
            "如短期内体重骤增或伴夜间平卧憋气，请尽快心内科/肾内科复诊。",
            false
          );
        }
      } else if (symptomId === "bleeding_bruise") {
        if (d.id === "warfarin" || hasCls(d, "doac")) {
          addCulprit(
            d,
            "high",
            "高危抗凝出血信号",
            `「${d.name}」直接抑制凝血因子活性，异常牙龈渗血、大面积瘀斑、血尿或柏油样黑便提示抗凝过度或隐匿内出血。`,
            d.id === "warfarin"
              ? "华法林用户请尽快加测凝血 INR；如出现黑便、呕血或剧烈头痛请立刻拨打 120 / 前往急诊！"
              : "如出血不止、出现黑便/血尿或外伤后剧烈头痛请立刻急诊，并携带在用药盒供医生评估。",
            true
          );
        } else if (hasCls(d, "antiplatelet") || hasCls(d, "nsaid") || d.id === "danshen_ginkgo" || hasCls(d, "ssri")) {
          addCulprit(
            d,
            "high",
            "出血风险叠加源",
            `「${d.name}」抑制血小板聚集或损伤胃黏膜屏障，多药联用时消化道黏膜及皮下出血风险倍增。`,
            "记录出血部位与频次并复诊查血常规/便潜血；支架术后抗栓药严禁自行骤停！",
            true
          );
        } else if (d.id === "bismuth_pectin" || d.id === "folic_acid_iron_prenatal") {
          addCulprit(
            d,
            "info",
            d.id === "bismuth_pectin" ? "良性铋盐黑便鉴别提示" : "良性补铁黑便鉴别提示",
            d.id === "bismuth_pectin"
              ? "枸橼酸铋钾/果胶铋会在肠道生成硫化铋使大便呈无光泽灰黑色及舌苔发黑，常被患者误以为胃出血！"
              : "口服铁剂（琥珀酸亚铁/速力菲/含铁孕维）在肠道氧化形成硫化亚铁，令大便呈无光泽墨绿色或黑色，属常见正常现象。",
            "若大便成形无光泽且无头晕乏力多属良性染色；但若呈黏稠发亮柏油样、伴头晕心慌或同时吃阿司匹林/NSAIDs，务必查大便潜血排查真出血！",
            false
          );
        }
      } else if (symptomId === "hypoglycemia") {
        if (d.id === "insulin_basal_rapid") {
          addCulprit(
            d,
            "high",
            "最高警示级胰岛素低血糖",
            "胰岛素注射剂量偏大、进餐延迟、运动增加或肾功下降均可迅速诱发低血糖（心慌、出冷汗、手抖甚至意识障碍）。",
            "立刻测指尖血糖；<3.9 mmol/L 且清醒立刻按 15-15 法则口服 15g 葡萄糖/糖水，记录时间供内分泌科微调单位数。",
            true
          );
        } else if (hasCls(d, "sulfonylurea")) {
          addCulprit(
            d,
            "high",
            d.id === "xiaoke_wan" ? "极高危（中成药隐含西药格列本脲）" : "高危低血糖诱发药",
            d.id === "xiaoke_wan"
              ? "消渴丸每 10 丸含 2.5mg 强效长半衰期格列本脲，在进食减少、老年或肾功下降时极易反复诱发严重低血糖！"
              : "磺脲类呈非葡萄糖依赖性持续促胰岛素分泌，易导致延迟性或夜间低血糖。",
            "立刻测指尖血糖；若 <3.9 mmol/L 且意识清醒立刻遵循 15-15 法则口服 15g 葡萄糖/糖水，复诊请医生评估下调或换药。",
            true
          );
        } else if (hasCls(d, "beta_blocker")) {
          addCulprit(
            d,
            "medium",
            "低血糖警报掩盖因子",
            "β 阻滞剂（倍他乐克等）会掩盖低血糖时的心慌、手抖先兆，使患者仅剩出冷汗或直接进展为意识模糊。",
            "糖友联用 β 阻滞剂时须增加指尖血糖自测频次，不要仅靠“有没有心慌”判断是否低血糖。",
            false
          );
        }
      } else if (symptomId === "rash_blister") {
        if (d.id === "carbamazepine" || d.id === "allopurinol") {
          const pgxMatch = (d.id === "carbamazepine" && pgxSet.has("hla_b_1502")) || (d.id === "allopurinol" && pgxSet.has("hla_b_5801"));
          addCulprit(
            d,
            "high",
            pgxMatch ? "极高危 SJS/TEN 急症红线（已命中 HLA 阳性）" : "高危重症药疹红线（须排查 SJS/TEN）",
            `「${d.name}」在东亚人群中与致命性 Stevens-Johnson 综合征（SJS）/ 大疱性表皮坏死松解症（TEN）高度相关，尤其启药前 8 周内！`,
            "如皮疹迅速扩散、伴发热、眼结膜充血、口腔/口唇破溃或皮肤起水疱脱皮，请立刻前往医院急诊皮肤科，切勿自行涂药拖延！",
            true
          );
        } else if (d.id === "cephalosporin" || d.id === "levofloxacin" || d.id === "gefitinib_erlotinib" || d.id === "osimertinib") {
          addCulprit(
            d,
            "medium",
            "常见药疹 / 靶向痤疮样皮疹",
            d.id === "gefitinib_erlotinib" || d.id === "osimertinib"
              ? "EGFR-TKI 靶向药常引起痤疮样皮疹、甲沟炎与皮肤干燥（通常提示药物起效但须规范分级护理）。"
              : "抗菌药物可诱发过敏性药疹或光敏皮疹，如伴呼吸困难、喉咙发紧或面部肿胀属过敏急症。",
            "拍照留存皮疹形态供主治医生分级评估；如伴喘憋、嘴唇肿胀立刻拨打 120。",
            false
          );
        }
      } else if (symptomId === "dizziness_fall") {
        if (hasCls(d, "antihypertensive") || d.id === "nitrate" || d.id === "tamsulosin" || d.id === "timolol_eyedrop") {
          addCulprit(
            d,
            "medium",
            d.id === "timolol_eyedrop" ? "滴眼液全身吸收致心率偏慢 / 头晕" : "血压偏低 / 体位性低血压诱因",
            d.id === "timolol_eyedrop"
              ? "噻吗洛尔滴眼液经鼻泪管吸收入血可降心率降血压，尤其与口服降压/降心率药叠加时引发头晕乏力。"
              : `「${d.name}」扩张血管或阻滞 α1 受体时，清晨或夜间起夜瞬间易出现脑供血一过性不足导致眼前发黑跌倒。`,
            d.id === "timolol_eyedrop"
              ? "立刻测静息心率与血压，每次滴眼后务必按压内眼角泪囊 1–2 分钟并请眼科评估是否换前列腺素类眼药水。"
              : "立刻坐下或平躺测卧立位血压并记录数值，起身遵循“三个 30 秒”慢起原则，复诊交医生微调剂量。",
            false
          );
        } else if (d.id === "progesterone_dydrogesterone") {
          addCulprit(
            d,
            "medium",
            "口服黄体酮代谢物镇静眩晕",
            "口服微粒化黄体酮在肝内代谢生成镇静性产物（尤其随餐高脂同服时吸收暴增），常引起剧烈头晕、天旋地转与嗜睡。",
            "务必调整为临睡前远离晚餐（距餐 ≥2 小时）服用，服后切勿驾车或下床行走防跌倒，或咨询产科评估地屈孕酮/阴道制剂。",
            false
          );
        } else if (d.id === "lithium") {
          addCulprit(
            d,
            "high",
            "极高危锂中毒早期信号排查",
            "碳酸锂出现明显头晕、步态不稳、双手粗大震颤、恶心腹泻或口齿不清，极可能是血锂突破中毒浓度红线！",
            "切勿自行加量，请立刻联系精神科急查血锂谷浓度与肾功能，如伴意识模糊立刻急诊！",
            true
          );
        } else if (hasCls(d, "cns_depressant") || hasCls(d, "beers_antipsychotic") || hasCls(d, "first_gen_antihistamine")) {
          addCulprit(
            d,
            "high",
            "中枢镇静与跌倒骨折高危",
            `「${d.name}」具有明显中枢抑制或抗胆碱作用，夜间起夜极易引发 65 岁+长辈平衡失调与髋部骨折（Beers 高危）。`,
            "切勿驾车或高空作业；老年患者复诊建议请医生评估减停或更换更温和方案。",
            true
          );
        } else if (d.id === "digoxin") {
          addCulprit(
            d,
            "high",
            "警惕洋地黄中毒或心动过缓",
            "地高辛窗极窄，头晕伴心率显著偏慢（<55次/分）、恶心呕吐或视物发黄发绿提示洋地黄中毒。",
            "立刻测量静息脉搏/心率，如明显过缓或伴恶心视物异常请尽快心内科查血钾与地高辛血药浓度。",
            true
          );
        }
      } else if (symptomId === "gi_upset") {
        if (d.id === "alendronate") {
          addCulprit(
            d,
            "high",
            "食管黏膜化学灼伤警示",
            "阿仑膦酸钠若送服水量不足（<200mL）或服后未保持直立 ≥30 分钟，滞留食管可引起剧烈反酸、吞咽痛与食管溃疡。",
            "若出现新发吞咽困难、胸骨后疼痛或持续加重反酸，请尽快咨询医生评估食管黏膜情况。",
            true
          );
        } else if (hasCls(d, "nsaid") || d.id === "aspirin" || d.id === "prednisone") {
          addCulprit(
            d,
            "high",
            "胃黏膜损伤与溃疡出血风险",
            `「${d.name}」抑制胃黏膜保护性前列腺素合成，长期或叠加联用极易诱发胃痛、糜烂出血。`,
            "如出现上腹持续剧痛或大便发黑请立刻就医；常规复诊可询问医生是否需要加用护胃药。",
            true
          );
        } else if (d.id === "metformin" || d.id === "acarbose" || d.id === "semaglutide_glp1" || d.id === "colchicine") {
          addCulprit(
            d,
            "medium",
            "常见剂量相关胃肠道反应",
            `「${d.name}」启药或加量初期常引起轻中度恶心、腹胀、排气增多或软便（秋水仙碱腹泻常提示接近毒性剂量上限）。`,
            "二甲双胍可随餐服或讨论换缓释片；秋水仙碱若出现明显腹泻呕吐应立刻联系医生防蓄积中毒。",
            false
          );
        }
      } else if (symptomId === "fatigue_cramp") {
        if (hasCls(d, "diuretic")) {
          addCulprit(
            d,
            "high",
            "排钾低血钾高频诱因",
            `「${d.name}」促进尿钾排泄，易导致低血钾，典型表现为双腿抽筋、四肢软瘫乏力与心悸早搏。`,
            "建议尽快抽血复查电解质（血钾、血钠）与肾功能，由医生决定是否补钾或调整降压组合。",
            true
          );
        } else if (hasCls(d, "raas") || hasCls(d, "k_sparing_diuretic")) {
          addCulprit(
            d,
            "high",
            "保钾高血钾排查项",
            `「${d.name}」抑制醛固酮减少排钾，血钾过高（>5.5 mmol/L）同样可表现为极度肌无力、口周麻木与致命心律失常。`,
            "严禁盲目自行吃补钾药或低钠盐！请先化验血钾与心电图明确偏高还是偏低。",
            true
          );
        } else if (d.id === "digoxin" || d.id === "amiodarone" || d.id === "levothyroxine") {
          addCulprit(
            d,
            "medium",
            "心率 / 甲状腺代谢排查项",
            `「${d.name}」血药波动或甲状腺功能偏高/偏低均可表现为持续乏力、心慌心悸。`,
            "复诊建议携带在用药单同步检查心电图、电解质及甲功（TSH/FT4）。",
            false
          );
        }
      } else if (symptomId === "drowsiness_drymouth") {
        if (hasCls(d, "first_gen_antihistamine")) {
          addCulprit(
            d,
            "medium",
            "隐蔽一代抗组胺嗜睡源（氯苯那敏）",
            `「${d.name}」含有马来酸氯苯那敏（扑尔敏），易穿透血脑屏障引起明显犯困、反应迟钝、口干及老年排尿困难。`,
            "服药期间严禁开车、操作机械或高空作业，并核对是否叠加了多种复方感冒药。",
            false
          );
        } else if (hasCls(d, "cns_depressant") || hasCls(d, "beers_antipsychotic") || d.id === "zhenju_jiangya") {
          addCulprit(
            d,
            "medium",
            "中枢镇静 / 抗胆碱反应",
            `「${d.name}」作用于中枢神经受体（珍菊降压片含可乐定），常引起白天困倦、口干、头昏与便秘。`,
            "切勿自行骤停（可乐定/安眠药骤停有反跳风险）；复诊可与医生沟通调整服药时间或换用低镇静替代药。",
            false
          );
        } else if (d.id === "montelukast") {
          addCulprit(
            d,
            "high",
            "FDA 黑框神经精神事件排查",
            "孟鲁司特钠（顺尔宁）偶可引发噩梦、睡眠紊乱、烦躁易怒或白天情绪精力改变。",
            "请记录发作时间并与呼吸科/儿科医生评估是否需要停换其他抗过敏或吸入控制方案。",
            true
          );
        }
      } else if (symptomId === "fever_sorethroat") {
        if (["propylthiouracil_methimazole", "methotrexate_ra", "azathioprine", "cdk46_inhibitor", "carbamazepine", "linezolid", "leflunomide", "zhongganling"].includes(d.id)) {
          addCulprit(
            d,
            "high",
            "极高危粒细胞缺乏 / 骨髓抑制红线",
            `「${d.name}」可诱发罕见但致命的粒细胞缺乏症或重度骨髓抑制！突发高热、寒战、剧烈咽痛或反复口腔溃疡往往是白细胞清零的首发信号！`,
            "切勿当普通感冒自行买退烧药硬扛！请当日立即就近医院查血常规（白细胞与中性粒细胞计数）并立刻联系主治专科医生！",
            true
          );
        }
      }
    });

    const pOrder = { high: 1, medium: 2, info: 3 };
    culprits.sort((a, b) => (pOrder[a.priority] || 9) - (pOrder[b.priority] || 9));
    const hasRedFlag = culprits.some((c) => c.redFlag);
    const topNames = culprits.slice(0, 3).map((c) => c.drugName.split("（")[0]).join("、");

    return {
      symptomId: symMeta.id,
      symptomLabel: symMeta.label,
      drugCount: drugs.length,
      culprits,
      hasRedFlag,
      doctorQuestion:
        culprits.length > 0
          ? `“医生，我近期出现「${symMeta.short}」，自查清单中的「${topNames}」可能与此有关，请问需要做哪项化验排查或如何安全调整方案？”`
          : `“医生，我近期出现「${symMeta.short}」，自查目前在用药物暂未指向高频典型诱因，请问需要排查哪些其他原因？”`,
      negativeNote:
        culprits.length === 0
          ? `在当前已选的 ${drugs.length} 项药物中，暂未匹配到「${symMeta.label}」的高频典型诱发药。系统拒绝牵强归因，请切勿自行停用现有慢病药，如症状持续或加重请及时就医排查其他病因。`
          : null,
      source: "NMPA 药品说明书 · OpenFDA Labeling · Naranjo ADR 因果评估临床思维"
    };
  }

  // 18. V8.0 新增：中国家庭 6 大类食药与营养素避坑矩阵（酒、西柚、绿叶菜维K、低钠盐高钾、奶豆浆茶咖啡、高盐草本）
  function generateFoodNutrientMatrix(selectedDrugs) {
    const drugs = selectedDrugs || [];
    const byId = (ids) => drugs.filter((d) => ids.includes(d.id));
    const byCls = (cls) => drugs.filter((d) => (d.classes || []).includes(cls));
    const byIng = (ing) => drugs.filter((d) => (d.ingredients || []).includes(ing));
    const uniq = (arr) => [...new Map(arr.map((d) => [d.id, d])).values()];
    const names = (arr) => arr.map((d) => d.name.split("（")[0]).join("、");

    const categories = [];

    // 1. 酒精 / 料酒 / 含酒精饮品
    const disulfiram = byCls("disulfiram_risk");
    const apapDrugs = byIng("acetaminophen");
    const alcBleed = uniq([...byId(["warfarin", "rivaroxaban", "apixaban_dabigatran"]), ...byCls("nsaid")]);
    const alcMet = uniq([...byCls("biguanide"), ...byId(["insulin_basal_rapid"])]);
    const alcHepato = byId(["isoniazid", "leflunomide"]);
    const alcMaoi = byId(["linezolid"]);
    const alcTopical = byId(["tacrolimus_ointment"]);
    const alcCns = uniq([...byCls("cns_depressant"), ...byCls("first_gen_antihistamine")]);
    const alcHits = uniq([...disulfiram, ...apapDrugs, ...alcBleed, ...alcMet, ...alcHepato, ...alcMaoi, ...alcTopical, ...alcCns]);
    if (alcHits.length > 0) {
      const reasons = [];
      if (disulfiram.length > 0) reasons.push(`与「${names(disulfiram)}」发生双硫仑样致命反应（停药后 7 天内滴酒不沾）`);
      if (alcMaoi.length > 0) reasons.push("利奈唑胺具 MAOI 活性，忌红酒/啤酒/陈年奶酪/腐乳/腊肉等高酪胺食物防高血压危象");
      if (alcTopical.length > 0) reasons.push("外涂他克莫司软膏（普特彼）期间饮酒可引发剧烈面部潮红灼热");
      if (apapDrugs.length > 0 || alcHepato.length > 0) reasons.push(`与「${names(uniq([...apapDrugs, ...alcHepato]))}」叠加剧增急性肝损伤风险`);
      if (alcBleed.length > 0) reasons.push(`与「${names(alcBleed)}」叠加显著放大胃出血与内出血风险`);
      if (alcMet.length > 0) reasons.push(`与「${names(alcMet)}」合用显著增加乳酸酸中毒或延迟性严重低血糖风险`);
      if (alcCns.length > 0) reasons.push(`与「${names(alcCns)}」叠加导致重度嗜睡、跌倒或呼吸抑制`);
      categories.push({
        id: "alcohol",
        title: "酒精 / 料酒 / 含醇与高酪胺食品",
        level: "high",
        statusLabel: "严禁饮酒（高危红线）",
        drugs: names(alcHits),
        guidance: reasons.join("；") + "。"
      });
    } else {
      categories.push({
        id: "alcohol",
        title: "酒精 / 料酒 / 含醇与高酪胺食品",
        level: "safe",
        statusLabel: "暂未命中高危红线",
        drugs: "当前无酒精强禁忌药",
        guidance: "服药期间仍建议少饮或不饮酒，避免刺激胃黏膜或干扰血压血糖平稳。"
      });
    }

    // 2. 西柚 / 柚子汁（CYP3A4 强抑制）
    const gfHits = byId(["simvastatin", "atorvastatin", "nifedipine", "amlodipine", "tacrolimus_cyclosporine", "colchicine", "amiodarone", "rivaroxaban", "osimertinib", "cdk46_inhibitor", "finerenone", "domperidone_metoclopramide", "ics_laba_inhaler", "lenvatinib_sorafenib"]);
    if (gfHits.length > 0) {
      categories.push({
        id: "grapefruit",
        title: "西柚 / 柚子汁 / 酸橙",
        level: "high",
        statusLabel: "严禁同食（CYP3A4 蓄积）",
        drugs: names(gfHits),
        guidance: `西柚呋喃香豆素不可逆抑制肠道 CYP3A4 酶达 24–72 小时，会使「${names(gfHits)}」血药浓度成倍升高（瑞舒伐他汀等非 3A4 药物不受此显著影响）。`
      });
    } else {
      categories.push({
        id: "grapefruit",
        title: "西柚 / 柚子汁 / 酸橙",
        level: "safe",
        statusLabel: "无已知 CYP3A4 红线",
        drugs: "当前无高敏 3A4 窄窗底物",
        guidance: "当前清单暂未检出受西柚强烈抑制代谢的高危药物，常规适量食用水果即可。"
      });
    }

    // 3. 深绿叶菜 / 富含维生素 K 食物
    const vitKHits = byId(["warfarin"]);
    if (vitKHits.length > 0) {
      categories.push({
        id: "vitamin_k",
        title: "绿叶菜 / 维 K 食物（菠菜、猪肝）",
        level: "medium",
        statusLabel: "保持摄入稳定（非绝对禁食）",
        drugs: names(vitKHits),
        guidance: "华法林黄金营养原则：并非完全不能吃菠菜、西兰花或绿茶，而是保持每日绿叶菜摄入量相对稳定；突然暴吃会拮抗药效致血栓，突然断菜则 INR 飙升出血。"
      });
    } else {
      categories.push({
        id: "vitamin_k",
        title: "绿叶菜 / 维 K 食物（菠菜、猪肝）",
        level: "safe",
        statusLabel: "正常均衡食用",
        drugs: "未在用华法林",
        guidance: "当前未服用维生素 K 拮抗剂，保持每日足量新鲜蔬菜均衡饮食有益心血管代谢。"
      });
    }

    // 4. 低钠盐（含氯化钾）/ 高钾蔬果
    const highKHits = uniq([...byCls("k_sparing_diuretic"), ...byCls("raas")]);
    if (highKHits.length > 0) {
      const hasKsparing = byCls("k_sparing_diuretic").length > 0;
      categories.push({
        id: "high_potassium",
        title: "低钠盐（含氯化钾）/ 高钾蔬果",
        level: hasKsparing ? "high" : "medium",
        statusLabel: hasKsparing ? "严防低钠盐（高钾红线）" : "慎用低钠盐 · 定期查血钾",
        drugs: names(highKHits),
        guidance: `「${names(highKHits)}」可减少肾脏排钾。国内市售低钠盐含约 25%–30% 氯化钾，叠加肾功下滑或大量香蕉/橙汁极易诱发隐匿高血钾与心律失常！`
      });
    } else {
      categories.push({
        id: "high_potassium",
        title: "低钠盐（含氯化钾）/ 高钾蔬果",
        level: "safe",
        statusLabel: "暂未命中保钾禁忌",
        drugs: "当前无保钾类药物",
        guidance: "若同时使用排钾利尿剂（如氢氯噻嗪/珍菊降压片）反需留意低钾，请结合血钾化验单调整饮食。"
      });
    }

    // 5. 牛奶 / 豆浆 / 浓茶 / 咖啡
    const gap4 = byCls("needs_4h_cation_gap");
    const gap2 = byCls("needs_2h_cation_gap");
    const ironCation = byId(["calcium_iron", "folic_acid_iron_prenatal"]);
    const cafCold = uniq([...byIng("caffeine"), ...byId(["theophylline"])]);
    const levoMeal = byId(["levodopa_benserazide"]);
    const dairyHits = uniq([...gap4, ...gap2, ...ironCation, ...cafCold, ...levoMeal]);
    if (dairyHits.length > 0) {
      const notes = [];
      if (gap4.length > 0) notes.push(`「${names(gap4)}」须白开水清晨单服，与牛奶、豆浆、咖啡间隔 ≥4 小时（防螯合失效）`);
      if (levoMeal.length > 0) notes.push("美多芭（左旋多巴）须避开高蛋白肉蛋奶豆（竞争入脑转运体），建议餐前 30–60 分钟空腹服");
      if (gap2.length > 0) notes.push(`「${names(gap2)}」与奶制品/钙铁饮品间隔 ≥2 小时`);
      if (ironCation.length > 0) notes.push("补铁/钙剂服药前后 2 小时避开浓茶与浓咖啡（鞣酸阻碍铁吸收）");
      if (cafCold.length > 0) notes.push(`「${names(cafCold)}」忌与浓咖啡/浓茶叠加防心悸、手抖或茶碱毒性放大`);
      categories.push({
        id: "dairy_tea_coffee",
        title: "牛奶 / 豆浆 / 浓茶 / 咖啡",
        level: "medium",
        statusLabel: "需错开 2–4 小时 / 避浓茶",
        drugs: names(dairyHits),
        guidance: notes.join("；") + "。"
      });
    } else {
      categories.push({
        id: "dairy_tea_coffee",
        title: "牛奶 / 豆浆 / 浓茶 / 咖啡",
        level: "safe",
        statusLabel: "温白开水送服即可",
        drugs: "当前无强螯合禁忌药",
        guidance: "通用临床规范仍建议所有药片首选温白开水送服，不直接用茶水、果汁或咖啡吞药。"
      });
    }

    // 6. 高盐腌制品 / 甘草零食 / 圣约翰草保健品
    const bpSteroid = uniq([...byCls("antihypertensive"), ...byCls("steroid_oral")]);
    const lithSalt = byId(["lithium"]);
    const sjwSensitive = uniq([...byCls("cyp3a4_substrate"), ...byId(["warfarin", "clopidogrel", "digoxin", "apixaban_dabigatran"]), ...byCls("ssri"), ...byCls("snri")]);
    const herbHits = uniq([...bpSteroid, ...lithSalt, ...sjwSensitive]);
    if (herbHits.length > 0) {
      const notes = [];
      if (lithSalt.length > 0) notes.push("碳酸锂须保持每日食盐与饮水量相对稳定，切勿突然过度无盐清淡饮食（低钠极易诱发锂中毒！）");
      if (bpSteroid.length > 0) notes.push(`「${names(bpSteroid)}」须控盐（<5g/日）并少吃甘草话梅/甘草片（防假性醛固酮增多致血压反弹、水肿与低钾）`);
      if (sjwSensitive.length > 0) notes.push(`严禁擅自叠加含圣约翰草（贯叶连翘）的助眠/解压保健品，以免加速「${names(sjwSensitive.slice(0, 3))}」失效或诱发不良反应`);
      categories.push({
        id: "salt_herbs_supplements",
        title: "高盐腌制 / 甘草零食 / 保健草本",
        level: "medium",
        statusLabel: "限盐并警惕草本补剂",
        drugs: names(herbHits.slice(0, 4)) + (herbHits.length > 4 ? ` 等 ${herbHits.length} 药` : ""),
        guidance: notes.join("；") + "。"
      });
    } else {
      categories.push({
        id: "salt_herbs_supplements",
        title: "高盐腌制 / 甘草零食 / 保健草本",
        level: "safe",
        statusLabel: "低盐均衡 · 慎添保健品",
        drugs: "当前无强酶诱导冲突",
        guidance: "添加任何海淘草本保健品或中药偏方前，建议先录入药库排查代谢酶干扰。"
      });
    }

    return categories;
  }

  // 19. V8.0 新增：7 日用药依从性打卡计算引擎（PDC 执行率 + 最易漏服时段识别）
  function evaluateAdherenceLog(adherenceLog = {}, schedSlots = [], refDateStr = null) {
    const baseDate = refDateStr ? new Date(refDateStr) : new Date();
    const pad2 = (n) => String(n).padStart(2, "0");
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(baseDate.getTime() - i * 24 * 60 * 60 * 1000);
      const iso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
      days.push({ iso, label: `${d.getMonth() + 1}/${d.getDate()}` });
    }

    const activeSlots = (schedSlots || []).filter((s) => s.items && s.items.length > 0);
    const trackSlots =
      activeSlots.length > 0
        ? activeSlots.map((s) => ({ id: s.id, title: s.title, count: s.items.length }))
        : [
            { id: "morning_empty", title: "清晨空腹", count: 0 },
            { id: "breakfast", title: "早餐后", count: 0 },
            { id: "bedtime", title: "临睡前", count: 0 }
          ];

    let takenCount = 0;
    let missedCount = 0;
    const slotStats = {};
    trackSlots.forEach((sl) => {
      slotStats[sl.id] = { id: sl.id, title: sl.title, taken: 0, missed: 0 };
    });

    days.forEach((day) => {
      trackSlots.forEach((sl) => {
        const key = `${day.iso}__${sl.id}`;
        const st = adherenceLog[key];
        if (st === "taken") {
          takenCount++;
          slotStats[sl.id].taken++;
        } else if (st === "missed") {
          missedCount++;
          slotStats[sl.id].missed++;
        }
      });
    });

    const loggedCount = takenCount + missedCount;
    const totalExpected = days.length * trackSlots.length;
    const adherencePct = loggedCount > 0 ? Math.round((takenCount / loggedCount) * 100) : null;

    // 计算最近连续完整无漏服打卡天数
    let streakDays = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      const day = days[i];
      let anyTaken = false;
      let anyMissed = false;
      trackSlots.forEach((sl) => {
        const st = adherenceLog[`${day.iso}__${sl.id}`];
        if (st === "taken") anyTaken = true;
        if (st === "missed") anyMissed = true;
      });
      if (anyTaken && !anyMissed) streakDays++;
      else break;
    }

    // 识别漏服率最高的薄弱时段
    let worstSlot = null;
    Object.values(slotStats).forEach((s) => {
      const tot = s.taken + s.missed;
      if (s.missed > 0 && tot > 0) {
        const missRate = Math.round((s.missed / tot) * 100);
        if (!worstSlot || missRate > worstSlot.missRate || (missRate === worstSlot.missRate && s.missed > worstSlot.missed)) {
          worstSlot = { id: s.id, title: s.title, missed: s.missed, total: tot, missRate };
        }
      }
    });

    let summaryText = "尚未开始近 7 日服药打卡记录，点击下方网格或「载入 7 日仿真打卡」即可量化用药依从率（PDC）。";
    if (loggedCount > 0) {
      summaryText = `近 7 日已记录 ${loggedCount} 个时段，按时服药 ${takenCount} 次、漏服 ${missedCount} 次，依从率 ${adherencePct}%（连续全达标 ${streakDays} 天）。${
        worstSlot
          ? `薄弱环节：「${worstSlot.title}」漏服率 ${worstSlot.missRate}%（${worstSlot.missed}/${worstSlot.total}），建议重点开启手机日历 (.ics) 闹钟。`
          : "各时段均未见漏服，继续保持规律用药！"
      }`;
    }

    return {
      days,
      trackSlots,
      totalExpected,
      takenCount,
      missedCount,
      loggedCount,
      adherencePct,
      streakDays,
      worstSlot,
      summaryText
    };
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
    generateCompliantPostDraft,
    evaluateMissedDose,
    evaluateProcedureSafety,
    evaluateCabinetExpiry,
    encodeShareHash,
    decodeShareHash,
    calculatePediatricFeverDose,
    generateMonitoringPlan,
    buildMonitoringICS,
    attributeAdverseSymptom,
    generateFoodNutrientMatrix,
    evaluateAdherenceLog
  };
})();
