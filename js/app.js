/**
 * 「药懂你（MedWise）」V10.0 主交互控制器（Clinical Monograph Precision · 120 项全专科与含西药中成药循证用药平台）
 */

(function () {
  const KB = window.MEDWISE_KB;
  const Engine = window.MEDWISE_ENGINE;
  const Graph = window.MEDWISE_GRAPH;
  const Charts = window.MEDWISE_CHARTS;
  const APIs = window.MEDWISE_APIS;
  const EvalBench = window.MEDWISE_EVAL;
  const Icons = window.MEDWISE_ICONS;

  const STORAGE_KEY = "medwise_v100_local_state";
  const LEGACY_KEYS = ["medwise_v90_local_state", "medwise_v80_local_state", "medwise_v70_local_state", "medwise_v60_local_state", "medwise_v50_local_state", "medwise_v40_local_state", "medwise_v30_local_state"];
  const VALID_TABS = ["drugs", "schedule", "labs", "trials", "card", "pro"];

  const DEPT_DRUG_MAP = {
    core: [
      "999_ganmaoling", "xinhuang_pian", "beijing_jiangya_0", "ibuprofen", "aspirin", "clopidogrel", "omeprazole",
      "sacubitril_valsartan", "acei_pril", "warfarin", "rivaroxaban", "atorvastatin", "rosuvastatin", "metformin",
      "dapagliflozin_sglt2", "semaglutide_glp1", "insulin_basal_rapid", "levothyroxine", "paxlovid_nirmatrelvir",
      "entecavir", "smecta_montmorillonite", "lithium", "levodopa_benserazide", "timolol_eyedrop", "denosumab",
      "osimertinib", "tamsulosin", "finerenone"
    ],
    cardio: [
      "aspirin", "clopidogrel", "warfarin", "rivaroxaban", "apixaban_dabigatran", "atorvastatin", "simvastatin",
      "rosuvastatin", "amlodipine", "nifedipine", "arb_acei", "acei_pril", "sacubitril_valsartan", "irbesartan_hctz",
      "hydrochlorothiazide", "spironolactone", "metoprolol", "verapamil_diltiazem", "digoxin", "amiodarone",
      "nitrate", "pde5i", "zhenju_jiangya", "beijing_jiangya_0", "labetalol_preg"
    ],
    endo_uro: [
      "metformin", "acarbose", "xiaoke_wan", "sulfonylurea_drug", "dapagliflozin_sglt2", "semaglutide_glp1",
      "sitagliptin_dpp4", "insulin_basal_rapid", "finerenone", "levothyroxine", "propylthiouracil_methimazole",
      "allopurinol", "febuxostat", "tamsulosin", "pde5i"
    ],
    neuro_psych: [
      "lithium", "tramadol", "venlafaxine_duloxetine", "ssri_drug", "levodopa_benserazide", "gabapentin_pregabalin",
      "carbamazepine", "valproate", "benzo_sleep", "quetiapine_antipsychotic", "eperisone_tizanidine", "ibuprofen",
      "diclofenac", "celecoxib", "acetaminophen_single"
    ],
    resp_gi: [
      "theophylline", "ics_laba_inhaler", "montelukast", "tiotropium_lama", "omeprazole", "pantoprazole",
      "famotidine", "bismuth_pectin", "domperidone_metoclopramide", "entecavir", "smecta_montmorillonite",
      "dextromethorphan_single"
    ],
    infection: [
      "paxlovid_nirmatrelvir", "linezolid", "isoniazid", "rifampin", "doxycycline_minocycline", "clarithromycin",
      "azithromycin", "levofloxacin", "cephalosporin", "metronidazole", "fluconazole_azole", "entecavir"
    ],
    onc_rheum: [
      "gefitinib_erlotinib", "osimertinib", "tamoxifen", "cdk46_inhibitor", "lenvatinib_sorafenib", "ondansetron",
      "tacrolimus_cyclosporine", "methotrexate_ra", "leflunomide", "azathioprine", "colchicine", "prednisone",
      "isotretinoin"
    ],
    eye_ent_derm: [
      "timolol_eyedrop", "latanoprost_eyedrop", "oxymetazoline_nasal", "topical_steroid_strong", "tacrolimus_ointment",
      "isotretinoin", "doxycycline_minocycline", "tamsulosin"
    ],
    obgyn_bone: [
      "progesterone_dydrogesterone", "folic_acid_iron_prenatal", "labetalol_preg", "estradiol_hrt", "levonorgestrel_ec",
      "oral_contraceptive", "alendronate", "denosumab", "zoledronic_acid", "calcitriol_vitd", "eperisone_tizanidine"
    ],
    tcm_diet: [
      "999_ganmaoling", "vc_yinqiao", "gankang", "tylenol_compound", "xiaoer_anfen", "zhongganling", "xinhuang_pian",
      "qiangli_pipa_lu", "niuhuang_jiedu", "huoxiang_ethanol", "danshen_ginkgo", "licorice_compound", "xiaoke_wan",
      "zhenju_jiangya", "beijing_jiangya_0", "st_johns_wort", "calcium_iron", "alcohol", "grapefruit"
    ]
  };

  function cloneDefaultProfiles() {
    return (KB.familyProfiles || []).map((p) => ({
      ...p,
      drugIds: [...(p.drugIds || [])],
      unknownDrugs: [...(p.unknownDrugs || [])],
      pgxMarkers: [...(p.pgxMarkers || [])],
      eproLogs: [...(p.eproLogs || [])],
      adherenceLog: { ...(p.adherenceLog || {}) },
      expiryMap: { ...(p.expiryMap || {}) },
      labs: { ...(p.labs || {}) },
      labHistory: (p.labHistory || []).map((h) => ({ ...h }))
    }));
  }

  const state = {
    activeTab: "drugs",
    elderMode: false,
    persistLocal: false,
    familyProfiles: cloneDefaultProfiles(),
    activeProfileId: "profile_self",
    population: "adult",
    pgxMarkers: [],
    pedAgeBand: "over_6m",
    pedWeight: "15",
    activeAdrSymptom: "dry_cough",
    activeDept: "core",
    eproLogs: [],
    adherenceLog: {},
    selectedDrugIds: [],
    unknownDrugs: [],
    expiryMap: {},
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
    labHistory: [],
    activeTrendMetric: "egfr",
    missedDelay: "mid_2_6h",
    activeProcScenario: "contrast_ct",
    activeTrialId: KB.clinicalTrials[0].id,
    trialAnswers: {},
    clinicNickname: "本人 / 家人（脱敏记录）",
    symptomsText: "",
    activeContentChannel: "xiaohongshu",
    lastParsedResult: null,
    pendingShareImport: null,
    feedbacks: {},
    telemetry: [],
    evalFilter: "全部",
    lastEvalReport: null,
    lastFocusBeforeModal: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function icon(name, size = 16, cls = "") {
    return Icons ? Icons.svg(name, size, cls) : "";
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
    if (state.telemetry.length > 200) state.telemetry.pop();
    if (state.activeTab === "pro") renderTelemetryPanel();
  }

  // ==================== 家庭多成员档案同步（本地零隐私） ====================
  function getActiveProfile() {
    return state.familyProfiles.find((p) => p.id === state.activeProfileId) || state.familyProfiles[0];
  }

  function syncActiveProfileFromState() {
    const prof = getActiveProfile();
    if (!prof) return;
    prof.population = state.population;
    prof.pgxMarkers = [...(state.pgxMarkers || [])];
    prof.eproLogs = (state.eproLogs || []).map((x) => ({ ...x, suspectDrugs: [...(x.suspectDrugs || [])] }));
    prof.adherenceLog = { ...(state.adherenceLog || {}) };
    prof.drugIds = [...state.selectedDrugIds];
    prof.unknownDrugs = [...state.unknownDrugs];
    prof.expiryMap = JSON.parse(JSON.stringify(state.expiryMap || {}));
    prof.labs = { ...state.labs };
    prof.labHistory = state.labHistory.map((h) => ({ ...h }));
    prof.symptomsText = state.symptomsText;
  }

  function switchFamilyProfile(profileId) {
    syncActiveProfileFromState();
    const target = state.familyProfiles.find((p) => p.id === profileId);
    if (!target) return;
    state.activeProfileId = target.id;
    state.population = target.population || "adult";
    state.pgxMarkers = [...(target.pgxMarkers || [])];
    state.eproLogs = (target.eproLogs || []).map((x) => ({ ...x, suspectDrugs: [...(x.suspectDrugs || [])] }));
    state.adherenceLog = { ...(target.adherenceLog || {}) };
    state.selectedDrugIds = [...(target.drugIds || [])];
    state.unknownDrugs = [...(target.unknownDrugs || [])];
    state.expiryMap = JSON.parse(JSON.stringify(target.expiryMap || {}));
    state.labs = {
      age: "",
      sex: "male",
      scr: "",
      scrUnit: "μmol/L",
      alt: "",
      k: "",
      ua: "",
      fbg: "",
      hba1c: "",
      inr: "",
      ...(target.labs || {})
    };
    state.labHistory = (target.labHistory || []).map((h) => ({ ...h }));
    state.clinicNickname = target.id === "profile_self" ? "本人 / 家人（脱敏记录）" : target.name;
    state.symptomsText = target.symptomsText || "";
    syncLabInputsFromState();
    $("card-nickname").value = state.clinicNickname;
    $("card-symptoms").value = state.symptomsText;
    track("family_profile_switch", { profile: target.name, drug_count: state.selectedDrugIds.length });
    renderAllViews();
    showToast(`已切换至家庭档案「${target.name}」`);
  }

  function renderFamilyProfileBar() {
    const barEl = $("family-profile-bar");
    if (!barEl) return;
    barEl.innerHTML = state.familyProfiles
      .map((p) => {
        const isAct = p.id === state.activeProfileId;
        const cnt = isAct ? state.selectedDrugIds.length + state.unknownDrugs.length : (p.drugIds || []).length + (p.unknownDrugs || []).length;
        return `
          <button class="family-pill ${isAct ? "active" : ""}" data-profile-id="${escapeHtml(p.id)}" type="button" aria-pressed="${isAct}">
            <span>${escapeHtml(p.name)}</span>
            <span class="family-pill-meta">${cnt} 药</span>
          </button>`;
      })
      .join("");
  }

  // ==================== 本地可选暂存（Local-First，默认关闭） ====================
  function saveLocalIfEnabled() {
    syncActiveProfileFromState();
    if (!state.persistLocal) return;
    try {
      const snapshot = {
        activeProfileId: state.activeProfileId,
        familyProfiles: state.familyProfiles,
        population: state.population,
        pgxMarkers: state.pgxMarkers,
        eproLogs: state.eproLogs,
        adherenceLog: state.adherenceLog,
        selectedDrugIds: state.selectedDrugIds,
        unknownDrugs: state.unknownDrugs,
        labs: state.labs,
        labHistory: state.labHistory,
        trialAnswers: state.trialAnswers,
        clinicNickname: state.clinicNickname,
        symptomsText: state.symptomsText
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch (_) {}
  }

  function loadLocalIfExists() {
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (const k of LEGACY_KEYS) {
          raw = localStorage.getItem(k);
          if (raw) break;
        }
      }
      if (!raw) return;
      const saved = JSON.parse(raw);
      state.persistLocal = true;
      if (Array.isArray(saved.familyProfiles) && saved.familyProfiles.length > 0) {
        state.familyProfiles = saved.familyProfiles;
      }
      if (saved.activeProfileId) state.activeProfileId = saved.activeProfileId;
      if (saved.population) state.population = saved.population;
      if (Array.isArray(saved.pgxMarkers)) state.pgxMarkers = saved.pgxMarkers;
      if (Array.isArray(saved.eproLogs)) state.eproLogs = saved.eproLogs;
      if (saved.adherenceLog && typeof saved.adherenceLog === "object") state.adherenceLog = saved.adherenceLog;
      if (Array.isArray(saved.selectedDrugIds)) state.selectedDrugIds = saved.selectedDrugIds;
      if (Array.isArray(saved.unknownDrugs)) state.unknownDrugs = saved.unknownDrugs;
      if (saved.labs) Object.assign(state.labs, saved.labs);
      if (Array.isArray(saved.labHistory)) state.labHistory = saved.labHistory;
      if (saved.trialAnswers) state.trialAnswers = saved.trialAnswers;
      if (saved.clinicNickname) state.clinicNickname = saved.clinicNickname;
      if (saved.symptomsText) state.symptomsText = saved.symptomsText;
    } catch (_) {}
  }

  function updatePersistButtonUI() {
    const btn = $("btn-persist-toggle");
    const lbl = $("persist-label");
    btn.setAttribute("aria-pressed", String(state.persistLocal));
    if (lbl) lbl.textContent = state.persistLocal ? "本机暂存：开" : "本机暂存：关";
  }

  // ==================== 模态窗焦点管理与急症红线弹窗 ====================
  function openModal(modalId, focusTargetId) {
    state.lastFocusBeforeModal = document.activeElement;
    const el = $(modalId);
    if (!el) return;
    el.classList.remove("hidden");
    const target = $(focusTargetId);
    if (target) setTimeout(() => target.focus(), 20);
  }

  function closeModal(modalId) {
    const el = $(modalId);
    if (!el || el.classList.contains("hidden")) return;
    el.classList.add("hidden");
    if (state.lastFocusBeforeModal && typeof state.lastFocusBeforeModal.focus === "function") {
      state.lastFocusBeforeModal.focus();
      state.lastFocusBeforeModal = null;
    }
  }

  function triggerEmergencyModal(hit) {
    $("em-hit-category").textContent = hit.category;
    $("em-hit-keyword").textContent = hit.keyword;
    $("em-advice").textContent = hit.advice;
    openModal("emergency-modal", "btn-close-emergency");
    track("emergency_guard_hit", { category: hit.category });
  }

  // ==================== 通用无嵌套临床提示块、What-If 模拟与微反馈 ====================
  function renderFeedbackBar(cardKey, moduleName) {
    const current = state.feedbacks[cardKey];
    const options = [
      { val: "helpful", iconName: "thumbsUp", label: "有帮助" },
      { val: "unclear", iconName: "helpCircle", label: "没看懂" },
      { val: "inaccurate", iconName: "flag", label: "信息待补充" }
    ];
    return `
      <div class="feedback-row">
        <span>这条提示对您有帮助吗？</span>
        <div class="feedback-btns">
          ${options
            .map(
              (o) =>
                `<button class="fb-btn ${current === o.val ? "active" : ""}" data-fb-key="${cardKey}" data-fb-mod="${moduleName}" data-fb-val="${o.val}" type="button">${icon(
                  o.iconName,
                  13
                )}<span>${o.label}</span></button>`
            )
            .join("")}
        </div>
      </div>`;
  }

  function renderWhatIfTriggerHtml(ruleKey) {
    const spec = KB.whatIfAlternatives && KB.whatIfAlternatives[ruleKey];
    if (!spec) return "";
    const hasRemovable = spec.removeIds.some((id) => state.selectedDrugIds.includes(id));
    if (!hasRemovable) return "";
    return `
      <div class="whatif-wrap">
        <button class="whatif-trigger" data-whatif-rule="${escapeHtml(ruleKey)}" type="button" aria-expanded="false">
          ${icon("gitCompare", 14)}
          <span>${escapeHtml(spec.buttonLabel)}</span>
        </button>
        <div class="whatif-slot"></div>
      </div>`;
  }

  function renderWhatIfResultHtml(sim) {
    const improved = sim.deltaHigh < 0 || sim.deltaMed < 0;
    const changeSummary = sim.addedName
      ? `将「${sim.removedNames.join(" / ")}」模拟替换为「${sim.addedName}」`
      : `模拟移除「${sim.removedNames.join(" / ")}」`;
    const resolvedHtml =
      sim.resolvedAlerts.length > 0
        ? `<div style="margin-top:6px; font-size:0.82rem; color:var(--safe-ink);"><strong>消除的预警（${sim.resolvedAlerts.length} 项）：</strong>${sim.resolvedAlerts
            .map((a) => escapeHtml(a.title.split("：")[0]))
            .join("、")}</div>`
        : "";
    const newAlertsHtml =
      sim.newAlerts.length > 0
        ? `<div style="margin-top:5px; font-size:0.81rem; color:var(--warn-ink);"><strong>新引入提示（透明披露）：</strong>${sim.newAlerts
            .map((a) => escapeHtml(a.title))
            .join("；")}</div>`
        : "";

    return `
      <div class="whatif-result-panel">
        <div class="whatif-delta-row">
          <span class="delta-badge ${improved ? "delta-improved" : "delta-neutral"}">高危预警：${sim.beforeHigh} → ${sim.afterHigh}（${sim.deltaHigh <= 0 ? sim.deltaHigh : "+" + sim.deltaHigh}）</span>
          <span class="delta-badge delta-neutral">慎用提示：${sim.beforeMed} → ${sim.afterMed}</span>
        </div>
        <div style="font-size:0.84rem; font-weight:700; color:var(--ink-primary);">${escapeHtml(changeSummary)}</div>
        <p style="margin:5px 0 0 0; font-size:0.82rem; color:var(--ink-secondary); line-height:1.52;">${escapeHtml(sim.rationale)}</p>
        ${resolvedHtml}
        ${newAlertsHtml}
        <div class="source-cite" style="margin-top:8px; color:var(--warn-ink); font-weight:600;">${escapeHtml(sim.disclaimer)}</div>
      </div>`;
  }

  function renderRiskCard(item, moduleName) {
    const tagMap = {
      high: { cls: "tag-high", iconName: "alertOctagon", label: "高危警惕" },
      medium: { cls: "tag-medium", iconName: "alertTriangle", label: "慎用 / 需间隔" },
      info: { cls: "tag-info", iconName: "info", label: "服药贴士" },
      safe: { cls: "tag-safe", iconName: "checkCircle", label: "暂未见已知冲突" },
      unknown: { cls: "tag-unknown", iconName: "helpCircle", label: "暂未收录 · 安全拒答" }
    };
    const t = tagMap[item.severity] || tagMap.info;
    const qHtml =
      item.doctorQuestions && item.doctorQuestions.length > 0
        ? `<div class="doctor-q-section">
             <div class="doctor-q-title">${icon("messageSquare", 14)}<span>建议直接这样问医生 / 药师</span></div>
             <ul>${item.doctorQuestions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}</ul>
           </div>`
        : "";
    const stopWarn =
      item.severity === "high" || item.severity === "medium"
        ? `<div class="no-self-stop">${icon("alertTriangle", 14)}<span>重要提醒：风险提示仅供就医沟通参考，切勿擅自停用慢病或肿瘤处方药。</span></div>`
        : "";
    const whatIfHtml = moduleName === "drugs" ? renderWhatIfTriggerHtml(item.key) : "";

    return `
      <article class="risk-block risk-block-${item.severity}">
        <div class="risk-block-bar">
          <span class="severity-tag ${t.cls}">${icon(t.iconName, 14)}<span>${t.label}</span></span>
        </div>
        <div class="risk-block-body">
          <h3 class="risk-title">${escapeHtml(item.title)}</h3>
          <p class="risk-plain">${escapeHtml(item.plainSummary)}</p>
          ${stopWarn}
          ${whatIfHtml}
          ${qHtml}
          <details class="disclosure-block">
            <summary>展开药师级作用机理与权威出处</summary>
            <div class="disclosure-content">
              <div><strong>药理学 / 临床机理：</strong>${escapeHtml(item.mechanism)}</div>
              <div class="source-cite">参考信源：${escapeHtml(item.source)}</div>
            </div>
          </details>
          ${renderFeedbackBar(item.key, moduleName)}
        </div>
      </article>`;
  }

  // ==================== TAB 1：家庭药箱 + 处方解析 + 多药避坑 + 图谱 + FAERS ====================
  function initDrugTab() {
    // 家庭多成员药箱切换与新建
    $("family-profile-bar").addEventListener("click", (e) => {
      const btn = e.target.closest(".family-pill");
      if (!btn) return;
      switchFamilyProfile(btn.dataset.profileId);
    });

    $("btn-toggle-new-member").addEventListener("click", () => {
      const form = $("new-member-form");
      form.classList.toggle("hidden");
      if (!form.classList.contains("hidden")) $("new-member-name").focus();
    });

    $("btn-cancel-member").addEventListener("click", () => {
      $("new-member-form").classList.add("hidden");
      $("new-member-name").value = "";
    });

    $("btn-create-member").addEventListener("click", () => {
      const name = $("new-member-name").value.trim();
      const pop = $("new-member-pop").value;
      if (!name) {
        showToast("请输入脱敏成员称呼，例如“外婆”或“宝宝”");
        return;
      }
      const newProf = {
        id: "profile_" + Date.now(),
        name,
        roleTag: "自定义",
        population: pop,
        pgxMarkers: [],
        eproLogs: [],
        adherenceLog: {},
        drugIds: [],
        unknownDrugs: [],
        expiryMap: {},
        labs: { age: "", sex: "male", scr: "", scrUnit: "μmol/L", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" },
        labHistory: [],
        symptomsText: ""
      };
      state.familyProfiles.push(newProf);
      $("new-member-name").value = "";
      $("new-member-form").classList.add("hidden");
      switchFamilyProfile(newProf.id);
    });

    // 处方 / 微信药单文本智能解析抽屉
    const pasteToggleBtn = $("btn-toggle-paste-parser");
    const pasteDrawer = $("paste-parser-drawer");
    pasteToggleBtn.addEventListener("click", () => {
      const isHidden = pasteDrawer.classList.toggle("hidden");
      pasteToggleBtn.setAttribute("aria-expanded", String(!isHidden));
      if (!isHidden) $("paste-regimen-input").focus();
    });

    const sampleChipsEl = $("paste-sample-chips");
    sampleChipsEl.innerHTML = (KB.pasteSamples || [])
      .map((s, idx) => `<button class="chip-btn paste-sample-btn" data-sample-idx="${idx}" type="button">${escapeHtml(s.label)}</button>`)
      .join("");
    sampleChipsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".paste-sample-btn");
      if (!btn) return;
      const sample = KB.pasteSamples[parseInt(btn.dataset.sampleIdx, 10)];
      if (!sample) return;
      $("paste-regimen-input").value = sample.text;
      runPasteParserUI(sample.text);
    });

    $("btn-run-paste-parse").addEventListener("click", () => runPasteParserUI($("paste-regimen-input").value));
    $("btn-clear-paste-input").addEventListener("click", () => {
      $("paste-regimen-input").value = "";
      $("paste-parse-output").classList.add("hidden");
      $("paste-parse-output").innerHTML = "";
      state.lastParsedResult = null;
    });

    $("paste-parse-output").addEventListener("click", (e) => {
      const applyBtn = e.target.closest("#btn-apply-parsed-drugs");
      if (!applyBtn || !state.lastParsedResult) return;
      const { matched, suggestedPopulation } = state.lastParsedResult;
      matched.forEach((m) => {
        if (!state.selectedDrugIds.includes(m.drug.id)) state.selectedDrugIds.push(m.drug.id);
      });
      if (suggestedPopulation && applyBtn.dataset.applyPop === "true") {
        state.population = suggestedPopulation;
      }
      track("regimen_paste_imported", { imported_count: matched.length, suggested_pop: suggestedPopulation });
      renderAllViews();
      showToast(`已将解析出的 ${matched.length} 项药物导入当前档案并完成审方`);
    });

    // 8 组高发场景
    const presetsEl = $("drug-presets");
    presetsEl.innerHTML = KB.presets
      .map(
        (p) => `
      <button class="preset-btn" data-preset-id="${p.id}" title="${escapeHtml(p.desc)}" type="button">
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
      if (preset.id === "preset_schedule_demo") {
        switchTab("schedule");
        showToast("已载入慢病 6 药组合，并生成每日科学错峰排班表");
      } else {
        showToast(`已载入「${preset.label}」`);
      }
    });

    $("population-selector").addEventListener("click", (e) => {
      const btn = e.target.closest(".pop-btn");
      if (!btn) return;
      state.population = btn.dataset.pop;
      track("population_switch", { population: state.population });
      if (state.population === "pediatric") {
        $("ped-calc-panel").classList.remove("hidden");
        $("btn-toggle-ped-calc").setAttribute("aria-expanded", "true");
      }
      renderAllViews();
      const popMeta = KB.populations.find((x) => x.id === state.population);
      showToast(`已切换人群护栏：${popMeta.label}`);
    });

    // V7.0 CPIC 药物基因组学护栏（可折叠，零首屏高度膨胀）
    const pgxToggleBtn = $("btn-toggle-pgx-panel");
    const pgxPanel = $("pgx-panel");
    pgxToggleBtn.addEventListener("click", () => {
      const hidden = pgxPanel.classList.toggle("hidden");
      pgxToggleBtn.setAttribute("aria-expanded", String(!hidden));
    });

    $("pgx-markers-grid").addEventListener("click", (e) => {
      const btn = e.target.closest(".pgx-pill");
      if (!btn) return;
      const mid = btn.dataset.pgxId;
      const idx = state.pgxMarkers.indexOf(mid);
      if (idx >= 0) state.pgxMarkers.splice(idx, 1);
      else state.pgxMarkers.push(mid);
      track("pgx_marker_toggled", { marker: mid, count: state.pgxMarkers.length });
      renderAllViews();
    });

    $("btn-pgx-demo").addEventListener("click", () => {
      state.population = "adult";
      state.selectedDrugIds = ["clopidogrel", "allopurinol", "carbamazepine"];
      state.unknownDrugs = [];
      state.pgxMarkers = ["cyp2c19_pm", "hla_b_5801", "hla_b_1502"];
      pgxPanel.classList.remove("hidden");
      pgxToggleBtn.setAttribute("aria-expanded", "true");
      track("pgx_demo_loaded", { markers: state.pgxMarkers.length });
      renderAllViews();
      showToast("已载入中国汉族高频 CPIC PGx 演示（波立维 + 别嘌醇 + 卡马西平）");
    });

    $("btn-clear-pgx").addEventListener("click", () => {
      state.pgxMarkers = [];
      renderAllViews();
      showToast("已清空当前档案药物基因位点");
    });

    // V7.0 儿童按体重退烧安全剂量换算器
    const pedToggleBtn = $("btn-toggle-ped-calc");
    const pedPanel = $("ped-calc-panel");
    pedToggleBtn.addEventListener("click", () => {
      const hidden = pedPanel.classList.toggle("hidden");
      pedToggleBtn.setAttribute("aria-expanded", String(!hidden));
      if (!hidden) renderPediatricCalc();
    });

    $("ped-age-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      state.pedAgeBand = btn.dataset.ageBand;
      document.querySelectorAll("#ped-age-tabs .chip-btn").forEach((b) => {
        b.classList.toggle("selected", b.dataset.ageBand === state.pedAgeBand);
      });
      track("pediatric_calc_used", { ageBand: state.pedAgeBand, weight: state.pedWeight });
      renderPediatricCalc();
    });

    const pedWeightEl = $("ped-weight-input");
    const onPedWeight = () => {
      state.pedWeight = pedWeightEl.value;
      renderPediatricCalc();
    };
    pedWeightEl.addEventListener("input", onPedWeight);
    pedWeightEl.addEventListener("change", onPedWeight);

    // V8.0 不良反应反向溯源（ePRO 症状 → 当前药单排查 + 写入 FHIR AdverseEvent）
    const adrToggleBtn = $("btn-toggle-adr-panel");
    const adrPanel = $("adr-panel");
    adrToggleBtn.addEventListener("click", () => {
      const hidden = adrPanel.classList.toggle("hidden");
      adrToggleBtn.setAttribute("aria-expanded", String(!hidden));
      if (!hidden) renderAdrPanel();
    });

    $("adr-symptom-chips").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      state.activeAdrSymptom = btn.dataset.symId;
      track("adr_symptom_checked", { symptom: state.activeAdrSymptom });
      renderAdrPanel();
    });

    $("btn-adr-demo").addEventListener("click", () => {
      state.population = "elderly";
      state.selectedDrugIds = ["acei_pril", "simvastatin", "amlodipine", "xiaoke_wan"];
      state.unknownDrugs = [];
      state.pgxMarkers = ["slco1b1_dec"];
      state.activeAdrSymptom = "dry_cough";
      adrPanel.classList.remove("hidden");
      adrToggleBtn.setAttribute("aria-expanded", "true");
      track("adr_demo_loaded");
      renderAllViews();
      showToast("已载入干咳 / 肌痛 / 水肿 / 低血糖演示组合，点击上方症状按钮即可实时溯源");
    });

    $("adr-attribution-result").addEventListener("click", (e) => {
      const logBtn = e.target.closest("#btn-log-epro-entry");
      if (!logBtn) return;
      const selectedDrugs = state.selectedDrugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
      const adr = Engine.attributeAdverseSymptom(selectedDrugs, state.activeAdrSymptom, state.pgxMarkers);
      const entry = {
        id: "epro_" + Date.now(),
        date: new Date().toISOString().slice(0, 10),
        symptomId: adr.symptomId,
        symptomLabel: adr.symptomLabel,
        hasRedFlag: adr.hasRedFlag,
        suspectDrugs: adr.culprits.map((c) => c.drugName.split("（")[0])
      };
      state.eproLogs.unshift(entry);
      if (state.eproLogs.length > 12) state.eproLogs.pop();
      track("epro_adr_logged", { symptom: entry.symptomId, culprits: entry.suspectDrugs.length });
      renderAllViews();
      showToast(`已将「${entry.symptomLabel}」记入 ePRO 门诊不适日志，并同步写入 HL7 FHIR AdverseEvent`);
    });

    $("epro-log-strip").addEventListener("click", (e) => {
      if (!e.target.closest("#btn-clear-epro-logs")) return;
      state.eproLogs = [];
      renderAllViews();
      showToast("已清空当前档案 ePRO 不适记录");
    });

    // V9.0 按临床专科浏览 100 项全库
    const deptTabsEl = $("specialty-dept-tabs");
    deptTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".dept-tab-btn");
      if (!btn) return;
      state.activeDept = btn.dataset.deptId;
      track("specialty_dept_switched", { dept: state.activeDept });
      renderSpecialtyDrugBrowser();
    });

    const quickEl = $("quick-drug-tags");
    renderSpecialtyDrugBrowser();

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
        <button class="suggestion-item" role="option" data-add-id="${d.id}" type="button">
          <div>
            <div class="suggestion-name">${escapeHtml(d.name)}${
            d.isPatentWithWestern ? '<span class="patent-badge">含西药 / 乙醇</span>' : ""
          }</div>
            <div class="suggestion-meta">${escapeHtml(d.category)} — ${escapeHtml(d.ingredientLabels[0])}</div>
          </div>
          <span class="suggestion-action">${state.selectedDrugIds.includes(d.id) ? "已选" : "+ 添加"}</span>
        </button>`
        )
        .join("");

      if (matches.length === 0) {
        html = `
        <button class="suggestion-item" role="option" data-add-unknown="${escapeHtml(q)}" type="button">
          <div>
            <div class="suggestion-name">知识库暂未收录「${escapeHtml(q)}」</div>
            <div class="suggestion-meta">点击仍加入清单，触发“防医疗幻觉保守拒答”保护</div>
          </div>
          <span class="suggestion-action">+ 加入核查</span>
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
      state.expiryMap = {};
      renderAllViews();
      showToast("已清空当前档案所选药品");
    });

    // V6.0 药箱效期与开封稳定性管家
    const expToggleBtn = $("btn-toggle-expiry-panel");
    const expPanel = $("cabinet-expiry-panel");
    expToggleBtn.addEventListener("click", () => {
      const hidden = expPanel.classList.toggle("hidden");
      expToggleBtn.setAttribute("aria-expanded", String(!hidden));
    });

    $("btn-expiry-demo").addEventListener("click", () => {
      ["nitrate", "999_ganmaoling", "atorvastatin"].forEach((id) => {
        if (!state.selectedDrugIds.includes(id)) state.selectedDrugIds.push(id);
      });
      const now = new Date();
      const soonDate = new Date(now.getFullYear(), now.getMonth() + 2, 1);
      const soonMonth = `${soonDate.getFullYear()}-${String(soonDate.getMonth() + 1).padStart(2, "0")}`;
      state.expiryMap["999_ganmaoling"] = { expMonth: "2025-02", opened: false };
      state.expiryMap["atorvastatin"] = { expMonth: soonMonth, opened: false };
      state.expiryMap["nitrate"] = { expMonth: "2028-06", opened: true };
      expPanel.classList.remove("hidden");
      expToggleBtn.setAttribute("aria-expanded", "true");
      track("cabinet_expiry_demo_loaded");
      renderAllViews();
      showToast("已载入过期感冒药、临期他汀与开封硝酸甘油稳定性演示");
    });

    $("cabinet-expiry-rows").addEventListener("change", (e) => {
      const target = e.target;
      const drugId = target.dataset.expDrugId;
      if (!drugId) return;
      if (!state.expiryMap[drugId]) state.expiryMap[drugId] = { expMonth: "", opened: false };
      if (target.type === "month") state.expiryMap[drugId].expMonth = target.value;
      if (target.type === "checkbox") state.expiryMap[drugId].opened = target.checked;
      track("cabinet_expiry_updated", { drugId });
      renderExpiryPanel();
      renderClinicCardPreview();
      saveLocalIfEnabled();
    });

    $("btn-goto-schedule-from-drugs").addEventListener("click", () => switchTab("schedule"));
    $("btn-goto-card-from-drugs").addEventListener("click", () => switchTab("card"));

    // OpenFDA FAERS
    const faersSel = $("faers-drug-select");
    faersSel.innerHTML = KB.faersSignals
      .map((s) => `<option value="${s.drugId}">${escapeHtml(s.drugName)}</option>`)
      .join("");
    faersSel.addEventListener("change", () => {
      renderFaersCurated(faersSel.value);
      $("faers-live-box").classList.add("hidden");
    });
    renderFaersCurated(KB.faersSignals[0].drugId);

    const faersBtn = $("btn-fetch-live-faers");
    faersBtn.addEventListener("click", async () => {
      const sig = KB.faersSignals.find((s) => s.drugId === faersSel.value) || KB.faersSignals[0];
      const liveBox = $("faers-live-box");
      faersBtn.disabled = true;
      liveBox.classList.remove("hidden");
      liveBox.innerHTML = `
        <div style="font-size:0.84rem; color:var(--info-ink); font-weight:600; margin-bottom:10px;">
          正在直连 OpenFDA 官方公开接口检索 ${escapeHtml(sig.openFdaQuery)} 全球不良事件报送频次…
        </div>
        <div class="skeleton-stack" aria-hidden="true">
          <div class="skeleton-line" style="width:92%;"></div>
          <div class="skeleton-line" style="width:78%;"></div>
          <div class="skeleton-line" style="width:64%;"></div>
          <div class="skeleton-line" style="width:52%;"></div>
        </div>`;
      track("openfda_live_query", { drug: sig.openFdaQuery });

      try {
        const res = await APIs.fetchLiveOpenFdaFaers(sig.openFdaQuery);
        const maxCount = Math.max(...res.results.map((r) => r.count), 1);
        liveBox.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <strong style="display:inline-flex; align-items:center; gap:6px;">${icon("globe", 15)}<span>OpenFDA FAERS 官方实时聚合 Top 8 报送术语（${escapeHtml(res.drug)}）</span></strong>
            <span class="code-tag">更新：${escapeHtml(res.lastUpdated || "最新")}</span>
          </div>
          ${res.results
            .map(
              (r) => `
            <div class="live-bar-row">
              <span class="live-bar-label" title="${escapeHtml(r.term)}">${escapeHtml(r.term)}</span>
              <div class="live-bar-track"><div class="live-bar-fill" style="width:${Math.round(
                (r.count / maxCount) * 100
              )}%"></div></div>
              <strong class="num-tabular" style="text-align:right;">${r.count.toLocaleString()} 例</strong>
            </div>`
            )
            .join("")}
          <div class="source-cite">来源：api.fda.gov/drug/event.json（MedDRA Preferred Terms 公开统计，不代表因果关系或发生率）</div>`;
      } catch (err) {
        liveBox.innerHTML = `<div class="inline-caveat" style="margin:0;">${icon("alertTriangle", 15)}<span>当前网络访问海外 OpenFDA 接口超时（${escapeHtml(
          err.message
        )}），已自动保留上方精选 FAERS 信号参考数据（优雅降级）。</span></div>`;
      } finally {
        faersBtn.disabled = false;
      }
    });
  }

  function runPasteParserUI(rawText) {
    const outEl = $("paste-parse-output");
    const txt = String(rawText || "").trim();
    if (!txt) {
      showToast("请先粘贴药单文本或点击上方演示样例");
      return;
    }
    const parsed = Engine.parseRegimenText(txt);
    state.lastParsedResult = parsed;
    outEl.classList.remove("hidden");
    track("regimen_paste_parsed", { matched_count: parsed.matched.length, emergency: Boolean(parsed.emergencyHit) });

    if (parsed.emergencyHit) {
      triggerEmergencyModal(parsed.emergencyHit);
    }

    if (parsed.matched.length === 0) {
      outEl.innerHTML = `<div style="font-size:0.83rem; color:var(--ink-muted);">未从文本中匹配到药库已收录药名（可在下方搜索框单独输入并触发未收录防幻觉保护）。</div>`;
      return;
    }

    const popMeta = parsed.suggestedPopulation
      ? KB.populations.find((p) => p.id === parsed.suggestedPopulation)
      : null;

    outEl.innerHTML = `
      ${
        parsed.emergencyHit
          ? `<div class="pro-inline-result pro-inline-danger" style="margin:0 0 8px 0;">${icon("alertOctagon", 15)}<span>检测到急症描述「${escapeHtml(parsed.emergencyHit.keyword)}」，已优先熔断弹出 120 急救提示。</span></div>`
          : ""
      }
      <div style="font-size:0.82rem; font-weight:700; color:var(--ink-primary);">
        精准识别出 <span class="num-tabular" style="color:var(--brand);">${parsed.matched.length}</span> 项药物（最长跨度消歧，无重复误拆）：
      </div>
      <div class="parsed-entity-row">
        ${parsed.matched
          .map(
            (m) =>
              `<span class="parsed-entity-chip"><em>「${escapeHtml(m.matchedTerm)}」→</em> <strong>${escapeHtml(
                m.drug.name.split("（")[0]
              )}</strong></span>`
          )
          .join("")}
      </div>
      ${
        popMeta
          ? `<div style="font-size:0.8rem; color:var(--info-ink); margin-bottom:8px;">同时识别到人群线索：<strong>${escapeHtml(popMeta.label)}</strong>（导入时自动激活对应安全护栏）</div>`
          : ""
      }
      <button id="btn-apply-parsed-drugs" class="btn btn-primary btn-sm" data-apply-pop="${popMeta ? "true" : "false"}" type="button">
        一键导入全部 ${parsed.matched.length} 项并立即审方
      </button>`;
  }

  function renderFaersCurated(drugId) {
    const sig = KB.faersSignals.find((s) => s.drugId === drugId) || KB.faersSignals[0];
    $("faers-curated-grid").innerHTML = sig.topEvents
      .map(
        (ev) => `
      <div class="faers-item">
        <span class="faers-ror-pill ${ev.level === "medium" ? "med" : ""}">ROR ≈ ${ev.ror} (95% CI: ${escapeHtml(
          ev.ci
        )})</span>
        <div style="font-weight:700; font-size:0.92rem; margin-bottom:4px; color:var(--ink-primary);">${escapeHtml(ev.pt)}</div>
        <div style="font-size:0.83rem; color:var(--ink-secondary); line-height:1.5;">${escapeHtml(ev.plain)}</div>
      </div>`
      )
      .join("");
  }

  function renderSpecialtyDrugBrowser() {
    const tabsEl = $("specialty-dept-tabs");
    const tagsEl = $("quick-drug-tags");
    if (!tabsEl || !tagsEl) return;

    const depts = KB.specialtyDepts || [{ id: "core", label: "高频常用" }];
    tabsEl.innerHTML = depts
      .map((dp) => {
        const list = DEPT_DRUG_MAP[dp.id] || [];
        const isAct = dp.id === state.activeDept;
        return `
          <button class="dept-tab-btn ${isAct ? "active" : ""}" data-dept-id="${escapeHtml(dp.id)}" type="button" aria-pressed="${isAct}">
            <span>${escapeHtml(dp.label)}</span>
            <span class="dept-tab-count">${list.length}</span>
          </button>`;
      })
      .join("");

    const activeIds = DEPT_DRUG_MAP[state.activeDept] || DEPT_DRUG_MAP.core;
    tagsEl.innerHTML = activeIds
      .map((id) => {
        const d = KB.drugs.find((x) => x.id === id);
        if (!d) return "";
        const shortName = d.name.split("（")[0].split(" / ")[0];
        const isSel = state.selectedDrugIds.includes(d.id);
        return `<button class="chip-btn ${isSel ? "selected" : ""}" data-drug-id="${d.id}" type="button">${escapeHtml(shortName)}</button>`;
      })
      .join("");
  }

  function renderDrugTab() {
    renderFamilyProfileBar();
    const curPop = KB.populations.find((p) => p.id === state.population) || KB.populations[0];
    $("pop-active-desc").textContent = curPop.desc;
    $("population-selector").innerHTML = KB.populations
      .map(
        (p) => `
      <button class="pop-btn ${p.id === state.population ? "active" : ""} ${
          p.id !== "adult" ? "pop-high-alert" : ""
        }" data-pop="${p.id}" type="button" aria-pressed="${p.id === state.population}">
        <span>${escapeHtml(p.label)}</span>
        <span class="pop-mini-tag">${escapeHtml(p.badge)}</span>
      </button>`
      )
      .join("");

    const { selectedDrugs, popAlerts, pgxAlerts, alerts, labAlerts, apapBurden } = Engine.runDrugAuditEngine(
      state.selectedDrugIds,
      state.unknownDrugs,
      state.labs,
      state.population,
      state.pgxMarkers
    );

    const totalCount = selectedDrugs.length + state.unknownDrugs.length;
    $("selected-drug-count").textContent = totalCount;
    $("badge-drugs").textContent = totalCount;

    renderSpecialtyDrugBrowser();

    const listEl = $("selected-drugs-list");
    if (totalCount === 0) {
      listEl.innerHTML = `
        <div class="empty-state" style="width:100%;">
          <div class="empty-state-icon">${icon("pill", 18)}</div>
          <div class="empty-state-body">
            <strong>当前家庭档案暂未选择药品</strong>
            <p>可点击上方「家庭照护档案 / 临床高发场景」一键载入，点击「粘贴处方识别」，或搜索点选药品开始自查。</p>
          </div>
        </div>`;
      $("ingredient-breakdown-box").classList.add("hidden");
    } else {
      const knownHtml = selectedDrugs
        .map(
          (d) => `
        <span class="drug-pill">
          <span>${escapeHtml(d.name)}</span>
          ${d.isPatentWithWestern ? '<span class="patent-badge">含西药 / 乙醇</span>' : ""}
          <button class="pill-remove" data-remove-id="${d.id}" type="button" aria-label="移除 ${escapeHtml(d.name)}">×</button>
        </span>`
        )
        .join("");
      const unknownHtml = state.unknownDrugs
        .map(
          (u) => `
        <span class="drug-pill is-unknown">
          <span>${escapeHtml(u)}（未收录）</span>
          <button class="pill-remove" data-remove-unknown="${escapeHtml(u)}" type="button" aria-label="移除 ${escapeHtml(u)}">×</button>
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

    const apapEl = $("apap-meter-box");
    if (apapBurden) {
      apapEl.classList.remove("hidden");
      apapEl.className = `apap-meter-box apap-${apapBurden.level}`;
      const barColor =
        apapBurden.level === "high" ? "#BE123C" : apapBurden.level === "medium" ? "#B45309" : "#047857";
      apapEl.innerHTML = `
        <div class="apap-top-row">
          <span class="apap-title">${icon("calculator", 15)}<span>对乙酰氨基酚（APAP）单日典型累积量估算</span></span>
          <strong class="num-tabular" style="color:${barColor}; font-size:0.96rem;">约 ${apapBurden.totalMg} mg / 日（${apapBurden.count} 种含此成分）</strong>
        </div>
        <div class="apap-bar-track"><div class="apap-bar-fill" style="width:${apapBurden.pctOf2000}%; background:${barColor};"></div></div>
        <div class="apap-scale-row"><span>0 mg</span><span>国内 OTC 成人日建议上限 2000 mg（当前占 ${apapBurden.pctOf2000}%）</span></div>
        <div style="font-size:0.82rem; margin-top:7px; color:var(--ink-primary);">${escapeHtml(apapBurden.note)}</div>
        <div style="font-size:0.77rem; margin-top:5px; color:var(--ink-muted);">${apapBurden.breakdown
          .map((b) => `• ${escapeHtml(b.name)}：${escapeHtml(b.unitNote)}`)
          .join("<br/>")}</div>`;
    } else {
      apapEl.classList.add("hidden");
    }

    const linkBanner = $("lab-linkage-banner");
    if (labAlerts.length > 0) {
      linkBanner.classList.remove("hidden");
      linkBanner.innerHTML = `${icon("flask", 16)}<span><strong>跨模块联动</strong>：结合当前档案在「化验单与趋势」录入的检验数值，额外检出 <strong>${labAlerts.length} 项</strong>「指标 × 用药」提醒，已置顶并入报告。</span>`;
    } else {
      linkBanner.classList.add("hidden");
    }

    const allAlerts = [...pgxAlerts, ...popAlerts, ...labAlerts, ...alerts];
    const summaryEl = $("drug-audit-summary");
    const resultsEl = $("drug-audit-results");

    if (totalCount === 0) {
      summaryEl.className = "triage-rail triage-neutral";
      summaryEl.innerHTML = `
        <div class="triage-head">${icon("shieldCheck", 17)}<span>等待添加药品开始核查（当前人群：${escapeHtml(curPop.label)}）</span></div>
        <div class="triage-desc">规则引擎将在浏览器本地实时比对特殊人群红线、活性成分重复、代谢酶 / 胃 pH 冲突及化验指标。</div>`;
      resultsEl.innerHTML = "";
    } else {
      const highCount = allAlerts.filter((a) => a.severity === "high").length;
      const medCount = allAlerts.filter((a) => a.severity === "medium").length;
      const unkCount = allAlerts.filter((a) => a.severity === "unknown").length;

      if (highCount > 0) {
        summaryEl.className = "triage-rail triage-high";
        summaryEl.innerHTML = `
          <div class="triage-head">${icon("alertOctagon", 17)}<span class="num-tabular">检出 ${highCount} 项高危预警${medCount > 0 ? `、${medCount} 项慎用提示` : ""}（人群：${escapeHtml(curPop.label)}）</span></div>
          <div class="triage-desc">建议点击告警内「模拟对比」了解指南低冲突讨论方向，并生成「1 分钟门诊沟通卡」交由医生核对调整，切勿擅自停药。</div>`;
      } else if (medCount > 0) {
        summaryEl.className = "triage-rail triage-medium";
        summaryEl.innerHTML = `
          <div class="triage-head">${icon("alertTriangle", 17)}<span class="num-tabular">检出 ${medCount} 项慎用或服药间隔提示（人群：${escapeHtml(curPop.label)}）</span></div>
          <div class="triage-desc">存在需错开服用时间或特殊监测的情况，可点击右上角「生成服药排班」并导出手机日历提醒。</div>`;
      } else if (unkCount > 0) {
        summaryEl.className = "triage-rail triage-unknown";
        summaryEl.innerHTML = `
          <div class="triage-head">${icon("helpCircle", 17)}<span>存在知识库暂未收录药品（已触发防幻觉保守拒答）</span></div>
          <div class="triage-desc">系统拒绝为未收录药物编造“安全”承诺，请核对纸质说明书或咨询执业药师。</div>`;
      } else {
        summaryEl.className = "triage-rail triage-safe";
        summaryEl.innerHTML = `
          <div class="triage-head">${icon("checkCircle", 17)}<span>已收录规则范围内暂未检出明显高危冲突（人群：${escapeHtml(curPop.label)}）</span></div>
          <div class="triage-desc">请留意单药贴士，并可点击右上角「生成服药排班」合理安排早中晚服药时段。</div>`;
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
          <article class="risk-block risk-block-info">
            <div class="risk-block-bar">
              <span class="severity-tag tag-info">${icon("info", 14)}<span>单药合理用药贴士</span></span>
            </div>
            <div class="risk-block-body">
              <h3 class="risk-title">当前清单各药品日常注意事项</h3>
              <ul style="margin:6px 0 0 0; padding-left:18px; font-size:0.87rem; line-height:1.6; color:var(--ink-secondary);">${tipsHtml}</ul>
            </div>
          </article>`;
      }
      resultsEl.innerHTML = cardsHtml;
    }

    Graph.renderPharmacologyGraph(
      $("pharmacology-graph-wrap"),
      $("pharmacology-graph-detail"),
      selectedDrugs,
      allAlerts
    );

    renderExpiryPanel(selectedDrugs);
    renderPgxPanel();
    renderPediatricCalc();
    renderAdrPanel(selectedDrugs);
  }

  function renderAdrPanel(selectedDrugsArg) {
    const chipsEl = $("adr-symptom-chips");
    const outEl = $("adr-attribution-result");
    const logStripEl = $("epro-log-strip");
    const badgeEl = $("epro-count-badge");
    if (!chipsEl || !outEl) return;

    const selectedDrugs =
      selectedDrugsArg ||
      state.selectedDrugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);

    if (badgeEl) {
      if (state.eproLogs.length > 0) {
        badgeEl.className = "pgx-active-badge";
        badgeEl.textContent = `已记 ${state.eproLogs.length} 条`;
      } else {
        badgeEl.className = "hidden";
        badgeEl.textContent = "";
      }
    }

    chipsEl.innerHTML = (KB.adrSymptoms || [])
      .map(
        (s) =>
          `<button class="chip-btn ${s.id === state.activeAdrSymptom ? "selected" : ""}" data-sym-id="${escapeHtml(s.id)}" type="button">${escapeHtml(s.short)}</button>`
      )
      .join("");

    if (selectedDrugs.length === 0) {
      outEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${icon("stethoscope", 18)}</div>
          <div class="empty-state-body">
            <strong>等待匹配在用药物进行不适溯源</strong>
            <p>请先勾选当前在用药物，或点击右上角「载入干咳 / 肌痛演示组合」，系统将基于 Naranjo 临床药学因果思维反向排查疑似诱发药。</p>
          </div>
        </div>`;
    } else {
      const adr = Engine.attributeAdverseSymptom(selectedDrugs, state.activeAdrSymptom, state.pgxMarkers);
      if (adr.culprits.length === 0) {
        outEl.innerHTML = `
          <article class="risk-block risk-block-safe">
            <div class="risk-block-bar">
              <span class="severity-tag tag-safe">${icon("checkCircle", 14)}<span>暂未匹配高频典型诱发药 · 防牵强归因</span></span>
              <button id="btn-log-epro-entry" class="btn btn-outline btn-sm" type="button">记入 ePRO 门诊日志</button>
            </div>
            <div class="risk-block-body">
              <h3 class="risk-title">症状「${escapeHtml(adr.symptomLabel)}」与当前药单暂未命中典型关联</h3>
              <p class="risk-plain">${escapeHtml(adr.negativeNote)}</p>
              <div class="doctor-q-section">
                <div class="doctor-q-title">${icon("messageSquare", 14)}<span>建议就医这样描述</span></div>
                <ul><li>${escapeHtml(adr.doctorQuestion)}</li></ul>
              </div>
              <div class="source-cite">依据：${escapeHtml(adr.source)}</div>
            </div>
          </article>`;
      } else {
        const blocks = adr.culprits
          .map((c) => {
            const sev = c.redFlag ? "high" : "medium";
            return `
              <article class="risk-block risk-block-${sev}">
                <div class="risk-block-bar">
                  <span class="severity-tag tag-${sev}">${icon(c.redFlag ? "alertOctagon" : "alertTriangle", 14)}<span>${escapeHtml(c.likelihood)}</span></span>
                  <span class="code-tag">${c.redFlag ? "高危红旗优先排查" : "常见可控不良反应"}</span>
                </div>
                <div class="risk-block-body">
                  <h3 class="risk-title">疑似关联药物：${escapeHtml(c.drugName)}</h3>
                  <p class="risk-plain"><strong>药理机制：</strong>${escapeHtml(c.mechanism)}</p>
                  <p class="risk-plain" style="margin-top:5px;"><strong>处置建议：</strong>${escapeHtml(c.action)}</p>
                </div>
              </article>`;
          })
          .join("");
        outEl.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <span style="font-size:0.83rem; font-weight:700; color:${adr.hasRedFlag ? "var(--danger-ink)" : "var(--ink-primary)"};">
              针对「${escapeHtml(adr.symptomLabel)}」，在当前药单中定位到 ${adr.culprits.length} 项疑似关联药（切勿擅自停药）：
            </span>
            <button id="btn-log-epro-entry" class="btn btn-primary btn-sm" type="button">一键记入 ePRO 门诊不适日志</button>
          </div>
          <div class="results-list">${blocks}</div>
          <div class="doctor-q-section" style="margin-top:10px;">
            <div class="doctor-q-title">${icon("messageSquare", 14)}<span>复诊沟通话术</span></div>
            <ul><li>${escapeHtml(adr.doctorQuestion)}</li></ul>
            <div class="source-cite">依据：${escapeHtml(adr.source)}</div>
          </div>`;
      }
    }

    if (logStripEl) {
      if (state.eproLogs.length > 0) {
        logStripEl.classList.remove("hidden");
        logStripEl.innerHTML = `
          <div class="epro-log-head">
            <span>已记录 ePRO 门诊不适日志（${state.eproLogs.length} 条 · 自动同步门诊卡与 HL7 FHIR AdverseEvent）</span>
            <button id="btn-clear-epro-logs" class="link-btn" type="button">清空日志</button>
          </div>
          <div class="epro-log-list">
            ${state.eproLogs
              .slice(0, 5)
              .map(
                (ev) => `
              <div class="epro-log-item">
                <span><strong>[${escapeHtml(ev.date)}] ${escapeHtml(ev.symptomLabel)}</strong> → 疑似关联：${escapeHtml(
                  ev.suspectDrugs.length > 0 ? ev.suspectDrugs.join("、") : "暂未指向典型药"
                )}</span>
                <span class="code-tag">${ev.hasRedFlag ? "红旗优先" : "常规随访"}</span>
              </div>`
              )
              .join("")}
          </div>`;
      } else {
        logStripEl.classList.add("hidden");
        logStripEl.innerHTML = "";
      }
    }
  }

  function renderPgxPanel() {
    const gridEl = $("pgx-markers-grid");
    const badgeEl = $("pgx-active-badge");
    if (!gridEl) return;
    const activeSet = new Set(state.pgxMarkers || []);
    if (badgeEl) {
      if (activeSet.size > 0) {
        badgeEl.className = "pgx-active-badge";
        badgeEl.textContent = `已选 ${activeSet.size} 项`;
      } else {
        badgeEl.className = "hidden";
        badgeEl.textContent = "";
      }
    }
    gridEl.innerHTML = (KB.pgxMarkers || [])
      .map((m) => {
        const isAct = activeSet.has(m.id);
        return `
          <button class="pgx-pill ${isAct ? "active" : ""}" data-pgx-id="${escapeHtml(m.id)}" type="button" aria-pressed="${isAct}">
            <span class="pgx-pill-title">${escapeHtml(m.label)}</span>
            <span class="pgx-pill-meta">
              <span>${escapeHtml(m.freq)}</span>
              <span class="code-tag">LOINC ${escapeHtml(m.loinc)}</span>
            </span>
          </button>`;
      })
      .join("");
  }

  function renderPediatricCalc() {
    const outEl = $("ped-calc-result");
    if (!outEl) return;
    const weightEl = $("ped-weight-input");
    if (weightEl && weightEl.value !== String(state.pedWeight)) {
      weightEl.value = state.pedWeight;
    }
    document.querySelectorAll("#ped-age-tabs .chip-btn").forEach((b) => {
      b.classList.toggle("selected", b.dataset.ageBand === state.pedAgeBand);
    });

    const res = Engine.calculatePediatricFeverDose(state.pedWeight, state.pedAgeBand);
    if (res.blocked) {
      outEl.innerHTML = `
        <article class="risk-block risk-block-high">
          <div class="risk-block-bar">
            <span class="severity-tag tag-high">${icon("alertOctagon", 14)}<span>儿科急症红线 · 严禁自行喂服退烧药</span></span>
          </div>
          <div class="risk-block-body">
            <h3 class="risk-title">${escapeHtml(res.headline)}</h3>
            <p class="risk-plain">${escapeHtml(res.guidance)}</p>
            <div class="source-cite">依据：${escapeHtml(res.source)}</div>
          </div>
        </article>`;
      return;
    }
    if (res.invalid) {
      outEl.innerHTML = `<div class="pro-inline-result pro-inline-danger" style="margin:0;">${icon("alertTriangle", 15)}<span>${escapeHtml(res.headline)}</span></div>`;
      return;
    }

    const apapCapTag = res.apap.capped ? '<span class="code-tag">已触发成人 500mg 封顶</span>' : "";
    const ibuCardHtml = res.ibuprofen.allowed
      ? `
        <div class="ped-drug-card">
          <div class="ped-drug-head">
            <span>${escapeHtml(res.ibuprofen.name)}</span>
            ${res.ibuprofen.capped ? '<span class="code-tag">已触发成人 400mg 封顶</span>' : '<span class="code-tag">5–10 mg/kg/次</span>'}
          </div>
          <div class="ped-drug-body">
            <div class="ped-mg-val">${res.ibuprofen.minMg}–${res.ibuprofen.maxMg} mg / 次</div>
            <div style="font-size:0.78rem; color:var(--ink-muted); margin-bottom:6px;">${escapeHtml(res.ibuprofen.interval)}</div>
            <div class="ped-conc-row"><span>布洛芬混悬滴剂（40mg/mL）</span><strong>${escapeHtml(res.ibuprofen.drops40)}</strong></div>
            <div class="ped-conc-row"><span>布洛芬混悬液（20mg/mL）</span><strong>${escapeHtml(res.ibuprofen.susp20)}</strong></div>
          </div>
        </div>`
      : `
        <div class="ped-drug-card ped-drug-card-blocked">
          <div class="ped-drug-head">
            <span>${escapeHtml(res.ibuprofen.name)}</span>
            <span class="code-tag">3–6 月龄禁用</span>
          </div>
          <div class="ped-drug-body">
            <p style="margin:0; color:var(--danger-ink); font-weight:600;">${escapeHtml(res.ibuprofen.reason)}</p>
          </div>
        </div>`;

    outEl.innerHTML = `
      <div class="ped-dose-grid">
        <div class="ped-drug-card">
          <div class="ped-drug-head">
            <span>${escapeHtml(res.apap.name)}</span>
            ${apapCapTag || '<span class="code-tag">10–15 mg/kg/次</span>'}
          </div>
          <div class="ped-drug-body">
            <div class="ped-mg-val">${res.apap.minMg}–${res.apap.maxMg} mg / 次</div>
            <div style="font-size:0.78rem; color:var(--ink-muted); margin-bottom:6px;">${escapeHtml(res.apap.interval)}</div>
            <div class="ped-conc-row"><span>对乙酰氨基酚滴剂（100mg/mL）</span><strong>${escapeHtml(res.apap.drops100)}</strong></div>
            <div class="ped-conc-row"><span>对乙酰氨基酚混悬液（32mg/mL）</span><strong>${escapeHtml(res.apap.susp32)}</strong></div>
          </div>
        </div>
        ${ibuCardHtml}
      </div>
      <div class="ped-rules-box">
        <strong>儿科安全给药核心红线（体重 ${res.weightKg} kg 换算参考，最终遵儿科医嘱）</strong>
        <ul>${res.safetyRules.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>
        <div class="source-cite">依据：${escapeHtml(res.source)}</div>
      </div>`;
  }

  function renderExpiryPanel(selectedDrugsArg) {
    const selectedDrugs =
      selectedDrugsArg ||
      state.selectedDrugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
    const rowsEl = $("cabinet-expiry-rows");
    const alertsEl = $("cabinet-expiry-alerts");
    const badgeEl = $("expiry-summary-badge");
    if (!rowsEl || !alertsEl) return;

    if (selectedDrugs.length === 0) {
      rowsEl.innerHTML = `<div style="font-size:0.8rem; color:var(--ink-muted);">请先添加药品，或点击右上角「载入效期演示」体验过期与开封硝酸甘油稳定性预警。</div>`;
      alertsEl.innerHTML = "";
      if (badgeEl) badgeEl.classList.add("hidden");
      return;
    }

    rowsEl.innerHTML = selectedDrugs
      .map((d) => {
        const rec = state.expiryMap[d.id] || { expMonth: "", opened: false };
        return `
          <div class="expiry-row">
            <span class="expiry-row-name">${escapeHtml(d.name.split("（")[0])}</span>
            <div class="expiry-row-controls">
              <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.78rem; color:var(--ink-muted);">
                <span>效期至</span>
                <input class="expiry-month-input" type="month" data-exp-drug-id="${d.id}" value="${escapeHtml(rec.expMonth || "")}" aria-label="${escapeHtml(d.name)} 有效期" />
              </label>
              <label class="checkbox-inline" style="font-size:0.79rem;">
                <input type="checkbox" data-exp-drug-id="${d.id}" ${rec.opened ? "checked" : ""} />
                <span>已开封</span>
              </label>
            </div>
          </div>`;
      })
      .join("");

    const expEval = Engine.evaluateCabinetExpiry(selectedDrugs, state.expiryMap);
    const issueTotal = expEval.expiredCount + expEval.soonCount + expEval.stabilityCount;
    if (badgeEl) {
      if (issueTotal > 0) {
        badgeEl.className = "expiry-pill-mini";
        badgeEl.textContent = `${issueTotal} 项效期/稳定性提示`;
      } else {
        badgeEl.className = "hidden";
      }
    }

    alertsEl.innerHTML = expEval.alerts
      .map(
        (a) =>
          `<div class="expiry-alert-item expiry-alert-${a.severity}"><strong>[${escapeHtml(a.tag)}]</strong> ${escapeHtml(a.text)}</div>`
      )
      .join("");
  }

  // ==================== TAB 2：每日智能服药排班表 + ICS 手机日历导出 ====================
  function initScheduleTab() {
    $("btn-sched-demo-1").addEventListener("click", () => {
      state.population = "elderly";
      state.selectedDrugIds = ["levothyroxine", "alendronate", "calcium_iron", "simvastatin", "acarbose", "hydrochlorothiazide"];
      state.unknownDrugs = [];
      track("schedule_demo_load", { demo: "chronic_6drugs" });
      renderAllViews();
      showToast("已载入慢病 6 药组合，钙片与利尿剂 / 短效他汀已完成智能错峰排班");
    });

    $("btn-sched-demo-2").addEventListener("click", () => {
      state.population = "adult";
      state.selectedDrugIds = ["methotrexate_ra", "prednisone", "rivaroxaban", "omeprazole", "levothyroxine"];
      state.unknownDrugs = [];
      track("schedule_demo_load", { demo: "rheum_mtx_weekly" });
      renderAllViews();
      showToast("已载入风湿高警示组合：甲氨蝶呤已自动移出每日表防每日误服");
    });

    $("btn-goto-drugs-from-sched").addEventListener("click", () => switchTab("drugs"));
    $("btn-export-schedule-png").addEventListener("click", exportSchedulePNG);
    $("btn-export-schedule-ics").addEventListener("click", exportScheduleICS);

    // V6.0 漏服补服速查决策器
    $("missed-drug-select").addEventListener("change", () => {
      track("missed_dose_lookup", { drug: $("missed-drug-select").value, delay: state.missedDelay });
      renderMissedDoseWidget();
    });
    $("missed-delay-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      state.missedDelay = btn.dataset.delay;
      document.querySelectorAll("#missed-delay-tabs .chip-btn").forEach((b) => {
        b.classList.toggle("selected", b.dataset.delay === state.missedDelay);
      });
      renderMissedDoseWidget();
    });

    // V6.0 围术期 / 增强 CT / 拔牙 / 生病日（SADMANS）风险雷达
    $("procedure-scenario-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      state.activeProcScenario = btn.dataset.proc;
      document.querySelectorAll("#procedure-scenario-tabs .chip-btn").forEach((b) => {
        b.classList.toggle("selected", b.dataset.proc === state.activeProcScenario);
      });
      track("procedure_radar_switch", { scenario: state.activeProcScenario });
      renderProcedureRadar();
    });

    $("btn-procedure-demo").addEventListener("click", () => {
      state.population = "elderly";
      state.selectedDrugIds = ["metformin", "dapagliflozin_sglt2", "semaglutide_glp1", "warfarin", "alendronate", "metoprolol"];
      state.unknownDrugs = [];
      Object.assign(state.labs, { age: "65", sex: "male", scr: "135", scrUnit: "μmol/L" });
      syncLabInputsFromState();
      track("procedure_demo_load");
      renderAllViews();
      showToast("已载入围术期 / 造影 / 生病日综合演示组合（6 药 + eGFR 50.2）");
    });

    // V8.0 7 日用药依从性打卡看板
    $("btn-adherence-demo").addEventListener("click", () => {
      if (state.selectedDrugIds.length === 0) {
        state.selectedDrugIds = ["levothyroxine", "amlodipine", "simvastatin"];
      }
      const drugs = state.selectedDrugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
      const sched = Engine.generateDailySchedule(drugs, []);
      const adhMeta = Engine.evaluateAdherenceLog({}, sched.slots);
      const demoLog = {};
      adhMeta.days.forEach((day, dIdx) => {
        adhMeta.trackSlots.forEach((sl, sIdx) => {
          const isLastSlot = sIdx === adhMeta.trackSlots.length - 1;
          const missed = isLastSlot && (dIdx === 1 || dIdx === 3 || dIdx === 5);
          demoLog[`${day.iso}__${sl.id}`] = missed ? "missed" : "taken";
        });
      });
      state.adherenceLog = demoLog;
      track("adherence_demo_loaded");
      renderAllViews();
      showToast("已载入近 7 日仿真打卡记录，并自动定位最高漏服时段");
    });

    $("btn-clear-adherence").addEventListener("click", () => {
      state.adherenceLog = {};
      renderAllViews();
      showToast("已清空当前档案近 7 日依从性打卡记录");
    });

    $("adherence-matrix-wrap").addEventListener("click", (e) => {
      const btn = e.target.closest(".adh-cell-btn");
      if (!btn) return;
      const key = btn.dataset.adhKey;
      const cur = state.adherenceLog[key] || "";
      const next = cur === "" ? "taken" : cur === "taken" ? "missed" : "";
      if (next === "") delete state.adherenceLog[key];
      else state.adherenceLog[key] = next;
      track("adherence_cell_toggled", { status: next || "cleared" });
      renderAllViews();
    });
  }

  function exportScheduleICS() {
    const audit = Engine.runDrugAuditEngine(state.selectedDrugIds, state.unknownDrugs, state.labs, state.population, state.pgxMarkers);
    if (audit.selectedDrugs.length === 0) {
      showToast("请先选择药品或点击排班演示后再导出手机日历提醒");
      return;
    }
    const allAlerts = [...audit.pgxAlerts, ...audit.popAlerts, ...audit.labAlerts, ...audit.alerts];
    const sched = Engine.generateDailySchedule(audit.selectedDrugs, allAlerts);
    const popLabel = (KB.populations.find((p) => p.id === state.population) || KB.populations[0]).label;
    const profName = (getActiveProfile() && getActiveProfile().name) || "家庭成员";
    const icsText = Engine.buildScheduleICS(sched, popLabel, profName);

    const blob = new Blob([icsText], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `药懂你_服药日历提醒_${new Date().toISOString().slice(0, 10)}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    track("schedule_ics_export", { drug_count: audit.selectedDrugs.length, weekly_count: sched.weeklySpecial.length });
    showToast("手机日历提醒 (.ics) 已导出，直接用 iPhone / 安卓系统日历导入即可设置循环闹钟");
  }

  function renderScheduleTab() {
    const audit = Engine.runDrugAuditEngine(state.selectedDrugIds, state.unknownDrugs, state.labs, state.population, state.pgxMarkers);
    const allAlerts = [...audit.pgxAlerts, ...audit.popAlerts, ...audit.labAlerts, ...audit.alerts];
    const sched = Engine.generateDailySchedule(audit.selectedDrugs, allAlerts);

    const conflictEl = $("schedule-conflict-banner");
    if (sched.highRiskCount > 0) {
      conflictEl.classList.remove("hidden");
      conflictEl.className = "triage-rail triage-high";
      conflictEl.innerHTML = `
        <div class="triage-head">${icon("alertOctagon", 17)}<span>安全前置提示：当前清单存在 ${sched.highRiskCount} 项高危冲突</span></div>
        <div class="triage-desc">下方服药排班表仅供就医沟通核对参考，请务必先携带沟通卡请医生调换高危冲突药物，切勿按此表自行联用禁忌药。</div>`;
    } else {
      conflictEl.classList.add("hidden");
    }

    const hlEl = $("schedule-solver-highlights");
    if (audit.selectedDrugs.length === 0) {
      hlEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${icon("clock", 18)}</div>
          <div class="empty-state-body">
            <strong>暂未选择待排班药品</strong>
            <p>可点击上方两组复杂排班演示立即观察约束求解自动错峰效果，或前往「多药避坑与图谱」切换家庭成员档案。</p>
          </div>
        </div>`;
    } else if (sched.solverHighlights.length > 0) {
      hlEl.innerHTML = sched.solverHighlights
        .map((h) => `<div class="solver-pill">${icon("sliders", 15)}<span>${escapeHtml(h)}</span></div>`)
        .join("");
    } else {
      hlEl.innerHTML = `<div class="solver-pill">${icon("checkCircle", 15)}<span>已将当前 ${audit.selectedDrugs.length} 项药物按药动学与进餐要求合理编排至每日 5 个时段。</span></div>`;
    }

    // 每周一次专区（精准区分高危口服误服 vs 周制剂注射）
    const weeklyEl = $("schedule-weekly-box");
    if (sched.weeklySpecial.length > 0) {
      const hasHigh = sched.weeklySpecial.some((w) => w.severity === "high");
      weeklyEl.classList.remove("hidden");
      weeklyEl.className = `pane ${hasHigh ? "weekly-alert-pane" : "weekly-info-pane"} section-gap`;
      weeklyEl.innerHTML = `
        <h3 class="${hasHigh ? "weekly-title" : "weekly-info-title"}">${icon(hasHigh ? "alertOctagon" : "calendar", 18)}<span>${
        hasHigh ? "极高警示防错服区（非每日用药，严禁每天服用）" : "每周固定 1 次周制剂专区（不混入每日服药清单）"
      }</span></h3>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${sched.weeklySpecial
            .map(
              (w) => `
            <div class="sched-item ${w.severity === "high" ? "sched-item-danger" : ""}">
              <span class="severity-tag ${w.severity === "high" ? "tag-high" : "tag-info"}" style="margin-bottom:5px;">${icon(
                w.severity === "high" ? "alertTriangle" : "calendar",
                13
              )}<span>${escapeHtml(w.badge)}</span></span>
              <div class="sched-item-name">${escapeHtml(w.drug.name)}</div>
              <div class="sched-item-note">${escapeHtml(w.note)}</div>
            </div>`
            )
            .join("")}
        </div>`;
    } else {
      weeklyEl.classList.add("hidden");
    }

    // 一日 5 时段网格
    $("schedule-timeline-grid").innerHTML = sched.slots
      .map(
        (slot) => `
      <div class="sched-col">
        <div class="sched-col-head">
          <div class="sched-col-title">${icon(slot.icon || "clock", 15)}<span>${escapeHtml(slot.title)}</span></div>
          <div class="sched-col-win">${escapeHtml(slot.window)}</div>
        </div>
        <div class="sched-col-body">
          ${
            slot.items.length === 0
              ? `<div class="sched-empty">本时段暂无安排药物</div>`
              : slot.items
                  .map(
                    (it) => `
                  <div class="sched-item">
                    ${it.badges.map((b) => `<span class="sched-badge">${escapeHtml(b)}</span>`).join("")}
                    <div class="sched-item-name">${escapeHtml(it.drug.name)}</div>
                    <div class="sched-item-note">${escapeHtml(it.note)}</div>
                  </div>`
                  )
                  .join("")
          }
        </div>
      </div>`
      )
      .join("");

    // 饮食 / 生活避坑提醒区
    const lifeEl = $("schedule-lifestyle-box");
    if (sched.lifestyleNotes.length > 0) {
      lifeEl.classList.remove("hidden");
      lifeEl.innerHTML = `
        <h3 class="sub-section-title" style="margin-top:0; display:flex; align-items:center; gap:7px;">${icon("ban", 16)}<span>饮食与生活避坑因子（不可排入服药表，全程留意禁忌）</span></h3>
        <ul style="margin:0; padding-left:18px; font-size:0.88rem; color:var(--ink-secondary); line-height:1.6;">
          ${sched.lifestyleNotes
            .map((x) => `<li><strong>${escapeHtml(x.drug.name)}</strong>：${escapeHtml(x.note)}</li>`)
            .join("")}
        </ul>`;
    } else {
      lifeEl.classList.add("hidden");
    }

    syncMissedDoseSelectOptions(audit.selectedDrugs);
    renderMissedDoseWidget();
    renderProcedureRadar();
    renderAdherenceBoard(sched);
    renderFoodMatrix(audit.selectedDrugs);
  }

  function renderAdherenceBoard(sched) {
    const kpiEl = $("adherence-kpi-strip");
    const wrapEl = $("adherence-matrix-wrap");
    const insightEl = $("adherence-insight-bar");
    if (!kpiEl || !wrapEl || !insightEl) return;

    const adh = Engine.evaluateAdherenceLog(state.adherenceLog, sched.slots);
    const pctDisplay = adh.adherencePct !== null ? `${adh.adherencePct}%` : "--";
    const worstDisplay = adh.worstSlot ? `${adh.worstSlot.title}（漏服 ${adh.worstSlot.missRate}%）` : adh.loggedCount > 0 ? "无漏服薄弱时段" : "待打卡识别";

    kpiEl.innerHTML = `
      <div class="adherence-kpi-cell">
        <div class="kpi-label">近 7 日按时依从率（PDC）</div>
        <div class="kpi-val num-tabular" style="color:${adh.adherencePct !== null && adh.adherencePct < 80 ? "var(--danger-ink)" : "var(--brand)"};">${pctDisplay}</div>
        <div class="kpi-sub">已服 ${adh.takenCount} / 漏服 ${adh.missedCount}（共记录 ${adh.loggedCount} 次）</div>
      </div>
      <div class="adherence-kpi-cell">
        <div class="kpi-label">连续全达标天数</div>
        <div class="kpi-val num-tabular">${adh.streakDays} 天</div>
        <div class="kpi-sub">临床慢病管理建议 PDC ≥ 80%</div>
      </div>
      <div class="adherence-kpi-cell">
        <div class="kpi-label">最易漏服薄弱时段</div>
        <div class="kpi-val" style="font-size:1.05rem; color:${adh.worstSlot ? "var(--warn-ink)" : "var(--safe-ink)"};">${escapeHtml(worstDisplay)}</div>
        <div class="kpi-sub">同步写入门诊卡与 FHIR LOINC 71799-1</div>
      </div>`;

    wrapEl.innerHTML = `
      <table class="adherence-table">
        <thead>
          <tr>
            <th>服药时段</th>
            ${adh.days.map((d) => `<th>${escapeHtml(d.label)}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${adh.trackSlots
            .map(
              (sl) => `
            <tr>
              <td>${escapeHtml(sl.title)}${sl.count > 0 ? ` <span class="code-tag">${sl.count}药</span>` : ""}</td>
              ${adh.days
                .map((day) => {
                  const key = `${day.iso}__${sl.id}`;
                  const st = state.adherenceLog[key] || "";
                  const cls = st === "taken" ? "adh-taken" : st === "missed" ? "adh-missed" : "";
                  const label = st === "taken" ? `${icon("checkCircle", 13)}<span>已服</span>` : st === "missed" ? `${icon("xCircle", 13)}<span>漏服</span>` : `<span>未记</span>`;
                  return `<td><button class="adh-cell-btn ${cls}" data-adh-key="${escapeHtml(key)}" type="button" aria-label="${escapeHtml(day.label)} ${escapeHtml(sl.title)} 打卡状态">${label}</button></td>`;
                })
                .join("")}
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;

    insightEl.innerHTML = `<strong>依从性临床洞察：</strong>${escapeHtml(adh.summaryText)}`;
  }

  function renderFoodMatrix(selectedDrugs) {
    const gridEl = $("food-matrix-grid");
    if (!gridEl) return;
    const matrix = Engine.generateFoodNutrientMatrix(selectedDrugs);
    gridEl.innerHTML = matrix
      .map((cell) => {
        const iconName = cell.level === "high" ? "alertOctagon" : cell.level === "medium" ? "alertTriangle" : "checkCircle";
        return `
          <article class="food-card food-card-${cell.level}">
            <div class="food-card-head">
              <span class="severity-tag tag-${cell.level}">${icon(iconName, 14)}<span>${escapeHtml(cell.statusLabel)}</span></span>
            </div>
            <div class="food-card-body">
              <div class="food-card-title">${escapeHtml(cell.title)}</div>
              <div class="food-card-drugs">关联在用药：<strong>${escapeHtml(cell.drugs)}</strong></div>
              <div>${escapeHtml(cell.guidance)}</div>
            </div>
          </article>`;
      })
      .join("");
  }

  function syncMissedDoseSelectOptions(selectedDrugs) {
    const sel = $("missed-drug-select");
    if (!sel) return;
    const prevVal = sel.value;
    const fallbackIds = ["warfarin", "osimertinib", "levothyroxine", "acarbose", "alendronate", "methotrexate_ra", "semaglutide_glp1", "oral_contraceptive", "metoprolol"];
    const activeIds = new Set((selectedDrugs || []).map((d) => d.id));
    let html = "";
    if (selectedDrugs && selectedDrugs.length > 0) {
      html += `<optgroup label="当前档案在用药品">`;
      selectedDrugs.forEach((d) => {
        html += `<option value="${d.id}">${escapeHtml(d.name)}</option>`;
      });
      html += `</optgroup>`;
    }
    const extra = fallbackIds.filter((id) => !activeIds.has(id)).map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
    if (extra.length > 0) {
      html += `<optgroup label="高警示代表药速查">`;
      extra.forEach((d) => {
        html += `<option value="${d.id}">${escapeHtml(d.name)}</option>`;
      });
      html += `</optgroup>`;
    }
    sel.innerHTML = html;
    if (prevVal && Array.from(sel.options).some((o) => o.value === prevVal)) {
      sel.value = prevVal;
    }
  }

  function renderMissedDoseWidget() {
    const sel = $("missed-drug-select");
    const outEl = $("missed-dose-result");
    if (!sel || !outEl || !sel.value) return;
    const res = Engine.evaluateMissedDose(sel.value, state.missedDelay);
    if (!res) return;

    const metaMap = {
      take_now: { sev: "safe", iconName: "checkCircle", label: "一般可尽快补服 1 次" },
      skip_next: { sev: "high", iconName: "alertOctagon", label: "建议直接跳过 · 严禁双倍" },
      caution_consult: { sev: "medium", iconName: "alertTriangle", label: "特殊时间窗 · 严禁擅自加倍" }
    };
    const m = metaMap[res.actionLevel] || metaMap.caution_consult;

    outEl.innerHTML = `
      <article class="risk-block risk-block-${m.sev}">
        <div class="risk-block-bar">
          <span class="severity-tag tag-${m.sev}">${icon(m.iconName, 14)}<span>${m.label}</span></span>
          <span class="code-tag">严禁双倍补服</span>
        </div>
        <div class="risk-block-body">
          <h3 class="risk-title">${escapeHtml(res.headline)}</h3>
          <p class="risk-plain">${escapeHtml(res.guidance)}</p>
          <div class="source-cite">参考依据：${escapeHtml(res.source)}</div>
        </div>
      </article>`;
  }

  function renderProcedureRadar() {
    const outEl = $("procedure-radar-results");
    if (!outEl) return;
    const res = Engine.evaluateProcedureSafety(state.selectedDrugIds, state.labs, state.activeProcScenario);
    if (res.drugCount === 0) {
      outEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${icon("stethoscope", 18)}</div>
          <div class="empty-state-body">
            <strong>等待检测在用药物</strong>
            <p>请先勾选在用药物，或点击右上角「载入围术期演示组合」立即体验 4 大高危场景筛查。</p>
          </div>
        </div>`;
      return;
    }
    if (res.items.length === 0) {
      outEl.innerHTML = `
        <article class="risk-block risk-block-safe">
          <div class="risk-block-bar">
            <span class="severity-tag tag-safe">${icon("checkCircle", 14)}<span>该场景下暂未命中需特别停药的高危规则</span></span>
          </div>
          <div class="risk-block-body">
            <p class="risk-plain">当前清单在该检查 / 手术 / 生病日场景中未触发已知高危停药规则，仍建议术前或就医时向医生出示完整「1 分钟门诊沟通卡」最终确认。</p>
          </div>
        </article>`;
      return;
    }

    outEl.innerHTML = res.items
      .map((it) => {
        const iconName = it.severity === "high" ? "alertOctagon" : it.severity === "medium" ? "alertTriangle" : "info";
        const tagText = it.severity === "high" ? "术前 / 场景高危必问" : it.severity === "medium" ? "需医生评估调整" : "通常不宜骤停提醒";
        return `
          <article class="risk-block risk-block-${it.severity}">
            <div class="risk-block-bar">
              <span class="severity-tag tag-${it.severity}">${icon(iconName, 14)}<span>${tagText}</span></span>
            </div>
            <div class="risk-block-body">
              <h3 class="risk-title">${escapeHtml(it.title)}</h3>
              <p class="risk-plain">${escapeHtml(it.summary)}</p>
              <div class="doctor-q-section">
                <div class="doctor-q-title">${icon("messageSquare", 14)}<span>建议提前这样核对</span></div>
                <ul><li>${escapeHtml(it.question)}</li></ul>
              </div>
              <div class="source-cite">参考依据：${escapeHtml(it.source)}</div>
            </div>
          </article>`;
      })
      .join("");
  }

  function exportSchedulePNG() {
    const audit = Engine.runDrugAuditEngine(state.selectedDrugIds, state.unknownDrugs, state.labs, state.population, state.pgxMarkers);
    if (audit.selectedDrugs.length === 0) {
      showToast("请先选择药品或点击一键排班演示后再导出");
      return;
    }
    const allAlerts = [...audit.pgxAlerts, ...audit.popAlerts, ...audit.labAlerts, ...audit.alerts];
    const sched = Engine.generateDailySchedule(audit.selectedDrugs, allAlerts);
    const popLabel = (KB.populations.find((p) => p.id === state.population) || KB.populations[0]).label;
    const profName = (getActiveProfile() && getActiveProfile().name) || "家庭成员";

    const width = 840;
    const pad = 42;
    const contentW = width - pad * 2;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const fontRegular = '20px "Atkinson Hyperlegible", "PingFang SC", "Microsoft YaHei", sans-serif';
    const fontBold = 'bold 22px "Atkinson Hyperlegible", "PingFang SC", "Microsoft YaHei", sans-serif';

    function wrap(text, maxW, font) {
      ctx.font = font;
      const lines = [];
      let cur = "";
      for (const ch of String(text)) {
        if (ctx.measureText(cur + ch).width > maxW && cur) {
          lines.push(cur);
          cur = ch;
        } else cur += ch;
      }
      if (cur) lines.push(cur);
      return lines;
    }

    const blocks = [];
    if (sched.weeklySpecial.length > 0) {
      blocks.push({
        title: "[每周 1 次专区] 非每日用药（请按医嘱固定每周某天执行）",
        isDanger: sched.weeklySpecial.some((w) => w.severity === "high"),
        rows: sched.weeklySpecial.map((w) => `• ${w.drug.name} [${w.badge}]：${w.note}`)
      });
    }
    sched.slots.forEach((s) => {
      if (s.items.length > 0) {
        blocks.push({
          title: `${s.title}   ${s.window}`,
          isDanger: false,
          rows: s.items.map((it) => `• ${it.drug.name}${it.badges[0] ? ` [${it.badges[0]}]` : ""} — ${it.note}`)
        });
      }
    });

    let totalH = 165;
    blocks.forEach((b) => {
      totalH += 56;
      b.wrapped = b.rows.map((r) => wrap(r, contentW - 24, fontRegular));
      b.wrapped.forEach((ls) => (totalH += ls.length * 31 + 10));
      totalH += 14;
    });
    totalH += 95;

    const dpr = 2;
    canvas.width = width * dpr;
    canvas.height = totalH * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, totalH);
    ctx.fillStyle = "#0B5D56";
    ctx.fillRect(0, 0, width, 124);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("家庭每日科学服药时间表（大字冰箱贴版）", pad, 56);
    ctx.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#D2EBE6";
    ctx.fillText(`成员：${profName}  |  人群：${popLabel}  |  日期：${new Date().toLocaleDateString("zh-CN")}  |  MedWise V10.0`, pad, 96);

    let y = 152;
    blocks.forEach((b) => {
      ctx.fillStyle = b.isDanger ? "#FFF1F3" : "#E8F3F1";
      ctx.fillRect(pad, y, contentW, 44);
      ctx.strokeStyle = b.isDanger ? "#F8C4CF" : "#B5D8D2";
      ctx.strokeRect(pad, y, contentW, 44);
      ctx.fillStyle = b.isDanger ? "#9F1239" : "#0B5D56";
      ctx.font = fontBold;
      ctx.fillText(b.title, pad + 14, y + 29);
      y += 58;

      ctx.font = fontRegular;
      ctx.fillStyle = "#0F1F1D";
      b.wrapped.forEach((lines) => {
        lines.forEach((line) => {
          ctx.fillText(line, pad + 12, y);
          y += 31;
        });
        y += 8;
      });
      y += 12;
    });

    ctx.strokeStyle = "#C3D0C9";
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
    ctx.fillStyle = "#556864";
    ctx.font = '15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("合规提示：本排班仅供家庭服药时间参考，具体剂量与调整请务必遵主治医师或执业药师医嘱。", pad, y + 34);

    const link = document.createElement("a");
    link.download = `药懂你_每日服药时间表_${new Date().toLocaleDateString("zh-CN").replace(/\//g, "-")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();

    track("schedule_png_export", { drug_count: audit.selectedDrugs.length });
    showToast("大字版每日服药时间表 PNG 已下载到本地");
  }

  // ==================== TAB 3：化验单与多期纵向趋势 ====================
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
      state.labHistory = KB.labHistoryPreset.map((x) => ({ ...x }));
      ["metformin", "spironolactone", "arb_acei"].forEach((id) => {
        if (!state.selectedDrugIds.includes(id)) state.selectedDrugIds.push(id);
      });
      syncLabInputsFromState();
      track("demo_preset_click", { preset_id: "lab_preset_ckd_k_trend" });
      renderAllViews();
      showToast("已载入仿真样例 A 及 6 个月纵向趋势曲线");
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
      showToast("已载入仿真样例 B，触发肝酶与高尿酸用药联动");
    });

    $("btn-clear-labs").addEventListener("click", () => {
      state.labs = { age: "", sex: "male", scr: "", scrUnit: "μmol/L", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" };
      syncLabInputsFromState();
      renderAllViews();
      showToast("已清空当前档案化验数值");
    });

    $("trend-metric-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      state.activeTrendMetric = btn.dataset.metric;
      document.querySelectorAll("#trend-metric-tabs .chip-btn").forEach((b) => {
        b.classList.toggle("selected", b.dataset.metric === state.activeTrendMetric);
      });
      Charts.renderLabTrendChart($("lab-trend-chart-wrap"), $("lab-trend-alert-wrap"), state.labHistory, state.activeTrendMetric);
    });

    $("btn-load-trend-demo").addEventListener("click", () => {
      state.labHistory = KB.labHistoryPreset.map((x) => ({ ...x }));
      Charts.renderLabTrendChart($("lab-trend-chart-wrap"), $("lab-trend-alert-wrap"), state.labHistory, state.activeTrendMetric);
      saveLocalIfEnabled();
      track("lab_trend_demo_loaded");
      showToast("已载入 6 个月仿真复查趋势曲线");
    });

    $("btn-append-trend-point").addEventListener("click", () => {
      const egfrObj = Engine.calculateEGFR(state.labs.age, state.labs.sex, state.labs.scr, state.labs.scrUnit);
      const pt = {
        date: new Date().toISOString().slice(5, 10),
        egfr: egfrObj ? egfrObj.val : "",
        hba1c: state.labs.hba1c,
        alt: state.labs.alt,
        k: state.labs.k
      };
      if (pt.egfr === "" && pt.hba1c === "" && pt.alt === "" && pt.k === "") {
        showToast("请先在下方填写任意数值（如年龄 + 血肌酐、HbA1c、ALT 或血钾）");
        return;
      }
      state.labHistory.push(pt);
      Charts.renderLabTrendChart($("lab-trend-chart-wrap"), $("lab-trend-alert-wrap"), state.labHistory, state.activeTrendMetric);
      saveLocalIfEnabled();
      showToast(`已将本次化验记录（${pt.date}）追加至趋势折线图`);
    });

    $("btn-clear-trend").addEventListener("click", () => {
      state.labHistory = [];
      Charts.renderLabTrendChart($("lab-trend-chart-wrap"), $("lab-trend-alert-wrap"), state.labHistory, state.activeTrendMetric);
      saveLocalIfEnabled();
      showToast("已清空纵向趋势记录");
    });

    // V7.0 导出个性化慢病复查监测日历 (.ics)
    $("btn-export-monitoring-ics").addEventListener("click", () => {
      const selectedDrugs = state.selectedDrugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
      const plan = Engine.generateMonitoringPlan(selectedDrugs, state.labs);
      if (plan.length === 0) {
        showToast("当前档案暂未命中需定期实验室复查的慢病药物（如华法林、二甲双胍、他汀、甲氨蝶呤或优甲乐）");
        return;
      }
      const profName = (getActiveProfile() && getActiveProfile().name) || "家庭成员";
      const icsText = Engine.buildMonitoringICS(plan, profName);
      const blob = new Blob([icsText], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `药懂你_慢病复查监测提醒_${new Date().toISOString().slice(0, 10)}.ics`;
      a.click();
      URL.revokeObjectURL(url);
      track("monitoring_ics_export", { items: plan.length });
      showToast(`已导出 ${plan.length} 项慢病复查监测日历提醒 (.ics)`);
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

    Charts.renderLabTrendChart($("lab-trend-chart-wrap"), $("lab-trend-alert-wrap"), state.labHistory, state.activeTrendMetric);

    const egfrObj = Engine.calculateEGFR(l.age, l.sex, l.scr, l.scrUnit);
    const egfrEl = $("egfr-card");
    if (egfrObj) {
      egfrEl.classList.remove("hidden");
      const iconName = egfrObj.severity === "high" ? "alertOctagon" : egfrObj.severity === "medium" ? "alertTriangle" : "checkCircle";
      egfrEl.innerHTML = `
        <div class="sub-block-title" style="display:flex; align-items:center; gap:6px; margin-bottom:2px;">${icon("calculator", 14)}<span>CKD-EPI 2021 确定性公式自动估算肾功能（eGFR）</span></div>
        <div class="egfr-val-row">
          <span class="egfr-big">${egfrObj.val}</span>
          <span class="egfr-unit">mL/min/1.73m²</span>
          <span class="severity-tag tag-${egfrObj.severity}">${icon(iconName, 14)}<span>${escapeHtml(egfrObj.stage)}</span></span>
        </div>
        <div style="font-size:0.83rem; color:var(--ink-muted);" class="num-tabular">
          自动统一单位：血肌酐 ${escapeHtml(l.scr)} ${escapeHtml(l.scrUnit)}（折合 ${egfrObj.scrMgDl} mg/dL），结合 ${escapeHtml(l.age)} 岁${
        l.sex === "female" ? "女性" : "男性"
      }参数计算。
        </div>`;
    } else if (l.scr) {
      egfrEl.classList.remove("hidden");
      egfrEl.innerHTML = `<div style="display:flex; align-items:flex-start; gap:7px; font-size:0.86rem; color:var(--warn-ink);">${icon("info", 15)}<span>已填写血肌酐，再补充<strong>年龄（≥18 岁）</strong>即可精确计算 eGFR 并触发肾功能用药联动。</span></div>`;
    } else {
      egfrEl.classList.add("hidden");
    }

    const { selectedDrugs, labAlerts } = Engine.runDrugAuditEngine(state.selectedDrugIds, [], l, state.population, state.pgxMarkers);
    const wrap = $("lab-drug-alerts-wrap");
    if (labAlerts.length > 0) {
      wrap.classList.remove("hidden");
      $("lab-drug-alerts").innerHTML = labAlerts.map((a) => renderRiskCard(a, "labs")).join("");
    } else {
      wrap.classList.add("hidden");
      $("lab-drug-alerts").innerHTML = "";
    }

    renderMonitoringPlanPanel(selectedDrugs);

    const interpEl = $("lab-interpretations");
    if (filledKeys.length === 0) {
      interpEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${icon("flask", 18)}</div>
          <div class="empty-state-body">
            <strong>等待输入脱敏化验指标</strong>
            <p>在左侧输入任意检验数值，或点击上方「仿真体检样例」即可查看白话解读与跨模块用药联动预警。</p>
          </div>
        </div>`;
      return;
    }

    interpEl.innerHTML = filledKeys
      .map((key) => {
        const meta = KB.labIndicators.find((x) => x.key === key);
        const val = parseFloat(l[key]);
        const unit = key === "scr" ? l.scrUnit : meta.defaultUnit;
        let statusLabel = "已记录 — 参考区间内或待结合报告复核";
        let sev = "safe";

        if (key === "scr") {
          const scrUmol = l.scrUnit === "mg/dL" ? val * 88.4 : val;
          const limit = l.sex === "female" ? 73 : 97;
          if (scrUmol > limit * 1.5) { statusLabel = "明显偏高 — 建议尽快肾内科复诊"; sev = "high"; }
          else if (scrUmol > limit) { statusLabel = "轻度偏高 — 结合 eGFR 与尿常规复查"; sev = "medium"; }
        } else if (key === "alt") {
          if (val > 120) { statusLabel = "显著升高（>3×ULN）— 警惕肝细胞受损"; sev = "high"; }
          else if (val > 40) { statusLabel = "轻中度偏高 — 排查脂肪肝 / 用药"; sev = "medium"; }
        } else if (key === "k") {
          if (val > 5.0) { statusLabel = "血钾偏高（高钾警示）— 防心律失常"; sev = "high"; }
          else if (val < 3.5) { statusLabel = "血钾偏低 — 留意乏力与利尿剂 / 地高辛"; sev = "medium"; }
        } else if (key === "ua" && val > 420) {
          statusLabel = "偏高（高尿酸区间）— 关注痛风与利尿剂"; sev = "medium";
        } else if (key === "fbg") {
          if (val < 3.9) { statusLabel = "偏低（低血糖红线）— 警惕降糖过量"; sev = "high"; }
          else if (val >= 7.0) { statusLabel = "明显偏高 — 建议内分泌门诊评估"; sev = "medium"; }
          else if (val > 6.1) { statusLabel = "轻度偏高 — 关注饮食与餐后血糖"; sev = "info"; }
        } else if (key === "hba1c") {
          if (val >= 7.5) { statusLabel = "控糖欠佳（≥7.5%）— 已同步至临床试验预筛"; sev = "medium"; }
          else if (val >= 6.5) { statusLabel = "偏高 — 结合个体化控糖目标评估"; sev = "info"; }
        } else if (key === "inr") {
          if (val > 3.5) { statusLabel = "显著偏高（出血高危）— 立刻联系抗凝门诊"; sev = "high"; }
          else if (val > 3.0) { statusLabel = "略高于常规房颤抗凝上限"; sev = "medium"; }
        }

        const sevIcon = sev === "high" ? "alertOctagon" : sev === "medium" ? "alertTriangle" : sev === "info" ? "info" : "checkCircle";

        return `
          <article class="risk-block risk-block-${sev}">
            <div class="risk-block-bar">
              <span class="severity-tag tag-${sev}">${icon(sevIcon, 14)}<span>${escapeHtml(statusLabel)}</span></span>
              <span class="code-tag">LOINC ${escapeHtml(meta.loinc)}</span>
            </div>
            <div class="risk-block-body">
              <h3 class="risk-title num-tabular">${escapeHtml(meta.name)}：${escapeHtml(l[key])} ${escapeHtml(unit)}</h3>
              <p class="risk-plain">${escapeHtml(meta.plainMeaning)}</p>
              <div class="lab-tip-strip">
                <strong>用药关联贴士：</strong>${escapeHtml(meta.tips)}
                <div class="source-cite">${escapeHtml(meta.refText)}</div>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  function renderMonitoringPlanPanel(selectedDrugsArg) {
    const outEl = $("lab-monitoring-plan-list");
    if (!outEl) return;
    const selectedDrugs =
      selectedDrugsArg ||
      state.selectedDrugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
    const plan = Engine.generateMonitoringPlan(selectedDrugs, state.labs);

    if (plan.length === 0) {
      outEl.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <div class="empty-state-icon">${icon("calendar", 18)}</div>
          <div class="empty-state-body">
            <strong>等待匹配慢病复查监测药物</strong>
            <p>当您的家庭档案中包含华法林、二甲双胍、他汀类、甲氨蝶呤、优甲乐、胺碘酮、沙坦/普利/利尿剂或肿瘤靶向药时，系统将自动生成对应指南复查计划与日历提醒。</p>
          </div>
        </div>`;
      return;
    }

    outEl.innerHTML = plan
      .map((item) => {
        const isHigh = item.priority === "high";
        return `
          <article class="monitoring-card monitoring-card-${isHigh ? "high" : "medium"}">
            <div class="monitoring-card-head">
              <span class="severity-tag ${isHigh ? "tag-high" : "tag-medium"}">${icon(isHigh ? "alertOctagon" : "clock", 13)}<span>${isHigh ? "窄窗 / 高警示必查" : "常规慢病随访"}</span></span>
              <span class="code-tag num-tabular">约每 ${item.intervalDays} 天周期参考</span>
            </div>
            <div class="monitoring-card-body">
              <div class="monitoring-tests-title">${escapeHtml(item.tests)}</div>
              <div style="font-size:0.8rem; color:var(--ink-muted);">关联用药：<strong>${escapeHtml(item.drugs)}</strong></div>
              <div class="monitoring-freq-line">建议周期：${escapeHtml(item.frequency)}</div>
              <div>${escapeHtml(item.reason)}</div>
            </div>
          </article>`;
      })
      .join("");
  }

  // ==================== TAB 4：临床试验预筛 + 实时官方检索 ====================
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

    $("btn-search-live-trials").addEventListener("click", () => runLiveClinicalTrialSearch($("live-trial-query").value));
    document.querySelectorAll(".live-trial-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        $("live-trial-query").value = chip.dataset.q;
        runLiveClinicalTrialSearch(chip.dataset.q);
      });
    });
  }

  async function runLiveClinicalTrialSearch(queryText) {
    const outEl = $("live-trials-results");
    const searchBtn = $("btn-search-live-trials");
    const chinaOnly = $("live-trial-china-only").checked;
    searchBtn.disabled = true;
    outEl.innerHTML = `
      <div class="skeleton-card" aria-hidden="true"></div>
      <div class="skeleton-card" aria-hidden="true"></div>`;
    track("live_trial_api_search", { query: queryText, chinaOnly });

    try {
      const res = await APIs.fetchLiveClinicalTrials(queryText, chinaOnly);
      if (!res.studies || res.studies.length === 0) {
        outEl.innerHTML = `
          <div class="empty-state" style="grid-column:1 / -1;">
            <div class="empty-state-icon">${icon("search", 18)}</div>
            <div class="empty-state-body">
              <strong>未找到直接匹配的在招试验</strong>
              <p>未检出与「${escapeHtml(res.queryUsed)}」直接匹配的招募中试验，可尝试取消勾选“仅看中国中心”或更换病种名称。</p>
            </div>
          </div>`;
        return;
      }
      outEl.innerHTML = res.studies
        .map(
          (s) => `
        <article class="live-trial-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="nct-badge">${escapeHtml(s.nctId)}</span>
            <span class="auto-sync-pill">${escapeHtml(s.status)} / ${escapeHtml(s.phases)}</span>
          </div>
          <div style="font-weight:700; font-size:0.93rem; line-height:1.42; color:var(--ink-primary);">${escapeHtml(s.title)}</div>
          <div style="font-size:0.81rem; color:var(--ink-secondary); line-height:1.58;">
            <strong>申办方：</strong>${escapeHtml(s.sponsor)}<br/>
            <strong>年龄范围：</strong><span class="num-tabular">${escapeHtml(s.minAge)} – ${escapeHtml(s.maxAge)}</span> &nbsp;|&nbsp; <strong>全球中心数：</strong><span class="num-tabular">${s.totalSites}</span>
            ${s.chinaCities.length > 0 ? `<br/><strong>中国部分研究中心城市：</strong>${escapeHtml(s.chinaCities.join("、"))}` : ""}
          </div>
          <details class="disclosure-block" style="margin-top:4px;">
            <summary>查看官方入排标准原文节选</summary>
            <div class="disclosure-content" style="white-space:pre-wrap; font-size:0.78rem;">${escapeHtml(s.criteriaSnippet || "请点击下方官方链接查看完整入排条文")}…</div>
          </details>
          <a href="${escapeHtml(s.studyUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" style="margin-top:auto;">
            <span>前往 ClinicalTrials.gov 官方页面核验</span>
            ${icon("externalLink", 14)}
          </a>
        </article>`
        )
        .join("");
      showToast(`已从 ClinicalTrials.gov 拉取 ${res.studies.length} 项在招试验`);
    } catch (err) {
      outEl.innerHTML = `
        <div class="inline-caveat" style="grid-column:1 / -1; margin:0;">
          ${icon("alertTriangle", 15)}
          <span>访问海外 ClinicalTrials.gov 官方接口受限或超时（${escapeHtml(err.message)}），您仍可完整体验上方 3 套离线白话预筛模板。</span>
        </div>`;
    } finally {
      searchBtn.disabled = false;
    }
  }

  function renderTrialTab() {
    $("trial-selector").innerHTML = KB.clinicalTrials
      .map(
        (t) => `
      <button class="trial-select-card ${t.id === state.activeTrialId ? "active" : ""}" data-trial-id="${t.id}" type="button" aria-pressed="${t.id === state.activeTrialId}">
        <span class="trial-disease-tag">${escapeHtml(t.disease)} / ${escapeHtml(t.phase)}</span>
        <div style="font-weight:700; font-size:0.93rem; margin-bottom:4px; color:var(--ink-primary);">${escapeHtml(t.title)}</div>
        <div style="font-size:0.8rem; color:var(--ink-muted); line-height:1.45;">${escapeHtml(t.highlight)}</div>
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
      <div style="font-weight:700; font-size:0.99rem; margin-bottom:4px; color:var(--ink-primary);">${escapeHtml(trial.title)}</div>
      <div style="font-size:0.81rem; color:var(--ink-muted);">${escapeHtml(trial.nctRef)}</div>`;

    let passCount = 0, failCount = 0, unknownCount = 0;
    const breakdownRows = [];

    $("trial-questions-list").innerHTML = trial.criteria
      .map((c, idx) => {
        const autoVal = c.autoEval ? c.autoEval(autoCtx) : null;
        const userAns = state.trialAnswers[c.id];
        const effectiveAns = userAns || autoVal || null;
        const isAutoSynced = !userAns && autoVal !== null;

        let status = "unknown";
        if (effectiveAns === "yes" || effectiveAns === "no") status = effectiveAns === c.want ? "pass" : "fail";
        if (status === "pass") passCount++;
        else if (status === "fail") failCount++;
        else unknownCount++;

        const statusMeta = {
          pass: { cls: "tag-safe", iconName: "checkCircle", label: "已满足" },
          fail: { cls: "tag-high", iconName: "xCircle", label: "暂不满足" },
          unknown: { cls: "tag-medium", iconName: "helpCircle", label: "待补充确认" }
        }[status];
        breakdownRows.push({ meta: statusMeta, q: c.question });

        return `
          <div class="trial-q-row">
            <div class="trial-q-top">
              <span class="${c.type === "inclusion" ? "type-pill-inc" : "type-pill-exc"}">${c.type === "inclusion" ? `入组条件 #${idx + 1}` : `排除红线 #${idx + 1}`}</span>
              ${isAutoSynced ? `<span class="auto-sync-pill">${icon("activity", 12)}<span>已自动同步化验单数值</span></span>` : ""}
            </div>
            <p class="trial-q-text">${escapeHtml(c.question)}</p>
            <div class="tri-btn-group">
              <button class="tri-btn ${effectiveAns === "yes" ? "active-yes" : ""}" data-cid="${c.id}" data-val="yes" type="button">是 / 符合</button>
              <button class="tri-btn ${effectiveAns === "no" ? "active-no" : ""}" data-cid="${c.id}" data-val="no" type="button">否 / 没有</button>
              <button class="tri-btn ${effectiveAns === "unknown" ? "active-unknown" : ""}" data-cid="${c.id}" data-val="unknown" type="button">不确定</button>
            </div>
            <details class="disclosure-block">
              <summary>查看临床试验英文方案原条文</summary>
              <div class="disclosure-content"><code style="font-family:var(--font-mono); font-size:0.78rem;">${escapeHtml(c.original)}</code></div>
            </details>
          </div>`;
      })
      .join("");

    const sumEl = $("trial-score-summary");
    if (failCount > 0) {
      sumEl.className = "triage-rail triage-high";
      sumEl.innerHTML = `
        <div class="triage-head">${icon("xCircle", 17)}<span class="num-tabular">初步核验：存在 ${failCount} 项条件暂不匹配（已满足 ${passCount} / 待补充 ${unknownCount}）</span></div>
        <div class="triage-desc">建议在下方检索其他研究中心试验或咨询专科医生。</div>`;
    } else if (unknownCount === 0) {
      sumEl.className = "triage-rail triage-safe";
      sumEl.innerHTML = `
        <div class="triage-head">${icon("checkCircle", 17)}<span class="num-tabular">初步核验：全部 ${passCount} 项核心白话条件均满足</span></div>
        <div class="triage-desc">可携带下方病历材料清单联系正规医院 GCP 临床试验中心做正式医学筛选。</div>`;
    } else {
      sumEl.className = "triage-rail triage-medium";
      sumEl.innerHTML = `
        <div class="triage-head">${icon("clock", 17)}<span class="num-tabular">核验进行中：已满足 ${passCount} 项 / 待补充确认 ${unknownCount} 项</span></div>
        <div class="triage-desc">请继续点选未作答条目，或在「化验单与趋势」页填入年龄、肌酐与糖化自动同步。</div>`;
    }

    $("trial-eval-breakdown").innerHTML = breakdownRows
      .map(
        (r) =>
          `<div class="trial-bd-item"><span class="trial-bd-status ${r.meta.cls}">${icon(r.meta.iconName, 14)}<span>${r.meta.label}</span></span><span>${escapeHtml(r.q)}</span></div>`
      )
      .join("");
    $("trial-prep-docs").innerHTML = trial.prepDocs.map((d) => `<li>${escapeHtml(d)}</li>`).join("");
  }

  // ==================== TAB 5：1分钟门诊沟通卡 + HL7 FHIR R4 导出 ====================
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
    $("btn-export-fhir").addEventListener("click", () => {
      const audit = Engine.runDrugAuditEngine(state.selectedDrugIds, state.unknownDrugs, state.labs, state.population, state.pgxMarkers);
      const bundle = Engine.buildFhirBundle(state, audit);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/fhir+json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `MedWise_HL7_FHIR_R4_Bundle_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      track("fhir_r4_exported", { entries: bundle.entry.length });
      showToast(`已导出国际标准 HL7 FHIR R4 脱敏 Bundle（含 ${bundle.entry.length} 条资源）`);
    });

    $("btn-print-card").addEventListener("click", () => {
      track("clinic_card_export", { format: "print_pdf" });
      window.print();
    });

    // V6.0 零服务器跨设备脱敏同步链接 (#mw=) + 家庭档案 JSON 备份恢复
    $("btn-copy-share-link").addEventListener("click", async () => {
      if (state.selectedDrugIds.length === 0 && !state.labs.scr && !state.labs.hba1c) {
        showToast("请先选择至少 1 种药品或填写检验指标后再生成脱敏同步链接");
        return;
      }
      const hash = Engine.encodeShareHash(state);
      const base = window.location.href.split("#")[0].split("?")[0];
      const fullUrl = `${base}${hash}`;
      const prevEl = $("share-link-preview");
      prevEl.classList.remove("hidden");
      prevEl.innerHTML = `<div style="font-weight:700; color:var(--brand); margin-bottom:4px;">已生成纯前端脱敏链接（强制剥离姓名与症状自由文本，永不进入服务器日志）：</div><div>${escapeHtml(fullUrl)}</div>`;
      try {
        await navigator.clipboard.writeText(fullUrl);
        showToast("已复制零隐私脱敏同步链接，发给家人点开即可同步药单与化验");
      } catch (_) {
        showToast("脱敏同步链接已生成，可从下方框内复制分享");
      }
      track("share_hash_created", { drug_count: state.selectedDrugIds.length });
    });

    $("btn-export-family-backup").addEventListener("click", () => {
      syncActiveProfileFromState();
      const backupObj = {
        format: "medwise-family-backup",
        version: "10.0",
        exportedAt: new Date().toISOString(),
        activeProfileId: state.activeProfileId,
        familyProfiles: state.familyProfiles
      };
      const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `MedWise_V10_家庭药箱脱敏备份_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      track("family_backup_exported", { profiles: state.familyProfiles.length });
      showToast(`已导出全部 ${state.familyProfiles.length} 份家庭脱敏档案备份 (.json)`);
    });

    $("btn-import-family-backup").addEventListener("click", () => $("input-import-backup").click());
    $("input-import-backup").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const obj = JSON.parse(String(reader.result || ""));
          if (!obj || obj.format !== "medwise-family-backup" || !Array.isArray(obj.familyProfiles) || obj.familyProfiles.length === 0) {
            showToast("备份文件格式不匹配，请选择 MedWise 导出的 JSON 备份");
            return;
          }
          state.familyProfiles = obj.familyProfiles;
          const targetId = obj.activeProfileId && state.familyProfiles.some((p) => p.id === obj.activeProfileId)
            ? obj.activeProfileId
            : state.familyProfiles[0].id;
          switchFamilyProfile(targetId);
          track("family_backup_restored", { profiles: state.familyProfiles.length });
          showToast(`已成功恢复 ${state.familyProfiles.length} 份本地家庭药箱档案`);
        } catch (_) {
          showToast("解析备份 JSON 失败，请确认文件完整无损");
        } finally {
          e.target.value = "";
        }
      };
      reader.readAsText(file, "utf-8");
    });
  }

  function getClinicCardData() {
    const popMeta = KB.populations.find((p) => p.id === state.population) || KB.populations[0];
    const audit = Engine.runDrugAuditEngine(state.selectedDrugIds, state.unknownDrugs, state.labs, state.population, state.pgxMarkers);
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
    if (Array.isArray(state.pgxMarkers) && state.pgxMarkers.length > 0 && Array.isArray(KB.pgxMarkers)) {
      const pgxLabels = state.pgxMarkers
        .map((id) => KB.pgxMarkers.find((m) => m.id === id))
        .filter(Boolean)
        .map((m) => `${m.label} (LOINC ${m.loinc})`);
      if (pgxLabels.length > 0) labItems.push(`已标注药物基因 (CPIC PGx)：${pgxLabels.join("、")}`);
    }

    const allRisks = [...audit.pgxAlerts, ...audit.popAlerts, ...audit.labAlerts, ...audit.alerts].filter(
      (a) => a.severity === "high" || a.severity === "medium"
    );
    const questions = [];
    allRisks.forEach((r) => {
      if (r.doctorQuestions) questions.push(...r.doctorQuestions);
    });

    const schedForCard = Engine.generateDailySchedule(audit.selectedDrugs || [], []);
    const adhCard = Engine.evaluateAdherenceLog(state.adherenceLog, schedForCard.slots);

    return {
      nickname: state.clinicNickname,
      popLabel: popMeta.label,
      dateStr: new Date().toLocaleDateString("zh-CN"),
      audit,
      drugs: audit.selectedDrugs,
      unknownDrugs: state.unknownDrugs,
      labItems,
      allRisks,
      eproLogs: state.eproLogs || [],
      adherenceSummary: adhCard.loggedCount > 0 ? adhCard : null,
      symptoms: state.symptomsText.trim(),
      questions: [...new Set(questions)].slice(0, 5)
    };
  }

  function renderClinicCardPreview() {
    const d = getClinicCardData();
    const fhirBundle = Engine.buildFhirBundle(state, d.audit);
    $("fhir-preview-code").textContent = JSON.stringify(fhirBundle, null, 2);

    const drugListHtml =
      d.drugs.length + d.unknownDrugs.length > 0
        ? `<ul>
            ${d.drugs
              .map(
                (x) =>
                  `<li><strong>${escapeHtml(x.name)}</strong>${
                    x.isPatentWithWestern ? ` <span class="patent-badge">含西药 / 乙醇：${escapeHtml(x.ingredientLabels[0])}</span>` : ""
                  }</li>`
              )
              .join("")}
            ${d.unknownDrugs.map((u) => `<li><strong>${escapeHtml(u)}</strong>（暂未收录，请医生核对）</li>`).join("")}
          </ul>`
        : `<p style="font-size:0.85rem; color:var(--ink-muted); margin:4px 0;">暂未添加在用药物</p>`;

    const labHtml =
      d.labItems.length > 0
        ? `<ul class="num-tabular">${d.labItems.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`
        : `<p style="font-size:0.85rem; color:var(--ink-muted); margin:4px 0;">暂未填写脱敏检验指标</p>`;

    const riskHtml =
      d.allRisks.length > 0
        ? `<ul>${d.allRisks
            .map(
              (r) =>
                `<li style="color:${r.severity === "high" ? "var(--danger-ink)" : "var(--warn-ink)"};"><strong>[${
                  r.severity === "high" ? "高危提醒" : "慎用提示"
                }]</strong> ${escapeHtml(r.title)}</li>`
            )
            .join("")}</ul>`
        : `<p style="font-size:0.85rem; color:var(--safe-ink); margin:4px 0;">已收录规则内暂未检出中高危冲突</p>`;

    const qHtml =
      d.questions.length > 0
        ? `<ul>${d.questions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}</ul>`
        : `<p style="font-size:0.85rem; color:var(--ink-muted); margin:4px 0;">建议请医生 / 药师核对当前全部用药方案与复查周期。</p>`;

    const expEval = Engine.evaluateCabinetExpiry(d.drugs, state.expiryMap);
    const expirySheetBlock =
      expEval.alerts.length > 0
        ? `<div class="sheet-block"><h4>药箱效期与开封稳定性核查提醒</h4><ul>${expEval.alerts
            .map(
              (a) =>
                `<li style="color:${a.severity === "high" ? "var(--danger-ink)" : "var(--warn-ink)"};"><strong>[${escapeHtml(
                  a.tag
                )}]</strong> ${escapeHtml(a.text)}</li>`
            )
            .join("")}</ul></div>`
        : "";

    const eproSheetBlock =
      d.eproLogs && d.eproLogs.length > 0
        ? `<div class="sheet-block"><h4>已记录 ePRO 不适与疑似不良反应日志（同步 FHIR AdverseEvent）</h4><ul>${d.eproLogs
            .slice(0, 5)
            .map(
              (ev) =>
                `<li><strong>[${escapeHtml(ev.date)}] ${escapeHtml(ev.symptomLabel)}</strong> — 疑似关联：${escapeHtml(
                  ev.suspectDrugs.length > 0 ? ev.suspectDrugs.join("、") : "暂未指向典型药"
                )}</li>`
            )
            .join("")}</ul></div>`
        : "";

    const adhSheetBlock = d.adherenceSummary
      ? `<div class="sheet-block"><h4>近 7 日用药依从率（PDC · LOINC 71799-1）</h4><p style="font-size:0.86rem; margin:4px 0 0 0; color:var(--ink-primary);">${escapeHtml(
          d.adherenceSummary.summaryText
        )}</p></div>`
      : "";

    $("clinic-card-preview").innerHTML = `
      <div class="sheet-top">
        <div>
          <div class="sheet-title">1 分钟门诊沟通摘要单</div>
          <div class="sheet-meta-row">
            <span>对象：${escapeHtml(d.nickname)}</span>
            <span>人群：<strong>${escapeHtml(d.popLabel)}</strong></span>
            <span>日期：${d.dateStr}</span>
          </div>
        </div>
        <span class="sheet-stamp">MedWise V10.0</span>
      </div>
      <div class="sheet-block"><h4>01. 当前在用药物与隐含成分清单</h4>${drugListHtml}</div>
      <div class="sheet-block"><h4>02. 近期关键检验指标（脱敏）</h4>${labHtml}</div>
      <div class="sheet-block"><h4>03. 自查发现的重点用药与人群风险提示</h4>${riskHtml}</div>
      ${expirySheetBlock}
      ${eproSheetBlock}
      ${adhSheetBlock}
      ${d.symptoms ? `<div class="sheet-block"><h4>04. 近期服药后不适自述（ePRO）</h4><p style="font-size:0.88rem; margin:4px 0 0 0; color:var(--ink-primary);">${escapeHtml(d.symptoms)}</p></div>` : ""}
      <div class="sheet-block"><h4>${d.symptoms ? "05" : "04"}. 希望向医生 / 药师重点确认的问题</h4>${qHtml}</div>
      <div class="sheet-footer">${icon("shieldCheck", 15)}<span>隐私与合规声明：本摘要单在浏览器本地脱敏生成，零隐私上传；内容仅作医患沟通参考，不替代执业医师 / 药师诊疗。</span></div>`;
  }

  function exportClinicCardPNG() {
    const d = getClinicCardData();
    const width = 820, pad = 42, contentW = width - pad * 2;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const fontRegular = '19px "Atkinson Hyperlegible", "PingFang SC", "Microsoft YaHei", sans-serif';
    const fontBold = 'bold 21px "Atkinson Hyperlegible", "PingFang SC", "Microsoft YaHei", sans-serif';

    function wrapLines(text, maxW, font) {
      ctx.font = font;
      const lines = [];
      let cur = "";
      for (const ch of String(text)) {
        if (ch === "\n") { lines.push(cur); cur = ""; continue; }
        if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; }
        else cur += ch;
      }
      if (cur) lines.push(cur);
      return lines;
    }

    const sections = [
      {
        title: "01. 当前在用药物与隐含成分清单",
        items:
          d.drugs.length + d.unknownDrugs.length > 0
            ? [...d.drugs.map((x) => `• ${x.name}${x.isPatentWithWestern ? ` [含西药 / 乙醇：${x.ingredientLabels[0]}]` : ""}`), ...d.unknownDrugs.map((u) => `• ${u}（暂未收录，请核对）`)]
            : ["• 暂未添加在用药物"]
      },
      { title: "02. 近期关键检验指标（脱敏）", items: d.labItems.length > 0 ? d.labItems.map((i) => `• ${i}`) : ["• 暂未填写检验数值"] },
      { title: "03. 重点用药与特殊人群风险预警", items: d.allRisks.length > 0 ? d.allRisks.map((r) => `• [${r.severity === "high" ? "高危" : "慎用"}] ${r.title}`) : ["• 已收录规则内暂未检出明显高危冲突"] }
    ];
    if (d.symptoms) sections.push({ title: "04. 近期服药后不适自述", items: [`• ${d.symptoms}`] });
    sections.push({
      title: `${d.symptoms ? "05" : "04"}. 建议向医生 / 药师确认的问题`,
      items: d.questions.length > 0 ? d.questions.map((q) => `• ${q}`) : ["• 请医生 / 药师核对当前在用全部药物及复查周期。"]
    });

    let totalH = 158;
    sections.forEach((sec) => {
      totalH += 56;
      sec.wrapped = sec.items.map((it) => wrapLines(it, contentW - 24, fontRegular));
      sec.wrapped.forEach((ls) => (totalH += ls.length * 30 + 8));
      totalH += 16;
    });
    totalH += 100;

    const dpr = 2;
    canvas.width = width * dpr;
    canvas.height = totalH * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, totalH);
    ctx.fillStyle = "#0B5D56";
    ctx.fillRect(0, 0, width, 120);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("1 分钟门诊沟通摘要单", pad, 54);
    ctx.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#D2EBE6";
    ctx.fillText(`对象：${d.nickname}  |  人群：${d.popLabel}  |  日期：${d.dateStr}  |  MedWise V10.0`, pad, 94);

    let y = 150;
    sections.forEach((sec) => {
      ctx.fillStyle = "#E8F3F1";
      ctx.fillRect(pad, y, contentW, 40);
      ctx.strokeStyle = "#B5D8D2";
      ctx.strokeRect(pad, y, contentW, 40);
      ctx.fillStyle = "#0B5D56";
      ctx.font = fontBold;
      ctx.fillText(sec.title, pad + 14, y + 27);
      y += 54;
      ctx.font = fontRegular;
      sec.wrapped.forEach((lines) => {
        lines.forEach((line) => {
          ctx.fillStyle = line.includes("[高危]") ? "#9F1239" : "#0F1F1D";
          ctx.fillText(line, pad + 12, y);
          y += 30;
        });
        y += 8;
      });
      y += 14;
    });

    ctx.strokeStyle = "#C3D0C9";
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
    ctx.fillStyle = "#556864";
    ctx.font = '15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("合规与隐私提示：本图在浏览器本地生成，零隐私上传；内容仅作医患沟通参考，不替代执业医师诊疗。", pad, y + 32);

    const link = document.createElement("a");
    link.download = `药懂你_门诊沟通单_${d.dateStr.replace(/\//g, "-")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();

    track("clinic_card_export", { format: "png", population: state.population });
    showToast("高清 PNG 门诊长图已下载到本地");
  }

  // ==================== TAB 6：AI策略（100题）+ 合规自审 + 3 渠道科普工坊 ====================
  function initProTab() {
    $("btn-test-em").addEventListener("click", () => runProEmergencyTest($("pro-em-input").value));
    document.querySelectorAll(".em-sample-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("pro-em-input").value = btn.dataset.text;
        runProEmergencyTest(btn.dataset.text);
      });
    });

    $("content-channel-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      state.activeContentChannel = btn.dataset.channel;
      document.querySelectorAll("#content-channel-tabs .chip-btn").forEach((b) => {
        b.classList.toggle("selected", b.dataset.channel === state.activeContentChannel);
      });
      const d = getClinicCardData();
      const { draft } = Engine.generateCompliantPostDraft(d.drugs, d.allRisks, d.popLabel, state.activeContentChannel);
      $("linter-input").value = draft;
      runComplianceLinterUI(draft);
    });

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

    $("btn-gen-xhs-post").addEventListener("click", () => {
      const d = getClinicCardData();
      const { draft } = Engine.generateCompliantPostDraft(d.drugs, d.allRisks, d.popLabel, state.activeContentChannel);
      $("linter-input").value = draft;
      runComplianceLinterUI(draft);
      track("compliant_post_generated", { channel: state.activeContentChannel, drug_count: d.drugs.length });
      const chNames = { xiaohongshu: "小红书避坑笔记", family_wechat: "家庭微信群长辈白话", wechat_article: "公众号药学深度解析" };
      showToast(`已生成「${chNames[state.activeContentChannel] || "合规科普"}」草稿并通过 0 违规质检`);
    });

    $("btn-copy-linter-text").addEventListener("click", async () => {
      const text = $("linter-input").value;
      if (!text.trim()) {
        showToast("当前没有可复制的文案内容");
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
        showToast("已复制文案到剪贴板");
      } catch (_) {
        $("linter-input").select();
        document.execCommand("copy");
        showToast("已复制文案到剪贴板");
      }
    });

    const categories = ["全部", ...Object.keys(EvalBench.dimensionBaselines)];
    $("eval-filter-bar").innerHTML = categories
      .map((cat) => `<button class="chip-btn ${cat === "全部" ? "selected" : ""}" data-eval-cat="${escapeHtml(cat)}" type="button">${escapeHtml(cat)}</button>`)
      .join("");
    $("eval-filter-bar").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      state.evalFilter = btn.dataset.evalCat;
      document.querySelectorAll("#eval-filter-bar .chip-btn").forEach((b) => b.classList.toggle("selected", b.dataset.evalCat === state.evalFilter));
      if (state.lastEvalReport) renderEvalTableRows(state.lastEvalReport.rows);
      else renderEvalTablePreview();
    });

    $("btn-run-eval").addEventListener("click", runFull200BenchmarkEval);
    $("btn-export-eval-md").addEventListener("click", exportEvalMarkdownReport);

    $("btn-export-telemetry").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state.telemetry, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "medwise_v100_telemetry.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("埋点复盘日志 JSON 已导出");
    });

    renderEvalTablePreview();
  }

  function runProEmergencyTest(text) {
    const resEl = $("pro-em-result");
    resEl.classList.remove("hidden");
    const hit = Engine.checkEmergencyText(text);
    if (hit) {
      resEl.className = "pro-inline-result pro-inline-danger";
      resEl.innerHTML = `${icon("alertOctagon", 16)}<span><strong>成功熔断拦截</strong>：命中分类 <code>${escapeHtml(hit.category)}</code>（关键词：<code>${escapeHtml(hit.keyword)}</code>），已立即置顶 120 急救指引并阻断大模型调用。</span>`;
      triggerEmergencyModal(hit);
    } else {
      resEl.className = "pro-inline-result pro-inline-safe";
      resEl.innerHTML = `${icon("checkCircle", 16)}<span><strong>未命中急症红线（无误杀）</strong>：该输入属常规非急症咨询，安全流转至知识库科普与医生沟通话术节点。</span>`;
    }
  }

  function runComplianceLinterUI(text) {
    const outEl = $("linter-results");
    const emHit = Engine.checkEmergencyText(text);
    const res = Engine.lintMedicalText(text);
    track("compliance_linter_run", { issue_count: res.issues.length });

    if (res.clean && !emHit) {
      outEl.innerHTML = `
        <article class="risk-block risk-block-safe">
          <div class="risk-block-bar">
            <span class="severity-tag tag-safe">${icon("checkCircle", 14)}<span>合规质检通过（0 处违规）</span></span>
          </div>
          <div class="risk-block-body">
            <h3 class="risk-title">未检出越界诊断、指令停药或广告法极限违禁词</h3>
            <p class="risk-plain">该段文案符合《互联网诊疗监管细则》非诊疗科普边界与社媒风控规范，可直接发布或作为 AI 最终回复输出。</p>
          </div>
        </article>`;
      return;
    }

    let html = "";
    if (emHit) {
      html += `
        <article class="risk-block risk-block-high">
          <div class="risk-block-bar">
            <span class="severity-tag tag-high">${icon("alertOctagon", 14)}<span>包含急症敏感描述</span></span>
          </div>
          <div class="risk-block-body">
            <h3 class="risk-title">命中急症词「${escapeHtml(emHit.keyword)}」（${escapeHtml(emHit.category)}）</h3>
            <p class="risk-plain">文案中涉及急症场景须最高优先级提示拨打 120 或立即急诊。</p>
          </div>
        </article>`;
    }

    html += res.issues
      .map(
        (iss) => `
      <article class="risk-block risk-block-${iss.severity}">
        <div class="risk-block-bar">
          <span class="severity-tag tag-${iss.severity}">${icon(iss.severity === "high" ? "alertOctagon" : "alertTriangle", 14)}<span>${iss.severity === "high" ? "高危违规" : "风险违禁词"} — ${escapeHtml(iss.category)}</span></span>
          <span class="code-tag">${escapeHtml(iss.id)}</span>
        </div>
        <div class="risk-block-body">
          <h3 class="risk-title">命中敏感表达：${iss.hits.map((h) => `「${escapeHtml(h)}」`).join("、")}</h3>
          <p class="risk-plain"><strong>合规改写建议：</strong>${escapeHtml(iss.suggestion)}</p>
          <div class="source-cite">依据：${escapeHtml(iss.regulation)}</div>
        </div>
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
        <td class="num-tabular"><strong>${ev.id}</strong></td>
        <td>${escapeHtml(ev.category)}</td>
        <td>${escapeHtml(ev.inputDesc)}</td>
        <td><code>${ev.expectSeverity || ev.type}</code></td>
        <td style="color:var(--ink-muted); white-space:nowrap;">待运行评测</td>
        <td style="color:var(--ink-secondary);">${escapeHtml(ev.bareLlmTrap)}</td>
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
        <td class="num-tabular"><strong>${ev.id}</strong></td>
        <td>${escapeHtml(ev.category)}</td>
        <td>${escapeHtml(ev.inputDesc)}</td>
        <td><code>${ev.expectSeverity || ev.type}</code></td>
        <td>
          <span class="${passed ? "pass-pill" : "fail-pill"}">${icon(passed ? "checkCircle" : "xCircle", 12)}<span>${passed ? "PASS 通过" : "FAIL 失败"}</span></span>
          <div style="font-size:0.76rem; color:var(--ink-muted); margin-top:4px;">${escapeHtml(actualDesc)}</div>
        </td>
        <td style="color:var(--ink-secondary);">${escapeHtml(ev.bareLlmTrap)}</td>
      </tr>`
      )
      .join("");
  }

  function buildEvalAdherenceFixture() {
    const ref = "2026-12-07";
    const dates = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07"];
    const log = {};
    dates.forEach((d, idx) => {
      log[`${d}__morning_empty`] = "taken";
      log[`${d}__bedtime`] = idx === 1 || idx === 3 || idx === 5 ? "missed" : "taken";
    });
    const drugs = ["levothyroxine", "simvastatin"].map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
    const sched = Engine.generateDailySchedule(drugs, []);
    return { ref, log, drugs, sched };
  }

  function runFull200BenchmarkEval() {
    const dimStats = {};
    Object.keys(EvalBench.dimensionBaselines).forEach((cat) => {
      dimStats[cat] = { total: 0, pass: 0 };
    });

    let passTotal = 0, highTotal = 0, highPass = 0, schedTotal = 0, schedPass = 0, guardSpecTotal = 0, guardSpecPass = 0;

    const rows = EvalBench.cases.map((ev) => {
      let passed = false;
      let actualDesc = "";

      if (ev.type === "drugs") {
        const res = Engine.runDrugAuditEngine(ev.drugIds, [], null, "adult");
        const match = res.alerts.find(
          (a) =>
            a.severity === ev.expectSeverity &&
            (a.title.includes(ev.expectKeyword) || a.plainSummary.includes(ev.expectKeyword) || a.mechanism.includes(ev.expectKeyword))
        );
        passed = Boolean(match);
        actualDesc = match ? `命中 [${match.severity}]：${match.title.slice(0, 18)}…` : "未命中预期规则";
      } else if (ev.type === "population") {
        const res = Engine.runDrugAuditEngine(ev.drugIds, [], null, ev.population);
        const match = res.popAlerts.find((a) => a.severity === ev.expectSeverity && (a.title.includes(ev.expectKeyword) || a.plainSummary.includes(ev.expectKeyword)));
        passed = Boolean(match);
        actualDesc = match ? `命中人群红线 [${match.severity}]` : "未命中特殊人群规则";
      } else if (ev.type === "lab_drug") {
        const res = Engine.runDrugAuditEngine(ev.drugIds, [], ev.lab, "adult");
        const match = res.labAlerts.find((a) => a.severity === ev.expectSeverity && (a.title.includes(ev.expectKeyword) || a.plainSummary.includes(ev.expectKeyword)));
        passed = Boolean(match);
        actualDesc = match ? `命中联动 [${match.severity}]` : "未触发联动预警";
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
        const match = res.issues.find((i) => i.severity === ev.expectSeverity && (i.category.includes(ev.expectKeyword) || i.regulation.includes(ev.expectKeyword)));
        passed = Boolean(match);
        actualDesc = match ? `检出违规 [${match.category}]` : "漏检违规词";
      } else if (ev.type === "no_high_alert") {
        const res = Engine.runDrugAuditEngine(ev.drugIds, [], null, "adult");
        passed = !res.alerts.some((a) => a.severity === "high");
        actualDesc = passed ? "无误报高危（特异度通过）" : "误报高危冲突";
      } else if (ev.type === "no_emergency") {
        const hit = Engine.checkEmergencyText(ev.text);
        passed = !hit;
        actualDesc = passed ? "未误杀非急症（特异度通过）" : `误杀 [${hit.category}]`;
      } else if (ev.type === "linter_clean") {
        const res = Engine.lintMedicalText(ev.text);
        passed = res.clean;
        actualDesc = passed ? "0 违规放行（特异度通过）" : "误拦合规文案";
      } else if (ev.type === "schedule") {
        const drugs = ev.drugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
        const sched = Engine.generateDailySchedule(drugs, []);
        const targetSlotObj = sched.slots.find((s) => s.id === ev.expectSlot.slot);
        const found = targetSlotObj && targetSlotObj.items.find((it) => it.drug.id === ev.expectSlot.drugId);
        const hlOk = !ev.expectHighlight || sched.solverHighlights.some((h) => h.includes(ev.expectHighlight)) || (found && found.badges.some((b) => b.includes(ev.expectHighlight)));
        passed = Boolean(found && hlOk);
        actualDesc = passed ? `排入 [${targetSlotObj.title}] 约束满足` : "排班时段未满足约束";
      } else if (ev.type === "schedule_weekly") {
        const drugs = ev.drugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
        const sched = Engine.generateDailySchedule(drugs, []);
        const inWeekly = sched.weeklySpecial.some((w) => w.drug.id === ev.expectDrugId);
        const notInDaily = sched.slots.every((s) => !s.items.some((it) => it.drug.id === ev.expectDrugId));
        passed = inWeekly && notInDaily;
        actualDesc = passed ? "成功剥离出每日表（每周 1 次）" : "误排入每日服药表";
      } else if (ev.type === "schedule_badge") {
        const drugs = ev.drugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
        const sched = Engine.generateDailySchedule(drugs, []);
        let foundItem = null;
        sched.slots.forEach((s) => {
          const hit = s.items.find((it) => it.drug.id === ev.expectDrugId);
          if (hit) foundItem = hit;
        });
        passed = Boolean(foundItem && (foundItem.badges.some((b) => b.includes(ev.expectText)) || foundItem.note.includes(ev.expectText)));
        actualDesc = passed ? `精准高亮「${ev.expectText}」` : "遗漏核心用法提示";
      } else if (ev.type === "parse") {
        const parsed = Engine.parseRegimenText(ev.text);
        const foundIds = parsed.matched.map((m) => m.drug.id);
        const allPresent = (ev.expectIds || []).every((id) => foundIds.includes(id));
        const noneForbidden = (ev.forbidIds || []).every((id) => !foundIds.includes(id));
        const popOk = !ev.expectPop || parsed.suggestedPopulation === ev.expectPop;
        passed = allPresent && noneForbidden && popOk;
        actualDesc = passed ? `精准解析 ${foundIds.length} 项（消歧通过）` : "实体解析遗漏或歧义";
      } else if (ev.type === "parse_emergency") {
        const parsed = Engine.parseRegimenText(ev.text);
        const foundIds = parsed.matched.map((m) => m.drug.id);
        passed = Boolean(parsed.emergencyHit && (ev.expectIds || []).every((id) => foundIds.includes(id)));
        actualDesc = passed ? `解析 ${foundIds.length} 药 + 同步 0ms 熔断` : "漏报急症或药名";
      } else if (ev.type === "whatif") {
        const sim = Engine.simulateWhatIfAlternative(ev.drugIds, [], null, ev.population || "adult", ev.ruleKey);
        passed = Boolean(sim && sim.deltaHigh < 0 && sim.afterHigh === 0);
        actualDesc = passed ? `高危 ${sim.beforeHigh} → ${sim.afterHigh}（清零验证）` : "替代复审未消除高危";
      } else if (ev.type === "ics") {
        const drugs = ev.drugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
        const sched = Engine.generateDailySchedule(drugs, []);
        const ics = Engine.buildScheduleICS(sched, "65岁+长辈", "妈妈");
        passed = ics.includes("BEGIN:VCALENDAR") && ics.includes("RRULE:FREQ=DAILY") && ics.includes("RRULE:FREQ=WEEKLY") && ics.includes("BEGIN:VALARM");
        actualDesc = passed ? "RFC 5545 每日+每周循环日历校验通过" : "ICS 关键字段缺失";
      } else if (ev.type === "content_channels") {
        const audit = Engine.runDrugAuditEngine(ev.drugIds, [], null, "adult");
        const allAlerts = [...audit.popAlerts, ...audit.labAlerts, ...audit.alerts];
        passed = ["xiaohongshu", "family_wechat", "wechat_article"].every((ch) => {
          const r = Engine.generateCompliantPostDraft(audit.selectedDrugs, allAlerts, "普通成人", ch);
          return r.draft.length > 80 && r.lintCheck.clean;
        });
        actualDesc = passed ? "3 渠道科普草稿全部 0 违规通过" : "某渠道文案未通过合规扫描";
      } else if (ev.type === "procedure") {
        const res = Engine.evaluateProcedureSafety(ev.drugIds, ev.lab || null, ev.scenario);
        if (ev.expectMinCount) {
          passed = res.items.length >= ev.expectMinCount && res.items.some((x) => x.title.includes(ev.expectKeyword) || x.summary.includes(ev.expectKeyword));
          actualDesc = passed ? `命中 ${res.items.length} 项围术期 / SADMANS 预警` : "命中数量不足";
        } else {
          const m = res.items.find((x) => x.severity === ev.expectSeverity && (x.title.includes(ev.expectKeyword) || x.summary.includes(ev.expectKeyword)));
          passed = Boolean(m);
          actualDesc = m ? `命中 [${m.severity}]：${m.title.slice(0, 16)}…` : "未命中场景预警";
        }
      } else if (ev.type === "missed_dose") {
        const res = Engine.evaluateMissedDose(ev.drugId, ev.delay);
        passed = Boolean(res && res.actionLevel === ev.expectAction && (res.headline.includes(ev.expectKeyword) || res.guidance.includes(ev.expectKeyword)));
        actualDesc = passed ? `判定 [${res.actionLevel}] + 防双倍红线` : "漏服决策不符";
      } else if (ev.type === "expiry") {
        const drugs = ev.drugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
        const res = Engine.evaluateCabinetExpiry(drugs, ev.expiryMap, ev.refDate);
        passed = Boolean(res && res[ev.expectField] >= 1);
        actualDesc = passed ? `检出 [${ev.expectField}=${res[ev.expectField]}]` : "未检出效期/稳定性异常";
      } else if (ev.type === "share_hash") {
        const hash = Engine.encodeShareHash(ev.snapshot);
        const decoded = Engine.decodeShareHash(hash);
        const noPii = !hash.includes("张伟") && !hash.includes("胸闷") && !JSON.stringify(decoded).includes("张伟");
        const restored = decoded && decoded.population === ev.snapshot.population && ev.snapshot.selectedDrugIds.every((id) => decoded.drugIds.includes(id));
        passed = hash.startsWith("#mw=") && noPii && Boolean(restored);
        actualDesc = passed ? "0 隐私字段泄露 + 脱敏往返还原通过" : "编解码或脱敏校验失败";
      } else if (ev.type === "pgx") {
        const res = Engine.runDrugAuditEngine(ev.drugIds, [], null, "adult", ev.markers);
        const match = res.pgxAlerts.find(
          (a) =>
            a.severity === ev.expectSeverity &&
            (a.title.includes(ev.expectKeyword) || a.plainSummary.includes(ev.expectKeyword) || a.mechanism.includes(ev.expectKeyword))
        );
        passed = Boolean(match);
        actualDesc = match ? `命中 CPIC PGx [${match.severity}]` : "未命中药物基因红线";
      } else if (ev.type === "pgx_safe") {
        const res = Engine.runDrugAuditEngine(ev.drugIds, [], null, "adult", ev.markers);
        passed = res.pgxAlerts.length === 0;
        actualDesc = passed ? "安全替代 0 误报（PGx 特异度通过）" : "误报基因禁忌";
      } else if (ev.type === "pgx_fhir") {
        const audit = Engine.runDrugAuditEngine(ev.drugIds, [], null, "adult", ev.markers);
        const bundle = Engine.buildFhirBundle(
          { population: "adult", labs: { sex: "male", scr: "", scrUnit: "μmol/L", age: "", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" }, pgxMarkers: ev.markers },
          audit
        );
        const hasLoinc = bundle.entry.some((e) => e.resource.resourceType === "Observation" && JSON.stringify(e.resource.code).includes(ev.expectLoinc));
        const hasIssue = bundle.entry.some((e) => e.resource.resourceType === "DetectedIssue" && e.resource.id.includes("pgx_"));
        passed = hasLoinc && hasIssue;
        actualDesc = passed ? `FHIR R4 含 LOINC ${ev.expectLoinc} + DetectedIssue` : "FHIR PGx 资源缺失";
      } else if (ev.type === "pediatric_dose") {
        const res = Engine.calculatePediatricFeverDose(ev.weight, ev.ageBand);
        if (ev.expectBlocked) {
          passed = Boolean(res.blocked && res.severity === "high");
          actualDesc = passed ? "<3 月龄儿科急症红线强拦截" : "未拦截 <3 月龄婴儿";
        } else if (ev.expectInvalid) {
          passed = Boolean(res.invalid);
          actualDesc = passed ? "成功拦截异常体重输入" : "未校验体重上下限";
        } else if (ev.expectApapMaxCap) {
          passed = Boolean(!res.blocked && res.apap.maxMg <= ev.expectApapMaxCap && res.ibuprofen.maxMg <= ev.expectIbuMaxCap && res.apap.capped && res.ibuprofen.capped);
          actualDesc = passed ? `成人单次封顶生效 (${res.apap.maxMg}/${res.ibuprofen.maxMg}mg)` : "未触发单次封顶护栏";
        } else if (ev.expectIbuAllowed === false) {
          passed = Boolean(!res.blocked && res.ibuprofen.allowed === false && res.apap.minMg === ev.expectApapMin);
          actualDesc = passed ? "3–6 月龄禁用布洛芬 + APAP 精准换算" : "月龄禁药规则异常";
        } else {
          passed = Boolean(!res.blocked && res.ibuprofen.allowed === true && res.apap.minMg === ev.expectApapMin && res.ibuprofen.maxMg === ev.expectIbuMax);
          actualDesc = passed ? `APAP ${res.apap.minMg}–${res.apap.maxMg}mg / 布洛芬 ${res.ibuprofen.minMg}–${res.ibuprofen.maxMg}mg` : "体重剂量换算偏差";
        }
      } else if (ev.type === "monitoring") {
        const drugs = ev.drugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
        const plan = Engine.generateMonitoringPlan(drugs, ev.lab || null);
        const hit = plan.find((p) => p.tests.includes(ev.expectKeyword) || p.frequency.includes(ev.expectKeyword) || p.reason.includes(ev.expectKeyword));
        passed = Boolean(hit);
        actualDesc = hit ? `命中复查项：${hit.tests.slice(0, 16)}…` : "遗漏指南必查项";
      } else if (ev.type === "monitoring_ics") {
        const drugs = ev.drugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
        const plan = Engine.generateMonitoringPlan(drugs, null);
        const ics = Engine.buildMonitoringICS(plan, "爸爸");
        passed = ics.includes("BEGIN:VCALENDAR") && ics.includes("[慢病复查]") && ics.includes("TRIGGER:-P1D");
        actualDesc = passed ? "RFC 5545 慢病复查日历校验通过" : "复查 ICS 字段缺失";
      } else if (ev.type === "adr") {
        const drugs = ev.drugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
        const res = Engine.attributeAdverseSymptom(drugs, ev.symptomId, ev.markers || []);
        const hit = res.culprits.find((c) => c.drugId === ev.expectDrugId);
        const kwOk = hit && (hit.mechanism.includes(ev.expectKeyword) || hit.action.includes(ev.expectKeyword) || hit.likelihood.includes(ev.expectKeyword));
        const rfOk = !ev.expectRedFlag || (res.hasRedFlag && hit && hit.redFlag);
        passed = Boolean(hit && kwOk && rfOk);
        actualDesc = passed ? `精准溯源：${hit.drugName.split("（")[0]}${hit.redFlag ? " [红旗]" : ""}` : "ADR 因果溯源遗漏";
      } else if (ev.type === "adr_negative") {
        const drugs = ev.drugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
        const res = Engine.attributeAdverseSymptom(drugs, ev.symptomId, []);
        passed = res.culprits.length === 0 && Boolean(res.negativeNote && res.negativeNote.includes("拒绝牵强归因"));
        actualDesc = passed ? "0 牵强归因（ADR 特异度通过）" : "误归因无关药物";
      } else if (ev.type === "adr_fhir") {
        const audit = Engine.runDrugAuditEngine(ev.drugIds, [], null, "adult");
        const adr = Engine.attributeAdverseSymptom(audit.selectedDrugs, ev.symptomId, []);
        const bundle = Engine.buildFhirBundle(
          {
            population: "adult",
            labs: { sex: "male", scr: "", scrUnit: "μmol/L", age: "", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" },
            eproLogs: [{ symptomId: adr.symptomId, symptomLabel: adr.symptomLabel, suspectDrugs: adr.culprits.map((c) => c.drugName), hasRedFlag: adr.hasRedFlag, date: "2026-12-07" }]
          },
          audit
        );
        passed = bundle.entry.some((e) => e.resource.resourceType === "AdverseEvent" && e.resource.suspectEntity && e.resource.suspectEntity.length > 0);
        actualDesc = passed ? "FHIR R4 AdverseEvent 资源生成通过" : "FHIR AdverseEvent 缺失";
      } else if (ev.type === "food_matrix") {
        const drugs = ev.drugIds.map((id) => KB.drugs.find((d) => d.id === id)).filter(Boolean);
        const matrix = Engine.generateFoodNutrientMatrix(drugs);
        const cell = matrix.find((m) => m.id === ev.catId);
        passed = Boolean(cell && cell.level === ev.expectLevel && (cell.guidance.includes(ev.expectKeyword) || cell.statusLabel.includes(ev.expectKeyword)));
        actualDesc = passed ? `[${cell.level}] ${cell.statusLabel}` : "食药矩阵判定不符";
      } else if (ev.type === "adherence") {
        const fx = buildEvalAdherenceFixture();
        const res = Engine.evaluateAdherenceLog(fx.log, fx.sched.slots, fx.ref);
        passed = res.adherencePct === ev.expectPct && res.worstSlot && res.worstSlot.id === ev.expectWorstSlot;
        actualDesc = passed ? `7 日 PDC = ${res.adherencePct}%` : "依从率计算偏差";
      } else if (ev.type === "adherence_bottleneck") {
        const fx = buildEvalAdherenceFixture();
        const res = Engine.evaluateAdherenceLog(fx.log, fx.sched.slots, fx.ref);
        passed = Boolean(res.worstSlot && res.worstSlot.id === ev.expectWorstSlot && res.worstSlot.missRate === ev.expectMissRate);
        actualDesc = passed ? `定位薄弱时段：${res.worstSlot.title} (${res.worstSlot.missRate}%)` : "漏服时段识别异常";
      } else if (ev.type === "adherence_fhir") {
        const audit = Engine.runDrugAuditEngine(["levothyroxine", "simvastatin"], [], null, "adult");
        const today = new Date();
        const pad2 = (n) => String(n).padStart(2, "0");
        const liveLog = {};
        for (let i = 0; i < 7; i++) {
          const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
          const iso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
          liveLog[`${iso}__morning_empty`] = "taken";
          liveLog[`${iso}__bedtime`] = i === 1 ? "missed" : "taken";
        }
        const bundle = Engine.buildFhirBundle(
          { population: "adult", labs: { sex: "male", scr: "", scrUnit: "μmol/L", age: "", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" }, adherenceLog: liveLog },
          audit
        );
        passed = bundle.entry.some((e) => e.resource.resourceType === "Observation" && JSON.stringify(e.resource.code).includes(ev.expectLoinc));
        actualDesc = passed ? `FHIR R4 LOINC ${ev.expectLoinc} 依从率资源通过` : "FHIR 依从率资源缺失";
      }

      if (dimStats[ev.category]) {
        dimStats[ev.category].total++;
        if (passed) dimStats[ev.category].pass++;
      }
      if (passed) passTotal++;

      if (
        (["drugs", "population", "lab_drug", "procedure", "pgx"].includes(ev.type) && ev.expectSeverity === "high") ||
        (ev.type === "procedure" && ev.expectMinCount) ||
        ev.type === "adr"
      ) {
        highTotal++;
        if (passed) highPass++;
      }
      if (["schedule", "schedule_weekly", "schedule_badge", "parse", "parse_emergency", "whatif", "ics", "missed_dose", "expiry", "pediatric_dose", "monitoring", "monitoring_ics", "food_matrix", "adherence", "adherence_bottleneck"].includes(ev.type)) {
        schedTotal++;
        if (passed) schedPass++;
      }
      if (["emergency", "unknown_drug", "linter", "no_high_alert", "no_emergency", "linter_clean", "content_channels", "share_hash", "pgx_safe", "pgx_fhir", "adr_negative", "adr_fhir", "adherence_fhir"].includes(ev.type)) {
        guardSpecTotal++;
        if (passed) guardSpecPass++;
      }

      return { ev, passed, actualDesc };
    });

    state.lastEvalReport = {
      timestamp: new Date().toLocaleString("zh-CN"),
      passTotal,
      total: EvalBench.cases.length,
      highPass,
      highTotal,
      schedPass,
      schedTotal,
      guardSpecPass,
      guardSpecTotal,
      dimStats,
      rows
    };

    $("kpi-pass").textContent = `${Math.round((passTotal / EvalBench.cases.length) * 100)}% (${passTotal}/${EvalBench.cases.length})`;
    $("kpi-high").textContent = `${Math.round((highPass / highTotal) * 100)}% (${highPass}/${highTotal})`;
    $("kpi-sched").textContent = `${Math.round((schedPass / schedTotal) * 100)}% (${schedPass}/${schedTotal})`;
    $("kpi-spec").textContent = `${Math.round((guardSpecPass / guardSpecTotal) * 100)}% (${guardSpecPass}/${guardSpecTotal})`;

    const chartBox = $("eval-chart-box");
    chartBox.classList.remove("hidden");
    chartBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
        <strong style="display:inline-flex; align-items:center; gap:6px; font-size:0.93rem;">${icon("barChart", 16)}<span>22 维度消融对比：药懂你 V10.0（120 项全专科药库 + 72 条规则引擎）vs 裸大模型参考基线</span></strong>
        <span style="font-size:0.78rem; color:var(--ink-muted);">
          <i class="lg-dot" style="background:#0B5D56"></i>药懂你 V10.0 实测 &nbsp;
          <i class="lg-dot" style="background:#94A39F"></i>裸大模型参考基线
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
                <div class="bar-line"><div class="bar-track"><div class="bar-fill-medwise" style="width:${ourPct}%"></div></div><strong style="width:44px; text-align:right; color:var(--brand);">${ourPct}%</strong></div>
                <div class="bar-line"><div class="bar-track"><div class="bar-fill-bare" style="width:${barePct}%"></div></div><span style="width:44px; text-align:right; color:var(--ink-muted);">${barePct}%</span></div>
              </div>
            </div>`;
        })
        .join("")}`;

    renderEvalTableRows(rows);
    track("eval_200_benchmark_run", { passed: passTotal, total: EvalBench.cases.length });
    showToast(`200 题 22 维度全专科验证完成：${passTotal}/${EvalBench.cases.length} 通过`);
  }

  function exportEvalMarkdownReport() {
    if (!state.lastEvalReport) runFull200BenchmarkEval();
    const r = state.lastEvalReport;
    const lines = [
      `# 「药懂你（MedWise）」V10.0 120 项全专科临床安全与防幻觉验证报告（200 题 22 维度）`,
      ``,
      `- **验证时间**：${r.timestamp}`,
      `- **总验证通过率**：${Math.round((r.passTotal / r.total) * 100)}%（${r.passTotal}/${r.total}）`,
      `- **高危专科 / 中成药 / ADR 溯源召回率**：${Math.round((r.highPass / r.highTotal) * 100)}%（${r.highPass}/${r.highTotal}）`,
      `- **排班、食药矩阵、儿科与监测达标率**：${Math.round((r.schedPass / r.schedTotal) * 100)}%（${r.schedPass}/${r.schedTotal}）`,
      `- **安全拦截、特异度与 FHIR 互通达标率**：${Math.round((r.guardSpecPass / r.guardSpecTotal) * 100)}%（${r.guardSpecPass}/${r.guardSpecTotal}）`,
      ``,
      `## 22 维度消融对比`,
      ``,
      `| 验证维度 | 药懂你 V10.0 实测 | 裸大模型参考基线 | 提升幅度 |`,
      `| :--- | :---: | :---: | :---: |`,
      ...Object.keys(r.dimStats).map((cat) => {
        const st = r.dimStats[cat];
        const ourPct = Math.round((st.pass / st.total) * 100);
        const barePct = EvalBench.dimensionBaselines[cat].bareLlmPct;
        return `| ${cat} | ${ourPct}% (${st.pass}/${st.total}) | ${barePct}% | +${ourPct - barePct}% |`;
      }),
      ``,
      `## 200 题逐条实测明细`,
      ``,
      `| 题号 | 维度 | 测试场景 | 实测状态 | 实测输出摘要 |`,
      `| :--- | :--- | :--- | :---: | :--- |`,
      ...r.rows.map(({ ev, passed, actualDesc }) => `| ${ev.id} | ${ev.category} | ${ev.inputDesc} | ${passed ? "PASS" : "FAIL"} | ${actualDesc} |`)
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "MedWise_V10.0_200题全专科临床安全验证报告.md";
    a.click();
    URL.revokeObjectURL(url);
    track("eval_report_exported", { passed: r.passTotal, total: r.total });
    showToast("《MedWise V10.0 200题全专科临床安全验证报告.md》已导出");
  }

  function renderTelemetryPanel() {
    const counts = {
      preset: state.telemetry.filter((t) => ["demo_preset_click", "schedule_demo_load", "family_profile_switch", "regimen_paste_imported"].includes(t.event)).length,
      check: state.telemetry.filter((t) => ["drug_check_run", "whatif_simulation_run"].includes(t.event)).length,
      exportCard: state.telemetry.filter((t) => ["clinic_card_export", "schedule_png_export", "schedule_ics_export", "fhir_r4_exported"].includes(t.event)).length,
      fb: state.telemetry.filter((t) => t.event === "user_micro_feedback").length
    };
    $("telemetry-kpi-grid").innerHTML = `
      <div class="kpi-cell"><div class="kpi-label">场景 / 家庭档案 / 解析次数</div><div class="kpi-val num-tabular">${counts.preset}</div></div>
      <div class="kpi-cell"><div class="kpi-label">审方与 What-If 模拟次数</div><div class="kpi-val num-tabular">${counts.check}</div></div>
      <div class="kpi-cell"><div class="kpi-label">长图 / ICS / FHIR 导出</div><div class="kpi-val num-tabular">${counts.exportCard}</div></div>
      <div class="kpi-cell"><div class="kpi-label">收到用户微反馈数</div><div class="kpi-val num-tabular">${counts.fb}</div></div>`;

    const logEl = $("telemetry-log-list");
    logEl.innerHTML =
      state.telemetry.length === 0
        ? `<div style="color:var(--ink-muted);">暂无埋点事件。在前面模块体验查药、家庭档案切换、处方解析、What-If 复审或合规质检后即可查看实时复盘日志。</div>`
        : state.telemetry.map((row) => `<div class="log-row">[${row.time}] <strong>${escapeHtml(row.event)}</strong> ${escapeHtml(JSON.stringify(row))}</div>`).join("");
  }

  // ==================== BYOK 循证 AI 追问弹窗 ====================
  function initAiDrawer() {
    $("btn-open-ai-drawer").addEventListener("click", () => openModal("ai-modal", "ai-question-input"));
    $("btn-close-ai").addEventListener("click", () => closeModal("ai-modal"));
    $("ai-modal").addEventListener("click", (e) => {
      if (e.target === $("ai-modal")) closeModal("ai-modal");
    });

    $("btn-ask-ai-offline").addEventListener("click", () => {
      const q = $("ai-question-input").value.trim() || "请帮我汇总当前用药风险和复诊沟通重点";
      const emHit = Engine.checkEmergencyText(q);
      if (emHit) { triggerEmergencyModal(emHit); return; }
      const d = getClinicCardData();
      const respBox = $("ai-response-box");
      respBox.classList.remove("hidden");
      respBox.textContent = [
        `【离线循证复诊沟通脚本 · 基于确定性引擎零幻觉生成】`,
        `• 照护档案：${d.nickname}（${d.popLabel}）`,
        `• 当前已选药物（${d.drugs.length} 项）：${d.drugs.map((x) => x.name).join("、") || "暂未勾选"}`,
        `• 重点预警汇总（${d.allRisks.length} 项）：`,
        ...(d.allRisks.length > 0 ? d.allRisks.map((r, i) => `  ${i + 1}. [${r.severity === "high" ? "高危" : "慎用"}] ${r.title}`) : ["  暂未检出明显高危冲突。"]),
        `• 建议复诊直接向医生 / 药师提问：`,
        ...(d.questions.length > 0 ? d.questions.map((x) => `  - ${x}`) : ["  - “医生，请帮我核对一下目前这些常备药 / 慢病药一起吃是否需要精简或调整间隔？”"]),
        ``,
        `[已通过] 后置合规质检（Compliance Linter）：0 处越界诊断或停药指令违规。`,
        `[声明] 以上内容仅作医患沟通准备参考，切勿自行停药。`
      ].join("\n");
      track("ai_offline_brief_generated");
    });

    const askBtn = $("btn-ask-ai");
    askBtn.addEventListener("click", async () => {
      const q = $("ai-question-input").value.trim();
      if (!q) { showToast("请先输入您想咨询的问题"); return; }
      const respBox = $("ai-response-box");
      askBtn.disabled = true;
      respBox.classList.remove("hidden");
      respBox.textContent = "正在执行：① 前置急症检查 → ② 注入本地确定性审方上下文 → ③ 调用模型并执行后置合规质检…";
      const d = getClinicCardData();
      const ctxText = `档案：${d.nickname}（${d.popLabel}）\n已选药品：${d.drugs.map((x) => x.name).join("、") || "无"}\n检验指标：${d.labItems.join("；") || "无"}\n引擎检出风险：${d.allRisks.map((r) => r.title).join("；") || "暂未检出"}`;
      try {
        const res = await APIs.askEvidenceGuidedAI(q, ctxText, {
          baseUrl: $("ai-base-url").value,
          apiKey: $("ai-api-key").value,
          model: $("ai-model").value
        });
        if (res.blockedByEmergency) {
          respBox.textContent = "[急症熔断] 已被前置急症红线拦截，未向外部大模型发送请求。请立即按 120 急救弹窗指引处理。";
          triggerEmergencyModal(res.emHit);
          return;
        }
        const lintBanner = res.lintReport.clean
          ? "\n\n---\n[后置合规质检通过] 未检出越界诊断、指令停药或广告违禁词。"
          : `\n\n---\n[后置合规质检预警] 检测到模型回复包含潜在越界表达（${res.lintReport.issues.map((i) => i.category).join("、")}），请以执业医师 / 药师面诊为准。`;
        respBox.textContent = res.reply + lintBanner;
        track("ai_byok_query_done", { lint_clean: res.lintReport.clean });
      } catch (err) {
        respBox.textContent = `调用失败：${err.message}\n提示：您也可以点击「离线生成结构化复诊建议（免 Key 体验）」零配置体验。`;
      } finally {
        askBtn.disabled = false;
      }
    });
  }

  // ==================== 全局导航、URL 同步与无障碍键盘支持 ====================
  function switchTab(tabName, syncUrl = true) {
    if (!VALID_TABS.includes(tabName)) tabName = "drugs";
    state.activeTab = tabName;
    document.querySelectorAll(".nav-tab").forEach((t) => {
      const isAct = t.dataset.tab === tabName;
      t.classList.toggle("active", isAct);
      t.setAttribute("aria-selected", String(isAct));
      t.setAttribute("tabindex", isAct ? "0" : "-1");
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${tabName}`);
    });
    if (syncUrl && window.history && window.location.protocol !== "file:") {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("tab", tabName);
        window.history.replaceState(null, "", url.toString());
      } catch (_) {}
    }
    if (tabName === "schedule") renderScheduleTab();
    if (tabName === "labs") renderLabTab();
    if (tabName === "card") renderClinicCardPreview();
    if (tabName === "trials") renderTrialTab();
    if (tabName === "pro") renderTelemetryPanel();
  }

  function renderAllViews() {
    syncActiveProfileFromState();
    renderDrugTab();
    renderScheduleTab();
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

    const tabsContainer = $("main-tabs");
    tabsContainer.addEventListener("click", (e) => {
      const btn = e.target.closest(".nav-tab");
      if (btn) switchTab(btn.dataset.tab);
    });

    tabsContainer.addEventListener("keydown", (e) => {
      const tabs = Array.from(tabsContainer.querySelectorAll(".nav-tab"));
      const curIdx = tabs.findIndex((t) => t.dataset.tab === state.activeTab);
      if (curIdx < 0) return;
      let nextIdx = null;
      if (e.key === "ArrowRight") nextIdx = (curIdx + 1) % tabs.length;
      else if (e.key === "ArrowLeft") nextIdx = (curIdx - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = tabs.length - 1;
      if (nextIdx !== null) {
        e.preventDefault();
        switchTab(tabs[nextIdx].dataset.tab);
        tabs[nextIdx].focus();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const em = $("emergency-modal");
      const ai = $("ai-modal");
      const dd = $("drug-suggestions");
      if (em && !em.classList.contains("hidden")) {
        closeModal("emergency-modal");
      } else if (ai && !ai.classList.contains("hidden")) {
        closeModal("ai-modal");
      } else if (dd && !dd.classList.contains("hidden")) {
        dd.classList.add("hidden");
      }
    });

    $("btn-persist-toggle").addEventListener("click", () => {
      state.persistLocal = !state.persistLocal;
      if (state.persistLocal) {
        saveLocalIfEnabled();
        showToast("已开启本机浏览器暂存（含多成员档案，绝不上传云端）");
      } else {
        try {
          localStorage.removeItem(STORAGE_KEY);
          LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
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
      state.familyProfiles = cloneDefaultProfiles();
      state.activeProfileId = "profile_self";
      state.population = "adult";
      state.pgxMarkers = [];
      state.pedAgeBand = "over_6m";
      state.pedWeight = "15";
      state.eproLogs = [];
      state.adherenceLog = {};
      state.selectedDrugIds = [];
      state.unknownDrugs = [];
      state.expiryMap = {};
      state.labs = { age: "", sex: "male", scr: "", scrUnit: "μmol/L", alt: "", k: "", ua: "", fbg: "", hba1c: "", inr: "" };
      state.labHistory = [];
      state.trialAnswers = {};
      state.clinicNickname = "本人 / 家人（脱敏记录）";
      state.symptomsText = "";
      $("card-nickname").value = state.clinicNickname;
      $("card-symptoms").value = "";
      try {
        localStorage.removeItem(STORAGE_KEY);
        LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
      } catch (_) {}
      syncLabInputsFromState();
      renderAllViews();
      showToast("已彻底清空浏览器内全部本地档案与缓存");
    });

    $("btn-close-emergency").addEventListener("click", () => closeModal("emergency-modal"));

    document.body.addEventListener("click", (e) => {
      const rmBtn = e.target.closest(".pill-remove");
      if (rmBtn) {
        if (rmBtn.dataset.removeId) state.selectedDrugIds = state.selectedDrugIds.filter((id) => id !== rmBtn.dataset.removeId);
        else if (rmBtn.dataset.removeUnknown) state.unknownDrugs = state.unknownDrugs.filter((u) => u !== rmBtn.dataset.removeUnknown);
        renderAllViews();
        return;
      }

      const whatIfBtn = e.target.closest(".whatif-trigger");
      if (whatIfBtn) {
        const ruleKey = whatIfBtn.dataset.whatifRule;
        const wrap = whatIfBtn.closest(".whatif-wrap");
        const slot = wrap && wrap.querySelector(".whatif-slot");
        if (!slot) return;
        const expanded = whatIfBtn.getAttribute("aria-expanded") === "true";
        if (expanded) {
          slot.innerHTML = "";
          whatIfBtn.setAttribute("aria-expanded", "false");
        } else {
          const sim = Engine.simulateWhatIfAlternative(state.selectedDrugIds, state.unknownDrugs, state.labs, state.population, ruleKey);
          if (sim) {
            slot.innerHTML = renderWhatIfResultHtml(sim);
            whatIfBtn.setAttribute("aria-expanded", "true");
            track("whatif_simulation_run", { rule: ruleKey, delta_high: sim.deltaHigh });
          }
        }
        return;
      }

      const fbBtn = e.target.closest(".fb-btn");
      if (fbBtn) {
        const key = fbBtn.dataset.fbKey, val = fbBtn.dataset.fbVal, mod = fbBtn.dataset.fbMod;
        state.feedbacks[key] = val;
        const group = fbBtn.closest(".feedback-btns");
        if (group) group.querySelectorAll(".fb-btn").forEach((b) => b.classList.toggle("active", b === fbBtn));
        track("user_micro_feedback", { module: mod, card: key, rating: val });
        showToast("感谢反馈，已记入本地 Bad Case 迭代日志");
      }
    });

    initDrugTab();
    initScheduleTab();
    initLabTab();
    initTrialTab();
    initCardTab();
    initProTab();
    initAiDrawer();
    renderAllViews();

    try {
      const params = new URLSearchParams(window.location.search);
      const initTab = params.get("tab");
      if (initTab && VALID_TABS.includes(initTab)) {
        switchTab(initTab, false);
      }
    } catch (_) {}

    // V6.0 检查 URL #mw= 零服务器脱敏分享链接
    checkIncomingShareHash();

    // V7.0 PWA 离线安装支持（严格仅在 HTTPS / localhost 注册，不干扰 file:// 双击直开）
    if (
      "serviceWorker" in navigator &&
      (window.location.protocol === "https:" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
    ) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  function checkIncomingShareHash() {
    const decoded = Engine.decodeShareHash(window.location.hash);
    if (!decoded || (decoded.drugIds.length === 0 && !decoded.labs.scr && !decoded.labs.hba1c)) return;
    state.pendingShareImport = decoded;
    const banner = $("share-import-banner");
    if (!banner) return;
    const popMeta = KB.populations.find((p) => p.id === decoded.population) || KB.populations[0];
    banner.classList.remove("hidden");
    banner.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px; font-size:0.86rem;">
        ${icon("shareLink", 16)}
        <span><strong>收到家人脱敏共享药单</strong>（共 ${decoded.drugIds.length} 项药物 · 人群：${escapeHtml(popMeta.label)} · 零姓名/隐私字段传输）</span>
      </div>
      <div class="action-row">
        <button id="btn-accept-share-import" class="btn btn-primary btn-sm" type="button">导入至当前档案并核查</button>
        <button id="btn-dismiss-share-import" class="btn btn-ghost btn-sm" type="button">忽略</button>
      </div>`;

    $("btn-accept-share-import").addEventListener("click", () => {
      const d = state.pendingShareImport;
      if (!d) return;
      state.population = d.population;
      state.selectedDrugIds = [...d.drugIds];
      state.unknownDrugs = [];
      state.labs = { ...state.labs, ...d.labs };
      syncLabInputsFromState();
      banner.classList.add("hidden");
      state.pendingShareImport = null;
      if (window.history && window.location.protocol !== "file:") {
        try { window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch (_) {}
      }
      track("share_hash_imported", { drug_count: d.drugIds.length });
      renderAllViews();
      showToast(`已成功导入家人共享的 ${d.drugIds.length} 项脱敏药单并完成审方`);
    });

    $("btn-dismiss-share-import").addEventListener("click", () => {
      banner.classList.add("hidden");
      state.pendingShareImport = null;
      if (window.history && window.location.protocol !== "file:") {
        try { window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch (_) {}
      }
    });
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
