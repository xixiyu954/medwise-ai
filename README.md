# 药懂你（MedWise）V4.0 — 临床专论级循证审方、智能排班、药理图谱与 AI 策略治理平台

> 专为**医药专业背景求职者（医疗产品经理 / AI 医疗策略产品 / 医疗数据与内容运营）**打造的独立旗舰作品集。  
> **零后端代码 · 永久免费 HTTPS 托管 · 零真实患者敏感数据 · 70 题 10 维度评测 100% 通过 · Clinical Monograph Precision V4.0 设计系统**

## 在线公网体验网址（简历可直接附链接）

* **主访问网址（Cloudflare 全球边缘免费域名）**：https://medwise-ai.pages.dev
* **备用网址（GitHub Pages 永久免费域名）**：https://xixiyu954.github.io/medwise-ai/
* **GitHub 源码、设计合同、知识库与迭代复盘文档**：https://github.com/xixiyu954/medwise-ai

---

## V4.0 设计与体验跃迁（融合 10 项前沿 UI/UX 与工程规范）

在完整保留 V3.0 全部临床深度能力与 70/70 评测基准的前提下，V4.0 依据正式的 [`DESIGN.md`](DESIGN.md) 与 [`docs/design-contract.md`](docs/design-contract.md) 完成整站工业级视觉与微交互重铸：

1. **临床专论精密风（Clinical Monograph Precision · Operate 模式）**：移除占用首屏的巨型渐变 Banner 与紫色装饰，采用温润矿物纸白（`#F6F7F5`）+ 纯白工作面板（`#FFFFFF`）+ 药典深松青主色（`#0B5D56`，WCAG AAA 对比度 `7.8:1`），让核心多药审方工作台在首屏即可立即操作。
2. **医疗高辨识字体与排版**：引入专为医疗与低视力场景设计的 `Atkinson Hyperlegible`（清晰区分 `1/I/l` 与 `0/O`）+ `Newsreader`（仅用于品牌徽标与门诊专论摘要单）+ `JetBrains Mono`（LOINC / NCT / FHIR 代码），全站临床指标启用 `tabular-nums`，`16px` 标准字号 / `19px` 长辈大字模式。
3. **纯净临床线性图标体系与扁平结构**：自研 [`js/icons.js`](js/icons.js) 统一 `1.75px` 描边线性 SVG 图标库，彻底消除界面中全部 Emoji 充当图标的模板感；消除圆角卡片单边色条与卡片套娃，门诊沟通卡以真实医院摘要单质感呈现。
4. **Emil Kowalski 微交互动效与 WCAG 2.1 AA 无障碍**：显式属性过渡与 `cubic-bezier(0.23, 1, 0.32, 1)` 阻尼曲线、按键 `scale(0.975)` 触感回弹、`@media (hover: hover)` 触屏友好悬停隔离、OpenFDA / ClinicalTrials.gov 骨架屏加载状态、WAI-ARIA `tablist` 方向键导航、URL `?tab=` 深链接、弹窗 `Escape` 关闭与焦点恢复、移动端 `>= 44px` 触控热区。

---

## 核心临床与策略能力全景（V1.0 → V4.0）

1. **60 项全科 + 肿瘤 / 移植窄治疗窗深度审方**
   * 覆盖 60 项高频西药、含西药复方中成药（999 感冒灵、维 C 银翘片、消渴丸、珍菊降压片、复方甘草片、藿香正气水）、肿瘤靶向药（吉非替尼 / 厄洛替尼、奥希替尼、他莫昔芬、帕博西尼 / 瑞波西利）、移植 / 风湿窄窗药（他克莫司 / 环孢素、甲氨蝶呤每周一次防误服、秋水仙碱黑框禁忌、糖皮质激素）及活血中药 / 圣约翰草 / 西柚 / 酒精。
   * 34 条高临床深度规则 + 孕 / 哺 / 儿 / 65 岁+ Beers 2023 四维特殊人群护栏 + 对乙酰氨基酚（APAP）单日剂量可视化累加条。
