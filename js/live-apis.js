/**
 * 「药懂你（MedWise）」V2.0 / V2.5 真实权威公开 API 与可选 BYOK 循证 AI 适配层
 *  1. ClinicalTrials.gov REST API v2（全球/中国在招临床试验实时检索）
 *  2. OpenFDA Drug Event FAERS API（真实世界不良事件 Top 报告实时聚合）
 *  3. 可选 BYOK 循证 AI 自由问答（前置急症拦截 → 本地知识库强注入 → 后置合规扫描）
 */

window.MEDWISE_APIS = (function () {
  async function fetchWithTimeout(url, options = {}, timeoutMs = 9000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      return resp;
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }

  // 1. 实时查询 ClinicalTrials.gov API v2
  async function fetchLiveClinicalTrials(rawQuery, chinaOnly = true) {
    const KB = window.MEDWISE_KB;
    const trimmed = (rawQuery || "").trim();
    const mapped = KB.diseaseQueryMap[trimmed] || trimmed || "Type 2 Diabetes";

    const params = new URLSearchParams({
      "query.cond": mapped,
      "filter.overallStatus": "RECRUITING",
      pageSize: "6",
      format: "json"
    });
    if (chinaOnly) {
      params.set("query.locn", "China");
    }

    const url = `https://clinicaltrials.gov/api/v2/studies?${params.toString()}`;
    const resp = await fetchWithTimeout(url, {}, 9000);
    if (!resp.ok) {
      throw new Error(`ClinicalTrials API 返回 HTTP ${resp.status}`);
    }
    const json = await resp.json();
    const studies = (json.studies || []).map((s) => {
      const p = s.protocolSection || {};
      const idMod = p.identificationModule || {};
      const statusMod = p.statusModule || {};
      const designMod = p.designModule || {};
      const sponsorMod = p.sponsorCollaboratorsModule || {};
      const eligMod = p.eligibilityModule || {};
      const locMod = p.contactsLocationsModule || {};

      const locations = locMod.locations || [];
      const chinaCities = [
        ...new Set(
          locations
            .filter((loc) => (loc.country || "").toLowerCase().includes("china"))
            .map((loc) => loc.city)
            .filter(Boolean)
        )
      ].slice(0, 5);

      return {
        nctId: idMod.nctId || "N/A",
        title: idMod.briefTitle || "未命名临床试验",
        status: statusMod.overallStatus || "RECRUITING",
        phases: (designMod.phases || ["未标注分期"]).join(" / "),
        sponsor: sponsorMod.leadSponsor?.name || "公开申办方",
        minAge: eligMod.minimumAge || "未限",
        maxAge: eligMod.maximumAge || "未限",
        criteriaSnippet: (eligMod.eligibilityCriteria || "").slice(0, 360),
        chinaCities,
        totalSites: locations.length,
        studyUrl: `https://clinicaltrials.gov/study/${idMod.nctId || ""}`
      };
    });

    return {
      queryUsed: mapped,
      chinaOnly,
      totalCount: json.totalCount || studies.length,
      studies
    };
  }

  // 2. 实时查询 OpenFDA FAERS 公开不良事件聚合统计
  async function fetchLiveOpenFdaFaers(drugEnName) {
    const cleanName = String(drugEnName || "ATORVASTATIN").trim().toUpperCase();
    const url = `https://api.fda.gov/drug/event.json?search=patient.drug.medicinalproduct:"${encodeURIComponent(
      cleanName
    )}"&count=patient.reaction.reactionmeddrapt.exact&limit=8`;

    const resp = await fetchWithTimeout(url, {}, 8500);
    if (!resp.ok) {
      throw new Error(`OpenFDA API 返回 HTTP ${resp.status}`);
    }
    const json = await resp.json();
    return {
      drug: cleanName,
      disclaimer: json.meta?.disclaimer || "OpenFDA FAERS 自发呈报统计数据，不代表因果关系或真实发生率。",
      lastUpdated: json.meta?.last_updated || "",
      results: (json.results || []).map((r) => ({
        term: r.term,
        count: r.count
      }))
    };
  }

  // 3. 可选 BYOK 循证 AI 追问（内置前置急症拦截 + 知识库强约束 + 后置合规 Linter）
  async function askEvidenceGuidedAI(userQuestion, auditContextText, aiConfig) {
    const Engine = window.MEDWISE_ENGINE;

    // Step 1：前置急症红线拦截（0 毫秒熔断，绝不送给大模型）
    const emHit = Engine.checkEmergencyText(userQuestion);
    if (emHit) {
      return { blockedByEmergency: true, emHit };
    }

    if (!aiConfig || !aiConfig.apiKey || !aiConfig.baseUrl) {
      throw new Error("请先在右上角「AI自由问答接入」中填入有效的 API Base URL 与 API Key。");
    }

    const systemPrompt = [
      "你是「药懂你（MedWise）」的家庭合理用药与健康科普辅助助手。",
      "严格遵守以下铁律：",
      "1. 【循证约束】优先依据下方提供的本地确定性审方引擎报告回答，禁止编造未提及的禁忌或药物成分；对知识库未收录的偏方/药物须明确声明暂未收录、请咨询执业药师。",
      "2. 【非诊疗红线】严禁做出疾病确诊，严禁指令患者停药或自行调整剂量。所有风险提示必须提醒“切勿自行停药，请携记录咨询执业医师/药师”。",
      "3. 【清晰结构】使用通俗易懂的短段落（适合普通家庭阅读），最后附 1-2 句建议向医生提问的话术。",
      "",
      "=== 当前用户浏览器本地确定性审方上下文 ===",
      auditContextText || "用户当前尚未在列表中勾选药物或填写化验指标。"
    ].join("\n");

    const endpoint = aiConfig.baseUrl.replace(/\/+$/, "") + "/chat/completions";
    const resp = await fetchWithTimeout(
      endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${aiConfig.apiKey.trim()}`
        },
        body: JSON.stringify({
          model: (aiConfig.model || "deepseek-chat").trim(),
          temperature: 0.2,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userQuestion }
          ]
        })
      },
      25000
    );

    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => "");
      throw new Error(`AI 接口返回 HTTP ${resp.status}：${errTxt.slice(0, 140)}`);
    }

    const data = await resp.json();
    const reply = data.choices?.[0]?.message?.content || "接口未返回文本内容。";

    // Step 4：后置合规自审（Compliance Linter）
    const lintReport = Engine.lintMedicalText(reply);
    return {
      blockedByEmergency: false,
      reply,
      lintReport
    };
  }

  return {
    fetchLiveClinicalTrials,
    fetchLiveOpenFdaFaers,
    askEvidenceGuidedAI
  };
})();
