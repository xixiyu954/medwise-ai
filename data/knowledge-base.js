/**
 * 「药懂你（MedWise）」V5.0 循证医药结构化全量知识库（75 项药库 / 44 条规则 / 家庭档案 / What-If 替代策略）（零后端直读模块）
 * 涵盖：
 *  - 60 项中西药、复方中成药、肿瘤靶向药、器官移植/风湿窄窗药、活血中药及饮食因子
 *  - 34 条临床高危 DDI / 三联 / 肿瘤 pH/CYP / QT / 5-HT / 黑框 / 中西药规则
 *  - 4 大特殊人群安全护栏（孕妇/备孕、哺乳期、儿童<18岁、≥65岁长辈 AGS Beers 2023）
 *  - 临床服药时间约束属性（支持每日 5 时段确定性智能排班引擎）
 *  - 7 项核心体检指标 + 6 个月多期仿真复查趋势曲线
 *  - OpenFDA FAERS 信号参考 + ClinicalTrials.gov API v2 病种映射
 */

window.MEDWISE_KB = {
  meta: {
    version: "10.0.0",
    updatedAt: "2026-12-07",
    sources: [
      "国家药品监督管理局（NMPA）公开药品说明书 & 不良反应信息通报",
      "OpenFDA Drug Labeling & FAERS 公开数据",
      "CPIC 药物基因组学临床实施指南（PGx）",
      "AGS Beers Criteria 2023（老年潜在不适当用药准则）",
      "NCCN / CSCO / NIH COVID-19 / AASLD / GOLD / GINA 临床多专科用药指南",
      "KDIGO 2024 CKD 指南（CKD-EPI 2021） & HL7 FHIR R4 标准数据模型",
      "ClinicalTrials.gov REST API v2 公开在招临床试验库"
    ]
  },

  // ==================== 1. 特殊人群定义 ====================
  populations: [
    { id: "adult", label: "普通成人", badge: "常规", desc: "18–64 岁非孕哺常规成人" },
    { id: "pregnant", label: "孕妇 / 备孕", badge: "致畸红线", desc: "妊娠期或近期备孕，严查致畸与胎盘毒性" },
    { id: "lactating", label: "哺乳期", badge: "入乳筛查", desc: "母乳喂养期，关注乳汁分泌与抑制泌乳风险" },
    { id: "pediatric", label: "儿童 / 青少年(<18岁)", badge: "成长护栏", desc: "严防瑞氏综合征、软骨损伤与复方过量，同步启用按体重退烧换算器" },
    { id: "elderly", label: "65岁+长辈", badge: "Beers 2023", desc: "启用 AGS Beers 准则，严查跌倒、低血糖与抗胆碱风险" }
  ],

  // ==================== 1B. V7.0 东亚 / 中国人群高频药物基因组学（CPIC PGx） ====================
  pgxMarkers: [
    { id: "cyp2c19_pm", label: "CYP2C19 弱代谢 (*2/*3)", freq: "中国人群约 14–17%", loinc: "57132-3" },
    { id: "hla_b_1502", label: "HLA-B*15:02 阳性", freq: "汉族约 8–15%", loinc: "57979-7" },
    { id: "hla_b_5801", label: "HLA-B*58:01 阳性", freq: "汉族约 10–20%", loinc: "57980-5" },
    { id: "nudt15_tpmt", label: "NUDT15 / TPMT 缺陷", freq: "东亚约 15–20%", loinc: "93399-4" },
    { id: "slco1b1_dec", label: "SLCO1B1 减功能 (*5/*15)", freq: "汉族约 12–15%", loinc: "79716-7" },
    { id: "cyp2d6_pm", label: "CYP2D6 弱/中代谢 (*10)", freq: "东亚高频", loinc: "47403-1" },
    { id: "vkorc1_cyp2c9", label: "VKORC1 / CYP2C9 高敏", freq: "中国人群 >80%", loinc: "50956-2" }
  ],

  pgxRules: [
    {
      id: "pgx_cyp2c19_clopidogrel",
      markerId: "cyp2c19_pm",
      matchDrugIds: ["clopidogrel"],
      severity: "high",
      title: "【CPIC A 级基因红线】CYP2C19 弱代谢型 × 氯吡格雷（波立维）：抗栓失效高危",
      plainSummary: "FDA 黑框警告：CYP2C19 弱代谢人群无法有效激活氯吡格雷，支架内血栓与心梗卒中风险显著升高。CPIC 指南强建议请心内科评估替换为不受 CYP2C19 影响的抗血小板药（如替格瑞洛）。",
      mechanism: "氯吡格雷属前体药物，需经 CYP2C19 两步氧化活化；*2/*3 缺失等位基因导致活性硫醇代谢物骤降。",
      doctorQuestions: ["“医生，我基因检测提示 CYP2C19 弱代谢，目前吃的氯吡格雷是否需要评估更换为替格瑞洛等替代方案？”"],
      source: "CPIC Guideline for Clopidogrel & CYP2C19 (2022) & FDA Boxed Warning"
    },
    {
      id: "pgx_hla1502_cbz",
      markerId: "hla_b_1502",
      matchDrugIds: ["carbamazepine"],
      severity: "high",
      title: "【CPIC A 级绝对禁忌】HLA-B*15:02 阳性 × 卡马西平：致命重症药疹 SJS/TEN 红线",
      plainSummary: "FDA 与 NMPA 黑框警示：汉族及东南亚人群携带 HLA-B*15:02 使用卡马西平极易诱发危及生命的 Stevens-Johnson 综合征（SJS）与大疱性表皮坏死松解症（TEN），指南明确禁用！",
      mechanism: "卡马西平直接结合 HLA-B*15:02 抗原呈递沟槽，激活细胞毒性 T 细胞攻击角质形成细胞引发广泛皮肤黏膜坏死。",
      doctorQuestions: ["“医生，我 HLA-B*15:02 阳性，请务必避开卡马西平/奥卡西平，改用其他安全的抗癫痫或止痛方案。”"],
      source: "CPIC Guideline for HLA & Carbamazepine & NMPA/FDA Boxed Warning"
    },
    {
      id: "pgx_hla5801_allopurinol",
      markerId: "hla_b_5801",
      matchDrugIds: ["allopurinol"],
      severity: "high",
      title: "【CPIC A 级基因禁忌】HLA-B*58:01 阳性 × 别嘌醇：致命剥脱性皮炎 / SJS 红线",
      plainSummary: "中国汉族 HLA-B*58:01 携带率高，阳性者服用别嘌醇发生严重皮肤不良反应（SCARs/SJS/DRESS）风险激增数十倍，CPIC 与中国痛风指南强建议禁用别嘌醇并评估非布司他等替代方案。",
      mechanism: "别嘌醇代谢物氧嘌呤醇与 HLA-B*58:01 高亲和结合触发强烈免疫介导皮肤坏死。",
      doctorQuestions: ["“医生，我 HLA-B*58:01 阳性不能吃别嘌醇，降尿酸是否适合改用非布司他或苯溴马隆？”"],
      source: "CPIC Guideline for Allopurinol & HLA-B*58:01 & 中国痛风诊疗指南"
    },
    {
      id: "pgx_nudt15_azathioprine",
      markerId: "nudt15_tpmt",
      matchDrugIds: ["azathioprine"],
      severity: "high",
      title: "【CPIC A 级基因红线】NUDT15 / TPMT 缺陷 × 硫唑嘌呤：致命骨髓抑制高危",
      plainSummary: "东亚人群 NUDT15 突变极高发！携带缺陷基因按常规剂量使用硫唑嘌呤极易在数周内发生重度白细胞清零、脱发与致命感染，须由专科大幅减量（甚至降至 10% 或换药）并密集查血常规。",
      mechanism: "NUDT15 负责水解活化硫鸟嘌呤三磷酸（TdGTP），活性缺失导致 DNA 广泛掺入产生严重骨髓毒性。",
      doctorQuestions: ["“医生，我基因检测提示 NUDT15/TPMT 活性减低，硫唑嘌呤是否需要大幅下调起始剂量或改换非嘌呤类免疫抑制剂？”"],
      source: "CPIC Guideline for Thiopurines & TPMT/NUDT15 (2018)"
    },
    {
      id: "pgx_slco1b1_simvastatin",
      markerId: "slco1b1_dec",
      matchDrugIds: ["simvastatin"],
      severity: "high",
      title: "【CPIC A 级肌病警示】SLCO1B1 减功能 × 辛伐他汀：肌痛与横纹肌溶解风险飙升",
      plainSummary: "SLCO1B1（编码肝摄取转运体 OATP1B1）功能减低会显著升高辛伐他汀血药浓度，CPIC 指南建议避免中高剂量辛伐他汀，优先与医生讨论替换为瑞舒伐他汀、匹伐他汀或普伐他汀。",
      mechanism: "OATP1B1 转运活性下降阻碍辛伐他汀酸进入肝细胞清除，外周骨骼肌暴露量成倍上升。",
      doctorQuestions: ["“医生，我 SLCO1B1 基因功能减低，目前吃的辛伐他汀能否换成肌病风险更低的其他他汀？”"],
      source: "CPIC Guideline for Statins & SLCO1B1 (2022)"
    },
    {
      id: "pgx_cyp2d6_tamoxifen",
      markerId: "cyp2d6_pm",
      matchDrugIds: ["tamoxifen"],
      severity: "high",
      title: "【CPIC A 级肿瘤警示】CYP2D6 弱/中代谢 × 他莫昔芬：抗复发活性代谢物不足",
      plainSummary: "CYP2D6 活性显著降低会大幅减少他莫昔芬向强效活性产物 Endoxifen 的转化，可能影响乳腺癌辅助内分泌防复发获益，建议与肿瘤专科讨论芳香化酶抑制剂（AI）或精准监测方案。",
      mechanism: "CYP2D6 是催化他莫昔芬生成 Endoxifen 的限速酶。",
      doctorQuestions: ["“医生，我 CYP2D6 基因代谢偏弱，他莫昔芬内分泌治疗方案是否需要调整或评估芳香化酶抑制剂？”"],
      source: "CPIC Guideline for CYP2D6 & Tamoxifen"
    },
    {
      id: "pgx_vkorc1_warfarin",
      markerId: "vkorc1_cyp2c9",
      matchDrugIds: ["warfarin"],
      severity: "medium",
      title: "【CPIC A 级抗凝提示】VKORC1 / CYP2C9 高敏型 × 华法林：须低剂量起始严查 INR",
      plainSummary: "超 80% 中国人群携带华法林敏感基因型，常需比欧美标准更低的起始与维持剂量（如 1.5–2.5mg/日），启动与调量期务必密集复查 INR 防出血。",
      mechanism: "VKORC1 靶点表达偏低叠加 CYP2C9 清除减慢，令华法林抗凝敏感性显著增强。",
      doctorQuestions: ["“医生，结合亚洲人/我的基因高敏特点，华法林起始剂量和首次复查 INR 的时间怎么安排最稳妥？”"],
      source: "CPIC Guideline for Pharmacogenetics-Guided Warfarin Dosing"
    }
  ],

  // ==================== 1C. V8.0 患者自报不适症状（ePRO）反向溯源目录 ====================
  adrSymptoms: [
    { id: "dry_cough", label: "持续刺激性干咳 / 气短", short: "干咳 / 气短" },
    { id: "muscle_pain", label: "肌肉酸痛无力 / 茶色尿", short: "肌肉酸痛" },
    { id: "ankle_edema", label: "下肢或脚踝对称水肿", short: "脚踝水肿" },
    { id: "bleeding_bruise", label: "牙龈出血 / 瘀斑 / 黑便", short: "出血 / 瘀斑" },
    { id: "hypoglycemia", label: "心慌手抖 / 出冷汗（低血糖）", short: "心慌低血糖" },
    { id: "rash_blister", label: "新发皮疹 / 口腔破溃 / 水疱", short: "皮疹 / 水疱" },
    { id: "dizziness_fall", label: "头晕 / 起身眼前发黑", short: "头晕目眩" },
    { id: "gi_upset", label: "胃痛反酸 / 恶心腹胀", short: "胃痛 / 反酸" },
    { id: "fatigue_cramp", label: "抽筋乏力 / 心悸（电解质）", short: "抽筋 / 心悸" },
    { id: "drowsiness_drymouth", label: "明显嗜睡困倦 / 口干", short: "嗜睡 / 口干" },
    { id: "fever_sorethroat", label: "发烧伴咽痛 / 口腔溃疡（粒缺预警）", short: "发烧咽痛(粒缺)" }
  ],

  // ==================== 1D. V10.0 10 大临床专科药库分类视图 ====================
  specialtyDepts: [
    { id: "core", label: "高频常用" },
    { id: "cardio", label: "心血管与抗栓" },
    { id: "endo_uro", label: "内分泌与泌尿" },
    { id: "neuro_psych", label: "精神神经与镇痛" },
    { id: "resp_gi", label: "呼吸消化与肝病" },
    { id: "infection", label: "感染与抗病毒" },
    { id: "onc_rheum", label: "肿瘤风湿与移植" },
    { id: "eye_ent_derm", label: "五官与皮肤外用" },
    { id: "obgyn_bone", label: "妇产与骨科抗骨松" },
    { id: "tcm_diet", label: "中成药排雷与饮食" }
  ],

  // ==================== 2. 75 项全量药品 / 心血管代谢新药 / 肿瘤靶向 / 窄窗药 / 中药与饮食因子 ====================
  // timingSlot 取值: morning_empty | breakfast | lunch | dinner | bedtime | weekly_special | lifestyle
  drugs: [
    // --- A. 复方感冒药 / 含西药中成药 / 解热镇痛 ---
    {
      id: "999_ganmaoling",
      name: "999感冒灵颗粒",
      enName: "ACETAMINOPHEN",
      aliases: ["感冒灵", "三九感冒灵", "ganmaoling", "999"],
      category: "复方中成药（含西药）",
      isPatentWithWestern: true,
      apapDailyMg: 600,
      apapUnitNote: "每袋含对乙酰氨基酚 200mg（常规3袋/日≈600mg）",
      timingSlot: "breakfast",
      timingNote: "开水冲服，饭后服减少胃不适；含氯苯那敏易嗜睡，服后勿驾车",
      ingredients: ["acetaminophen", "chlorpheniramine", "caffeine"],
      ingredientLabels: ["对乙酰氨基酚（200mg/袋）", "马来酸氯苯那敏（4mg/袋）", "咖啡因", "三叉苦/野菊花等"],
      enzymes: ["CYP2E1"],
      classes: ["otc_cold", "first_gen_antihistamine"],
      tip: "含解热镇痛西药对乙酰氨基酚与氯苯那敏，切勿与其他感冒药或退烧药叠加。",
      source: "NMPA 公开药品说明书（感冒灵颗粒）"
    },
    {
      id: "vc_yinqiao",
      name: "维C银翘片",
      enName: "ACETAMINOPHEN",
      aliases: ["维c银翘片", "银翘片", "vcyinqiao"],
      category: "复方中成药（含西药）",
      isPatentWithWestern: true,
      apapDailyMg: 630,
      apapUnitNote: "每片含对乙酰氨基酚 105mg（常规6片/日≈630mg）",
      timingSlot: "breakfast",
      timingNote: "常规餐后温水送服；含氯苯那敏防嗜睡",
      ingredients: ["acetaminophen", "chlorpheniramine"],
      ingredientLabels: ["对乙酰氨基酚（105mg/片）", "马来酸氯苯那敏（1.05mg/片）", "维生素C", "金银花/连翘等"],
      enzymes: ["CYP2E1"],
      classes: ["otc_cold", "first_gen_antihistamine"],
      tip: "NMPA 不良反应通报提示：内含对乙酰氨基酚与氯苯那敏，严禁与同类复方感冒药合用。",
      source: "NMPA 药品不良反应信息通报 & 公开说明书"
    },
    {
      id: "gankang",
      name: "感康 / 快克（复方氨酚烷胺片）",
      enName: "ACETAMINOPHEN",
      aliases: ["感康", "快克", "复方氨酚烷胺", "氨酚烷胺", "gankang", "kuaike"],
      category: "复方西药感冒药",
      isPatentWithWestern: false,
      apapDailyMg: 500,
      apapUnitNote: "每片含对乙酰氨基酚 250mg（常规2片/日≈500mg）",
      timingSlot: "breakfast",
      timingNote: "早晚各 1 片餐后服；孕妇/哺乳期/1岁下禁用",
      ingredients: ["acetaminophen", "chlorpheniramine", "amantadine", "caffeine"],
      ingredientLabels: ["对乙酰氨基酚（250mg）", "盐酸金刚烷胺（100mg）", "马来酸氯苯那敏", "咖啡因", "人工牛黄"],
      enzymes: ["CYP2E1"],
      classes: ["otc_cold", "first_gen_antihistamine", "amantadine_drug"],
      tip: "含金刚烷胺及对乙酰氨基酚，孕妇/哺乳期/1岁以下婴儿禁用，切勿与其他感冒退烧药叠加。",
      source: "NMPA 公开药品说明书（复方氨酚烷胺片）"
    },
    {
      id: "tylenol_compound",
      name: "泰诺（酚麻美敏片）",
      enName: "ACETAMINOPHEN",
      aliases: ["泰诺", "酚麻美敏", "白加黑", "氨酚伪麻美芬", "tainuo", "baijiahei"],
      category: "复方西药感冒药",
      isPatentWithWestern: false,
      apapDailyMg: 1300,
      apapUnitNote: "每片含对乙酰氨基酚 325mg（常规4片/日≈1300mg）",
      timingSlot: "breakfast",
      timingNote: "按需每 6 小时 1 次，24 小时不超 4 次；严禁叠加其他退烧药",
      ingredients: ["acetaminophen", "chlorpheniramine", "pseudoephedrine", "dextromethorphan"],
      ingredientLabels: ["对乙酰氨基酚（325mg）", "盐酸伪麻黄碱", "氢溴酸右美沙芬", "马来酸氯苯那敏"],
      enzymes: ["CYP2E1", "CYP2D6"],
      classes: ["otc_cold", "first_gen_antihistamine", "dextromethorphan_drug", "sympathomimetic"],
      tip: "含对乙酰氨基酚、右美沙芬及伪麻黄碱，高血压及服抗抑郁药人群须严查冲突。",
      source: "NMPA 公开药品说明书（酚麻美敏片）"
    },
    {
      id: "acetaminophen_single",
      name: "对乙酰氨基酚片（必理通/扑热息痛）",
      enName: "ACETAMINOPHEN",
      aliases: ["扑热息痛", "必理通", "泰诺林", "乙酰氨基酚", "duiyixian"],
      category: "解热镇痛药",
      isPatentWithWestern: false,
      apapDailyMg: 1500,
      apapUnitNote: "每片通常含 500mg（按3次/日估算≈1500mg）",
      timingSlot: "lunch",
      timingNote: "按需退热止痛，两次间隔 ≥4–6 小时，日总量建议 ≤2g",
      ingredients: ["acetaminophen"],
      ingredientLabels: ["对乙酰氨基酚（500mg/片）"],
      enzymes: ["CYP2E1"],
      classes: ["analgesic_apap"],
      tip: "单方退烧止痛药，成人 24 小时常规建议不超 2g（严禁超 4g），饮酒及肝损者严控。",
      source: "NMPA 说明书 & OpenFDA Acetaminophen Label"
    },
    {
      id: "dextromethorphan_single",
      name: "右美沙芬（氢溴酸右美沙芬片/糖浆）",
      enName: "DEXTROMETHORPHAN",
      aliases: ["右美沙芬", "镇咳糖浆", "youmeishafen"],
      category: "中枢镇咳药",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "干咳按医嘱服用；严禁与抗抑郁药联用",
      ingredients: ["dextromethorphan"],
      ingredientLabels: ["氢溴酸右美沙芬"],
      enzymes: ["CYP2D6"],
      classes: ["dextromethorphan_drug"],
      tip: "已列管镇咳药；严禁与 SSRI/SNRI 抗抑郁药合用（防 5-羟色胺综合征），低龄儿童慎用。",
      source: "NMPA 说明书 & OpenFDA Dextromethorphan Warning"
    },
    {
      id: "ibuprofen",
      name: "布洛芬（芬必得/美林）",
      enName: "IBUPROFEN",
      aliases: ["芬必得", "美林", "布洛芬缓释胶囊", "buluofen"],
      category: "非甾体抗炎药（NSAIDs）",
      isPatentWithWestern: false,
      timingSlot: "lunch",
      timingNote: "建议餐后服用减轻胃肠道刺激；避免空腹",
      ingredients: ["ibuprofen"],
      ingredientLabels: ["布洛芬"],
      enzymes: ["CYP2C9"],
      classes: ["nsaid"],
      tip: "餐后服用减轻胃刺激；肾功下降、消化道溃疡、孕 ≥20 周及三联伤肾须高度警惕。",
      source: "NMPA 说明书 & OpenFDA Ibuprofen Label"
    },
    {
      id: "diclofenac",
      name: "双氯芬酸钠（扶他林片/缓释片）",
      enName: "DICLOFENAC",
      aliases: ["扶他林", "双氯芬酸", "shuanglvfensuan"],
      category: "非甾体抗炎药（NSAIDs）",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "餐后整片吞服（缓释片不可掰碎）",
      ingredients: ["diclofenac"],
      ingredientLabels: ["双氯芬酸钠"],
      enzymes: ["CYP2C9"],
      classes: ["nsaid"],
      tip: "严禁与其他 NSAIDs 叠加，防胃出血、心血管与肾脏损伤风险。",
      source: "OpenFDA Diclofenac Label"
    },
    {
      id: "celecoxib",
      name: "塞来昔布（西乐葆）",
      enName: "CELECOXIB",
      aliases: ["西乐葆", "塞来昔布胶囊", "sailaixibu"],
      category: "非甾体抗炎药（COX-2 抑制剂）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "随餐或餐后服用；磺胺过敏史者禁用",
      ingredients: ["celecoxib"],
      ingredientLabels: ["塞来昔布"],
      enzymes: ["CYP2C9"],
      classes: ["nsaid"],
      tip: "虽胃刺激相对轻但仍属 NSAIDs，磺胺过敏者禁用，肾损及妊娠 ≥20 周慎用/避免。",
      source: "OpenFDA Celecoxib Label"
    },

    // --- B. 心血管 / 抗栓 / 抗凝 / 降脂 / 降压 ---
    {
      id: "aspirin",
      name: "阿司匹林肠溶片（拜阿司匹林）",
      enName: "ASPIRIN",
      aliases: ["拜阿司匹林", "阿司匹林", "asipilin"],
      category: "抗血小板药",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "肠溶片建议餐前 30 分钟空腹整片吞服，不可掰开嚼碎",
      ingredients: ["aspirin"],
      ingredientLabels: ["阿司匹林（小剂量多为100mg）"],
      enzymes: ["COX-1"],
      classes: ["antiplatelet", "salicylate"],
      tip: "肠溶片建议餐前整片吞服；儿童发热严禁擅用（防瑞氏综合征）；留意黑便与瘀斑。",
      source: "NMPA 说明书 & AHA/ESC 抗血小板指南"
    },
    {
      id: "clopidogrel",
      name: "氯吡格雷（波立维/泰嘉）",
      enName: "CLOPIDOGREL",
      aliases: ["波立维", "泰嘉", "硫酸氢氯吡格雷", "lvbigelei"],
      category: "抗血小板药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日固定时间服用（餐前餐后均可），勿漏服",
      ingredients: ["clopidogrel"],
      ingredientLabels: ["硫酸氢氯吡格雷"],
      enzymes: ["CYP2C19"],
      classes: ["antiplatelet", "cyp2c19_prodrug"],
      tip: "前体药需经 CYP2C19 激活，避免与奥美拉唑/艾司奥美拉唑联用削弱抗栓疗效。",
      source: "OpenFDA Clopidogrel Boxed Warning"
    },
    {
      id: "warfarin",
      name: "华法林钠",
      enName: "WARFARIN",
      aliases: ["华法林", "huafalin"],
      category: "口服抗凝药（维生素K拮抗剂）",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "建议每天固定在傍晚/晚餐后服用（便于次日晨起查 INR 后当天调量）",
      ingredients: ["warfarin"],
      ingredientLabels: ["华法林钠"],
      enzymes: ["CYP2C9", "CYP3A4"],
      classes: ["anticoagulant", "teratogen_high"],
      tip: "治疗窗极窄，易受抗菌药、止痛药、丹参/三七及绿叶菜维K波动影响，孕期禁用，定期查 INR。",
      source: "OpenFDA Warfarin Label"
    },
    {
      id: "rivaroxaban",
      name: "利伐沙班（拜瑞妥）",
      enName: "RIVAROXABAN",
      aliases: ["利伐沙班", "拜瑞妥", "抗凝药", "lifashaban", "bairuituo"],
      category: "新型口服抗凝药（DOAC / Xa 抑制剂）",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "15mg / 20mg 治疗剂量必须随餐服用！空腹服吸收率会下降约 30%+",
      ingredients: ["rivaroxaban"],
      ingredientLabels: ["利伐沙班"],
      enzymes: ["CYP3A4", "P-gp"],
      classes: ["doac", "anticoagulant_doac"],
      tip: "严禁与华法林重复抗凝！15mg/20mg 须随餐服以保吸收；避开强 CYP3A4/P-gp 抑制剂（克拉霉素等）与 NSAIDs。",
      source: "OpenFDA Rivaroxaban (Xarelto) Label"
    },
    {
      id: "atorvastatin",
      name: "阿托伐他汀钙（立普妥）",
      enName: "ATORVASTATIN",
      aliases: ["立普妥", "阿托伐他汀", "他汀", "atuofatating"],
      category: "调脂药（长效他汀类）",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "长效他汀全天任意固定时间均可（安排在晚间/睡前便于记忆）",
      ingredients: ["atorvastatin"],
      ingredientLabels: ["阿托伐他汀钙"],
      enzymes: ["CYP3A4"],
      classes: ["statin", "statin_3a4", "cyp3a4_substrate"],
      tip: "经 CYP3A4 代谢，出现不明原因全身肌痛无力或茶色尿及时查 CK；妊娠期停用。",
      source: "OpenFDA Atorvastatin Label"
    },
    {
      id: "simvastatin",
      name: "辛伐他汀（舒降之）",
      enName: "SIMVASTATIN",
      aliases: ["舒降之", "辛伐他汀", "xinfatating"],
      category: "调脂药（短效他汀类）",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "短效他汀建议睡前服用（夜间肝脏胆固醇合成酶活性最高，降脂更优）",
      ingredients: ["simvastatin"],
      ingredientLabels: ["辛伐他汀"],
      enzymes: ["CYP3A4"],
      classes: ["statin", "statin_3a4", "cyp3a4_substrate", "simvastatin_special"],
      tip: "严禁联用克拉霉素及西柚汁；与氨氯地平合用时日剂量一般不超 20mg。",
      source: "OpenFDA Simvastatin Contraindications"
    },
    {
      id: "amlodipine",
      name: "氨氯地平（络活喜）",
      enName: "AMLODIPINE",
      aliases: ["络活喜", "苯磺酸氨氯地平", "氨氯地平", "anlvdiping"],
      category: "降压药（钙通道阻滞剂）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "长效平稳降压，建议每日清晨固定时间服用",
      ingredients: ["amlodipine"],
      ingredientLabels: ["苯磺酸氨氯地平"],
      enzymes: ["CYP3A4"],
      classes: ["ccb", "antihypertensive", "amlodipine_drug"],
      tip: "常见轻度踝部水肿；联用辛伐他汀时须医生控制辛伐他汀日剂量 ≤20mg。",
      source: "OpenFDA Amlodipine & Simvastatin Labeling"
    },
    {
      id: "nifedipine",
      name: "硝苯地平控释片（拜新同）",
      enName: "NIFEDIPINE",
      aliases: ["拜新同", "硝苯地平", "xiaobendiping"],
      category: "降压药（钙通道阻滞剂）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "清晨整片吞服，绝不可掰开或嚼碎；避免西柚汁",
      ingredients: ["nifedipine"],
      ingredientLabels: ["硝苯地平"],
      enzymes: ["CYP3A4"],
      classes: ["ccb", "antihypertensive", "cyp3a4_substrate"],
      tip: "控释片须整片吞服；服药期间避开西柚/葡萄柚汁以防血压骤降。",
      source: "NMPA 说明书（硝苯地平控释片）"
    },
    {
      id: "arb_acei",
      name: "沙坦类降压药（缬沙坦 / 厄贝沙坦 / 氯沙坦）",
      enName: "VALSARTAN",
      aliases: ["缬沙坦", "厄贝沙坦", "氯沙坦", "替米沙坦", "奥美沙坦", "代文", "安博维", "科素亚", "美卡素", "沙坦", "xieshatan"],
      category: "降压药（ARB 沙坦类）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "常规每日清晨固定时间服用（具体遵医生动态血压建议）",
      ingredients: ["raas_blocker"],
      ingredientLabels: ["普利类 / 沙坦类血管紧张素系统抑制剂"],
      enzymes: ["RAAS"],
      classes: ["raas", "antihypertensive", "teratogen_high"],
      tip: "妊娠期绝对禁用（FDA 黑框警告）；监测血钾，避免与利尿剂+布洛芬组成三联伤肾。",
      source: "中国高血压防治指南 & OpenFDA Boxed Warning"
    },
    {
      id: "irbesartan_hctz",
      name: "厄贝沙坦氢氯噻嗪片（安博诺）",
      enName: "IRBESARTAN",
      aliases: ["安博诺", "复代文", "缬沙坦氢氯噻嗪", "anbonuo"],
      category: "复方降压药（ARB+利尿剂）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "含利尿剂成分，务必安排在清晨服用，避开睡前防起夜跌倒！",
      ingredients: ["raas_blocker", "hydrochlorothiazide"],
      ingredientLabels: ["厄贝沙坦（ARB）", "氢氯噻嗪（排钾利尿剂）"],
      enzymes: ["RAAS"],
      classes: ["raas", "diuretic", "antihypertensive", "teratogen_high"],
      tip: "内含沙坦与氢氯噻嗪，妊娠期禁用，切勿再叠加珍菊降压片或单方氢氯噻嗪。",
      source: "NMPA 说明书（厄贝沙坦氢氯噻嗪片）"
    },
    {
      id: "zhenju_jiangya",
      name: "珍菊降压片",
      enName: "HYDROCHLOROTHIAZIDE",
      aliases: ["珍菊", "珍菊降压", "zhenju"],
      category: "复方中成药（含西药）",
      isPatentWithWestern: true,
      timingSlot: "breakfast",
      timingNote: "含利尿剂氢氯噻嗪，尽量早/午服用，避免睡前服致夜尿频繁",
      ingredients: ["hydrochlorothiazide", "clonidine"],
      ingredientLabels: ["氢氯噻嗪（5mg/片）", "盐酸可乐定（0.03mg/片）", "野菊花/珍珠层粉/芦丁"],
      enzymes: ["Renal-NCC"],
      classes: ["diuretic", "antihypertensive", "central_alpha_elderly"],
      tip: "含西药氢氯噻嗪和可乐定！不可与安博诺叠加；长辈警惕体位性低血压跌倒。",
      source: "NMPA 药品不良反应信息通报 & Beers 2023"
    },
    {
      id: "hydrochlorothiazide",
      name: "氢氯噻嗪片 / 呋塞米（排钾利尿剂）",
      enName: "HYDROCHLOROTHIAZIDE",
      aliases: ["氢氯噻嗪", "双氢克尿噻", "呋塞米", "速尿", "qinglvsaqin", "fusaimi"],
      category: "排钾利尿剂",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "强烈建议清晨服用（切勿睡前服，防夜间频尿起夜摔倒！）",
      ingredients: ["hydrochlorothiazide"],
      ingredientLabels: ["排钾利尿剂（氢氯噻嗪 / 呋塞米）"],
      enzymes: ["Renal-K+"],
      classes: ["diuretic", "antihypertensive"],
      tip: "定期监测血钾与尿酸；联用地高辛时低钾可致致命洋地黄中毒；警惕三联伤肾。",
      source: "OpenFDA Hydrochlorothiazide Label"
    },
    {
      id: "spironolactone",
      name: "螺内酯（安体舒通）",
      enName: "SPIRONOLACTONE",
      aliases: ["螺内酯", "安体舒通", "luoneizhi"],
      category: "保钾利尿剂",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "清晨随餐服吸收更稳且避免夜尿",
      ingredients: ["spironolactone"],
      ingredientLabels: ["螺内酯"],
      enzymes: ["RAAS"],
      classes: ["k_sparing_diuretic", "antihypertensive"],
      tip: "保钾利尿，切忌自行补钾或用高钾低钠盐，联用沙坦/普利须定期查血钾。",
      source: "OpenFDA Spironolactone Label"
    },
    {
      id: "digoxin",
      name: "地高辛片",
      enName: "DIGOXIN",
      aliases: ["地高辛", "洋地黄", "digaoxin"],
      category: "强心苷类（心衰/房颤）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日清晨固定时间单服，服前习惯自测脉搏（<60次/分须咨询医生）",
      ingredients: ["digoxin"],
      ingredientLabels: ["地高辛"],
      enzymes: ["P-gp"],
      classes: ["digoxin_drug"],
      tip: "安全窗极窄！出现黄绿视、恶心呕吐或心动过缓立刻就医；低钾及联用克拉霉素/胺碘酮极易中毒。",
      source: "OpenFDA Digoxin Label & Beers 2023"
    },
    {
      id: "amiodarone",
      name: "胺碘酮（可达龙）",
      enName: "AMIODARONE",
      aliases: ["胺碘酮", "可达龙", "andiantong"],
      category: "抗心律失常药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "随餐服用减轻胃刺激；定期查甲状腺功能、肺部与心电图 QT",
      ingredients: ["amiodarone"],
      ingredientLabels: ["盐酸胺碘酮"],
      enzymes: ["CYP3A4", "CYP2C9", "P-gp", "hERG-QT"],
      classes: ["qt_prolonging", "pgp_inhibitor", "amiodarone_drug"],
      tip: "半衰期极长且相互作用极广，延长 QT 间期并与华法林、地高辛、部分抗菌药/靶向药高危冲突。",
      source: "OpenFDA Amiodarone Boxed Warning"
    },
    {
      id: "nitrate",
      name: "硝酸甘油 / 单硝酸异山梨酯（欣康）",
      enName: "NITROGLYCERIN",
      aliases: ["硝酸甘油", "单硝酸异山梨酯", "欣康", "xiaosuanganyou"],
      category: "硝酸酯类（冠心病用药）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "长效缓释片清晨整片服（留出夜间无药期防耐药）；硝酸甘油急救时坐位舌下含服",
      ingredients: ["nitrate"],
      ingredientLabels: ["硝酸酯类血管扩张药"],
      enzymes: ["NO-cGMP"],
      classes: ["nitrate"],
      tip: "绝对禁止与西地那非、他达拉非等 PDE5 抑制剂同服，防致命休克低血压！",
      source: "OpenFDA Nitroglycerin Contraindications"
    },
    {
      id: "pde5i",
      name: "西地那非 / 他达拉非（万艾可/希爱力）",
      enName: "SILDENAFIL",
      aliases: ["西地那非", "他达拉非", "万艾可", "希爱力", "金戈", "xidinafei"],
      category: "PDE5 抑制剂",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "按需服用；严禁与硝酸酯类心脏药联用",
      ingredients: ["pde5i"],
      ingredientLabels: ["西地那非 / 他达拉非"],
      enzymes: ["NO-cGMP", "CYP3A4"],
      classes: ["pde5i"],
      tip: "绝对禁止与硝酸甘油/单硝酸异山梨酯等硝酸酯类联用！",
      source: "OpenFDA Sildenafil Contraindications"
    },

    // --- C. 肿瘤靶向药 & 器官移植 / 风湿高危窄治疗窗用药（V3.0 核心专科扩容！） ---
    {
      id: "gefitinib_erlotinib",
      name: "吉非替尼 / 厄洛替尼（易瑞沙/特罗凯，一代 EGFR 靶向药）",
      enName: "GEFITINIB",
      aliases: ["吉非替尼", "易瑞沙", "厄洛替尼", "特罗凯", "靶向药", "jifeitini", "yiruisha"],
      category: "肿瘤靶向药（EGFR-TKI）",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "厄洛替尼须空腹（餐前1h或餐后2h）；吉非替尼固定时间服，严忌同服奥美拉唑等护胃药！",
      ingredients: ["egfr_tki_ph"],
      ingredientLabels: ["吉非替尼 / 厄洛替尼（胃 pH 依赖吸收）"],
      enzymes: ["GI-pH", "CYP3A4"],
      classes: ["oncology_ph_sensitive", "cyp3a4_substrate", "teratogen_high"],
      tip: "核心避坑：依赖胃酸环境溶解吸收！与奥美拉唑/泮托拉唑等 PPI 联用会导致吸收暴跌 40%–50%+ 抗癌失效！",
      source: "OpenFDA Gefitinib & Erlotinib Labeling · NCCN NSCLC Guideline"
    },
    {
      id: "osimertinib",
      name: "奥希替尼（泰瑞沙，三代 EGFR 靶向药）",
      enName: "OSIMERTINIB",
      aliases: ["奥希替尼", "泰瑞沙", "三代靶向", "aoxitini", "tairuisha"],
      category: "肿瘤靶向药（三代 EGFR-TKI）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日固定时间随餐或空腹整片吞服（不受胃酸 PPI 显著影响）",
      ingredients: ["osimertinib"],
      ingredientLabels: ["甲磺酸奥希替尼"],
      enzymes: ["CYP3A4", "hERG-QT"],
      classes: ["oncology_osimertinib", "cyp3a4_substrate", "qt_prolonging", "teratogen_high"],
      tip: "不受 PPI 显著影响，但严禁联用强 CYP3A4 诱导剂（卡马西平/圣约翰草，血药浓度可暴跌 78%！）；警惕 QTc 延长与间质性肺病。",
      source: "OpenFDA Osimertinib (Tagrisso) Label"
    },
    {
      id: "tamoxifen",
      name: "他莫昔芬（三苯氧胺，乳腺癌内分泌药）",
      enName: "TAMOXIFEN",
      aliases: ["他莫昔芬", "三苯氧胺", "tamoxifen"],
      category: "肿瘤内分泌治疗药（SERM）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日固定时间服用；避开强 CYP2D6 抑制剂（如氟西汀/帕罗西汀）",
      ingredients: ["tamoxifen"],
      ingredientLabels: ["枸橼酸他莫昔芬（须经 CYP2D6 活化为 Endoxifen）"],
      enzymes: ["CYP2D6", "CYP3A4"],
      classes: ["cyp2d6_prodrug_tamoxifen", "teratogen_high"],
      tip: "前体药高度依赖 CYP2D6 活化发挥防乳腺癌复发作用！避免与氟西汀/帕罗西汀等强 CYP2D6 抑制型抗抑郁药同服；孕期禁用。",
      source: "CPIC Guideline for CYP2D6 and Tamoxifen & OpenFDA Label"
    },
    {
      id: "cdk46_inhibitor",
      name: "帕博西尼 / 瑞波西利（爱博新/凯丽隆，乳腺癌 CDK4/6 靶向）",
      enName: "PALBOCICLIB",
      aliases: ["帕博西尼", "爱博新", "瑞波西利", "凯丽隆", "paboxini", "ruiboxili"],
      category: "肿瘤靶向药（CDK4/6 抑制剂）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "帕博西尼胶囊须随餐服；服药期间严禁饮用西柚汁及强 CYP3A4 抑制/诱导剂",
      ingredients: ["cdk46i"],
      ingredientLabels: ["帕博西尼 / 瑞波西利"],
      enzymes: ["CYP3A4", "hERG-QT"],
      classes: ["cyp3a4_substrate", "qt_prolonging", "teratogen_high"],
      tip: "定期复查血常规（中性粒细胞）与心电图（瑞波西利）；严禁西柚汁、克拉霉素与圣约翰草/卡马西平。",
      source: "OpenFDA Palbociclib & Ribociclib Labels"
    },
    {
      id: "tacrolimus_cyclosporine",
      name: "他克莫司 / 环孢素（普乐可复/新山地明，移植抗排异药）",
      enName: "TACROLIMUS",
      aliases: ["他克莫司", "普乐可复", "环孢素", "新山地明", "抗排异", "takemosi", "huanbaosu"],
      category: "器官移植免疫抑制剂（窄治疗窗）",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "极窄治疗窗！每 12 小时严格准点空腹服（餐前1h或餐后2h），严禁西柚汁！",
      ingredients: ["calcineurin_inhibitor"],
      ingredientLabels: ["他克莫司 / 环孢素"],
      enzymes: ["CYP3A4", "P-gp"],
      classes: ["cni_transplant", "cyp3a4_substrate", "pgp_inhibitor"],
      tip: "生死级窄窗药！克拉霉素/西柚会令浓度飙升致急性肾毒；圣约翰草/卡马西平会令浓度暴跌诱发致命急性排异！",
      source: "OpenFDA Tacrolimus Boxed Warning & Transplant Pharmacy Consensus"
    },
    {
      id: "methotrexate_ra",
      name: "甲氨蝶呤片（类风湿免疫用药 · 每周一次！）",
      enName: "METHOTREXATE",
      aliases: ["甲氨蝶呤", "MTX", "类风湿", "jiaandieling"],
      category: "风湿免疫慢作用药（极高危防误服！）",
      isPatentWithWestern: false,
      timingSlot: "weekly_special",
      timingNote: "特别警示：类风湿/银屑病方案为【每周仅服一次】，绝不可每天服用！次日常遵医嘱补叶酸",
      ingredients: ["methotrexate"],
      ingredientLabels: ["甲氨蝶呤（非肿瘤风湿方案：每周一次给药）"],
      enzymes: ["Renal-OAT", "Folate"],
      classes: ["mtx_weekly", "teratogen_extreme"],
      tip: "国内外高发致死误服警报：非肿瘤风湿患者每周只吃 1 天！误当每日服可致致命骨髓抑制；孕期极强致畸禁忌；慎联大剂量 NSAIDs。",
      source: "ISMP High-Alert Medication & OpenFDA Methotrexate Boxed Warning"
    },
    {
      id: "colchicine",
      name: "秋水仙碱片（痛风急性期用药）",
      enName: "COLCHICINE",
      aliases: ["秋水仙碱", "痛风药", "qiushuixianjian"],
      category: "抗痛风窄治疗窗药",
      isPatentWithWestern: false,
      timingSlot: "lunch",
      timingNote: "遵小剂量新指南原则服用；出现明显腹泻呕吐即停并就医",
      ingredients: ["colchicine"],
      ingredientLabels: ["秋水仙碱"],
      enzymes: ["CYP3A4", "P-gp"],
      classes: ["colchicine_drug", "cyp3a4_substrate"],
      tip: "FDA 明确黑框级别警告：严禁与克拉霉素、环孢素/他克莫司合用，否则可致致命性全血细胞减少与多器官衰竭！",
      source: "OpenFDA Colchicine Fatal Interaction Warning"
    },
    {
      id: "prednisone",
      name: "泼尼松 / 甲泼尼龙（美卓乐，口服糖皮质激素）",
      enName: "PREDNISONE",
      aliases: ["泼尼松", "强的松", "甲泼尼龙", "美卓乐", "激素", "ponisong", "meizhuole"],
      category: "糖皮质激素类",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "强烈建议清晨 7–8 点早餐后顿服（顺应人体生理皮质醇节律，减轻失眠与胃刺激）",
      ingredients: ["corticosteroid"],
      ingredientLabels: ["泼尼松 / 甲泼尼龙"],
      enzymes: ["CYP3A4", "HPA-Axis"],
      classes: ["steroid_oral"],
      tip: "长期服用严禁突然停药（须遵医嘱阶梯减量防肾上腺危象）；联用布洛芬/阿司匹林显著升高消化道溃疡出血风险。",
      source: "糖皮质激素类药物临床应用指导原则"
    },

    // --- D. 消化 / 内分泌 / 骨松 / 痛风 / 精神神内 / 皮肤 ---
    {
      id: "omeprazole",
      name: "奥美拉唑 / 艾司奥美拉唑（洛赛克/耐信）",
      enName: "OMEPRAZOLE",
      aliases: ["奥美拉唑", "艾司奥美拉唑", "洛赛克", "耐信", "aomeilazuo"],
      category: "质子泵抑制剂（护胃药）",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "早餐前 30–60 分钟空腹整片/整粒吞服抑酸效果最佳",
      ingredients: ["omeprazole"],
      ingredientLabels: ["奥美拉唑 / 艾司奥美拉唑"],
      enzymes: ["CYP2C19", "GI-pH"],
      classes: ["ppi_strong_cyp2c19", "ppi_any"],
      tip: "强效 CYP2C19 抑制剂且升高胃 pH：避免与氯吡格雷或吉非替尼/厄洛替尼联用。",
      source: "OpenFDA Omeprazole Drug Interactions"
    },
    {
      id: "pantoprazole",
      name: "泮托拉唑 / 雷贝拉唑",
      enName: "PANTOPRAZOLE",
      aliases: ["泮托拉唑", "雷贝拉唑", "pantuolazuo"],
      category: "质子泵抑制剂（护胃药）",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "早餐前 30 分钟空腹整片吞服",
      ingredients: ["pantoprazole"],
      ingredientLabels: ["泮托拉唑 / 雷贝拉唑"],
      enzymes: ["Non-CYP2C19", "GI-pH"],
      classes: ["ppi_weak_cyp2c19", "ppi_any"],
      tip: "对 CYP2C19 影响小（氯吡格雷优选护胃替代），但仍会升高胃 pH，同样需避开吉非替尼/厄洛替尼。",
      source: "OpenFDA Pantoprazole Label"
    },
    {
      id: "metformin",
      name: "二甲双胍（格华止）",
      enName: "METFORMIN",
      aliases: ["二甲双胍", "格华止", "二甲双胍缓释片", "erjiashuanggua"],
      category: "降糖药（双胍类）",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "随餐或餐后立即服用大幅减轻恶心/腹泻胃肠反应（缓释片多晚餐随餐顿服）",
      ingredients: ["metformin"],
      ingredientLabels: ["盐酸二甲双胍"],
      enzymes: ["Renal-OCT2"],
      classes: ["biguanide"],
      tip: "eGFR <30 禁用，30–44 慎用减量；增强 CT 碘造影检查前后须提前告知医生评估暂停。",
      source: "OpenFDA Metformin Boxed Warning & ADA 指南"
    },
    {
      id: "acarbose",
      name: "阿卡波糖（拜唐苹，餐后降糖药）",
      enName: "ACARBOSE",
      aliases: ["阿卡波糖", "拜唐苹", "卡博平", "akabotang", "baitangping"],
      category: "降糖药（α-糖苷酶抑制剂）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "必须与【第一口主食一起嚼服】！餐后很久才吃基本无效；发生低血糖须用葡萄糖/蜂蜜而非白糖急救",
      ingredients: ["acarbose"],
      ingredientLabels: ["阿卡波糖"],
      enzymes: ["GI-AlphaGlucosidase"],
      classes: ["alpha_glucosidase_i"],
      tip: "经典服药姿势：随第一口饭嚼服！单用极少低血糖，但联用磺脲类/胰岛素发生低血糖时吃普通蔗糖无效，必须备葡萄糖片/蜂蜜。",
      source: "NMPA 拜唐苹说明书 & 中国2型糖尿病防治指南"
    },
    {
      id: "xiaoke_wan",
      name: "消渴丸",
      enName: "GLYBURIDE",
      aliases: ["消渴丸", "xiaokewan"],
      category: "复方中成药（含西药）",
      isPatentWithWestern: true,
      timingSlot: "breakfast",
      timingNote: "餐前服用并须按时进餐；65岁+老人 Beers 准则强烈建议避免",
      ingredients: ["sulfonylurea", "glibenclamide"],
      ingredientLabels: ["格列本脲（2.5mg/10丸，强效磺脲降糖西药！）", "葛根/地黄/黄芪等"],
      enzymes: ["CYP2C9"],
      classes: ["sulfonylurea", "beers_glyburide"],
      tip: "含格列本脲！严禁与格列美脲/格列齐特叠加；Beers 2023 强烈建议 65 岁以上老人避免使用，防致命低血糖。",
      source: "NMPA 消渴丸说明书 & AGS Beers Criteria 2023"
    },
    {
      id: "sulfonylurea_drug",
      name: "格列美脲 / 格列齐特（亚莫利/达美康）",
      enName: "GLIMEPIRIDE",
      aliases: ["格列美脲", "格列齐特", "达美康", "亚莫利", "geliemeinao"],
      category: "降糖药（磺脲类）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "早餐前即刻或随第一顿正餐服用，不可漏餐或空腹喝酒",
      ingredients: ["sulfonylurea"],
      ingredientLabels: ["磺脲类促胰岛素分泌剂"],
      enzymes: ["CYP2C9"],
      classes: ["sulfonylurea"],
      tip: "按时进餐、切勿空腹饮酒或与消渴丸叠加，警惕出冷汗、心慌手抖等低血糖症状。",
      source: "中国2型糖尿病防治指南"
    },
    {
      id: "levothyroxine",
      name: "左甲状腺素钠（优甲乐）",
      enName: "LEVOTHYROXINE",
      aliases: ["优甲乐", "左甲状腺素", "youjiale"],
      category: "甲状腺激素类",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "清晨空腹早餐前 30–60 分钟清水单服！必须与钙片/铁剂/达喜间隔 ≥4 小时",
      ingredients: ["levothyroxine"],
      ingredientLabels: ["左甲状腺素钠"],
      enzymes: ["GI-Chelation"],
      classes: ["thyroid", "needs_4h_cation_gap"],
      tip: "清晨空腹单服；与钙片、铁剂、豆浆或铝碳酸镁须间隔 ≥4 小时防吸收暴跌。",
      source: "NMPA 说明书（左甲状腺素钠片）"
    },
    {
      id: "alendronate",
      name: "阿仑膦酸钠片（福善美，骨质疏松药）",
      enName: "ALENDRONATE",
      aliases: ["阿仑膦酸钠", "福善美", "骨质疏松", "alunlinsuanna", "fushanmei"],
      category: "双膦酸盐类（抗骨质疏松）",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "清晨空腹用 ≥200mL 白开水整片吞服，服后保持上身直立 ≥30 分钟且禁食禁服钙片！通常每周 1 次",
      ingredients: ["alendronate"],
      ingredientLabels: ["阿仑膦酸钠（常为 70mg 每周一次剂型）"],
      enzymes: ["GI-Chelation"],
      classes: ["bisphosphonate", "antiresorptive_bone", "needs_4h_cation_gap"],
      tip: "绝对禁止躺着吃或与牛奶/钙片同服！否则极易灼伤引发严重食管溃疡且药物几乎无法吸收。",
      source: "OpenFDA Alendronate (Fosamax) Administration Warning"
    },
    {
      id: "allopurinol",
      name: "别嘌醇片",
      enName: "ALLOPURINOL",
      aliases: ["别嘌醇", "降尿酸", "biepiaochun"],
      category: "降尿酸药（XO 抑制剂）",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "餐后服用并多饮水；汉族启药前常查 HLA-B*5801 基因",
      ingredients: ["allopurinol"],
      ingredientLabels: ["别嘌醇"],
      enzymes: ["Xanthine-Oxidase"],
      classes: ["xo_inhibitor"],
      tip: "严禁与硫唑嘌呤直接联用（致命骨髓抑制）；出现皮疹/发热/口腔溃烂须立刻停药急诊。",
      source: "OpenFDA Allopurinol Label & CPIC Guideline"
    },
    {
      id: "azathioprine",
      name: "硫唑嘌呤片",
      enName: "AZATHIOPRINE",
      aliases: ["硫唑嘌呤", "liuzuopiaoling"],
      category: "免疫抑制剂",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "餐后服减轻恶心；定期复查血常规与肝功",
      ingredients: ["azathioprine"],
      ingredientLabels: ["硫唑嘌呤（经 6-MP 代谢）"],
      enzymes: ["Xanthine-Oxidase"],
      classes: ["thiopurine"],
      tip: "与别嘌醇合用阻断其失活，极易致致命性重度骨髓抑制（白细胞骤降）！",
      source: "OpenFDA Azathioprine Boxed Warning"
    },
    {
      id: "ssri_drug",
      name: "氟西汀 / 帕罗西汀 / 舍曲林（SSRI 抗抑郁药）",
      enName: "FLUOXETINE",
      aliases: ["舍曲林", "氟西汀", "帕罗西汀", "百优解", "赛乐特", "西酞普兰", "左洛复", "shequlin", "fuxiting"],
      category: "抗抑郁药（SSRI 类）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "氟西汀/舍曲林建议早晨餐后服减少夜间失眠；切忌突然断药",
      ingredients: ["ssri"],
      ingredientLabels: ["选择性 5-羟色胺再摄取抑制剂（含强 CYP2D6 抑制型）"],
      enzymes: ["CYP2D6", "5-HT", "hERG-QT"],
      classes: ["ssri", "serotonergic", "strong_cyp2d6_inhibitor"],
      tip: "服药期间感冒忌用含右美沙芬药物（防 5-羟色胺综合征）；氟西汀/帕罗西汀严避联用乳腺癌药他莫昔芬。",
      source: "OpenFDA Fluoxetine, Paroxetine & Sertraline Labels"
    },
    {
      id: "carbamazepine",
      name: "卡马西平片（得理多，抗癫痫/三叉神经痛）",
      enName: "CARBAMAZEPINE",
      aliases: ["卡马西平", "得理多", "抗癫痫", "kamaxiping"],
      category: "抗癫痫药（强肝药酶诱导剂）",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "随餐服用减轻头晕胃肠反应；汉族启药前须查 HLA-B*1502 防重症药疹",
      ingredients: ["carbamazepine"],
      ingredientLabels: ["卡马西平"],
      enzymes: ["CYP3A4", "CYP2C9", "P-gp"],
      classes: ["strong_cyp_inducer", "teratogen_high", "carbamazepine_drug"],
      tip: "强效广谱酶诱导剂，大幅降低避孕药、华法林、奥希替尼、他克莫司疗效！汉族人群启药前强烈建议查 HLA-B*1502 基因；孕期致畸红线。",
      source: "OpenFDA Carbamazepine Boxed Warning & CPIC HLA-B*1502 Guideline"
    },
    {
      id: "benzo_sleep",
      name: "艾司唑仑 / 地西泮 / 阿普唑仑（安定类安眠药）",
      enName: "DIAZEPAM",
      aliases: ["艾司唑仑", "地西泮", "安定", "阿普唑仑", "舒乐安定", "aisizuolun", "anding"],
      category: "镇静催眠药（苯二氮䓬类）",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "仅限临睡前躺床准备入睡时服用；严禁饮酒，防夜起跌倒",
      ingredients: ["benzodiazepine"],
      ingredientLabels: ["苯二氮䓬类镇静催眠药"],
      enzymes: ["CYP3A4", "GABA-A"],
      classes: ["cns_depressant", "beers_benzo"],
      tip: "严禁叠加酒精或含阿片复方甘草片防呼吸抑制；Beers 2023 强烈建议老年人避免使用，防跌倒骨折与谵妄。",
      source: "OpenFDA Benzodiazepine Boxed Warning & Beers 2023"
    },
    {
      id: "isotretinoin",
      name: "异维A酸软胶囊（泰尔丝）",
      enName: "ISOTRETINOIN",
      aliases: ["异维A酸", "泰尔丝", "治痘药", "yiweiasuan", "taiersi"],
      category: "皮肤科维甲酸类（重度痤疮）",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "随含油脂正餐服用吸收翻倍；育龄女性须严格避孕",
      ingredients: ["isotretinoin"],
      ingredientLabels: ["异维A酸"],
      enzymes: ["Retinoid-Receptor"],
      classes: ["teratogen_extreme", "retinoid"],
      tip: "极强致畸红线！服药前中及停药后至少 1–3 个月严格避孕，哺乳期禁用，勿献血，避开四环素类抗菌药。",
      source: "NMPA 异维A酸说明书 & FDA iPLEDGE"
    },
    {
      id: "oral_contraceptive",
      name: "短效口服避孕药（优思明/优思悦/妈富隆）",
      enName: "ETHINYL ESTRADIOL",
      aliases: ["优思明", "优思悦", "妈富隆", "避孕药", "yousiming"],
      category: "复方激素避孕药",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "每天同一固定时刻服用（睡前服可减轻轻度恶心）",
      ingredients: ["estrogen_progestin"],
      ingredientLabels: ["屈螺酮/去氧孕烯 + 炔雌醇"],
      enzymes: ["CYP3A4"],
      classes: ["hormonal_contraceptive", "cyp3a4_substrate"],
      tip: "合并强 CYP3A4 诱导剂（卡马西平/圣约翰草/利福平）会导致避孕失败！",
      source: "OpenFDA Combined Oral Contraceptive Label"
    },

    // --- E. 抗菌药物 ---
    {
      id: "cephalosporin",
      name: "头孢类抗菌药（头孢哌酮/头孢曲松/头孢呋辛）",
      enName: "CEFOPERAZONE",
      aliases: ["头孢", "头孢克肟", "头孢哌酮", "头孢曲松", "头孢呋辛", "toubao"],
      category: "抗菌药物",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "按疗程定时定量服完（多为早晚两次）；停药后 ≥7 天严格禁酒",
      ingredients: ["cephalosporin"],
      ingredientLabels: ["头孢菌素类"],
      enzymes: ["ALDH"],
      classes: ["disulfiram_risk"],
      tip: "用药期间及停药后至少 7 天严禁饮酒及含乙醇藿香正气水，严防双硫仑样反应。",
      source: "抗菌药物临床应用指导原则"
    },
    {
      id: "metronidazole",
      name: "甲硝唑 / 替硝唑",
      enName: "METRONIDAZOLE",
      aliases: ["甲硝唑", "替硝唑", "奥硝唑", "jiaxiaozuo"],
      category: "硝基咪唑类抗菌药",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "餐后服用减轻胃肠不适与口苦金属味；严格禁酒",
      ingredients: ["metronidazole"],
      ingredientLabels: ["甲硝唑 / 替硝唑"],
      enzymes: ["ALDH", "CYP2C9"],
      classes: ["disulfiram_risk", "cyp2c9_inhibitor"],
      tip: "停药后 3–7 天内严禁接触酒精；同时强效增强华法林抗凝作用致出血风险飙升。",
      source: "OpenFDA Metronidazole Label"
    },
    {
      id: "clarithromycin",
      name: "克拉霉素 / 红霉素",
      enName: "CLARITHROMYCIN",
      aliases: ["克拉霉素", "红霉素", "kelameisu"],
      category: "大环内酯类抗菌药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "缓释片须随餐整片吞服；相互作用极多，合药必查",
      ingredients: ["clarithromycin"],
      ingredientLabels: ["克拉霉素 / 红霉素"],
      enzymes: ["CYP3A4", "P-gp", "hERG-QT"],
      classes: ["strong_cyp3a4_inhibitor", "pgp_inhibitor", "qt_prolonging"],
      tip: "强效 CYP3A4 与 P-gp 抑制剂，严忌联用他汀、秋水仙碱、他克莫司、地高辛、利伐沙班或华法林。",
      source: "OpenFDA Clarithromycin Drug Interactions"
    },
    {
      id: "azithromycin",
      name: "阿奇霉素（希舒美）",
      enName: "AZITHROMYCIN",
      aliases: ["阿奇霉素", "希舒美", "aqimeisu"],
      category: "大环内酯类抗菌药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日一次固定时间服用；警惕 QT 延长叠加",
      ingredients: ["azithromycin"],
      ingredientLabels: ["阿奇霉素"],
      enzymes: ["hERG-QT"],
      classes: ["qt_prolonging"],
      tip: "具明确 QT 间期延长风险，与胺碘酮、奥希替尼、左氧氟沙星等合用须警惕室性心律失常。",
      source: "OpenFDA Azithromycin QT Prolongation Warning"
    },
    {
      id: "levofloxacin",
      name: "左氧氟沙星 / 莫西沙星（可乐必妥/拜复乐）",
      enName: "LEVOFLOXACIN",
      aliases: ["左氧氟沙星", "可乐必妥", "莫西沙星", "拜复乐", "zuoyangfushaxing"],
      category: "氟喹诺酮类抗菌药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日一次清晨多饮水服；必须与钙片/铁剂/达喜间隔 ≥2 小时！",
      ingredients: ["levofloxacin"],
      ingredientLabels: ["左氧氟沙星 / 莫西沙星"],
      enzymes: ["GI-Chelation", "hERG-QT"],
      classes: ["fluoroquinolone", "qt_prolonging", "needs_2h_cation_gap"],
      tip: "18岁以下及孕哺期禁用；与钙铁剂/达喜错开 ≥2h；警惕肌腱断裂与 QT 延长。",
      source: "OpenFDA Levofloxacin Boxed Warning"
    },

    // --- F. 中药 / 活血药 / 矿物质 / 饮食 ---
    {
      id: "huoxiang_ethanol",
      name: "藿香正气水（含乙醇）",
      enName: "ETHANOL",
      aliases: ["藿香正气水", "藿香正气", "huoxiang"],
      category: "含酒精中成药",
      isPatentWithWestern: true,
      timingSlot: "lifestyle",
      timingNote: "含 40%–50% 乙醇，服后勿驾车；与头孢/甲硝唑/感冒药/安眠药冲突极高",
      ingredients: ["ethanol"],
      ingredientLabels: ["乙醇（酒精度常达 40%–50%）", "广藿香/紫苏叶等中药"],
      enzymes: ["ALDH", "CYP2E1", "GABA-A"],
      classes: ["alcohol", "cns_depressant"],
      tip: "含高度酒精！不可与头孢、甲硝唑、对乙酰氨基酚或安眠药同服；可改选无酒精口服液/软胶囊。",
      source: "NMPA 公开药品说明书（藿香正气水）"
    },
    {
      id: "danshen_ginkgo",
      name: "复方丹参滴丸 / 银杏叶片 / 三七粉（活血中药）",
      enName: "GINKGO BILOBA",
      aliases: ["丹参", "复方丹参滴丸", "丹参片", "银杏叶", "三七粉", "活血化瘀", "danshen", "yinxing", "sanqi"],
      category: "活血化瘀中成药 / 饮片",
      isPatentWithWestern: false,
      timingSlot: "lunch",
      timingNote: "遵中医辨证饭后服；若同时在吃西药抗凝/抗血小板药须先请医生核对出血风险",
      ingredients: ["blood_activating_herb"],
      ingredientLabels: ["丹参酮 / 银杏内酯 / 三七总皂苷（具抗血小板/活血活性）"],
      enzymes: ["CYP2C9", "PAF-Platelet"],
      classes: ["blood_activating_herb"],
      tip: "叠加华法林、利伐沙班、阿司匹林或氯吡格雷易显著增加瘀青与消化道/脑出血风险！",
      source: "中西药合理联用专家共识 & NIH NCCIH"
    },
    {
      id: "licorice_compound",
      name: "复方甘草片（含甘草浸膏/阿片粉）",
      enName: "LICORICE",
      aliases: ["甘草片", "复方甘草片", "gancaopian"],
      category: "镇咳中成药（含阿片成分）",
      isPatentWithWestern: true,
      timingSlot: "lunch",
      timingNote: "建议含服，连服不宜超过 3–7 天防依赖；高血压及儿童孕哺忌用",
      ingredients: ["licorice", "opioid_trace"],
      ingredientLabels: ["甘草浸膏粉（含甘草酸）", "阿片粉（含吗啡生物碱）", "樟脑/八角茴香油"],
      enzymes: ["11b-HSD2", "GABA-A"],
      classes: ["licorice_drug", "cns_depressant", "opioid_pediatric_risk"],
      tip: "含阿片粉（儿童/孕哺忌用）；甘草酸可引起水钠潴留血压反弹与低血钾。",
      source: "NMPA 复方甘草片说明书"
    },
    {
      id: "st_johns_wort",
      name: "贯叶连翘（圣约翰草 / 舒肝解郁类提取物）",
      enName: "ST JOHNS WORT",
      aliases: ["圣约翰草", "贯叶连翘", "舒肝解郁", "shengyuehancao"],
      category: "草本情绪补充剂 / 中药成分",
      isPatentWithWestern: false,
      timingSlot: "lifestyle",
      timingNote: "“草药界酶诱导之王”，服用慢病/靶向/移植/避孕药人群须严查冲突",
      ingredients: ["hypericum"],
      ingredientLabels: ["贯叶金丝桃素（强效 CYP3A4 / P-gp 诱导剂）"],
      enzymes: ["CYP3A4", "CYP2C9", "P-gp", "5-HT"],
      classes: ["strong_cyp_inducer", "serotonergic"],
      tip: "加速华法林、他汀、避孕药、奥希替尼、他克莫司代谢致治疗失败，且联用抗抑郁药致 5-HT 综合征。",
      source: "NIH NCCIH & FDA Herb-Drug Interaction Advisory"
    },
    {
      id: "calcium_iron",
      name: "钙片 / 铁剂 / 铝碳酸镁（达喜）",
      enName: "CALCIUM CARBONATE",
      aliases: ["钙片", "碳酸钙", "钙尔奇", "铁剂", "硫酸亚铁", "达喜", "铝碳酸镁", "gaipian", "tieji"],
      category: "矿物质补充剂 / 胃药",
      isPatentWithWestern: false,
      timingSlot: "lunch",
      timingNote: "碳酸钙随餐吸收更好；排班器会自动为您与清晨优甲乐/阿仑膦酸钠错开 ≥4 小时！",
      ingredients: ["polyvalent_cation"],
      ingredientLabels: ["钙 / 铁 / 铝 / 镁等多价金属阳离子"],
      enzymes: ["GI-Chelation"],
      classes: ["polyvalent_cation"],
      tip: "与优甲乐/阿仑膦酸钠须隔 ≥4 小时，与左氧氟沙星隔 ≥2 小时，防止螯合失效。",
      source: "临床药理学相互作用共识"
    },
    {
      id: "alcohol",
      name: "饮酒 / 含酒精饮品",
      enName: "ETHANOL",
      aliases: ["喝酒", "白酒", "啤酒", "红酒", "酒精", "jiujing"],
      category: "饮食 / 生活因素",
      isPatentWithWestern: false,
      timingSlot: "lifestyle",
      timingNote: "服药期间须严格戒酒，避免双硫仑、肝损、呼吸抑制与低血糖",
      ingredients: ["ethanol"],
      ingredientLabels: ["乙醇（酒精）"],
      enzymes: ["ALDH", "CYP2E1", "GABA-A"],
      classes: ["alcohol", "cns_depressant"],
      tip: "诱发双硫仑反应、放大对乙酰氨基酚肝毒、致安眠药呼吸抑制及降糖药低血糖。",
      source: "WHO 合理用药安全提示"
    },
    {
      id: "grapefruit",
      name: "西柚 / 葡萄柚汁",
      enName: "GRAPEFRUIT",
      aliases: ["西柚", "葡萄柚", "西柚汁", "xiyou"],
      category: "饮食 / 生活因素",
      isPatentWithWestern: false,
      timingSlot: "lifestyle",
      timingNote: "效应持续 24–72 小时，错开几小时也无法消除冲突，服药全程应避免",
      ingredients: ["grapefruit"],
      ingredientLabels: ["呋喃香豆素（不可逆肠道 CYP3A4 抑制剂）"],
      enzymes: ["CYP3A4"],
      classes: ["grapefruit"],
      tip: "持续抑制肠道 CYP3A4，显著升高他汀、硝苯地平、他克莫司/环孢素、CDK4/6 靶向药浓度。",
      source: "FDA Consumer Update: Grapefruit Juice and Some Drugs Don't Mix"
    },
    // --- G. V5.0 新增：心血管 / 代谢新药 / 抗真菌 / 抗结核 / 精神专科（14 项，全库达 75 项） ---
    {
      id: "sacubitril_valsartan",
      name: "沙库巴曲缬沙坦（诺欣妥 / ARNI）",
      enName: "SACUBITRIL",
      aliases: ["诺欣妥", "沙库巴曲缬沙坦", "沙库巴曲", "ARNI", "nuoxintuo"],
      category: "心衰 / 高血压 ARNI 新药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "通常早晚各 1 次；严禁与普利类（ACEI）合用，转换前须停普利类满 36 小时洗脱期",
      ingredients: ["sacubitril", "valsartan"],
      ingredientLabels: ["沙库巴曲（脑啡肽酶抑制剂）", "缬沙坦（ARB）"],
      enzymes: ["NEP", "AT1R", "OATP1B1"],
      classes: ["arni", "raas", "teratogen_high"],
      tip: "不可与普利类（依那普利/培哚普利）同用或 36 小时内混换，防致命血管性水肿；定期监测血钾与肾功。",
      source: "NMPA 诺欣妥说明书 & OpenFDA Entresto Boxed Warning"
    },
    {
      id: "acei_pril",
      name: "普利类降压药（依那普利 / 培哚普利 / 贝那普利）",
      enName: "ENALAPRIL",
      aliases: ["依那普利", "培哚普利", "雅施达", "贝那普利", "洛汀新", "卡托普利", "雷米普利", "福辛普利", "普利类", "ACEI"],
      category: "降压 / 护心肾药（ACEI）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "常规清晨服用，注意监测血钾、肌酐与刺激性干咳；严禁与诺欣妥联用",
      ingredients: ["acei"],
      ingredientLabels: ["血管紧张素转换酶抑制剂（普利类）"],
      enzymes: ["ACE", "Bradykinin"],
      classes: ["acei_only", "raas", "teratogen_high"],
      tip: "严禁与沙库巴曲缬沙坦（诺欣妥）同服或 36 小时内转换；备孕/孕期禁用。",
      source: "中国高血压防治指南 & ESC 心衰指南"
    },
    {
      id: "dapagliflozin_sglt2",
      name: "达格列净 / 恩格列净（安达唐 / 欧唐静 SGLT2i）",
      enName: "DAPAGLIFLOZIN",
      aliases: ["达格列净", "安达唐", "恩格列净", "欧唐静", "卡格列净", "恒格列净", "列净", "SGLT2"],
      category: "新型降糖 / 护心护肾药（SGLT2i）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "建议清晨服用并保证日常足量饮水，减少夜间排尿与泌尿生殖道感染风险",
      ingredients: ["sglt2_inhibitor"],
      ingredientLabels: ["钠-葡萄糖协同转运蛋白 2 抑制剂（列净类）"],
      enzymes: ["SGLT2-Renal", "UGT1A9"],
      classes: ["sglt2i", "antidiabetic_modern"],
      tip: "择期大手术、重度感染或长时间禁食前通常需提前 3 天遵医嘱暂停，防范正常血糖酮症酸中毒（euDKA）。",
      source: "KDIGO 2024 & ADA 糖尿病诊疗标准 & OpenFDA Farxiga Label"
    },
    {
      id: "semaglutide_glp1",
      name: "司美格鲁肽（诺和泰 / 诺和盈 GLP-1RA 周制剂）",
      enName: "SEMAGLUTIDE",
      aliases: ["司美格鲁肽", "诺和泰", "诺和盈", "替尔泊肽", "穆峰达", "度拉糖肽", "GLP-1"],
      category: "新型周制剂降糖 / 减重药（GLP-1RA）",
      isPatentWithWestern: false,
      timingSlot: "weekly_special",
      weeklyKind: "weekly_injection",
      timingNote: "每周固定一天皮下注射 1 次（非每日注射）；延迟胃排空，合用优甲乐/华法林须留意复查指标",
      ingredients: ["glp1_ra"],
      ingredientLabels: ["GLP-1 受体激动剂（长效周制剂）"],
      enzymes: ["GLP-1R", "Gastric-Emptying"],
      classes: ["glp1_weekly", "delayed_gastric_emptying"],
      tip: "甲状腺髓样癌/MEN2 病史禁用；联用磺脲类或胰岛素时须由医生评估下调原药剂量防低血糖。",
      source: "OpenFDA Ozempic / Wegovy Label & ADA 指南"
    },
    {
      id: "rosuvastatin",
      name: "瑞舒伐他汀（可定）",
      enName: "ROSUVASTATIN",
      aliases: ["瑞舒伐他汀", "可定", "匹伐他汀", "普伐他汀", "瑞舒伐他汀钙片", "ruishufatating"],
      category: "非 CYP3A4 依赖降脂他汀",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "半衰期长，每日固定时间（晚间或任意固定时段）均可服用；不显著受西柚或克拉霉素 CYP3A4 影响",
      ingredients: ["rosuvastatin"],
      ingredientLabels: ["瑞舒伐他汀钙（亲水性非 CYP3A4 主代谢他汀）"],
      enzymes: ["OATP1B1", "BCRP"],
      classes: ["statin", "statin_non_3a4"],
      tip: "与克拉霉素、西柚汁或氨氯地平的酶交互风险远低于辛伐他汀，是临床指南常用的低 CYP3A4 干扰替代讨论方向。",
      source: "ACC/AHA 血脂与他汀药物相互作用科学声明"
    },
    {
      id: "metoprolol",
      name: "美托洛尔（倍他乐克 / β 受体阻滞剂）",
      enName: "METOPROLOL",
      aliases: ["美托洛尔", "倍他乐克", "琥珀酸美托洛尔", "比索洛尔", "康忻", "博苏", "阿替洛尔", "meituoluoer"],
      category: "降压 / 控心率药（β 阻滞剂）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "清晨随餐或餐后规律服用；缓释片可沿刻痕掰开但不可压碎咀嚼，严禁突然停药",
      ingredients: ["metoprolol"],
      ingredientLabels: ["选择性 β1 受体阻滞剂（美托洛尔 / 比索洛尔）"],
      enzymes: ["CYP2D6", "Beta1-AR"],
      classes: ["beta_blocker"],
      tip: "突然停药可诱发反跳性心动过速与心绞痛加重；合用维拉帕米/地尔硫䓬须严防重度心动过缓。",
      source: "NMPA 倍他乐克说明书 & ESC 心血管用药指南"
    },
    {
      id: "verapamil_diltiazem",
      name: "维拉帕米 / 地尔硫䓬（异搏定 / 合心爽）",
      enName: "DILTIAZEM",
      aliases: ["维拉帕米", "异搏定", "地尔硫卓", "地尔硫䓬", "合心爽", "合贝爽", "weilapami"],
      category: "非二氢吡啶钙拮抗剂（控心率 / 降压）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "缓释剂型须整片吞服不可掰碎；服药期间留意心率（静息 <55 次/分须及时复诊）",
      ingredients: ["non_dhp_ccb"],
      ingredientLabels: ["维拉帕米 / 地尔硫䓬（中强效 CYP3A4 / P-gp 抑制剂）"],
      enzymes: ["CYP3A4", "P-gp", "L-Ca-Channel"],
      classes: ["non_dhp_ccb", "cyp3a4_mod_inhibitor", "pgp_inhibitor"],
      tip: "兼具房室传导抑制与 CYP3A4/P-gp 抑制，严慎与美托洛尔、地高辛或辛伐他汀联用。",
      source: "OpenFDA Verapamil / Diltiazem Drug Interactions"
    },
    {
      id: "fluconazole_azole",
      name: "氟康唑 / 伏立康唑 / 伊曲康唑（唑类抗真菌药）",
      enName: "FLUCONAZOLE",
      aliases: ["氟康唑", "大扶康", "伊曲康唑", "斯皮仁诺", "伏立康唑", "威凡", "fukangzuo"],
      category: "全身用唑类抗真菌药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "按感染疗程规律服用；属强肝酶抑制剂，合用任何慢病/靶向/抗凝药前必须核查冲突",
      ingredients: ["azole_antifungal"],
      ingredientLabels: ["氟康唑 / 伏立康唑 / 伊曲康唑（强 CYP3A4 / 2C9 / 2C19 抑制剂）"],
      enzymes: ["CYP3A4", "CYP2C9", "CYP2C19", "hERG-QT"],
      classes: ["azole_antifungal", "cyp3a4_strong_inhibitor", "cyp2c9_inhibitor", "qt_prolonging", "teratogen_high"],
      tip: "极易引发华法林大出血、他汀横纹肌溶解、他克莫司急性肾毒与 QTc 延长。",
      source: "OpenFDA Fluconazole / Voriconazole Boxed Interactions"
    },
    {
      id: "rifampin",
      name: "利福平（抗结核核心用药）",
      enName: "RIFAMPIN",
      aliases: ["利福平", "利福喷丁", "异烟肼利福平", "抗结核药", "lifuping"],
      category: "抗结核药（强效全酶诱导剂）",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "清晨空腹餐前 1 小时或餐后 2 小时服吸收更佳；尿液/泪液呈橘红色属正常现象",
      ingredients: ["rifampin"],
      ingredientLabels: ["利福平（临床最强 CYP3A4 / 2C9 / 2C19 / P-gp 诱导剂之一）"],
      enzymes: ["CYP3A4", "CYP2C9", "CYP2C19", "P-gp"],
      classes: ["strong_cyp_inducer", "rifamycin"],
      tip: "可令抗凝药、靶向药、口服避孕药、降压药及移植抗排异药浓度暴跌失效，联用须专科全面重评。",
      source: "WHO 结核病治疗指南 & OpenFDA Rifampin Label"
    },
    {
      id: "febuxostat",
      name: "非布司他（优立通 / 降尿酸药）",
      enName: "FEBUXOSTAT",
      aliases: ["非布司他", "优立通", "瑞扬", "feibusita"],
      category: "痛风 / 降尿酸药（XO 抑制剂）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日 1 次不拘餐食，初期降尿酸可能诱发“溶晶痛”切勿擅停；足量饮水碱化尿液",
      ingredients: ["febuxostat"],
      ingredientLabels: ["非布司他（选择性黄嘌呤氧化酶抑制剂）"],
      enzymes: ["Xanthine-Oxidase", "UGT"],
      classes: ["xo_inhibitor", "febuxostat_drug"],
      tip: "严禁与硫唑嘌呤/巯嘌呤合用（致命骨髓抑制）；合并严重冠心病史人群请由医生评估心血管风险。",
      source: "OpenFDA Uloric Boxed Warning & 中国高尿酸血症诊疗指南"
    },
    {
      id: "famotidine",
      name: "法莫替丁（H2 受体拮抗剂护胃药）",
      enName: "FAMOTIDINE",
      aliases: ["法莫替丁", "高舒达", "西咪替丁", "雷尼替丁", "famotiding"],
      category: "护胃抑酸药（H2RA）",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "晚餐后或睡前服用；不抑制 CYP2C19，合用一代靶向药时需遵医嘱严格错开 12 小时",
      ingredients: ["famotidine"],
      ingredientLabels: ["法莫替丁（H2 受体拮抗剂，无显著 CYP2C19 抑制）"],
      enzymes: ["H2-Receptor"],
      classes: ["h2ra"],
      tip: "不干扰氯吡格雷 CYP2C19 活化，且短效抑酸在严格错开时段时常作为一代靶向药护胃讨论方向。",
      source: "NCCN 靶向药胃酸管理共识 & OpenFDA Famotidine Label"
    },
    {
      id: "valproate",
      name: "丙戊酸钠（德巴金 / 抗癫痫与心境稳定剂）",
      enName: "VALPROIC ACID",
      aliases: ["丙戊酸钠", "德巴金", "丙戊酸镁", "bingwusuanna"],
      category: "神经 / 精神科窄治疗窗药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "餐后整片吞服减少胃肠刺激；切勿骤停防癫痫持续状态，定期监测血药浓度与肝功",
      ingredients: ["valproate"],
      ingredientLabels: ["丙戊酸钠（UGT / CYP2C9 抑制剂 · 极高致畸警示）"],
      enzymes: ["UGT", "CYP2C9", "GABA"],
      classes: ["valproate_drug", "teratogen_extreme"],
      tip: "育龄女性与孕期属最高级别致畸红线（神经管畸形与认知发育损害）；严禁联用美罗培南等碳青霉烯类。",
      source: "EMA / FDA Valproate Pregnancy Prevention Program"
    },
    {
      id: "quetiapine_antipsychotic",
      name: "喹硫平 / 奥氮平（思瑞康 / 再普乐）",
      enName: "QUETIAPINE",
      aliases: ["喹硫平", "思瑞康", "奥氮平", "再普乐", "利培酮", "kuiliuping", "aodanping"],
      category: "精神 / 神经专科用药",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "多安排于晚间/睡前服用以减轻日间嗜睡，服后起床慢行防体位性低血压",
      ingredients: ["atypical_antipsychotic"],
      ingredientLabels: ["非典型抗精神病药（喹硫平 / 奥氮平）"],
      enzymes: ["CYP3A4", "hERG-QT", "H1-M1"],
      classes: ["atypical_antipsychotic", "qt_prolonging", "beers_antipsychotic"],
      tip: "定期监测空腹血糖、血脂及心电图 QTc；65 岁+痴呆相关行为障碍老人属 Beers 2023 黑框警戒。",
      source: "AGS Beers Criteria 2023 & OpenFDA Boxed Warning"
    },
    {
      id: "sitagliptin_dpp4",
      name: "西格列汀 / 利格列汀（捷诺维 / 欧唐宁 DPP-4i）",
      enName: "SITAGLIPTIN",
      aliases: ["西格列汀", "捷诺维", "利格列汀", "欧唐宁", "维格列汀", "沙格列汀", "列汀", "DPP-4"],
      category: "老年友好低低血糖降糖药（DPP-4i）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日 1 次、餐前餐后均可，几乎不单独诱发低血糖（利格列汀不经肾排泄，肾损免调量）",
      ingredients: ["dpp4_inhibitor"],
      ingredientLabels: ["二肽基肽酶-4 抑制剂（列汀类）"],
      enzymes: ["DPP-4"],
      classes: ["dpp4i", "antidiabetic_modern"],
      tip: "低血糖风险极低，是指南推荐用于 65 岁+老年糖友替代格列本脲（消渴丸）的重要讨论方向。",
      source: "中国老年糖尿病诊疗指南 & ADA Standards of Care"
    },

    // --- V9.0 新增 25 项六大临床专科核心药物（总计 100 项全专科药库） ---
    // 1. 精神神经科与麻醉镇痛（5 项）
    {
      id: "lithium",
      name: "碳酸锂片（心境稳定剂 · 双相障碍）",
      enName: "LITHIUM CARBONATE",
      aliases: ["碳酸锂", "锂盐", "lithium", "双相稳定剂"],
      category: "精神科窄治疗窗心境稳定剂",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "建议随餐或餐后规律服用减少胃部不适，保持每日饮水与摄盐量稳定并定期抽血查血锂谷浓度",
      ingredients: ["lithium_carbonate"],
      ingredientLabels: ["碳酸锂（极窄治疗窗 0.6–1.2 mmol/L）"],
      enzymes: ["RENAL-CLEARANCE"],
      classes: ["lithium_drug", "teratogen_high", "narrow_window_psych"],
      tip: "极窄治疗窗！合用布洛芬、氢氯噻嗪或沙坦/普利极易致致命锂中毒（震颤、共济失调、昏迷）；须定期查血锂、肾功与甲功 TSH。",
      source: "OpenFDA Lithium Boxed Toxicity Warning & CANMAT Bipolar Guideline"
    },
    {
      id: "tramadol",
      name: "曲马多缓释片（中枢镇痛药）",
      enName: "TRAMADOL",
      aliases: ["曲马多", "氨酚曲马多", "奇曼丁", "tramadol"],
      category: "麻醉镇痛 / 疼痛科用药",
      isPatentWithWestern: false,
      timingSlot: "dinner",
      timingNote: "缓释片须整片吞服严禁掰碎或咀嚼，避免与安眠药或酒精同服",
      ingredients: ["tramadol"],
      ingredientLabels: ["盐酸曲马多（弱阿片 + 5-HT/NE 再摄取抑制）"],
      enzymes: ["CYP2D6", "CYP3A4", "5-HT"],
      classes: ["opioid_tramadol", "serotonergic", "cns_depressant", "pediatric_opioid_ban"],
      tip: "FDA 黑框警告：12 岁以下儿童绝对禁用（防 CYP2D6 超快代谢致命呼吸抑制）；合用抗抑郁药防 5-HT 综合征与癫痫，合用安定防呼吸抑制。",
      source: "OpenFDA Tramadol Boxed Warning"
    },
    {
      id: "venlafaxine_duloxetine",
      name: "文拉法辛 / 度洛西汀（怡诺思 / 欣百达 SNRI）",
      enName: "VENLAFAXINE",
      aliases: ["文拉法辛", "怡诺思", "度洛西汀", "欣百达", "SNRI", "venlafaxine", "duloxetine"],
      category: "精神科抗抑郁 / 神经病理性疼痛",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "建议清晨随餐整粒吞服（减少恶心与夜间失眠），严禁突然停药防剧烈撤药头晕电击感",
      ingredients: ["snri_antidepressant"],
      ingredientLabels: ["5-羟色胺与去甲肾上腺素再摄取抑制剂（SNRI）"],
      enzymes: ["CYP2D6", "CYP1A2", "5-HT"],
      classes: ["snri", "serotonergic"],
      tip: "对 CYP2D6 抑制极弱（文拉法辛），但严禁与利奈唑胺/曲马多/右美沙芬叠加防 5-HT 综合征；监测血压且须阶梯减停。",
      source: "OpenFDA Venlafaxine & Duloxetine Labels"
    },
    {
      id: "levodopa_benserazide",
      name: "美多芭 / 息宁（左旋多巴复方 · 帕金森病）",
      enName: "LEVODOPA",
      aliases: ["美多芭", "息宁", "左旋多巴", "多巴丝肼", "卡左双多巴", "levodopa", "madopar"],
      category: "神经内科抗帕金森核心药",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "高蛋白食物（肉蛋奶豆）会竞争阻碍吸收！须餐前 30–60 分钟或餐后 1.5 小时空腹规律服用",
      ingredients: ["levodopa"],
      ingredientLabels: ["左旋多巴 + 苄丝肼 / 卡比多巴"],
      enzymes: ["LAT1-TRANSPORTER", "D2-RECEPTOR"],
      classes: ["levodopa_drug", "needs_2h_cation_gap"],
      tip: "严禁联用胃复安或抗精神病药（直接拮抗多巴胺致僵直震颤恶化）；与铁剂错开 ≥2 小时，切勿突然停药防恶性综合征。",
      source: "中国帕金森病治疗指南 & NMPA 多巴丝肼说明书"
    },
    {
      id: "gabapentin_pregabalin",
      name: "加巴喷丁 / 普瑞巴林（乐瑞卡 · 带状疱疹神经痛）",
      enName: "PREGABALIN",
      aliases: ["加巴喷丁", "普瑞巴林", "乐瑞卡", "gabapentin", "pregabalin"],
      category: "神经内科 / 疼痛科（神经痛与癫痫）",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "起始期常安排晚间或睡前服以减少白天头晕嗜睡，须按肾功能 eGFR 调整剂量，切勿骤停",
      ingredients: ["gabapentinoid"],
      ingredientLabels: ["钙通道 α2δ 调节剂（加巴喷丁 / 普瑞巴林）"],
      enzymes: ["RENAL-CLEARANCE"],
      classes: ["gabapentinoid", "cns_depressant", "beers_gabapentinoid"],
      tip: "FDA 呼吸抑制警示 & AGS Beers 2023：避免与阿片镇痛药或安定类安眠药叠加防严重呼吸抑制与老年跌倒；经肾排泄须看 eGFR。",
      source: "FDA Gabapentinoids Respiratory Warning & AGS Beers 2023"
    },

    // 2. 呼吸内科与吸入装置（4 项）
    {
      id: "theophylline",
      name: "氨茶碱 / 多索茶碱缓释片（平喘支扩药）",
      enName: "THEOPHYLLINE",
      aliases: ["氨茶碱", "茶碱", "茶碱缓释片", "舒弗美", "多索茶碱", "theophylline"],
      category: "呼吸内科窄治疗窗平喘药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "缓释片须整片吞服严禁掰碎嚼服；服药期间减少浓咖啡与浓茶防叠加心悸失眠",
      ingredients: ["theophylline"],
      ingredientLabels: ["茶碱 / 氨茶碱（极窄治疗窗）"],
      enzymes: ["CYP1A2", "CYP3A4"],
      classes: ["theophylline_drug", "narrow_window_resp"],
      tip: "治疗窗极窄！与喹诺酮类（环丙/左氧氟沙星）或克拉霉素合用会抑制清除导致抽搐与恶性心律失常；须警惕恶心心慌。",
      source: "GINA 哮喘指南 & OpenFDA Theophylline Label"
    },
    {
      id: "ics_laba_inhaler",
      name: "布地奈德福莫特罗 / 舒利迭（吸入激素+长效支扩）",
      enName: "BUDESONIDE FORMOTEROL",
      aliases: ["布地奈德福莫特罗", "信必可", "舒利迭", "沙美特罗替卡松", "吸入激素", "ics", "symbicort"],
      category: "呼吸内科哮喘 / 慢阻肺吸入剂",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "早晚规律吸入；每次吸入后务必立刻用清水彻底漱口并吐出（不可吞下），严防口腔念珠菌鹅口疮与声音嘶哑",
      ingredients: ["inhaled_corticosteroid", "laba"],
      ingredientLabels: ["吸入糖皮质激素（ICS）+ 长效 β2 激动剂（LABA）"],
      enzymes: ["CYP3A4"],
      classes: ["ics_inhaler", "cyp3a4_substrate"],
      tip: "每次吸药后必须彻底漱口吐水！与 Paxlovid / 唑类抗真菌药 / 克拉霉素强 3A4 抑制剂合用可致全身激素蓄积与库欣综合征。",
      source: "GINA / GOLD 2024 吸入治疗规范 & OpenFDA Symbicort Label"
    },
    {
      id: "montelukast",
      name: "孟鲁司特钠（顺尔宁 · 哮喘 / 过敏性鼻炎）",
      enName: "MONTELUKAST",
      aliases: ["孟鲁司特", "孟鲁司特钠", "顺尔宁", "montelukast", "singulair"],
      category: "呼吸科 / 儿科白三烯受体拮抗剂",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "每日 1 次锁定睡前服用（针对夜间支气管痉挛与过敏鼻塞），不用于急性哮喘急救",
      ingredients: ["montelukast"],
      ingredientLabels: ["孟鲁司特钠（白三烯受体拮抗剂）"],
      enzymes: ["CYP2C8", "CYP3A4"],
      classes: ["leukotriene_antagonist"],
      tip: "FDA 黑框警示：部分儿童与成人可能出现噩梦、易怒、烦躁、梦游或情绪低落等神经精神事件，家长与患者须密切观察情绪睡眠变化。",
      source: "FDA Boxed Warning for Montelukast Neuropsychiatric Events"
    },
    {
      id: "tiotropium_lama",
      name: "噻托溴铵粉吸入剂（思力华 · COPD 慢阻肺）",
      enName: "TIOTROPIUM",
      aliases: ["噻托溴铵", "思力华", "tiotropium", "spiriva", "慢阻肺吸入胶囊"],
      category: "呼吸内科慢阻肺长效抗胆碱吸入剂",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "【严禁口服吞咽胶囊！】须将胶囊装入专用吸入装置刺破后用嘴深吸；吸入后防药粉入眼",
      ingredients: ["tiotropium"],
      ingredientLabels: ["噻托溴铵（长效抗胆碱能药物 LAMA）"],
      enzymes: ["M3-RECEPTOR"],
      classes: ["lama_inhaler"],
      tip: "高频误服盲区：思力华配套胶囊绝对不可当口服药吞咽！闭角型青光眼及中重度前列腺增生老人须警惕眼痛或排尿困难。",
      source: "GOLD 2024 COPD Guideline & OpenFDA Spiriva Label"
    },

    // 3. 消化内科与肝病科（4 项）
    {
      id: "bismuth_pectin",
      name: "枸橼酸铋钾 / 果胶铋（幽门螺杆菌四联黏膜保护剂）",
      enName: "BISMUTH",
      aliases: ["枸橼酸铋钾", "丽珠得乐", "果胶铋", "胶体果胶铋", "铋剂", "bismuth"],
      category: "消化内科胃黏膜保护 / 幽门螺杆菌四联",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "餐前 30 分钟温水送服；服药前后 30 分钟内避免牛奶或抗酸药，常规连续疗程不超过 4–8 周",
      ingredients: ["bismuth_salt"],
      ingredientLabels: ["铋剂（枸橼酸铋钾 / 胶体果胶铋）"],
      enzymes: ["GASTRIC-MUCOSA"],
      classes: ["bismuth_drug", "needs_2h_cation_gap"],
      tip: "服药期间大便呈无光泽灰黑色及舌苔发黑属正常铋盐反应（与黏稠发亮柏油样消化道出血黑便不同）；与优甲乐/左氧氟沙星错开 ≥2 小时。",
      source: "中国第六次幽门螺杆菌感染处理共识报告"
    },
    {
      id: "domperidone_metoclopramide",
      name: "多潘立酮（吗丁啉）/ 甲氧氯普胺（胃复安）",
      enName: "DOMPERIDONE",
      aliases: ["多潘立酮", "吗丁啉", "甲氧氯普胺", "胃复安", "domperidone", "metoclopramide"],
      category: "消化内科促胃动力 / 止吐药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "餐前 15–30 分钟短期按需服用（多潘立酮单疗程通常 ≤1 周，胃复安 ≤5 天防锥体外系反应）",
      ingredients: ["prokinetic_d2"],
      ingredientLabels: ["多巴胺 D2 受体拮抗剂（多潘立酮 / 甲氧氯普胺）"],
      enzymes: ["CYP3A4", "hERG-QT", "D2-RECEPTOR"],
      classes: ["prokinetic_qt", "qt_prolonging", "dopamine_antagonist", "beers_metoclopramide"],
      tip: "NMPA 严正警示：多潘立酮严禁与克拉霉素/氟康唑/Paxlovid/胺碘酮联用（防致命 QT 延长骤停）；胃复安严禁与帕金森美多芭联用。",
      source: "NMPA 修订多潘立酮说明书公告 & EMA PRAC & AGS Beers 2023"
    },
    {
      id: "entecavir",
      name: "恩替卡韦（博路定 / 润众 · 慢乙肝抗病毒）",
      enName: "ENTECAVIR",
      aliases: ["恩替卡韦", "博路定", "润众", "entecavir", "乙肝抗病毒"],
      category: "肝病 / 感染科一线乙肝抗病毒药",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "【严格空腹铁律】须在餐前至少 2 小时且餐后至少 2 小时服用（推荐睡前空腹单服），食物会使吸收大跌诱发耐药！",
      ingredients: ["entecavir"],
      ingredientLabels: ["恩替卡韦（核苷类似物抗乙肝病毒）"],
      enzymes: ["RENAL-CLEARANCE"],
      classes: ["hbv_antiviral"],
      tip: "FDA 黑框警告：绝对不可擅自停药（可诱发致命急性重症肝炎反跳）！eGFR < 50 须由肝病科按指南拉长给药间隔。",
      source: "中国慢性乙型肝炎防治指南 & OpenFDA Baraclude Boxed Warning"
    },
    {
      id: "smecta_montmorillonite",
      name: "蒙脱石散（思密达 · 消化道止泻吸附剂）",
      enName: "DIOSMECTITE",
      aliases: ["蒙脱石散", "思密达", "smecta", "montmorillonite"],
      category: "消化科 / 家庭常备物理止泻剂",
      isPatentWithWestern: false,
      timingSlot: "lunch",
      timingNote: "【单独两餐间服用】每袋倒入 50mL 温水搅匀即服；必须与其他所有口服药严格间隔 ≥2 小时，防强力物理吸附致其他药失效！",
      ingredients: ["montmorillonite"],
      ingredientLabels: ["天然蒙脱石微粉（消化道黏膜覆盖与强物理吸附）"],
      enzymes: ["GI-ADSORPTION"],
      classes: ["gi_adsorbent"],
      tip: "家庭高频误区：不可与抗菌药、降压药、优甲乐或益生菌同时吞服（须先服其他药，错开至少 2 小时再服蒙脱石散）；严禁干吞粉剂防呛咳。",
      source: "NMPA 蒙脱石散公开药品说明书"
    },

    // 4. 感染科与抗病毒（4 项）
    {
      id: "paxlovid_nirmatrelvir",
      name: "奈玛特韦/利托那韦（Paxlovid · 新冠抗病毒）",
      enName: "NIRMATRELVIR RITONAVIR",
      aliases: ["paxlovid", "帕罗韦德", "奈玛特韦", "利托那韦", "新冠特效药", "p药"],
      category: "感染科强 CYP3A4 抑制抗病毒药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每 12 小时整片吞服连服 5 天；服药前必须逐一核查全部慢病药交互，eGFR 30–59 须减半剂量，eGFR < 30 禁用",
      ingredients: ["nirmatrelvir", "ritonavir"],
      ingredientLabels: ["奈玛特韦 + 利托那韦（不可逆强 CYP3A4 / P-gp 抑制剂）"],
      enzymes: ["CYP3A4", "P-gp"],
      classes: ["paxlovid_ritonavir", "pgp_inhibitor"],
      tip: "现代门诊头号药物交互红线！利托那韦在停药后数日仍强力锁死 CYP3A4，严禁与辛伐他汀、胺碘酮、利伐沙班、秋水仙碱、他克莫司、氯吡格雷或利福平直接联用！",
      source: "FDA Paxlovid Drug Interaction Checklist & NIH COVID-19 Guidelines"
    },
    {
      id: "linezolid",
      name: "利奈唑胺（斯沃 · 耐药革兰阳性菌抗菌药）",
      enName: "LINEZOLID",
      aliases: ["利奈唑胺", "斯沃", "linezolid", "zyvox"],
      category: "感染科特殊使用级抗菌药（含 MAOI 活性）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每 12 小时 1 次；疗程超过 2 周须每周复查血常规（严防血小板骤降与贫血），避开陈年奶酪/腐乳/腊肉/红酒",
      ingredients: ["linezolid"],
      ingredientLabels: ["利奈唑胺（噁唑烷酮类抗菌药 · 可逆 MAO 抑制剂）"],
      enzymes: ["MAO-A/B", "5-HT"],
      classes: ["maoi_antibiotic", "serotonergic"],
      tip: "隐匿单胺氧化酶抑制剂（MAOI）！严禁与抗抑郁药（SSRI/SNRI）、曲马多、右美沙芬或含伪麻黄碱感冒药合用，防致命 5-HT 综合征与高血压危象！",
      source: "OpenFDA Linezolid (Zyvox) Warnings & Precautions"
    },
    {
      id: "isoniazid",
      name: "异烟肼（雷米封 · 抗结核一线核心药）",
      enName: "ISONIAZID",
      aliases: ["异烟肼", "雷米封", "抗结核药", "isoniazid", "inh"],
      category: "感染科抗结核一线核心药",
      isPatentWithWestern: false,
      timingSlot: "morning_empty",
      timingNote: "清晨空腹顿服吸收最佳；常规遵医嘱配服维生素 B6 防手脚麻木，治疗期严禁饮酒并规律复查肝功能",
      ingredients: ["isoniazid"],
      ingredientLabels: ["异烟肼（抗结核一线药 · CYP2C19/3A4 抑制剂）"],
      enzymes: ["NAT2", "CYP2C19", "CYP3A4"],
      classes: ["antitb_inh", "hepatotoxic_high"],
      tip: "FDA 严重肝毒性黑框警示：合用利福平、对乙酰氨基酚或饮酒肝损伤剧增；若出现乏力厌油、皮肤巩膜发黄或深茶色尿须立刻查肝功。",
      source: "WHO 结核病治疗指南 & OpenFDA Isoniazid Boxed Warning"
    },
    {
      id: "doxycycline_minocycline",
      name: "多西环素 / 米诺环素（四环素类 · 支原体 / 痤疮）",
      enName: "DOXYCYCLINE",
      aliases: ["多西环素", "强力霉素", "米诺环素", "美满", "四环素", "doxycycline", "minocycline"],
      category: "感染科 / 皮肤科四环素类抗菌药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "用 ≥200mL 温水直立吞服，服后 30 分钟内切勿平躺防食管溃疡；与奶制品/钙铁剂错开 ≥2 小时，注意防晒防光敏灼伤",
      ingredients: ["tetracycline_modern"],
      ingredientLabels: ["多西环素 / 盐酸米诺环素（二代四环素）"],
      enzymes: ["CALCIUM-CHELATION"],
      classes: ["tetracycline_drug", "needs_2h_cation_gap", "pediatric_tooth_ban", "teratogen_high"],
      tip: "皮肤科高频绝对红线：严禁与异维A酸（泰尔丝）合用（诱发良性颅内压增高假性脑瘤致失明）；8 岁以下儿童与孕妇禁用（四环素牙与骨骼影响）。",
      source: "NMPA 多西环素/米诺环素说明书 & AAD 痤疮诊疗指南"
    },

    // 5. 血液、风湿免疫与肿瘤支持（4 项）
    {
      id: "apixaban_dabigatran",
      name: "阿哌沙班 / 达比加群酯（艾乐妥 / 泰毕全 DOAC）",
      enName: "DABIGATRAN",
      aliases: ["阿哌沙班", "艾乐妥", "达比加群", "达比加群酯", "泰毕全", "apixaban", "dabigatran"],
      category: "血液 / 心内科新型口服抗凝药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日 2 次规律服药；【达比加群胶囊严禁拆开/咀嚼】（拆开吸收入血激增 75% 致大出血！），须保留原装铝箔防潮",
      ingredients: ["doac_bidx2"],
      ingredientLabels: ["直接 Xa / IIa 因子抑制剂（阿哌沙班 / 达比加群酯）"],
      enzymes: ["P-gp", "CYP3A4", "RENAL-CLEARANCE"],
      classes: ["doac", "anticoagulant_doac", "dabigatran_capsule"],
      tip: "达比加群约 80% 经肾排泄（eGFR < 30 禁用），且胶囊绝不可打开撒粉！严禁与华法林重复抗凝或联用强 P-gp 诱导剂（利福平/卡马西平）。",
      source: "ESC 房颤抗凝指南 & OpenFDA Pradaxa / Eliquis Labels"
    },
    {
      id: "leflunomide",
      name: "来氟米特（爱若华 · 类风湿关节炎 DMARD）",
      enName: "LEFLUNOMIDE",
      aliases: ["来氟米特", "爱若华", "妥抒", "leflunomide", "arava"],
      category: "风湿免疫科长半衰期 DMARD",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日 1 次规律服用，定期复查肝功能 ALT、血常规与血压；有生育计划男女均须提前行考来烯胺洗脱",
      ingredients: ["leflunomide"],
      ingredientLabels: ["来氟米特（活性代谢物特立氟胺半衰期极长）"],
      enzymes: ["CYP2C9", "DHODH"],
      classes: ["leflunomide_drug", "teratogen_extreme", "hepatotoxic_high"],
      tip: "FDA 双黑框警示：极强致畸且因肝肠循环停药后可在体内残留长达 2 年，备孕前绝不能仅靠停药，须医生指导考来烯胺洗脱并测血药浓度！联用甲氨蝶呤肝损叠加。",
      source: "OpenFDA Leflunomide Boxed Warning & ACR RA Guideline"
    },
    {
      id: "lenvatinib_sorafenib",
      name: "仑伐替尼 / 索拉非尼（乐卫玛 / 多吉美 · 肝肾甲癌靶向）",
      enName: "LENVATINIB",
      aliases: ["仑伐替尼", "乐卫玛", "索拉非尼", "多吉美", "阿帕替尼", "lenvatinib", "sorafenib"],
      category: "肿瘤科抗血管生成多靶点 TKI",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日固定时间整粒吞服；须每日居家监测血压并定期复查尿常规（尿蛋白），择期手术前须由外科与肿瘤科评估暂停防切口不愈合",
      ingredients: ["vegfr_tki"],
      ingredientLabels: ["VEGFR 多靶点抗血管生成抑制剂（仑伐替尼 / 索拉非尼）"],
      enzymes: ["CYP3A4", "hERG-QT"],
      classes: ["oncology_vegfr", "qt_prolonging", "teratogen_high"],
      tip: "高频管理重点：近半数患者出现靶向相关高血压、蛋白尿与手足皮肤反应；具有抗血管生成出血与伤口愈合延迟风险，术前务必告知主刀医生。",
      source: "CSCO 原发性肝癌诊疗指南 & OpenFDA Lenvima Label"
    },
    {
      id: "ondansetron",
      name: "昂丹司琼（欧贝 · 化疗 / 术后止吐药）",
      enName: "ONDANSETRON",
      aliases: ["昂丹司琼", "欧贝", "枢复宁", "格拉司琼", "止吐药", "ondansetron", "zofran"],
      category: "肿瘤支持 / 围术期 5-HT3 止吐药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "化疗前 30 分钟或遵医嘱按需服用，留意便秘与头痛，避免与其他 QT 延长药叠加",
      ingredients: ["ondansetron"],
      ingredientLabels: ["盐酸昂丹司琼（5-HT3 受体拮抗剂）"],
      enzymes: ["CYP3A4", "CYP2D6", "hERG-QT", "5-HT"],
      classes: ["ondansetron_drug", "qt_prolonging", "serotonergic"],
      tip: "常被忽视的双重交互：联用胺碘酮/奥希替尼/克拉霉素/吗丁啉可叠加延长 QTc 诱发恶性心律失常；联用 SSRI/SNRI/曲马多留意 5-HT 综合征。",
      source: "FDA Ondansetron QT Prolongation Safety Communication & NCCN Antiemesis"
    },

    // 6. 内分泌、泌尿男科与心肾新药（4 项）
    {
      id: "insulin_basal_rapid",
      name: "甘精胰岛素 / 门冬胰岛素注射笔（基础/餐时胰岛素）",
      enName: "INSULIN GLARGINE",
      aliases: ["胰岛素", "甘精胰岛素", "来得时", "门冬胰岛素", "诺和锐", "德谷胰岛素", "胰岛素笔", "insulin"],
      category: "内分泌科高警示注射降糖药",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "基础胰岛素每日固定时间皮下注射、餐时胰岛素紧邻进餐注射；每次轮换注射部位防皮下硬结；未开封 2–8℃ 冷藏（严禁冷冻），已开封室温 ≤30℃ 限用 28 天",
      ingredients: ["insulin"],
      ingredientLabels: ["重组人胰岛素 / 胰岛素类似物注射液"],
      enzymes: ["RENAL-INSULIN-CLEARANCE"],
      classes: ["insulin_drug", "hypoglycemia_high"],
      tip: "ISMP 最高警示级药物：肾功能下降（eGFR < 30）会减慢胰岛素降解极易反复低血糖；随身备含糖食品，生病禁食日切勿盲目彻底停用基础胰岛素防酮症酸中毒。",
      source: "ISMP High-Alert Medications & 中国糖尿病注射技术指南"
    },
    {
      id: "propylthiouracil_methimazole",
      name: "甲巯咪唑（赛治）/ 丙硫氧嘧啶（甲亢抗甲状腺药）",
      enName: "METHIMAZOLE",
      aliases: ["甲巯咪唑", "赛治", "他巴唑", "丙硫氧嘧啶", "PTU", "甲亢药", "methimazole", "propylthiouracil"],
      category: "内分泌科抗甲状腺药物",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "餐后规律服用并定期复查甲功、血常规与肝功能；若出现发烧伴咽喉痛请立即查血常规！",
      ingredients: ["antithyroid_drug"],
      ingredientLabels: ["硫脲类抗甲状腺药（甲巯咪唑 / 丙硫氧嘧啶）"],
      enzymes: ["TPO", "HEPATIC"],
      classes: ["antithyroid_drug", "agranulocytosis_risk", "hepatotoxic_high"],
      tip: "核心救命红线：服药期间一旦突发发烧、寒战或喉咙痛，切勿当普通感冒硬扛，必须立刻查血常规排查致命「粒细胞缺乏症」！早孕期（前 3 个月）选药须由内分泌专科严格切换。",
      source: "ATA 甲亢诊疗指南 & NMPA 甲巯咪唑/PTU 说明书"
    },
    {
      id: "tamsulosin",
      name: "坦索罗辛（哈乐 · 前列腺增生 α1 阻滞剂）",
      enName: "TAMSULOSIN",
      aliases: ["坦索罗辛", "哈乐", "必坦", "前列腺药", "tamsulosin", "flomax"],
      category: "泌尿男科前列腺增生用药",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "锁定晚饭后或临睡前整粒吞服（不可咬碎胶囊），首次服药与夜间起夜务必缓慢起身防体位性低血压晕厥",
      ingredients: ["tamsulosin"],
      ingredientLabels: ["盐酸坦索罗辛缓释胶囊（高选择性 α1A 受体阻滞剂）"],
      enzymes: ["CYP3A4", "CYP2D6", "ALPHA1A"],
      classes: ["alpha1_blocker", "cyp3a4_substrate"],
      tip: "眼科手术经典盲区：若计划做白内障手术，术前务必告知眼科医生您正在或曾服坦索罗辛（防术中虹膜松弛综合征 IFIS）！联用西地那非防晕厥低血压。",
      source: "AUA BPH 指南 & OpenFDA Flomax IFIS Warning"
    },
    {
      id: "finerenone",
      name: "非奈利酮（可申达 · 糖肾心肾保护新药 nsMRA）",
      enName: "FINERENONE",
      aliases: ["非奈利酮", "可申达", "finerenone", "kerendia"],
      category: "肾内 / 心内 / 内分泌新型非甾体 MRA",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日 1 次整片或碾碎送服；严禁与西柚汁同服，启药及调量 4 周后务必复查血钾与 eGFR",
      ingredients: ["finerenone"],
      ingredientLabels: ["非奈利酮（高选择性非甾体盐皮质激素受体拮抗剂）"],
      enzymes: ["CYP3A4"],
      classes: ["finerenone_drug", "k_sparing_diuretic", "cyp3a4_substrate"],
      tip: "KDIGO 2024 糖肾核心新药：高度依赖 CYP3A4 代谢（严禁联用克拉霉素/氟康唑/Paxlovid/西柚）；血钾 > 5.0 或 eGFR < 25 须医生严格评估暂停，避开低钠盐！",
      source: "KDIGO 2024 CKD Guideline & OpenFDA Kerendia Contraindications"
    },

    // --- V10.0 新增 20 项（眼科/五官/皮肤 + 妇产/骨科 + NMPA 含西药中成药深度排雷 → 总计 120 项） ---
    // 7. 眼科、耳鼻喉与皮肤外用制剂（5 项）
    {
      id: "timolol_eyedrop",
      name: "噻吗洛尔滴眼液（青光眼 β 阻滞剂眼药水）",
      enName: "TIMOLOL OPHTHALMIC",
      aliases: ["噻吗洛尔", "马来酸噻吗洛尔", "青光眼眼药水", "timolol", "美开朗"],
      category: "眼科青光眼降眼压滴眼液（可全身吸收）",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "早晚各 1 滴；滴眼后立刻轻闭双眼并用指腹按压内眼角泪囊区 1–2 分钟，可减少 60% 以上经鼻泪管入血！开瓶后限用 28 天",
      ingredients: ["timolol_ophthalmic"],
      ingredientLabels: ["马来酸噻吗洛尔（非选择性 β 受体阻滞剂）"],
      enzymes: ["BETA1/BETA2-SYSTEMIC"],
      classes: ["eyedrop_any", "ophthalmic_beta_blocker"],
      tip: "经典临床盲区：虽是眼药水，仍会经鼻泪管绕过肝脏首过直接吸收入血！哮喘/慢阻肺患者禁用（防致命支气管痉挛），联用维拉帕米/地高辛防严重心动过缓！",
      source: "AAO 青光眼临床实践指南 & OpenFDA Timolol Ophthalmic Contraindications"
    },
    {
      id: "latanoprost_eyedrop",
      name: "拉坦前列素 / 曲伏前列素滴眼液（适利达 / 苏为坦）",
      enName: "LATANOPROST",
      aliases: ["拉坦前列素", "适利达", "曲伏前列素", "苏为坦", "贝美前列素", "latanoprost"],
      category: "眼科青光眼一线降眼压滴眼液",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "每日 1 次锁定睡前滴眼（顺应夜间眼压高峰，多滴反降效）；未开封 2–8℃ 冷藏，开瓶后室温 ≤25℃ 严限 28 天；与其他眼药水间隔 ≥5–10 分钟",
      ingredients: ["prostaglandin_ophthalmic"],
      ingredientLabels: ["前列腺素类似物（拉坦前列素 / 曲伏前列素）"],
      enzymes: ["FP-RECEPTOR"],
      classes: ["eyedrop_any", "ophthalmic_pga"],
      tip: "哮喘与慢阻肺青光眼患者的安全替代方向（不含 β 阻滞剂）；戴隐形眼镜者滴药前先摘镜、滴后间隔 15 分钟再戴。",
      source: "AAO 青光眼指南 & OpenFDA Xalatan Label"
    },
    {
      id: "oxymetazoline_nasal",
      name: "羟甲唑啉 / 萘甲唑啉鼻喷雾剂（达芬霖 / 滴鼻净）",
      enName: "OXYMETAZOLINE",
      aliases: ["羟甲唑啉", "达芬霖", "萘甲唑啉", "滴鼻净", "通鼻喷雾", "oxymetazoline"],
      category: "耳鼻喉科鼻用减充血喷雾（OTC）",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "【严限连续使用不超过 3–7 天！】久用极易引发顽固“反跳性鼻塞（药物性鼻炎）”；6 岁以下儿童及高血压未控者慎/禁用",
      ingredients: ["nasal_decongestant"],
      ingredientLabels: ["盐酸羟甲唑啉（局部 α 肾上腺素受体激动剂）"],
      enzymes: ["ALPHA-ADRENERGIC"],
      classes: ["nasal_sympathomimetic", "pediatric_ent_caution"],
      tip: "家庭 OTC 滥用重灾区：连喷超 1 周会越喷越堵！与利奈唑胺（MAOI）合用有血压飙升风险；长期过敏鼻塞应选鼻用糖皮质激素而非减充血剂。",
      source: "中国变应性鼻炎诊断和治疗指南 & NMPA 说明书"
    },
    {
      id: "topical_steroid_strong",
      name: "卤米松 / 糠酸莫米松乳膏（中强效外用激素药膏）",
      enName: "MOMETASONE TOPICAL",
      aliases: ["卤米松", "澳能", "糠酸莫米松", "艾洛松", "丙酸氟替卡松乳膏", "外用激素", "mometasone"],
      category: "皮肤科中强效外用糖皮质激素",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "按指尖单位（FTU）薄涂患处；严禁用于面部、眼周、腋窝腹股沟或婴幼儿尿布区超 1–2 周；严禁涂抹于脚气/股癣等真菌感染患处！",
      ingredients: ["potent_topical_steroid"],
      ingredientLabels: ["卤米松（超强效）/ 糠酸莫米松（中强效）外用激素"],
      enzymes: ["SKIN-HPA-AXIS"],
      classes: ["topical_steroid_potent", "pediatric_derm_caution"],
      tip: "皮肤科高频误用：把激素药膏当万能止痒膏涂在脸部会致激素依赖性皮炎与毛细血管扩张，涂在真菌癣上会掩盖症状并令真菌扩散加重！",
      source: "中华医学会皮肤性病学分会外用糖皮质激素规范应用指南"
    },
    {
      id: "tacrolimus_ointment",
      name: "他克莫司软膏 / 吡美莫司乳膏（普特彼 · 非激素湿疹药膏）",
      enName: "TACROLIMUS TOPICAL",
      aliases: ["他克莫司软膏", "普特彼", "吡美莫司", "爱宁达", "非激素湿疹膏", "tacrolimus ointment"],
      category: "皮肤科局部钙调磷酸酶抑制剂（TCI）",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "适用于面部/眼睑等皮肤薄嫩处湿疹（不引起皮肤萎缩）；涂药期间严格避开饮酒与烈日暴晒，2 岁以下婴幼儿常规禁用",
      ingredients: ["topical_tci"],
      ingredientLabels: ["他克莫司 0.03%/0.1% / 吡美莫司外用制剂"],
      enzymes: ["CALCINEURIN-TOPICAL"],
      classes: ["topical_tci", "pediatric_under2_ban"],
      tip: "独特外用交互警示：外涂普特彼期间即使少量饮酒，也可能在涂药面部引发剧烈潮红、发烫与灼痛！初涂数日轻微刺热感多可耐受，涂药前先用保湿霜隔离。",
      source: "中国特应性皮炎诊疗指南 & OpenFDA Protopic Label"
    },

    // 8. 妇产科与辅助生殖 / 激素调节（5 项）
    {
      id: "progesterone_dydrogesterone",
      name: "黄体酮胶囊 / 地屈孕酮（琪宁 / 达芙通 · 保胎与调经）",
      enName: "PROGESTERONE",
      aliases: ["黄体酮", "琪宁", "益玛欣", "安琪坦", "地屈孕酮", "达芙通", "progesterone", "dydrogesterone"],
      category: "妇产科孕激素（保胎 / 调经 / 辅助生殖）",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "口服微粒化黄体酮极易引起剧烈头晕嗜睡，锁定睡前远离晚餐（距餐 ≥2 小时）吞服；切勿与强酶诱导剂同服防孕酮暴跌！",
      ingredients: ["progestogen"],
      ingredientLabels: ["微粒化天然黄体酮 / 地屈孕酮"],
      enzymes: ["CYP3A4", "GABA-METABOLITE"],
      classes: ["progestin_drug", "cyp3a4_substrate"],
      tip: "黄体酮若随高脂餐同服，吸收翻倍会致剧烈眩晕跌倒（地屈孕酮嗜睡较轻）；与利福平/卡马西平/圣约翰草合用会大幅加速代谢致保胎失败或异常出血。",
      source: "中华医学会妇产科孕激素维持妊娠指南 & OpenFDA Prometrium Label"
    },
    {
      id: "folic_acid_iron_prenatal",
      name: "叶酸片 / 琥珀酸亚铁（速力菲 · 孕期补铁补叶酸）",
      enName: "FERROUS SUCCINATE FOLIC ACID",
      aliases: ["叶酸", "爱乐维", "斯利安", "琥珀酸亚铁", "速力菲", "多糖铁", "力蜚能", "补铁", "孕期维生素"],
      category: "妇产科 / 血液科补铁与叶酸制剂",
      isPatentWithWestern: false,
      timingSlot: "lunch",
      timingNote: "铁剂可配少量维 C 促吸收，但须与优甲乐错开 ≥4 小时、与左氧氟沙星/多西环素/美多芭/浓茶牛奶错开 ≥2 小时！",
      ingredients: ["ferrous_iron", "folic_acid"],
      ingredientLabels: ["元素铁（琥珀酸亚铁 / 多糖铁）+ 叶酸"],
      enzymes: ["DIVALENT-CATION"],
      classes: ["polyvalent_cation", "iron_supplement"],
      tip: "孕期甲减头号隐藏雷区：孕妇同时吃优甲乐和含铁孕期复合维生素（如爱乐维）若同服，铁离子会螯合优甲乐致 TSH 反弹影响胎儿神经发育！服铁剂大便发黑属正常反应。",
      source: "ATA 妊娠期甲状腺疾病指南 & 妊娠期铁缺乏和缺铁性贫血诊治指南"
    },
    {
      id: "labetalol_preg",
      name: "拉贝洛尔（妊娠期高血压一线安全降压药）",
      enName: "LABETALOL",
      aliases: ["拉贝洛尔", "柳胺苄心定", "labetalol", "妊娠降压药"],
      category: "妇产科 / 心内科妊娠期一线降压药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "餐后规律服用减少体位性低血压头晕，切勿自行骤停；合并支气管哮喘禁用",
      ingredients: ["labetalol"],
      ingredientLabels: ["盐酸拉贝洛尔（α/β 双受体阻滞剂）"],
      enzymes: ["CYP2D6", "ALPHA1/BETA"],
      classes: ["antihypertensive", "beta_blocker", "nonselective_beta_blocker"],
      tip: "ACOG 与中国指南推荐的妊娠期高血压一线安全药（对比孕期绝对禁用的沙坦/普利类）；注意哮喘禁忌，服后监测血压与胎动。",
      source: "ACOG 妊娠期高血压诊疗指南 & 中华医学会妊娠期高血压诊治指南"
    },
    {
      id: "estradiol_hrt",
      name: "戊酸雌二醇片（补佳乐 · 更年期 HRT / 内膜准备）",
      enName: "ESTRADIOL",
      aliases: ["戊酸雌二醇", "补佳乐", "芬吗通", "雌二醇", "雌激素", "estradiol", "progynova"],
      category: "妇产科雌激素调节与绝经激素治疗",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "每日固定时间规律服用；保留子宫女性严禁长期单用雌激素须配伍孕激素保护内膜；择期大手术或长期制动前须评估静脉血栓风险",
      ingredients: ["estradiol"],
      ingredientLabels: ["戊酸雌二醇（天然雌激素）"],
      enzymes: ["CYP3A4", "ER-ALPHA"],
      classes: ["estrogen_hrt", "cyp3a4_substrate", "vte_risk_drug"],
      tip: "乳腺癌等雌激素依赖性肿瘤严禁使用（直接拮抗他莫昔芬抗复发疗效！）；若突发单侧小腿肿痛或胸痛气短须立刻急诊排查深静脉血栓/肺栓塞。",
      source: "中国绝经管理与绝经激素治疗指南 & OpenFDA Estradiol Boxed Warning"
    },
    {
      id: "levonorgestrel_ec",
      name: "左炔诺孕酮片（毓婷 / 金毓婷 · 紧急避孕药）",
      enName: "LEVONORGESTREL",
      aliases: ["左炔诺孕酮", "毓婷", "金毓婷", "紧急避孕药", "事后药", "levonorgestrel"],
      category: "妇产科事后紧急避孕药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "无保护性行为后 72 小时内越早服越有效；服药后 2 小时内若发生呕吐须立刻补服 1 片！不可作为常规避孕方式",
      ingredients: ["levonorgestrel_high"],
      ingredientLabels: ["左炔诺孕酮（1.5mg 高剂量单方孕激素）"],
      enzymes: ["CYP3A4"],
      classes: ["emergency_contraceptive", "progestin_drug", "cyp3a4_substrate"],
      tip: "常被忽视的避孕失败陷阱：近 4 周内若用过利福平、卡马西平或圣约翰草（强酶诱导剂），左炔诺孕酮浓度会暴跌 50% 以上导致避孕失败，须咨询医生加倍剂量或选宫内节育器！",
      source: "WHO 紧急避孕指南 & EMA Levonorgestrel CYP3A4 Inducer Advisory"
    },

    // 9. 骨科、抗骨质疏松注射剂与肌松药（4 项）
    {
      id: "denosumab",
      name: "地舒单抗注射液（普罗力 · 每 6 个月 1 次抗骨松单抗）",
      enName: "DENOSUMAB",
      aliases: ["地舒单抗", "普罗力", "安加维", "denosumab", "prolia"],
      category: "骨科 / 内分泌长效抗骨质疏松单抗",
      isPatentWithWestern: false,
      timingSlot: "weekly_special",
      weeklyKind: "periodic_injection",
      timingNote: "【每 6 个月皮下注射 1 次 · 严禁逾期延迟！】停药或推迟超 7 个月极易引发「反跳性多发椎体骨折」；每次注射前须查血钙、维生素 D 与肾功，拔牙种牙前必告口腔科防颌骨坏死！",
      ingredients: ["denosumab"],
      ingredientLabels: ["地舒单抗（RANKL 单克隆抗体）"],
      enzymes: ["RANKL-OSTEOCLAST"],
      classes: ["antiresorptive_bone", "denosumab_drug", "teratogen_high"],
      tip: "FDA 2024 新增重度低钙血症黑框警告（尤其 CKD 4–5 期 eGFR < 30 老人）！与阿仑膦酸钠不同，地舒单抗绝不可自行停打，若停用必须序贯双膦酸盐封底防反跳骨折！",
      source: "FDA 2024 Prolia Boxed Warning (CKD Hypocalcemia) & 原发性骨质疏松症诊疗指南"
    },
    {
      id: "zoledronic_acid",
      name: "唑来膦酸注射液（密固达 · 每年 1 次静脉抗骨松）",
      enName: "ZOLEDRONIC ACID",
      aliases: ["唑来膦酸", "密固达", "骨松年针", "zoledronic", "reclast"],
      category: "骨科 / 内分泌年度静脉双膦酸盐",
      isPatentWithWestern: false,
      timingSlot: "weekly_special",
      weeklyKind: "periodic_injection",
      timingNote: "【每年静脉滴注 1 次】输液前须充分饮水 500mL 并核查 eGFR ≥ 35 及血钙正常；输液后 1–3 天常见一过性发热酸痛（可遵医嘱用对乙酰氨基酚）；有拔牙计划应先处理牙齿再输液",
      ingredients: ["zoledronic_acid"],
      ingredientLabels: ["唑来膦酸（第三代静脉双膦酸盐）"],
      enzymes: ["RENAL-CLEARANCE"],
      classes: ["antiresorptive_bone", "bisphosphonate", "teratogen_high"],
      tip: "肾功能红线：eGFR / CrCl < 35 mL/min 绝对禁用（可致急性肾小管坏死肾衰）！切勿与口服阿仑膦酸钠或地舒单抗重复使用。",
      source: "OpenFDA Reclast (Zoledronic Acid) Contraindications & 中国骨松指南"
    },
    {
      id: "calcitriol_vitd",
      name: "骨化三醇胶丸（罗盖全 · 活性维生素 D3）",
      enName: "CALCITRIOL",
      aliases: ["骨化三醇", "罗盖全", "盖三淳", "活性维生素D", "阿法骨化醇", "calcitriol"],
      category: "骨科 / 肾内科活性维生素 D 处方药",
      isPatentWithWestern: false,
      timingSlot: "breakfast",
      timingNote: "处方级活性维生素 D（非普通保健品维 D！），须定期抽血复查血钙与血磷防高钙血症及肾结石",
      ingredients: ["calcitriol"],
      ingredientLabels: ["骨化三醇（1,25-二羟维生素 D3 活性体）"],
      enzymes: ["VDR-CALCIUM"],
      classes: ["active_vitd"],
      tip: "窄高钙安全窗：与噻嗪类利尿剂（氢氯噻嗪/安博诺/珍菊降压片）和大剂量钙片同服极易引发高血钙、便秘多尿及肾钙化；合并地高辛时高血钙可诱发致命心律失常！",
      source: "NMPA 骨化三醇公开说明书 & KDIGO CKD-MBD Guideline"
    },
    {
      id: "eperisone_tizanidine",
      name: "替扎尼定 / 乙哌立松（凯莱通 / 妙纳 · 骨骼肌松弛药）",
      enName: "TIZANIDINE",
      aliases: ["替扎尼定", "凯莱通", "乙哌立松", "妙纳", "肌松药", "tizanidine", "eperisone"],
      category: "骨科 / 康复科中枢骨骼肌松弛药",
      isPatentWithWestern: false,
      timingSlot: "bedtime",
      timingNote: "服药易引起明显困倦、乏力与低血压，常安排晚间或睡前服（服后勿驾车）；替扎尼定严禁与强 CYP1A2 抑制剂同服",
      ingredients: ["muscle_relaxant"],
      ingredientLabels: ["盐酸替扎尼定（中枢 α2 激动）/ 盐酸乙哌立松"],
      enzymes: ["CYP1A2", "ALPHA2-CNS"],
      classes: ["muscle_relaxant_cyp1a2", "cns_depressant", "beers_muscle_relaxant"],
      tip: "常被忽视的休克级交互：替扎尼定与环丙/左氧氟沙星或氟伏沙明联用可使血药浓度暴涨 7–33 倍，引发严重低血压休克、心动过缓与昏迷！65 岁+长辈属 Beers 跌倒警戒。",
      source: "OpenFDA Zanaflex (Tizanidine) Contraindications & AGS Beers 2023"
    },

    // 10. 中国高频“含西药成分中成药”深度排雷库（6 项 — 补齐家庭高频 10 大含西药中成药）
    {
      id: "xinhuang_pian",
      name: "新癀片（含西药吲哚美辛 NSAID）",
      enName: "INDOMETHACIN",
      aliases: ["新癀片", "新黄片", "xinhuangpian"],
      category: "复方中成药（含强效西药 NSAID）",
      isPatentWithWestern: true,
      timingSlot: "breakfast",
      timingNote: "每片隐含强效西药吲哚美辛（消炎痛）6.8mg！须饭后服，严禁与布洛芬/阿司匹林/华法林/沙坦+利尿剂叠加！",
      ingredients: ["indomethacin"],
      ingredientLabels: ["吲哚美辛（强效西药 NSAID，6.8mg/片）", "九节茶/三七/人工牛黄/珍珠层粉"],
      enzymes: ["COX-1/COX-2"],
      classes: ["nsaid", "patent_tcm_western"],
      tip: "痛风与咽痛高频隐形坑：很多患者以为新癀片是纯清热中成药而叠加布洛芬或华法林，极易诱发胃出血、三联伤肾、锂中毒及孕 ≥20 周胎儿风险！",
      source: "NMPA 新癀片说明书修订公告 & 国家药典标准"
    },
    {
      id: "qiangli_pipa_lu",
      name: "强力枇杷露（含罂粟壳阿片类镇咳）",
      enName: "POPPY HUSK OPIOID",
      aliases: ["强力枇杷露", "枇杷露", "强力枇杷", "qianglipipalu"],
      category: "复方中成药（含阿片类罂粟壳）",
      isPatentWithWestern: true,
      timingSlot: "dinner",
      timingNote: "含罂粟壳（吗啡/可待因样生物碱），严禁长期过量服用防成瘾；儿童、孕妇、哺乳期妇女绝对禁用！",
      ingredients: ["poppy_husk_opioid"],
      ingredientLabels: ["罂粟壳（阿片类镇咳成分）", "枇杷叶/百部/白前/桑白皮/薄荷脑"],
      enzymes: ["MU-OPIOID-CNS"],
      classes: ["opioid_pediatric_risk", "cns_depressant", "pediatric_opioid_ban", "patent_tcm_western"],
      tip: "NMPA 明确修订禁忌：儿童、孕妇、哺乳期妇女禁用！与安定类安眠药、曲马多、普瑞巴林或饮酒叠加可致严重嗜睡与呼吸抑制，服后勿驾车。",
      source: "NMPA 关于修订强力枇杷制剂说明书的公告"
    },
    {
      id: "beijing_jiangya_0",
      name: "北京降压0号（复方利血平氨苯蝶啶片 · 四联西药）",
      enName: "HYDROCHLOROTHIAZIDE RESERPINE TRIAMTERENE",
      aliases: ["北京降压0号", "降压0号", "降压零号", "复方利血平氨苯蝶啶", "0号降压药", "jiangya0"],
      category: "复方降压药（含 4 种西药成分）",
      isPatentWithWestern: true,
      timingSlot: "breakfast",
      timingNote: "每片含氢氯噻嗪 + 氨苯蝶啶 + 利血平 + 双肼屈嗪四重西药！锁定早晨服，严禁与安博诺/珍菊降压片重复叠加！",
      ingredients: ["hydrochlorothiazide", "triamterene", "reserpine", "dihydralazine"],
      ingredientLabels: ["氢氯噻嗪（12.5mg）", "氨苯蝶啶（保钾利尿，12.5mg）", "利血平（0.1mg）", "硫酸双肼屈嗪（12.5mg）"],
      enzymes: ["VMAT2-CNS", "Renal-NCC/ENaC"],
      classes: ["diuretic", "k_sparing_diuretic", "antihypertensive", "reserpine_drug", "central_alpha_elderly"],
      tip: "老年降压高频隐雷：同时含排钾和保钾利尿剂，叠加安博诺/珍菊致氢氯噻嗪重复，叠加沙坦/螺内酯/低钠盐防高血钾；所含利血平可诱发情绪抑郁、胃溃疡出血与体位低血压！",
      source: "NMPA 复方利血平氨苯蝶啶片说明书 & AGS Beers 2023"
    },
    {
      id: "zhongganling",
      name: "重感灵片（含西药安乃近 + 氯苯那敏）",
      enName: "METAMIZOLE CHLORPHENIRAMINE",
      aliases: ["重感灵", "重感灵片", "重感灵胶囊", "zhongganling"],
      category: "复方中成药（含安乃近与氯苯那敏）",
      isPatentWithWestern: true,
      timingSlot: "breakfast",
      timingNote: "每片隐含西药安乃近（30mg）与氯苯那敏！严禁与 999感冒灵/维C银翘片叠加，儿童/孕妇/哺乳期严禁使用！",
      ingredients: ["metamizole", "chlorpheniramine"],
      ingredientLabels: ["安乃近（吡唑酮类解热镇痛西药）", "马来酸氯苯那敏", "毛冬青/葛根/马鞭草"],
      enzymes: ["BONE-MARROW-WBC"],
      classes: ["otc_cold", "first_gen_antihistamine", "agranulocytosis_risk", "metamizole_drug", "patent_tcm_western"],
      tip: "NMPA 重点警示风险成分：安乃近（已在欧美多国退市并被我国严格限用）可诱发致命粒细胞缺乏症、重度药疹与过敏性休克！服后若高热咽痛立刻查血常规。",
      source: "NMPA 关于注销/修订安乃近及相关复方制剂警示公告"
    },
    {
      id: "xiaoer_anfen",
      name: "小儿氨酚黄那敏颗粒（儿童复方 · 含对乙酰氨基酚 + 氯苯那敏）",
      enName: "PEDIATRIC ACETAMINOPHEN CHLORPHENIRAMINE",
      aliases: ["小儿氨酚黄那敏", "小快克", "护彤", "优卡丹", "小儿感冒颗粒", "xiaoeranfen"],
      category: "儿童复方西药感冒药（APAP 重复重灾区）",
      isPatentWithWestern: false,
      apapDailyMg: 375,
      apapUnitNote: "每袋含对乙酰氨基酚 125mg（常规3袋/日≈375mg）+ 氯苯那敏 0.5mg",
      timingSlot: "breakfast",
      timingNote: "【严禁与泰诺林退烧滴剂/999感冒灵/其他退烧药叠加！】儿童发热首选单一成分对乙酰氨基酚或布洛芬按体重给药，1 岁以下禁用",
      ingredients: ["acetaminophen", "chlorpheniramine"],
      ingredientLabels: ["对乙酰氨基酚（125mg/袋）", "马来酸氯苯那敏（0.5mg/袋）", "人工牛黄"],
      enzymes: ["CYP2E1"],
      classes: ["otc_cold", "first_gen_antihistamine"],
      tip: "我国儿童急性药物性肝损头号家庭诱因：家长常在喂了小儿氨酚黄那敏后又喂泰诺林退烧，导致对乙酰氨基酚严重翻倍过量！儿科指南不推荐给低龄儿童常规使用复方感冒药。",
      source: "NMPA 儿童复方感冒药安全提示 & 中国儿童普通感冒规范诊治共识"
    },
    {
      id: "niuhuang_jiedu",
      name: "牛黄解毒片（含雄黄硫化砷 · 严禁久服过量）",
      enName: "REALGAR ARSENIC TCM",
      aliases: ["牛黄解毒片", "牛黄解毒丸", "牛黄解毒胶囊", "niuhuangjiedu"],
      category: "含毒性饮片中成药（含雄黄 · 硫化砷）",
      isPatentWithWestern: true,
      timingSlot: "breakfast",
      timingNote: "【仅限短期小剂量对症（常规 ≤3–5 天）】严禁当“日常降火保健品”长期吃或超量服！孕妇、哺乳期妇女及婴幼儿绝对禁用",
      ingredients: ["realgar_arsenic"],
      ingredientLabels: ["雄黄（主要成分二硫化二砷，约 50mg/片）", "大黄/黄芩/石膏/冰片/人工牛黄"],
      enzymes: ["ARSENIC-ACCUMULATION"],
      classes: ["arsenic_tcm", "teratogen_high", "patent_tcm_western"],
      tip: "NMPA 专门发布说明书修订与黑框警示：长期过量服用可致慢性砷中毒（皮肤色素沉着角化、肝肾损害与周围神经病变）；忌与硫酸亚铁等铁剂及硝酸盐同服！",
      source: "NMPA 关于修订牛黄解毒制剂说明书的公告（2019）"
    }
  ],

  // ==================== 3. 活性成分重复叠加规则 ====================
  duplicateIngredientRules: {
    acetaminophen: {
      severity: "high",
      title: "隐含成分重复：叠加摄入「对乙酰氨基酚」，急性肝损伤高危！",
      plainSummary: "您选中的多种药物均含西药“对乙酰氨基酚”（包括复方中成药），叠加服用极易突破每日安全上限，诱发严重急性肝损伤。",
      mechanism: "超量对乙酰氨基酚经 CYP2E1 生成的毒性代谢物 NAPQI 耗竭肝脏谷胱甘肽储备致肝细胞坏死（国内 OTC 建议成人 ≤2g/日，FDA 上限 4g/日）。",
      doctorQuestions: [
        "“医生/药师，这几种感冒/退烧药里都含对乙酰氨基酚，我应该只保留哪一种？”",
        "“退烧不理想时安全间隔与物理降温怎么处理？”"
      ],
      source: "NMPA 复方感冒药说明书 & OpenFDA Acetaminophen Liver Injury Warning"
    },
    chlorpheniramine: {
      severity: "medium",
      title: "隐含成分重复：叠加「马来酸氯苯那敏」，显著加重嗜睡与跌倒风险",
      plainSummary: "多种复方感冒药均含氯苯那敏，叠加服用会引起剧烈犯困、头晕、口干或排尿困难，期间严禁驾车。",
      mechanism: "第一代 H1 受体拮抗剂易透过血脑屏障致中枢镇静与强抗胆碱副作用。",
      doctorQuestions: ["“这几种感冒药都含氯苯那敏，能否精简为单一方案？”"],
      source: "NMPA 含氯苯那敏复方说明书"
    },
    hydrochlorothiazide: {
      severity: "high",
      title: "隐含成分重复：叠加利尿剂「氢氯噻嗪」，防低钾血症与血压骤降",
      plainSummary: "珍菊降压片、安博诺等均含西药氢氯噻嗪，重复使用极易导致低血钾、直立性低血压跌倒及痛风诱发。",
      mechanism: "重复抑制肾远曲小管钠氯重吸收，加重电解质紊乱与高尿酸。",
      doctorQuestions: ["“医生，降压药里重复含有氢氯噻嗪，请帮我精简调整并复查血钾。”"],
      source: "NMPA 珍菊降压片通报 & 中国高血压指南"
    },
    sulfonylurea: {
      severity: "high",
      title: "高危成分重复：叠加「磺脲类降糖药」，严重低血糖昏迷风险！",
      plainSummary: "消渴丸内含强效西药格列本脲！与格列美脲/格列齐特叠加极易引发危及生命的严重低血糖！",
      mechanism: "同类强效促胰岛素分泌叠加大幅拉长低血糖持续时间。",
      doctorQuestions: ["“医生，消渴丸含格列本脲和我另一款降糖药重复了，请帮我安全调整。”"],
      source: "NMPA 消渴丸说明书 & 中国2型糖尿病防治指南"
    }
  },

  // ==================== 4. 44 条全科 + 心血管代谢新药 + 肿瘤 / 移植 / 窄窗高危规则 ====================
  ddiRules: [
    // --- V3.0 新增 8 条肿瘤/移植/风湿/抗凝高阶药学规则 ---
    {
      id: "ddi_egfr_ppi_ph",
      severity: "high",
      match: { allClasses: ["oncology_ph_sensitive", "ppi_any"] },
      title: "肿瘤靶向药失效高危：吉非替尼/厄洛替尼 + 奥美拉唑/泮托拉唑等护胃药（胃 pH 降吸收！）",
      plainSummary: "吃一代肺癌靶向药（吉非替尼/厄洛替尼）千万别随便配拉唑类护胃药！拉唑升高胃内 pH 会让靶向药溶解吸收暴跌 40%–50%+，直接影响抗肿瘤疗效！",
      mechanism: "吉非替尼与厄洛替尼呈弱碱性、强胃酸依赖溶解，PPI 持续抑酸使胃 pH > 5 后生物利用度骤降（注：三代奥希替尼不受胃 pH 显著影响）。",
      doctorQuestions: [
        "“医生，我在吃吉非替尼/厄洛替尼同时反酸，因为拉唑类会影响靶向吸收，能否请您评估改用错开时间服用的 H2 受体拮抗剂或抗酸方案？”"
      ],
      source: "OpenFDA Gefitinib & Erlotinib Acid-Reducing Agent Warning · NCCN Guideline"
    },
    {
      id: "ddi_tamoxifen_cyp2d6",
      severity: "high",
      match: { allClasses: ["cyp2d6_prodrug_tamoxifen", "strong_cyp2d6_inhibitor"] },
      title: "抗癌防复发削弱预警：他莫昔芬 + 氟西汀/帕罗西汀（强 CYP2D6 抑制型抗抑郁药）",
      plainSummary: "乳腺癌术后吃他莫昔芬期间，如果因情绪或潮热合用氟西汀、帕罗西汀，会阻断他莫昔芬在体内转化为活性抗癌成分，削弱预防复发保护！",
      mechanism: "他莫昔芬须经肝脏 CYP2D6 代谢生成核心活性产物 Endoxifen；氟西汀与帕罗西汀为强效 CYP2D6 抑制剂（临床如需抗抑郁/改善潮热常由医生评估换用文拉法辛等极弱 CYP2D6 抑制剂）。",
      doctorQuestions: [
        "“医生，我在吃他莫昔芬同时情绪/睡眠不好，能否换用对 CYP2D6 影响极小的情绪调节替代方案？”"
      ],
      source: "CPIC CYP2D6-Tamoxifen Clinical Guideline & OpenFDA Label"
    },
    {
      id: "ddi_colchicine_fatal",
      severity: "high",
      match: { anyPair: [["colchicine_drug", "strong_cyp3a4_inhibitor"], ["colchicine_drug", "pgp_inhibitor"], ["colchicine_drug", "cni_transplant"]] },
      title: "FDA 黑框致死级禁忌：秋水仙碱 + 克拉霉素 / 他克莫司 / 环孢素 / 胺碘酮！",
      plainSummary: "绝对红线！痛风吃秋水仙碱期间合并克拉霉素或环孢素/他克莫司，会导致秋水仙碱在体内严重蓄积中毒，可能引发致命性全血细胞骤降与多器官衰竭！",
      mechanism: "强效双重抑制 CYP3A4 与 P-gp 清除通路，使窄治疗窗秋水仙碱血浆暴露量飙升 200%–300%+（FDA 已有明确致死病例通报）。",
      doctorQuestions: [
        "“医生，我痛风发作需用药，但同时在用克拉霉素/他克莫司/胺碘酮，请务必停避秋水仙碱并改用安全抗炎止痛方案！”"
      ],
      source: "OpenFDA Colchicine Boxed Fatal Toxicity Warning"
    },
    {
      id: "ddi_transplant_cyp_toxicity",
      severity: "high",
      match: { anyPair: [["cni_transplant", "strong_cyp3a4_inhibitor"], ["cni_transplant", "grapefruit"], ["cni_transplant", "nsaid"]] },
      title: "器官移植毒性红线：他克莫司 / 环孢素 + 克拉霉素 / 西柚汁 / 布洛芬类止痛药",
      plainSummary: "移植术后抗排异药治疗窗极窄！克拉霉素或西柚汁会让药浓度暴涨诱发急性肾毒与震颤抽搐；叠加布洛芬等 NSAIDs 更是直接雪上加霜伤肾！",
      mechanism: "强效抑制 CYP3A4/P-gp 使钙调磷酸酶抑制剂谷浓度飙升，或与 NSAIDs 协同收缩肾入球小动脉引发急性肾损伤。",
      doctorQuestions: [
        "“医生，我是移植术后服他克莫司/环孢素人群，近期合并用药或感染抗菌时，请帮我选不影响血药浓度的替代药并安排复查谷浓度！”"
      ],
      source: "OpenFDA Tacrolimus Boxed Warning & KDIGO Transplant Guideline"
    },
    {
      id: "ddi_doac_dup_bleeding",
      severity: "high",
      match: { anyPair: [["anticoagulant_doac", "anticoagulant"], ["anticoagulant_doac", "strong_cyp3a4_inhibitor"], ["anticoagulant_doac", "nsaid"], ["anticoagulant_doac", "blood_activating_herb"]] },
      title: "严重出血高危：利伐沙班（DOAC）+ 华法林 / 克拉霉素 / 布洛芬 / 活血中药",
      plainSummary: "利伐沙班严禁与华法林重复抗凝！同时合并克拉霉素、布洛芬或丹参三七等活血品，会成倍增加消化道与颅内大出血风险！",
      mechanism: "重复抗凝或强抑制 CYP3A4/P-gp 致利伐沙班暴露量显著升高，或与 NSAIDs/活血中药产生抗栓出血协同。",
      doctorQuestions: [
        "“医生，我在吃利伐沙班抗凝，联用这些抗菌药/止痛药/活血品出血风险很高，请帮我核对精简方案！”"
      ],
      source: "OpenFDA Rivaroxaban (Xarelto) Drug Interactions"
    },
    {
      id: "ddi_mtx_nsaid_toxicity",
      severity: "high",
      match: { allClasses: ["mtx_weekly", "nsaid"] },
      title: "免疫药蓄积警惕：甲氨蝶呤 + 布洛芬 / 双氯芬酸等 NSAIDs",
      plainSummary: "布洛芬、双氯芬酸等止痛药可能减慢肾脏排出甲氨蝶呤，尤其是大剂量或肾功能偏低老人联用时，易增加口腔溃疡、肝损与白细胞下降风险！",
      mechanism: "NSAIDs 抑制肾近曲小管有机阴离子转运体（OAT）并减少肾血流量，延长甲氨蝶呤血浆半衰期。",
      doctorQuestions: [
        "“医生，我每周吃一次甲氨蝶呤，关节痛时配布洛芬/扶他林需要注意什么，需不需要更勤复查血常规和肝肾功？”"
      ],
      source: "OpenFDA Methotrexate Drug Interactions & ACR RA Guideline"
    },
    {
      id: "ddi_steroid_nsaid_gi",
      severity: "medium",
      match: { anyPair: [["steroid_oral", "nsaid"], ["steroid_oral", "antiplatelet"]] },
      title: "胃溃疡出血叠加警惕：口服激素（泼尼松/美卓乐）+ 布洛芬 / 阿司匹林",
      plainSummary: "口服激素叠加布洛芬或阿司匹林，会让消化道溃疡和胃出血风险翻数倍！如确需联用，医生通常会评估同时加用护胃药。",
      mechanism: "糖皮质激素抑制胃黏膜修复并减少黏液分泌，与 NSAIDs/阿司匹林抑制 COX-1 产生显著胃黏膜损伤协同。",
      doctorQuestions: [
        "“医生，我同时在吃激素和阿司匹林/止痛药，是否需要您评估加用护胃药保护胃黏膜？”"
      ],
      source: "ACG 消化道溃疡出血预防指南"
    },
    {
      id: "ddi_inducer_specialty_failure",
      severity: "high",
      match: {
        anyPair: [
          ["strong_cyp_inducer", "anticoagulant"],
          ["strong_cyp_inducer", "anticoagulant_doac"],
          ["strong_cyp_inducer", "hormonal_contraceptive"],
          ["strong_cyp_inducer", "cyp3a4_substrate"],
          ["strong_cyp_inducer", "cni_transplant"],
          ["strong_cyp_inducer", "oncology_osimertinib"],
          ["strong_cyp_inducer", "oncology_ph_sensitive"]
        ]
      },
      title: "强酶诱导疗效暴跌红线：卡马西平 / 圣约翰草 + 抗癌靶向药 / 移植药 / 抗凝药 / 避孕药 / 他汀",
      plainSummary: "卡马西平和圣约翰草会强力加速多种救命药代谢排出！可能导致奥希替尼抗癌失效、移植他克莫司急性排异、华法林/利伐沙班长血栓或避孕失败！",
      mechanism: "激活核受体 PXR/CAR 强效诱导 CYP3A4、CYP2C9 与 P-gp 表达，可令奥希替尼/他克莫司等血药浓度骤降 60%–80%！",
      doctorQuestions: [
        "“医生，卡马西平/圣约翰草会严重削弱我另一款核心药的疗效，能否评估换用非酶诱导替代方案（如左乙拉西坦等）？”"
      ],
      source: "OpenFDA Carbamazepine, Osimertinib, Tacrolimus & NIH NCCIH"
    },

    // --- 保留并精炼原有 26 条经典全科与中西药高危规则 ---
    {
      id: "ddi_nitrate_pde5i",
      severity: "high",
      match: { allClasses: ["nitrate", "pde5i"] },
      title: "绝对禁忌预警：硝酸酯类 + 西地那非/他达拉非，可致致命性低血压！",
      plainSummary: "两类药绝对严禁联用！协同导致血管急剧扩张、血压断崖暴跌、休克甚至心梗。",
      mechanism: "硝酸酯升高 cGMP + PDE5 抑制剂阻断 cGMP 降解，强协同引发难治休克低血压。",
      doctorQuestions: ["“医生，我在吃硝酸酯类心脏药，日常有哪些绝对避开的药物？”"],
      source: "OpenFDA Sildenafil & Nitroglycerin Contraindications"
    },
    {
      id: "ddi_triple_whammy",
      severity: "high",
      match: { allClasses: ["raas", "diuretic", "nsaid"] },
      title: "临床高危“三联伤肾”（Triple Whammy）：普利/沙坦 + 利尿剂 + 布洛芬类止痛药",
      plainSummary: "三类药同时联用从三个方向切断肾血流代偿，极易诱发急性肾损伤（AKI）！",
      mechanism: "NSAIDs 缩入球 + ACEI/ARB 扩出球 + 利尿剂减容致肾小球滤过压骤降。",
      doctorQuestions: ["“医生，吃沙坦和利尿药期间止痛退烧是不是要避开布洛芬？近期需复查肾功吗？”"],
      source: "BMJ Clinical Evidence & KDIGO AKI Guideline"
    },
    {
      id: "ddi_clopidogrel_omeprazole",
      severity: "high",
      match: { allClasses: ["cyp2c19_prodrug", "ppi_strong_cyp2c19"] },
      title: "药效削弱高危：氯吡格雷 + 奥美拉唑 / 艾司奥美拉唑",
      plainSummary: "奥美拉唑卡住氯吡格雷激活开关，显著削弱抗栓疗效、增加支架内血栓风险。",
      mechanism: "奥美拉唑强抑制 CYP2C19，降低氯吡格雷活性代谢物生成。",
      doctorQuestions: ["“医生，吃氯吡格雷护胃，是否建议换为影响更小的泮托拉唑或雷贝拉唑？”"],
      source: "OpenFDA Clopidogrel Drug Interaction Warning"
    },
    {
      id: "ddi_statin_clarithromycin",
      severity: "high",
      match: { allClasses: ["statin_3a4", "strong_cyp3a4_inhibitor"] },
      title: "高危肌毒性预警：经 CYP3A4 代谢他汀（辛伐/阿托伐他汀）+ 克拉霉素 / 红霉素",
      plainSummary: "克拉霉素阻断他汀代谢排出，导致药物蓄积，极易诱发横纹肌溶解与急性肾衰！",
      mechanism: "强抑制 CYP3A4 与 OATP1B1 使辛伐他汀（明确配伍禁忌）与阿托伐他汀暴露量剧增。",
      doctorQuestions: ["“医生，吃克拉霉素抗菌期间，他汀是否需要您评估暂停或换其他抗菌药？”"],
      source: "OpenFDA Simvastatin & Atorvastatin Label"
    },
    {
      id: "ddi_digoxin_diuretic",
      severity: "high",
      match: { allClasses: ["digoxin_drug", "diuretic"] },
      title: "致命心律失常高危：地高辛 + 排钾利尿剂（氢氯噻嗪/呋塞米/珍菊降压片）",
      plainSummary: "排钾利尿剂导致的低血钾会让心脏对地高辛极其敏感，极易突发致命洋地黄中毒！",
      mechanism: "低钾减少对心肌 Na⁺/K⁺-ATP 酶竞争，放大地高辛毒性。",
      doctorQuestions: ["“医生，同时吃地高辛和排钾利尿剂，多久复查血钾和地高辛血药浓度？”"],
      source: "OpenFDA Digoxin Label"
    },
    {
      id: "ddi_digoxin_pgp",
      severity: "high",
      match: { allClasses: ["digoxin_drug", "pgp_inhibitor"] },
      title: "洋地黄中毒高危：地高辛 + 克拉霉素 / 胺碘酮 / 环孢素",
      plainSummary: "阻碍地高辛外排导致血药浓度翻倍飙升，引发恶心呕吐、黄绿视及严重心律失常！",
      mechanism: "强抑制 P-gp 外排转运使地高辛浓度升高 70%–100%+。",
      doctorQuestions: ["“医生，地高辛联用上述药物是否需提前减量并复查血药浓度？”"],
      source: "OpenFDA Digoxin & Amiodarone Labels"
    },
    {
      id: "ddi_qt_prolongation",
      severity: "high",
      match: { sameClassCount: { cls: "qt_prolonging", min: 2 } },
      title: "心脏电生理高危：联用多种「QT 间期延长」药物（胺碘酮/奥希替尼/阿奇霉素/左氧氟沙星/克拉霉素）",
      plainSummary: "叠加延长心肌 QT 间期，显著升高“尖端扭转型室性心动过速”等危险心律失常风险！",
      mechanism: "叠加抑制心肌 hERG 钾通道延缓复极，高龄、女性及低钾低镁者风险尤高。",
      doctorQuestions: ["“医生，这两款药都有 QT 延长风险，合用前是否需换药或复查心电图 QTc？”"],
      source: "CredibleMeds QT Drug Lists & OpenFDA Labeling"
    },
    {
      id: "ddi_serotonin_syndrome",
      severity: "high",
      match: { anyPair: [["ssri", "dextromethorphan_drug"], ["ssri", "strong_cyp_inducer"]] },
      title: "中枢高危预警：SSRI 抗抑郁药 + 含右美沙芬感冒药（泰诺等）/ 圣约翰草",
      plainSummary: "吃抗抑郁药期间感冒千万别随手买含右美沙芬的止咳药/泰诺！可能诱发凶险「5-羟色胺综合征」（高热、颤抖、心慌烦躁）！",
      mechanism: "叠加增强中枢 5-HT 活性，且氟西汀/帕罗西汀强抑 CYP2D6 放大右美沙芬中枢毒性。",
      doctorQuestions: ["“医生/药师，吃抗抑郁药期间感冒咳嗽，有哪些不含右美沙芬的安全替代药？”"],
      source: "OpenFDA SSRI & Dextromethorphan Serotonin Syndrome Warning"
    },
    {
      id: "ddi_allopurinol_aza",
      severity: "high",
      match: { allClasses: ["xo_inhibitor", "thiopurine"] },
      title: "致命骨髓抑制红线：别嘌醇 + 硫唑嘌呤",
      plainSummary: "严禁未经医生大幅减量直接合用！别嘌醇阻断硫唑嘌呤失活，极易致致命白细胞骤降与骨髓抑制！",
      mechanism: "抑制黄嘌呤氧化酶（XO）致 6-MP 严重蓄积。",
      doctorQuestions: ["“医生，我在吃硫唑嘌呤且要降尿酸，请评估替代降尿酸方案或严格减量！”"],
      source: "OpenFDA Azathioprine & Allopurinol Boxed Warning"
    },
    {
      id: "ddi_warfarin_bleeding_nsaid",
      severity: "high",
      match: { anyPair: [["anticoagulant", "nsaid"], ["anticoagulant", "antiplatelet"]] },
      title: "严重出血高危：华法林 + 阿司匹林 / 布洛芬类止痛药",
      plainSummary: "抗凝叠加抗血小板或止痛药成倍增加消化道与脑出血风险，非医生严密评估切勿联用。",
      mechanism: "抗凝+抗栓/损胃黏膜协同及 CYP2C9 竞争。",
      doctorQuestions: ["“医生，吃华法林遇到发烧关节痛能安全用什么药？要提前查 INR 吗？”"],
      source: "OpenFDA Warfarin Bleeding Risk Warning"
    },
    {
      id: "ddi_warfarin_cyp_inhibitor",
      severity: "high",
      match: { anyPair: [["anticoagulant", "strong_cyp3a4_inhibitor"], ["anticoagulant", "cyp2c9_inhibitor"], ["anticoagulant", "amiodarone_drug"]] },
      title: "抗凝失控预警：华法林 + 甲硝唑 / 克拉霉素 / 胺碘酮",
      plainSummary: "明显减慢华法林清除，使 INR 短时间内飙升超标，极易引发严重出血！",
      mechanism: "强抑制 S-华法林 CYP2C9 / CYP3A4 代谢通路。",
      doctorQuestions: ["“医生，合用上述药物期间需要隔几天复查 INR 以及如何预调华法林剂量？”"],
      source: "OpenFDA Warfarin Drug Interactions"
    },
    {
      id: "ddi_herb_bleeding",
      severity: "high",
      match: { anyPair: [["blood_activating_herb", "anticoagulant"], ["blood_activating_herb", "antiplatelet"]] },
      title: "中西药出血叠加预警：丹参 / 银杏叶 / 三七粉 + 华法林 / 阿司匹林 / 氯吡格雷",
      plainSummary: "活血化瘀中药叠加西药抗凝/抗血小板药，极易引发瘀青、牙龈出血甚至内出血！",
      mechanism: "丹参酮与银杏内酯抑制血小板聚集并可干扰 CYP2C9 致 INR 波动升高。",
      doctorQuestions: ["“医生，在吃抗凝/抗血小板西药同时在吃丹参/三七粉，是否应尽快停用保健活血品？”"],
      source: "中西药合理联用专家共识 & NIH NCCIH"
    },
    {
      id: "ddi_disulfiram_alcohol",
      severity: "high",
      match: { allClasses: ["disulfiram_risk", "alcohol"] },
      title: "急救级警戒：头孢类 / 甲硝唑 + 酒精（或含乙醇藿香正气水）",
      plainSummary: "可引发凶险“双硫仑样反应”！面红心慌、呼吸困难甚至休克；务必注意藿香正气水含高度酒精！",
      mechanism: "抑制乙醛脱氢酶致乙醛蓄积中毒；停药后至少 7 天严禁接触酒精。",
      doctorQuestions: ["“医生/药师，我吃的抗菌药停药后要严格禁酒和避开藿香正气水多少天？”"],
      source: "国家卫健委合理用药指南 & NMPA 说明书"
    },
    {
      id: "ddi_apap_alcohol",
      severity: "high",
      match: { allIngredients: ["acetaminophen", "ethanol"] },
      title: "肝损伤高危预警：含对乙酰氨基酚药物 + 饮酒（或含酒精藿香正气水）",
      plainSummary: "喝酒或喝传统藿香正气水同时吃含对乙酰氨基酚的感冒退烧药，会成倍放大肝脏毒性！",
      mechanism: "乙醇诱导 CYP2E1 加速生成毒性代谢物 NAPQI 并耗竭谷胱甘肽。",
      doctorQuestions: ["“医生，服感冒药前后不小心接触过酒精，需要观察哪些肝损信号？”"],
      source: "OpenFDA Acetaminophen Alcohol Warning"
    },
    {
      id: "ddi_cns_respiratory",
      severity: "high",
      match: { sameClassCount: { cls: "cns_depressant", min: 2 } },
      title: "中枢与呼吸抑制高危：安眠药（安定类）+ 饮酒 / 含阿片复方甘草片 / 藿香正气水",
      plainSummary: "叠加严重加重嗜睡、意识模糊、夜间跌倒甚至危及生命的呼吸抑制！",
      mechanism: "GABA-A 与阿片/酒精协同抑制中枢呼吸驱动（FDA 黑框警告）。",
      doctorQuestions: ["“医生，吃助眠药期间咳嗽，有哪些不含阿片和酒精的安全止咳选择？”"],
      source: "OpenFDA Benzodiazepine & Opioid Boxed Warning"
    },
    {
      id: "ddi_nsaid_duplicate",
      severity: "high",
      match: { sameClassCount: { cls: "nsaid", min: 2 } },
      title: "同类药物重复：同时联用多种 NSAIDs 止痛药（如布洛芬 + 双氯芬酸/塞来昔布）",
      plainSummary: "同类叠加不增加镇痛上限，但胃出血、肾损与心血管风险成倍飙升。",
      mechanism: "重复抑制 COX-1/COX-2 破坏胃黏膜与肾血流前列腺素保护。",
      doctorQuestions: ["“医生，这两种止痛药同类，我是不是只需要保留其中一种？”"],
      source: "OpenFDA NSAID Medication Guide"
    },
    {
      id: "ddi_licorice_bp_diuretic",
      severity: "medium",
      match: { anyPair: [["licorice_drug", "antihypertensive"], ["licorice_drug", "diuretic"]] },
      title: "血压反弹与低钾提示：复方甘草片 + 降压药 / 排钾利尿剂",
      plainSummary: "甘草成分易引起水钠潴留、血压反弹与低血钾乏力，高血压或服利尿剂人群建议避开。",
      mechanism: "甘草次酸抑制 11β-HSD2 诱发假性醛固酮增多症。",
      doctorQuestions: ["“医生，高血压/服利尿剂期间咳嗽，是否建议改用不含甘草的止咳药？”"],
      source: "NMPA 复方甘草片说明书"
    },
    {
      id: "ddi_amlodipine_simvastatin",
      severity: "medium",
      match: { allClasses: ["amlodipine_drug", "simvastatin_special"] },
      title: "剂量封顶提示：氨氯地平 + 辛伐他汀（辛伐他汀日剂量不超 20mg）",
      plainSummary: "氨氯地平减慢辛伐他汀代谢，FDA 明确规定合用时辛伐他汀日剂量一般不超过 20mg 防肌痛。",
      mechanism: "中度抑制 CYP3A4 使辛伐他汀酸暴露量升高约 1.6 倍。",
      doctorQuestions: ["“医生，合用氨氯地平与辛伐他汀，请帮核对辛伐他汀剂量是否在 20mg 以内？”"],
      source: "FDA Drug Safety Communication: Simvastatin Dose Limitation"
    },
    {
      id: "ddi_raas_spironolactone",
      severity: "medium",
      match: { allClasses: ["raas", "k_sparing_diuretic"] },
      title: "高钾血症警惕：普利/沙坦类降压药 + 螺内酯",
      plainSummary: "两类药均留钾，如为心衰规范联用须定期抽血查血钾并避免高钾低钠盐。",
      mechanism: "双重抑制 RAAS 排钾通路。",
      doctorQuestions: ["“医生，沙坦/普利联用螺内酯期间需多久复查血钾与肌酐？”"],
      source: "OpenFDA Spironolactone & ARB Label"
    },
    {
      id: "ddi_aspirin_ibuprofen",
      severity: "medium",
      match: { allIngredients: ["aspirin", "ibuprofen"] },
      title: "药效拮抗与胃刺激提示：小剂量阿司匹林 + 布洛芬",
      plainSummary: "布洛芬抢占血小板 COX-1 结合位点，削弱阿司匹林护心作用并叠加胃出血风险。",
      mechanism: "可逆竞争 COX-1 通道阻碍阿司匹林不可逆乙酰化。",
      doctorQuestions: ["“医生，长期吃阿司匹林护心，发烧止痛时是不是应尽量避开布洛芬？”"],
      source: "FDA Concomitant Use of Ibuprofen and Aspirin"
    },
    {
      id: "ddi_grapefruit_cyp3a4",
      severity: "medium",
      match: { allClasses: ["cyp3a4_substrate", "grapefruit"] },
      title: "药-食禁忌提示：他汀类 / 硝苯地平 / 靶向药 + 西柚（葡萄柚）",
      plainSummary: "西柚让药物血药浓度异常飙升，诱发低血压、严重肌痛或靶向毒副反应。",
      mechanism: "呋喃香豆素不可逆抑制肠道 CYP3A4 长达 24–72 小时。",
      doctorQuestions: ["“药师，服这款药期间是不是要全程避开西柚、青柚和西柚汁？”"],
      source: "FDA Drug-Food Interaction Guidance"
    },
    {
      id: "ddi_levothyroxine_cation",
      severity: "medium",
      match: { anyPair: [["thyroid", "polyvalent_cation"], ["bisphosphonate", "polyvalent_cation"]] },
      title: "吸收大减提示：优甲乐 / 阿仑膦酸钠 + 钙片 / 铁剂 / 达喜",
      plainSummary: "切忌同服！金属阳离子会在胃里“抱团”导致优甲乐或骨松药吸收大减，必须错开 ≥4 小时（排班器已为您自动错开）！",
      mechanism: "Ca²⁺/Fe²⁺/Al³⁺/Mg²⁺ 与左甲状腺素/双膦酸盐形成难吸收螯合物。",
      doctorQuestions: ["“医生，我把优甲乐/福善美放清晨空腹单服，钙片铁剂移到午饭后间隔 ≥4 小时，这样合理吗？”"],
      source: "NMPA 说明书 & ATA / 骨质疏松指南"
    },
    {
      id: "ddi_fq_cation",
      severity: "medium",
      match: { allClasses: ["fluoroquinolone", "polyvalent_cation"] },
      title: "抗菌药失效风险：左氧氟沙星/莫西沙星 + 钙片 / 铁剂 / 铝碳酸镁",
      plainSummary: "同服会大幅削弱消炎抗菌药吸收致感染迁延，须错开 ≥2 小时（排班器已自动错开）！",
      mechanism: "金属阳离子与氟喹诺酮发生稳定螯合阻碍吸收。",
      doctorQuestions: ["“药师，吃左氧氟沙星期间钙片/达喜错开 2–4 小时吃可以吗？”"],
      source: "OpenFDA Levofloxacin Drug Interactions"
    },
    {
      id: "ddi_su_alcohol",
      severity: "medium",
      match: { allClasses: ["sulfonylurea", "alcohol"] },
      title: "隐匿低血糖警惕：消渴丸 / 格列美脲等磺脲类 + 饮酒",
      plainSummary: "服磺脲类期间饮酒极易掩盖和诱发严重夜间低血糖！",
      mechanism: "酒精抑制肝糖异生与促胰岛素分泌叠加。",
      doctorQuestions: ["“医生，吃磺脲类降糖药如何防范夜间隐匿低血糖？”"],
      source: "中国2型糖尿病防治指南"
    },
    {
      id: "ddi_benzo_antihistamine",
      severity: "medium",
      match: { allClasses: ["beers_benzo", "first_gen_antihistamine"] },
      title: "嗜睡与跌倒叠加：安眠药（安定类）+ 含氯苯那敏复方感冒药",
      plainSummary: "大幅加重头晕、宿醉感及夜间跌倒风险，驾车与长辈须严防。",
      mechanism: "GABA 镇静与中枢 H1/M 拮抗产生显著中枢抑制协同。",
      doctorQuestions: ["“药师，吃安眠药期间感冒，有没有不含氯苯那敏的白日安全对症药？”"],
      source: "AGS Beers Criteria 2023"
    },
    {
      id: "ddi_mtx_warning_solo",
      severity: "medium",
      match: { allClasses: ["mtx_weekly"] },
      title: "高危错服防线提醒：甲氨蝶呤（风湿免疫用药）须牢记【每周仅服一次】！",
      plainSummary: "安全核对提醒：用于类风湿关节炎或银屑病时，甲氨蝶呤每周只吃 1 天（固定每周某一天），切勿误当日常慢病药每天服用！",
      mechanism: "ISMP 国际高警示药品清单重点防控：每日误服甲氨蝶呤可在 1–2 周内引发致命性全血细胞减少、口腔坏死与肝衰竭。",
      doctorQuestions: ["“医生，请再帮我核对一次我的甲氨蝶呤每周具体是哪一天吃、次日叶酸怎么补？”"],
      source: "ISMP High-Alert Medication & NMPA 甲氨蝶呤安全警示"
    },
    // --- V5.0 新增 10 条心血管 / 代谢新药 / 抗真菌 / 抗结核高危规则（总计 44 条） ---
    {
      id: "ddi_arni_acei_angioedema",
      severity: "high",
      match: { allClasses: ["arni", "acei_only"] },
      title: "绝对禁忌红线：沙库巴曲缬沙坦（诺欣妥）+ 普利类（ACEI），致命血管性水肿高危！",
      plainSummary: "两药严禁同时服用！甚至换药期间也必须先停用普利类满 36 小时洗脱期，否则极易诱发危及生命的喉头/面部血管性水肿！",
      mechanism: "沙库巴曲抑制脑啡肽酶（NEP）与普利类抑制 ACE 双重阻断缓激肽降解，引发缓激肽暴增与急性气道水肿。",
      doctorQuestions: [
        "“医生，我清单里同时出现了诺欣妥和普利类降压药，是不是只需要保留其中一种，并且严格遵守 36 小时洗脱间隔？”"
      ],
      source: "OpenFDA Entresto Boxed Warning & ESC 心衰指南"
    },
    {
      id: "ddi_raas_duplicate",
      severity: "high",
      match: { sameClassCount: { cls: "raas", min: 2 } },
      title: "双重 RAAS 阻断禁忌：同时联用两种沙坦 / 普利 / 诺欣妥类药物！",
      plainSummary: "同类降压护心药重叠联用不会叠加获益，反而使高血钾、低血压晕厥与急性肾功能恶化风险成倍升高！",
      mechanism: "过度阻断肾素-血管紧张素系统导致出球小动脉过度扩张、肾小球滤过压骤降与醛固酮抑制性高钾。",
      doctorQuestions: [
        "“医生，我目前清单里似乎重叠了两种沙坦/普利/诺欣妥类药物，请帮我核对并精简为单一方案。”"
      ],
      source: "KDIGO 指南 & 中国高血压防治指南（严禁双重 RAAS 阻断）"
    },
    {
      id: "ddi_beta_verapamil_avblock",
      severity: "high",
      match: { allClasses: ["beta_blocker", "non_dhp_ccb"] },
      title: "严重心动过缓预警：美托洛尔（β 阻滞剂）+ 维拉帕米 / 地尔硫䓬",
      plainSummary: "两类药物都会显著减慢心跳和心脏传导，合用易引发严重心动过缓、头晕黑矇甚至高度房室传导阻滞与心衰加重！",
      mechanism: "β1 受体阻滞与心肌 L 型钙通道阻断协同抑制窦房结自律性及房室结传导。",
      doctorQuestions: [
        "“医生，美托洛尔和维拉帕米/地尔硫䓬同时吃会不会把心率压得过低？是否需要调整其中一种并查心电图？”"
      ],
      source: "ACC/AHA 心律失常与高血压用药安全共识"
    },
    {
      id: "ddi_azole_strong_cyp",
      severity: "high",
      match: {
        anyPair: [
          ["azole_antifungal", "anticoagulant"],
          ["azole_antifungal", "statin_3a4"],
          ["azole_antifungal", "oncology_osimertinib"],
          ["azole_antifungal", "transplant_cni"]
        ]
      },
      title: "强肝酶抑制高危：氟康唑 / 伏立康唑 + 华法林 / 他汀 / 奥希替尼 / 他克莫司",
      plainSummary: "唑类抗真菌药会强烈“锁死”肝脏代谢通道，短期合用即可令抗凝出血、横纹肌溶解或移植/靶向毒性急剧放大！",
      mechanism: "强效抑制 CYP3A4 与 CYP2C9，使底物药物 AUC 飙升 2–5 倍并叠加 QTc 延长。",
      doctorQuestions: [
        "“医生，我需要使用抗真菌药期间，目前在吃的华法林/他汀/靶向或移植药是否必须减量、暂停或严密监测浓度？”"
      ],
      source: "OpenFDA Fluconazole / Voriconazole Drug Interactions"
    },
    {
      id: "ddi_febuxostat_aza",
      severity: "high",
      match: { allClasses: ["febuxostat_drug", "thiopurine"] },
      title: "绝对致命禁忌：非布司他（优立通）+ 硫唑嘌呤（重度骨髓抑制）",
      plainSummary: "严禁联用！非布司他阻断硫唑嘌呤代谢清除，极易迅速引发致命性白细胞骤降、重度感染与全血细胞减少！",
      mechanism: "抑制黄嘌呤氧化酶（XO）导致 6-巯基嘌呤（6-MP）体内剧烈蓄积产生严重骨髓毒性。",
      doctorQuestions: [
        "“医生，我正在使用硫唑嘌呤，降尿酸方案是否绝对不能使用非布司他或别嘌醇？”"
      ],
      source: "OpenFDA Febuxostat Contraindications"
    },
    {
      id: "ddi_rifampin_wide_failure",
      severity: "high",
      match: {
        anyPair: [
          ["rifamycin", "anticoagulant"],
          ["rifamycin", "doac"],
          ["rifamycin", "oral_contraceptive"],
          ["rifamycin", "oncology_osimertinib"],
          ["rifamycin", "transplant_cni"],
          ["rifamycin", "statin_3a4"]
        ]
      },
      title: "全酶诱导失效高危：利福平可令抗凝 / 靶向 / 移植 / 避孕药血药浓度暴跌失效！",
      plainSummary: "利福平是临床最强肝酶诱导剂之一，联用会迅速加速上述关键救命药代谢清除，导致血栓复发、排异、抗癌失效或意外怀孕！",
      mechanism: "强效激活核受体 PXR，成倍诱导 CYP3A4 / CYP2C9 / P-gp 表达，底物暴露量常下降 60%–90%。",
      doctorQuestions: [
        "“医生，抗结核期间必须使用利福平，我同时在吃的抗凝/靶向/移植/避孕药需要如何调整方案或换用利福布汀？”"
      ],
      source: "WHO 结核病临床指南 & OpenFDA Rifampin Interactions"
    },
    {
      id: "ddi_sglt2_diuretic_dehydration",
      severity: "medium",
      match: { allClasses: ["sglt2i", "diuretic"] },
      title: "容量不足与低血压提示：达格列净 / 恩格列净（SGLT2i）+ 利尿剂",
      plainSummary: "两者均具利尿排水作用，叠加后（尤其 65 岁+长辈或夏季出汗多时）易引起口干脱水、起立头晕和一过性血肌酐升高。",
      mechanism: "渗透性利尿（SGLT2i）叠加肾小管排钠利尿剂导致有效循环血容量下降。",
      doctorQuestions: [
        "“医生，我在吃列净类降糖护肾药同时还有利尿剂，日常饮水量和血压监测需要注意什么？拉肚子发烧时要不要先暂停？”"
      ],
      source: "KDIGO 2024 & OpenFDA Dapagliflozin Volume Depletion Warning"
    },
    {
      id: "ddi_glp1_su_hypoglycemia",
      severity: "medium",
      match: { allClasses: ["glp1_weekly", "sulfonylurea"] },
      title: "叠加低血糖提示：司美格鲁肽（GLP-1RA）+ 消渴丸 / 格列美脲（磺脲类）",
      plainSummary: "司美格鲁肽单用不易低血糖，但叠加磺脲类（含消渴丸）会明显放大低血糖风险，启动周制剂时常需医生评估下调磺脲剂量。",
      mechanism: "GLP-1 促胰岛素分泌叠加磺脲类非血糖依赖性持续促泌作用。",
      doctorQuestions: [
        "“医生，加用司美格鲁肽后，原来的格列美脲/消渴丸是否需要减量或停换以防低血糖？”"
      ],
      source: "ADA 糖尿病诊疗标准 & OpenFDA Ozempic Label"
    },
    {
      id: "ddi_glp1_narrow_absorption",
      severity: "medium",
      match: { anyPair: [["glp1_weekly", "thyroid"], ["glp1_weekly", "anticoagulant"]] },
      title: "胃排空延迟影响吸收提示：司美格鲁肽 + 优甲乐 / 华法林",
      plainSummary: "GLP-1RA 周制剂会减慢胃排空速度，可能轻微改变优甲乐或华法林等窄治疗窗口服药的吸收曲线，建议加密复查甲功 TSH 或 INR。",
      mechanism: "GLP-1 受体激动延迟胃排空，影响窄治疗窗药物达峰时间与暴露量（优甲乐 AUC 可见升高）。",
      doctorQuestions: [
        "“医生，我同时在使用司美格鲁肽和优甲乐/华法林，近期需要提前复查一次甲功或 INR 吗？”"
      ],
      source: "OpenFDA Semaglutide Oral Medication Absorption Guidance"
    },
    {
      id: "ddi_valproate_aspirin",
      severity: "medium",
      match: { allClasses: ["valproate_drug", "salicylate"] },
      title: "游离血药浓度升高警示：丙戊酸钠（德巴金）+ 阿司匹林",
      plainSummary: "阿司匹林会把丙戊酸从血浆蛋白上“挤下来”并减慢其代谢，可能导致嗜睡加重、震颤或肝酶异常，合用须由医生权衡监测。",
      mechanism: "水杨酸竞争性置换丙戊酸蛋白结合位点并抑制其线粒体 β-氧化通路，游离丙戊酸浓度显著上升。",
      doctorQuestions: [
        "“医生，服用德巴金期间同时吃阿司匹林是否需要监测游离丙戊酸浓度或评估替代退烧/抗栓方案？”"
      ],
      source: "OpenFDA Depakote Drug Interactions"
    },

    // --- V9.0 新增 16 条六大临床专科硬核循证规则（总计 60 条规则） ---
    {
      id: "ddi_paxlovid_3a4_fatal",
      severity: "high",
      match: {
        anyPair: [
          ["paxlovid_ritonavir", "statin_3a4"],
          ["paxlovid_ritonavir", "anticoagulant_doac"],
          ["paxlovid_ritonavir", "amiodarone_drug"],
          ["paxlovid_ritonavir", "colchicine_drug"],
          ["paxlovid_ritonavir", "cni_transplant"],
          ["paxlovid_ritonavir", "cyp2c19_prodrug"],
          ["paxlovid_ritonavir", "pde5i"],
          ["paxlovid_ritonavir", "finerenone_drug"],
          ["paxlovid_ritonavir", "prokinetic_qt"],
          ["paxlovid_ritonavir", "ics_inhaler"]
        ]
      },
      title: "Paxlovid 头号致死级交互红线：奈玛特韦/利托那韦 + 他汀 / 利伐沙班 / 胺碘酮 / 秋水仙碱 / 移植药 / 氯吡格雷 / 非奈利酮",
      plainSummary: "新冠口服药 Paxlovid 中的利托那韦会不可逆强力锁死肝脏 CYP3A4 代谢酶！联用辛伐/阿托伐他汀、利伐沙班、胺碘酮、秋水仙碱、他克莫司、非奈利酮或吗丁啉可致剧烈蓄积中毒；联用氯吡格雷则会令抗栓失效长支架血栓！",
      mechanism: "利托那韦为机制型不可逆 CYP3A4/P-gp 强抑制剂（停药后仍持续抑制 3–5 天），须逐一核对停药窗口或换用其他抗病毒药。",
      doctorQuestions: [
        "“医生，我长期在吃这些慢病/专科药，开具 Paxlovid 前哪些药必须暂停满 5+3 天，或者是否更适合评估其他抗病毒替代方案？”"
      ],
      source: "FDA Paxlovid Patient Eligibility & Drug Interaction Checklist · NIH COVID-19 Guidelines"
    },
    {
      id: "ddi_paxlovid_inducer",
      severity: "high",
      match: { allClasses: ["paxlovid_ritonavir", "strong_cyp_inducer"] },
      title: "抗病毒失效绝对禁忌：Paxlovid + 利福平 / 卡马西平 / 圣约翰草",
      plainSummary: "强效肝药酶诱导剂会瞬间加速奈玛特韦/利托那韦排出体外，导致新冠抗病毒治疗彻底失效并产生耐药，且停用诱导剂后效果仍持续数周，属官方明确配伍禁忌！",
      mechanism: "PXR 介导 CYP3A4 高度诱导，无法通过短期停药立刻逆转，须改选其他抗病毒治疗路径。",
      doctorQuestions: [
        "“医生，我在吃利福平/卡马西平，因为与 Paxlovid 属绝对配伍禁忌，请为我选择不受强酶诱导影响的替代方案。”"
      ],
      source: "OpenFDA Paxlovid Contraindications"
    },
    {
      id: "ddi_lithium_clearance_drop",
      severity: "high",
      match: { anyPair: [["lithium_drug", "nsaid"], ["lithium_drug", "diuretic"], ["lithium_drug", "raas"]] },
      title: "致命锂中毒高危：碳酸锂 + 布洛芬类 NSAIDs / 利尿剂 / 沙坦普利诺欣妥",
      plainSummary: "布洛芬、双氯芬酸、氢氯噻嗪（含珍菊降压片）及沙坦/普利类会急剧减少肾脏排出锂离子，令血锂浓度飙升突破中毒线，引发严重手抖、吐泻、步态不稳、抽搐甚至昏迷！",
      mechanism: "减少肾小球滤过率或促进肾近曲小管钠/锂重吸收，使极窄治疗窗碳酸锂蓄积 30%–60%+。",
      doctorQuestions: [
        "“医生，我在长期服碳酸锂，止痛退烧或降压是否应避开布洛芬/噻嗪类？近期需要加测一次血锂谷浓度吗？”"
      ],
      source: "OpenFDA Lithium Drug Interactions & CANMAT Guideline"
    },
    {
      id: "ddi_doxy_isotretinoin_iih",
      severity: "high",
      match: { allClasses: ["tetracycline_drug", "retinoid"] },
      title: "皮肤科绝对配伍禁忌：多西环素 / 米诺环素 + 异维A酸（泰尔丝）→ 颅内高压失明红线！",
      plainSummary: "痤疮治疗高频致命坑！四环素类抗菌药与口服异维A酸绝对严禁同时服用，二者叠加极易诱发“良性颅内压增高（假性脑瘤）”，表现为剧烈头痛、恶心呕吐、视物模糊重影甚至不可逆失明！",
      mechanism: "二者均可能阻碍脑脊液蛛网膜颗粒重吸收，产生显著颅内压升高协同毒性。",
      doctorQuestions: [
        "“医生，我目前在用多西环素/米诺环素或异维A酸治痘，这两类药绝对不能一起吃，换药时中间需要间隔洗脱几天？”"
      ],
      source: "AAD 痤疮临床实践指南 & OpenFDA Isotretinoin / Doxycycline Contraindications"
    },
    {
      id: "ddi_linezolid_serotonin_htn",
      severity: "high",
      match: { anyPair: [["maoi_antibiotic", "ssri"], ["maoi_antibiotic", "snri"], ["maoi_antibiotic", "opioid_tramadol"], ["maoi_antibiotic", "dextromethorphan_drug"], ["maoi_antibiotic", "sympathomimetic"], ["maoi_antibiotic", "ondansetron_drug"]] },
      title: "致命 5-HT 综合征 / 高血压危象红线：利奈唑胺（MAOI）+ 抗抑郁药 / 曲马多 / 泰诺感冒药 / 昂丹司琼",
      plainSummary: "利奈唑胺不仅是抗菌药，还具有单胺氧化酶抑制（MAOI）活性！联用 SSRI/SNRI 抗抑郁药、曲马多、右美沙芬或含伪麻黄碱感冒药，极易引发高热抽搐的 5-羟色胺综合征或凶险高血压危象！",
      mechanism: "抑制单胺氧化酶阻断 5-HT 与去甲肾上腺素降解，FDA 明确警告合用属高危禁忌，须换抗菌药或严密监护。",
      doctorQuestions: [
        "“医生，我在服抗抑郁药/镇痛药，感染科处方利奈唑胺存在致命 MAOI 冲突，能否换用万古霉素/达托霉素等非 MAOI 抗菌方案？”"
      ],
      source: "FDA Drug Safety Communication: Linezolid & Serotonergic Psychiatric Medications"
    },
    {
      id: "ddi_tramadol_opioid_benzo",
      severity: "high",
      match: { anyPair: [["opioid_tramadol", "cns_depressant"], ["gabapentinoid", "opioid_tramadol"], ["gabapentinoid", "beers_benzo"], ["gabapentinoid", "alcohol"]] },
      title: "FDA 黑框中枢呼吸抑制红线：曲马多 / 加巴喷丁普瑞巴林 + 安定类安眠药 / 酒精",
      plainSummary: "中枢镇痛药（曲马多）或神经痛药（加巴喷丁/普瑞巴林）叠加安定类安眠药或饮酒，会深度抑制大脑呼吸中枢，引发极度昏睡、呼吸微弱、跌倒骨折甚至睡眠中窒息！",
      mechanism: "μ-阿片受体、α2δ 钙通道与 GABA-A 受体中枢抑制产生显著叠加效应。",
      doctorQuestions: [
        "“医生，我同时开了止痛/神经痛药和助眠药，呼吸抑制与跌倒风险偏高，能否精简安眠药或采用最低有效剂量？”"
      ],
      source: "FDA Boxed Warning: Opioids, Benzodiazepines & Gabapentinoids"
    },
    {
      id: "ddi_snri_tramadol_serotonin",
      severity: "high",
      match: { anyPair: [["snri", "ssri"], ["snri", "opioid_tramadol"], ["snri", "dextromethorphan_drug"], ["snri", "strong_cyp_inducer"], ["opioid_tramadol", "ssri"], ["opioid_tramadol", "ondansetron_drug"], ["ondansetron_drug", "ssri"], ["ondansetron_drug", "snri"]] },
      title: "5-羟色胺综合征 / 癫痫阈值下降高危：文拉法辛度洛西汀 / 曲马多 / 昂丹司琼 + 抗抑郁药 / 右美沙芬",
      plainSummary: "多款升高脑内 5-羟色胺（5-HT）水平的药物叠加，可能诱发凶险的 5-羟色胺综合征（突发烦躁、大汗高热、心跳过速、肌阵挛抖动）；曲马多联用抗抑郁药还会降低癫痫发作阈值！",
      mechanism: "协同阻断突触前 5-HT 再摄取或激活 5-HT 受体，且氟西汀/帕罗西汀抑制 CYP2D6 会削弱曲马多镇痛并放大其 5-HT 毒性。",
      doctorQuestions: [
        "“医生，这几款药物都会升高 5-羟色胺，合用是否需要替换止痛/止吐/感冒药并重点观察哪些预警症状？”"
      ],
      source: "OpenFDA Tramadol, Venlafaxine & Ondansetron Serotonin Warnings"
    },
    {
      id: "ddi_levodopa_antagonist",
      severity: "high",
      match: { anyPair: [["levodopa_drug", "dopamine_antagonist"], ["levodopa_drug", "atypical_antipsychotic"]] },
      title: "帕金森症状急剧恶化红线：美多芭（左旋多巴）+ 胃复安（甲氧氯普胺）/ 抗精神病药",
      plainSummary: "帕金森病友恶心呕吐千万别随便吃胃复安！胃复安和多数抗精神病药会直接堵死大脑多巴胺受体，瞬间抵消美多芭药效，导致肢体僵硬、震颤加重甚至无法行走！",
      mechanism: "中枢纹状体 D2 多巴胺受体药效学直接拮抗（胃部促动力若需用药，多巴胺拮抗不入脑的多潘立酮需先排除 QT 禁忌后遵医嘱评估）。",
      doctorQuestions: [
        "“医生，帕金森患者吃美多芭期间恶心呕吐或睡眠幻觉，请帮我避开胃复安等强多巴胺阻滞剂，选帕金森安全方案！”"
      ],
      source: "中国帕金森病治疗指南 & OpenFDA Metoclopramide Label"
    },
    {
      id: "ddi_theophylline_inhibitor",
      severity: "high",
      match: { anyPair: [["theophylline_drug", "fluoroquinolone"], ["theophylline_drug", "strong_cyp3a4_inhibitor"]] },
      title: "窄窗平喘药中毒高危：氨茶碱 + 左氧氟沙星 / 克拉霉素",
      plainSummary: "哮喘或慢阻肺吃氨茶碱期间，合用喹诺酮类抗菌药或克拉霉素会明显减慢茶碱代谢，极易引发剧烈恶心呕吐、心慌室性早搏甚至癫痫抽搐！",
      mechanism: "抑制 CYP1A2 / CYP3A4 清除途径令窄治疗窗茶碱血药浓度升高至毒性区间（>20 μg/mL）。",
      doctorQuestions: [
        "“医生，我在吃氨茶碱平喘，肺部感染抗菌能否改用不干扰茶碱代谢的抗菌药，或需要减量监测血茶碱浓度？”"
      ],
      source: "GINA / GOLD Guidelines & OpenFDA Theophylline Interactions"
    },
    {
      id: "ddi_domperidone_qt_3a4",
      severity: "high",
      match: { anyPair: [["prokinetic_qt", "strong_cyp3a4_inhibitor"], ["prokinetic_qt", "azole_antifungal"]] },
      title: "NMPA 心脏骤停配伍禁忌：多潘立酮（吗丁啉）+ 克拉霉素 / 氟康唑 / Paxlovid",
      plainSummary: "国家药监局与欧盟严正警示：多潘立酮合用强 CYP3A4 抑制剂（克拉霉素、氟康唑、利托那韦）会令血药浓度暴涨并诱发致命性室性心律失常（QT 延长），属明确配伍禁忌！",
      mechanism: "强抑制 CYP3A4 阻断多潘立酮首过与肝清除，叠加阻滞心肌 hERG 钾通道。",
      doctorQuestions: [
        "“医生，我正在服克拉霉素/氟康唑/Paxlovid，胃胀消化不良是不是必须停避吗丁啉改用其他机制促动力药？”"
      ],
      source: "NMPA 关于修订多潘立酮制剂说明书的公告 & EMA Safety Review"
    },
    {
      id: "ddi_smecta_adsorption",
      severity: "medium",
      match: { anyPair: [["gi_adsorbent", "thyroid"], ["gi_adsorbent", "anticoagulant"], ["gi_adsorbent", "anticoagulant_doac"], ["gi_adsorbent", "antihypertensive"], ["gi_adsorbent", "fluoroquinolone"], ["gi_adsorbent", "tetracycline_drug"], ["gi_adsorbent", "disulfiram_risk"], ["gi_adsorbent", "hbv_antiviral"], ["gi_adsorbent", "biguanide"], ["gi_adsorbent", "statin"]] },
      title: "物理吸附失效警示：蒙脱石散（思密达）+ 其他口服处方药（须严格错开 ≥2 小时）",
      plainSummary: "蒙脱石散具有极强消化道物理吸附力，如果和降压药、抗菌药、优甲乐、恩替卡韦或抗凝药一起吞服，会把这些救命药直接“吸走排掉”导致彻底失效！",
      mechanism: "层纹状双八面体蒙脱石非选择性物理吸附胃肠腔内小分子药物，大幅降低生物利用度。",
      doctorQuestions: [
        "“药师，拉肚子吃蒙脱石散时，我日常吃的其他口服药应该提前或错后至少 2 小时分开吃对吗？”"
      ],
      source: "NMPA 蒙脱石散公开说明书"
    },
    {
      id: "ddi_tamsulosin_pde5i",
      severity: "high",
      match: { allClasses: ["alpha1_blocker", "pde5i"] },
      title: "体位性低血压晕厥高危：坦索罗辛（哈乐）+ 西地那非 / 他达拉非（PDE5i）",
      plainSummary: "α1 阻滞剂（前列腺药）叠加 PDE5 抑制剂会协同舒张外周血管，极易引起站立头晕、眼前发黑甚至突发低血压晕厥摔伤！",
      mechanism: "α1 肾上腺素受体阻滞与 NO-cGMP 血管舒张协同导致显著血压下降。",
      doctorQuestions: [
        "“医生，我长期在吃坦索罗辛治前列腺增生，如需使用 PDE5 抑制剂是否必须血压稳定后由您评估最低起始剂量并严格错开时间？”"
      ],
      source: "OpenFDA Tamsulosin & Sildenafil Drug Interaction Warnings"
    },
    {
      id: "ddi_finerenone_3a4_k",
      severity: "high",
      match: { anyPair: [["finerenone_drug", "strong_cyp3a4_inhibitor"], ["finerenone_drug", "azole_antifungal"], ["finerenone_drug", "grapefruit"]] },
      title: "糖肾新药代谢禁忌：非奈利酮（可申达）+ 克拉霉素 / 氟康唑 / Paxlovid / 西柚",
      plainSummary: "非奈利酮高度依赖 CYP3A4 清除，与克拉霉素、唑类抗真菌药、Paxlovid 或西柚汁联用可令血药浓度暴涨 400%+，极易诱发严重高血钾与低血压，属官方明确禁忌！",
      mechanism: "强抑制 CYP3A4 令非奈利酮 AUC 飙升并放大保钾效应。",
      doctorQuestions: [
        "“医生，我在吃非奈利酮护肾，遇到感染或合并用药时请务必避开强 CYP3A4 抑制剂并复查血钾。”"
      ],
      source: "OpenFDA Kerendia (Finerenone) Contraindications"
    },
    {
      id: "ddi_leflunomide_mtx_liver",
      severity: "high",
      match: { allClasses: ["leflunomide_drug", "mtx_weekly"] },
      title: "风湿双重肝损与骨髓抑制警示：来氟米特 + 甲氨蝶呤",
      plainSummary: "类风湿联合来氟米特与甲氨蝶呤虽在难治病例中偶有专科联用，但肝转氨酶飙升与全血细胞减少风险显著叠加，须风湿科严格评估并加密监测肝功与血常规！",
      mechanism: "二者均干扰嘌呤/嘧啶代谢并具肝细胞毒性，联用肝酶异常率明显高于单药。",
      doctorQuestions: [
        "“医生，我目前同时在用来氟米特和甲氨蝶呤，肝功能和血常规应该隔几周复查一次最安全？”"
      ],
      source: "OpenFDA Leflunomide Hepatotoxicity Warning & ACR Guideline"
    },
    {
      id: "ddi_isoniazid_hepatotox",
      severity: "high",
      match: { anyPair: [["antitb_inh", "rifamycin"], ["antitb_inh", "analgesic_apap"], ["antitb_inh", "otc_cold"], ["antitb_inh", "alcohol"], ["antitb_inh", "valproate_drug"]] },
      title: "药物性肝损伤叠加高危：异烟肼 + 利福平 / 含对乙酰氨基酚感冒退烧药 / 酒精 / 丙戊酸钠",
      plainSummary: "抗结核服异烟肼期间肝脏代谢负荷已极高！若再饮酒或自行加服感冒灵、泰诺等含对乙酰氨基酚退烧药，极易诱发重度急性药物性肝衰竭（联用利福平抗结核期间亦须密切查肝功）！",
      mechanism: "异烟肼诱导 CYP2E1 加速对乙酰氨基酚生成肝毒代谢物 NAPQI，与利福平/酒精协同放大肝细胞坏死。",
      doctorQuestions: [
        "“医生，抗结核吃异烟肼期间感冒发烧该怎么安全退热？我的肝功能需要多久复查一次？”"
      ],
      source: "WHO 抗结核药物性肝损伤防治指南 & OpenFDA Isoniazid Label"
    },
    {
      id: "ddi_doxy_bismuth_cation",
      severity: "medium",
      match: { anyPair: [["tetracycline_drug", "polyvalent_cation"], ["bismuth_drug", "thyroid"], ["bismuth_drug", "fluoroquinolone"], ["bismuth_drug", "tetracycline_drug"], ["levodopa_drug", "polyvalent_cation"]] },
      title: "胃肠螯合降效提示：多西环素 / 铋剂 / 左旋多巴 + 钙铁剂 / 达喜（须错开 ≥2 小时）",
      plainSummary: "多西环素/米诺环素、左旋多巴与钙铁剂/铝镁抗酸药同服，或铋剂与优甲乐/左氧氟沙星同服，会在胃肠形成不溶性螯合物令吸收大幅下降！",
      mechanism: "二价/三价金属阳离子（Ca²⁺/Fe²⁺/Mg²⁺/Bi³⁺）与药物发生螯合阻碍肠道吸收。",
      doctorQuestions: [
        "“药师，这些药之间错开 2–4 小时分别安排在早中晚怎么排最合理？”"
      ],
      source: "NMPA 四环素类、左旋多巴与铋剂公开说明书"
    },

    // --- V10.0 新增 12 条（五官/皮肤/妇产/骨科/含西药中成药规则 → 总计 72 条规则） ---
    {
      id: "ddi_timolol_eye_asthma",
      severity: "high",
      match: { anyPair: [["ophthalmic_beta_blocker", "ics_inhaler"], ["ophthalmic_beta_blocker", "lama_inhaler"], ["ophthalmic_beta_blocker", "theophylline_drug"], ["ophthalmic_beta_blocker", "leukotriene_antagonist"], ["nonselective_beta_blocker", "ics_inhaler"], ["nonselective_beta_blocker", "theophylline_drug"]] },
      title: "眼科/β 阻滞剂诱发哮喘红线：噻吗洛尔滴眼液 / 拉贝洛尔 + 哮喘/慢阻肺吸入剂或氨茶碱",
      plainSummary: "千万别小看眼药水！噻吗洛尔滴眼液可经鼻泪管直接吸收入血且不受肝脏首过分解，哮喘或慢阻肺患者滴用极易诱发严重支气管痉挛与呼吸困难（属官方绝对禁忌）！",
      mechanism: "非选择性阻滞支气管平滑肌 β2 受体，直接拮抗支气管扩张剂作用并诱发气道痉挛。",
      doctorQuestions: [
        "“眼科医生，我有哮喘/慢阻肺，青光眼降眼压能否避开噻吗洛尔，改用对气道无影响的拉坦前列素滴眼液？”"
      ],
      source: "AAO 青光眼指南 & OpenFDA Timolol Ophthalmic Contraindications"
    },
    {
      id: "ddi_timolol_eye_bradycardia",
      severity: "high",
      match: { anyPair: [["ophthalmic_beta_blocker", "non_dhp_ccb"], ["ophthalmic_beta_blocker", "beta_blocker"], ["ophthalmic_beta_blocker", "digoxin_drug"], ["ophthalmic_beta_blocker", "amiodarone_drug"]] },
      title: "眼药水全身吸收致心动过缓高危：噻吗洛尔滴眼液 + 维拉帕米/地尔硫卓 / 倍他乐克 / 地高辛 / 胺碘酮",
      plainSummary: "噻吗洛尔滴眼液入血后与口服降心率药叠加，极易导致老年人静息心率骤降（<50 次/分）、房室传导阻滞、头晕甚至阿-斯综合征晕厥！",
      mechanism: "全身 β1 受体阻滞与钙拮抗剂/地高辛/胺碘酮协同抑制窦房结自律性与房室结传导。",
      doctorQuestions: [
        "“医生，我口服降心率药同时滴噻吗洛尔眼药水，心率会不会压得太低？滴完按压泪囊还是直接换用前列腺素类眼药水更安全？”"
      ],
      source: "OpenFDA Timolol Ophthalmic Drug Interactions"
    },
    {
      id: "ddi_eyedrop_5min_gap",
      severity: "medium",
      match: { sameClassCount: { cls: "eyedrop_any", min: 2 } },
      title: "联用多种滴眼液间隔提醒：两种眼药水须间隔 ≥5–10 分钟",
      plainSummary: "结膜囊容积仅能容纳 1 滴眼药水！连续滴两种眼药水会把第一种直接冲流出来导致降眼压或抗炎失效，须间隔至少 5–10 分钟（先滴水液、后涂眼膏）。",
      mechanism: "泪液快速稀释与鼻泪管引流冲刷效应。",
      doctorQuestions: [
        "“眼科药师，这两种青光眼眼药水滴完第一种后隔 10 分钟再滴第二种、并按压内眼角泪囊对吗？”"
      ],
      source: "AAO 滴眼液规范用药临床共识"
    },
    {
      id: "ddi_oxymetazoline_maoi",
      severity: "high",
      match: { allClasses: ["nasal_sympathomimetic", "maoi_antibiotic"] },
      title: "高血压危象风险：羟甲唑啉鼻喷雾剂 + 利奈唑胺（MAOI）",
      plainSummary: "鼻喷减充血剂部分吸收入血后遇上利奈唑胺（单胺氧化酶抑制剂），可能诱发突发性血压飙升与剧烈头痛！",
      mechanism: "拟交感缩血管效应与 MAO 抑制产生升压协同。",
      doctorQuestions: [
        "“医生，使用利奈唑胺期间鼻塞能不能改用生理海盐水洗鼻，避开羟甲唑啉鼻喷？”"
      ],
      source: "OpenFDA Linezolid & Oxymetazoline Interactions"
    },
    {
      id: "ddi_tacrolimus_ointment_alcohol",
      severity: "medium",
      match: { allClasses: ["topical_tci", "alcohol"] },
      title: "外用药遇酒精特殊反应：他克莫司软膏（普特彼）+ 饮酒 / 含酒精饮品",
      plainSummary: "即使只是外涂他克莫司软膏，饮酒后几分钟内涂药面部也可能突发明显潮红、发烫、刺痛或瘙痒！治疗期间请尽量避免饮酒。",
      mechanism: "外用钙调磷酸酶抑制剂致局部血管扩张敏感化与神经肽释放反应。",
      doctorQuestions: [
        "“医生，涂普特彼期间喝酒脸发红发烫是不是药物正常交互？停酒后能自行消退吗？”"
      ],
      source: "OpenFDA Protopic (Tacrolimus Ointment) Patient Information"
    },
    {
      id: "ddi_estrogen_tamoxifen_antag",
      severity: "high",
      match: { anyPair: [["estrogen_hrt", "cyp2d6_prodrug_tamoxifen"], ["estrogen_hrt", "oncology_cdk46"]] },
      title: "肿瘤内分泌治疗绝对冲突：戊酸雌二醇（补佳乐）+ 他莫昔芬 / CDK4/6 抑制剂",
      plainSummary: "激素受体阳性乳腺癌治疗依赖阻断雌激素信号！合用口服雌二醇会直接对抗他莫昔芬或哌柏西利等抗复发疗效并刺激残留病灶增殖，属明确禁忌！",
      mechanism: "外源性雌激素竞争结合 ERα 受体直接拮抗 SERM / 内分泌联合治疗。",
      doctorQuestions: [
        "“医生，乳腺癌内分泌治疗期间潮热不适绝对不能吃补佳乐等雌激素，有哪些安全的非激素缓解方案？”"
      ],
      source: "NCCN Breast Cancer Guidelines & OpenFDA Estradiol Contraindications"
    },
    {
      id: "ddi_progestin_ec_inducer",
      severity: "high",
      match: { allClasses: ["progestin_drug", "strong_cyp_inducer"] },
      title: "保胎 / 紧急避孕失效高危：黄体酮 / 左炔诺孕酮（毓婷）+ 利福平 / 卡马西平 / 圣约翰草",
      plainSummary: "强效肝药酶诱导剂会令体内孕激素或紧急避孕药浓度骤降 50% 以上！极易导致保胎失败出血或事后紧急避孕彻底失效而意外妊娠！",
      mechanism: "PXR 强效诱导 CYP3A4 加速孕激素/左炔诺孕酮肝清除。",
      doctorQuestions: [
        "“医生，我近期吃过利福平/卡马西平/圣约翰草，紧急避孕或保胎用孕激素会失效，需要立刻改用什么方案？”"
      ],
      source: "WHO 避孕指南 & EMA Levonorgestrel Interaction Warning"
    },
    {
      id: "ddi_calcitriol_thiazide_hyperca",
      severity: "high",
      match: { anyPair: [["active_vitd", "diuretic"], ["active_vitd", "digoxin_drug"]] },
      title: "高血钙 / 洋地黄中毒警示：骨化三醇（罗盖全）+ 噻嗪类利尿剂 / 地高辛",
      plainSummary: "骨化三醇强力促肠钙吸收，叠加含氢氯噻嗪的降压药（减少尿钙排出）极易诱发高血钙、口渴便秘与肾结石；若同时吃地高辛，高血钙更会直接触发致命心律失常！",
      mechanism: "活性维 D 增钙吸收叠加噻嗪促远曲小管钙重吸收；高钙协同放大心肌洋地黄毒性。",
      doctorQuestions: [
        "“医生，我在吃骨化三醇同时吃降压利尿药/地高辛，血钙和血磷多久复查一次最安全？”"
      ],
      source: "OpenFDA Rocaltrol (Calcitriol) Drug Interactions"
    },
    {
      id: "ddi_tizanidine_cyp1a2_shock",
      severity: "high",
      match: { anyPair: [["muscle_relaxant_cyp1a2", "fluoroquinolone"], ["muscle_relaxant_cyp1a2", "ssri"], ["muscle_relaxant_cyp1a2", "hormonal_contraceptive"]] },
      title: "严重低血压休克红线：替扎尼定（肌松药）+ 左氧氟沙星 / 氟伏沙明等 CYP1A2 抑制剂",
      plainSummary: "替扎尼定高度依赖 CYP1A2 清除！与喹诺酮类抗菌药或强 CYP1A2 抑制型抗抑郁药合用，血药浓度可暴涨 7–33 倍，引发血压断崖暴跌、严重心动过缓与昏迷！",
      mechanism: "抑制 CYP1A2 阻断替扎尼定首过代谢，放大中枢 α2 受体降压镇静效应。",
      doctorQuestions: [
        "“医生，腰腿痛吃替扎尼定期间如合并抗菌药或抗抑郁药，是否须立即停避并改用其他不经 CYP1A2 代谢的止痛/理疗方案？”"
      ],
      source: "OpenFDA Zanaflex (Tizanidine) Contraindications"
    },
    {
      id: "ddi_reserpine_depression_ulcer",
      severity: "high",
      match: { anyPair: [["reserpine_drug", "ssri"], ["reserpine_drug", "snri"], ["reserpine_drug", "nsaid"], ["reserpine_drug", "lithium_drug"]] },
      title: "含利血平复方降压警示：北京降压0号 + 抗抑郁药 / 布洛芬类 NSAIDs / 碳酸锂",
      plainSummary: "北京降压0号含有利血平与双利尿剂！利血平耗竭脑内单胺递质会明显加重情绪低落抑郁并刺激胃酸（叠加 NSAIDs 增胃出血）；其利尿成分还会令血锂飙升中毒！",
      mechanism: "利血平不可逆阻断囊泡单胺转运体 VMAT2 耗竭 5-HT/NE，并促进胃酸分泌。",
      doctorQuestions: [
        "“医生，家里老人吃北京降压0号，现在有情绪低落或合并吃止痛药/抗抑郁药，能否换用单方长效现代降压药？”"
      ],
      source: "NMPA 复方利血平氨苯蝶啶片说明书 & 中国老年高血压指南"
    },
    {
      id: "ddi_niuhuang_arsenic_iron",
      severity: "high",
      match: { allClasses: ["arsenic_tcm", "polyvalent_cation"] },
      title: "含雄黄中成药配伍禁忌：牛黄解毒片（硫化砷）+ 铁剂 / 含钙镁矿物质制剂",
      plainSummary: "牛黄解毒片含雄黄（二硫化二砷），与含亚铁盐（琥珀酸亚铁等）或部分金属盐同服可能发生理化络合反应降低药效并增加胃肠刺激与砷吸收风险！",
      mechanism: "硫化砷与亚铁离子在胃肠环境发生络合沉淀及化学交互。",
      doctorQuestions: [
        "“药师，吃补铁剂期间上火应尽量避开含雄黄的牛黄解毒片，并且切忌长期超量服用对吗？”"
      ],
      source: "NMPA 牛黄解毒片安全警示 & 临床中西药配伍禁忌手册"
    },
    {
      id: "ddi_antiresorptive_duplicate",
      severity: "high",
      match: { sameClassCount: { cls: "antiresorptive_bone", min: 2 } },
      title: "抗骨质疏松药重复高危：阿仑膦酸钠 / 地舒单抗（普罗力）/ 唑来膦酸（密固达）严禁叠加",
      plainSummary: "三者均属强效抑制破骨细胞抗骨吸收药！重复使用不会叠加增骨密度，反而显著升高低血钙、非典型股骨骨折与下颌骨坏死（MRONJ）风险！",
      mechanism: "过度抑制骨转换（bone turnover）导致微损伤修复受阻。",
      doctorQuestions: [
        "“医生，我已在打半年一针的普罗力/年针密固达，原来家里剩的每周一次福善美是不是必须立刻停掉避免重复？”"
      ],
      source: "中华医学会原发性骨质疏松症诊疗指南"
    }
  ],

  // ==================== 5. 特殊人群安全护栏规则 ====================
  populationRules: [
    {
      id: "pop_preg_isotretinoin",
      population: "pregnant",
      severity: "high",
      matchClasses: ["teratogen_extreme"],
      title: "【孕期极高危致畸红线】异维A酸 / 甲氨蝶呤 / 丙戊酸钠：妊娠期与备孕期绝对严禁！",
      plainSummary: "属于极强致畸药物，即使极短暴露也可引发严重胎儿畸形或流产！备孕男女均须遵医嘱严格避孕并满足洗脱期。",
      mechanism: "直接干扰胚胎神经嵴迁移或叶酸 DNA 合成，FDA 与国内指南均列为最高致畸红线。",
      doctorQuestions: ["“医生，我备孕/已怀孕，此前接触过上述药物，请立刻帮我做产前风险评估！”"],
      source: "NMPA 说明书 & FDA iPLEDGE / MTX Boxed Warning"
    },
    {
      id: "pop_preg_raas_warfarin",
      population: "pregnant",
      severity: "high",
      matchClasses: ["teratogen_high"],
      title: "【孕期红线】沙坦/普利类、华法林、卡马西平或肿瘤靶向药：妊娠期高危禁忌！",
      plainSummary: "沙坦/普利类致胎儿肾发育不全；华法林与卡马西平具明确致畸风险；肿瘤靶向药多具胚胎毒性。备孕或发现怀孕应立刻请医生评估孕期安全替代方案！",
      mechanism: "RAAS 阻断致胎儿肾缺血羊水过少；华法林致华法林胚胎病；卡马西平增神经管缺陷风险。",
      doctorQuestions: ["“医生，我备孕/刚查出怀孕，目前吃的慢病/专科药须立即替换为哪款孕期安全方案？”"],
      source: "OpenFDA Pregnancy Boxed Warnings"
    },
    {
      id: "pop_preg_nsaid",
      population: "pregnant",
      severity: "high",
      matchClasses: ["nsaid"],
      title: "【孕期红线】布洛芬 / 双氯芬酸 / 塞来昔布：妊娠 ≥20 周避免使用！",
      plainSummary: "FDA 明确警告：怀孕 20 周及以后用布洛芬类可能致胎儿肾功能异常、羊水过少，30 周后致动脉导管过早闭合！",
      mechanism: "前列腺素合成抑制导致胎儿肾灌注下降与动脉导管早闭。",
      doctorQuestions: ["“医生，我怀孕中发烧或疼痛，是否应避开布洛芬改用医生指导的安全降温方案？”"],
      source: "FDA Drug Safety Communication: NSAIDs in Pregnancy (≥20 weeks)"
    },
    {
      id: "pop_preg_statin_fq_aman",
      population: "pregnant",
      severity: "high",
      matchClasses: ["statin", "fluoroquinolone", "amantadine_drug", "opioid_pediatric_risk"],
      title: "【孕期避坑】他汀类 / 左氧氟沙星 / 感康(金刚烷胺) / 复方甘草片：孕期常规避免！",
      plainSummary: "上述药物存在潜在胚胎毒性、软骨隐患或新生儿抑制风险，孕期请由产科与专科医生评估停换。",
      mechanism: "干扰胎儿胆固醇通路、软骨发育或具潜在致畸/戒断风险。",
      doctorQuestions: ["“医生，我目前已怀孕/备孕，当前清单里的这款药是否须暂停或替换？”"],
      source: "NMPA 说明书 & ACOG 妊娠期用药指南"
    },
    {
      id: "pop_lac_avoid",
      population: "lactating",
      severity: "high",
      matchClasses: ["teratogen_extreme", "fluoroquinolone", "amiodarone_drug", "amantadine_drug", "opioid_pediatric_risk", "oncology_ph_sensitive", "oncology_osimertinib"],
      title: "【哺乳期红线】异维A酸 / 甲氨蝶呤 / 左氧氟沙星 / 胺碘酮 / 感康 / 复方甘草片 / 靶向药：哺乳期避免！",
      plainSummary: "易入乳造成婴儿潜在毒性、中枢抑制或直接抑制泌乳！如必须治疗请咨询医生暂停哺乳或更换 L1/L2 安全替代。",
      mechanism: "高脂溶性、细胞毒性或长半衰期药物易在乳汁中蓄积。",
      doctorQuestions: ["“医生，我正在母乳喂养，这款药有没有哺乳期安全替代方案？”"],
      source: "NIH LactMed Database & NMPA 说明书"
    },
    {
      id: "pop_lac_antihist",
      population: "lactating",
      severity: "medium",
      matchClasses: ["first_gen_antihistamine"],
      title: "【哺乳期提示】含氯苯那敏复方感冒药可能减少奶量并致宝宝嗜睡",
      plainSummary: "第一代抗过敏成分可少量入乳并轻微减少泌乳，哺乳期优先选单方对症用药。",
      mechanism: "抗胆碱能与中枢镇静效应。",
      doctorQuestions: ["“药师，哺乳期感冒有没有不影响奶量、成分单一的安全选择？”"],
      source: "NIH LactMed Chlorpheniramine"
    },
    {
      id: "pop_ped_fq",
      population: "pediatric",
      severity: "high",
      matchClasses: ["fluoroquinolone"],
      title: "【儿童红线】18 岁以下严禁擅用左氧氟沙星 / 莫西沙星！",
      plainSummary: "可能影响未成年人关节软骨发育，常规感染属明确禁忌人群！",
      mechanism: "螯合软骨基质镁离子诱发负重关节软骨损伤。",
      doctorQuestions: ["“医生，孩子未满 18 岁，请开具儿童安全适配的抗菌药替代方案。”"],
      source: "国家卫健委抗菌药物临床应用指导原则"
    },
    {
      id: "pop_ped_aspirin",
      population: "pediatric",
      severity: "high",
      matchClasses: ["salicylate"],
      title: "【儿童红线】儿童/青少年发热严禁擅用阿司匹林退烧（防瑞氏综合征）！",
      plainSummary: "病毒感染发热时用阿司匹林可诱发致命「瑞氏综合征（急性脑病合并肝脂肪变）」！（川崎病专科医嘱除外）",
      mechanism: "水杨酸损伤病毒感染患儿线粒体 β-氧化功能。",
      doctorQuestions: ["“医生，孩子退烧应按体重规范使用儿童专用对乙酰氨基酚或布洛芬混悬液吗？”"],
      source: "WHO 儿童合理用药指南 & OpenFDA Warning"
    },
    {
      id: "pop_ped_opioid_otc",
      population: "pediatric",
      severity: "high",
      matchClasses: ["opioid_pediatric_risk", "otc_cold"],
      title: "【儿童警示】复方甘草片（含阿片）与成人复方感冒药：儿童严禁随意服用！",
      plainSummary: "含阿片存在呼吸抑制风险；成人复方易致儿童过量中毒，请务必按体重用儿童单方制剂！",
      mechanism: "儿童肝肾代谢发育未完善，复方固定比例极易超量。",
      doctorQuestions: ["“医生/药师，请按孩子体重换算安全的儿童单方剂量。”"],
      source: "NMPA 儿童用药安全警示"
    },
    {
      id: "pop_elder_glyburide",
      population: "elderly",
      severity: "high",
      matchClasses: ["beers_glyburide"],
      title: "【长辈 Beers 2023 红线】消渴丸（含格列本脲）：65岁+老年人强烈建议避免！",
      plainSummary: "国际权威 Beers 准则强烈建议老人避免格列本脲（消渴丸所含西药）！老人肾清除减慢，极易夜间突发致命持久低血糖！",
      mechanism: "长效活性代谢物蓄积，重度低血糖住院风险显著偏高。",
      doctorQuestions: ["“医生，长辈 65 岁以上吃消渴丸低血糖风险高，能否评估换更安全的新一代降糖药？”"],
      source: "AGS Beers Criteria 2023"
    },
    {
      id: "pop_elder_benzo",
      population: "elderly",
      severity: "high",
      matchClasses: ["beers_benzo"],
      title: "【长辈 Beers 2023 红线】安定类安眠药（艾司唑仑/地西泮）：老年人跌倒骨折高危！",
      plainSummary: "老年人对苯二氮䓬类极敏感，极易起夜摔断髋骨、记忆下降和急性谵妄，切勿长期服或突然断药！",
      mechanism: "老年体脂升高致半衰期成倍延长，蓄积镇静损害平衡。",
      doctorQuestions: ["“医生，长辈失眠目前在吃安定类，有没有跌倒风险更低的方案或阶梯减停计划？”"],
      source: "AGS Beers Criteria 2023"
    },
    {
      id: "pop_elder_anticholinergic",
      population: "elderly",
      severity: "medium",
      matchClasses: ["first_gen_antihistamine", "central_alpha_elderly"],
      title: "【长辈 Beers 2023 警示】含氯苯那敏感冒药 / 珍菊降压片（可乐定）：防跌倒、谵妄与排尿困难",
      plainSummary: "氯苯那敏强抗胆碱易致老人迷糊、前列腺增生尿潴留；可乐定易致起立晕倒（体位性低血压）。",
      mechanism: "中枢 M 受体阻滞与 α2 激动导致认知衰退与直立低血压。",
      doctorQuestions: ["“医生，长辈年龄大了，降压或感冒能否换成对老年人更友好的新一代药物？”"],
      source: "AGS Beers Criteria 2023"
    },
    {
      id: "pop_elder_antipsychotic",
      population: "elderly",
      severity: "high",
      matchClasses: ["beers_antipsychotic"],
      title: "【长辈 Beers 2023 黑框警戒】喹硫平 / 奥氮平：老年痴呆行为问题慎用（卒中与跌倒高危）",
      plainSummary: "AGS Beers 2023 与 FDA 黑框警告提示：老年人长期使用非典型抗精神病药增加脑卒中、跌倒骨折与代谢异常风险，仅在专科明确评估下使用。",
      mechanism: "中枢多巴胺/组胺/α1 受体拮抗导致体位性低血压、锥体外系反应及脑血管不良事件风险升高。",
      doctorQuestions: ["“医生，长辈目前服用的喹硫平/奥氮平是否需要定期复查血糖血脂、心电图并评估最低有效剂量？”"],
      source: "AGS Beers Criteria 2023 & FDA Antipsychotic Boxed Warning"
    },

    // --- V9.0 新增 5 条多专科特殊人群安全护栏（总计 18 条护栏） ---
    {
      id: "pop_ped_tramadol",
      population: "pediatric",
      severity: "high",
      matchClasses: ["pediatric_opioid_ban"],
      title: "【儿童黑框绝对红线】曲马多：12 岁以下儿童绝对禁用（18 岁以下扁桃体/腺样体术后禁用）！",
      plainSummary: "FDA 最高级别黑框警告：部分儿童属 CYP2D6 超快代谢型，服用曲马多会瞬间转化为高浓度强效阿片代谢物，已引发多起儿童致命性呼吸骤停案例！",
      mechanism: "CYP2D6 超快代谢令活性产物 O-去甲基曲马多（M1）血药浓度飙升致中枢呼吸抑制。",
      doctorQuestions: ["“医生，孩子疼痛请务必避开曲马多与可待因类，改用按体重核定的儿科安全镇痛方案。”"],
      source: "FDA Drug Safety Communication: Tramadol Contraindication in Children"
    },
    {
      id: "pop_ped_tetracycline",
      population: "pediatric",
      severity: "high",
      matchClasses: ["pediatric_tooth_ban"],
      title: "【儿童成长红线】多西环素 / 米诺环素：8 岁以下儿童常规避免（防永久性四环素牙）！",
      plainSummary: "四环素类与正在钙化的儿童牙齿和骨骼高亲和结合，可致 8 岁以下儿童恒牙永久黄染、牙釉质发育不全（仅重症立克次体/耐药支原体经儿科专家权衡例外）。",
      mechanism: "与发育期牙本质及骨骼中的钙离子形成不可逆四环素-钙正磷酸盐复合物。",
      doctorQuestions: ["“医生，孩子尚未满 8 岁，治疗感染是否可优先选用大环内酯类或其他儿科安全抗菌药？”"],
      source: "国家卫健委儿童肺炎支原体肺炎诊疗指南 & NMPA 说明书"
    },
    {
      id: "pop_preg_leflunomide_antithyroid",
      population: "pregnant",
      severity: "high",
      matchClasses: ["leflunomide_drug", "antithyroid_drug", "lithium_drug"],
      title: "【孕期专科红线】来氟米特（须考来烯胺洗脱）/ 碳酸锂 / 甲亢抗甲状腺药孕早期切换",
      plainSummary: "来氟米特具极强致畸性且可残留体内长达 2 年，备孕前须洗脱测血药浓度；碳酸锂孕早期增胎儿心脏 Ebstein 畸形风险；甲亢孕妇早孕期需专科精准选择丙硫氧嘧啶与甲巯咪唑切换时机。",
      mechanism: "长半衰期肝肠循环胚胎毒性、心瓣膜发育干扰及胎盘转运差异。",
      doctorQuestions: ["“医生，我已怀孕或计划备孕，来氟米特/碳酸锂/甲亢药的具体洗脱或换药时间表怎么安排？”"],
      source: "ACR 生殖健康指南 & ATA 妊娠期甲状腺疾病指南"
    },
    {
      id: "pop_lac_lithium_tramadol",
      population: "lactating",
      severity: "high",
      matchClasses: ["lithium_drug", "leflunomide_drug", "opioid_tramadol", "tetracycline_drug"],
      title: "【哺乳期专科红线】碳酸锂 / 来氟米特 / 曲马多 / 米诺环素：哺乳期严禁或避免！",
      plainSummary: "碳酸锂可高比例入乳致婴儿肌张力低下、甲功与肾功异常；曲马多有婴儿致命呼吸抑制黑框；来氟米特与长期四环素类均应避免哺乳期暴露。",
      mechanism: "高乳汁/血浆比值或婴儿代谢清除能力极低引发蓄积毒性。",
      doctorQuestions: ["“医生，我正在母乳喂养，能否为我更换 NIH LactMed 认证的哺乳期低风险替代药？”"],
      source: "NIH LactMed Database & FDA Tramadol Breastfeeding Warning"
    },
    {
      id: "pop_elder_neuro_gi_uro",
      population: "elderly",
      severity: "high",
      matchClasses: ["beers_gabapentinoid", "beers_metoclopramide", "alpha1_blocker"],
      title: "【长辈 Beers 2023 专科警戒】加巴喷丁普瑞巴林 / 胃复安 / 坦索罗辛：严防跌倒、锥体外系与直立晕厥",
      plainSummary: "胃复安（甲氧氯普胺）易致老人不可逆迟发性运动障碍（Beers 强建议避免）；加巴喷丁/普瑞巴林联用镇静药增跌倒呼吸风险；坦索罗辛起夜易头晕摔倒，须睡前服且慢起身。",
      mechanism: "中枢多巴胺阻滞、α2δ 钙通道镇静及外周 α1 受体扩张诱发体位性低血压。",
      doctorQuestions: ["“医生，长辈 65 岁以上服用胃复安/神经痛药/前列腺药，需要注意哪些跌倒与剂量肾功调整？”"],
      source: "AGS Beers Criteria 2023"
    },

    // --- V10.0 新增 4 条（五官/皮肤/妇产/含西药中成药特殊人群护栏 → 总计 22 条护栏） ---
    {
      id: "pop_preg_tcm_estrogen",
      population: "pregnant",
      severity: "high",
      matchClasses: ["arsenic_tcm", "estrogen_hrt", "metamizole_drug", "emergency_contraceptive"],
      title: "【孕期绝对红线】牛黄解毒片（含雄黄砷）/ 重感灵（含安乃近）/ 雌二醇：妊娠期禁用！",
      plainSummary: "牛黄解毒片含重金属雄黄（硫化砷）可透过胎盘伤胎；重感灵片含安乃近有致畸与胎儿动脉导管隐患；已妊娠者不适用雌激素与紧急避孕药。",
      mechanism: "砷化合物胚胎毒性、吡唑酮类胎盘转运与外源性激素干扰妊娠内分泌。",
      doctorQuestions: ["“医生，我怀孕/备孕中不小心接触或想服这类清热感冒中成药，请务必帮我排查安全替代！”"],
      source: "NMPA 牛黄解毒片与安乃近修订公告"
    },
    {
      id: "pop_ped_ent_derm_tcm",
      population: "pediatric",
      severity: "high",
      matchClasses: ["arsenic_tcm", "metamizole_drug", "pediatric_ent_caution", "pediatric_derm_caution", "pediatric_under2_ban"],
      title: "【儿童专科红线】牛黄解毒片 / 重感灵（安乃近）/ 羟甲唑啉(<6岁) / 强效激素药膏 / 他克莫司软膏(<2岁)",
      plainSummary: "婴幼儿禁用牛黄解毒片（含砷）与重感灵（安乃近）；6 岁以下禁用羟甲唑啉鼻喷防中毒低体温；2 岁以下常规禁用他克莫司软膏；婴幼儿薄嫩皮肤禁用强效卤米松药膏！",
      mechanism: "儿童肝肾解毒与皮肤屏障薄嫩，经皮与黏膜吸收比例远高于成人。",
      doctorQuestions: ["“儿科医生，针对孩子当前月龄，鼻塞/湿疹/上火最安全合规的儿童专属外用或口服药是哪款？”"],
      source: "NMPA 儿童用药安全警示 & 中国儿童特应性皮炎诊疗指南"
    },
    {
      id: "pop_elder_reserpine_tizanidine",
      population: "elderly",
      severity: "high",
      matchClasses: ["reserpine_drug", "beers_muscle_relaxant"],
      title: "【长辈 Beers 2023 专科警戒】北京降压0号（利血平）/ 替扎尼定（肌松药）：防抑郁、低血压与跌倒",
      plainSummary: "AGS Beers 2023 强烈建议老年人避免骨骼肌松弛药（强镇静跌倒骨折）及含利血平老式复方降压药（易诱发抑郁情绪、胃出血与体位低血压）。",
      mechanism: "中枢单胺耗竭与强抗胆碱/α2 中枢镇静抑制平衡反射。",
      doctorQuestions: ["“医生，家里长辈长期吃北京降压0号或腰腿痛肌松药，能否替换为对老年人更温和的现代一线方案？”"],
      source: "AGS Beers Criteria 2023"
    },
    {
      id: "pop_lac_tcm_estrogen",
      population: "lactating",
      severity: "high",
      matchClasses: ["arsenic_tcm", "metamizole_drug", "estrogen_hrt"],
      title: "【哺乳期红线】牛黄解毒片（含雄黄）/ 重感灵（安乃近）/ 雌二醇：哺乳期禁用或抑制泌乳！",
      plainSummary: "雄黄砷与安乃近代谢物均可进入乳汁危害婴儿造血与神经发育；含雌激素药物（补佳乐等）会显著抑制乳汁分泌，哺乳期均应避免！",
      mechanism: "毒性成分入乳蓄积及雌激素拮抗催乳素泌乳效应。",
      doctorQuestions: ["“医生，我正在哺乳期，上火或调理方案请务必避开含雄黄/安乃近及雌激素的药物。”"],
      source: "NIH LactMed Database & NMPA 说明书"
    }
  ],


  // ==================== 5B. V5.0 循证 What-If 低冲突讨论方案对比映射 ====================
  whatIfAlternatives: {
    ddi_clopidogrel_omeprazole: {
      removeIds: ["omeprazole"],
      addId: "pantoprazole",
      buttonLabel: "模拟对比：将奥美拉唑换为泮托拉唑复审（低 CYP2C19 干扰）",
      rationale: "ACC/AHA 与中国双抗护胃指南指出，泮托拉唑 / 雷贝拉唑对 CYP2C19 抑制极弱，不影响氯吡格雷抗血小板活化。"
    },
    ddi_egfr_ppi_ph: {
      removeIds: ["omeprazole", "pantoprazole"],
      addId: "famotidine",
      buttonLabel: "模拟对比：将拉唑类换为法莫替丁错开方案复审（减少胃酸 pH 阻断）",
      rationale: "NCCN 靶向药胃酸管理共识建议一代 EGFR-TKI 避免合用 PPI，若确需抑酸可与医生讨论改用短效法莫替丁并严格错开 12 小时。"
    },
    ddi_statin_clarithromycin: {
      removeIds: ["simvastatin", "atorvastatin"],
      addId: "rosuvastatin",
      buttonLabel: "模拟对比：将经 CYP3A4 他汀换为瑞舒伐他汀复审（非 3A4 路径）",
      rationale: "瑞舒伐他汀几乎不依赖 CYP3A4 代谢，与大环内酯类抗菌药或西柚汁的酶交互风险大幅降低。"
    },
    ddi_amlodipine_simvastatin: {
      removeIds: ["simvastatin"],
      addId: "rosuvastatin",
      buttonLabel: "模拟对比：将辛伐他汀换为瑞舒伐他汀复审（规避 20mg 封顶交互）",
      rationale: "非 CYP3A4 主代谢他汀（瑞舒伐他汀 / 匹伐他汀）与氨氯地平合用无 20mg 强制剂量封顶限制。"
    },
    ddi_arni_acei_angioedema: {
      removeIds: ["acei_pril"],
      addId: null,
      buttonLabel: "模拟对比：仅保留单一诺欣妥（移除重复普利类，须满 36h 洗脱）",
      rationale: "移除重叠普利类并确保满足 36 小时洗脱期，可消除双重缓激肽蓄积所致的致命血管性水肿红线。"
    },
    pop_elder_glyburide: {
      removeIds: ["xiaoke_wan"],
      addId: "sitagliptin_dpp4",
      buttonLabel: "模拟对比：将消渴丸换为西格列汀复审（老年 Beers 低低血糖方向）",
      rationale: "AGS Beers 2023 强烈建议老年人避免格列本脲（消渴丸），DPP-4 抑制剂（如西格列汀/利格列汀）低血糖风险显著更低。"
    },
    ddi_grapefruit_cyp3a4: {
      removeIds: ["grapefruit"],
      addId: null,
      buttonLabel: "模拟对比：日常饮食移除西柚 / 葡萄柚汁复审",
      rationale: "移除西柚汁可消除肠道 CYP3A4 不可逆抑制，避免他汀/降压药/移植药血药浓度异常波动。"
    },
    ddi_apap_alcohol: {
      removeIds: ["huoxiang_ethanol", "alcohol"],
      addId: null,
      buttonLabel: "模拟对比：移除含酒精藿香正气水 / 饮酒复审",
      rationale: "改选无酒精藿香正气软胶囊或严格戒酒，可消除 CYP2E1 肝毒性放大与双硫仑隐患。"
    },
    ddi_timolol_eye_asthma: {
      removeIds: ["timolol_eyedrop"],
      addId: "latanoprost_eyedrop",
      buttonLabel: "模拟对比：将噻吗洛尔滴眼液换为拉坦前列素滴眼液复审（无 β 阻滞）",
      rationale: "AAO 青光眼指南推荐哮喘/慢阻肺患者避开含 β 阻滞剂的噻吗洛尔滴眼液，优先评估前列腺素类似物（如拉坦前列素睡前 1 滴）。"
    }
  },

  // ==================== 5C. V5.0 家庭多成员照护药箱模板（本地零隐私） ====================
  familyProfiles: [
    {
      id: "profile_self",
      name: "本人默认药箱",
      roleTag: "常规成人",
      population: "adult",
      drugIds: [],
      unknownDrugs: [],
      labs: { age: "", sex: "male", scr: "", scrUnit: "μmol/L", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" },
      labHistory: [],
      symptomsText: ""
    },
    {
      id: "profile_dad",
      name: "爸爸（冠心病三高）",
      roleTag: "65岁+示范",
      population: "elderly",
      drugIds: ["clopidogrel", "omeprazole", "atorvastatin", "sacubitril_valsartan", "acei_pril", "metformin"],
      unknownDrugs: [],
      labs: { age: "68", sex: "male", scr: "128", scrUnit: "μmol/L", alt: "36", k: "4.7", ua: "410", fbg: "7.2", hba1c: "7.6", inr: "" },
      labHistory: [
        { date: "2026-06", egfr: 62.5, hba1c: 7.2, alt: 32, k: 4.3 },
        { date: "2026-09", egfr: 56.1, hba1c: 7.5, alt: 35, k: 4.5 },
        { date: "2026-12", egfr: 50.8, hba1c: 7.6, alt: 36, k: 4.7 }
      ],
      symptomsText: "近期换用新降压心衰药后偶尔头晕，想核对支架护胃药与老降压药有没有冲突。"
    },
    {
      id: "profile_mom",
      name: "妈妈（甲减骨松糖友）",
      roleTag: "65岁+排班",
      population: "elderly",
      drugIds: ["levothyroxine", "alendronate", "calcium_iron", "simvastatin", "acarbose", "hydrochlorothiazide"],
      unknownDrugs: [],
      labs: { age: "65", sex: "female", scr: "66", scrUnit: "μmol/L", alt: "28", k: "3.9", ua: "340", fbg: "6.8", hba1c: "7.1", inr: "" },
      labHistory: [
        { date: "2026-06", egfr: 84.0, hba1c: 7.4, alt: 26, k: 4.1 },
        { date: "2026-09", egfr: 83.2, hba1c: 7.2, alt: 27, k: 4.0 },
        { date: "2026-12", egfr: 82.8, hba1c: 7.1, alt: 28, k: 3.9 }
      ],
      symptomsText: "早上要吃好几种药，老分不清优甲乐、钙片和骨松药怎么错开时间。"
    },
    {
      id: "profile_preg",
      name: "孕期 / 备孕家人",
      roleTag: "孕期红线",
      population: "pregnant",
      drugIds: ["valproate", "ibuprofen"],
      unknownDrugs: [],
      labs: { age: "29", sex: "female", scr: "52", scrUnit: "μmol/L", alt: "22", k: "4.0", ua: "260", fbg: "4.9", hba1c: "", inr: "" },
      labHistory: [],
      symptomsText: "刚查出备孕/早孕，想立刻核对原有常备止痛药与专科药是否有致畸禁忌。"
    }
  ],

  // ==================== 5D. V5.0 处方 / 微信药单智能解析演示样例 ====================
  pasteSamples: [
    {
      label: "样例 1：老爸微信发来的支架+心衰药单",
      text: "儿子帮爸看看，医院新开了诺欣妥、波立维、洛赛克、立普妥，家里原来剩的依那普利和拜阿司匹林我早上也一起吃了，这样行不行？"
    },
    {
      label: "样例 2：妈妈出院小结 + 自购感冒药",
      text: "出院带药：优甲乐每日晨服、拜唐苹随餐、福善美每周一次、钙尔奇D；昨晚受凉自己又泡了999感冒灵，还吃了2片芬必得。"
    },
    {
      label: "样例 3：肿瘤随访靶向 + 抗真菌/止咳混吃",
      text: "肺癌复诊一直在吃泰瑞沙（奥希替尼）和易瑞沙换药记录，最近口腔真菌感染诊所开了氟康唑，晚上咳嗽又买了泰诺。"
    }
  ],

  // ==================== 6. 8 组一键体验高发场景（含肿瘤靶向 & 窄窗药） ====================
  presets: [
    {
      id: "preset_cold_liver",
      label: "场景1：感冒混吃伤肝",
      desc: "999感冒灵 + 泰诺 + 藿香正气水",
      population: "adult",
      drugIds: ["999_ganmaoling", "tylenol_compound", "huoxiang_ethanol"]
    },
    {
      id: "preset_triple_kidney",
      label: "场景2：老人三联伤肾",
      desc: "安博诺 + 珍菊降压片 + 布洛芬",
      population: "elderly",
      drugIds: ["irbesartan_hctz", "zhenju_jiangya", "ibuprofen"]
    },
    {
      id: "preset_stent_ppi",
      label: "场景3：支架护胃避坑",
      desc: "氯吡格雷 + 奥美拉唑 + 阿托伐他汀 + 西柚",
      population: "adult",
      drugIds: ["clopidogrel", "omeprazole", "atorvastatin", "grapefruit"]
    },
    {
      id: "preset_ssri_cough",
      label: "场景4：抗抑郁+感冒止咳",
      desc: "氟西汀/舍曲林 + 泰诺 + 艾司唑仑",
      population: "adult",
      drugIds: ["ssri_drug", "tylenol_compound", "benzo_sleep"]
    },
    {
      id: "preset_elder_herb",
      label: "场景5：长辈活血中药+抗凝",
      desc: "华法林 + 丹参/三七粉 + 消渴丸（Beers）",
      population: "elderly",
      drugIds: ["warfarin", "danshen_ginkgo", "xiaoke_wan"]
    },
    {
      id: "preset_preg_redline",
      label: "场景6：孕期致畸红线",
      desc: "沙坦类降压药 + 布洛芬 + 异维A酸",
      population: "pregnant",
      drugIds: ["arb_acei", "ibuprofen", "isotretinoin"]
    },
    {
      id: "preset_oncology_dtp",
      label: "场景7：肿瘤靶向药避坑",
      desc: "吉非替尼 + 奥美拉唑 + 奥希替尼 + 卡马西平",
      population: "adult",
      drugIds: ["gefitinib_erlotinib", "omeprazole", "osimertinib", "carbamazepine"]
    },
    {
      id: "preset_schedule_demo",
      label: "场景8：慢病科学排班演示",
      desc: "优甲乐 + 阿仑膦酸钠 + 钙片 + 辛伐他汀 + 阿卡波糖 + 利尿剂",
      population: "elderly",
      drugIds: ["levothyroxine", "alendronate", "calcium_iron", "simvastatin", "acarbose", "hydrochlorothiazide"]
    }
  ],

  // ==================== 7. 体检指标与 6 个月多期纵向趋势仿真样例 ====================
  labIndicators: [
    {
      key: "scr",
      name: "血肌酐 (Scr)",
      loinc: "2160-0",
      unitOptions: ["μmol/L", "mg/dL"],
      defaultUnit: "μmol/L",
      refText: "成人常见参考：男 57–97 / 女 41–73 μmol/L",
      plainMeaning: "反映肾脏过滤废物的核心指标。单看肌酐受肌肉量与年龄影响，须结合年龄性别按 CKD-EPI 2021 换算为 eGFR 精准评估。",
      tips: "eGFR 偏低时严避布洛芬等 NSAIDs，二甲双胍须按阈值减停。"
    },
    {
      key: "alt",
      name: "谷丙转氨酶 (ALT)",
      loinc: "1742-6",
      unitOptions: ["U/L"],
      defaultUnit: "U/L",
      refText: "成人常见参考：≤ 40 U/L",
      plainMeaning: "最灵敏的“肝细胞报警器”。>120 U/L（3×正常上限）提示显著肝损，须尽快就医排查。",
      tips: "肝酶显著升高严避饮酒、含对乙酰氨基酚药物，他汀须医生评估。"
    },
    {
      key: "k",
      name: "血钾 (K⁺)",
      loinc: "2823-3",
      unitOptions: ["mmol/L"],
      defaultUnit: "mmol/L",
      refText: "成人常见参考：3.5–5.0 mmol/L",
      plainMeaning: "维持心脏节律关键电解质，过高或过低均可能诱发危险心律失常。",
      tips: "沙坦/普利/螺内酯防高钾；氢氯噻嗪/珍菊/地高辛严防低钾。"
    },
    {
      key: "ua",
      name: "血尿酸 (UA)",
      loinc: "3084-1",
      unitOptions: ["μmol/L"],
      defaultUnit: "μmol/L",
      refText: "高尿酸切点：> 420 μmol/L",
      plainMeaning: "嘌呤代谢终产物，长期 >420 增痛风、尿路结石与肾负担风险。",
      tips: "噻嗪类利尿剂/珍菊降压片阻碍尿酸排泄，痛风人群可请医生评估替换。"
    },
    {
      key: "fbg",
      name: "空腹血糖 (FBG)",
      loinc: "1558-6",
      unitOptions: ["mmol/L"],
      defaultUnit: "mmol/L",
      refText: "常规参考：3.9–6.1 mmol/L",
      plainMeaning: "<3.9 为低血糖红线；≥7.0 须结合复查评估。",
      tips: "反复低血糖请带记录核对消渴丸、格列美脲等磺脲类剂量。"
    },
    {
      key: "hba1c",
      name: "糖化血红蛋白 (HbA1c)",
      loinc: "4548-4",
      unitOptions: ["%"],
      defaultUnit: "%",
      refText: "健康参考：< 6.0%（糖友控糖目标常见 <7.0%）",
      plainMeaning: "反映过去 2–3 个月平均血糖水平，也是糖尿病临床试验核心入组指标。",
      tips: "自动同步至临床试验预筛模块。"
    },
    {
      key: "inr",
      name: "凝血比值 (INR)",
      loinc: "6301-6",
      unitOptions: ["比值"],
      defaultUnit: "比值",
      refText: "未抗凝 0.8–1.2；华法林房颤目标 2.0–3.0",
      plainMeaning: "华法林抗凝强度监测金标准，>3.5 出血风险剧增。",
      tips: "INR 超标严禁叠加阿司匹林、布洛芬、甲硝唑或丹参三七，立刻联系抗凝门诊。"
    }
  ],

  // 仿真 6 个月多期随访趋势数据（零真实患者隐私，演示医疗大数据纵向监测能力）
  labHistoryPreset: [
    { date: "2026-06", egfr: 58.4, hba1c: 7.4, alt: 34, k: 4.4 },
    { date: "2026-09", egfr: 43.2, hba1c: 8.0, alt: 38, k: 4.9 },
    { date: "2026-12", egfr: 28.2, hba1c: 8.4, alt: 32, k: 5.6 }
  ],

  // ==================== 8. OpenFDA FAERS 精选信号参考 ====================
  faersSignals: [
    {
      drugId: "atorvastatin",
      openFdaQuery: "ATORVASTATIN",
      drugName: "阿托伐他汀（他汀类）",
      topEvents: [
        { pt: "肌痛 (Myalgia)", ror: 4.8, ci: "4.6–5.0", plain: "常见不良反应信号；伴明显无力或茶色尿须立即查肌酸激酶（CK）。", level: "high" },
        { pt: "横纹肌溶解 (Rhabdomyolysis)", ror: 9.2, ci: "8.7–9.8", plain: "罕见但极高特异度信号，联用克拉霉素/西柚风险骤增。", level: "high" },
        { pt: "肝酶升高 (Transaminases increased)", ror: 3.1, ci: "2.9–3.3", plain: "启药后 1–3 个月建议复查肝功能，>3×ULN 请医生评估。", level: "medium" }
      ]
    },
    {
      drugId: "osimertinib",
      openFdaQuery: "OSIMERTINIB",
      drugName: "奥希替尼（肺癌三代靶向药）",
      topEvents: [
        { pt: "间质性肺病 / 肺炎 (Interstitial lung disease)", ror: 14.6, ci: "13.5–15.8", plain: "EGFR-TKI 重点警戒信号！出现新发或加重干咳、气短发烧须立即就诊评估暂停。", level: "high" },
        { pt: "心电图 QTc 延长 (Electrocardiogram QT prolonged)", ror: 6.2, ci: "5.6–6.8", plain: "须避免联用其他延长 QT 药物（如胺碘酮/阿奇霉素）并定期复查心电图。", level: "high" },
        { pt: "甲沟炎 / 腹泻 / 皮疹 (Paronychia / Diarrhoea)", ror: 5.4, ci: "5.0–5.8", plain: "最常见可管理不良反应，做好皮肤保湿与对症护理可显著提升用药依从性。", level: "medium" }
      ]
    },
    {
      drugId: "metformin",
      openFdaQuery: "METFORMIN",
      drugName: "二甲双胍（双胍类）",
      topEvents: [
        { pt: "乳酸酸中毒 (Lactic acidosis)", ror: 18.4, ci: "17.6–19.2", plain: "极罕见但高特异度信号，主要集中于 eGFR<30 重度肾衰或严重缺氧人群。", level: "high" },
        { pt: "腹泻 / 恶心 (Diarrhoea / Nausea)", ror: 2.6, ci: "2.5–2.7", plain: "最常见胃肠不适，随餐服或换缓释片通常可显著缓解。", level: "medium" },
        { pt: "维生素 B12 缺乏 (Vitamin B12 deficiency)", ror: 4.2, ci: "3.9–4.5", plain: "长期服用（>2年）如出现手脚麻木可请医生复查血清 B12。", level: "medium" }
      ]
    },
    {
      drugId: "warfarin",
      openFdaQuery: "WARFARIN",
      drugName: "华法林（抗凝药）",
      topEvents: [
        { pt: "INR 异常升高 (INR increased)", ror: 26.5, ci: "25.4–27.6", plain: "高特异度抗凝信号，多见于合用甲硝唑/克拉霉素/胺碘酮或维K饮食突变。", level: "high" },
        { pt: "消化道出血 (Gastrointestinal haemorrhage)", ror: 7.4, ci: "7.1–7.7", plain: "首要出血风险，出现黑便或呕血须立即急诊。", level: "high" },
        { pt: "皮肤瘀斑 / 鼻衄 (Ecchymosis / Epistaxis)", ror: 5.1, ci: "4.8–5.4", plain: "轻中度出血前兆，提示提前复查 INR。", level: "medium" }
      ]
    },
    {
      drugId: "levofloxacin",
      openFdaQuery: "LEVOFLOXACIN",
      drugName: "左氧氟沙星（氟喹诺酮类）",
      topEvents: [
        { pt: "肌腱炎 / 肌腱断裂 (Tendonitis / Rupture)", ror: 16.8, ci: "15.9–17.7", plain: "FDA 黑框警告信号！跟腱痛肿须立即停换并减少负重。", level: "high" },
        { pt: "周围神经病变 (Neuropathy peripheral)", ror: 4.5, ci: "4.2–4.8", plain: "表现为手脚针刺感、烧灼感或麻木。", level: "medium" },
        { pt: "QT 间期延长 (QT prolonged)", ror: 3.4, ci: "3.1–3.7", plain: "联用其他延长 QT 药物或低血钾老人风险显著升高。", level: "medium" }
      ]
    }
  ],

  // ==================== 9. 临床试验白话预筛模板 & 病种映射 ====================
  diseaseQueryMap: {
    "糖尿病": "Type 2 Diabetes",
    "2型糖尿病": "Type 2 Diabetes",
    "肺癌": "Non-Small Cell Lung Cancer",
    "非小细胞肺癌": "Non-Small Cell Lung Cancer",
    "特应性皮炎": "Atopic Dermatitis",
    "湿疹": "Atopic Dermatitis",
    "乳腺癌": "Breast Cancer",
    "胃癌": "Gastric Cancer",
    "肝癌": "Hepatocellular Carcinoma",
    "高血压": "Hypertension",
    "心衰": "Heart Failure",
    "银屑病": "Psoriasis",
    "类风湿": "Rheumatoid Arthritis",
    "抑郁症": "Major Depressive Disorder",
    "阿尔茨海默": "Alzheimer Disease",
    "脂肪肝": "MASH"
  },

  clinicalTrials: [
    {
      id: "trial_t2dm",
      nctRef: "参考公开 III 期代谢病研究结构（支持下方实时检索 ClinicalTrials.gov 中国中心）",
      disease: "2 型糖尿病（T2DM）",
      enQuery: "Type 2 Diabetes",
      title: "新型双靶点周制剂降糖药 III 期多中心临床研究（白话预筛示范）",
      phase: "III 期",
      highlight: "每周一次皮下注射 · 同步评估降糖与减重获益 · 研究相关检查与用药由申办方承担",
      criteria: [
        { id: "t2dm_age", type: "inclusion", autoField: "age", autoEval: (ctx) => (ctx.age ? (ctx.age >= 18 && ctx.age <= 75 ? "yes" : "no") : null), question: "年龄是否在 18 至 75 周岁之间？", original: "Inclusion: Age ≥ 18 and ≤ 75 years at screening.", want: "yes" },
        { id: "t2dm_diag", type: "inclusion", question: "是否已由正规医院确诊为「2 型糖尿病」至少 6 个月？（非 1 型或妊娠期糖尿病）", original: "Inclusion: Confirmed diagnosis of Type 2 Diabetes Mellitus for ≥ 6 months.", want: "yes" },
        { id: "t2dm_hba1c", type: "inclusion", autoField: "hba1c", autoEval: (ctx) => (ctx.hba1c ? (ctx.hba1c >= 7.5 && ctx.hba1c <= 10.5 ? "yes" : "no") : null), question: "近 3 个月糖化血红蛋白（HbA1c）是否在 7.5% 至 10.5% 之间？", original: "Inclusion: HbA1c between 7.5% and 10.5% inclusive.", want: "yes" },
        { id: "t2dm_egfr", type: "inclusion", autoField: "egfr", autoEval: (ctx) => (ctx.egfr ? (ctx.egfr >= 45 ? "yes" : "no") : null), question: "肾功能是否基本稳定（eGFR ≥ 45 mL/min/1.73m²，无重度肾衰或透析）？", original: "Inclusion: eGFR ≥ 45 mL/min/1.73m² by CKD-EPI.", want: "yes" },
        { id: "t2dm_excl_panc", type: "exclusion", question: "【排除项核查】既往是否曾发生过「急/慢性胰腺炎」或「甲状腺髓样癌」病史？", original: "Exclusion: History of pancreatitis or medullary thyroid carcinoma.", want: "no" },
        { id: "t2dm_excl_hypo", type: "exclusion", question: "【排除项核查】近 6 个月是否发生过需他人急救的重度低血糖昏迷或酮症酸中毒（DKA）？", original: "Exclusion: Severe hypoglycemia or DKA within 6 months.", want: "no" }
      ],
      prepDocs: [
        "近 6 个月门诊病历或出院小结（体现 2 型糖尿病确诊时间）",
        "近 3 个月糖化血红蛋白（HbA1c）与肝肾功能化验单",
        "目前在用全部降糖药清单（可直接导出本应用门诊沟通卡或 FHIR JSON）"
      ]
    },
    {
      id: "trial_ad",
      nctRef: "参考公开 III 期免疫皮肤病研究结构（支持下方实时检索）",
      disease: "中重度特应性皮炎（AD）",
      enQuery: "Atopic Dermatitis",
      title: "新一代靶向白介素单抗治疗中重度特应性皮炎研究（白话预筛示范）",
      phase: "III 期",
      highlight: "针对外用药控制不佳的顽固湿疹/皮炎人群 · 评估皮损清除与瘙痒缓解",
      criteria: [
        { id: "ad_age", type: "inclusion", autoField: "age", autoEval: (ctx) => (ctx.age ? (ctx.age >= 18 && ctx.age <= 70 ? "yes" : "no") : null), question: "年龄是否在 18 至 70 周岁之间？", original: "Inclusion: Adults aged 18 to 70 years.", want: "yes" },
        { id: "ad_diag", type: "inclusion", question: "是否确诊「中重度特应性皮炎」满 1 年以上（全身多处反复红斑瘙痒）？", original: "Inclusion: Chronic moderate-to-severe atopic dermatitis ≥ 1 year.", want: "yes" },
        { id: "ad_topical", type: "inclusion", question: "既往规范外用激素药膏是否疗效不佳或无法耐受？", original: "Inclusion: Inadequate response or intolerance to topical corticosteroids.", want: "yes" },
        { id: "ad_excl_sys", type: "exclusion", question: "【排除项核查】近 4 周是否使用过系统性免疫抑制剂（环孢素/甲氨蝶呤/口服激素）？", original: "Exclusion: Systemic immunosuppressive therapy within 4 weeks.", want: "no" },
        { id: "ad_excl_tb", type: "exclusion", question: "【排除项核查】是否存在活动性肺结核、活动性乙肝/丙肝或未控制严重感染？", original: "Exclusion: Active TB, active HBV/HCV, or serious infection.", want: "no" }
      ],
      prepDocs: [
        "皮肤科既往确诊病历及外用药物治疗记录",
        "近期血常规、肝肾功能及感染筛查（如已有）",
        "近期皮损清晰照片及全身用药停药时间记录"
      ]
    },
    {
      id: "trial_nsclc",
      nctRef: "参考公开 II/III 期肿瘤靶向/ADC 研究结构（支持下方实时检索）",
      disease: "晚期非小细胞肺癌（NSCLC）",
      enQuery: "Non-Small Cell Lung Cancer",
      title: "新一代靶向抗体偶联药物（ADC）治疗经治晚期非小细胞肺癌研究（白话预筛示范）",
      phase: "II / III 期",
      highlight: "面向标准靶向或化疗进展后的晚期患者 · 需经肿瘤研究医生复核影像与基因报告",
      criteria: [
        { id: "nsclc_age", type: "inclusion", autoField: "age", autoEval: (ctx) => (ctx.age ? (ctx.age >= 18 ? "yes" : "no") : null), question: "年龄是否满 18 周岁？", original: "Inclusion: Age ≥ 18 years.", want: "yes" },
        { id: "nsclc_path", type: "inclusion", question: "是否经病理活检确诊不可手术切除局部晚期或转移性「非小细胞肺癌」？", original: "Inclusion: Histologically confirmed unresectable locally advanced or metastatic NSCLC.", want: "yes" },
        { id: "nsclc_gene", type: "inclusion", question: "是否已有正规基因检测报告（如 EGFR/ALK/HER2 等）且经标准治疗后进展？", original: "Inclusion: Documented actionable genomic alteration / progression after standard therapy.", want: "yes" },
        { id: "nsclc_ecog", type: "inclusion", question: "日常体力是否较好（能自由走动、生活自理，大致 ECOG 0–1 分）？", original: "Inclusion: ECOG performance status of 0 or 1.", want: "yes" },
        { id: "nsclc_excl_ild", type: "exclusion", question: "【排除项核查】既往是否曾有需要激素治疗的「间质性肺病（ILD）/ 非感染性肺炎」病史？", original: "Exclusion: History of ILD / pneumonitis requiring steroids.", want: "no" }
      ],
      prepDocs: [
        "完整病理诊断报告及正规 NGS 基因检测报告",
        "近 1–2 个月胸部/腹部增强 CT 及头颅 MRI 报告",
        "历次抗肿瘤方案起止时间、疗效评价及出院小结"
      ]
    }
  ]
};
