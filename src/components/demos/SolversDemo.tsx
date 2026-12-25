"use client";

import { useEffect, useMemo, useState } from "react";

interface Node2D {
  id: string;
  x: number;
  y: number;
  value: number; // fixed cost for warehouse, demand for customer
}

const WAREHOUSES: Node2D[] = [
  { id: "W1·华北", x: 22, y: 20, value: 230 },
  { id: "W2·华东", x: 76, y: 36, value: 255 },
  { id: "W3·华中", x: 48, y: 48, value: 215 },
  { id: "W4·西南", x: 20, y: 74, value: 225 },
  { id: "W5·华南", x: 72, y: 80, value: 245 },
  { id: "W6·西北", x: 44, y: 18, value: 210 },
];

const CUSTOMERS: Node2D[] = [
  { id: "C1", x: 14, y: 14, value: 28 },
  { id: "C2", x: 30, y: 26, value: 34 },
  { id: "C3", x: 52, y: 14, value: 22 },
  { id: "C4", x: 66, y: 22, value: 30 },
  { id: "C5", x: 86, y: 28, value: 38 },
  { id: "C6", x: 82, y: 48, value: 32 },
  { id: "C7", x: 60, y: 42, value: 26 },
  { id: "C8", x: 42, y: 40, value: 29 },
  { id: "C9", x: 32, y: 54, value: 24 },
  { id: "C10", x: 12, y: 58, value: 20 },
  { id: "C11", x: 18, y: 86, value: 31 },
  { id: "C12", x: 38, y: 78, value: 27 },
  { id: "C13", x: 56, y: 70, value: 33 },
  { id: "C14", x: 78, y: 68, value: 35 },
  { id: "C15", x: 88, y: 88, value: 29 },
  { id: "C16", x: 64, y: 88, value: 25 },
];

const W_COLORS = ["#1d4ed8", "#047857", "#d97706", "#7c3aed", "#be123c", "#0f766e"];

function dist(a: Node2D, b: Node2D) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

interface EvalRes {
  mask: number;
  totalCost: number;
  fixedCost: number;
  shipCost: number;
  assignments: number[]; // customer idx -> warehouse idx
}

function evalMask(mask: number, shipWeight: number): EvalRes {
  const open = WAREHOUSES.map((_, i) => i).filter((i) => (mask >> i) & 1);
  if (open.length === 0) {
    return { mask, totalCost: 99999, fixedCost: 0, shipCost: 99999, assignments: [] };
  }
  const fixedCost = open.reduce((s, w) => s + WAREHOUSES[w].value, 0);
  let shipCost = 0;
  const assignments = CUSTOMERS.map((c) => {
    let bestW = open[0];
    let bestD = Infinity;
    for (const w of open) {
      const d = dist(WAREHOUSES[w], c);
      if (d < bestD) {
        bestD = d;
        bestW = w;
      }
    }
    shipCost += bestD * c.value * 0.085 * shipWeight;
    return bestW;
  });
  return {
    mask,
    totalCost: fixedCost + shipCost,
    fixedCost,
    shipCost,
    assignments,
  };
}

interface TraceStep {
  step: number;
  evalRes: EvalRes;
  bestCost: number;
  note: string;
}

