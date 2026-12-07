/**
 * 「药懂你（MedWise）」V4.0 原生 SVG 交互式药理知识图谱渲染器
 * 严格遵循 DESIGN.md 临床专论色板（零紫色、零 Emoji、键盘无障碍可点击节点）
 */

window.MEDWISE_GRAPH = (function () {
  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function trimLabel(str, maxLen) {
    const s = String(str);
    return s.length > maxLen ? s.slice(0, maxLen - 1) + "…" : s;
  }

  function iconSvg(name, size = 15) {
    return window.MEDWISE_ICONS ? window.MEDWISE_ICONS.svg(name, size) : "";
  }

  function renderPharmacologyGraph(containerEl, detailEl, selectedDrugs, allAlerts) {
    if (!containerEl) return;

    if (!selectedDrugs || selectedDrugs.length === 0) {
      containerEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${iconSvg("network", 20)}</div>
          <div class="empty-state-body">
            <strong>等待生成药理知识图谱</strong>
            <p>选择上方任意高发场景或搜索添加 2 种及以上药品，系统将在本地实时绘制「药品 → 活性成分 → CYP450 / 靶点 → 风险节点」交互图谱。</p>
          </div>
        </div>`;
      if (detailEl) detailEl.innerHTML = "";
      return;
    }

    // 1. 构建 4 列节点与边
    const colDrugs = selectedDrugs.slice(0, 6).map((d) => ({
      id: `drug:${d.id}`,
      label: trimLabel(d.name.split("（")[0].split(" / ")[0], 10),
      full: d.name,
      sub: d.category,
      desc: `活性成分：${d.ingredientLabels.join("、")}。${d.tip}`,
      kind: d.isPatentWithWestern ? "drug-patent" : "drug",
      tag: d.isPatentWithWestern ? "含西药 / 乙醇复方" : "已选药品"
    }));

    const ingMap = new Map();
    selectedDrugs.slice(0, 6).forEach((d) => {
      d.ingredients.forEach((ing, idx) => {
        const pretty = (d.ingredientLabels[idx] || ing).split("（")[0];
        if (!ingMap.has(ing)) {
          ingMap.set(ing, { id: `ing:${ing}`, key: ing, label: trimLabel(pretty, 10), full: pretty, count: 0, drugs: [] });
        }
        const entry = ingMap.get(ing);
        entry.count++;
        entry.drugs.push(d.name);
      });
    });

    const colIngs = Array.from(ingMap.values())
      .slice(0, 7)
      .map((item) => ({
        ...item,
        kind: item.count >= 2 ? "ing-dup" : "ing",
        tag: item.count >= 2 ? "重复叠加成分" : "活性成分",
        desc:
          item.count >= 2
            ? `重复叠加活性成分：同时存在于 ${item.drugs.join(" + ")}，极易导致过量或不良反应叠加。`
            : `来源于：${item.drugs.join("、")}。`
      }));

    const enzMap = new Map();
    selectedDrugs.slice(0, 6).forEach((d) => {
      (d.enzymes || []).forEach((enz) => {
        if (!enzMap.has(enz)) {
          enzMap.set(enz, { id: `enz:${enz}`, key: enz, label: trimLabel(enz, 12), full: enz, count: 0, drugs: [] });
        }
        const entry = enzMap.get(enz);
        entry.count++;
        entry.drugs.push(d.name);
      });
    });

    const colEnzs = Array.from(enzMap.values())
      .slice(0, 7)
      .map((item) => ({
        ...item,
        kind: item.count >= 2 ? "enz-hub" : "enz",
        tag: item.count >= 2 ? "竞争通路枢纽" : "CYP450 / 作用靶点",
        desc:
          item.count >= 2
            ? `共同代谢酶 / 药理通路竞争节点：涉及 ${item.drugs.join(" + ")}，易引发药动学或药效学相互作用。`
            : `关联药物：${item.drugs.join("、")}。`
      }));

    const activeRisks = (allAlerts || []).filter((a) => a.severity === "high" || a.severity === "medium").slice(0, 6);
    const colRisks =
      activeRisks.length > 0
        ? activeRisks.map((a, idx) => ({
            id: `risk:${idx}`,
            label: trimLabel(a.title.replace(/^[^：:]+[：:]/, ""), 12),
            full: a.title,
            tag: a.severity === "high" ? "高危冲突预警" : "慎用 / 间隔提示",
            desc: `${a.plainSummary}（机制：${a.mechanism}）`,
            kind: a.severity === "high" ? "risk-high" : "risk-med"
          }))
        : [
            {
              id: "risk:safe",
              label: "暂未见高危冲突",
              full: "已收录规则内暂未检出明显高危冲突",
              tag: "规则内安全",
              desc: "当前组合在已收录规则范围内未检出高危药-药或特殊人群禁忌，仍请遵医嘱留意单药贴士。",
              kind: "risk-safe"
            }
          ];

    // 2. 计算 SVG 布局坐标
    const cols = [
      { title: "01 已选药品 / 饮食", x: 98, nodes: colDrugs },
      { title: "02 核心活性成分", x: 318, nodes: colIngs },
      { title: "03 代谢酶 / 靶点通路", x: 538, nodes: colEnzs },
      { title: "04 临床风险结论", x: 768, nodes: colRisks }
    ];

    const maxNodes = Math.max(...cols.map((c) => Math.max(c.nodes.length, 1)));
    const rowH = 56;
    const topOffset = 58;
    const svgW = 892;
    const svgH = Math.max(250, topOffset + maxNodes * rowH + 24);

    const posMap = new Map();
    cols.forEach((col) => {
      const n = col.nodes.length;
      const totalBlockH = n * rowH;
      const startY = topOffset + (svgH - topOffset - 20 - totalBlockH) / 2 + rowH / 2;
      col.nodes.forEach((node, idx) => {
        posMap.set(node.id, { x: col.x, y: startY + idx * rowH, node });
      });
    });

    // 3. 构建连线（严格零紫色）
    const edges = [];
    const ingIdSet = new Set(colIngs.map((x) => x.key));
    const enzIdSet = new Set(colEnzs.map((x) => x.key));

    selectedDrugs.slice(0, 6).forEach((d) => {
      const fromDrug = `drug:${d.id}`;
      d.ingredients.forEach((ing) => {
        if (ingIdSet.has(ing)) {
          const isDup = ingMap.get(ing).count >= 2;
          edges.push({ from: fromDrug, to: `ing:${ing}`, color: isDup ? "#BE123C" : "#0B5D56", width: isDup ? 2.2 : 1.4 });
        }
      });
      (d.enzymes || []).forEach((enz) => {
        if (enzIdSet.has(enz)) {
          const firstIng = d.ingredients.find((i) => ingIdSet.has(i));
          if (firstIng) {
            const isHub = enzMap.get(enz).count >= 2;
            edges.push({ from: `ing:${firstIng}`, to: `enz:${enz}`, color: isHub ? "#B45309" : "#475569", width: isHub ? 2.1 : 1.3 });
          }
        }
      });
    });

    colRisks.forEach((rNode) => {
      if (rNode.kind === "risk-safe") {
        colEnzs.forEach((e) => edges.push({ from: e.id, to: rNode.id, color: "#047857", width: 1.3 }));
        return;
      }
      let linked = false;
      colEnzs.forEach((e) => {
        if (e.count >= 2 || rNode.full.includes(e.key) || rNode.desc.includes(e.key)) {
          edges.push({ from: e.id, to: rNode.id, color: rNode.kind === "risk-high" ? "#BE123C" : "#B45309", width: 2.1 });
          linked = true;
        }
      });
      if (!linked && colEnzs.length > 0) {
        edges.push({ from: colEnzs[0].id, to: rNode.id, color: rNode.kind === "risk-high" ? "#BE123C" : "#B45309", width: 1.7 });
      }
    });

    // 4. DESIGN.md 临床专论色板（零紫、零高饱和霓虹）
    const styles = {
      drug: { fill: "#E8F3F1", stroke: "#0B5D56", text: "#0F1F1D" },
      "drug-patent": { fill: "#FFFBEB", stroke: "#B45309", text: "#78350F" },
      ing: { fill: "#EFF6FF", stroke: "#1D4ED8", text: "#1E3A8A" },
      "ing-dup": { fill: "#FFF1F3", stroke: "#BE123C", text: "#9F1239" },
      enz: { fill: "#F1F5F9", stroke: "#475569", text: "#1E293B" },
      "enz-hub": { fill: "#FEF3C7", stroke: "#B45309", text: "#78350F" },
      "risk-high": { fill: "#BE123C", stroke: "#9F1239", text: "#FFFFFF" },
      "risk-med": { fill: "#B45309", stroke: "#92400E", text: "#FFFFFF" },
      "risk-safe": { fill: "#047857", stroke: "#065F46", text: "#FFFFFF" }
    };

    const edgeSvg = edges
      .map((e) => {
        const p1 = posMap.get(e.from);
        const p2 = posMap.get(e.to);
        if (!p1 || !p2) return "";
        const x1 = p1.x + 82;
        const y1 = p1.y;
        const x2 = p2.x - 82;
        const y2 = p2.y;
        const cx = (x1 + x2) / 2;
        return `<path d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}" fill="none" stroke="${e.color}" stroke-width="${e.width}" stroke-opacity="0.68" />`;
      })
      .join("");

    const colHeadersSvg = cols
      .map(
        (c) =>
          `<text x="${c.x}" y="27" text-anchor="middle" font-size="12" font-weight="700" fill="#556864" letter-spacing="0.02em">${esc(c.title)}</text>`
      )
      .join("");

    const nodesSvg = Array.from(posMap.values())
      .map(({ x, y, node }) => {
        const st = styles[node.kind] || styles.drug;
        return `
          <g class="kg-node" data-node-id="${esc(node.id)}" tabindex="0" role="button" aria-label="${esc(node.full)}">
            <rect x="${x - 82}" y="${y - 19}" width="164" height="38" rx="8" fill="${st.fill}" stroke="${st.stroke}" stroke-width="1.5" />
            <text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${st.text}">${esc(node.label)}</text>
          </g>`;
      })
      .join("");

    containerEl.innerHTML = `
      <div class="kg-legend">
        <span><i class="lg-dot" style="background:#0B5D56"></i>已选药品</span>
        <span><i class="lg-dot" style="background:#B45309"></i>含西药复方 / 竞争通路</span>
        <span><i class="lg-dot" style="background:#1D4ED8"></i>活性成分</span>
        <span><i class="lg-dot" style="background:#475569"></i>CYP450 / 作用靶点</span>
        <span><i class="lg-dot" style="background:#BE123C"></i>重复叠加 / 高危预警</span>
      </div>
      <div class="kg-svg-scroll">
        <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%; height:auto; display:block;" role="img" aria-label="药物相互作用药理知识图谱">
          <rect x="0.5" y="0.5" width="${svgW - 1}" height="${svgH - 1}" rx="10" fill="#FAFBF9" stroke="#DEE5E1" />
          <line x1="208" y1="44" x2="208" y2="${svgH - 16}" stroke="#EAEFED" stroke-dasharray="3 4" />
          <line x1="428" y1="44" x2="428" y2="${svgH - 16}" stroke="#EAEFED" stroke-dasharray="3 4" />
          <line x1="652" y1="44" x2="652" y2="${svgH - 16}" stroke="#EAEFED" stroke-dasharray="3 4" />
          ${colHeadersSvg}
          ${edgeSvg}
          ${nodesSvg}
        </svg>
      </div>
    `;

    if (detailEl) {
      detailEl.innerHTML = `<div class="kg-detail-hint">${iconSvg("info", 15)}<span>点击上方图谱中任意节点，即可查看该药物成分、代谢酶或风险节点的详细药理解析。</span></div>`;
    }

    function selectNode(g) {
      const info = posMap.get(g.dataset.nodeId);
      if (!info || !detailEl) return;
      containerEl.querySelectorAll(".kg-node").forEach((n) => n.classList.remove("is-selected"));
      g.classList.add("is-selected");
      detailEl.innerHTML = `
        <div class="kg-detail-card">
          <div class="kg-detail-head">
            <span class="badge-pill badge-neutral">${esc(info.node.tag)}</span>
            <strong>${esc(info.node.full)}</strong>
          </div>
          <p>${esc(info.node.desc)}</p>
        </div>`;
    }

    containerEl.querySelectorAll(".kg-node").forEach((g) => {
      g.addEventListener("click", () => selectNode(g));
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectNode(g);
        }
      });
    });
  }

  return { renderPharmacologyGraph };
})();
