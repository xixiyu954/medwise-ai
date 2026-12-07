/**
 * 「药懂你（MedWise）」V4.0 原生 SVG 多期化验纵向趋势折线图渲染器
 * 严格遵循 DESIGN.md 临床专论色板（零紫色、零 Emoji、清晰网格与面积渐变）
 */

window.MEDWISE_CHARTS = (function () {
  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function iconSvg(name, size = 16) {
    return window.MEDWISE_ICONS ? window.MEDWISE_ICONS.svg(name, size) : "";
  }

  const METRICS = {
    egfr: {
      label: "估算肾功能 eGFR (mL/min/1.73m²)",
      color: "#0B5D56",
      minY: 0,
      maxY: 110,
      refLines: [
        { val: 60, label: "60 警戒线", color: "#B45309" },
        { val: 30, label: "30 重度禁用线", color: "#BE123C" }
      ],
      evaluateTrend(pts) {
        if (pts.length < 2) return null;
        const first = pts[0].val;
        const last = pts[pts.length - 1].val;
        const deltaPct = Math.round(((last - first) / Math.max(first, 1)) * 1000) / 10;
        if (deltaPct <= -15) {
          return {
            severity: "high",
            icon: "alertOctagon",
            text: `纵向趋势警报：eGFR 较首次记录下降 ${Math.abs(deltaPct)}%（${first} → ${last}），提示肾功能下滑较快。请携带完整趋势图尽快前往肾内科复诊，并重点核对二甲双胍与止痛药。`
          };
        }
        if (last < 60) {
          return {
            severity: "medium",
            icon: "alertTriangle",
            text: `趋势提示：最新 eGFR 为 ${last}（低于 60 警戒线），较首次变化 ${deltaPct >= 0 ? "+" : ""}${deltaPct}%，建议规律复查尿白蛋白 / 肌酐比值（UACR）并避开伤肾药物。`
          };
        }
        return {
          severity: "safe",
          icon: "checkCircle",
          text: `趋势稳定：当前 eGFR 处于相对平稳区间（${first} → ${last}，变化 ${deltaPct >= 0 ? "+" : ""}${deltaPct}%）。`
        };
      }
    },
    hba1c: {
      label: "糖化血红蛋白 HbA1c (%)",
      color: "#1D4ED8",
      minY: 4,
      maxY: 12,
      refLines: [{ val: 7.0, label: "7.0% 常见控糖参考", color: "#B45309" }],
      evaluateTrend(pts) {
        if (pts.length < 2) return null;
        const first = pts[0].val;
        const last = pts[pts.length - 1].val;
        const diff = Math.round((last - first) * 10) / 10;
        if (diff >= 0.5 && last >= 7.5) {
          return {
            severity: "medium",
            icon: "alertTriangle",
            text: `控糖波动提醒：HbA1c 较首次上升 +${diff}%（${first}% → ${last}%），建议复诊评估降糖方案及饮食运动依从性（同时可关注「临床试验」模块前沿双靶点研究）。`
          };
        }
        return {
          severity: "safe",
          icon: "info",
          text: `HbA1c 变化：${first}% → ${last}%（差值 ${diff >= 0 ? "+" : ""}${diff}%）。`
        };
      }
    },
    k: {
      label: "血钾 K⁺ (mmol/L)",
      color: "#334155",
      minY: 2.5,
      maxY: 6.5,
      refLines: [
        { val: 5.0, label: "5.0 高钾红线", color: "#BE123C" },
        { val: 3.5, label: "3.5 低钾线", color: "#B45309" }
      ],
      evaluateTrend(pts) {
        if (pts.length < 2) return null;
        const last = pts[pts.length - 1].val;
        if (last > 5.0) {
          return {
            severity: "high",
            icon: "alertOctagon",
            text: `血钾持续爬升至 ${last} mmol/L（突破 5.0 高钾红线），若正在联用沙坦 / 普利类或螺内酯，须尽快就医复查电解质与心电图。`
          };
        }
        return { severity: "safe", icon: "checkCircle", text: `最新血钾 ${last} mmol/L，处于 3.5–5.0 常规参考范围内。` };
      }
    },
    alt: {
      label: "谷丙转氨酶 ALT (U/L)",
      color: "#C2410C",
      minY: 0,
      maxY: 180,
      refLines: [
        { val: 120, label: "120 (3×ULN红线)", color: "#BE123C" },
        { val: 40, label: "40 常规上限", color: "#B45309" }
      ],
      evaluateTrend(pts) {
        if (pts.length < 2) return null;
        const last = pts[pts.length - 1].val;
        if (last > 120) {
          return {
            severity: "high",
            icon: "alertOctagon",
            text: `最新 ALT 达 ${last} U/L（超正常上限 3 倍），请立即核查他汀与对乙酰氨基酚用药并尽快复诊。`
          };
        }
        return { severity: "safe", icon: "checkCircle", text: `最新 ALT 为 ${last} U/L，未见显著超标恶化。` };
      }
    }
  };

  function renderLabTrendChart(containerEl, alertEl, historyRecords, metricKey) {
    if (!containerEl) return;
    const cfg = METRICS[metricKey] || METRICS.egfr;
    const pts = (historyRecords || [])
      .filter((r) => r[metricKey] !== undefined && r[metricKey] !== null && r[metricKey] !== "")
      .map((r) => ({ date: r.date, val: parseFloat(r[metricKey]) }));

    if (pts.length === 0) {
      containerEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${iconSvg("trendingUp", 20)}</div>
          <div class="empty-state-body">
            <strong>暂无多期随访记录</strong>
            <p>点击上方「载入 6 个月仿真趋势」，或在下方录入数值后点击「记入当前数值为新节点」，即可绘制纵向演变折线。</p>
          </div>
        </div>`;
      if (alertEl) alertEl.innerHTML = "";
      return;
    }

    const svgW = 700;
    const svgH = 224;
    const padL = 52;
    const padR = 32;
    const padT = 26;
    const padB = 34;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    const dataMax = Math.max(...pts.map((p) => p.val), cfg.maxY);
    const minY = cfg.minY;
    const maxY = dataMax;
    const midY = Math.round(((minY + maxY) / 2) * 10) / 10;

    function xPos(idx) {
      if (pts.length === 1) return padL + plotW / 2;
      return padL + (idx / (pts.length - 1)) * plotW;
    }
    function yPos(val) {
      const clamped = Math.max(minY, Math.min(maxY, val));
      return padT + plotH - ((clamped - minY) / (maxY - minY)) * plotH;
    }

    const refSvg = cfg.refLines
      .map((rl) => {
        const y = yPos(rl.val);
        return `
          <line x1="${padL}" y1="${y}" x2="${svgW - padR}" y2="${y}" stroke="${rl.color}" stroke-width="1.25" stroke-dasharray="5 4" stroke-opacity="0.78" />
          <text x="${padL + 6}" y="${y - 5}" text-anchor="start" font-size="10.5" font-weight="600" fill="${rl.color}">${esc(rl.label)}</text>`;
      })
      .join("");

    const polyPoints = pts.map((p, i) => `${xPos(i)},${yPos(p.val)}`).join(" ");
    const areaPoints =
      pts.length >= 2
        ? `${xPos(0)},${svgH - padB} ${polyPoints} ${xPos(pts.length - 1)},${svgH - padB}`
        : "";
    const gradId = `trend-area-${metricKey}`;

    const dotsSvg = pts
      .map((p, i) => {
        const cx = xPos(i);
        const cy = yPos(p.val);
        // 若点紧邻某条参考线下方，将数值标签放于圆点下方避免重叠
        const nearLineAbove = cfg.refLines.some((rl) => {
          const ry = yPos(rl.val);
          return cy >= ry && cy - ry < 16;
        });
        const labelY = nearLineAbove && cy + 20 < svgH - padB ? cy + 18 : cy - 11;
        return `
          <circle cx="${cx}" cy="${cy}" r="5" fill="#FFFFFF" stroke="${cfg.color}" stroke-width="2.75" />
          <text x="${cx}" y="${labelY}" text-anchor="middle" font-size="12" font-weight="700" fill="#0F1F1D">${p.val}</text>
          <text x="${cx}" y="${svgH - 10}" text-anchor="middle" font-size="11.5" fill="#556864">${esc(p.date)}</text>`;
      })
      .join("");

    containerEl.innerHTML = `
      <div class="chart-caption-row">
        <span class="chart-caption-title">${iconSvg("trendingUp", 15)}<span>${esc(cfg.label)}</span></span>
        <span class="chart-caption-count">已记录 ${pts.length} 个随访时间点</span>
      </div>
      <div class="kg-svg-scroll">
        <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%; height:auto; display:block;" role="img" aria-label="${esc(cfg.label)}纵向趋势图">
          <defs>
            <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${cfg.color}" stop-opacity="0.14" />
              <stop offset="100%" stop-color="${cfg.color}" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          <rect x="0.5" y="0.5" width="${svgW - 1}" height="${svgH - 1}" rx="10" fill="#FAFBF9" stroke="#DEE5E1" />
          <line x1="${padL}" y1="${yPos(midY)}" x2="${svgW - padR}" y2="${yPos(midY)}" stroke="#EAEFED" stroke-width="1" />
          <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${svgH - padB}" stroke="#C3D0C9" stroke-width="1" />
          <line x1="${padL}" y1="${svgH - padB}" x2="${svgW - padR}" y2="${svgH - padB}" stroke="#C3D0C9" stroke-width="1" />
          <text x="${padL - 8}" y="${padT + 4}" text-anchor="end" font-size="10.5" fill="#556864">${Math.round(maxY)}</text>
          <text x="${padL - 8}" y="${yPos(midY) + 4}" text-anchor="end" font-size="10.5" fill="#556864">${midY}</text>
          <text x="${padL - 8}" y="${svgH - padB + 4}" text-anchor="end" font-size="10.5" fill="#556864">${minY}</text>
          ${refSvg}
          ${areaPoints ? `<polygon points="${areaPoints}" fill="url(#${gradId})" />` : ""}
          ${pts.length >= 2 ? `<polyline fill="none" stroke="${cfg.color}" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" points="${polyPoints}" />` : ""}
          ${dotsSvg}
        </svg>
      </div>`;

    if (alertEl) {
      const evalMsg = cfg.evaluateTrend(pts);
      if (evalMsg) {
        alertEl.innerHTML = `<div class="trend-alert trend-${evalMsg.severity}">${iconSvg(evalMsg.icon, 16)}<span>${esc(evalMsg.text)}</span></div>`;
      } else {
        alertEl.innerHTML = `<div class="trend-alert trend-safe">${iconSvg("info", 16)}<span>已记录 1 个时间点，继续添加下一次复查数值即可自动分析变化速率与趋势预警。</span></div>`;
      }
    }
  }

  return { renderLabTrendChart };
})();
