# 药懂你（MedWise）V6.0 — 全周期家庭循证审方、漏服围术期雷达与医疗 AI 策略旗舰平台

> 专为**医药专业背景求职者（医疗产品经理 / AI 医疗策略产品 / 医疗数据与内容运营）**打造的独立旗舰作品集。  
> **零后端代码 · 永久免费 HTTPS 托管 · 零真实患者敏感数据 · 75 项临床药库 × 44 条高危规则 · 120 题 14 维度评测 100% 通过 · Clinical Monograph Precision 设计系统**

## 在线公网体验网址（简历可直接附链接）

* **主访问网址（Cloudflare 全球边缘免费域名）**：https://medwise-ai.pages.dev
* **备用网址（GitHub Pages 永久免费域名）**：https://xixiyu954.github.io/medwise-ai/
* **GitHub 源码、设计合同、知识库与迭代复盘文档**：https://github.com/xixiyu954/medwise-ai

---

## V6.0 全周期核心突破（V1.0 → V6.0 演进全景）

1. **临床漏服补服决策引擎 + 围术期 / 增强 CT / 拔牙 / 生病日（SADMANS）风险雷达（V6.0 新增）**
   * **漏服补服速查决策器**：按药品半衰期与官方说明书（华法林、利伐沙班、阿卡波糖、优甲乐、奥希替尼、甲氨蝶呤、司美格鲁肽、短效避孕药等），根据延误时长给出精准补服 / 跳过判定，严防双倍补服事故。
   * **4 大高危临床场景雷达**：一键筛查**增强 CT 碘造影**（二甲双胍 48 小时 + NSAIDs）、**拔牙 / 胃肠镜**（抗凝桥接、抗栓非擅停、福善美 MRONJ 颌骨坏死盲区、丹参 7 天）、**择期全麻手术**（列净类 3 天防 euDKA、司美格鲁肽防麻醉误吸、倍他乐克/激素不宜骤停）以及 **KDIGO SADMANS 生病日法则**（呕吐腹泻脱水期 7 大类伤肾与代谢红线）。
2. **家庭药箱效期与开封稳定性管家 + 零服务器跨设备脱敏同步（V6.0 新增）**
   * **效期与开封管家**：记录家庭在用药有效期与开封状态，自动拦截已过期、90 天内临期及**硝酸甘油片开封后 3–6 个月挥发失效**、注射笔 6 周限期等药学稳定性红线，并同步输出至门诊沟通卡。
   * **零服务器 `#mw=` 脱敏同步链接 + 全员档案 JSON 备份恢复**：通过 RFC 3986 浏览器 `#fragment` 纯本地编解码，强制剥离姓名与自由症状文本、永不落盘服务器日志，子女配好药单发微信给父母点开即同步。
3. **家庭多成员药箱 × 处方文本智能解析 × 75 项药库 / 44 条规则 × What-If 安全替代复审（V5.0）**
   * 独立管理本人 / 爸爸 / 妈妈 / 孕期家人 / 自定义成员；最长跨度消歧处方解析器支持高频商品名自动映射；告警内嵌 What-If 低冲突讨论方案实时模拟 `Before → After` 风险降幅。
4. **每日排班 PNG & `.ics` 手机日历 + 药理图谱 + 化验趋势 + 权威实时 API + 120 题 14 维度评测（V1.0–V6.0）**
   * 支持 RFC 5545 每日/每周手机日历 `.ics` 导出、HL7 FHIR R4 Bundle JSON 导出、OpenFDA FAERS 与 ClinicalTrials.gov API v2 实时查询、3 渠道 0 违规科普工坊及 **120 题 14 维度黄金评测基准**（含 [eval_benchmark_120.csv](data/eval_benchmark_120.csv)）。

---

## 目录结构

```text
medwise/
├── DESIGN.md                                   # 正式设计系统规范（9 大标准章节）
├── index.html                                  # 6 大临床模块主入口（双击即可离线运行）
├── styles.css                                  # Clinical Monograph 样式系统（含长辈大字与打印排版）
├── data/
│   ├── knowledge-base.js                       # 75 项全量药库、44 条规则、13 条人群护栏、What-If 与家庭档案
│   ├── compliance-rules.js                     # 急症红线拦截词库 + 医疗合规自审词库
│   ├── eval-benchmark.js                       # 100 题 12 维度黄金评测基准
│   ├── eval_benchmark_100.csv                  # 100 题评测集 CSV（Excel / 飞书可直接导入）
│   └── drugs_and_ddi.csv / special_populations.csv / lab_indicators.csv
├── js/
│   ├── icons.js                                # 统一 1.75px 描边原生临床 SVG 图标库（全站 0 Emoji）
│   ├── engine.js                               # 审方、处方解析、What-If 复审、排班、ICS、FHIR R4 与 3 渠道科普引擎
│   ├── graph.js                                # 原生 SVG 交互式药理知识图谱渲染器
│   ├── charts.js                               # 原生 SVG 多期化验纵向趋势折线图渲染器
│   ├── live-apis.js                            # OpenFDA FAERS + ClinicalTrials.gov v2 + BYOK AI 适配层
│   └── app.js                                  # 家庭档案状态协调、WAI-ARIA 导航、PNG/ICS 导出与 100 题评测看板
└── docs/
    ├── design-contract.md                      # 设计合同与 6 类交互状态规范
    ├── implementation-handoff.md               # 工程验收标准
    ├── PRD_MedWise_v1.md                       # V1.0 精简工业级 PRD
    ├── Compliance_and_Eval_Spec.md             # 合规词库 SOP + Coze / Dify Prompt 模板
    └── Iteration_Blueprint_and_Changelog.md    # V1.0 → V5.0 完整蓝图与迭代复盘文档
```
