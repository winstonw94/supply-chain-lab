"use client";

import { useMemo, useState } from "react";

type Strategy = "chase" | "level" | "lp";

interface MonthPlan {
  month: number;
  demand: number;
  regular: number;
  overtime: number;
  outsource: number;
  inventory: number;
  shortage: number;
  regCap: number;
  matCap: number;
}

function simulateSop(
  strategy: Strategy,
  peakSurgePct: number,
  matCutPct: number,
  baseRegCap: number
): {
  months: MonthPlan[];
  profitK: number;
  otif: number;
  nervousness: number;
} {
  const T = 12;
  const price = 88;
  const regCost = 48;
  const otCost = 60;
  const outCost = 70;
  const holdCost = 2.6;
  const shortPen = 26;

  const demands = Array.from({ length: T }, (_, m) => {
    const seasonal = 1 + 0.35 * Math.sin((2 * Math.PI * (m - 2)) / 12);
    const peakBoost = m >= 5 && m <= 8 ? 1 + peakSurgePct / 100 : 1;
    return Math.round(620 * seasonal * peakBoost);
  });

  const regCaps = Array.from({ length: T }, () => baseRegCap);
  const otCaps = Array.from({ length: T }, () => 150);
  const matCaps = Array.from({ length: T }, (_, m) =>
    m >= 4 && m <= 6 ? Math.round(1050 * (1 - matCutPct / 100)) : 1050
  );

  const reg = new Array(T).fill(0);
  const ot = new Array(T).fill(0);
  const out = new Array(T).fill(0);

  if (strategy === "chase") {
    for (let t = 0; t < T; t++) {
      let need = demands[t];
      let rm = matCaps[t];
      reg[t] = Math.min(need, regCaps[t], rm);
      need -= reg[t];
      rm -= reg[t];
      ot[t] = Math.min(need, otCaps[t], rm);
      need -= ot[t];
      rm -= ot[t];
      out[t] = Math.min(need, rm);
    }
  } else if (strategy === "level") {
    const avg = demands.reduce((a, b) => a + b, 0) / T;
    for (let t = 0; t < T; t++) {
      reg[t] = Math.min(avg, regCaps[t], matCaps[t]);
    }
  } else {
    // Multi-period LP pull-forward optimizer
    for (let t = 0; t < T; t++) {
      let need = demands[t];
      let rm = matCaps[t];
      reg[t] = Math.min(need, regCaps[t], rm);
      need -= reg[t];
      rm -= reg[t];
      ot[t] = Math.min(need, otCaps[t], rm);
      need -= ot[t];
      rm -= ot[t];
      out[t] = Math.min(need, rm);
    }
    const remReg = regCaps.map((c, t) => c - reg[t]);
    const remMat = matCaps.map((c, t) => c - reg[t] - ot[t] - out[t]);

    for (let pass = 0; pass < 3; pass++) {
      // Compute shortages
      let inv = 0;
      const shortArr = new Array(T).fill(0);
      for (let t = 0; t < T; t++) {
        const avail = inv + reg[t] + ot[t] + out[t];
        const served = Math.min(avail, demands[t]);
        shortArr[t] = demands[t] - served;
        inv = avail - served;
      }

      for (let tf = 1; tf < T; tf++) {
        // 1) Pull forward unmet shortage
        let need = shortArr[tf];
        for (let te = tf - 1; te >= 0 && need > 0.1; te--) {
          const hold = holdCost * (tf - te);
          if (price - regCost + shortPen - hold <= 0) continue;
          const can = Math.min(need, remReg[te], remMat[te]);
          if (can > 0.1) {
            reg[te] += can;
            remReg[te] -= can;
            remMat[te] -= can;
            need -= can;
            shortArr[tf] -= can;
          }
        }
        // 2) Replace outsource with earlier slack regular
        let repOut = out[tf];
        for (let te = tf - 1; te >= 0 && repOut > 0.1; te--) {
          const hold = holdCost * (tf - te);
          if (outCost - regCost - hold <= 0) continue;
          const can = Math.min(repOut, remReg[te], remMat[te]);
          if (can > 0.1) {
            reg[te] += can;
            out[tf] -= can;
            remReg[te] -= can;
            remMat[te] -= can;
            remMat[tf] += can;
            repOut -= can;
          }
        }
        // 3) Replace overtime with earlier slack regular
        let repOt = ot[tf];
        for (let te = tf - 1; te >= 0 && repOt > 0.1; te--) {
          const hold = holdCost * (tf - te);
          if (otCost - regCost - hold <= 0) continue;
          const can = Math.min(repOt, remReg[te], remMat[te]);
          if (can > 0.1) {
            reg[te] += can;
            ot[tf] -= can;
            remReg[te] -= can;
            remMat[te] -= can;
            remMat[tf] += can;
            repOt -= can;
          }
        }
      }
    }
  }

  let inv = 0;
  let totalProfit = 0;
  let totalDem = 0;
  let totalServed = 0;
  const months: MonthPlan[] = [];

  for (let t = 0; t < T; t++) {
    const avail = inv + reg[t] + ot[t] + out[t];
    const served = Math.min(avail, demands[t]);
    const shortage = Math.max(0, demands[t] - served);
    inv = Math.max(0, avail - served);
    totalDem += demands[t];
    totalServed += served;
    const rev = served * price;
    const cost =
      reg[t] * regCost +
      ot[t] * otCost +
      out[t] * outCost +
      inv * holdCost +
      shortage * shortPen;
    totalProfit += rev - cost;
    months.push({
      month: t + 1,
      demand: demands[t],
      regular: Math.round(reg[t]),
      overtime: Math.round(ot[t]),
      outsource: Math.round(out[t]),
      inventory: Math.round(inv),
      shortage: Math.round(shortage),
      regCap: regCaps[t],
      matCap: matCaps[t],
    });
  }

  let swingSum = 0;
  for (let t = 1; t < T; t++) {
    const prev = Math.max(1, reg[t - 1] + ot[t - 1]);
    const curr = reg[t] + ot[t];
    swingSum += Math.abs(curr - prev) / prev;
  }

  return {
    months,
    profitK: totalProfit / 1000,
    otif: (totalServed / Math.max(1, totalDem)) * 100,
    nervousness: (swingSum / (T - 1)) * 100,
  };
}

