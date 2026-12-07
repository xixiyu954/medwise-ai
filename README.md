# 药懂你（MedWise）V8.0 — 服药前后全周期家庭照护、CPIC 基因、ADR 溯源与 AI 策略旗舰平台

> 专为**医药专业背景求职者（医疗产品经理 / AI 医疗策略产品 / 医疗数据与内容运营）**打造的独立旗舰作品集。  
> **零后端代码 · PWA 离线安装 · 永久免费 HTTPS 托管 · 零真实患者敏感数据 · 75 项临床药库 × 44 条高危规则 × 7 项 CPIC 基因 × 10 类 ADR 溯源 · 160 题 18 维度评测 100% 通过 · Clinical Monograph Precision 设计系统**

## 在线公网体验网址（简历可直接附链接）

* **主访问网址（Cloudflare 全球边缘免费域名）**：https://medwise-ai.pages.dev
* **备用网址（GitHub Pages 永久免费域名）**：https://xixiyu954.github.io/medwise-ai/
* **GitHub 源码、设计合同、知识库与迭代复盘文档**：https://github.com/xixiyu954/medwise-ai

---

## V8.0 全周期核心突破（V1.0 → V8.0 演进全景）

1. **不良反应反向溯源引擎（ADR 因果排查 + ePRO 日志 + HL7 FHIR R4 `AdverseEvent`）（V8.0 新增）**
   * 面向患者“服药后出现不适是不是药引起的”高频刚需，覆盖 10 类典型与红旗 ePRO 症状（持续干咳/ILD 气短、他汀肌痛+SLCO1B1 叠加、地平脚踝水肿、出血瘀斑、消渴丸隐含格列本脲低血糖、卡马西平/别嘌醇 SJS/TEN 水疱急诊升级、头晕跌倒、胃痛反酸、电解质抽筋与氯苯那敏嗜睡）。
   * 支持**防牵强归因负样本特异度保护**，并可一键记入 ePRO 门诊不适日志，自动同步至 1 分钟门诊卡与国际标准 **HL7 FHIR R4 `AdverseEvent`** 资源。
2. **7 日用药依从性打卡（PDC 执行率看板）+ 中国家庭 6 大食药营养素避坑矩阵（V8.0 新增）**
   * **7 日依从性热力打卡（Tab 2）**：点击时段格子即可循环记录「已按时服 / 漏服 / 未记录」，实时统计 7 日 PDC 依从率、连续达标天数并自动定位最高漏服薄弱时段，同步输出至门诊卡与 **FHIR `Observation (LOINC 71799-1)`**。
   * **6 大中国家庭饮食避坑矩阵（Tab 2）**：依据当前在用药物实时核算**酒精/料酒**、**西柚（CYP3A4 精准区分瑞舒伐他汀）**、**深绿叶菜维 K（华法林保持稳定而非绝对禁食）**、**低钠盐含氯化钾/高钾蔬果**、**牛奶豆浆浓茶咖啡 2–4h 错峰**及**控盐与甘草/圣约翰草**风险。
3. **东亚高频 CPIC 药物基因 + 儿科按体重退烧核对 + 慢病复查监测 & PWA 离线安装（V7.0）**
   * 覆盖 7 项东亚高频 CPIC A 级基因护栏（写入 FHIR LOINC）、`<3m / 3–6m / ≥6m` 儿童按体重退烧毫升换算（含 500/400mg 成人封顶）、慢病复查周期表 + `.ics` 日历导出及 PWA 诊室离线安装支持。
4. **围术期 / 造影 / 拔牙 / SADMANS 生病日雷达 × 漏服决策 × 家庭多成员药箱 × 160 题 18 维度评测（V1.0–V8.0）**
   * 完整整合漏服严防双倍决策器、药箱效期与硝酸甘油开封挥发红线、零服务器 `#mw=` 脱敏同步链接、What-If 安全替代模拟复审、OpenFDA FAERS & ClinicalTrials.gov v2 实时 API、3 渠道 0 违规科普工坊及 **160 题 18 维度黄金评测基准**（含 [eval_benchmark_160.csv](data/eval_benchmark_160.csv)）。

---

## 目录结构

```text
medwise/
├── DESIGN.md                                   # 正式设计系统规范（9 大标准章节）
├── index.html                                  # 6 大临床模块主入口（双击即可离线运行）
├── styles.css                                  # Clinical Monograph 样式系统（含长辈大字与打印排版）
├── manifest.webmanifest                        # PWA 应用清单（支持安装至手机/桌面）
├── sw.js                                       # PWA 离线核心壳 Service Worker（外网 API 不拦截）
├── assets/
│   └── icon.svg                                # 临床盾徽矢量应用图标
├── data/
│   ├── knowledge-base.js                       # 75 项全量药库、44 条规则、13 条人群护栏、7 项 CPIC PGx、What-If 与家庭档案
│   ├── compliance-rules.js                     # 急症红线拦截词库 + 医疗合规自审词库
│   ├── eval-benchmark.js                       # 160 题 18 维度黄金评测基准
│   ├── eval_benchmark_160.csv                  # 160 题评测集 CSV（Excel / 飞书可直接导入）
│   └── drugs_and_ddi.csv / special_populations.csv / lab_indicators.csv
├── js/
│   ├── icons.js                                # 统一 1.75px 描边原生临床 SVG 图标库（全站 0 Emoji）
│   ├── engine.js                               # 审方、CPIC PGx、ADR 溯源、食药矩阵、PDC 依从性、儿科换算、慢病监测、围术期与 FHIR 引擎
│   ├── graph.js                                # 原生 SVG 交互式药理知识图谱渲染器
│   ├── charts.js                               # 原生 SVG 多期化验纵向趋势折线图渲染器
│   ├── live-apis.js                            # OpenFDA FAERS + ClinicalTrials.gov v2 + BYOK AI 适配层
│   └── app.js                                  # 家庭档案协调、WAI-ARIA 导航、PNG/ICS/FHIR 导出、PWA 注册与 160 题评测看板
└── docs/
    ├── design-contract.md                      # 设计合同与 6 类交互状态规范
    ├── implementation-handoff.md               # 工程验收标准
    ├── PRD_MedWise_v1.md                       # V1.0 精简工业级 PRD
    ├── Compliance_and_Eval_Spec.md             # 合规词库 SOP + Coze / Dify Prompt 模板
    └── Iteration_Blueprint_and_Changelog.md    # V1.0 → V8.0 完整蓝图与迭代复盘文档
```
