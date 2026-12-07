/**
 * 「药懂你（MedWise）」V2.5 循证医药结构化全量知识库（零后端直读模块）
 * 涵盖：
 *  - 48 项中国家庭高频中西药、复方中成药、活血中药、特殊用药及饮食因子
 *  - 26 条经典 DDI、三联伤肾、QT 延长、5-羟色胺综合征、洋地黄中毒、中西药冲突规则
 *  - 4 大特殊人群安全护栏（孕妇/备孕、哺乳期、儿童<18岁、≥65岁长辈 AGS Beers 2023）
 *  - 对乙酰氨基酚（APAP）单日典型累积剂量数据
 *  - 7 项核心体检指标与肝肾用药联动
 *  - 3 项白话临床试验预筛模板 + 中英文病种映射（供 ClinicalTrials.gov API v2 实时查询）
 *  - OpenFDA FAERS 代表药物不良事件信号参考（PRR / ROR，附实时 API 联动映射）
 */

window.MEDWISE_KB = {
  meta: {
    version: "2.5.0",
    updatedAt: "2026-12-07",
    sources: [
      "国家药品监督管理局（NMPA）公开药品说明书 & 不良反应信息通报",
      "OpenFDA Drug Labeling & FAERS 公开数据",
      "AGS Beers Criteria 2023（美国老年医学会老年潜在不适当用药准则）",
      "KDIGO 2024 CKD 指南（CKD-EPI 2021 无种族因子 eGFR 公式）",
      "ClinicalTrials.gov REST API v2 公开在招临床试验库"
    ]
  },

  // ==================== 1. 特殊人群定义 ====================
  populations: [
    { id: "adult", label: "普通成人", badge: "常规", desc: "18–64 岁非孕哺常规成人" },
    { id: "pregnant", label: "孕妇 / 备孕", badge: "致畸红线", desc: "妊娠期或近期备孕，严查致畸与胎盘毒性" },
    { id: "lactating", label: "哺乳期", badge: "入乳筛查", desc: "母乳喂养期，关注乳汁分泌与抑制泌乳风险" },
    { id: "pediatric", label: "儿童 / 青少年(<18岁)", badge: "成长护栏", desc: "严防瑞氏综合征、软骨损伤与复方过量" },
    { id: "elderly", label: "65岁+长辈", badge: "Beers 2023", desc: "启用 AGS Beers 准则，严查跌倒、低血糖与抗胆碱风险" }
  ],

  // ==================== 2. 48 项高频药品、复方中成药、中药与饮食因子 ====================
  drugs: [
    // --- A. 复方感冒药 / 含西药中成药 / 解热镇痛 ---
    {
      id: "999_ganmaoling",
      name: "999感冒灵颗粒",
      enName: "ACETAMINOPHEN",
      aliases: ["感冒灵", "三九感冒灵", "ganmaoling", "999"],
      category: "复方中成药（含西药）",
      isPatentWithWestern: true,
      apapDailyMg: 600, // 常规1袋含200mg × 3次/日 = 600mg
      apapUnitNote: "每袋含对乙酰氨基酚 200mg（常规3袋/日≈600mg）",
      ingredients: ["acetaminophen", "chlorpheniramine", "caffeine"],
      ingredientLabels: ["对乙酰氨基酚（200mg/袋）", "马来酸氯苯那敏（4mg/袋）", "咖啡因", "三叉苦/野菊花等"],
      enzymes: ["CYP2E1"],
      classes: ["otc_cold", "first_gen_antihistamine"],
      tip: "含解热镇痛西药对乙酰氨基酚与第一代抗组胺药氯苯那敏，切勿与其他感冒药或退烧药叠加。",
      source: "NMPA 公开药品说明书（感冒灵颗粒）"
    },
    {
      id: "vc_yinqiao",
      name: "维C银翘片",
      enName: "ACETAMINOPHEN",
      aliases: ["维c银翘片", "银翘片", "vcyinqiao"],
      category: "复方中成药（含西药）",
      isPatentWithWestern: true,
      apapDailyMg: 630, // 每次2片×3次=6片×105mg=630mg
      apapUnitNote: "每片含对乙酰氨基酚 105mg（常规6片/日≈630mg）",
      ingredients: ["acetaminophen", "chlorpheniramine"],
      ingredientLabels: ["对乙酰氨基酚（105mg/片）", "马来酸氯苯那敏（1.05mg/片）", "维生素C", "金银花/连翘等"],
      enzymes: ["CYP2E1"],
      classes: ["otc_cold", "first_gen_antihistamine"],
      tip: "国家药监局不良反应通报重点提示：内含对乙酰氨基酚与氯苯那敏，严禁与同类复方感冒药合用。",
      source: "NMPA 药品不良反应信息通报 & 公开说明书"
    },
    {
      id: "gankang",
      name: "感康 / 快克（复方氨酚烷胺片）",
      enName: "ACETAMINOPHEN",
      aliases: ["感康", "快克", "复方氨酚烷胺", "氨酚烷胺", "gankang", "kuaike"],
      category: "复方西药感冒药",
      isPatentWithWestern: false,
      apapDailyMg: 500, // 每次1片×2次=500mg
      apapUnitNote: "每片含对乙酰氨基酚 250mg（常规2片/日≈500mg）",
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
      apapDailyMg: 1300, // 每片325mg × 4次/日 = 1300mg
      apapUnitNote: "每片含对乙酰氨基酚 325mg（常规4片/日≈1300mg）",
      ingredients: ["acetaminophen", "chlorpheniramine", "pseudoephedrine", "dextromethorphan"],
      ingredientLabels: ["对乙酰氨基酚（325mg）", "盐酸伪麻黄碱", "氢溴酸右美沙芬", "马来酸氯苯那敏"],
      enzymes: ["CYP2E1", "CYP2D6"],
      classes: ["otc_cold", "first_gen_antihistamine", "dextromethorphan_drug", "sympathomimetic"],
      tip: "同时含对乙酰氨基酚、镇咳成分右美沙芬及收缩血管成分伪麻黄碱，高血压及服抗抑郁药人群须严查冲突。",
      source: "NMPA 公开药品说明书（酚麻美敏片）"
    },
    {
      id: "acetaminophen_single",
      name: "对乙酰氨基酚片（必理通/扑热息痛）",
      enName: "ACETAMINOPHEN",
      aliases: ["扑热息痛", "必理通", "泰诺林", "乙酰氨基酚", "duiyixian"],
      category: "解热镇痛药",
      isPatentWithWestern: false,
      apapDailyMg: 1500, // 常规500mg × 3次 = 1500mg
      apapUnitNote: "每片通常含 500mg（按3次/日估算≈1500mg）",
      ingredients: ["acetaminophen"],
      ingredientLabels: ["对乙酰氨基酚（500mg/片）"],
      enzymes: ["CYP2E1"],
      classes: ["analgesic_apap"],
      tip: "单方退烧止痛药，国内 OTC 说明书建议成人24小时总量不超过 2g（严禁超过 4g），饮酒或肝损者减量慎用。",
      source: "NMPA 说明书 & OpenFDA Acetaminophen Label"
    },
    {
      id: "dextromethorphan_single",
      name: "右美沙芬（氢溴酸右美沙芬片/糖浆）",
      enName: "DEXTROMETHORPHAN",
      aliases: ["右美沙芬", "镇咳糖浆", "youmeishafen"],
      category: "中枢镇咳药",
      isPatentWithWestern: false,
      ingredients: ["dextromethorphan"],
      ingredientLabels: ["氢溴酸右美沙芬"],
      enzymes: ["CYP2D6"],
      classes: ["dextromethorphan_drug"],
      tip: "干咳常用镇咳药，现已列管；严禁与 SSRI/SNRI 抗抑郁药合用（防 5-羟色胺综合征），低龄儿童慎用。",
      source: "NMPA 说明书 & OpenFDA Dextromethorphan Warning"
    },
    {
      id: "ibuprofen",
      name: "布洛芬（芬必得/美林）",
      enName: "IBUPROFEN",
      aliases: ["芬必得", "美林", "布洛芬缓释胶囊", "buluofen"],
      category: "非甾体抗炎药（NSAIDs）",
      isPatentWithWestern: false,
      ingredients: ["ibuprofen"],
      ingredientLabels: ["布洛芬"],
      enzymes: ["CYP2C9"],
      classes: ["nsaid"],
      tip: "餐后服用减轻胃刺激；肾功下降、消化道溃疡史、孕中晚期（≥20周）及与沙坦+利尿剂三联时须警惕。",
      source: "NMPA 说明书 & OpenFDA Ibuprofen Label"
    },
    {
      id: "diclofenac",
      name: "双氯芬酸钠（扶他林片/缓释片）",
      enName: "DICLOFENAC",
      aliases: ["扶他林", "双氯芬酸", "shuanglvfensuan"],
      category: "非甾体抗炎药（NSAIDs）",
      isPatentWithWestern: false,
      ingredients: ["diclofenac"],
      ingredientLabels: ["双氯芬酸钠"],
      enzymes: ["CYP2C9"],
      classes: ["nsaid"],
      tip: "严禁与其他 NSAIDs（布洛芬/塞来昔布）叠加，防胃出血、心血管与肾脏损伤风险。",
      source: "OpenFDA Diclofenac Label"
    },
    {
      id: "celecoxib",
      name: "塞来昔布（西乐葆）",
      enName: "CELECOXIB",
      aliases: ["西乐葆", "塞来昔布胶囊", "sailaixibu"],
      category: "非甾体抗炎药（COX-2 抑制剂）",
      isPatentWithWestern: false,
      ingredients: ["celecoxib"],
      ingredientLabels: ["塞来昔布"],
      enzymes: ["CYP2C9"],
      classes: ["nsaid"],
      tip: "胃肠道刺激相对较轻，但仍属 NSAIDs，磺胺过敏史者禁用，肾功能下降及妊娠中晚期慎用/避免。",
      source: "OpenFDA Celecoxib Label"
    },

    // --- B. 心血管 / 抗栓 / 降脂 / 降压 / 抗心律失常 ---
    {
      id: "aspirin",
      name: "阿司匹林肠溶片（拜阿司匹林）",
      enName: "ASPIRIN",
      aliases: ["拜阿司匹林", "阿司匹林", "asipilin"],
      category: "抗血小板药",
      isPatentWithWestern: false,
      ingredients: ["aspirin"],
      ingredientLabels: ["阿司匹林（小剂量多为100mg）"],
      enzymes: ["COX-1"],
      classes: ["antiplatelet", "salicylate"],
      tip: "肠溶片建议餐前整片吞服；儿童发热严禁擅用（防瑞氏综合征）；长期服用注意观察黑便与瘀斑。",
      source: "NMPA 说明书 & AHA/ESC 抗血小板指南"
    },
    {
      id: "clopidogrel",
      name: "氯吡格雷（波立维/泰嘉）",
      enName: "CLOPIDOGREL",
      aliases: ["波立维", "泰嘉", "硫酸氢氯吡格雷", "lvbigelei"],
      category: "抗血小板药",
      isPatentWithWestern: false,
      ingredients: ["clopidogrel"],
      ingredientLabels: ["硫酸氢氯吡格雷"],
      enzymes: ["CYP2C19"],
      classes: ["antiplatelet", "cyp2c19_prodrug"],
      tip: "前体药物，高度依赖 CYP2C19 激活，切忌与强 CYP2C19 抑制剂（奥美拉唑/艾司奥美拉唑）不当联用。",
      source: "OpenFDA Clopidogrel Boxed Warning"
    },
    {
      id: "warfarin",
      name: "华法林钠",
      enName: "WARFARIN",
      aliases: ["华法林", "huafalin"],
      category: "口服抗凝药",
      isPatentWithWestern: false,
      ingredients: ["warfarin"],
      ingredientLabels: ["华法林钠"],
      enzymes: ["CYP2C9", "CYP3A4"],
      classes: ["anticoagulant", "teratogen_high"],
      tip: "治疗窗极窄，易受抗菌药、止痛药、丹参/银杏等活血中药及绿叶菜维K波动影响，孕期禁用，需定期查 INR。",
      source: "OpenFDA Warfarin Label"
    },
    {
      id: "atorvastatin",
      name: "阿托伐他汀钙（立普妥）",
      enName: "ATORVASTATIN",
      aliases: ["立普妥", "阿托伐他汀", "他汀", "atuofatating"],
      category: "调脂药（他汀类）",
      isPatentWithWestern: false,
      ingredients: ["atorvastatin"],
      ingredientLabels: ["阿托伐他汀钙"],
      enzymes: ["CYP3A4"],
      classes: ["statin", "cyp3a4_substrate"],
      tip: "经 CYP3A4 代谢，出现不明原因全身肌肉酸痛无力或茶色尿时及时就医查肌酸激酶（CK）；妊娠期停用。",
      source: "OpenFDA Atorvastatin Label"
    },
    {
      id: "simvastatin",
      name: "辛伐他汀（舒降之）",
      enName: "SIMVASTATIN",
      aliases: ["舒降之", "辛伐他汀", "xinfatating"],
      category: "调脂药（他汀类）",
      isPatentWithWestern: false,
      ingredients: ["simvastatin"],
      ingredientLabels: ["辛伐他汀"],
      enzymes: ["CYP3A4"],
      classes: ["statin", "cyp3a4_substrate", "simvastatin_special"],
      tip: "高度依赖 CYP3A4，严禁联用克拉霉素/伊曲康唑及西柚汁；与氨氯地平合用时日剂量一般不超 20mg。",
      source: "OpenFDA Simvastatin Contraindications"
    },
    {
      id: "amlodipine",
      name: "氨氯地平（络活喜）",
      enName: "AMLODIPINE",
      aliases: ["络活喜", "苯磺酸氨氯地平", "氨氯地平", "anlvdiping"],
      category: "降压药（钙通道阻滞剂）",
      isPatentWithWestern: false,
      ingredients: ["amlodipine"],
      ingredientLabels: ["苯磺酸氨氯地平"],
      enzymes: ["CYP3A4"],
      classes: ["ccb", "antihypertensive", "amlodipine_drug"],
      tip: "长效平稳降压药，常见脚踝轻度水肿；联用辛伐他汀时需医生控制辛伐他汀日剂量 ≤ 20mg。",
      source: "OpenFDA Amlodipine & Simvastatin Labeling"
    },
    {
      id: "nifedipine",
      name: "硝苯地平控释片（拜新同）",
      enName: "NIFEDIPINE",
      aliases: ["拜新同", "硝苯地平", "xiaobendiping"],
      category: "降压药（钙通道阻滞剂）",
      isPatentWithWestern: false,
      ingredients: ["nifedipine"],
      ingredientLabels: ["硝苯地平"],
      enzymes: ["CYP3A4"],
      classes: ["ccb", "antihypertensive", "cyp3a4_substrate"],
      tip: "控释片须整片吞服，不可掰开嚼碎；服药期间避免西柚/葡萄柚汁，以免血压过度骤降。",
      source: "NMPA 说明书（硝苯地平控释片）"
    },
    {
      id: "arb_acei",
      name: "缬沙坦 / 厄贝沙坦 / 依那普利（沙坦/普利类）",
      enName: "VALSARTAN",
      aliases: ["缬沙坦", "厄贝沙坦", "氯沙坦", "依那普利", "培哚普利", "沙坦", "普利", "xieshatan"],
      category: "降压药（ACEI / ARB）",
      isPatentWithWestern: false,
      ingredients: ["raas_blocker"],
      ingredientLabels: ["普利类 / 沙坦类血管紧张素系统抑制剂"],
      enzymes: ["RAAS"],
      classes: ["raas", "antihypertensive", "teratogen_high"],
      tip: "妊娠期绝对禁用（FDA 黑框致畸警告）；注意监测血钾，避免与利尿剂+布洛芬组成三联伤肾。",
      source: "中国高血压防治指南 & OpenFDA Boxed Warning"
    },
    {
      id: "irbesartan_hctz",
      name: "厄贝沙坦氢氯噻嗪片（安博诺）",
      enName: "IRBESARTAN",
      aliases: ["安博诺", "复代文", "缬沙坦氢氯噻嗪", "anbonuo"],
      category: "复方降压药（ARB+利尿剂）",
      isPatentWithWestern: false,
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
      ingredients: ["hydrochlorothiazide", "clonidine"],
      ingredientLabels: ["氢氯噻嗪（5mg/片）", "盐酸可乐定（0.03mg/片）", "野菊花/珍珠层粉/芦丁"],
      enzymes: ["Renal-NCC"],
      classes: ["diuretic", "antihypertensive", "central_alpha_elderly"],
      tip: "含西药利尿剂氢氯噻嗪及中枢降压药可乐定！不可与安博诺等复方降压药叠加；长辈警惕体位性低血压跌倒。",
      source: "NMPA 药品不良反应信息通报 & Beers 2023"
    },
    {
      id: "hydrochlorothiazide",
      name: "氢氯噻嗪片 / 呋塞米（排钾利尿剂）",
      enName: "HYDROCHLOROTHIAZIDE",
      aliases: ["氢氯噻嗪", "双氢克尿噻", "呋塞米", "速尿", "qinglvsaqin", "fusaimi"],
      category: "排钾利尿剂",
      isPatentWithWestern: false,
      ingredients: ["hydrochlorothiazide"],
      ingredientLabels: ["排钾利尿剂（氢氯噻嗪 / 呋塞米）"],
      enzymes: ["Renal-K+"],
      classes: ["diuretic", "antihypertensive"],
      tip: "定期监测血钾与尿酸；联用地高辛时低钾可致致命洋地黄中毒；与沙坦+布洛芬合用触发三联伤肾。",
      source: "OpenFDA Hydrochlorothiazide Label"
    },
    {
      id: "spironolactone",
      name: "螺内酯（安体舒通）",
      enName: "SPIRONOLACTONE",
      aliases: ["螺内酯", "安体舒通", "luoneizhi"],
      category: "保钾利尿剂",
      isPatentWithWestern: false,
      ingredients: ["spironolactone"],
      ingredientLabels: ["螺内酯"],
      enzymes: ["RAAS"],
      classes: ["k_sparing_diuretic", "antihypertensive"],
      tip: "保钾利尿，切忌随意自行补钾或吃高钾低钠盐，与沙坦/普利联用时务必按期抽血查血钾。",
      source: "OpenFDA Spironolactone Label"
    },
    {
      id: "digoxin",
      name: "地高辛片",
      enName: "DIGOXIN",
      aliases: ["地高辛", "洋地黄", "digaoxin"],
      category: "强心苷类（心衰/房颤）",
      isPatentWithWestern: false,
      ingredients: ["digoxin"],
      ingredientLabels: ["地高辛"],
      enzymes: ["P-gp"],
      classes: ["digoxin_drug"],
      tip: "安全窗极窄！出现黄绿视、恶心呕吐或心率过慢须立刻就医查血药浓度；低血钾及联用克拉霉素/胺碘酮极易中毒。",
      source: "OpenFDA Digoxin Label & Beers 2023"
    },
    {
      id: "amiodarone",
      name: "胺碘酮（可达龙）",
      enName: "AMIODARONE",
      aliases: ["胺碘酮", "可达龙", "andiantong"],
      category: "抗心律失常药",
      isPatentWithWestern: false,
      ingredients: ["amiodarone"],
      ingredientLabels: ["盐酸胺碘酮"],
      enzymes: ["CYP3A4", "CYP2C9", "P-gp", "hERG-QT"],
      classes: ["qt_prolonging", "pgp_inhibitor", "amiodarone_drug"],
      tip: "半衰期极长且相互作用广泛，易延长 QT 间期并与华法林、地高辛、部分抗菌药产生高危冲突，孕哺期避免。",
      source: "OpenFDA Amiodarone Boxed Warning"
    },
    {
      id: "nitrate",
      name: "硝酸甘油 / 单硝酸异山梨酯（欣康）",
      enName: "NITROGLYCERIN",
      aliases: ["硝酸甘油", "单硝酸异山梨酯", "欣康", "xiaosuanganyou"],
      category: "硝酸酯类（冠心病用药）",
      isPatentWithWestern: false,
      ingredients: ["nitrate"],
      ingredientLabels: ["硝酸酯类血管扩张药"],
      enzymes: ["NO-cGMP"],
      classes: ["nitrate"],
      tip: "绝对禁止与西地那非、他达拉非等 PDE5 抑制剂同服，否则可致致命性难治低血压！",
      source: "OpenFDA Nitroglycerin Contraindications"
    },
    {
      id: "pde5i",
      name: "西地那非 / 他达拉非（万艾可/希爱力）",
      enName: "SILDENAFIL",
      aliases: ["西地那非", "他达拉非", "万艾可", "希爱力", "金戈", "xidinafei"],
      category: "PDE5 抑制剂",
      isPatentWithWestern: false,
      ingredients: ["pde5i"],
      ingredientLabels: ["西地那非 / 他达拉非"],
      enzymes: ["NO-cGMP", "CYP3A4"],
      classes: ["pde5i"],
      tip: "绝对禁止与硝酸甘油/单硝酸异山梨酯等硝酸酯类心脏药联用！",
      source: "OpenFDA Sildenafil Contraindications"
    },

    // --- C. 消化 / 内分泌 / 痛风 / 精神神经 / 皮肤 ---
    {
      id: "omeprazole",
      name: "奥美拉唑 / 艾司奥美拉唑（洛赛克/耐信）",
      enName: "OMEPRAZOLE",
      aliases: ["奥美拉唑", "艾司奥美拉唑", "洛赛克", "耐信", "aomeilazuo"],
      category: "质子泵抑制剂（护胃药）",
      isPatentWithWestern: false,
      ingredients: ["omeprazole"],
      ingredientLabels: ["奥美拉唑 / 艾司奥美拉唑"],
      enzymes: ["CYP2C19"],
      classes: ["ppi_strong_cyp2c19"],
      tip: "强效 CYP2C19 抑制剂，正在服用氯吡格雷的患者建议由医生评估换为泮托拉唑或雷贝拉唑。",
      source: "OpenFDA Omeprazole Drug Interactions"
    },
    {
      id: "pantoprazole",
      name: "泮托拉唑 / 雷贝拉唑",
      enName: "PANTOPRAZOLE",
      aliases: ["泮托拉唑", "雷贝拉唑", "pantuolazuo"],
      category: "质子泵抑制剂（护胃药）",
      isPatentWithWestern: false,
      ingredients: ["pantoprazole"],
      ingredientLabels: ["泮托拉唑 / 雷贝拉唑"],
      enzymes: ["Non-CYP2C19"],
      classes: ["ppi_weak_cyp2c19"],
      tip: "对 CYP2C19 影响较小，常作为合并使用氯吡格雷时的胃黏膜保护替代选项之一（遵医嘱）。",
      source: "OpenFDA Pantoprazole Label"
    },
    {
      id: "metformin",
      name: "二甲双胍（格华止）",
      enName: "METFORMIN",
      aliases: ["二甲双胍", "格华止", "erjiashuanggua"],
      category: "降糖药（双胍类）",
      isPatentWithWestern: false,
      ingredients: ["metformin"],
      ingredientLabels: ["盐酸二甲双胍"],
      enzymes: ["Renal-OCT2"],
      classes: ["biguanide"],
      tip: "eGFR < 30 禁用；30–44 慎用减量；行含碘造影剂增强 CT 检查前后须提前告知医生评估暂停。",
      source: "OpenFDA Metformin Boxed Warning & ADA 指南"
    },
    {
      id: "xiaoke_wan",
      name: "消渴丸",
      enName: "GLYBURIDE",
      aliases: ["消渴丸", "xiaokewan"],
      category: "复方中成药（含西药）",
      isPatentWithWestern: true,
      ingredients: ["sulfonylurea", "glibenclamide"],
      ingredientLabels: ["格列本脲（2.5mg/10丸，强效磺脲降糖西药！）", "葛根/地黄/黄芪等"],
      enzymes: ["CYP2C9"],
      classes: ["sulfonylurea", "beers_glyburide"],
      tip: "内含强效长效西药格列本脲！严禁与格列美脲/格列齐特叠加；AGS Beers 准则强烈建议 65 岁以上老人避免使用，防持久致命低血糖。",
      source: "NMPA 消渴丸说明书 & AGS Beers Criteria 2023"
    },
    {
      id: "sulfonylurea_drug",
      name: "格列美脲 / 格列齐特（亚莫利/达美康）",
      enName: "GLIMEPIRIDE",
      aliases: ["格列美脲", "格列齐特", "达美康", "亚莫利", "geliemeinao"],
      category: "降糖药（磺脲类）",
      isPatentWithWestern: false,
      ingredients: ["sulfonylurea"],
      ingredientLabels: ["磺脲类促胰岛素分泌剂"],
      enzymes: ["CYP2C9"],
      classes: ["sulfonylurea"],
      tip: "按时进餐、切勿空腹饮酒，严禁与消渴丸叠加，警惕出冷汗、心慌、手抖等低血糖前兆。",
      source: "中国2型糖尿病防治指南"
    },
    {
      id: "levothyroxine",
      name: "左甲状腺素钠（优甲乐）",
      enName: "LEVOTHYROXINE",
      aliases: ["优甲乐", "左甲状腺素", "youjiale"],
      category: "甲状腺激素类",
      isPatentWithWestern: false,
      ingredients: ["levothyroxine"],
      ingredientLabels: ["左甲状腺素钠"],
      enzymes: ["GI-Chelation"],
      classes: ["thyroid"],
      tip: "清晨空腹早餐前 30–60 分钟清水单服；与钙片、铁剂、豆浆或铝碳酸镁须间隔至少 4 小时。",
      source: "NMPA 说明书（左甲状腺素钠片）"
    },
    {
      id: "allopurinol",
      name: "别嘌醇片",
      enName: "ALLOPURINOL",
      aliases: ["别嘌醇", "降尿酸", "biepiaochun"],
      category: "降尿酸药（XO 抑制剂）",
      isPatentWithWestern: false,
      ingredients: ["allopurinol"],
      ingredientLabels: ["别嘌醇"],
      enzymes: ["Xanthine-Oxidase"],
      classes: ["xo_inhibitor"],
      tip: "汉族人群启药前医生常建议筛查 HLA-B*5801 基因防严重皮疹；严禁与硫唑嘌呤未经大幅减量直接联用！",
      source: "OpenFDA Allopurinol Label & CPIC Guideline"
    },
    {
      id: "azathioprine",
      name: "硫唑嘌呤片",
      enName: "AZATHIOPRINE",
      aliases: ["硫唑嘌呤", "liuzuopiaoling"],
      category: "免疫抑制剂",
      isPatentWithWestern: false,
      ingredients: ["azathioprine"],
      ingredientLabels: ["硫唑嘌呤（经 6-MP 代谢）"],
      enzymes: ["Xanthine-Oxidase"],
      classes: ["thiopurine"],
      tip: "与别嘌醇/非布司他合用会阻断其代谢失活，极易导致致命性重度骨髓抑制（白细胞骤降）！",
      source: "OpenFDA Azathioprine Boxed Warning"
    },
    {
      id: "ssri_drug",
      name: "舍曲林 / 氟西汀 / 西酞普兰（SSRI 抗抑郁药）",
      enName: "SERTRALINE",
      aliases: ["舍曲林", "氟西汀", "百优解", "西酞普兰", "艾司西酞普兰", "左洛复", "shequlin", "fuxiting"],
      category: "抗抑郁药（SSRI 类）",
      isPatentWithWestern: false,
      ingredients: ["ssri"],
      ingredientLabels: ["选择性 5-羟色胺再摄取抑制剂（SSRI）"],
      enzymes: ["CYP2D6", "5-HT", "hERG-QT"],
      classes: ["ssri", "serotonergic"],
      tip: "服药期间感冒切忌随意买含右美沙芬的止咳药/泰诺（防 5-羟色胺综合征）；西酞普兰还需留意 QT 间期延长风险。",
      source: "OpenFDA Sertraline & Fluoxetine Labels"
    },
    {
      id: "benzo_sleep",
      name: "艾司唑仑 / 地西泮 / 阿普唑仑（安定类安眠药）",
      enName: "DIAZEPAM",
      aliases: ["艾司唑仑", "地西泮", "安定", "阿普唑仑", "舒乐安定", "aisizuolun", "anding"],
      category: "镇静催眠药（苯二氮䓬类）",
      isPatentWithWestern: false,
      ingredients: ["benzodiazepine"],
      ingredientLabels: ["苯二氮䓬类镇静催眠药"],
      enzymes: ["CYP3A4", "GABA-A"],
      classes: ["cns_depressant", "beers_benzo"],
      tip: "严禁与酒精、含阿片甘草片或氯苯那敏叠加防呼吸抑制；AGS Beers 2023 强烈建议老年人避免使用，防跌倒骨折与谵妄。",
      source: "OpenFDA Benzodiazepine Boxed Warning & Beers 2023"
    },
    {
      id: "isotretinoin",
      name: "异维A酸软胶囊（泰尔丝）",
      enName: "ISOTRETINOIN",
      aliases: ["异维A酸", "泰尔丝", "治痘药", "yiweiasuan", "taiersi"],
      category: "皮肤科维甲酸类（重度痤疮）",
      isPatentWithWestern: false,
      ingredients: ["isotretinoin"],
      ingredientLabels: ["异维A酸"],
      enzymes: ["Retinoid-Receptor"],
      classes: ["teratogen_extreme", "retinoid"],
      tip: "极强致畸红线！育龄女性服药前、服药期间及停药后至少 1–3 个月内必须严格避孕，哺乳期禁用，服药期勿献血，避开四环素类抗菌药。",
      source: "NMPA 异维A酸说明书 & FDA iPLEDGE 致畸警示"
    },
    {
      id: "oral_contraceptive",
      name: "短效口服避孕药（优思明/优思悦/妈富隆）",
      enName: "ETHINYL ESTRADIOL",
      aliases: ["优思明", "优思悦", "妈富隆", "避孕药", "yousiming"],
      category: "复方激素避孕药",
      isPatentWithWestern: false,
      ingredients: ["estrogen_progestin"],
      ingredientLabels: ["屈螺酮/去氧孕烯 + 炔雌醇"],
      enzymes: ["CYP3A4"],
      classes: ["hormonal_contraceptive", "cyp3a4_substrate"],
      tip: "合并强 CYP3A4 诱导剂（如贯叶连翘/圣约翰草、利福平）会导致避孕失败；35岁以上吸烟女性血栓风险升高。",
      source: "OpenFDA Combined Oral Contraceptive Label"
    },

    // --- D. 抗菌药物 ---
    {
      id: "cephalosporin",
      name: "头孢类抗菌药（头孢哌酮/头孢曲松/头孢呋辛）",
      enName: "CEFOPERAZONE",
      aliases: ["头孢", "头孢克肟", "头孢哌酮", "头孢曲松", "头孢呋辛", "toubao"],
      category: "抗菌药物",
      isPatentWithWestern: false,
      ingredients: ["cephalosporin"],
      ingredientLabels: ["头孢菌素类"],
      enzymes: ["ALDH"],
      classes: ["disulfiram_risk"],
      tip: "用药期间及停药后至少 7 天内，严禁饮酒及服用含乙醇的藿香正气水，严防双硫仑样反应。",
      source: "抗菌药物临床应用指导原则"
    },
    {
      id: "metronidazole",
      name: "甲硝唑 / 替硝唑",
      enName: "METRONIDAZOLE",
      aliases: ["甲硝唑", "替硝唑", "奥硝唑", "jiaxiaozuo"],
      category: "硝基咪唑类抗菌药",
      isPatentWithWestern: false,
      ingredients: ["metronidazole"],
      ingredientLabels: ["甲硝唑 / 替硝唑"],
      enzymes: ["ALDH", "CYP2C9"],
      classes: ["disulfiram_risk", "cyp2c9_inhibitor"],
      tip: "用药期间及停药后 3–7 天内严禁接触酒精（含藿香正气水）；同时强效增强华法林抗凝作用致出血风险飙升。",
      source: "OpenFDA Metronidazole Label"
    },
    {
      id: "clarithromycin",
      name: "克拉霉素 / 红霉素",
      enName: "CLARITHROMYCIN",
      aliases: ["克拉霉素", "红霉素", "kelameisu"],
      category: "大环内酯类抗菌药",
      isPatentWithWestern: false,
      ingredients: ["clarithromycin"],
      ingredientLabels: ["克拉霉素 / 红霉素"],
      enzymes: ["CYP3A4", "P-gp", "hERG-QT"],
      classes: ["strong_cyp3a4_inhibitor", "pgp_inhibitor", "qt_prolonging"],
      tip: "强效 CYP3A4 与 P-gp 抑制剂，联用他汀、地高辛、华法林或胺碘酮时风险极高。",
      source: "OpenFDA Clarithromycin Drug Interactions"
    },
    {
      id: "azithromycin",
      name: "阿奇霉素（希舒美）",
      enName: "AZITHROMYCIN",
      aliases: ["阿奇霉素", "希舒美", "aqimeisu"],
      category: "大环内酯类抗菌药",
      isPatentWithWestern: false,
      ingredients: ["azithromycin"],
      ingredientLabels: ["阿奇霉素"],
      enzymes: ["hERG-QT"],
      classes: ["qt_prolonging"],
      tip: "虽不强抑制 CYP3A4，但有明确的 QT 间期延长风险，与胺碘酮、左氧氟沙星等合用须警惕心律失常。",
      source: "OpenFDA Azithromycin QT Prolongation Warning"
    },
    {
      id: "levofloxacin",
      name: "左氧氟沙星 / 莫西沙星（可乐必妥/拜复乐）",
      enName: "LEVOFLOXACIN",
      aliases: ["左氧氟沙星", "可乐必妥", "莫西沙星", "拜复乐", "zuoyangfushaxing"],
      category: "氟喹诺酮类抗菌药",
      isPatentWithWestern: false,
      ingredients: ["levofloxacin"],
      ingredientLabels: ["左氧氟沙星 / 莫西沙星"],
      enzymes: ["GI-Chelation", "hERG-QT"],
      classes: ["fluoroquinolone", "qt_prolonging"],
      tip: "18 岁以下未成年人及孕哺期严禁/避免使用；与钙铁剂/达喜须间隔 ≥2 小时；警惕肌腱炎及 QT 延长。",
      source: "OpenFDA Levofloxacin Boxed Warning"
    },

    // --- E. 中国特色中药 / 活血药 / 保健品 / 饮食因子 ---
    {
      id: "huoxiang_ethanol",
      name: "藿香正气水（含乙醇）",
      enName: "ETHANOL",
      aliases: ["藿香正气水", "藿香正气", "huoxiang"],
      category: "含酒精中成药",
      isPatentWithWestern: true,
      ingredients: ["ethanol"],
      ingredientLabels: ["乙醇（酒精度常达 40%–50%）", "广藿香/紫苏叶等中药"],
      enzymes: ["ALDH", "CYP2E1", "GABA-A"],
      classes: ["alcohol", "cns_depressant"],
      tip: "含高度酒精！不可与头孢、甲硝唑、对乙酰氨基酚或安眠药同服，服后勿驾车；可改选无酒精口服液/软胶囊。",
      source: "NMPA 公开药品说明书（藿香正气水）"
    },
    {
      id: "danshen_ginkgo",
      name: "复方丹参滴丸 / 银杏叶片 / 三七粉（活血中药）",
      enName: "GINKGO BILOBA",
      aliases: ["丹参", "复方丹参滴丸", "丹参片", "银杏叶", "三七粉", "活血化瘀", "danshen", "yinxing", "sanqi"],
      category: "活血化瘀中成药 / 饮片",
      isPatentWithWestern: false,
      ingredients: ["blood_activating_herb"],
      ingredientLabels: ["丹参酮 / 银杏内酯 / 三七总皂苷（具抗血小板/活血活性）"],
      enzymes: ["CYP2C9", "PAF-Platelet"],
      classes: ["blood_activating_herb"],
      tip: "很多长辈在吃抗凝/抗血小板西药时私自叠加丹参、三七粉或银杏叶，易显著增加牙龈渗血、消化道或脑出血风险！",
      source: "中西药合理联用专家共识 & NIH NCCIH Herb-Drug Interactions"
    },
    {
      id: "licorice_compound",
      name: "复方甘草片（含甘草浸膏/阿片粉）",
      enName: "LICORICE",
      aliases: ["甘草片", "复方甘草片", "gancaopian"],
      category: "镇咳中成药（含阿片成分）",
      isPatentWithWestern: true,
      ingredients: ["licorice", "opioid_trace"],
      ingredientLabels: ["甘草浸膏粉（含甘草酸）", "阿片粉（含吗啡生物碱）", "樟脑/八角茴香油"],
      enzymes: ["11b-HSD2", "GABA-A"],
      classes: ["licorice_drug", "cns_depressant", "opioid_pediatric_risk"],
      tip: "含阿片粉（儿童/孕哺忌用、不宜久服防成瘾）；甘草酸可引起水钠潴留、血压升高与低血钾，高血压及服利尿剂者慎用。",
      source: "NMPA 复方甘草片说明书"
    },
    {
      id: "st_johns_wort",
      name: "贯叶连翘（圣约翰草 / 舒肝解郁类提取物）",
      enName: "ST JOHNS WORT",
      aliases: ["圣约翰草", "贯叶连翘", "舒肝解郁", "shengyuehancao"],
      category: "草本情绪补充剂 / 中药成分",
      isPatentWithWestern: false,
      ingredients: ["hypericum"],
      ingredientLabels: ["贯叶金丝桃素（强效 CYP3A4 / P-gp 诱导剂）"],
      enzymes: ["CYP3A4", "CYP2C9", "P-gp", "5-HT"],
      classes: ["strong_cyp_inducer", "serotonergic"],
      tip: "“草药界酶诱导之王”！会加速华法林、他汀、口服避孕药、免疫抑制剂代谢致治疗失败，且联用抗抑郁药可致 5-羟色胺综合征。",
      source: "NIH NCCIH & FDA Herb-Drug Interaction Advisory"
    },
    {
      id: "calcium_iron",
      name: "钙片 / 铁剂 / 铝碳酸镁（达喜）",
      enName: "CALCIUM CARBONATE",
      aliases: ["钙片", "碳酸钙", "钙尔奇", "铁剂", "硫酸亚铁", "达喜", "铝碳酸镁", "gaipian", "tieji"],
      category: "矿物质补充剂 / 胃药",
      isPatentWithWestern: false,
      ingredients: ["polyvalent_cation"],
      ingredientLabels: ["钙 / 铁 / 铝 / 镁等多价金属阳离子"],
      enzymes: ["GI-Chelation"],
      classes: ["polyvalent_cation"],
      tip: "在胃肠道与优甲乐或左氧氟沙星发生螯合大幅降低吸收，须分别间隔至少 4 小时与 2 小时。",
      source: "临床药理学相互作用共识"
    },
    {
      id: "alcohol",
      name: "饮酒 / 含酒精饮品",
      enName: "ETHANOL",
      aliases: ["喝酒", "白酒", "啤酒", "红酒", "酒精", "jiujing"],
      category: "饮食 / 生活因素",
      isPatentWithWestern: false,
      ingredients: ["ethanol"],
      ingredientLabels: ["乙醇（酒精）"],
      enzymes: ["ALDH", "CYP2E1", "GABA-A"],
      classes: ["alcohol", "cns_depressant"],
      tip: "服药期间最危险的生活触发因素之一：诱发双硫仑反应、放大对乙酰氨基酚肝毒、致安眠药呼吸抑制及降糖药低血糖。",
      source: "WHO 合理用药安全提示"
    },
    {
      id: "grapefruit",
      name: "西柚 / 葡萄柚汁",
      enName: "GRAPEFRUIT",
      aliases: ["西柚", "葡萄柚", "西柚汁", "xiyou"],
      category: "饮食 / 生活因素",
      isPatentWithWestern: false,
      ingredients: ["grapefruit"],
      ingredientLabels: ["呋喃香豆素（不可逆肠道 CYP3A4 抑制剂）"],
      enzymes: ["CYP3A4"],
      classes: ["grapefruit"],
      tip: "持续抑制肠道 CYP3A4 长达 24–72 小时，显著升高辛伐他汀、阿托伐他汀、硝苯地平等血药浓度。",
      source: "FDA Consumer Update: Grapefruit Juice and Some Drugs Don't Mix"
    }
  ],

  // ==================== 3. 活性成分重复叠加规则 ====================
  duplicateIngredientRules: {
    acetaminophen: {
      severity: "high",
      title: "隐含成分重复：叠加摄入「对乙酰氨基酚」，急性肝损伤高危！",
      plainSummary: "您选中的多种药物中均含退烧止痛西药“对乙酰氨基酚”（包括复方中成药），叠加服用极易突破单日安全上限，诱发严重急性肝损伤。",
      mechanism: "超量对乙酰氨基酚经 CYP2E1 生成的毒性代谢物 NAPQI 会耗竭肝脏谷胱甘肽储备，导致急性肝细胞坏死（国内 OTC 说明书常规建议成人 ≤ 2g/日，FDA 上限 4g/日）。",
      doctorQuestions: [
        "“医生/药师，这几种感冒/退烧药里都含对乙酰氨基酚，我应该只保留哪一种？”",
        "“如果退烧不理想，安全间隔时间和替代物理降温怎么处理？”"
      ],
      source: "NMPA 复方感冒药说明书 & OpenFDA Acetaminophen Liver Injury Warning"
    },
    chlorpheniramine: {
      severity: "medium",
      title: "隐含成分重复：叠加「马来酸氯苯那敏」，显著加重嗜睡与跌倒风险",
      plainSummary: "多种复方感冒药均含氯苯那敏，叠加吃会引起剧烈犯困、头晕、口干或排尿困难，期间严禁驾车或操作机械。",
      mechanism: "第一代 H1 受体拮抗剂易透过血脑屏障致中枢镇静，并具强抗胆碱能作用，老年人与前列腺增生/青光眼患者风险尤为突出。",
      doctorQuestions: ["“这几种感冒药都含氯苯那敏，能否精简为单一合适方案，避免嗜睡叠加？”"],
      source: "NMPA 含氯苯那敏复方说明书"
    },
    hydrochlorothiazide: {
      severity: "high",
      title: "隐含成分重复：叠加利尿剂「氢氯噻嗪」，防低钾血症与血压骤降",
      plainSummary: "珍菊降压片、安博诺等复方药均含西药氢氯噻嗪，重复使用极易导致低血钾（乏力抽筋/心律失常）、体位性低血压跌倒及尿酸升高。",
      mechanism: "噻嗪类利尿剂抑制肾远曲小管钠氯重吸收，重复叠加显著加重低钾低钠脱水及高尿酸痛风风险。",
      doctorQuestions: [
        "“医生，我发现吃的降压药里重复含氢氯噻嗪，该如何帮我精简调整？”",
        "“近期是否需要复查一次血钾和血尿酸？”"
      ],
      source: "NMPA 珍菊降压片不良反应通报 & 中国高血压防治指南"
    },
    sulfonylurea: {
      severity: "high",
      title: "高危成分重复：叠加「磺脲类降糖药」，严重低血糖昏迷风险！",
      plainSummary: "消渴丸内含强效西药降糖成分格列本脲！与格列美脲/格列齐特等同类药叠加，极易引发头晕冷汗甚至危及生命的严重低血糖！",
      mechanism: "格列本脲与格列美脲/格列齐特均强效刺激胰岛 β 细胞持续分泌胰岛素，同类叠加大幅延长重度低血糖持续时间。",
      doctorQuestions: ["“医生，我刚查到消渴丸含格列本脲，和我另一款降糖药重复了，请帮我安全调整方案。”"],
      source: "NMPA 消渴丸说明书 & 中国2型糖尿病防治指南"
    }
  },

  // ==================== 4. 26 条高临床含金量 DDI / 三联 / 中西药 / 饮食规则 ====================
  ddiRules: [
    {
      id: "ddi_nitrate_pde5i",
      severity: "high",
      match: { allClasses: ["nitrate", "pde5i"] },
      title: "绝对禁忌预警：硝酸酯类 + 西地那非/他达拉非，可致致命性低血压！",
      plainSummary: "两类药绝对严禁联用！协同作用会导致全身血管急剧扩张、血压断崖式暴跌、晕厥休克甚至心梗。",
      mechanism: "硝酸酯类提供 NO 升高 cGMP，PDE5 抑制剂阻断 cGMP 降解，强协同引发难治性休克低血压（严格间隔 ≥24–48h）。",
      doctorQuestions: ["“医生，我在吃硝酸酯类心脏药，日常有什么绝对避开和安全的替代建议？”"],
      source: "OpenFDA Sildenafil & Nitroglycerin Contraindications"
    },
    {
      id: "ddi_triple_whammy",
      severity: "high",
      match: { allClasses: ["raas", "diuretic", "nsaid"] },
      title: "临床高危“三联伤肾”（Triple Whammy）：普利/沙坦 + 利尿剂 + 布洛芬类止痛药",
      plainSummary: "三类药同时联用会从三个方向同时切断肾脏血流代偿，极易在老人或出汗腹泻缺水时诱发急性肾损伤（AKI）！",
      mechanism: "NSAIDs 收缩入球小动脉 + ACEI/ARB 扩张出球小动脉 + 利尿剂减容，导致肾小球滤过压骤降。",
      doctorQuestions: [
        "“医生，在吃沙坦/普利和利尿药期间，止痛退烧是不是要避开布洛芬类？”",
        "“近期是否需要查一次血肌酐和 eGFR 确认肾功能？”"
      ],
      source: "BMJ Clinical Evidence & KDIGO AKI Guideline"
    },
    {
      id: "ddi_clopidogrel_omeprazole",
      severity: "high",
      match: { allClasses: ["cyp2c19_prodrug", "ppi_strong_cyp2c19"] },
      title: "药效削弱高危：氯吡格雷 + 奥美拉唑 / 艾司奥美拉唑",
      plainSummary: "奥美拉唑会“卡住”氯吡格雷在体内的激活开关，大幅削弱抗血栓疗效，增加心梗或支架内血栓风险。",
      mechanism: "氯吡格雷须经 CYP2C19 活化，奥美拉唑/艾司奥美拉唑强抑制 CYP2C19，显著降低活性代谢物暴露量。",
      doctorQuestions: ["“医生，吃氯吡格雷期间护胃，是否需要请您评估换用对它影响更小的泮托拉唑或雷贝拉唑？”"],
      source: "OpenFDA Clopidogrel Drug Interaction Warning"
    },
    {
      id: "ddi_statin_clarithromycin",
      severity: "high",
      match: { allClasses: ["statin", "strong_cyp3a4_inhibitor"] },
      title: "高危肌毒性预警：他汀类降脂药 + 克拉霉素 / 红霉素",
      plainSummary: "克拉霉素强力阻断辛伐他汀/阿托伐他汀排出，导致药物蓄积，极易诱发横纹肌溶解与急性肾衰竭！",
      mechanism: "强效抑制 CYP3A4 与 OATP1B1，使辛伐他汀（明确配伍禁忌）与阿托伐他汀暴露量成倍剧增。",
      doctorQuestions: ["“医生，我现在要吃克拉霉素抗菌，期间正在吃的他汀降脂药是否需要您评估暂停或换抗菌药？”"],
      source: "OpenFDA Simvastatin & Atorvastatin Label"
    },
    {
      id: "ddi_digoxin_diuretic",
      severity: "high",
      match: { allClasses: ["digoxin_drug", "diuretic"] },
      title: "致命心律失常高危：地高辛 + 排钾利尿剂（氢氯噻嗪/呋塞米/珍菊降压片）",
      plainSummary: "排钾利尿剂导致的低血钾会让心脏对地高辛极其敏感，即使地高辛剂量没变也可能突然诱发致命性洋地黄中毒！",
      mechanism: "低钾血症减少钾离子与地高辛对心肌细胞膜 Na⁺/K⁺-ATP 酶的竞争，大幅放大地高辛心肌毒性与室性心律失常风险。",
      doctorQuestions: ["“医生，我同时在吃地高辛和排钾利尿剂，需要多久监测一次血钾和地高辛血药浓度？”"],
      source: "OpenFDA Digoxin Label"
    },
    {
      id: "ddi_digoxin_pgp",
      severity: "high",
      match: { allClasses: ["digoxin_drug", "pgp_inhibitor"] },
      title: "洋地黄中毒高危：地高辛 + 克拉霉素 / 胺碘酮",
      plainSummary: "克拉霉素或胺碘酮会显著阻碍地高辛排出，导致血药浓度翻倍飙升，引发恶心呕吐、黄绿视及严重心律失常！",
      mechanism: "强效抑制 P-糖蛋白（P-gp）肾小管与肠道外排转运，使地高辛血浆浓度升高 70%–100%+。",
      doctorQuestions: ["“医生，吃地高辛同时联用克拉霉素/胺碘酮，需不需要提前减量并复查地高辛浓度？”"],
      source: "OpenFDA Digoxin & Amiodarone Labels"
    },
    {
      id: "ddi_qt_prolongation",
      severity: "high",
      match: { sameClassCount: { cls: "qt_prolonging", min: 2 } },
      title: "心脏电生理高危：联用多种「QT 间期延长」药物（胺碘酮/阿奇霉素/左氧氟沙星/克拉霉素）",
      plainSummary: "同时使用两种以上可延长心脏 QT 间期的药物，会显著升高“尖端扭转型室性心动过速”等危险心律失常风险！",
      mechanism: "叠加抑制心肌 hERG 钾通道（IKr）延缓心室复极，女性、老年人、低钾/低镁血症及心动过缓者风险尤高。",
      doctorQuestions: ["“医生，我这两款药都有延长 QT 间期提示，合用前是否需要评估替换抗菌药或复查心电图？”"],
      source: "CredibleMeds QT Drug Lists & OpenFDA Labeling"
    },
    {
      id: "ddi_serotonin_syndrome",
      severity: "high",
      match: { anyPair: [["ssri", "dextromethorphan_drug"], ["ssri", "strong_cyp_inducer"]] },
      title: "中枢高危预警：SSRI 抗抑郁药 + 含右美沙芬感冒药（泰诺等）/ 圣约翰草",
      plainSummary: "吃舍曲林/氟西汀等抗抑郁药期间，千万别随手买含“右美沙芬”的感冒止咳药或圣约翰草！可能诱发凶险的「5-羟色胺综合征」（高热、颤抖、心慌、烦躁）！",
      mechanism: "叠加增强中枢突触间隙 5-HT 活性，且氟西汀等还强效抑制代谢右美沙芬的 CYP2D6 酶，放大中枢毒性。",
      doctorQuestions: ["“医生/药师，我在吃抗抑郁药，感冒咳嗽时有哪些不含右美沙芬的安全对症药可以选择？”"],
      source: "OpenFDA SSRI & Dextromethorphan Serotonin Syndrome Warning"
    },
    {
      id: "ddi_allopurinol_aza",
      severity: "high",
      match: { allClasses: ["xo_inhibitor", "thiopurine"] },
      title: "致命骨髓抑制红线：别嘌醇 + 硫唑嘌呤",
      plainSummary: "严禁未经医生严格减量直接合用！别嘌醇会阻断硫唑嘌呤的失活排出，极易导致严重白细胞骤降、感染与致命骨髓抑制！",
      mechanism: "别嘌醇强效抑制黄嘌呤氧化酶（XO），使硫唑嘌呤活性代谢物 6-巯基嘌呤（6-MP）严重蓄积（若临床确须联用，硫唑嘌呤剂量通常须降至原剂量的 25%–33% 并严密监测血常规）。",
      doctorQuestions: ["“医生，我正在吃硫唑嘌呤且需要降尿酸，别嘌醇冲突极高，请务必评估替代降尿酸方案或严格调量！”"],
      source: "OpenFDA Azathioprine & Allopurinol Boxed Warning"
    },
    {
      id: "ddi_st_johns_wort_inducer",
      severity: "high",
      match: { anyPair: [["strong_cyp_inducer", "anticoagulant"], ["strong_cyp_inducer", "hormonal_contraceptive"], ["strong_cyp_inducer", "cyp3a4_substrate"]] },
      title: "强酶诱导失效预警：贯叶连翘（圣约翰草）+ 华法林 / 避孕药 / 他汀 / 地平类",
      plainSummary: "圣约翰草会强力加速多种关键西药的代谢分解，可能导致抗凝失效长血栓、短效避孕药避孕失败或降压降脂失控！",
      mechanism: "贯叶金丝桃素激活核受体 PXR，强效诱导肝脏 CYP3A4、CYP2C9 与肠道 P-gp 表达，大幅压低合并药物血药浓度。",
      doctorQuestions: ["“医生，我曾服用过含贯叶连翘/圣约翰草的产品，是否影响了目前西药的疗效？停用后要多久监测？”"],
      source: "FDA & NIH NCCIH St. John's Wort Drug Interactions"
    },
    {
      id: "ddi_warfarin_bleeding_nsaid",
      severity: "high",
      match: { anyPair: [["anticoagulant", "nsaid"], ["anticoagulant", "antiplatelet"]] },
      title: "严重出血高危：华法林 + 阿司匹林 / 布洛芬类止痛药",
      plainSummary: "抗凝药叠加阿司匹林或布洛芬，会成倍增加消化道出血、脑出血与皮肤瘀斑风险，非医生严密评估切勿联用。",
      mechanism: "抗凝与抗血小板/损伤胃黏膜药效叠加，部分 NSAIDs 同时竞争血浆蛋白并抑制 CYP2C9 减慢 S-华法林清除。",
      doctorQuestions: ["“医生，吃华法林期间如果发烧或关节痛，能用什么不增加出血风险的方案？要提前查 INR 吗？”"],
      source: "OpenFDA Warfarin Bleeding Risk Warning"
    },
    {
      id: "ddi_warfarin_cyp_inhibitor",
      severity: "high",
      match: { anyPair: [["anticoagulant", "strong_cyp3a4_inhibitor"], ["anticoagulant", "cyp2c9_inhibitor"], ["anticoagulant", "amiodarone_drug"]] },
      title: "抗凝失控预警：华法林 + 甲硝唑 / 克拉霉素 / 胺碘酮",
      plainSummary: "合用会明显减慢华法林清除，使 INR 短时间内大幅超标，引发牙龈出血、血尿或严重内出血风险！",
      mechanism: "甲硝唑与胺碘酮强抑制 S-华法林关键代谢酶 CYP2C9，克拉霉素抑制 CYP3A4 并影响肠道维K合成。",
      doctorQuestions: ["“医生，华法林合用甲硝唑/克拉霉素/胺碘酮期间，我应该隔几天复查 INR 以及如何预调剂量？”"],
      source: "OpenFDA Warfarin Drug Interactions"
    },
    {
      id: "ddi_herb_bleeding",
      severity: "high",
      match: { anyPair: [["blood_activating_herb", "anticoagulant"], ["blood_activating_herb", "antiplatelet"]] },
      title: "中西药出血叠加预警：丹参 / 银杏叶 / 三七粉 + 华法林 / 阿司匹林 / 氯吡格雷",
      plainSummary: "很多家庭认为“活血中药能通血管”，但与华法林、阿司匹林或氯吡格雷叠加服用，极易导致不明原因瘀青、牙龈出血甚至消化道/脑出血！",
      mechanism: "丹参酮与银杏内酯均具抑制血小板聚集活性（丹参还可干扰 CYP2C9 使华法林 INR 波动升高），与西药抗栓产生出血协同风险。",
      doctorQuestions: ["“医生，我爸妈在吃阿司匹林/华法林同时自己在吃丹参/三七粉，是不是应该尽快告知您评估停用保健活血品？”"],
      source: "中西药合理联用专家共识 & NIH NCCIH"
    },
    {
      id: "ddi_disulfiram_alcohol",
      severity: "high",
      match: { allClasses: ["disulfiram_risk", "alcohol"] },
      title: "急救级警戒：头孢类 / 甲硝唑 + 酒精（或含乙醇藿香正气水）",
      plainSummary: "可引发凶险的“双硫仑样反应”！表现为面红心慌、胸闷喘不上气、血压骤降甚至休克。务必留意传统藿香正气水也含 40%–50% 酒精！",
      mechanism: "抑制肝脏乙醛脱氢酶致乙醛大量蓄积中毒；一般停药后至少 7 天内严格禁酒及含酒精制剂。",
      doctorQuestions: ["“医生/药师，我吃的这款抗菌药停药后要严格避开酒精与藿香正气水多少天？”"],
      source: "国家卫健委合理用药指南 & NMPA 说明书"
    },
    {
      id: "ddi_apap_alcohol",
      severity: "high",
      match: { allIngredients: ["acetaminophen", "ethanol"] },
      title: "肝损伤高危预警：含对乙酰氨基酚药物 + 饮酒（或含酒精藿香正气水）",
      plainSummary: "饮酒或喝传统藿香正气水同时服用含对乙酰氨基酚的感冒退烧药，会成倍放大肝脏毒性，重者可致急性肝衰竭！",
      mechanism: "乙醇诱导 CYP2E1 酶活性，加速对乙酰氨基酚向毒性代谢物 NAPQI 转化并耗竭谷胱甘肽。",
      doctorQuestions: ["“医生，服感冒药前后不慎接触酒精/藿香正气水，接下来需注意哪些肝损信号或复查肝功？”"],
      source: "OpenFDA Acetaminophen Alcohol Warning"
    },
    {
      id: "ddi_cns_respiratory",
      severity: "high",
      match: { sameClassCount: { cls: "cns_depressant", min: 2 } },
      title: "中枢抑制与呼吸抑制高危：安眠药（安定类）+ 饮酒 / 含阿片复方甘草片 / 藿香正气水",
      plainSummary: "镇静安眠药叠加酒精或含阿片成分的复方甘草片，会严重加重过度嗜睡、意识模糊、夜间跌倒甚至危及生命的呼吸抑制！",
      mechanism: "协同增强中枢 GABA-A 及阿片受体抑制通路，FDA 对苯二氮䓬类与阿片/酒精联用设有黑框警告。",
      doctorQuestions: ["“医生，我在吃助眠药，咳嗽时有没有不含阿片和酒精的安全止咳替代方案？”"],
      source: "OpenFDA Benzodiazepine & Opioid Boxed Warning"
    },
    {
      id: "ddi_nsaid_duplicate",
      severity: "high",
      match: { sameClassCount: { cls: "nsaid", min: 2 } },
      title: "同类药物重复：同时联用多种 NSAIDs 止痛药（如布洛芬 + 双氯芬酸/塞来昔布）",
      plainSummary: "同类非甾体止痛药叠加不增加镇痛上限，反而让胃溃疡出血、肾损伤与心血管事件风险成倍飙升。",
      mechanism: "重复抑制 COX-1/COX-2 通路，严重破坏胃黏膜与肾血流前列腺素保护机制。",
      doctorQuestions: ["“医生，这两种止痛药属于同类，我是不是只需要在您指导下保留其中一种？”"],
      source: "OpenFDA NSAID Medication Guide"
    },
    {
      id: "ddi_licorice_bp_diuretic",
      severity: "medium",
      match: { anyPair: [["licorice_drug", "antihypertensive"], ["licorice_drug", "diuretic"]] },
      title: "血压反弹与低钾提示：复方甘草片 + 降压药 / 排钾利尿剂",
      plainSummary: "复方甘草片中的甘草成分容易让人“存水、升血压、排钾”，既可能抵消降压药效果，与利尿剂同服还会加重低血钾乏力！",
      mechanism: "甘草次酸抑制肾小管 11β-羟基类固醇脱氢酶（11β-HSD2），诱发假性醛固酮增多症（水钠潴留、血压升高、低血钾）。",
      doctorQuestions: ["“医生，我有高血压/在吃利尿剂，咳嗽时是否建议避开复方甘草片换用其他止咳药？”"],
      source: "临床合理用药指南 & NMPA 复方甘草片说明书"
    },
    {
      id: "ddi_amlodipine_simvastatin",
      severity: "medium",
      match: { allClasses: ["amlodipine_drug", "simvastatin_special"] },
      title: "剂量封顶提示：氨氯地平 + 辛伐他汀（辛伐他汀日剂量一般不超 20mg）",
      plainSummary: "氨氯地平会减慢辛伐他汀代谢，虽然临床常联用，但 FDA 明确规定联用时辛伐他汀每日剂量不应超过 20mg，否则肌痛风险显著上升。",
      mechanism: "氨氯地平中度抑制 CYP3A4，使辛伐他汀酸 AUC 升高约 1.6 倍。",
      doctorQuestions: ["“医生，我同时在吃氨氯地平和辛伐他汀，请帮我核对一下辛伐他汀目前剂量是否在 20mg 以内，或是否适合换其他他汀？”"],
      source: "FDA Drug Safety Communication: Simvastatin Dose Limitation with Amlodipine"
    },
    {
      id: "ddi_raas_spironolactone",
      severity: "medium",
      match: { allClasses: ["raas", "k_sparing_diuretic"] },
      title: "高钾血症警惕：普利/沙坦类降压药 + 螺内酯",
      plainSummary: "两类药都会让身体“留钾”，如为心衰规范联用须定期抽血监测血钾，并避免高钾低钠盐，防高钾引发心律失常。",
      mechanism: "双重抑制 RAAS 排钾通路，肾功能下降或合并糖尿病者高钾风险尤为突出。",
      doctorQuestions: ["“医生，沙坦/普利联用螺内酯期间，我需要多久复查一次血钾和肌酐？”"],
      source: "OpenFDA Spironolactone & ARB Label"
    },
    {
      id: "ddi_aspirin_ibuprofen",
      severity: "medium",
      match: { allIngredients: ["aspirin", "ibuprofen"] },
      title: "药效拮抗与胃刺激提示：小剂量阿司匹林 + 布洛芬",
      plainSummary: "布洛芬会抢占血小板结合位点，削弱阿司匹林防心梗/脑梗的护心作用，并叠加消化道出血风险。",
      mechanism: "布洛芬可逆竞争 COX-1 通道阻碍阿司匹林不可逆乙酰化；确须联用须严格遵医嘱错开时间。",
      doctorQuestions: ["“医生，我每天吃阿司匹林护心，发烧止痛时是不是应尽量避开布洛芬？”"],
      source: "FDA Information: Concomitant Use of Ibuprofen and Aspirin"
    },
    {
      id: "ddi_grapefruit_cyp3a4",
      severity: "medium",
      match: { allClasses: ["cyp3a4_substrate", "grapefruit"] },
      title: "药-食禁忌提示：他汀类 / 硝苯地平 + 西柚（葡萄柚）",
      plainSummary: "西柚会让这类药在血液里的浓度异常飙升，可能引起血压过低、心悸（硝苯地平）或明显肌肉酸痛（他汀）。",
      mechanism: "西柚呋喃香豆素不可逆抑制肠道 CYP3A4（持续 24–72h），大幅提高药物生物利用度。",
      doctorQuestions: ["“药师，吃这款降脂/降压药期间是不是要完全避开西柚、青柚和西柚汁？”"],
      source: "FDA Drug-Food Interaction Guidance"
    },
    {
      id: "ddi_levothyroxine_cation",
      severity: "medium",
      match: { allClasses: ["thyroid", "polyvalent_cation"] },
      title: "吸收大减提示：优甲乐（左甲状腺素）+ 钙片 / 铁剂 / 达喜",
      plainSummary: "切忌同服！它们会在胃里结合导致优甲乐吸收大减、甲功控制不稳，至少需错开 4 小时。",
      mechanism: "多价金属阳离子（Ca²⁺/Fe²⁺/Al³⁺/Mg²⁺）与左甲状腺素形成难吸收复合物。",
      doctorQuestions: ["“医生，优甲乐清晨空腹吃，钙片/铁剂移到午饭或晚饭后隔开 4 小时以上，这样合适吗？”"],
      source: "NMPA 左甲状腺素钠说明书 & ATA 指南"
    },
    {
      id: "ddi_fq_cation",
      severity: "medium",
      match: { allClasses: ["fluoroquinolone", "polyvalent_cation"] },
      title: "抗菌药失效风险：左氧氟沙星/莫西沙星 + 钙片 / 铁剂 / 铝碳酸镁",
      plainSummary: "同服会大幅削弱消炎抗菌药吸收，导致感染迁延不愈，须错开至少 2 小时以上。",
      mechanism: "金属阳离子与氟喹诺酮 3-羧基/4-羰基发生稳定螯合阻碍黏膜吸收。",
      doctorQuestions: ["“药师，吃左氧氟沙星消炎期间，钙片或达喜需要暂停还是错开 2–4 小时？”"],
      source: "OpenFDA Levofloxacin Drug Interactions"
    },
    {
      id: "ddi_su_alcohol",
      severity: "medium",
      match: { allClasses: ["sulfonylurea", "alcohol"] },
      title: "隐匿低血糖警惕：消渴丸 / 格列美脲等磺脲类 + 饮酒",
      plainSummary: "服磺脲类降糖药期间饮酒极易掩盖和诱发严重夜间低血糖，容易被当成“喝醉睡着了”而延误抢救！",
      mechanism: "酒精抑制肝糖异生，与磺脲类持续促胰岛素分泌叠加致持久低血糖。",
      doctorQuestions: ["“医生，吃这类降糖药日常饮食和社交场合怎么防范隐匿低血糖？”"],
      source: "中国2型糖尿病防治指南"
    },
    {
      id: "ddi_benzo_antihistamine",
      severity: "medium",
      match: { allClasses: ["beers_benzo", "first_gen_antihistamine"] },
      title: "嗜睡与跌倒叠加：安眠药（安定类）+ 含氯苯那敏复方感冒药",
      plainSummary: "两类药叠加会大幅加重头晕、反应迟钝、次日宿醉感及夜间起夜跌倒风险，驾车及高龄长辈尤其危险。",
      mechanism: "GABA 能镇静与中枢 H1/M 受体拮抗产生显著中枢神经系统抑制协同效应。",
      doctorQuestions: ["“药师，我在吃安眠药，感冒时有没有不含氯苯那敏/扑尔敏的白天不犯困对症药？”"],
      source: "AGS Beers Criteria 2023 & 临床合理用药共识"
    }
  ],

  // ==================== 5. 特殊人群安全护栏规则（V1.5 核心升级！） ====================
  populationRules: [
    // --- 孕妇 / 备孕 ---
    {
      id: "pop_preg_isotretinoin",
      population: "pregnant",
      severity: "high",
      matchClasses: ["teratogen_extreme"],
      title: "【孕期极高危致畸红线】异维A酸（泰尔丝）严禁孕期及备孕期使用！",
      plainSummary: "异维A酸属于极强致畸药物，即使极短时间暴露也可能引起严重胎儿畸形或流产！育龄期必须严格避孕并在停药足够洗脱期后再备孕。",
      mechanism: "维甲酸类直接干扰胚胎神经嵴细胞迁移与器官分化，FDA 实行最严格 iPLEDGE 妊娠风险管控。",
      doctorQuestions: ["“医生，我目前备孕/已怀孕，此前服用或接触过异维A酸，请立刻帮我做产前风险评估！”"],
      source: "NMPA 异维A酸说明书 & FDA iPLEDGE"
    },
    {
      id: "pop_preg_raas_warfarin",
      population: "pregnant",
      severity: "high",
      matchClasses: ["teratogen_high"],
      title: "【孕期红线】沙坦/普利类降压药或华法林在妊娠期属高危禁忌！",
      plainSummary: "沙坦/普利类（含安博诺）可损伤胎儿肾脏与导致羊水过少；华法林孕早期有明确致畸风险。备孕或发现怀孕应立刻找医生换用孕期安全替代方案，切勿自行硬停！",
      mechanism: "RAAS 抑制剂阻断胎儿肾脏血流发育（FDA 黑框警告）；华法林易透过胎盘引发华法林胚胎病与胎儿出血。",
      doctorQuestions: ["“医生，我备孕/刚查出怀孕，目前吃的降压药/抗凝药需要立刻替换为哪款孕期安全方案（如拉贝洛尔/低分子肝素等）？”"],
      source: "OpenFDA ARB/ACEI & Warfarin Pregnancy Boxed Warnings"
    },
    {
      id: "pop_preg_nsaid",
      population: "pregnant",
      severity: "high",
      matchClasses: ["nsaid"],
      title: "【孕期红线】布洛芬 / 双氯芬酸 / 塞来昔布：妊娠 ≥20 周避免使用！",
      plainSummary: "FDA 明确警告：怀孕 20 周及以后使用布洛芬类止痛退烧药，可能引起胎儿肾脏问题、羊水过少，30 周后更可导致胎儿动脉导管过早闭合！",
      mechanism: "前列腺素合成抑制导致胎儿肾动脉灌注减少及动脉导管平滑肌异常收缩闭合。",
      doctorQuestions: ["“医生，我现在怀孕中，发烧或疼痛时是否应避开布洛芬，请评估对乙酰氨基酚单方或物理降温是否更安全？”"],
      source: "FDA Drug Safety Communication: NSAIDs in Pregnancy (≥20 weeks)"
    },
    {
      id: "pop_preg_statin_fq_aman",
      population: "pregnant",
      severity: "high",
      matchClasses: ["statin", "fluoroquinolone", "amantadine_drug", "opioid_pediatric_risk"],
      title: "【孕期避坑】他汀类 / 左氧氟沙星 / 含金刚烷胺感康 / 含阿片复方甘草片：孕期常规避免！",
      plainSummary: "上述药物在妊娠期存在潜在胚胎毒性、软骨发育隐患或缺乏足够安全证据，备孕或怀孕期间请由产科与专科医生评估停换。",
      mechanism: "他汀类干扰胎儿胆固醇合成通路；喹诺酮具动物软骨毒性；金刚烷胺动物实验显致畸性；阿片类可致新生儿戒断。",
      doctorQuestions: ["“医生，我目前已怀孕/备孕，当前清单里的这款药是否需要暂停或更换为孕期安全用药？”"],
      source: "NMPA 公开说明书 & ACOG 妊娠期用药指南"
    },
    // --- 哺乳期 ---
    {
      id: "pop_lac_avoid",
      population: "lactating",
      severity: "high",
      matchClasses: ["teratogen_extreme", "fluoroquinolone", "amiodarone_drug", "amantadine_drug", "opioid_pediatric_risk"],
      title: "【哺乳期红线】异维A酸 / 左氧氟沙星 / 胺碘酮 / 感康（金刚烷胺）/ 复方甘草片：哺乳期避免使用！",
      plainSummary: "这些药物容易进入母乳对宝宝造成潜在毒性、嗜睡呼吸风险，或（如金刚烷胺）直接抑制泌乳！如必须用药需咨询医生是否暂停哺乳或换药。",
      mechanism: "高脂溶性或长半衰期药物易在乳汁中蓄积（胺碘酮含碘影响婴儿甲状腺；阿片可致婴儿中枢抑制；金刚烷胺抑制催乳素）。",
      doctorQuestions: ["“医生，我现在正在母乳喂养，这款药有没有哺乳期 L1/L2 级安全替代选择？”"],
      source: "NIH LactMed Database & NMPA 说明书"
    },
    {
      id: "pop_lac_antihist",
      population: "lactating",
      severity: "medium",
      matchClasses: ["first_gen_antihistamine"],
      title: "【哺乳期提示】含氯苯那敏复方感冒药可能减少奶量并致宝宝嗜睡",
      plainSummary: "第一代抗过敏成分（氯苯那敏）少量可入乳并可能轻微抑制乳汁分泌，哺乳期感冒建议尽量选单方对症用药并在喂奶后即刻服药。",
      mechanism: "抗胆碱能与中枢镇静特性对婴儿及催乳素释放存在轻度影响。",
      doctorQuestions: ["“药师，哺乳期鼻塞发烧，有没有不影响奶量、成分单一的安全对症选择？”"],
      source: "NIH LactMed Chlorpheniramine Monograph"
    },
    // --- 儿童 / 青少年 (<18岁) ---
    {
      id: "pop_ped_fq",
      population: "pediatric",
      severity: "high",
      matchClasses: ["fluoroquinolone"],
      title: "【儿童红线】18 岁以下严禁擅用左氧氟沙星 / 莫西沙星！",
      plainSummary: "氟喹诺酮类抗菌药可能影响青少年关节软骨发育，常规感染中 18 岁以下儿童青少年属于明确禁忌人群！",
      mechanism: "喹诺酮类螯合软骨基质镁离子，诱发负重关节软骨水疱样变与肌腱损伤风险。",
      doctorQuestions: ["“医生，孩子未满 18 岁，这次感染有没有儿童安全适配的抗菌药替代方案？”"],
      source: "国家卫健委抗菌药物临床应用指导原则"
    },
    {
      id: "pop_ped_aspirin",
      population: "pediatric",
      severity: "high",
      matchClasses: ["salicylate"],
      title: "【儿童红线】儿童/青少年发热严禁擅用阿司匹林退烧（防瑞氏综合征）！",
      plainSummary: "18 岁以下儿童青少年患流感、水痘等病毒感染发热时，服用阿司匹林可能诱发极其凶险、致死率高的「瑞氏综合征（急性脑病合并肝脂肪变）」！（川崎病专科医嘱除外）",
      mechanism: "水杨酸代谢物损伤病毒感染患儿线粒体 β-氧化功能，引发急性脑水肿与肝衰竭。",
      doctorQuestions: ["“医生，孩子退烧应该按体重规范使用儿童专用对乙酰氨基酚或布洛芬滴剂/混悬液吗？”"],
      source: "WHO 儿童合理用药指南 & OpenFDA Aspirin Reye's Syndrome Warning"
    },
    {
      id: "pop_ped_opioid_otc",
      population: "pediatric",
      severity: "high",
      matchClasses: ["opioid_pediatric_risk", "otc_cold"],
      title: "【儿童警示】复方甘草片（含阿片）与成人复方感冒药：儿童严禁随意服用！",
      plainSummary: "复方甘草片含阿片成分存在儿童呼吸抑制风险；成人复方感冒药（999感冒灵/感康/泰诺成人片）成分复杂，极易导致儿童剂量超标中毒，儿童退热感冒请务必使用按体重计算的儿童单方制剂！",
      mechanism: "儿童肝肾代谢酶发育未完善，复方固定比例极易造成单一成分过量或中枢抑制。",
      doctorQuestions: ["“医生/药师，请帮我按孩子目前体重换算安全的儿童专用单一成分剂量。”"],
      source: "NMPA 儿童用药安全警示"
    },
    // --- 65岁以上长辈（AGS Beers Criteria 2023） ---
    {
      id: "pop_elder_glyburide",
      population: "elderly",
      severity: "high",
      matchClasses: ["beers_glyburide"],
      title: "【长辈 Beers 2023 红线】消渴丸（含格列本脲）：65岁+老年人强烈建议避免！",
      plainSummary: "国际权威《AGS Beers 老年安全用药准则》强烈建议老年人避免使用格列本脲（消渴丸所含西药成分）！老年人肾排泄减慢，极易在夜间突发持久致命低血糖！",
      mechanism: "格列本脲具长效活性代谢物且高度依赖肾清除，老年人群重度低血糖住院风险显著高于新一代降糖药。",
      doctorQuestions: ["“医生，家里长辈 65 岁以上，吃消渴丸低血糖风险太高，能否评估换为更适合老年人的安全降糖药？”"],
      source: "AGS Beers Criteria 2023 (Strong Recommendation to Avoid)"
    },
    {
      id: "pop_elder_benzo",
      population: "elderly",
      severity: "high",
      matchClasses: ["beers_benzo"],
      title: "【长辈 Beers 2023 红线】安定类安眠药（艾司唑仑/地西泮）：老年人跌倒骨折高危！",
      plainSummary: "65 岁以上长辈对苯二氮䓬类安眠药极其敏感，极易出现起夜跌倒摔断髋骨、记忆力下降和急性意识模糊（谵妄），切勿自行长期服用或突然断药！",
      mechanism: "老年人体脂比例升高导致脂溶性苯二氮䓬类半衰期成倍延长，产生蓄积镇静与平衡功能受损。",
      doctorQuestions: ["“医生，长辈失眠目前在吃安定类安眠药，有没有跌倒风险更低的助眠方案或逐步减停计划？”"],
      source: "AGS Beers Criteria 2023 (Strong Recommendation to Avoid)"
    },
    {
      id: "pop_elder_anticholinergic",
      population: "elderly",
      severity: "medium",
      matchClasses: ["first_gen_antihistamine", "central_alpha_elderly"],
      title: "【长辈 Beers 2023 警示】含氯苯那敏感冒药 / 珍菊降压片（含可乐定）：防跌倒、谵妄与排尿困难",
      plainSummary: "氯苯那敏强抗胆碱副作用易让老人头晕迷糊、口干便秘，前列腺增生老人甚至可能突然排不出尿；珍菊降压片所含可乐定易致老年人起立眼前发黑（体位性低血压）摔倒。",
      mechanism: "中枢 M 受体阻滞与中枢 α2 激动导致老年人认知衰退、尿潴留及直立性低血压风险显著上升。",
      doctorQuestions: ["“医生，长辈年龄大了，降压或感冒时能否换成对老年人更友好的新一代药物？”"],
      source: "AGS Beers Criteria 2023"
    }
  ],

  // ==================== 6. 6 组一键体验高发场景 ====================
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
      desc: "舍曲林 + 泰诺(含右美沙芬) + 艾司唑仑",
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
      label: "场景6：孕期用药红线排查",
      desc: "沙坦类降压药 + 布洛芬 + 异维A酸",
      population: "pregnant",
      drugIds: ["arb_acei", "ibuprofen", "isotretinoin"]
    }
  ],

  // ==================== 7. 常用体检指标定义 ====================
  labIndicators: [
    {
      key: "scr",
      name: "血肌酐 (Scr)",
      loinc: "2160-0",
      unitOptions: ["μmol/L", "mg/dL"],
      defaultUnit: "μmol/L",
      refText: "成人常见参考：男 57–97 / 女 41–73 μmol/L",
      plainMeaning: "反映肾脏过滤代谢废物的核心指标。单看血肌酐易受肌肉量与年龄影响，临床会结合年龄与性别按 CKD-EPI 2021 换算为 eGFR 来更准确评估肾功能。",
      tips: "若 eGFR 偏低，切忌自行服用布洛芬等 NSAIDs 止痛药或不明偏方，二甲双胍等慢病药也须由医生按肾功能调整。"
    },
    {
      key: "alt",
      name: "丙氨酸氨基转移酶 (ALT / 谷丙转氨酶)",
      loinc: "1742-6",
      unitOptions: ["U/L"],
      defaultUnit: "U/L",
      refText: "成人常见参考：≤ 40 U/L",
      plainMeaning: "最灵敏的“肝细胞健康报警器”。轻度升高常见于熬夜、脂肪肝或饮酒；若超过正常上限 3 倍（>120 U/L），提示较明显肝细胞受损，须尽快就医排查。",
      tips: "肝酶显著升高期间，须严避饮酒及含对乙酰氨基酚药物，他汀类降脂药也需及时请医生评估。"
    },
    {
      key: "k",
      name: "血钾 (K⁺)",
      loinc: "2823-3",
      unitOptions: ["mmol/L"],
      defaultUnit: "mmol/L",
      refText: "成人常见参考：3.5–5.0 mmol/L",
      plainMeaning: "维持心脏跳动节律的关键电解质。过高（>5.0）或过低（<3.5）都可能诱发危险的心律失常。",
      tips: "吃沙坦/普利类、螺内酯的人群防“高钾”；吃氢氯噻嗪、呋塞米、珍菊降压片或地高辛的人群严防“低钾”。"
    },
    {
      key: "ua",
      name: "血尿酸 (UA)",
      loinc: "3084-1",
      unitOptions: ["μmol/L"],
      defaultUnit: "μmol/L",
      refText: "常规高尿酸切点：> 420 μmol/L",
      plainMeaning: "嘌呤代谢终产物。长期高于 420 μmol/L 属高尿酸血症，增加痛风发作、尿路结石与肾脏负担。",
      tips: "含噻嗪类利尿剂的降压药（氢氯噻嗪、安博诺、珍菊降压片）会减少尿酸排泄，痛风人群复诊时可请医生评估方案。"
    },
    {
      key: "fbg",
      name: "空腹血糖 (FBG)",
      loinc: "1558-6",
      unitOptions: ["mmol/L"],
      defaultUnit: "mmol/L",
      refText: "常规正常参考：3.9–6.1 mmol/L",
      plainMeaning: "空腹 8–12 小时后的即时血糖。<3.9 mmol/L 属低血糖红线；≥7.0 mmol/L 需医生结合复查综合评估。",
      tips: "反复低血糖请尽快带血糖记录找医生核对消渴丸、格列美脲等磺脲类剂量。"
    },
    {
      key: "hba1c",
      name: "糖化血红蛋白 (HbA1c)",
      loinc: "4548-4",
      unitOptions: ["%"],
      defaultUnit: "%",
      refText: "健康参考：< 6.0%（糖友控糖目标由医生个体化设定，常见 <7.0%）",
      plainMeaning: "反映过去 2–3 个月的“平均血糖成绩单”，不受抽血前一天饮食影响，也是糖尿病临床试验的核心入组筛查指标。",
      tips: "数值将自动同步至「临床试验白话预筛」模块，辅助判断 2 型糖尿病前沿研究条件。"
    },
    {
      key: "inr",
      name: "凝血国际标准化比值 (INR)",
      loinc: "6301-6",
      unitOptions: ["比值"],
      defaultUnit: "比值",
      refText: "未抗凝 0.8–1.2；华法林房颤抗凝常见目标 2.0–3.0",
      plainMeaning: "衡量抗凝强度的金标准。华法林人群 INR 过低易长血栓，过高（>3.5）出血风险剧增。",
      tips: "INR 超标时严禁叠加阿司匹林、布洛芬、甲硝唑或丹参/银杏活血品，尽快联系抗凝门诊。"
    }
  ],

  // ==================== 8. OpenFDA FAERS 药物警戒精选信号参考（V2.0 升级） ====================
  // 数值基于公开药物警戒研究文献常见失衡信号特征做科普演示，同时支持实时请求 OpenFDA 官方接口拉取最新报送频次
  faersSignals: [
    {
      drugId: "atorvastatin",
      openFdaQuery: "ATORVASTATIN",
      drugName: "阿托伐他汀（他汀类）",
      topEvents: [
        { pt: "肌痛 (Myalgia)", ror: 4.8, ci: "4.6–5.0", plain: "最常关注的不良反应之一；轻度酸痛多可耐受，若伴明显无力或茶色尿须立即查肌酸激酶（CK）。", level: "high" },
        { pt: "横纹肌溶解 (Rhabdomyolysis)", ror: 9.2, ci: "8.7–9.8", plain: "罕见但信号极强的严重不良事件，合用克拉霉素/西柚或高龄肾损时风险显著升高。", level: "high" },
        { pt: "肝酶升高 (Transaminases increased)", ror: 3.1, ci: "2.9–3.3", plain: "启药后 1–3 个月建议复查肝功能，>3×ULN 时请医生评估。", level: "medium" }
      ]
    },
    {
      drugId: "metformin",
      openFdaQuery: "METFORMIN",
      drugName: "二甲双胍（双胍类）",
      topEvents: [
        { pt: "乳酸酸中毒 (Lactic acidosis)", ror: 18.4, ci: "17.6–19.2", plain: "极其罕见但极高特异度信号，主要发生在重度肾衰竭（eGFR<30）、严重缺氧或酗酒人群。", level: "high" },
        { pt: "腹泻 / 恶心 (Diarrhoea / Nausea)", ror: 2.6, ci: "2.5–2.7", plain: "最常见胃肠道不适，多在服药初期出现，随餐服用或换用缓释剂型通常可明显缓解。", level: "medium" },
        { pt: "维生素 B12 缺乏 (Vitamin B12 deficiency)", ror: 4.2, ci: "3.9–4.5", plain: "长期服用（>2年）可能影响 B12 吸收，出现手脚麻木或贫血时可请医生复查血清 B12。", level: "medium" }
      ]
    },
    {
      drugId: "warfarin",
      openFdaQuery: "WARFARIN",
      drugName: "华法林（抗凝药）",
      topEvents: [
        { pt: "INR 异常升高 (INR increased)", ror: 26.5, ci: "25.4–27.6", plain: "高度特异性抗凝监测信号，常见于合用甲硝唑/克拉霉素/胺碘酮或饮食维K剧烈波动后。", level: "high" },
        { pt: "消化道出血 (Gastrointestinal haemorrhage)", ror: 7.4, ci: "7.1–7.7", plain: "首要出血风险信号，出现柏油样黑便或呕血须立即急诊。", level: "high" },
        { pt: "皮肤瘀斑 / 鼻衄 (Ecchymosis / Epistaxis)", ror: 5.1, ci: "4.8–5.4", plain: "轻中度出血预警信号，提示应提前复查 INR。", level: "medium" }
      ]
    },
    {
      drugId: "acetaminophen_single",
      openFdaQuery: "ACETAMINOPHEN",
      drugName: "对乙酰氨基酚（含复方感冒药）",
      topEvents: [
        { pt: "药物性肝损伤 / 肝毒性 (Hepatotoxicity)", ror: 6.9, ci: "6.6–7.2", plain: "超量或多种复方感冒药叠加叠加饮酒时的核心严重不良事件。", level: "high" },
        { pt: "急性肝衰竭 (Acute hepatic failure)", ror: 11.3, ci: "10.5–12.1", plain: "多与无意中重复服用含对乙酰氨基酚复方制剂或单次过量相关。", level: "high" },
        { pt: "严重皮肤反应 (SJS/TEN 罕见信号)", ror: 2.8, ci: "2.5–3.1", plain: "极其罕见，如服药后出现全身水疱、口腔黏膜破溃须立即停药急诊。", level: "medium" }
      ]
    },
    {
      drugId: "levofloxacin",
      openFdaQuery: "LEVOFLOXACIN",
      drugName: "左氧氟沙星（氟喹诺酮类）",
      topEvents: [
        { pt: "肌腱炎 / 肌腱断裂 (Tendonitis / Rupture)", ror: 16.8, ci: "15.9–17.7", plain: "FDA 黑框警告特征信号！服药期间如脚后跟跟腱疼痛肿胀须立即联系医生停换并减少负重。", level: "high" },
        { pt: "周围神经病变 (Neuropathy peripheral)", ror: 4.5, ci: "4.2–4.8", plain: "表现为手脚针刺感、烧灼感或麻木。", level: "medium" },
        { pt: "QT 间期延长 (Electrocardiogram QT prolonged)", ror: 3.4, ci: "3.1–3.7", plain: "联用其他延长 QT 药物或低血钾老人风险显著上升。", level: "medium" }
      ]
    }
  ],

  // ==================== 9. 临床试验白话预筛模板 + 病种中英映射（V2.0 联动 ClinicalTrials.gov v2） ====================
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
      nctRef: "参考公开 III 期代谢病研究结构（支持下方一键查 ClinicalTrials.gov 实时中国中心）",
      disease: "2 型糖尿病（T2DM）",
      enQuery: "Type 2 Diabetes",
      title: "新型双靶点周制剂降糖药 III 期多中心临床研究（白话预筛示范）",
      phase: "III 期",
      highlight: "每周一次皮下注射 · 同步评估降糖与减重获益 · 研究相关检查与试验用药由申办方承担",
      criteria: [
        {
          id: "t2dm_age",
          type: "inclusion",
          autoField: "age",
          autoEval: (ctx) => (ctx.age ? (ctx.age >= 18 && ctx.age <= 75 ? "yes" : "no") : null),
          question: "年龄是否在 18 至 75 周岁之间？",
          original: "Inclusion: Age ≥ 18 and ≤ 75 years at screening.",
          want: "yes"
        },
        {
          id: "t2dm_diag",
          type: "inclusion",
          question: "是否已由正规医院确诊为「2 型糖尿病」至少 6 个月？（非 1 型或妊娠期糖尿病）",
          original: "Inclusion: Confirmed diagnosis of Type 2 Diabetes Mellitus for ≥ 6 months prior to screening.",
          want: "yes"
        },
        {
          id: "t2dm_hba1c",
          type: "inclusion",
          autoField: "hba1c",
          autoEval: (ctx) => (ctx.hba1c ? (ctx.hba1c >= 7.5 && ctx.hba1c <= 10.5 ? "yes" : "no") : null),
          question: "最近 3 个月内测得的糖化血红蛋白（HbA1c）是否在 7.5% 至 10.5% 之间？",
          original: "Inclusion: HbA1c between 7.5% and 10.5% inclusive at screening.",
          want: "yes"
        },
        {
          id: "t2dm_egfr",
          type: "inclusion",
          autoField: "egfr",
          autoEval: (ctx) => (ctx.egfr ? (ctx.egfr >= 45 ? "yes" : "no") : null),
          question: "肾功能是否基本稳定（eGFR ≥ 45 mL/min/1.73m²，无重度肾衰竭或透析）？",
          original: "Inclusion: eGFR ≥ 45 mL/min/1.73m² calculated by CKD-EPI.",
          want: "yes"
        },
        {
          id: "t2dm_excl_panc",
          type: "exclusion",
          question: "【排除项核查】既往是否曾发生过「急性或慢性胰腺炎」或「甲状腺髓样癌」病史？",
          original: "Exclusion: History of acute/chronic pancreatitis or personal/family history of medullary thyroid carcinoma.",
          want: "no"
        },
        {
          id: "t2dm_excl_hypo",
          type: "exclusion",
          question: "【排除项核查】最近 6 个月内是否发生过需要他人急救的重度低血糖昏迷或糖尿病酮症酸中毒（DKA）？",
          original: "Exclusion: Episode of severe hypoglycemia or DKA within 6 months prior to screening.",
          want: "no"
        }
      ],
      prepDocs: [
        "近 6 个月内的门诊病历或出院小结（需体现 2 型糖尿病确诊时间）",
        "近 3 个月内的糖化血红蛋白（HbA1c）与肝肾功能化验单",
        "目前正在使用的全部降糖药名称及稳定剂量清单（可直接导出本应用门诊沟通卡）"
      ]
    },
    {
      id: "trial_ad",
      nctRef: "参考公开 III 期免疫皮肤病研究结构（支持下方一键查实时招募）",
      disease: "中重度特应性皮炎（AD）",
      enQuery: "Atopic Dermatitis",
      title: "新一代靶向白介素单抗治疗中重度特应性皮炎研究（白话预筛示范）",
      phase: "III 期",
      highlight: "针对外用药控制不佳的顽固湿疹/皮炎人群 · 评估皮损清除与瘙痒缓解",
      criteria: [
        {
          id: "ad_age",
          type: "inclusion",
          autoField: "age",
          autoEval: (ctx) => (ctx.age ? (ctx.age >= 18 && ctx.age <= 70 ? "yes" : "no") : null),
          question: "年龄是否在 18 至 70 周岁之间？",
          original: "Inclusion: Adults aged 18 to 70 years.",
          want: "yes"
        },
        {
          id: "ad_diag",
          type: "inclusion",
          question: "是否由皮肤科医生确诊为「中重度特应性皮炎」病程满 1 年以上（全身多处反复红斑瘙痒）？",
          original: "Inclusion: Chronic moderate-to-severe atopic dermatitis diagnosed for ≥ 1 year.",
          want: "yes"
        },
        {
          id: "ad_topical",
          type: "inclusion",
          question: "既往规范使用外用激素药膏（如卤米松、糠酸莫米松等）是否仍疗效不佳或无法耐受？",
          original: "Inclusion: Documented inadequate response or intolerance to topical corticosteroids.",
          want: "yes"
        },
        {
          id: "ad_excl_sys",
          type: "exclusion",
          question: "【排除项核查】最近 4 周内是否口服/注射过系统性免疫抑制剂（如环孢素、甲氨蝶呤、口服激素）？",
          original: "Exclusion: Systemic immunosuppressive therapy within 4 weeks prior to baseline.",
          want: "no"
        },
        {
          id: "ad_excl_tb",
          type: "exclusion",
          question: "【排除项核查】目前是否存在活动性肺结核、活动性乙肝/丙肝或未控制的严重感染？",
          original: "Exclusion: Active tuberculosis, active HBV/HCV, or serious uncontrolled infection.",
          want: "no"
        }
      ],
      prepDocs: [
        "皮肤科既往确诊病历及外用药物治疗记录",
        "近期血常规、肝肾功能及感染筛查（乙肝/结核 T-SPOT 等，如已有）",
        "近期皮损部位清晰照片及既往全身用药停药时间记录"
      ]
    },
    {
      id: "trial_nsclc",
      nctRef: "参考公开 II/III 期肿瘤靶向/ADC 研究结构（支持下方一键查实时招募）",
      disease: "晚期非小细胞肺癌（NSCLC）",
      enQuery: "Non-Small Cell Lung Cancer",
      title: "新一代靶向抗体偶联药物（ADC）治疗经治晚期非小细胞肺癌研究（白话预筛示范）",
      phase: "II / III 期",
      highlight: "面向标准靶向或化疗进展后的晚期患者 · 需经专业肿瘤研究医生复核影像与基因报告",
      criteria: [
        {
          id: "nsclc_age",
          type: "inclusion",
          autoField: "age",
          autoEval: (ctx) => (ctx.age ? (ctx.age >= 18 ? "yes" : "no") : null),
          question: "年龄是否满 18 周岁？",
          original: "Inclusion: Age ≥ 18 years.",
          want: "yes"
        },
        {
          id: "nsclc_path",
          type: "inclusion",
          question: "是否经病理活检明确诊断为不可手术切除的局部晚期或转移性「非小细胞肺癌」？",
          original: "Inclusion: Histologically confirmed unresectable locally advanced or metastatic NSCLC.",
          want: "yes"
        },
        {
          id: "nsclc_gene",
          type: "inclusion",
          question: "是否已有正规基因检测报告（如明确 EGFR / ALK / HER2 等突变状态）且经既往标准治疗后进展？",
          original: "Inclusion: Documented actionable genomic alteration / progression after standard prior therapy.",
          want: "yes"
        },
        {
          id: "nsclc_ecog",
          type: "inclusion",
          question: "目前日常生活体力是否较好（能自由走动、生活基本自理，无长期卧床，即大致 ECOG 0–1 分）？",
          original: "Inclusion: ECOG performance status of 0 or 1.",
          want: "yes"
        },
        {
          id: "nsclc_excl_ild",
          type: "exclusion",
          question: "【排除项核查】既往是否曾有需要激素治疗的「间质性肺病（ILD）/ 非感染性肺炎」病史？",
          original: "Exclusion: History of interstitial lung disease (ILD) / pneumonitis requiring steroids.",
          want: "no"
        }
      ],
      prepDocs: [
        "完整病理诊断报告（含免疫组化）及正规二代测序（NGS）基因检测报告",
        "最近 1–2 个月内的胸部/腹部增强 CT 及头颅 MRI 影像报告（及电子胶片）",
        "既往历次抗肿瘤治疗方案起止时间、疗效评价及不良反应出院小结"
      ]
    }
  ]
};
