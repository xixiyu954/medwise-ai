/**
 * 「药懂你（MedWise）」V2.0 原生 SVG 交互式药理知识图谱渲染器
 * 零第三方 CDN 依赖 · 4 层语义结构：已选药品 → 活性成分 → CYP450/靶点通路 → 临床风险节点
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

  function renderPharmacologyGraph(containerEl, detailEl, selectedDrugs, allAlerts) {
    if (!containerEl) return;

    if (!selectedDrugs || selectedDrugs.length === 0) {
      containerEl.innerHTML = `
        <div class="empty-hint">
          暂未选择药品。请先在左侧选择 2 种及以上药品或点击“一键体验场景”，即可自动生成「药品 → 活性成分 → 代谢酶/靶点 → 风险预警」交互式药理知识图谱。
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
      kind: d.isPatentWithWestern ? "drug-patent" : "drug"
    }));

    // 统计成分出现频次（>=2 高亮为重复成分）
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
        desc:
          item.count >= 2
            ? `⚠️ 重复叠加活性成分！同时存在于：${item.drugs.join(" + ")}，极易导致过量或副作用叠加。`
            : `来自：${item.drugs.join("、")}。`
      }));

    // 统计代谢酶 / 靶点通路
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
        desc:
          item.count >= 2
            ? `🔥 共同代谢酶/药理通路竞争节点！涉及：${item.drugs.join(" + ")}，易引发药动学或药效学相互作用。`
            : `关联药物：${item.drugs.join("、")}。`
      }));

    // 风险预警节点
    const activeRisks = (allAlerts || []).filter((a) => a.severity === "high" || a.severity === "medium").slice(0, 6);
    const colRisks =
      activeRisks.length > 0
        ? activeRisks.map((a, idx) => ({
            id: `risk:${idx}`,
            label: trimLabel(a.title.replace(/^[^：:]+[：:]/, ""), 12),
            full: a.title,
            desc: `${a.plainSummary}（机制：${a.mechanism}）`,
            kind: a.severity === "high" ? "risk-high" : "risk-med"
          }))
        : [
            {
              id: "risk:safe",
              label: "暂未见高危冲突",
              full: "已收录规则内暂未检出明显高危冲突",
              desc: "当前组合在已收录规则范围内未检出高危药-药或特殊人群禁忌，仍请遵医嘱留意单药贴士。",
              kind: "risk-safe"
            }
          ];

    // 2. 计算 SVG 布局坐标
    const cols = [
      { title: "① 已选药品/饮食", x: 96, nodes: colDrugs },
      { title: "② 核心活性成分", x: 316, nodes: colIngs },
      { title: "③ 代谢酶/靶点通路", x: 536, nodes: colEnzs },
      { title: "④ 临床风险结论", x: 766, nodes: colRisks }
    ];

    const maxNodes = Math.max(...cols.map((c) => Math.max(c.nodes.length, 1)));
    const rowH = 56;
    const topOffset = 58;
    const svgW = 890;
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

    // 3. 构建连线
    const edges = [];
    const ingIdSet = new Set(colIngs.map((x) => x.key));
    const enzIdSet = new Set(colEnzs.map((x) => x.key));

    selectedDrugs.slice(0, 6).forEach((d) => {
      const fromDrug = `drug:${d.id}`;
      d.ingredients.forEach((ing) => {
        if (ingIdSet.has(ing)) {
          const isDup = ingMap.get(ing).count >= 2;
          edges.push({ from: fromDrug, to: `ing:${ing}`, color: isDup ? "#dc2626" : "#0f766e", width: isDup ? 2.4 : 1.5 });
        }
      });
      (d.enzymes || []).forEach((enz) => {
        if (enzIdSet.has(enz)) {
          // 从该药第一个在列成分连到代谢酶
          const firstIng = d.ingredients.find((i) => ingIdSet.has(i));
          if (firstIng) {
            const isHub = enzMap.get(enz).count >= 2;
            edges.push({ from: `ing:${firstIng}`, to: `enz:${enz}`, color: isHub ? "#d97706" : "#6366f1", width: isHub ? 2.2 : 1.4 });
          }
        }
      });
    });

    // 代谢酶/重复成分连接到风险节点
    colRisks.forEach((rNode) => {
      if (rNode.kind === "risk-safe") {
        colEnzs.forEach((e) => edges.push({ from: e.id, to: rNode.id, color: "#10b981", width: 1.3 }));
        return;
      }
      let linked = false;
      colEnzs.forEach((e) => {
        if (e.count >= 2 || rNode.full.includes(e.key) || rNode.desc.includes(e.key)) {
          edges.push({ from: e.id, to: rNode.id, color: rNode.kind === "risk-high" ? "#dc2626" : "#d97706", width: 2.2 });
          linked = true;
        }
      });
      if (!linked && colEnzs.length > 0) {
        edges.push({ from: colEnzs[0].id, to: rNode.id, color: rNode.kind === "risk-high" ? "#dc2626" : "#d97706", width: 1.8 });
      }
    });

    // 4. 节点视觉样式映射
    const styles = {
      drug: { fill: "#f0fdfa", stroke: "#0f766e", text: "#0f172a" },
      "drug-patent": { fill: "#fffbeb", stroke: "#d97706", text: "#92400e" },
      ing: { fill: "#f0f9ff", stroke: "#0284c7", text: "#0c4a6e" },
      "ing-dup": { fill: "#fef2f2", stroke: "#dc2626", text: "#991b1b" },
      enz: { fill: "#eef2ff", stroke: "#6366f1", text: "#312e81" },
      "enz-hub": { fill: "#fef3c7", stroke: "#d97706", text: "#92400e" },
      "risk-high": { fill: "#dc2626", stroke: "#991b1b", text: "#ffffff" },
      "risk-med": { fill: "#f59e0b", stroke: "#b45309", text: "#ffffff" },
      "risk-safe": { fill: "#059669", stroke: "#047857", text: "#ffffff" }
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
        return `<path d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}" fill="none" stroke="${e.color}" stroke-width="${e.width}" stroke-opacity="0.72" />`;
      })
      .join("");

    const colHeadersSvg = cols
      .map(
        (c) =>
          `<text x="${c.x}" y="26" text-anchor="middle" font-size="13" font-weight="700" fill="#475569">${esc(c.title)}</text>`
      )
      .join("");

    const nodesSvg = Array.from(posMap.values())
      .map(({ x, y, node }) => {
        const st = styles[node.kind] || styles.drug;
        return `
          <g class="kg-node" data-node-id="${esc(node.id)}" style="cursor:pointer;">
            <rect x="${x - 82}" y="${y - 19}" width="164" height="38" rx="10" fill="${st.fill}" stroke="${st.stroke}" stroke-width="1.8" />
            <text x="${x}" y="${y + 5}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${st.text}">${esc(node.label)}</text>
          </g>`;
      })
      .join("");

    containerEl.innerHTML = `
      <div class="kg-legend">
        <span><i class="lg-dot" style="background:#0f766e"></i>药品</span>
        <span><i class="lg-dot" style="background:#d97706"></i>含西药复方 / 竞争代谢酶</span>
        <span><i class="lg-dot" style="background:#0284c7"></i>活性成分</span>
        <span><i class="lg-dot" style="background:#6366f1"></i>CYP450 / 作用靶点</span>
        <span><i class="lg-dot" style="background:#dc2626"></i>高危叠加 / 冲突预警</span>
      </div>
      <div class="kg-svg-scroll">
        <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%; height:auto; display:block;" role="img" aria-label="药物相互作用药理知识图谱">
          <rect x="0" y="0" width="${svgW}" height="${svgH}" rx="12" fill="#fcfdfe" />
          ${colHeadersSvg}
          ${edgeSvg}
          ${nodesSvg}
        </svg>
      </div>
    `;

    if (detailEl) {
      detailEl.innerHTML = `<div class="kg-detail-hint">💡 点击上方图谱中任意节点，即可查看该成分、代谢酶或风险节点的详细药理解释。</div>`;
    }

    containerEl.querySelectorAll(".kg-node").forEach((g) => {
      g.addEventListener("click", () => {
        const info = posMap.get(g.dataset.nodeId);
        if (!info || !detailEl) return;
        detailEl.innerHTML = `
          <div class="kg-detail-card">
            <strong>📌 ${esc(info.node.full)}</strong>
            <p>${esc(info.node.desc)}</p>
          </div>`;
      });
    });
  }

  return { renderPharmacologyGraph };
})();
