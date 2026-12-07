# 药懂你（MedWise）V2.5 — 零后端循证用药、药理图谱与 AI 策略治理旗舰原型

> 专为**医药专业背景求职者（医疗产品经理 / AI 医疗策略产品 / 医疗数据与内容运营）**打造的深度独立作品集项目。  
> **零后端代码 · 永久免费 HTTPS 托管 · 零真实患者敏感数据 · 50 题 8 维度评测 100% 通过**

## 🌐 在线公网体验网址（简历可直接附链接）

* **主访问网址（Cloudflare 全球边缘免费域名）**：https://medwise-ai.pages.dev
* **备用网址（GitHub Pages 永久免费域名）**：https://xixiyu954.github.io/medwise-ai/
* **GitHub 源码、知识库与迭代复盘文档**：https://github.com/xixiyu954/medwise-ai

> 每次向本仓库 `main` 分支提交更新后，Cloudflare Pages 与 GitHub Pages 均会自动重新构建并同步上线。

---

## ✨ V2.5 核心能力全景（V1.0 → V1.5 → V2.0 → V2.5 完整迭代）

1. **多药避坑 & 中国特色中西药深度审方（V1.5）**
   * 覆盖 **48 项**高频西药、含西药复方中成药（999感冒灵、维C银翘片、消渴丸、珍菊降压片、复方甘草片、藿香正气水）、活血中药（丹参/银杏/三七）、圣约翰草及酒精/西柚饮食因子。
   * **26 条高临床价值规则**：包含 Triple Whammy 三联伤肾、QT 间期延长、5-羟色胺综合征（SSRI+右美沙芬）、洋地黄中毒、别嘌醇+硫唑嘌呤骨髓抑制、丹参×华法林出血等。
   * **4 大特殊人群一键安全护栏**：孕妇/备孕（致畸红线）、哺乳期（LactMed）、儿童 `<18岁`（瑞氏综合征/软骨损伤）、**65岁+长辈（AGS Beers Criteria 2023）**。
   * **对乙酰氨基酚（APAP）单日典型剂量可视化累加进度条**，直观警示超量肝损伤。
2. **药理知识图谱 × 真实世界权威公开 API 联动（V2.0）**
   * **原生 SVG 交互式药理知识图谱**：实时动态可视化 `已选药品 → 活性成分 → CYP450/靶点通路 → 临床风险节点`，点击任意节点查看药理解析。
   * **OpenFDA FAERS 真实世界药物警戒看板**：展示 ROR 信号参考，并支持一键实时请求 `api.fda.gov/drug/event.json` 获取最新报送 Top 8 排行（网络受限时优雅降级）。
   * **ClinicalTrials.gov API v2 实时在招试验检索**：除 3 套白话三值逻辑预筛（自动同步化验单 eGFR/HbA1c）外，支持输入中文/英文病种直连官方接口检索**含中国研究中心**的真实在招试验。
3. **医疗 AI 策略治理与合规工具箱（V2.5）**
   * **医疗科普文案合规自审器（Compliance Linter）**：自动扫描越界确诊、指令停药、广告法极限词与药物警戒因果夸大，输出合规替换话术。
   * **50 题 8 维度黄金评测基准（含负样本防误报/特异度测试）**：一键运行实时跑分、可视化柱状图对比“裸大模型参考基线 vs 药懂你策略引擎”，并支持**一键导出 Markdown 评测报告**直接放进作品集。
   * **可选 BYOK 循证 AI 自由追问抽屉**：支持零配置离线复诊脚本生成，或填入个人 OpenAI 兼容 Key 演示“前置急症熔断 → 本地知识库强注入 → 后置合规扫描”全链路。
   * **本地隐私与 1 分钟门诊沟通卡**：免登录、零云端落盘、可选本机暂存开关（一键彻底销毁）、浏览器原生 Canvas 导出高清 PNG 门诊长图。

---

## 📁 项目目录结构

```text
medwise/
├── index.html                        # 主应用入口（双击即可离线运行）
├── styles.css                        # 临床清爽级样式表（含长辈大字模式与打印样式）
├── data/
│   ├── knowledge-base.js             # 48 项全量知识库、26 条规则、特殊人群与 FAERS 参考
│   ├── compliance-rules.js           # 急症红线拦截词库 + 合规自审词库
│   ├── eval-benchmark.js             # 50 题 8 维度评测黄金集
│   ├── drugs_and_ddi.csv             # Excel / 飞书多维表格可编辑药品与冲突表
│   ├── special_populations.csv       # 特殊人群（孕/哺/儿/老年 Beers）红线表
│   ├── lab_indicators.csv            # 检验指标与用药联动表
│   └── eval_benchmark_50.csv         # 50 题黄金评测集 CSV
├── js/
│   ├── engine.js                     # 确定性审方、CKD-EPI 2021、APAP 估算、急症与合规引擎
│   ├── graph.js                      # 零依赖原生 SVG 交互式药理知识图谱渲染器
│   ├── live-apis.js                  # OpenFDA FAERS + ClinicalTrials.gov v2 + BYOK AI 适配层
│   └── app.js                        # 主交互控制器、Canvas 长图生成与评测报告导出
└── docs/
    ├── PRD_MedWise_v1.md                       # V1.0 精简工业级 PRD
    ├── Compliance_and_Eval_Spec.md             # 合规词库 SOP + Coze/Dify Prompt 模板
    └── Iteration_Blueprint_and_Changelog.md    # V1.0 → V2.5 完整迭代蓝图与面试复盘文档
```
