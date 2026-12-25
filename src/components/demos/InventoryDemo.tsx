"use client";

import { useEffect, useMemo, useState } from "react";

type InvPolicy = "dos14" | "eoq_naive" | "sS_joint";

interface DayPoint {
  day: number;
  onHand: number;
  invPos: number;
  demand: number;
  stockout: number;
  ordered: number;
  sPoint: number;
  safetyStock: number;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function runInvSim(
  policy: InvPolicy,
  demandStd: number,
  ltStd: number,
  zScore: number
): {
  days: DayPoint[];
  fillRate: number;
  avgInvDays: number;
  stockoutDays: number;
  totalCostK: number;
} {
  const rand = seededRand(202603);
  const N = 120;
  const meanD = 50;
  const meanLT = 6;
  const orderCost = 180;
  const holdCost = 0.24;
  const stockoutCost = 15;
  const eoq = Math.round(Math.sqrt((2 * orderCost * meanD * 365) / (holdCost * 365)));

  const sigmaJoint = Math.sqrt(meanLT * demandStd * demandStd + meanD * meanD * ltStd * ltStd);
  const sigmaNaive = Math.sqrt(meanLT) * demandStd;

  let safetyStock = 0;
  let sPoint = 0;
  let STarget = 0;

  if (policy === "dos14") {
    safetyStock = meanD * 8;
    sPoint = meanD * 14;
    STarget = meanD * 22;
  } else if (policy === "eoq_naive") {
    safetyStock = zScore * sigmaNaive;
    sPoint = meanD * meanLT + safetyStock;
    STarget = sPoint + eoq;
  } else {
    safetyStock = zScore * sigmaJoint;
    sPoint = meanD * meanLT + safetyStock;
    STarget = sPoint + eoq;
  }

  let onHand = Math.round(sPoint + eoq * 0.55);
  let pipeline: { arriveDay: number; qty: number }[] = [];
  const days: DayPoint[] = [];

  let totalDem = 0;
  let totalServed = 0;
  let totalHold = 0;
  let totalOrder = 0;
  let totalStockout = 0;
  let stockoutDays = 0;
  let invSum = 0;

  for (let d = 0; d < N; d++) {
    const arrived = pipeline.filter((p) => p.arriveDay <= d).reduce((s, p) => s + p.qty, 0);
    pipeline = pipeline.filter((p) => p.arriveDay > d);
    onHand += arrived;

    const g1 = (rand() + rand() + rand() - 1.5) * 1.63;
    const g2 = (rand() + rand() + rand() - 1.5) * 1.63;
    const demand = Math.max(5, Math.round(meanD + g1 * demandStd));
    const lt = Math.max(1, Math.round(meanLT + g2 * ltStd));

    const served = Math.min(onHand, demand);
    const stockout = Math.max(0, demand - served);
    onHand -= served;

    totalDem += demand;
    totalServed += served;
    if (stockout > 0) {
      stockoutDays += 1;
      totalStockout += stockout * stockoutCost;
    }
    totalHold += onHand * holdCost;
    invSum += onHand;

    const onOrder = pipeline.reduce((s, p) => s + p.qty, 0);
    const invPos = onHand + onOrder;
    let ordered = 0;
    if (invPos <= sPoint) {
      ordered = policy === "eoq_naive" ? eoq : Math.max(eoq * 0.5, STarget - invPos);
      pipeline.push({ arriveDay: d + lt, qty: Math.round(ordered) });
      totalOrder += orderCost;
    }

    days.push({
      day: d + 1,
      onHand: Math.round(onHand),
      invPos: Math.round(invPos + ordered),
      demand,
      stockout,
      ordered: Math.round(ordered),
      sPoint: Math.round(sPoint),
      safetyStock: Math.round(safetyStock),
    });
  }

  return {
    days,
    fillRate: (totalServed / Math.max(1, totalDem)) * 100,
    avgInvDays: invSum / N / meanD,
    stockoutDays,
    totalCostK: ((totalHold + totalOrder + totalStockout) * (365 / N)) / 1000,
  };
}

export function InventoryDemo() {
  const [policy, setPolicy] = useState<InvPolicy>("sS_joint");
  const [demandStd, setDemandStd] = useState(20);
  const [ltStd, setLtStd] = useState(3.0);
  const [zScore, setZScore] = useState(1.85);
  const [visibleDays, setVisibleDays] = useState(120);
  const [playing, setPlaying] = useState(false);

  const sim = useMemo(
    () => runInvSim(policy, demandStd, ltStd, zScore),
    [policy, demandStd, ltStd, zScore]
  );

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setVisibleDays((v) => {
        if (v >= 120) {
          setPlaying(false);
          return 120;
        }
        return v + 3;
      });
    }, 90);
    return () => clearInterval(id);
  }, [playing]);

  const W = 860;
  const H = 290;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const slice = sim.days.slice(0, visibleDays);
  const maxY = Math.max(
    900,
    ...sim.days.map((d) => Math.max(d.onHand, d.sPoint * 1.15) * 1.12)
  );
  const xOf = (idx: number) => padL + (idx / 119) * (W - padL - padR);
  const yOf = (v: number) => padT + (1 - v / maxY) * (H - padT - padB);

  const sPoint = sim.days[0]?.sPoint ?? 0;
  const ss = sim.days[0]?.safetyStock ?? 0;

  return (
    <div className="demo-shell">
      <div className="demo-toolbar">
        <div className="demo-controls">
          <button
            type="button"
            className={`btn btn-sm ${policy === "dos14" ? "active" : ""}`}
            onClick={() => setPolicy("dos14")}
          >
            固定 14 天 DOS
          </button>
          <button
            type="button"
            className={`btn btn-sm ${policy === "eoq_naive" ? "active" : ""}`}
            onClick={() => setPolicy("eoq_naive")}
          >
            经典 EOQ（忽略交期方差）
          </button>
          <button
            type="button"
            className={`btn btn-sm ${policy === "sS_joint" ? "active" : ""}`}
            onClick={() => setPolicy("sS_joint")}
          >
            (s, S) 需求+交期联合建模
          </button>
        </div>

        <div className="demo-controls">
          <div className="slider-group">
            <div className="slider-label">
              <span>需求波动 σ_D</span>
              <span className="mono">{demandStd}</span>
            </div>
            <input
              type="range"
              min={5}
              max={35}
              step={1}
              value={demandStd}
              onChange={(e) => setDemandStd(Number(e.target.value))}
            />
          </div>
          <div className="slider-group">
            <div className="slider-label">
              <span>交期抖动 σ_LT</span>
              <span className="mono">{ltStd.toFixed(1)} 天</span>
            </div>
            <input
              type="range"
              min={0}
              max={4.5}
              step={0.5}
              value={ltStd}
              onChange={(e) => setLtStd(Number(e.target.value))}
            />
          </div>
          <div className="slider-group">
            <div className="slider-label">
              <span>安全系数 Z</span>
              <span className="mono">{zScore.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={1.0}
              max={2.4}
              step={0.05}
              value={zScore}
              onChange={(e) => setZScore(Number(e.target.value))}
            />
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (visibleDays >= 120) setVisibleDays(6);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "暂停" : "▶ 仿真锯齿波形"}
          </button>
        </div>
      </div>

      <div className="demo-body">
        <div className="kpi-row">
          <div className="kpi-box">
            <div className="kpi-label">年化总成本（持有+订货+缺货）</div>
            <div className="kpi-value">
              {sim.totalCostK.toFixed(1)} <span style={{ fontSize: 13 }}>千元</span>
            </div>
            <div className="kpi-sub">安全库存 {ss} 件 · 订货点 {sPoint} 件</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">现货满足率 (Fill Rate)</div>
            <div
              className={`kpi-value ${
                sim.fillRate >= 98 ? "good" : sim.fillRate >= 94 ? "warn" : "bad"
              }`}
            >
              {sim.fillRate.toFixed(2)}%
            </div>
            <div className="kpi-sub">满足件数 / 总需求件数</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">平均库存周转天数</div>
            <div className="kpi-value">
              {sim.avgInvDays.toFixed(1)} <span style={{ fontSize: 13 }}>天</span>
            </div>
            <div className="kpi-sub">越低资金占用越少</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">120 天内缺货次数</div>
            <div className={`kpi-value ${sim.stockoutDays === 0 ? "good" : "bad"}`}>
              {sim.stockoutDays} <span style={{ fontSize: 13 }}>天</span>
            </div>
            <div className="kpi-sub">红色竖条标出断货日</div>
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

            {/* Safety Stock band */}
            <rect
              x={padL}
              y={yOf(ss)}
              width={W - padL - padR}
              height={H - padB - yOf(ss)}
              fill="rgba(4, 120, 87, 0.08)"
            />

            {/* Reorder Point s line */}
            <line
              x1={padL}
              y1={yOf(sPoint)}
              x2={W - padR}
              y2={yOf(sPoint)}
              stroke="#b45309"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <rect
              x={padL + 6}
              y={yOf(sPoint) - 18}
              width={118}
              height={16}
              rx="3"
              fill="rgba(255, 255, 255, 0.92)"
            />
            <text x={padL + 10} y={yOf(sPoint) - 6} textAnchor="start" fontSize="10.5" fill="#b45309" fontWeight="600">
              再订货点 s = {sPoint}
            </text>

            {/* Stockout red markers */}
            {slice.map((pt, i) =>
              pt.stockout > 0 ? (
                <rect
                  key={`so-${i}`}
                  x={xOf(i) - 2}
                  y={padT}
                  width={4}
                  height={H - padT - padB}
                  fill="rgba(190, 18, 60, 0.28)"
                />
              ) : null
            )}

            {/* On-hand sawtooth curve */}
            {slice.length > 0 && (
              <path
                d={slice
                  .map((pt, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(pt.onHand).toFixed(1)}`)
                  .join(" ")}
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2.1"
              />
            )}

            {[1, 20, 40, 60, 80, 100, 120].map((d) => (
              <text
                key={d}
                x={xOf(d - 1)}
                y={H - 8}
                textAnchor="middle"
                fontSize="10"
                fill="#6b7280"
                className="mono"
              >
                D{d}
              </text>
            ))}
          </svg>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
            marginTop: 10,
            fontSize: 12,
            color: "var(--ink-secondary)",
          }}
        >
          <span><strong style={{ color: "#1d4ed8" }}>━━</strong> 现货库存水位（锯齿波）</span>
          <span><strong style={{ color: "#b45309" }}>╌╌</strong> 再订货点 s</span>
          <span><strong style={{ color: "#047857" }}>■</strong> 安全库存缓冲带</span>
          <span><strong style={{ color: "#be123c" }}>┃</strong> 缺货告警日</span>
        </div>
      </div>
    </div>
  );
}