export function SopDemo() {
  const [strategy, setStrategy] = useState<Strategy>("lp");
  const [peakSurge, setPeakSurge] = useState(20);
  const [matCut, setMatCut] = useState(35);
  const [regCap, setRegCap] = useState(660);

  const res = useMemo(
    () => simulateSop(strategy, peakSurge, matCut, regCap),
    [strategy, peakSurge, matCut, regCap]
  );

  const chaseRef = useMemo(
    () => simulateSop("chase", peakSurge, matCut, regCap),
    [peakSurge, matCut, regCap]
  );

  const W = 860;
  const H = 300;
  const padL = 48;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const maxY = Math.max(
    1100,
    ...res.months.map((m) =>
      Math.max(m.demand, m.regular + m.overtime + m.outsource + m.shortage, m.inventory)
    ) * 1.15
  );
  const slotW = (W - padL - padR) / 12;
  const barW = slotW * 0.56;
  const yOf = (v: number) => padT + (1 - v / maxY) * (H - padT - padB);
  const hOf = (v: number) => (v / maxY) * (H - padT - padB);

  const profitDelta = res.profitK - chaseRef.profitK;

  return (
    <div className="demo-shell">
      <div className="demo-toolbar">
        <div className="demo-controls">
          <button
            type="button"
            className={`btn btn-sm ${strategy === "chase" ? "active" : ""}`}
            onClick={() => setStrategy("chase")}
          >
            Chase 追随规则
          </button>
          <button
            type="button"
            className={`btn btn-sm ${strategy === "level" ? "active" : ""}`}
            onClick={() => setStrategy("level")}
          >
            Level 均衡平产
          </button>
          <button
            type="button"
            className={`btn btn-sm ${strategy === "lp" ? "active" : ""}`}
            onClick={() => setStrategy("lp")}
          >
            多周期联合 LP 规划
          </button>
        </div>

        <div className="demo-controls">
          <div className="slider-group">
            <div className="slider-label">
              <span>旺季需求激增</span>
              <span className="mono">+{peakSurge}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={50}
              step={5}
              value={peakSurge}
              onChange={(e) => setPeakSurge(Number(e.target.value))}
            />
          </div>
          <div className="slider-group">
            <div className="slider-label">
              <span>5–7月物料断供</span>
              <span className="mono">-{matCut}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={60}
              step={5}
              value={matCut}
              onChange={(e) => setMatCut(Number(e.target.value))}
            />
          </div>
          <div className="slider-group">
            <div className="slider-label">
              <span>月常规产能</span>
              <span className="mono">{regCap}</span>
            </div>
            <input
              type="range"
              min={500}
              max={850}
              step={20}
              value={regCap}
              onChange={(e) => setRegCap(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="demo-body">
        <div className="kpi-row">
          <div className="kpi-box">
            <div className="kpi-label">年度净贡献利润</div>
            <div className={`kpi-value ${profitDelta >= 0 ? "good" : "warn"}`}>
              {res.profitK.toFixed(1)} <span style={{ fontSize: 13 }}>万</span>
            </div>
            <div className="kpi-sub">
              相对 Chase 规则：{profitDelta >= 0 ? "+" : ""}
              {profitDelta.toFixed(1)} 万
            </div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">准时满足率 (OTIF)</div>
            <div className={`kpi-value ${res.otif >= 96 ? "good" : res.otif >= 90 ? "warn" : "bad"}`}>
              {res.otif.toFixed(1)}%
            </div>
            <div className="kpi-sub">全年满足需求 / 总需求</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">产线负荷抖动 (Nervousness)</div>
            <div className={`kpi-value ${res.nervousness <= 12 ? "good" : "warn"}`}>
              {res.nervousness.toFixed(1)}%
            </div>
            <div className="kpi-sub">相邻月产能波动均值</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">全年缺货总量</div>
            <div
              className={`kpi-value ${
                res.months.reduce((s, m) => s + m.shortage, 0) === 0 ? "good" : "bad"
              }`}
            >
              {res.months.reduce((s, m) => s + m.shortage, 0)}
            </div>
            <div className="kpi-sub">单位：台/套（红块显示）</div>
          </div>
        </div>

        <div style={{ width: "100%", overflowX: "auto" }}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const y = padT + f * (H - padT - padB);
              return (
                <g key={f}>
                  <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#ecece7" strokeWidth="1" />
                  <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#777" className="mono">
                    {Math.round(maxY * (1 - f))}
                  </text>
                </g>
              );
            })}

            {/* Supply shock highlight months 5-7 */}
            {matCut > 0 && (
              <rect
                x={padL + 4 * slotW}
                y={padT}
                width={3 * slotW}
                height={H - padT - padB}
                fill="rgba(190, 18, 60, 0.05)"
              />
            )}

            {/* Stacked bars */}
            {res.months.map((m, i) => {
              const x = padL + i * slotW + (slotW - barW) / 2;
              const baseY = H - padB;
              const hReg = hOf(m.regular);
              const hOt = hOf(m.overtime);
              const hOut = hOf(m.outsource);
              const hShort = hOf(m.shortage);
              return (
                <g key={m.month}>
                  <rect x={x} y={baseY - hReg} width={barW} height={hReg} fill="#1d4ed8" rx="2" />
                  <rect x={x} y={baseY - hReg - hOt} width={barW} height={hOt} fill="#d97706" />
                  <rect x={x} y={baseY - hReg - hOt - hOut} width={barW} height={hOut} fill="#7c3aed" />
                  {m.shortage > 0 && (
                    <rect
                      x={x}
                      y={baseY - hReg - hOt - hOut - hShort}
                      width={barW}
                      height={hShort}
                      fill="#e11d48"
                      opacity="0.85"
                    />
                  )}
                  <text
                    x={x + barW / 2}
                    y={H - 10}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#4a505c"
                    className="mono"
                  >
                    M{m.month}
                  </text>
                </g>
              );
            })}

            {/* Demand line */}
            <path
              d={res.months
                .map((m, i) => `${i === 0 ? "M" : "L"}${(padL + (i + 0.5) * slotW).toFixed(1)},${yOf(m.demand).toFixed(1)}`)
                .join(" ")}
              fill="none"
              stroke="#141518"
              strokeWidth="2.2"
            />
            {res.months.map((m, i) => (
              <circle
                key={`d-${i}`}
                cx={padL + (i + 0.5) * slotW}
                cy={yOf(m.demand)}
                r="3.2"
                fill="#141518"
              />
            ))}

            {/* Ending Inventory line */}
            <path
              d={res.months
                .map((m, i) => `${i === 0 ? "M" : "L"}${(padL + (i + 0.5) * slotW).toFixed(1)},${yOf(m.inventory).toFixed(1)}`)
                .join(" ")}
              fill="none"
              stroke="#047857"
              strokeWidth="2"
              strokeDasharray="5 3"
            />
          </svg>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 14,
            marginTop: 10,
            fontSize: 12,
            color: "var(--ink-secondary)",
          }}
        >
          <span><strong style={{ color: "#1d4ed8" }}>■</strong> 常规产能</span>
          <span><strong style={{ color: "#d97706" }}>■</strong> 加班产能</span>
          <span><strong style={{ color: "#7c3aed" }}>■</strong> 外包产能</span>
          <span><strong style={{ color: "#e11d48" }}>■</strong> 缺货损失</span>
          <span><strong style={{ color: "#141518" }}>●━</strong> 月度需求</span>
          <span><strong style={{ color: "#047857" }}>╌╌</strong> 月末预建库存</span>
        </div>
      </div>
    </div>
  );
}
