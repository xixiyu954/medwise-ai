# 药懂你（MedWise）V10.0 — 120 项全专科与含西药中成药循证用药平台

> 零后端纯本地运行的循证合理用药与临床药学自查工具，严格坚守非诊疗合规边界。  
> **120 项全专科药库 × 72 条高危规则 × 22 项特殊人群护栏 × 10 大临床专科浏览器 × 7 项东亚高频 CPIC 基因 × 11 类 ADR 反向溯源 · 200 题 22 维度临床验证 100% 通过 · PWA 离线可用 · 零隐私上传**

## 在线访问网址

* **主访问网址（Cloudflare 全球边缘免费域名）**：https://medwise-ai.pages.dev
* **备用网址（GitHub Pages 永久免费域名）**：https://xixiyu954.github.io/medwise-ai/
* **GitHub 源码与临床知识库**：https://github.com/xixiyu954/medwise-ai

---

## V10.0 全专科与中成药排雷纵深（120 项全专科药库 × 72 条规则）

1. **V10.0 新增四大高发临床盲区（+20 药 / +12 规则 / +4 人群护栏 / 10 大专科浏览器）**
   * **眼科、耳鼻喉与皮肤外用**：噻吗洛尔滴眼液（经鼻泪管全身吸收诱发哮喘与心动过缓 + What-If 换拉坦前列素对比）、拉坦前列素滴眼液（睡前滴 + 眼药水开封 28 天红线 + 多种滴眼液隔 5–10 分钟）、羟甲唑啉鼻喷（连用超 7 天药物性鼻炎反跳 + 6 岁以下禁用）、中强效外用激素药膏与他克莫司软膏（外涂遇酒精仍诱发面部潮红灼热）。
   * **妇产科与骨科抗骨质疏松**：黄体酮/地屈孕酮（睡前远离高脂餐防眩晕 + 强酶诱导保胎失效）、孕期叶酸亚铁（自动与优甲乐错开 ≥4h 防螯合 + 良性黑便鉴别）、拉贝洛尔（妊娠期安全降压一线）、戊酸雌二醇（直接拮抗他莫昔芬 + 围术期 VTE 血栓）、左炔诺孕酮紧急避孕（强酶诱导避孕失败）、**地舒单抗普罗力**（每 6 月注射严禁延迟防反跳骨折 + FDA 2024 重度 CKD 低钙黑框 + 拔牙 MRONJ）、唑来膦酸密固达（eGFR `<35` 禁用）、骨化三醇（高钙/噻嗪/地高辛红线）与替扎尼定（CYP1A2 休克交互）。
   * **中国高频 10 大“含西药成分中成药”深度排雷**：新增**新癀片**（隐含吲哚美辛 NSAID，自动检出同类重叠、隐蔽三联伤肾与华法林出血）、**强力枇杷露**（隐含罂粟壳阿片，儿童/孕哺禁用）、**北京降压 0 号**（四联西药含氢氯噻嗪/氨苯蝶啶/利血平）、**重感灵片**（隐含安乃近粒缺+氯苯那敏）、**小儿氨酚黄那敏颗粒**（儿童 APAP 叠加过量重灾区）与**牛黄解毒片**（含雄黄硫化砷，孕哺童禁用且忌久服与铁剂）。
2. **全链路临床底座贯通（V1.0–V10.0）**
   * 覆盖 10 大临床专科（心内抗栓、内分泌泌尿、精神神经镇痛、呼吸消化肝病、感染抗病毒含 Paxlovid、肿瘤风湿移植、五官皮肤外用、妇产骨科与中成药排雷）；全量打通智能排班、肝肾指标联动、漏服决策、围术期/造影/拔牙/生病日雷达、开封稳定性、慢病复查 `.ics`、ADR 反向溯源、7 日依从性 PDC、6 大饮食避坑矩阵、HL7 FHIR R4 导出及 **200 题 22 维度临床验证集**（含 [eval_benchmark_200.csv](data/eval_benchmark_200.csv)）。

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
│   ├── knowledge-base.js                       # 100 项全专科药库、60 条规则、18 条人群护栏、7 项 CPIC PGx、11 类 ADR 与家庭档案
│   ├── compliance-rules.js                     # 急症红线拦截词库 + 医疗合规自审词库
│   ├── eval-benchmark.js                       # 180 题 20 维度多专科临床安全验证集
│   ├── eval_benchmark_180.csv                  # 180 题临床验证集 CSV
│   └── drugs_and_ddi.csv / special_populations.csv / lab_indicators.csv
├── js/
│   ├── icons.js                                # 统一 1.75px 描边原生临床 SVG 图标库（全站 0 Emoji）
│   ├── engine.js                               # 100 药审方、CPIC PGx、ADR 溯源、食药矩阵、PDC、儿科、慢病监测、围术期与 FHIR 引擎
│   ├── graph.js                                # 原生 SVG 交互式药理知识图谱渲染器
│   ├── charts.js                               # 原生 SVG 多期化验纵向趋势折线图渲染器
│   ├── live-apis.js                            # OpenFDA FAERS + ClinicalTrials.gov v2 + BYOK AI 适配层
│   └── app.js                                  # 8 大专科分类浏览、家庭档案、WAI-ARIA 导航、PNG/ICS/FHIR 导出与 180 题验证看板
└── docs/
    ├── design-contract.md                      # 设计合同与 6 类交互状态规范
    ├── implementation-handoff.md               # 工程验收标准
    ├── PRD_MedWise_v1.md                       # V1.0 精简工业级 PRD
    ├── Compliance_and_Eval_Spec.md             # 合规词库 SOP + Coze / Dify Prompt 模板
    └── Iteration_Blueprint_and_Changelog.md    # V1.0 → V9.0 完整临床演进记录
```
