# 药懂你（MedWise）V5.0 — 家庭多成员循证审方、处方解析、智能排班与医疗 AI 策略旗舰平台

> 专为**医药专业背景求职者（医疗产品经理 / AI 医疗策略产品 / 医疗数据与内容运营）**打造的独立旗舰作品集。  
> **零后端代码 · 永久免费 HTTPS 托管 · 零真实患者敏感数据 · 75 项临床药库 × 44 条高危规则 · 100 题 12 维度评测 100% 通过 · Clinical Monograph Precision 设计系统**

## 在线公网体验网址（简历可直接附链接）

* **主访问网址（Cloudflare 全球边缘免费域名）**：https://medwise-ai.pages.dev
* **备用网址（GitHub Pages 永久免费域名）**：https://xixiyu954.github.io/medwise-ai/
* **GitHub 源码、设计合同、知识库与迭代复盘文档**：https://github.com/xixiyu954/medwise-ai

---

## V5.0 四大旗舰跃迁（V1.0 → V5.0 全栈产品演进）

1. **家庭多成员照护药箱 + 处方 / 微信药单文本智能解析**
   * **家庭多成员独立档案**：一键切换「本人默认药箱」「爸爸（冠心病三高）」「妈妈（甲减骨松糖友）」「孕期 / 备孕家人」或新建自定义脱敏成员，自动隔离并同步每个人的在用药物、化验单、6 个月随访曲线与门诊摘要卡。
   * **确定性中文处方实体解析器**：直接粘贴医生出院带药清单或长辈微信消息（支持「诺欣妥」「波立维」「洛赛克」「立普妥」「拜唐苹」「福善美」「德巴金」等高频商品名自动映射），采用**最长跨度消歧算法**杜绝子串误拆（如精准识别「沙库巴曲缬沙坦」而不误拆普通「缬沙坦」），并同步推断特殊人群与触发 0ms 急症熔断。
2. **75 项全科 / 心血管代谢新药 / 肿瘤专科药库 + 44 条高危规则 + What-If 安全替代对比复审**
   * 扩充至 **75 项临床高频药** 与 **44 条深度规则**，新增沙库巴曲缬沙坦（诺欣妥 ARNI）+ 普利类 36 小时洗脱血管性水肿红线、双重 RAAS 阻断禁忌、达格列净（SGLT2i）、司美格鲁肽（GLP-1RA 周制剂）、瑞舒伐他汀（非 CYP3A4 对照）、美托洛尔 + 维拉帕米房室阻滞、氟康唑 / 伏立康唑、利福平全酶诱导、非布司他 + 硫唑嘌呤致死禁忌、丙戊酸钠孕期致畸红线及喹硫平老年 Beers 黑框警戒。
   * **What-If 低冲突讨论方案实时模拟**：在高危告警卡片内支持一键模拟复审指南低干扰方向（如氯吡格雷 + 奥美拉唑 → 模拟换泮托拉唑；一代靶向药 + 拉唑 → 法莫替丁；辛伐他汀 → 瑞舒伐他汀；消渴丸 → 西格列汀），量化呈现 `Before → After` 高危数量变化并严守非处方合规声明。
3. **每日 5 时段智能排班 + 冰箱贴 PNG + RFC 5545 手机日历 `.ics` 循环闹钟导出**
   * 自动避开金属阳离子螯合（≥4h）、锁定清晨利尿剂/激素、睡前短效他汀，并自动区分高警示口服每周一次（甲氨蝶呤）与每周一次周制剂注射（司美格鲁肽）。
   * 新增 **RFC 5545 标准 `.ics` 手机日历导出**（内含 `RRULE:FREQ=DAILY` / `RRULE:FREQ=WEEKLY` 与 `VALARM` 提前提醒），免装 App 直接导入 iPhone / 安卓原生系统日历即可自动提醒。
4. **3 渠道 0 违规科普工坊 + 100 题 12 维度医疗 AI 防幻觉评测基准**
   * 科普工坊支持一键切换 **小红书避坑笔记 / 家庭微信群长辈白话 / 公众号药学深度解析** 三大渠道模板，经 Compliance Linter 认证 0 违规并支持一键复制。
   * 评测基准升级至 **100 题 12 维度**（新增心血管新药与抗感染 15 题 + 处方解析 / What-If / ICS / 多渠道合规 15 题），支持实时柱状消融对比与一键导出 Markdown / CSV 评测报告。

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
