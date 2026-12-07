# 药懂你（MedWise）V7.0 — CPIC 精准用药基因、儿科体重换算、慢病监测与医疗 AI 策略旗舰平台

> 专为**医药专业背景求职者（医疗产品经理 / AI 医疗策略产品 / 医疗数据与内容运营）**打造的独立旗舰作品集。  
> **零后端代码 · PWA 离线安装 · 永久免费 HTTPS 托管 · 零真实患者敏感数据 · 75 项临床药库 × 44 条高危规则 × 7 项 CPIC 药物基因 · 140 题 16 维度评测 100% 通过 · Clinical Monograph Precision 设计系统**

## 在线公网体验网址（简历可直接附链接）

* **主访问网址（Cloudflare 全球边缘免费域名）**：https://medwise-ai.pages.dev
* **备用网址（GitHub Pages 永久免费域名）**：https://xixiyu954.github.io/medwise-ai/
* **GitHub 源码、设计合同、知识库与迭代复盘文档**：https://github.com/xixiyu954/medwise-ai

---

## V7.0 全周期核心突破（V1.0 → V7.0 演进全景）

1. **东亚 / 中国人群高频药物基因组学护栏（CPIC PGx）+ HL7 FHIR R4 LOINC 互通（V7.0 新增）**
   * 覆盖 7 大东亚高频 CPIC A 级精准用药红线：**CYP2C19 弱代谢 × 氯吡格雷**（抗栓失效黑框）、**HLA-B*15:02 × 卡马西平**（致命 SJS/TEN）、**HLA-B*58:01 × 别嘌醇**（剥脱性皮炎红线）、**NUDT15/TPMT × 硫唑嘌呤**（东亚高发致命骨髓抑制）、**SLCO1B1 × 辛伐他汀**（肌病飙升）、**CYP2D6 × 他莫昔芬**、**VKORC1/CYP2C9 × 华法林**，并在导出 HL7 FHIR R4 Bundle 时自动生成标准 LOINC 基因 `Observation` 与 `DetectedIssue`。
2. **儿童按体重退烧安全剂量换算器 + 个性化慢病复查监测计划 & PWA 离线安装（V7.0 新增）**
   * **儿科按体重退烧核对**：内置 `<3 月龄` 儿科急症拦截、`3–6 月龄` 禁用布洛芬护栏、`≥6 月龄` 对乙酰氨基酚与布洛芬按 kg 精准换算国内常用滴剂 / 混悬液毫升数，并自动执行成人单次封顶（500mg / 400mg）。
   * **慢病复查监测时间轴 + `.ics` 日历导出**：依据华法林、二甲双胍（联动 eGFR 与长期维生素 B12）、他汀、甲氨蝶呤、优甲乐、胺碘酮与肿瘤靶向药自动生成指南复查周期计划，一键导出手机复查日历。
   * **PWA 离线可安装**：配置 `manifest.webmanifest` 与 `sw.js`（仅 HTTPS / localhost 注册，保持 `file://` 零报错双击直开），支持医院诊室弱网 / 断网照常打开审方。
3. **临床漏服补服决策引擎 + 围术期 / 造影 / 拔牙 / 生病日（SADMANS）雷达 + 药箱效期与零后端脱敏同步（V6.0）**
   * 覆盖 4 大高危检查手术与生病日脱水场景、漏服严防双倍决策器、硝酸甘油开封 3–6 月挥发红线，以及 RFC 3986 纯前端 `#mw=` 脱敏链接同步与全员 JSON 备份恢复。
4. **家庭多成员药箱 × 处方文本智能解析 × 75 项药库 / 44 条规则 × What-If 模拟 × 140 题 16 维度评测（V1.0–V7.0）**
   * 支持每日排班 PNG & `.ics` 导出、药理知识图谱、多期化验趋势、OpenFDA FAERS 与 ClinicalTrials.gov API v2 实时查询、3 渠道 0 违规科普工坊及 **140 题 16 维度黄金评测基准**（含 [eval_benchmark_140.csv](data/eval_benchmark_140.csv)）。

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
│   ├── eval-benchmark.js                       # 140 题 16 维度黄金评测基准
│   ├── eval_benchmark_140.csv                  # 140 题评测集 CSV（Excel / 飞书可直接导入）
│   └── drugs_and_ddi.csv / special_populations.csv / lab_indicators.csv
├── js/
│   ├── icons.js                                # 统一 1.75px 描边原生临床 SVG 图标库（全站 0 Emoji）
│   ├── engine.js                               # 审方、CPIC PGx、儿科体重换算、慢病监测、围术期雷达、漏服、排班、ICS、FHIR R4 引擎
│   ├── graph.js                                # 原生 SVG 交互式药理知识图谱渲染器
│   ├── charts.js                               # 原生 SVG 多期化验纵向趋势折线图渲染器
│   ├── live-apis.js                            # OpenFDA FAERS + ClinicalTrials.gov v2 + BYOK AI 适配层
│   └── app.js                                  # 家庭档案协调、WAI-ARIA 导航、PNG/ICS/FHIR 导出、PWA 注册与 140 题评测看板
└── docs/
    ├── design-contract.md                      # 设计合同与 6 类交互状态规范
    ├── implementation-handoff.md               # 工程验收标准
    ├── PRD_MedWise_v1.md                       # V1.0 精简工业级 PRD
    ├── Compliance_and_Eval_Spec.md             # 合规词库 SOP + Coze / Dify Prompt 模板
    └── Iteration_Blueprint_and_Changelog.md    # V1.0 → V7.0 完整蓝图与迭代复盘文档
```
