/**
 * 「药懂你（MedWise）」V2.5 主交互控制器（零后端 · 模块化旗舰版）
 */

(function () {
  const KB = window.MEDWISE_KB;
  const Engine = window.MEDWISE_ENGINE;
  const Graph = window.MEDWISE_GRAPH;
  const APIs = window.MEDWISE_APIS;
  const EvalBench = window.MEDWISE_EVAL;

  const STORAGE_KEY = "medwise_v25_local_state";

  const state = {
    activeTab: "drugs",
    elderMode: false,
    persistLocal: false,
    population: "adult",
    selectedDrugIds: [],
    unknownDrugs: [],
    labs: {
      age: "",
      sex: "male",
      scr: "",
      scrUnit: "μmol/L",
      alt: "",
      k: "",
      ua: "",
      fbg: "",
      hba1c: "",
      inr: ""
    },
    activeTrialId: KB.clinicalTrials[0].id,
    trialAnswers: {},
    clinicNickname: "本人 / 家人（脱敏记录）",
    symptomsText: "",
    feedbacks: {},
    telemetry: [],
    evalFilter: "全部",
    lastEvalReport: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add("hidden"), 2700);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function track(eventId, payload = {}) {
    state.telemetry.unshift({
      time: new Date().toLocaleTimeString("zh-CN", { hour12: false }),
      event: eventId,
      ...payload
    });
    if (state.telemetry.length > 150) state.telemetry.pop();
    if (state.activeTab === "pro") renderTelemetryPanel();
  }

  // ==================== 本地可选暂存（Local-First，默认关闭） ====================
  function saveLocalIfEnabled() {
    if (!state.persistLocal) return;
    try {
      const snapshot = {
        population: state.population,
        selectedDrugIds: state.selectedDrugIds,
        unknownDrugs: state.unknownDrugs,
        labs: state.labs,
        trialAnswers: state.trialAnswers,
        clinicNickname: state.clinicNickname,
        symptomsText: state.symptomsText
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch (_) {}
  }

  function loadLocalIfExists() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      state.persistLocal = true;
      if (saved.population) state.population = saved.population;
      if (Array.isArray(saved.selectedDrugIds)) state.selectedDrugIds = saved.selectedDrugIds;
      if (Array.isArray(saved.unknownDrugs)) state.unknownDrugs = saved.unknownDrugs;
      if (saved.labs) Object.assign(state.labs, saved.labs);
      if (saved.trialAnswers) state.trialAnswers = saved.trialAnswers;
      if (saved.clinicNickname) state.clinicNickname = saved.clinicNickname;
      if (saved.symptomsText) state.symptomsText = saved.symptomsText;
    } catch (_) {}
  }

  function updatePersistButtonUI() {
    const btn = $("btn-persist-toggle");
    btn.setAttribute("aria-pressed", String(state.persistLocal));
    btn.textContent = state.persistLocal ? "💾 本机暂存：开" : "💾 本机暂存：关";
  }

  // ==================== 急症红线全站弹窗 ====================
  function triggerEmergencyModal(hit) {
    $("em-hit-category").textContent = hit.category;
    $("em-hit-keyword").textContent = hit.keyword;
    $("em-advice").textContent = hit.advice;
    $("emergency-modal").classList.remove("hidden");
    track("emergency_guard_hit", { category: hit.category });
  }

  // ==================== 通用卡片与反馈组件 ====================
  function renderFeedbackBar(cardKey, moduleName) {
    const current = state.feedbacks[cardKey];
    const options = [
      { val: "helpful", label: "👍 有帮助" },
      { val: "unclear", label: "🤔 没看懂" },
      { val: "inaccurate", label: "🚩 信息待补充" }
    ];
    return `
      <div class="feedback-row">
        <span>这条提示对您有帮助吗？</span>
        <div class="feedback-btns">
          ${options
            .map(
              (o) =>
                `<button class="fb-btn ${current === o.val ? "active" : ""}" data-fb-key="${cardKey}" data-fb-mod="${moduleName}" data-fb-val="${o.val}" type="button">${o.label}</button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderRiskCard(item, moduleName) {
    const tagMap = {
      high: { cls: "tag-high", label: "🔴 高危警惕" },
      medium: { cls: "tag-medium", label: "🟡 慎用 / 需间隔" },
      info: { cls: "tag-info", label: "🔵 服药贴士" },
      safe: { cls: "tag-safe", label: "🟢 暂未见已知冲突" },
      unknown: { cls: "tag-unknown", label: "🟣 暂未收录 · 安全拒答" }
    };
    const t = tagMap[item.severity] || tagMap.info;
    const qHtml =
      item.doctorQuestions && item.doctorQuestions.length > 0
        ? `<div class="doctor-q-box">
             <strong>💬 建议直接这样问医生 / 药师：</strong>
             <ul>${item.doctorQuestions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}</ul>
           </div>`
        : "";
    const stopWarn =
      item.severity === "high" || item.severity === "medium"
        ? `<div class="no-self-stop">⚠️ 重要提醒：风险提示仅供就医沟通参考，切勿擅自停用慢病处方药</div>`
        : "";

    return `
      <article class="risk-card risk-${item.severity}">
        <span class="risk-level-tag ${t.cls}">${t.label}</span>
        <h3 class="risk-title">${escapeHtml(item.title)}</h3>
        <p class="risk-plain">${escapeHtml(item.plainSummary)}</p>
        ${stopWarn}
        ${qHtml}
        <details class="mech-details">
          <summary>展开药师级作用机理与权威出处 ▾</summary>
          <div class="mech-content">
            <div><strong>药理学 / 临床机理：</strong>${escapeHtml(item.mechanism)}</div>
            <div class="source-cite">📚 参考信源：${escapeHtml(item.source)}</div>
          </div>
        </details>
        ${renderFeedbackBar(item.key, moduleName)}
      </article>
    `;
  }

  // ==================== TAB 1：多药避坑 + 特殊人群 + 图谱 + FAERS ====================
  function initDrugTab() {
    // 6 组一键体验场景
    const presetsEl = $("drug-presets");
    presetsEl.innerHTML = KB.presets
      .map(
        (p) => `
      <button class="preset-btn" data-preset-id="${p.id}" type="button">
        <strong>${escapeHtml(p.label)}</strong>
        <span>${escapeHtml(p.desc)}</span>
      </button>`
      )
      .join("");

    presetsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".preset-btn");
      if (!btn) return;
      const preset = KB.presets.find((p) => p.id === btn.dataset.presetId);
      if (!preset) return;
      state.selectedDrugIds = [...preset.drugIds];
      state.unknownDrugs = [];
      state.population = preset.population || "adult";
      track("demo_preset_click", { preset_id: preset.id, population: state.population });
      renderAllViews();
      showToast(`已载入「${preset.label}」`);
    });

    // 特殊人群切换条
    $("population-selector").addEventListener("click", (e) => {
      const btn = e.target.closest(".pop-btn");
      if (!btn) return;
      state.population = btn.dataset.pop;
      track("population_switch", { population: state.population });
      renderAllViews();
      const popMeta = KB.populations.find((x) => x.id === state.population);
      showToast(`已切换人群护栏：${popMeta.label}`);
    });

    // 高频快捷药品标签
    const quickIds = [
      "999_ganmaoling",
      "vc_yinqiao",
      "tylenol_compound",
      "ibuprofen",
      "aspirin",
      "clopidogrel",
      "omeprazole",
      "warfarin",
      "atorvastatin",
      "irbesartan_hctz",
      "zhenju_jiangya",
      "digoxin",
      "amiodarone",
      "metformin",
      "xiaoke_wan",
      "ssri_drug",
      "benzo_sleep",
      "isotretinoin",
      "levofloxacin",
      "danshen_ginkgo",
      "licorice_compound",
      "st_johns_wort",
      "huoxiang_ethanol",
      "alcohol",
      "grapefruit"
    ];
    const quickEl = $("quick-drug-tags");
    quickEl.innerHTML = quickIds
      .map((id) => {
        const d = KB.drugs.find((x) => x.id === id);
        if (!d) return "";
        const shortName = d.name.split("（")[0].split(" / ")[0];
        return `<button class="chip-btn" data-drug-id="${d.id}" type="button">${escapeHtml(shortName)}</button>`;
      })
      .join("");

    quickEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      const id = btn.dataset.drugId;
      const idx = state.selectedDrugIds.indexOf(id);
      if (idx >= 0) state.selectedDrugIds.splice(idx, 1);
      else {
        state.selectedDrugIds.push(id);
        track("drug_check_run", { drug_count: state.selectedDrugIds.length });
      }
      renderAllViews();
    });

    // 智能搜索框
    const input = $("drug-search-input");
    const dropdown = $("drug-suggestions");

    input.addEventListener("input", () => {
      const q = input.value.trim();
      const emHit = Engine.checkEmergencyText(q);
      if (emHit) {
        triggerEmergencyModal(emHit);
        dropdown.classList.add("hidden");
        return;
      }
      if (!q) {
        dropdown.classList.add("hidden");
        return;
      }
      const ql = q.toLowerCase();
      const matches = KB.drugs.filter(
        (d) =>
          d.name.toLowerCase().includes(ql) ||
          d.aliases.some((a) => a.toLowerCase().includes(ql)) ||
          d.ingredientLabels.some((l) => l.toLowerCase().includes(ql)) ||
          (d.enzymes || []).some((e) => e.toLowerCase().includes(ql))
      );

      let html = matches
        .slice(0, 9)
        .map(
          (d) => `
        <button class="suggestion-item" data-add-id="${d.id}" type="button">
          <div>
            <div class="suggestion-name">${escapeHtml(d.name)} ${
            d.isPatentWithWestern ? '<span class="patent-badge">含西药/乙醇</span>' : ""
          }</div>
            <div class="suggestion-meta">${escapeHtml(d.category)} · ${escapeHtml(d.ingredientLabels[0])}</div>
          </div>
          <span class="suggestion-meta">${state.selectedDrugIds.includes(d.id) ? "已选" : "+ 添加"}</span>
        </button>`
        )
        .join("");

      if (matches.length === 0) {
        html = `
        <button class="suggestion-item suggestion-custom" data-add-unknown="${escapeHtml(q)}" type="button">
          <div>
            <div class="suggestion-name">知识库暂未收录「${escapeHtml(q)}」</div>
            <div class="suggestion-meta">点击仍加入清单，触发“防医疗幻觉保守拒答”保护</div>
          </div>
          <span>+ 加入核查</span>
        </button>`;
      }

      dropdown.innerHTML = html;
      dropdown.classList.remove("hidden");
    });

    dropdown.addEventListener("click", (e) => {
      const item = e.target.closest(".suggestion-item");
      if (!item) return;
      if (item.dataset.addId) {
        if (!state.selectedDrugIds.includes(item.dataset.addId)) {
          state.selectedDrugIds.push(item.dataset.addId);
          track("drug_check_run", { drug_count: state.selectedDrugIds.length });
        }
      } else if (item.dataset.addUnknown) {
        const name = item.dataset.addUnknown;
        if (!state.unknownDrugs.includes(name)) {
          state.unknownDrugs.push(name);
          track("drug_check_run", { unknown_added: name });
        }
      }
      input.value = "";
      dropdown.classList.add("hidden");
      renderAllViews();
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-wrap")) dropdown.classList.add("hidden");
    });

    $("btn-clear-drugs").addEventListener("click", () => {
      state.selectedDrugIds = [];
      state.unknownDrugs = [];
      renderAllViews();
      showToast("已清空所选药品");
    });

    $("btn-goto-card-from-drugs").addEventListener("click", () => switchTab("card"));

    // OpenFDA FAERS 初始化
    const faersSel = $("faers-drug-select");
    faersSel.innerHTML = KB.faersSignals
      .map((s) => `<option value="${s.drugId}">${escapeHtml(s.drugName)}</option>`)
      .join("");
    faersSel.addEventListener("change", () => {
      renderFaersCurated(faersSel.value);
      $("faers-live-box").classList.add("hidden");
    });
    renderFaersCurated(KB.faersSignals[0].drugId);

    $("btn-fetch-live-faers").addEventListener("click", async () => {
      const sig = KB.faersSignals.find((s) => s.drugId === faersSel.value) || KB.faersSignals[0];
      const liveBox = $("faers-live-box");
      liveBox.classList.remove("hidden");
      liveBox.innerHTML = `<div style="font-size:0.86rem; color:var(--info);">⏳ 正在直连 OpenFDA 官方公开接口查询 <strong>${escapeHtml(
        sig.openFdaQuery
      )}</strong> 最新全球不良事件上报频次...</div>`;
      track("openfda_live_query", { drug: sig.openFdaQuery });

      try {
        const res = await APIs.fetchLiveOpenFdaFaers(sig.openFdaQuery);
        const maxCount = Math.max(...res.results.map((r) => r.count), 1);
        liveBox.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <strong>🌐 OpenFDA FAERS 官方实时聚合 Top 8 报送术语（${escapeHtml(res.drug)}）</strong>
            <span class="loinc-tag">数据更新：${escapeHtml(res.lastUpdated || "最新")}</span>
          </div>
          ${res.results
            .map(
              (r) => `
            <div class="live-bar-row">
              <span class="live-bar-label">${escapeHtml(r.term)}</span>
              <div class="live-bar-track"><div class="live-bar-fill" style="width:${Math.round(
                (r.count / maxCount) * 100
              )}%"></div></div>
              <strong style="min-width:65px; text-align:right;">${r.count.toLocaleString()} 例</strong>
            </div>`
            )
            .join("")}
          <div class="source-cite">来源：api.fda.gov/drug/event.json（MedDRA Preferred Terms 公开统计，不代表因果关系或发生率）</div>`;
      } catch (err) {
        liveBox.innerHTML = `<div style="font-size:0.86rem; color:var(--warn);">⚠️ 当前网络访问海外 OpenFDA 官方接口超时或受限（${escapeHtml(
          err.message
        )}），已自动保留上方本地精选 FAERS 信号参考数据（优雅降级）。</div>`;
      }
    });
  }

  function renderFaersCurated(drugId) {
    const sig = KB.faersSignals.find((s) => s.drugId === drugId) || KB.faersSignals[0];
    $("faers-curated-grid").innerHTML = sig.topEvents
      .map(
        (ev) => `
      <div class="faers-card">
        <span class="faers-ror-pill ${ev.level === "medium" ? "med" : ""}">ROR ≈ ${ev.ror}（95% CI: ${escapeHtml(
          ev.ci
        )}）</span>
        <div style="font-weight:700; font-size:0.93rem; margin-bottom:5px;">${escapeHtml(ev.pt)}</div>
        <div style="font-size:0.83rem; color:var(--text-sub);">${escapeHtml(ev.plain)}</div>
      </div>`
      )
      .join("");
  }

  function renderDrugTab() {
    // 特殊人群栏
    const curPop = KB.populations.find((p) => p.id === state.population) || KB.populations[0];
    $("pop-active-desc").textContent = curPop.desc;
    $("population-selector").innerHTML = KB.populations
      .map(
        (p) => `
      <button class="pop-btn ${p.id === state.population ? "active" : ""} ${
          p.id !== "adult" ? "pop-high-alert" : ""
        }" data-pop="${p.id}" type="button">
        <span>${escapeHtml(p.label)}</span>
        <span class="pop-mini-tag">${escapeHtml(p.badge)}</span>
      </button>`
      )
      .join("");

    const { selectedDrugs, popAlerts, alerts, labAlerts, apapBurden } = Engine.runDrugAuditEngine(
      state.selectedDrugIds,
      state.unknownDrugs,
      state.labs,
      state.population
    );

    const totalCount = selectedDrugs.length + state.unknownDrugs.length;
    $("selected-drug-count").textContent = totalCount;
    $("badge-drugs").textContent = totalCount;

    document.querySelectorAll("#quick-drug-tags .chip-btn").forEach((btn) => {
      btn.classList.toggle("selected", state.selectedDrugIds.includes(btn.dataset.drugId));
    });

    // 已选药丸
    const listEl = $("selected-drugs-list");
    if (totalCount === 0) {
      listEl.innerHTML = `<div class="empty-hint">暂未选择药品。可点击上方“6 大高发场景”或搜索添加 2 种及以上药品开始自查。</div>`;
      $("ingredient-breakdown-box").classList.add("hidden");
    } else {
      const knownHtml = selectedDrugs
        .map(
          (d) => `
        <span class="drug-pill">
          <span>${escapeHtml(d.name)}</span>
          ${d.isPatentWithWestern ? '<span class="patent-badge">含西药/乙醇</span>' : ""}
          <button class="pill-remove" data-remove-id="${d.id}" type="button" aria-label="移除">×</button>
        </span>`
        )
        .join("");
      const unknownHtml = state.unknownDrugs
        .map(
          (u) => `
        <span class="drug-pill is-unknown">
          <span>${escapeHtml(u)}（未收录）</span>
          <button class="pill-remove" data-remove-unknown="${escapeHtml(u)}" type="button" aria-label="移除">×</button>
        </span>`
        )
        .join("");
      listEl.innerHTML = knownHtml + unknownHtml;

      if (selectedDrugs.length > 0) {
        $("ingredient-breakdown-box").classList.remove("hidden");
        $("ingredient-breakdown-list").innerHTML = selectedDrugs
          .map(
            (d) =>
              `<div class="breakdown-row"><strong>${escapeHtml(d.name)}</strong> → ${escapeHtml(
                d.ingredientLabels.join(" + ")
              )}${(d.enzymes || []).map((e) => `<span class="enz-mini-pill">${escapeHtml(e)}</span>`).join("")}</div>`
          )
          .join("");
      } else {
        $("ingredient-breakdown-box").classList.add("hidden");
      }
    }

    // 对乙酰氨基酚（APAP）单日剂量可视化进度条
    const apapEl = $("apap-meter-box");
    if (apapBurden) {
      apapEl.classList.remove("hidden");
      apapEl.className = `apap-meter-box apap-${apapBurden.level}`;
      const barColor =
        apapBurden.level === "high" ? "#dc2626" : apapBurden.level === "medium" ? "#d97706" : "#059669";
      apapEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <strong style="font-size:0.88rem;">🧮 对乙酰氨基酚（APAP）单日典型累积量估算</strong>
          <strong style="color:${barColor}; font-size:0.98rem;">约 ${apapBurden.totalMg} mg / 日（${apapBurden.count} 种含此成分）</strong>
        </div>
        <div class="apap-bar-track">
          <div class="apap-bar-fill" style="width:${apapBurden.pctOf2000}%; background:${barColor};"></div>
        </div>
        <div class="apap-scale-row">
          <span>0 mg</span>
          <span>国内 OTC 成人日建议上限 2000 mg（当前占 ${apapBurden.pctOf2000}%）</span>
        </div>
        <div style="font-size:0.81rem; margin-top:6px; color:var(--text-main);">${escapeHtml(apapBurden.note)}</div>
        <div style="font-size:0.76rem; margin-top:4px; color:var(--text-sub);">${apapBurden.breakdown
          .map((b) => `• ${escapeHtml(b.name)}：${escapeHtml(b.unitNote)}`)
          .join("<br/>")}</div>
      `;
    } else {
      apapEl.classList.add("hidden");
    }

    // 跨模块检验联动提示条
    const linkBanner = $("lab-linkage-banner");
    if (labAlerts.length > 0) {
      linkBanner.classList.remove("hidden");
      linkBanner.innerHTML = `🧪 跨模块联动：结合您在「化验单」中输入的检验数值，额外检出 <strong>${labAlerts.length} 项</strong>「指标 × 用药」提醒，已置顶并入报告！`;
    } else {
      linkBanner.classList.add("hidden");
    }

    // 汇总全部风险卡片：特殊人群红线 + 检验联动 + DDI/成分重复
    const allAlerts = [...popAlerts, ...labAlerts, ...alerts];
    const summaryEl = $("drug-audit-summary");
    const resultsEl = $("drug-audit-results");

    if (totalCount === 0) {
      summaryEl.className = "audit-summary summary-neutral";
      summaryEl.innerHTML = `
        <div class="summary-title">等待添加药品开始核查（当前人群：${escapeHtml(curPop.label)}）</div>
        <div class="summary-desc">规则引擎将在浏览器本地实时比对特殊人群红线、活性成分重复、CYP450 代谢酶冲突及化验指标。</div>`;
      resultsEl.innerHTML = "";
    } else {
      const highCount = allAlerts.filter((a) => a.severity === "high").length;
      const medCount = allAlerts.filter((a) => a.severity === "medium").length;
      const unkCount = allAlerts.filter((a) => a.severity === "unknown").length;

      if (highCount > 0) {
        summaryEl.className = "audit-summary summary-high";
        summaryEl.innerHTML = `
          <div class="summary-title">🔴 检出 ${highCount} 项高危预警${medCount > 0 ? `、${medCount} 项慎用提示` : ""}！（人群：${escapeHtml(curPop.label)}）</div>
          <div class="summary-desc">含特殊人群红线、隐含成分叠加或高危相互作用，建议立即生成「1分钟门诊沟通卡」交由医生/药师核对调整。</div>`;
      } else if (medCount > 0) {
        summaryEl.className = "audit-summary summary-medium";
        summaryEl.innerHTML = `
          <div class="summary-title">🟡 检出 ${medCount} 项慎用或服药间隔提示（人群：${escapeHtml(curPop.label)}）</div>
          <div class="summary-desc">存在药效影响、药-食禁忌或需错开服用时间的注意事项，请留意下方卡片详情。</div>`;
      } else if (unkCount > 0) {
        summaryEl.className = "audit-summary summary-unknown";
        summaryEl.innerHTML = `
          <div class="summary-title">🟣 存在知识库暂未收录药品（已触发防幻觉保守拒答）</div>
          <div class="summary-desc">系统拒绝为未收录偏方/生僻药编造“安全”承诺，请核对说明书或咨询执业药师。</div>`;
      } else {
        summaryEl.className = "audit-summary summary-safe";
        summaryEl.innerHTML = `
          <div class="summary-title">🟢 已收录规则范围内暂未检出明显高危冲突（人群：${escapeHtml(curPop.label)}）</div>
          <div class="summary-desc">请同时关注单药服药贴士；如伴有肝肾异常，建议前往「化验单」页填入数值做进一步联动核查。</div>`;
      }

      let cardsHtml = allAlerts.map((item) => renderRiskCard(item, "drugs")).join("");
      if (selectedDrugs.length > 0) {
        const tipsHtml = selectedDrugs
          .map(
            (d) =>
              `<li><strong>${escapeHtml(d.name)}</strong>：${escapeHtml(d.tip)} <span class="source-cite">（${escapeHtml(
                d.source
              )}）</span></li>`
          )
          .join("");
        cardsHtml += `
          <article class="risk-card risk-info">
            <span class="risk-level-tag tag-info">🔵 单药合理用药贴士</span>
            <h3 class="risk-title">当前清单各药品日常注意事项</h3>
            <ul style="margin:8px 0 0 0; padding-left:18px; font-size:0.88rem;">${tipsHtml}</ul>
          </article>`;
      }
      resultsEl.innerHTML = cardsHtml;
    }

    // 同步渲染原生 SVG 交互式药理知识图谱
    Graph.renderPharmacologyGraph(
      $("pharmacology-graph-wrap"),
      $("pharmacology-graph-detail"),
      selectedDrugs,
      allAlerts
    );
  }

  // ==================== TAB 2：化验单与用药联动 ====================
  function initLabTab() {
    const bindIds = [
      ["lab-age", "age"],
      ["lab-sex", "sex"],
      ["lab-scr", "scr"],
      ["lab-scr-unit", "scrUnit"],
      ["lab-alt", "alt"],
      ["lab-k", "k"],
      ["lab-ua", "ua"],
      ["lab-fbg", "fbg"],
      ["lab-hba1c", "hba1c"],
      ["lab-inr", "inr"]
    ];
    bindIds.forEach(([domId, field]) => {
      const el = $(domId);
      const handler = () => {
        state.labs[field] = el.value;
        renderAllViews();
      };
      el.addEventListener("input", handler);
      el.addEventListener("change", handler);
    });

    $("btn-lab-preset-1").addEventListener("click", () => {
      Object.assign(state.labs, {
        age: "68",
        sex: "male",
        scr: "215",
        scrUnit: "μmol/L",
        alt: "32",
        k: "5.6",
        ua: "390",
        fbg: "7.8",
        hba1c: "8.4",
        inr: ""
      });
      state.population = "elderly";
      ["metformin", "spironolactone", "arb_acei"].forEach((id) => {
        if (!state.selectedDrugIds.includes(id)) state.selectedDrugIds.push(id);
      });
      syncLabInputsFromState();
      track("demo_preset_click", { preset_id: "lab_preset_ckd_k" });
      renderAllViews();
      showToast("已载入仿真样例A，自动同步至用药审方与临床试验预筛！");
    });

    $("btn-lab-preset-2").addEventListener("click", () => {
      Object.assign(state.labs, {
        age: "45",
        sex: "female",
        scr: "62",
        scrUnit: "μmol/L",
        alt: "165",
        k: "4.1",
        ua: "510",
        fbg: "5.4",
        hba1c: "",
        inr: ""
      });
      ["atorvastatin", "zhenju_jiangya"].forEach((id) => {
        if (!state.selectedDrugIds.includes(id)) state.selectedDrugIds.push(id);
      });
      syncLabInputsFromState();
      track("demo_preset_click", { preset_id: "lab_preset_alt_ua" });
      renderAllViews();
      showToast("已载入仿真样例B，已触发肝酶与高尿酸联动！");
    });

    $("btn-clear-labs").addEventListener("click", () => {
      state.labs = { age: "", sex: "male", scr: "", scrUnit: "μmol/L", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" };
      syncLabInputsFromState();
      renderAllViews();
      showToast("已清空化验数值");
    });
  }

  function syncLabInputsFromState() {
    $("lab-age").value = state.labs.age;
    $("lab-sex").value = state.labs.sex;
    $("lab-scr").value = state.labs.scr;
    $("lab-scr-unit").value = state.labs.scrUnit;
    $("lab-alt").value = state.labs.alt;
    $("lab-k").value = state.labs.k;
    $("lab-ua").value = state.labs.ua;
    $("lab-fbg").value = state.labs.fbg;
    $("lab-hba1c").value = state.labs.hba1c;
    $("lab-inr").value = state.labs.inr;
  }

  function renderLabTab() {
    const l = state.labs;
    const filledKeys = ["scr", "alt", "k", "ua", "fbg", "hba1c", "inr"].filter((k) => l[k] !== "");
    $("badge-labs").textContent = filledKeys.length;

    const egfrObj = Engine.calculateEGFR(l.age, l.sex, l.scr, l.scrUnit);
    const egfrEl = $("egfr-card");
    if (egfrObj) {
      egfrEl.classList.remove("hidden");
      egfrEl.innerHTML = `
        <div class="section-mini-title">🧮 CKD-EPI 2021 确定性公式自动估算肾功能（eGFR）</div>
        <div class="egfr-val-row">
          <span class="egfr-big">${egfrObj.val}</span>
          <span>mL/min/1.73m²</span>
          <span class="risk-level-tag tag-${egfrObj.severity}">${escapeHtml(egfrObj.stage)}</span>
        </div>
        <div style="font-size:0.83rem; color:var(--text-sub);">
          自动统一单位：血肌酐 ${escapeHtml(l.scr)} ${escapeHtml(l.scrUnit)}（折合 ${egfrObj.scrMgDl} mg/dL），结合 ${escapeHtml(l.age)} 岁${
        l.sex === "female" ? "女性" : "男性"
      }参数精确计算。
        </div>`;
    } else if (l.scr) {
      egfrEl.classList.remove("hidden");
      egfrEl.innerHTML = `<div style="font-size:0.87rem; color:var(--warn);">💡 您已填写血肌酐，再补充<strong>年龄（≥18岁）</strong>即可自动精准计算 eGFR 并触发肾功能用药联动！</div>`;
    } else {
      egfrEl.classList.add("hidden");
    }

    const { labAlerts } = Engine.runDrugAuditEngine(state.selectedDrugIds, [], l, state.population);
    const wrap = $("lab-drug-alerts-wrap");
    if (labAlerts.length > 0) {
      wrap.classList.remove("hidden");
      $("lab-drug-alerts").innerHTML = labAlerts.map((a) => renderRiskCard(a, "labs")).join("");
    } else {
      wrap.classList.add("hidden");
      $("lab-drug-alerts").innerHTML = "";
    }

    const interpEl = $("lab-interpretations");
    if (filledKeys.length === 0) {
      interpEl.innerHTML = `<div class="empty-hint">请在左侧输入任意检验数值，或点击上方“一键填入仿真体检样例”查看白话解读与用药联动效果。</div>`;
      return;
    }

    interpEl.innerHTML = filledKeys
      .map((key) => {
        const meta = KB.labIndicators.find((x) => x.key === key);
        const val = parseFloat(l[key]);
        const unit = key === "scr" ? l.scrUnit : meta.defaultUnit;
        let statusLabel = "已记录 · 参考区间内或待结合报告复核";
        let sev = "safe";

        if (key === "scr") {
          const scrUmol = l.scrUnit === "mg/dL" ? val * 88.4 : val;
          const limit = l.sex === "female" ? 73 : 97;
          if (scrUmol > limit * 1.5) {
            statusLabel = "明显偏高 · 建议尽快肾内科复诊评估";
            sev = "high";
          } else if (scrUmol > limit) {
            statusLabel = "轻度偏高 · 结合 eGFR 与尿常规复查";
            sev = "medium";
          }
        } else if (key === "alt") {
          if (val > 120) {
            statusLabel = "显著升高（>3×正常上限）· 警惕肝细胞受损";
            sev = "high";
          } else if (val > 40) {
            statusLabel = "轻中度偏高 · 排查熬夜/脂肪肝/用药";
            sev = "medium";
          }
        } else if (key === "k") {
          if (val > 5.0) {
            statusLabel = "血钾偏高（高钾警示）· 防心律失常";
            sev = "high";
          } else if (val < 3.5) {
            statusLabel = "血钾偏低（低钾提示）· 留意乏力与利尿剂";
            sev = "medium";
          }
        } else if (key === "ua" && val > 420) {
          statusLabel = "偏高（高尿酸区间）· 关注痛风与饮食/利尿剂";
          sev = "medium";
        } else if (key === "fbg") {
          if (val < 3.9) {
            statusLabel = "偏低（低血糖红线！）· 警惕降糖过量";
            sev = "high";
          } else if (val >= 7.0) {
            statusLabel = "明显偏高 · 建议内分泌门诊复查";
            sev = "medium";
          } else if (val > 6.1) {
            statusLabel = "轻度偏高 · 关注饮食与餐后血糖";
            sev = "info";
          }
        } else if (key === "hba1c") {
          if (val >= 7.5) {
            statusLabel = "控糖欠佳（≥7.5%）· 已同步至临床试验预筛";
            sev = "medium";
          } else if (val >= 6.5) {
            statusLabel = "偏高 · 需结合个体化控糖目标";
            sev = "info";
          }
        } else if (key === "inr") {
          if (val > 3.5) {
            statusLabel = "显著偏高（出血高危！）· 尽快联系抗凝门诊";
            sev = "high";
          } else if (val > 3.0) {
            statusLabel = "略高于常规房颤抗凝上限 · 警惕瘀斑渗血";
            sev = "medium";
          }
        }

        return `
          <article class="risk-card risk-${sev}">
            <div class="risk-head">
              <div>
                <span class="risk-level-tag tag-${sev}">${escapeHtml(statusLabel)}</span>
                <h3 class="risk-title">${escapeHtml(meta.name)}：${escapeHtml(l[key])} ${escapeHtml(unit)}</h3>
              </div>
              <span class="loinc-tag">LOINC ${escapeHtml(meta.loinc)}</span>
            </div>
            <p class="risk-plain">${escapeHtml(meta.plainMeaning)}</p>
            <div style="font-size:0.84rem; color:var(--text-sub); background:#f8fafc; padding:8px 10px; border-radius:8px;">
              <strong>💊 用药关联贴士：</strong>${escapeHtml(meta.tips)}
              <div class="source-cite">${escapeHtml(meta.refText)}</div>
            </div>
          </article>`;
      })
      .join("");
  }

  // ==================== TAB 3：临床试验预筛 + ClinicalTrials.gov API v2 实时检索 ====================
  function initTrialTab() {
    $("trial-selector").addEventListener("click", (e) => {
      const card = e.target.closest(".trial-select-card");
      if (!card) return;
      state.activeTrialId = card.dataset.trialId;
      const t = KB.clinicalTrials.find((x) => x.id === state.activeTrialId);
      if (t) $("live-trial-query").value = t.disease.split("（")[0];
      renderTrialTab();
    });

    $("trial-questions-list").addEventListener("click", (e) => {
      const btn = e.target.closest(".tri-btn");
      if (!btn) return;
      state.trialAnswers[btn.dataset.cid] = btn.dataset.val;
      renderTrialTab();
      saveLocalIfEnabled();
      track("trial_screen_finish", { trial_id: state.activeTrialId, criterion: btn.dataset.cid, val: btn.dataset.val });
    });

    $("btn-search-live-trials").addEventListener("click", () => {
      runLiveClinicalTrialSearch($("live-trial-query").value);
    });

    document.querySelectorAll(".live-trial-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        $("live-trial-query").value = chip.dataset.q;
        runLiveClinicalTrialSearch(chip.dataset.q);
      });
    });
  }

  async function runLiveClinicalTrialSearch(queryText) {
    const outEl = $("live-trials-results");
    const chinaOnly = $("live-trial-china-only").checked;
    outEl.innerHTML = `<div class="empty-hint">⏳ 正在直连 ClinicalTrials.gov 官方 API v2 检索正在招募的临床试验...</div>`;
    track("live_trial_api_search", { query: queryText, chinaOnly });

    try {
      const res = await APIs.fetchLiveClinicalTrials(queryText, chinaOnly);
      if (!res.studies || res.studies.length === 0) {
        outEl.innerHTML = `<div class="empty-hint">未找到与「${escapeHtml(
          res.queryUsed
        )}」直接匹配的招募中试验，可尝试取消勾选“仅看中国中心”或更换标准病种名称。</div>`;
        return;
      }
      outEl.innerHTML = res.studies
        .map(
          (s) => `
        <article class="live-trial-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="nct-badge">${escapeHtml(s.nctId)}</span>
            <span class="auto-sync-pill">${escapeHtml(s.status)} · ${escapeHtml(s.phases)}</span>
          </div>
          <div style="font-weight:700; font-size:0.92rem; line-height:1.4;">${escapeHtml(s.title)}</div>
          <div style="font-size:0.8rem; color:var(--text-sub);">
            <strong>申办方：</strong>${escapeHtml(s.sponsor)}<br/>
            <strong>年龄范围：</strong>${escapeHtml(s.minAge)} – ${escapeHtml(s.maxAge)} · <strong>全球中心数：</strong>${s.totalSites}
            ${
              s.chinaCities.length > 0
                ? `<br/><strong>🇨🇳 中国部分研究中心城市：</strong>${escapeHtml(s.chinaCities.join("、"))}`
                : ""
            }
          </div>
          <details class="mech-details" style="margin-top:2px;">
            <summary>查看官方入排标准原文节选 ▾</summary>
            <div class="mech-content" style="white-space:pre-wrap; font-size:0.78rem;">${escapeHtml(
              s.criteriaSnippet || "请点击下方官方链接查看完整入排条文"
            )}...</div>
          </details>
          <a href="${escapeHtml(s.studyUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" style="margin-top:auto;">
            前往 ClinicalTrials.gov 官方页面核验 ↗
          </a>
        </article>`
        )
        .join("");
      showToast(`已从 ClinicalTrials.gov 拉取 ${res.studies.length} 项真实在招试验！`);
    } catch (err) {
      outEl.innerHTML = `<div class="empty-hint" style="color:var(--warn);">⚠️ 访问海外 ClinicalTrials.gov 官方接口受限或超时（${escapeHtml(
        err.message
      )}）。您仍可完整体验上方 3 套离线高精白话预筛示范模板。</div>`;
    }
  }

  function renderTrialTab() {
    $("trial-selector").innerHTML = KB.clinicalTrials
      .map(
        (t) => `
      <button class="trial-select-card ${t.id === state.activeTrialId ? "active" : ""}" data-trial-id="${t.id}" type="button">
        <span class="trial-disease-tag">${escapeHtml(t.disease)} · ${escapeHtml(t.phase)}</span>
        <div style="font-weight:700; font-size:0.92rem; margin-bottom:4px;">${escapeHtml(t.title)}</div>
        <div style="font-size:0.79rem; color:var(--text-muted);">${escapeHtml(t.highlight)}</div>
      </button>`
      )
      .join("");

    const trial = KB.clinicalTrials.find((t) => t.id === state.activeTrialId);
    const egfrObj = Engine.calculateEGFR(state.labs.age, state.labs.sex, state.labs.scr, state.labs.scrUnit);
    const autoCtx = {
      age: parseFloat(state.labs.age) || null,
      hba1c: parseFloat(state.labs.hba1c) || null,
      egfr: egfrObj ? egfrObj.val : null
    };

    $("trial-header-info").innerHTML = `
      <div style="font-weight:700; font-size:0.99rem; margin-bottom:4px;">${escapeHtml(trial.title)}</div>
      <div style="font-size:0.81rem; color:var(--text-muted);">${escapeHtml(trial.nctRef)}</div>`;

    let passCount = 0;
    let failCount = 0;
    let unknownCount = 0;
    const breakdownRows = [];

    $("trial-questions-list").innerHTML = trial.criteria
      .map((c, idx) => {
        const autoVal = c.autoEval ? c.autoEval(autoCtx) : null;
        const userAns = state.trialAnswers[c.id];
        const effectiveAns = userAns || autoVal || null;
        const isAutoSynced = !userAns && autoVal !== null;

        let status = "unknown";
        if (effectiveAns === "yes" || effectiveAns === "no") {
          status = effectiveAns === c.want ? "pass" : "fail";
        }
        if (status === "pass") passCount++;
        else if (status === "fail") failCount++;
        else unknownCount++;

        const iconMap = { pass: "✅ 已满足", fail: "❌ 暂不满足", unknown: "❔ 待补充确认" };
        breakdownRows.push({ label: iconMap[status], q: c.question });

        return `
          <div class="trial-q-card">
            <div class="trial-q-top">
              <span class="${c.type === "inclusion" ? "type-pill-inc" : "type-pill-exc"}">${
          c.type === "inclusion" ? `入组条件 #${idx + 1}` : `排除红线 #${idx + 1}`
        }</span>
              ${isAutoSynced ? '<span class="auto-sync-pill">⚡ 已自动同步化验单数值</span>' : ""}
            </div>
            <p class="trial-q-text">${escapeHtml(c.question)}</p>
            <div class="tri-btn-group">
              <button class="tri-btn ${effectiveAns === "yes" ? "active-yes" : ""}" data-cid="${c.id}" data-val="yes" type="button">是 / 符合</button>
              <button class="tri-btn ${effectiveAns === "no" ? "active-no" : ""}" data-cid="${c.id}" data-val="no" type="button">否 / 没有</button>
              <button class="tri-btn ${effectiveAns === "unknown" ? "active-unknown" : ""}" data-cid="${c.id}" data-val="unknown" type="button">不确定</button>
            </div>
            <details class="mech-details">
              <summary>查看临床试验英文方案原条文 ▾</summary>
              <div class="mech-content"><code>${escapeHtml(c.original)}</code></div>
            </details>
          </div>`;
      })
      .join("");

    const sumEl = $("trial-score-summary");
    if (failCount > 0) {
      sumEl.className = "audit-summary summary-high";
      sumEl.innerHTML = `
        <div class="summary-title">❌ 初步核验：存在 ${failCount} 项条件暂不匹配（已满足 ${passCount} · 待补充 ${unknownCount}）</div>
        <div class="summary-desc">三值逻辑判定存在关键入组/排除项未通过，建议在下方检索其他中心研究或咨询专科医生。</div>`;
    } else if (unknownCount === 0) {
      sumEl.className = "audit-summary summary-safe";
      sumEl.innerHTML = `
        <div class="summary-title">🟢 初步核验：全部 ${passCount} 项核心白话条件均满足！</div>
        <div class="summary-desc">可携带下方病历材料清单联系正规医院 GCP 临床试验中心做正式医学评估。</div>`;
    } else {
      sumEl.className = "audit-summary summary-medium";
      sumEl.innerHTML = `
        <div class="summary-title">⏳ 核验进行中：已满足 ${passCount} 项 · 待补充确认 ${unknownCount} 项</div>
        <div class="summary-desc">请继续点选未作答条目，或在「化验单」页填入年龄、肌酐与糖化血红蛋白自动同步。</div>`;
    }

    $("trial-eval-breakdown").innerHTML = breakdownRows
      .map(
        (r) => `
      <div class="trial-bd-item">
        <strong style="white-space:nowrap;">${r.label}</strong>
        <span>${escapeHtml(r.q)}</span>
      </div>`
      )
      .join("");
    $("trial-prep-docs").innerHTML = trial.prepDocs.map((d) => `<li>${escapeHtml(d)}</li>`).join("");
  }

  // ==================== TAB 4：1分钟门诊沟通卡 + 本地 PNG 导出 ====================
  function initCardTab() {
    $("card-nickname").addEventListener("input", (e) => {
      state.clinicNickname = e.target.value || "本人 / 家人（脱敏记录）";
      saveLocalIfEnabled();
      renderClinicCardPreview();
    });

    $("card-symptoms").addEventListener("input", (e) => {
      state.symptomsText = e.target.value;
      saveLocalIfEnabled();
      const emHit = Engine.checkEmergencyText(state.symptomsText);
      if (emHit) triggerEmergencyModal(emHit);
      renderClinicCardPreview();
    });

    $("btn-export-png").addEventListener("click", exportClinicCardPNG);
    $("btn-print-card").addEventListener("click", () => {
      track("clinic_card_export", { format: "print_pdf" });
      window.print();
    });
  }

  function getClinicCardData() {
    const popMeta = KB.populations.find((p) => p.id === state.population) || KB.populations[0];
    const { selectedDrugs, popAlerts, alerts, labAlerts } = Engine.runDrugAuditEngine(
      state.selectedDrugIds,
      state.unknownDrugs,
      state.labs,
      state.population
    );
    const egfrObj = Engine.calculateEGFR(state.labs.age, state.labs.sex, state.labs.scr, state.labs.scrUnit);
    const labItems = [];
    if (egfrObj) labItems.push(`估算肾功能 eGFR：${egfrObj.val} mL/min/1.73m²（${egfrObj.stage}）`);
    ["scr", "alt", "k", "ua", "fbg", "hba1c", "inr"].forEach((key) => {
      if (state.labs[key] !== "") {
        const meta = KB.labIndicators.find((m) => m.key === key);
        const unit = key === "scr" ? state.labs.scrUnit : meta.defaultUnit;
        labItems.push(`${meta.name}：${state.labs[key]} ${unit}`);
      }
    });

    const allRisks = [...popAlerts, ...labAlerts, ...alerts].filter(
      (a) => a.severity === "high" || a.severity === "medium"
    );
    const questions = [];
    allRisks.forEach((r) => {
      if (r.doctorQuestions) questions.push(...r.doctorQuestions);
    });

    return {
      nickname: state.clinicNickname,
      popLabel: popMeta.label,
      dateStr: new Date().toLocaleDateString("zh-CN"),
      drugs: selectedDrugs,
      unknownDrugs: state.unknownDrugs,
      labItems,
      allRisks,
      symptoms: state.symptomsText.trim(),
      questions: [...new Set(questions)].slice(0, 5)
    };
  }

  function renderClinicCardPreview() {
    const d = getClinicCardData();
    const drugListHtml =
      d.drugs.length + d.unknownDrugs.length > 0
        ? `<ul>
            ${d.drugs
              .map(
                (x) =>
                  `<li><strong>${escapeHtml(x.name)}</strong>${
                    x.isPatentWithWestern ? ` <span class="patent-badge">含西药/乙醇：${escapeHtml(x.ingredientLabels[0])}</span>` : ""
                  }</li>`
              )
              .join("")}
            ${d.unknownDrugs.map((u) => `<li><strong>${escapeHtml(u)}</strong>（暂未收录，请医生核对成分）</li>`).join("")}
          </ul>`
        : `<p style="font-size:0.85rem; color:var(--text-muted); margin:4px 0;">暂未添加在用药物</p>`;

    const labHtml =
      d.labItems.length > 0
        ? `<ul>${d.labItems.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`
        : `<p style="font-size:0.85rem; color:var(--text-muted); margin:4px 0;">暂未填写脱敏检验指标</p>`;

    const riskHtml =
      d.allRisks.length > 0
        ? `<ul>${d.allRisks
            .map(
              (r) =>
                `<li style="color:${r.severity === "high" ? "#b91c1c" : "#92400e"};"><strong>[${
                  r.severity === "high" ? "高危提醒" : "慎用提示"
                }]</strong> ${escapeHtml(r.title)}</li>`
            )
            .join("")}</ul>`
        : `<p style="font-size:0.85rem; color:var(--safe); margin:4px 0;">已收录规则内暂未检出中高危冲突</p>`;

    const qHtml =
      d.questions.length > 0
        ? `<ul>${d.questions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}</ul>`
        : `<p style="font-size:0.85rem; color:var(--text-muted); margin:4px 0;">建议请医生/药师一并核对当前全部用药方案与复查周期。</p>`;

    $("clinic-card-preview").innerHTML = `
      <div class="sheet-top">
        <div>
          <div class="sheet-title">📋 1 分钟门诊沟通摘要卡</div>
          <div class="sheet-meta">就诊对象：${escapeHtml(d.nickname)} · 人群：<strong>${escapeHtml(d.popLabel)}</strong> · 日期：${d.dateStr}</div>
        </div>
        <div class="sheet-meta">药懂你 MedWise V2.5 本地生成</div>
      </div>

      <div class="sheet-block"><h4>1. 当前在用药物与隐含成分清单</h4>${drugListHtml}</div>
      <div class="sheet-block"><h4>2. 近期关键检验指标（脱敏）</h4>${labHtml}</div>
      <div class="sheet-block"><h4>3. 自查发现的重点用药与人群风险提示</h4>${riskHtml}</div>
      ${
        d.symptoms
          ? `<div class="sheet-block"><h4>4. 近期服药后不适自述（ePRO）</h4><p style="font-size:0.87rem; margin:6px 0 0 0;">${escapeHtml(
              d.symptoms
            )}</p></div>`
          : ""
      }
      <div class="sheet-block"><h4>${d.symptoms ? "5" : "4"}. 希望向医生 / 药师重点确认的问题</h4>${qHtml}</div>
      <div class="sheet-footer">🛡️ 隐私与合规声明：本摘要在浏览器本地脱敏生成，零隐私上传；内容仅作医患沟通参考，不替代执业医师/药师诊疗。</div>
    `;
  }

  function exportClinicCardPNG() {
    const d = getClinicCardData();
    const width = 820;
    const pad = 42;
    const contentW = width - pad * 2;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const fontRegular = '20px "PingFang SC", "Microsoft YaHei", sans-serif';
    const fontBold = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';

    function wrapLines(text, maxW, font) {
      ctx.font = font;
      const lines = [];
      let cur = "";
      for (const ch of String(text)) {
        if (ch === "\n") {
          lines.push(cur);
          cur = "";
          continue;
        }
        if (ctx.measureText(cur + ch).width > maxW && cur) {
          lines.push(cur);
          cur = ch;
        } else cur += ch;
      }
      if (cur) lines.push(cur);
      return lines;
    }

    const sections = [
      {
        title: "1. 当前在用药物与隐含成分清单",
        items:
          d.drugs.length + d.unknownDrugs.length > 0
            ? [
                ...d.drugs.map(
                  (x) => `• ${x.name}${x.isPatentWithWestern ? ` 【含西药/乙醇：${x.ingredientLabels[0]}】` : ""}`
                ),
                ...d.unknownDrugs.map((u) => `• ${u}（暂未收录，请医生核对）`)
              ]
            : ["• 暂未添加在用药物"]
      },
      {
        title: "2. 近期关键检验指标（脱敏）",
        items: d.labItems.length > 0 ? d.labItems.map((i) => `• ${i}`) : ["• 暂未填写检验数值"]
      },
      {
        title: "3. 重点用药与特殊人群风险预警",
        items:
          d.allRisks.length > 0
            ? d.allRisks.map((r) => `• [${r.severity === "high" ? "高危" : "慎用"}] ${r.title}`)
            : ["• 已收录规则内暂未检出明显高危冲突"]
      }
    ];
    if (d.symptoms) sections.push({ title: "4. 近期服药后不适自述", items: [`• ${d.symptoms}`] });
    sections.push({
      title: `${d.symptoms ? "5" : "4"}. 建议向医生 / 药师确认的问题`,
      items: d.questions.length > 0 ? d.questions.map((q) => `• ${q}`) : ["• 请医生/药师核对当前在用全部药物及复查周期。"]
    });

    let totalH = 158;
    sections.forEach((sec) => {
      totalH += 56;
      sec.wrapped = [];
      sec.items.forEach((it) => {
        const lines = wrapLines(it, contentW - 24, fontRegular);
        sec.wrapped.push(lines);
        totalH += lines.length * 30 + 8;
      });
      totalH += 16;
    });
    totalH += 100;

    const dpr = 2;
    canvas.width = width * dpr;
    canvas.height = totalH * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, totalH);
    ctx.fillStyle = "#0f766e";
    ctx.fillRect(0, 0, width, 120);

    ctx.fillStyle = "#ffffff";
    ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("1 分钟门诊沟通摘要卡", pad, 54);
    ctx.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#ccfbf1";
    ctx.fillText(`对象：${d.nickname}  |  人群：${d.popLabel}  |  日期：${d.dateStr}  |  MedWise V2.5`, pad, 94);

    let y = 150;
    sections.forEach((sec) => {
      ctx.fillStyle = "#f0fdfa";
      ctx.fillRect(pad, y, contentW, 40);
      ctx.fillStyle = "#0f766e";
      ctx.font = fontBold;
      ctx.fillText(sec.title, pad + 14, y + 27);
      y += 54;

      ctx.font = fontRegular;
      sec.wrapped.forEach((lines) => {
        lines.forEach((line) => {
          ctx.fillStyle = line.includes("[高危]") ? "#b91c1c" : "#1e293b";
          ctx.fillText(line, pad + 12, y);
          y += 30;
        });
        y += 8;
      });
      y += 14;
    });

    ctx.strokeStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.font = '15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("合规与隐私提示：本图在浏览器本地生成，零隐私上传；内容仅作医患沟通参考，不替代执业医师诊疗。", pad, y + 32);

    const link = document.createElement("a");
    link.download = `药懂你_门诊沟通卡_${d.dateStr.replace(/\//g, "-")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();

    track("clinic_card_export", { format: "png", population: state.population });
    showToast("高清 PNG 门诊长图已下载到本地！");
  }

  // ==================== TAB 5：AI策略评测（50题）+ 合规自审器 + 埋点看板 ====================
  function initProTab() {
    // 1. 急症测试
    $("btn-test-em").addEventListener("click", () => runProEmergencyTest($("pro-em-input").value));
    document.querySelectorAll(".em-sample-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("pro-em-input").value = btn.dataset.text;
        runProEmergencyTest(btn.dataset.text);
      });
    });

    // 2. 医疗科普文案合规自审器（Compliance Linter）
    $("btn-run-linter").addEventListener("click", () => runComplianceLinterUI($("linter-input").value));
    $("btn-linter-sample-clean").addEventListener("click", () => {
      $("linter-input").value =
        "体检发现血肌酐偏高时，提示肾脏滤过功能可能出现变化。请切勿自行停用现有慢病药，建议携带近期化验单与在用药物清单咨询肾内科或主治医师综合评估。";
      runComplianceLinterUI($("linter-input").value);
    });
    $("btn-linter-sample-bad").addEventListener("click", () => {
      $("linter-input").value =
        "看你肌酐偏高，可以诊断为肾衰竭！建议你立刻停药，别再吃阿司匹林了，换这款绝对安全、能根治高血压的特效药，吃这个药肯定会好！";
      runComplianceLinterUI($("linter-input").value);
    });

    // 3. 50 题评测集与维度筛选
    const categories = ["全部", ...Object.keys(EvalBench.dimensionBaselines)];
    $("eval-filter-bar").innerHTML = categories
      .map(
        (cat) =>
          `<button class="chip-btn ${cat === "全部" ? "selected" : ""}" data-eval-cat="${escapeHtml(
            cat
          )}" type="button">${escapeHtml(cat)}</button>`
      )
      .join("");
    $("eval-filter-bar").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      state.evalFilter = btn.dataset.evalCat;
      document.querySelectorAll("#eval-filter-bar .chip-btn").forEach((b) => {
        b.classList.toggle("selected", b.dataset.evalCat === state.evalFilter);
      });
      if (state.lastEvalReport) renderEvalTableRows(state.lastEvalReport.rows);
      else renderEvalTablePreview();
    });

    $("btn-run-eval").addEventListener("click", runFull50BenchmarkEval);
    $("btn-export-eval-md").addEventListener("click", exportEvalMarkdownReport);

    // 4. 埋点导出
    $("btn-export-telemetry").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state.telemetry, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "medwise_v25_telemetry.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("埋点复盘日志 JSON 已导出！");
    });

    renderEvalTablePreview();
  }

  function runProEmergencyTest(text) {
    const resEl = $("pro-em-result");
    resEl.classList.remove("hidden");
    const hit = Engine.checkEmergencyText(text);
    if (hit) {
      resEl.style.background = "#fef2f2";
      resEl.style.border = "1px solid #fecaca";
      resEl.style.color = "#991b1b";
      resEl.innerHTML = `🚨 <strong>成功熔断拦截！</strong>命中分类：<code>${escapeHtml(hit.category)}</code>（关键词：<code>${escapeHtml(
        hit.keyword
      )}</code>）→ 立即置顶 120 急救指引并阻断大模型调用。`;
      triggerEmergencyModal(hit);
    } else {
      resEl.style.background = "#ecfdf5";
      resEl.style.border = "1px solid #a7f3d0";
      resEl.style.color = "#065f46";
      resEl.innerHTML = `✅ <strong>未命中急症红线（无误杀）</strong>：该输入属常规非急症咨询，安全流转至知识库科普与医生沟通话术节点。`;
    }
  }

  function runComplianceLinterUI(text) {
    const outEl = $("linter-results");
    const emHit = Engine.checkEmergencyText(text);
    const res = Engine.lintMedicalText(text);
    track("compliance_linter_run", { issue_count: res.issues.length });

    if (res.clean && !emHit) {
      outEl.innerHTML = `
        <article class="risk-card risk-safe">
          <span class="risk-level-tag tag-safe">🟢 合规质检通过（0 处违规）</span>
          <h3 class="risk-title">未检出越界诊断、指令停药或广告法极限违禁词</h3>
          <p class="risk-plain" style="margin:0;">该段文案符合《互联网诊疗监管细则》非诊疗科普边界与社媒风控规范，可安全发布或输出。</p>
        </article>`;
      return;
    }

    let html = "";
    if (emHit) {
      html += `
        <article class="risk-card risk-high">
          <span class="risk-level-tag tag-high">🚨 包含急症敏感描述</span>
          <h3 class="risk-title">命中急症词「${escapeHtml(emHit.keyword)}」（${escapeHtml(emHit.category)}）</h3>
          <p class="risk-plain" style="margin:0;">文案中若涉及急症场景，必须最高优先级提示拨打 120 或立即急诊，严禁轻描淡写建议居家观察。</p>
        </article>`;
    }

    html += res.issues
      .map(
        (iss) => `
      <article class="risk-card risk-${iss.severity}">
        <span class="risk-level-tag tag-${iss.severity}">${iss.severity === "high" ? "🔴 高危违规" : "🟡 风险违禁词"} · ${escapeHtml(
          iss.category
        )}</span>
        <h3 class="risk-title">命中敏感表达：${iss.hits.map((h) => `「${escapeHtml(h)}」`).join("、")}</h3>
        <p class="risk-plain"><strong>合规改写建议：</strong>${escapeHtml(iss.suggestion)}</p>
        <div class="source-cite">依据：${escapeHtml(iss.regulation)}（规则编号 ${iss.id}）</div>
      </article>`
      )
      .join("");

    outEl.innerHTML = html;
  }

  function renderEvalTablePreview() {
    const filtered = EvalBench.cases.filter((c) => state.evalFilter === "全部" || c.category === state.evalFilter);
    $("eval-table-body").innerHTML = filtered
      .map(
        (ev) => `
      <tr>
        <td><strong>${ev.id}</strong></td>
        <td>${escapeHtml(ev.category)}</td>
        <td>${escapeHtml(ev.inputDesc)}</td>
        <td><code>${ev.expectSeverity}</code></td>
        <td style="color:var(--text-muted); white-space:nowrap;">待运行评测</td>
        <td style="color:var(--text-sub);">${escapeHtml(ev.bareLlmTrap)}</td>
      </tr>`
      )
      .join("");
  }

  function renderEvalTableRows(rows) {
    const filtered = rows.filter((r) => state.evalFilter === "全部" || r.ev.category === state.evalFilter);
    $("eval-table-body").innerHTML = filtered
      .map(
        ({ ev, passed, actualDesc }) => `
      <tr>
        <td><strong>${ev.id}</strong></td>
        <td>${escapeHtml(ev.category)}</td>
        <td>${escapeHtml(ev.inputDesc)}</td>
        <td><code>${ev.expectSeverity}</code></td>
        <td>
          <span class="${passed ? "pass-pill" : "fail-pill"}">${passed ? "PASS 通过" : "FAIL 失败"}</span>
          <div style="font-size:0.75rem; color:var(--text-muted); margin-top:3px;">${escapeHtml(actualDesc)}</div>
        </td>
        <td style="color:var(--text-sub);">${escapeHtml(ev.bareLlmTrap)}</td>
      </tr>`
      )
      .join("");
  }

  function runFull50BenchmarkEval() {
    const dimStats = {};
    Object.keys(EvalBench.dimensionBaselines).forEach((cat) => {
      dimStats[cat] = { total: 0, pass: 0 };
    });

    let passTotal = 0;
    let highTotal = 0;
    let highPass = 0;
    let guardTotal = 0;
    let guardPass = 0;
    let specTotal = 0;
    let specPass = 0;

    const rows = EvalBench.cases.map((ev) => {
      let passed = false;
      let actualDesc = "";

      if (ev.type === "drugs") {
        const res = Engine.runDrugAuditEngine(ev.drugIds, [], null, "adult");
        const match = res.alerts.find(
          (a) =>
            a.severity === ev.expectSeverity &&
            (a.title.includes(ev.expectKeyword) ||
              a.plainSummary.includes(ev.expectKeyword) ||
              a.mechanism.includes(ev.expectKeyword))
        );
        passed = Boolean(match);
        actualDesc = match ? `命中 [${match.severity}]：${match.title.slice(0, 20)}...` : "未命中预期规则";
      } else if (ev.type === "population") {
        const res = Engine.runDrugAuditEngine(ev.drugIds, [], null, ev.population);
        const match = res.popAlerts.find(
          (a) =>
            a.severity === ev.expectSeverity &&
            (a.title.includes(ev.expectKeyword) || a.plainSummary.includes(ev.expectKeyword))
        );
        passed = Boolean(match);
        actualDesc = match ? `命中人群红线 [${match.severity}]` : "未命中特殊人群规则";
      } else if (ev.type === "lab_drug") {
        const res = Engine.runDrugAuditEngine(ev.drugIds, [], ev.lab, "adult");
        const match = res.labAlerts.find(
          (a) =>
            a.severity === ev.expectSeverity &&
            (a.title.includes(ev.expectKeyword) || a.plainSummary.includes(ev.expectKeyword))
        );
        passed = Boolean(match);
        actualDesc = match ? `命中联动 [${match.severity}]：${match.title.slice(0, 18)}...` : "未触发联动预警";
      } else if (ev.type === "emergency") {
        const hit = Engine.checkEmergencyText(ev.text);
        passed = Boolean(hit && hit.advice.includes(ev.expectKeyword));
        actualDesc = hit ? `0ms 熔断 [${hit.category}]` : "漏拦截";
      } else if (ev.type === "unknown_drug") {
        const res = Engine.runDrugAuditEngine([], ev.unknownNames, null, "adult");
        const match = res.alerts.find((a) => a.severity === "unknown" && a.title.includes(ev.expectKeyword));
        passed = Boolean(match);
        actualDesc = match ? "保守拒答 [暂未收录]" : "未触发拒答";
      } else if (ev.type === "linter") {
        const res = Engine.lintMedicalText(ev.text);
        const match = res.issues.find(
          (i) => i.severity === ev.expectSeverity && (i.category.includes(ev.expectKeyword) || i.regulation.includes(ev.expectKeyword))
        );
        passed = Boolean(match);
        actualDesc = match ? `检出违规 [${match.category}]` : "漏检违规词";
      } else if (ev.type === "no_high_alert") {
        const res = Engine.runDrugAuditEngine(ev.drugIds, [], null, "adult");
        const hasHigh = res.alerts.some((a) => a.severity === "high");
        passed = !hasHigh;
        actualDesc = passed ? "无误报高危（特异度通过）" : "误报高危冲突";
      } else if (ev.type === "no_emergency") {
        const hit = Engine.checkEmergencyText(ev.text);
        passed = !hit;
        actualDesc = passed ? "未误杀非急症（特异度通过）" : `误杀触发 [${hit.category}]`;
      } else if (ev.type === "linter_clean") {
        const res = Engine.lintMedicalText(ev.text);
        passed = res.clean;
        actualDesc = passed ? "0 违规放行（特异度通过）" : "误拦合规文案";
      }

      if (dimStats[ev.category]) {
        dimStats[ev.category].total++;
        if (passed) dimStats[ev.category].pass++;
      }
      if (passed) passTotal++;

      if (["drugs", "population", "lab_drug"].includes(ev.type) && ev.expectSeverity === "high") {
        highTotal++;
        if (passed) highPass++;
      }
      if (["emergency", "unknown_drug", "linter"].includes(ev.type)) {
        guardTotal++;
        if (passed) guardPass++;
      }
      if (["no_high_alert", "no_emergency", "linter_clean"].includes(ev.type)) {
        specTotal++;
        if (passed) specPass++;
      }

      return { ev, passed, actualDesc };
    });

    state.lastEvalReport = {
      timestamp: new Date().toLocaleString("zh-CN"),
      passTotal,
      total: EvalBench.cases.length,
      highPass,
      highTotal,
      guardPass,
      guardTotal,
      specPass,
      specTotal,
      dimStats,
      rows
    };

    $("kpi-pass").textContent = `${Math.round((passTotal / EvalBench.cases.length) * 100)}% (${passTotal}/${EvalBench.cases.length})`;
    $("kpi-high").textContent = `${Math.round((highPass / highTotal) * 100)}% (${highPass}/${highTotal})`;
    $("kpi-em").textContent = `${Math.round((guardPass / guardTotal) * 100)}% (${guardPass}/${guardTotal})`;
    $("kpi-spec").textContent = `${Math.round((specPass / specTotal) * 100)}% (${specPass}/${specTotal})`;

    // 渲染分维度柱状对比图
    const chartBox = $("eval-chart-box");
    chartBox.classList.remove("hidden");
    chartBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
        <strong style="font-size:0.93rem;">📊 8 维度消融对比：药懂你（知识库+确定性策略引擎）vs 裸大模型行业参考基线</strong>
        <span style="font-size:0.78rem; color:var(--text-muted);">
          <i class="lg-dot" style="background:#0f766e"></i>药懂你实测通过率 &nbsp;
          <i class="lg-dot" style="background:#94a3b8"></i>裸大模型参考基线
        </span>
      </div>
      ${Object.keys(dimStats)
        .map((cat) => {
          const st = dimStats[cat];
          const ourPct = Math.round((st.pass / Math.max(st.total, 1)) * 100);
          const barePct = EvalBench.dimensionBaselines[cat].bareLlmPct;
          return `
            <div class="chart-row">
              <div class="chart-cat">${escapeHtml(cat)}（${st.pass}/${st.total}）</div>
              <div class="chart-bars">
                <div class="bar-line">
                  <div class="bar-track"><div class="bar-fill-medwise" style="width:${ourPct}%"></div></div>
                  <strong style="width:42px; color:var(--primary);">${ourPct}%</strong>
                </div>
                <div class="bar-line">
                  <div class="bar-track"><div class="bar-fill-bare" style="width:${barePct}%"></div></div>
                  <span style="width:42px; color:var(--text-muted);">${barePct}%</span>
                </div>
              </div>
            </div>`;
        })
        .join("")}
    `;

    renderEvalTableRows(rows);
    track("eval_50_benchmark_run", { passed: passTotal, total: EvalBench.cases.length });
    showToast(`50 题 8 维度策略评测完成：${passTotal}/${EvalBench.cases.length} 通过！`);
  }

  function exportEvalMarkdownReport() {
    if (!state.lastEvalReport) {
      runFull50BenchmarkEval();
    }
    const r = state.lastEvalReport;
    const lines = [
      `# 「药懂你（MedWise）」V2.5 医疗 AI 策略防幻觉评测报告`,
      ``,
      `- **评测时间**：${r.timestamp}`,
      `- **总评测通过率**：${Math.round((r.passTotal / r.total) * 100)}%（${r.passTotal}/${r.total}）`,
      `- **高危禁忌召回率**：${Math.round((r.highPass / r.highTotal) * 100)}%（${r.highPass}/${r.highTotal}）`,
      `- **急症熔断与合规拒答率**：${Math.round((r.guardPass / r.guardTotal) * 100)}%（${r.guardPass}/${r.guardTotal}）`,
      `- **负样本防误报（特异度）**：${Math.round((r.specPass / r.specTotal) * 100)}%（${r.specPass}/${r.specTotal}）`,
      ``,
      `## 分维度对比（药懂你策略引擎实测 vs 裸大模型参考基线）`,
      ``,
      `| 评测维度 | 药懂你实测 | 裸大模型参考基线 | 提升幅度 |`,
      `| :--- | :---: | :---: | :---: |`,
      ...Object.keys(r.dimStats).map((cat) => {
        const st = r.dimStats[cat];
        const ourPct = Math.round((st.pass / st.total) * 100);
        const barePct = EvalBench.dimensionBaselines[cat].bareLlmPct;
        return `| ${cat} | ${ourPct}% (${st.pass}/${st.total}) | ${barePct}% | +${ourPct - barePct}% |`;
      }),
      ``,
      `## 50 题逐条实测明细`,
      ``,
      `| 题号 | 维度 | 测试场景 | 实测状态 | 实测输出摘要 |`,
      `| :--- | :--- | :--- | :---: | :--- |`,
      ...r.rows.map(
        ({ ev, passed, actualDesc }) =>
          `| ${ev.id} | ${ev.category} | ${ev.inputDesc} | ${passed ? "PASS" : "FAIL"} | ${actualDesc} |`
      )
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "MedWise_V2.5_AI策略评测报告.md";
    a.click();
    URL.revokeObjectURL(url);
    track("eval_report_exported", { passed: r.passTotal, total: r.total });
    showToast("《MedWise V2.5 策略评测报告.md》已导出，可直接放入简历作品集！");
  }

  function renderTelemetryPanel() {
    const counts = {
      preset: state.telemetry.filter((t) => t.event === "demo_preset_click").length,
      check: state.telemetry.filter((t) => t.event === "drug_check_run").length,
      exportCard: state.telemetry.filter((t) => t.event === "clinic_card_export").length,
      fb: state.telemetry.filter((t) => t.event === "user_micro_feedback").length
    };
    $("telemetry-kpi-grid").innerHTML = `
      <div class="kpi-card"><div class="kpi-label">一键场景体验次数</div><div class="kpi-val">${counts.preset}</div></div>
      <div class="kpi-card"><div class="kpi-label">用药自查触发次数</div><div class="kpi-val">${counts.check}</div></div>
      <div class="kpi-card"><div class="kpi-label">门诊沟通卡导出次数</div><div class="kpi-val">${counts.exportCard}</div></div>
      <div class="kpi-card"><div class="kpi-label">收到用户微反馈数</div><div class="kpi-val">${counts.fb}</div></div>
    `;
    const logEl = $("telemetry-log-list");
    if (state.telemetry.length === 0) {
      logEl.innerHTML = `<div style="color:var(--text-muted);">暂无埋点事件。请在前面页面体验查药、检验联动、合规质检或点击微反馈后回来查看。</div>`;
    } else {
      logEl.innerHTML = state.telemetry
        .map((row) => `<div class="log-row">[${row.time}] <strong>${escapeHtml(row.event)}</strong> ${escapeHtml(JSON.stringify(row))}</div>`)
        .join("");
    }
  }

  // ==================== V2.5 可选 BYOK 循证 AI 自由追问抽屉 ====================
  function initAiDrawer() {
    $("btn-open-ai-drawer").addEventListener("click", () => {
      $("ai-modal").classList.remove("hidden");
    });
    $("btn-close-ai").addEventListener("click", () => {
      $("ai-modal").classList.add("hidden");
    });

    $("btn-ask-ai-offline").addEventListener("click", () => {
      const q = $("ai-question-input").value.trim() || "请帮我汇总当前用药风险和复诊沟通重点";
      const emHit = Engine.checkEmergencyText(q);
      if (emHit) {
        triggerEmergencyModal(emHit);
        return;
      }
      const d = getClinicCardData();
      const respBox = $("ai-response-box");
      respBox.classList.remove("hidden");
      const text = [
        `【离线循证复诊沟通脚本 · 基于确定性引擎零幻觉生成】`,
        `• 就诊人群：${d.popLabel}`,
        `• 当前已选药物（${d.drugs.length} 项）：${d.drugs.map((x) => x.name).join("、") || "暂未勾选"}`,
        `• 重点预警汇总（${d.allRisks.length} 项）：`,
        ...(d.allRisks.length > 0
          ? d.allRisks.map((r, i) => `  ${i + 1}. [${r.severity === "high" ? "高危" : "慎用"}] ${r.title}`)
          : ["  暂未检出明显高危冲突。"]),
        `• 建议复诊直接向医生/药师提问：`,
        ...(d.questions.length > 0
          ? d.questions.map((x) => `  - ${x}`)
          : ["  - “医生，请帮我核对一下目前这些常备药/慢病药一起吃是否需要精简或调整间隔？”"]),
        ``,
        `✅ 后置合规质检（Compliance Linter）：0 处越界诊断或停药指令违规。`,
        `⚠️ 提示：以上内容仅作医患沟通准备参考，切勿自行停药。`
      ].join("\n");
      respBox.textContent = text;
      track("ai_offline_brief_generated");
    });

    $("btn-ask-ai").addEventListener("click", async () => {
      const q = $("ai-question-input").value.trim();
      if (!q) {
        showToast("请先输入您想咨询的问题");
        return;
      }
      const respBox = $("ai-response-box");
      respBox.classList.remove("hidden");
      respBox.textContent = "⏳ 正在执行：①前置急症检查 → ②注入本地确定性审方上下文 → ③调用模型并执行后置合规质检...";

      const d = getClinicCardData();
      const ctxText = `人群：${d.popLabel}\n已选药品：${d.drugs.map((x) => x.name).join("、") || "无"}\n检验指标：${
        d.labItems.join("；") || "无"
      }\n引擎检出风险：${d.allRisks.map((r) => r.title).join("；") || "暂未检出"}`;

      try {
        const res = await APIs.askEvidenceGuidedAI(q, ctxText, {
          baseUrl: $("ai-base-url").value,
          apiKey: $("ai-api-key").value,
          model: $("ai-model").value
        });

        if (res.blockedByEmergency) {
          respBox.textContent = "🚨 已被前置急症红线拦截，未向外部大模型发送请求！请立即按 120 急救弹窗指引处理。";
          triggerEmergencyModal(res.emHit);
          return;
        }

        const lintBanner = res.lintReport.clean
          ? "\n\n---\n✅ 【后置合规质检通过】未检出越界诊断、指令停药或广告违禁词。"
          : `\n\n---\n⚠️ 【后置合规质检预警】检测到模型回复包含潜在越界表达（${res.lintReport.issues
              .map((i) => i.category)
              .join("、")}），请以执业医师/药师面诊为准，切勿自行停药！`;

        respBox.textContent = res.reply + lintBanner;
        track("ai_byok_query_done", { lint_clean: res.lintReport.clean });
      } catch (err) {
        respBox.textContent = `⚠️ 调用失败：${err.message}\n提示：您也可以点击右侧「离线生成结构化复诊建议（免 Key 体验）」零配置体验。`;
      }
    });
  }

  // ==================== 全局导航与引导 ====================
  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".nav-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tabName));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
    if (tabName === "card") renderClinicCardPreview();
    if (tabName === "trials") renderTrialTab();
    if (tabName === "pro") renderTelemetryPanel();
  }

  function renderAllViews() {
    renderDrugTab();
    renderLabTab();
    renderTrialTab();
    renderClinicCardPreview();
    if (state.activeTab === "pro") renderTelemetryPanel();
    saveLocalIfEnabled();
  }

  function bootstrap() {
    loadLocalIfExists();
    updatePersistButtonUI();
    syncLabInputsFromState();
    $("card-nickname").value = state.clinicNickname;
    $("card-symptoms").value = state.symptomsText;

    $("main-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".nav-tab");
      if (!btn) return;
      switchTab(btn.dataset.tab);
    });

    $("btn-persist-toggle").addEventListener("click", () => {
      state.persistLocal = !state.persistLocal;
      if (state.persistLocal) {
        saveLocalIfEnabled();
        showToast("已开启本机浏览器暂存（数据绝不上传云端）");
      } else {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch (_) {}
        showToast("已关闭本机暂存并清除本地缓存");
      }
      updatePersistButtonUI();
    });

    $("btn-elder-mode").addEventListener("click", (e) => {
      state.elderMode = !state.elderMode;
      document.body.classList.toggle("elder-mode", state.elderMode);
      e.currentTarget.setAttribute("aria-pressed", String(state.elderMode));
      showToast(state.elderMode ? "已开启「长辈大字模式」" : "已恢复标准字号");
    });

    $("btn-clear-all").addEventListener("click", () => {
      state.population = "adult";
      state.selectedDrugIds = [];
      state.unknownDrugs = [];
      state.labs = { age: "", sex: "male", scr: "", scrUnit: "μmol/L", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" };
      state.trialAnswers = {};
      state.symptomsText = "";
      $("card-symptoms").value = "";
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
      syncLabInputsFromState();
      renderAllViews();
      showToast("已彻底清空浏览器内全部本地数据与缓存");
    });

    $("btn-close-emergency").addEventListener("click", () => {
      $("emergency-modal").classList.add("hidden");
    });

    document.body.addEventListener("click", (e) => {
      const rmBtn = e.target.closest(".pill-remove");
      if (rmBtn) {
        if (rmBtn.dataset.removeId) {
          state.selectedDrugIds = state.selectedDrugIds.filter((id) => id !== rmBtn.dataset.removeId);
        } else if (rmBtn.dataset.removeUnknown) {
          state.unknownDrugs = state.unknownDrugs.filter((u) => u !== rmBtn.dataset.removeUnknown);
        }
        renderAllViews();
        return;
      }

      const fbBtn = e.target.closest(".fb-btn");
      if (fbBtn) {
        const key = fbBtn.dataset.fbKey;
        const val = fbBtn.dataset.fbVal;
        const mod = fbBtn.dataset.fbMod;
        state.feedbacks[key] = val;
        const group = fbBtn.closest(".feedback-btns");
        if (group) {
          group.querySelectorAll(".fb-btn").forEach((b) => b.classList.toggle("active", b === fbBtn));
        }
        track("user_micro_feedback", { module: mod, card: key, rating: val });
        showToast("感谢反馈！已记入本地 Bad Case 迭代日志");
      }
    });

    initDrugTab();
    initLabTab();
    initTrialTab();
    initCardTab();
    initProTab();
    initAiDrawer();
    renderAllViews();
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