2. **每日智能服药排班表与冰箱贴 PNG 导出**
   * 确定性临床服药约束求解引擎：自动将钙片 / 铁剂 / 达喜与清晨优甲乐 / 阿仑膦酸钠错开 `≥4 小时`防螯合；护胃药自动与优甲乐错峰至晚餐前；排钾利尿剂与口服激素锁定清晨；短效辛伐他汀锁定睡前；甲氨蝶呤自动剥离出每日表并标“每周仅服 1 次”；支持导出大字版冰箱贴 PNG。
3. **药理知识图谱 × 多期化验趋势 × 权威实时 API × HL7 FHIR R4**
   * 原生 SVG 交互式药理知识图谱（支持键盘与点击查看药理解析）。
   * 原生 SVG 多期化验纵向趋势折线图 + 确定性 CKD-EPI 2021 eGFR 自动估算与跨模块联动预警。
   * 直连 OpenFDA FAERS 与 ClinicalTrials.gov API v2，内置骨架屏加载与离线优雅降级。
   * HL7 FHIR R4 标准脱敏 Bundle JSON 导出 + 1 分钟门诊沟通摘要单 PNG / 打印排版。
4. **AI 策略治理、合规科普工坊与 70 题 10 维度评测基准**
   * 急症红线 0ms 前置拦截器、医疗科普文案合规自审器（Compliance Linter）、一键生成 0 违规小红书科普草稿、70 题 10 维度消融对比柱状图与 Markdown 评测报告导出、可选 BYOK 循证 AI 三层护栏抽屉。

---

## 目录结构

```text
medwise/
├── DESIGN.md                                   # V4.0 正式设计系统规范（9 大标准章节）
├── index.html                                  # 6 大临床模块主入口（双击即可离线运行）
├── styles.css                                  # V4.0 Clinical Monograph 样式系统（含长辈大字与打印排版）
├── data/
│   ├── knowledge-base.js                       # 60 项全量知识库、34 条规则、特殊人群、FAERS 与随访趋势
│   ├── compliance-rules.js                     # 急症红线拦截词库 + 医疗合规自审词库
│   ├── eval-benchmark.js                       # 70 题 10 维度黄金评测基准
│   ├── drugs_and_ddi.csv                       # Excel / 飞书可编辑全量药品与排班表
│   ├── special_populations.csv                 # 特殊人群（孕 / 哺 / 儿 / 老年 Beers）红线表
│   ├── lab_indicators.csv                      # 检验指标与联动规则表
│   └── eval_benchmark_70.csv                   # 70 题评测集 CSV
├── js/
│   ├── icons.js                                # V4.0 统一 1.75px 描边原生临床 SVG 图标库
│   ├── engine.js                               # 审方、智能排班求解、CKD-EPI、FHIR R4、合规与科普生成引擎
│   ├── graph.js                                # 原生 SVG 交互式药理知识图谱渲染器
│   ├── charts.js                               # 原生 SVG 多期化验纵向趋势折线图渲染器
│   ├── live-apis.js                            # OpenFDA FAERS + ClinicalTrials.gov v2 + BYOK AI 适配层
│   └── app.js                                  # 主交互控制器、WAI-ARIA 导航、PNG 导出与 70 题评测看板
└── docs/
    ├── design-contract.md                      # V4.0 设计合同（证据、Keep/Change/Do-not-copy、交互状态）
    ├── implementation-handoff.md               # V4.0 工程实现验收合同
    ├── PRD_MedWise_v1.md                       # V1.0 精简工业级 PRD
    ├── Compliance_and_Eval_Spec.md             # 合规词库 SOP + Coze / Dify Prompt 模板
    └── Iteration_Blueprint_and_Changelog.md    # V1.0 → V4.0 完整蓝图与迭代复盘文档
```