function buildTraces(shipWeight: number) {
  // Exact global optimum over 2^6 - 1 = 63 non-empty subsets
  let exactBest = evalMask(1, shipWeight);
  for (let m = 1; m < 64; m++) {
    const r = evalMask(m, shipWeight);
    if (r.totalCost < exactBest.totalCost) exactBest = r;
  }

  // 1. Greedy Add trace
  const greedyTrace: TraceStep[] = [];
  let gMask = 0;
  let gBest = 99999;
  for (let round = 0; round < 6; round++) {
    let nextMask = gMask;
    let nextRes = evalMask(gMask, shipWeight);
    for (let w = 0; w < 6; w++) {
      if ((gMask >> w) & 1) continue;
      const r = evalMask(gMask | (1 << w), shipWeight);
      if (r.totalCost < nextRes.totalCost) {
        nextRes = r;
        nextMask = gMask | (1 << w);
      }
    }
    if (nextMask === gMask) break;
    gMask = nextMask;
    gBest = Math.min(gBest, nextRes.totalCost);
    greedyTrace.push({
      step: round + 1,
      evalRes: nextRes,
      bestCost: gBest,
      note: `贪心增开仓位，总成本降至 ${nextRes.totalCost.toFixed(0)}`,
    });
  }

  // 2. Branch & Bound trace (pruning subsets where fixedCost + minShip >= incumbent)
  const minShipLB = CUSTOMERS.reduce((s, c) => {
    const md = Math.min(...WAREHOUSES.map((w) => dist(w, c)));
    return s + md * c.value * 0.085 * shipWeight;
  }, 0);

  const bbTrace: TraceStep[] = [];
  let bbIncumbent = evalMask(0b000001, shipWeight);
  let pruned = 0;
  let visited = 0;

  function dfs(w: number, mask: number, curFixed: number) {
    visited++;
    if (curFixed + minShipLB >= bbIncumbent.totalCost) {
      pruned++;
      return;
    }
    if (w === 6) {
      if (mask === 0) return;
      const r = evalMask(mask, shipWeight);
      if (r.totalCost < bbIncumbent.totalCost) {
        bbIncumbent = r;
        bbTrace.push({
          step: visited,
          evalRes: r,
          bestCost: r.totalCost,
          note: `节点 #${visited} 刷新最优上界 ${r.totalCost.toFixed(0)}（已剪枝 ${pruned} 支）`,
        });
      }
      return;
    }
    dfs(w + 1, mask | (1 << w), curFixed + WAREHOUSES[w].value);
    dfs(w + 1, mask, curFixed);
  }
  dfs(0, 0, 0);
  if (bbTrace.length === 0) {
    bbTrace.push({ step: 1, evalRes: bbIncumbent, bestCost: bbIncumbent.totalCost, note: "直接命中全局最优" });
  }

  // 3. Simulated Annealing trace
  let seed = 202605;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let curM = 0b000001;
  let curR = evalMask(curM, shipWeight);
  let bestR = curR;
  const saTrace: TraceStep[] = [
    { step: 0, evalRes: curR, bestCost: bestR.totalCost, note: "初始单仓解" },
  ];
  for (let it = 1; it <= 24; it++) {
    const temp = 120 * Math.pow(0.05, it / 24);
    const w = Math.floor(rand() * 6);
    const candM = curM ^ (1 << w);
    if (candM === 0) continue;
    const candR = evalMask(candM, shipWeight);
    const delta = candR.totalCost - curR.totalCost;
    if (delta < 0 || rand() < Math.exp(-delta / Math.max(temp, 1))) {
      curM = candM;
      curR = candR;
      if (curR.totalCost < bestR.totalCost) bestR = curR;
    }
    saTrace.push({
      step: it,
      evalRes: bestR,
      bestCost: bestR.totalCost,
      note: `迭代 #${it}（温度 ${temp.toFixed(1)}），当前最优 ${bestR.totalCost.toFixed(0)}`,
    });
  }

  return { exactBest, greedyTrace, bbTrace, saTrace, pruned, visited };
}

type SolverAlgo = "greedy" | "sa" | "bb";

export function SolversDemo() {
  const [algo, setAlgo] = useState<SolverAlgo>("bb");
  const [shipWeight, setShipWeight] = useState(1.1);
  const [stepIdx, setStepIdx] = useState(99);
  const [playing, setPlaying] = useState(false);

  const data = useMemo(() => buildTraces(shipWeight), [shipWeight]);
  const trace =
    algo === "greedy" ? data.greedyTrace : algo === "sa" ? data.saTrace : data.bbTrace;
  const clampedIdx = Math.min(stepIdx, trace.length - 1);
  const current = trace[clampedIdx] || trace[trace.length - 1];

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= trace.length - 1) {
          setPlaying(false);
          return trace.length - 1;
        }
        return prev + 1;
      });
    }, 260);
    return () => clearInterval(id);
  }, [playing, trace.length]);

  const gapPct =
    ((current.evalRes.totalCost - data.exactBest.totalCost) / data.exactBest.totalCost) * 100;

  return (
    <div className="demo-shell">
      <div className="demo-toolbar">
        <div className="demo-controls">
          <button
            type="button"
            className={`btn btn-sm ${algo === "greedy" ? "active" : ""}`}
            onClick={() => {
              setPlaying(false);
              setAlgo("greedy");
              setStepIdx(99);
            }}
          >
            贪心构造 (Greedy)
          </button>
          <button
            type="button"
            className={`btn btn-sm ${algo === "sa" ? "active" : ""}`}
            onClick={() => {
              setPlaying(false);
              setAlgo("sa");
              setStepIdx(99);
            }}
          >
            模拟退火 (SA)
          </button>
          <button
            type="button"
            className={`btn btn-sm ${algo === "bb" ? "active" : ""}`}
            onClick={() => {
              setPlaying(false);
              setAlgo("bb");
              setStepIdx(99);
            }}
          >
            分支定界精确求解 (B&B)
          </button>
        </div>

        <div className="demo-controls">
          <div className="slider-group">
            <div className="slider-label">
              <span>运价系数（影响建仓数量）</span>
              <span className="mono">{shipWeight.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.2}
              step={0.1}
              value={shipWeight}
              onChange={(e) => {
                setShipWeight(Number(e.target.value));
                setStepIdx(99);
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setStepIdx(0);
              setPlaying(true);
            }}
          >
            {playing ? "搜索中..." : "▶ 播放收敛轨迹"}
          </button>
        </div>
      </div>

      <div className="demo-body">
        <div className="kpi-row">
          <div className="kpi-box">
            <div className="kpi-label">总成本（建仓+运输）</div>
            <div className={`kpi-value ${gapPct < 0.05 ? "good" : "warn"}`}>
              {current.evalRes.totalCost.toFixed(0)}
            </div>
            <div className="kpi-sub">
              建仓 {current.evalRes.fixedCost.toFixed(0)} + 运输{" "}
              {current.evalRes.shipCost.toFixed(0)}
            </div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">最优间隙 (Optimality Gap)</div>
            <div className={`kpi-value ${gapPct < 0.05 ? "good" : "warn"}`}>
              {gapPct.toFixed(2)}%
            </div>
            <div className="kpi-sub">理论全局最优 = {data.exactBest.totalCost.toFixed(0)}</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">开启仓库数</div>
            <div className="kpi-value">
              {WAREHOUSES.filter((_, i) => (current.evalRes.mask >> i) & 1).length} / 6
            </div>
            <div className="kpi-sub">调高运价自动多建前置仓</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">分支定界剪枝统计</div>
            <div className="kpi-value">
              {data.pruned} <span style={{ fontSize: 13 }}>支</span>
            </div>
            <div className="kpi-sub">共探查 {data.visited} 节点（含下界剪枝）</div>
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: "center" }}>
          {/* Left: 2D Facility Network Map */}
          <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, background: "#fbfbfa" }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--ink-secondary)" }}>
              2D 网络选址与客户分配实时视图（{current.note}）
            </div>
            <svg viewBox="0 0 100 100" style={{ width: "100%", height: "auto", maxHeight: 280, display: "block" }}>
              {/* Assignment edges */}
              {CUSTOMERS.map((c, ci) => {
                const wi = current.evalRes.assignments[ci];
                if (wi === undefined) return null;
                const w = WAREHOUSES[wi];
                return (
                  <line
                    key={`e-${ci}`}
                    x1={w.x}
                    y1={w.y}
                    x2={c.x}
                    y2={c.y}
                    stroke={W_COLORS[wi]}
                    strokeWidth="0.65"
                    opacity="0.48"
                  />
                );
              })}

              {/* Customer nodes */}
              {CUSTOMERS.map((c, ci) => {
                const wi = current.evalRes.assignments[ci] ?? 0;
                return (
                  <circle
                    key={c.id}
                    cx={c.x}
                    cy={c.y}
                    r={1.3 + c.value / 25}
                    fill={W_COLORS[wi]}
                    opacity="0.88"
                  />
                );
              })}

              {/* Candidate warehouses */}
              {WAREHOUSES.map((w, wi) => {
                const isOpen = Boolean((current.evalRes.mask >> wi) & 1);
                return (
                  <g key={w.id}>
                    <rect
                      x={w.x - 3.2}
                      y={w.y - 3.2}
                      width={6.4}
                      height={6.4}
                      rx="1.2"
                      fill={isOpen ? W_COLORS[wi] : "#ffffff"}
                      stroke={isOpen ? "#141518" : "#9ca3af"}
                      strokeWidth={isOpen ? "0.9" : "0.7"}
                      strokeDasharray={isOpen ? undefined : "1.5 1"}
                    />
                    <text
                      x={w.x}
                      y={w.y - 5.2}
                      textAnchor="middle"
                      fontSize="3.1"
                      fontWeight="700"
                      fill={isOpen ? "#141518" : "#9ca3af"}
                      stroke="#fbfbfa"
                      strokeWidth="0.9"
                      paintOrder="stroke"
                    >
                      {w.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right: Objective Convergence Curve */}
          <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, background: "#ffffff" }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: "var(--ink-secondary)" }}>
              目标函数收敛曲线（虚线 = 理论全局最优下界）
            </div>
            {(() => {
              const W = 380;
              const H = 220;
              const pL = 42;
              const pR = 14;
              const pT = 16;
              const pB = 26;
              const visible = trace.slice(0, clampedIdx + 1);
              const maxC = Math.max(...trace.map((t) => t.bestCost), data.exactBest.totalCost * 1.12);
              const minC = data.exactBest.totalCost * 0.94;
              const xOf = (i: number) =>
                pL + (i / Math.max(1, trace.length - 1)) * (W - pL - pR);
              const yOf = (v: number) =>
                pT + (1 - (v - minC) / Math.max(1, maxC - minC)) * (H - pT - pB);

              return (
                <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
                  <line
                    x1={pL}
                    y1={yOf(data.exactBest.totalCost)}
                    x2={W - pR}
                    y2={yOf(data.exactBest.totalCost)}
                    stroke="#047857"
                    strokeWidth="1.4"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={W - pR - 2}
                    y={yOf(data.exactBest.totalCost) + 12}
                    textAnchor="end"
                    fontSize="10"
                    fill="#047857"
                    className="mono"
                  >
                    Global Opt = {data.exactBest.totalCost.toFixed(0)}
                  </text>

                  {visible.length > 1 && (
                    <path
                      d={visible
                        .map((t, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(t.bestCost).toFixed(1)}`)
                        .join(" ")}
                      fill="none"
                      stroke="#1d4ed8"
                      strokeWidth="2.4"
                    />
                  )}
                  {visible.map((t, i) => (
                    <circle key={i} cx={xOf(i)} cy={yOf(t.bestCost)} r="3.2" fill="#1d4ed8" />
                  ))}
                  <text x={pL} y={H - 6} fontSize="10" fill="#6b7280" className="mono">
                    Step 0
                  </text>
                  <text x={W - pR} y={H - 6} textAnchor="end" fontSize="10" fill="#6b7280" className="mono">
                    Step {trace.length - 1}
                  </text>
                </svg>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
