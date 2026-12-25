"use client";

import { useEffect, useMemo, useState } from "react";

interface SeriesPoint {
  day: number;
  actual: number;
  promo: number;
  ets: number;
  arx: number;
  croston: number;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function runForecastSimulation(
  promoLift: number,
  zeroRate: number,
  noiseStd: number
): { points: SeriesPoint[]; splitDay: number } {
  const rand = seededRand(202601);
  const totalDays = 56;
  const splitDay = 35; // 35 train + 21 test
  const actuals: number[] = [];
  const promos: number[] = [];

  for (let d = 0; d < totalDays; d++) {
    const isPromo = (d >= 12 && d <= 15) || (d >= 26 && d <= 28) || (d >= 41 && d <= 44) ? 1 : 0;
    promos.push(isPromo);
    const seasonal = 100 + 22 * Math.sin((2 * Math.PI * d) / 7) + 0.4 * d;
    const gaussian = (rand() + rand() + rand() - 1.5) * 1.6 * noiseStd;
    let val = seasonal + isPromo * promoLift + gaussian;
    if (zeroRate > 0 && rand() < zeroRate) {
      val = 0;
    } else if (zeroRate > 0) {
      val = val * (1 + zeroRate * 0.45);
    }
    actuals.push(Math.max(0, Math.round(val * 10) / 10));
  }

  // 1. Holt-Winters additive ETS (season=7)
  const alpha = 0.25;
  const beta = 0.05;
  const gamma = 0.22;
  let level = actuals.slice(0, 7).reduce((a, b) => a + b, 0) / 7;
  let trend =
    (actuals.slice(7, 14).reduce((a, b) => a + b, 0) / 7 - level) / 7;
  const seas = actuals.slice(0, 7).map((v) => v - level);
  const etsPred: number[] = new Array(totalDays).fill(0);

  for (let d = 0; d < splitDay; d++) {
    const sIdx = d % 7;
    const prevL = level;
    const f = Math.max(0, level + trend + seas[sIdx]);
    etsPred[d] = f;
    level = alpha * (actuals[d] - seas[sIdx]) + (1 - alpha) * (level + trend);
    trend = beta * (level - prevL) + (1 - beta) * trend;
    seas[sIdx] = gamma * (actuals[d] - level) + (1 - gamma) * seas[sIdx];
  }
  for (let d = splitDay; d < totalDays; d++) {
    const h = d - splitDay + 1;
    etsPred[d] = Math.max(0, level + h * trend + seas[d % 7]);
  }

  // 2. Croston-SBA
  const cAlpha = 0.18;
  let z = 0;
  let p = 1;
  let lastNz = -1;
  const crostonPred: number[] = new Array(totalDays).fill(0);
  for (let d = 0; d < splitDay; d++) {
    if (actuals[d] > 0) {
      if (lastNz < 0) {
        z = actuals[d];
        p = 1;
      } else {
        z = cAlpha * actuals[d] + (1 - cAlpha) * z;
        p = cAlpha * (d - lastNz) + (1 - cAlpha) * p;
      }
      lastNz = d;
    }
    crostonPred[d] = lastNz < 0 ? 0 : (1 - cAlpha / 2) * (z / Math.max(1, p));
  }
  const finalCroston = lastNz < 0 ? 0 : (1 - cAlpha / 2) * (z / Math.max(1, p));
  for (let d = splitDay; d < totalDays; d++) crostonPred[d] = finalCroston;

  // 3. ARX + Promo (ordinary least squares on train: [1, sin, cos, promo, lag7])
  // Using normal equations on 5 features
  const feats = (d: number, arr: number[]) => [
    1,
    Math.sin((2 * Math.PI * d) / 7),
    Math.cos((2 * Math.PI * d) / 7),
    promos[d],
    d >= 7 ? arr[d - 7] : level,
  ];
  const k = 5;
  const XtX = Array.from({ length: k }, () => new Array(k).fill(0));
  const Xty = new Array(k).fill(0);
  for (let d = 7; d < splitDay; d++) {
    const x = feats(d, actuals);
    for (let i = 0; i < k; i++) {
      Xty[i] += x[i] * actuals[d];
      for (let j = 0; j < k; j++) XtX[i][j] += x[i] * x[j];
    }
  }
  // Ridge regularization
  for (let i = 1; i < k; i++) XtX[i][i] += 2.0;

  // Gaussian elimination
  const aug = XtX.map((row, i) => [...row, Xty[i]]);
  for (let i = 0; i < k; i++) {
    let pivot = i;
    for (let r = i + 1; r < k; r++) {
      if (Math.abs(aug[r][i]) > Math.abs(aug[pivot][i])) pivot = r;
    }
    [aug[i], aug[pivot]] = [aug[pivot], aug[i]];
    const diag = aug[i][i] || 1e-6;
    for (let j = i; j <= k; j++) aug[i][j] /= diag;
    for (let r = 0; r < k; r++) {
      if (r === i) continue;
      const factor = aug[r][i];
      for (let j = i; j <= k; j++) aug[r][j] -= factor * aug[i][j];
    }
  }
  const w = aug.map((row) => row[k]);
  const arxBuf = [...actuals];
  const arxPred: number[] = new Array(totalDays).fill(0);
  for (let d = 0; d < totalDays; d++) {
    const x = feats(d, d < splitDay ? actuals : arxBuf);
    const pred = Math.max(0, x.reduce((s, xi, idx) => s + xi * w[idx], 0));
    arxPred[d] = pred;
    if (d >= splitDay) arxBuf[d] = pred;
  }

  const points: SeriesPoint[] = actuals.map((actual, d) => ({
    day: d + 1,
    actual,
    promo: promos[d],
    ets: Math.round(etsPred[d] * 10) / 10,
    arx: Math.round(arxPred[d] * 10) / 10,
    croston: Math.round(crostonPred[d] * 10) / 10,
  }));

  return { points, splitDay };
}

function calcWape(points: SeriesPoint[], key: "ets" | "arx" | "croston") {
  const sumAct = points.reduce((s, p) => s + Math.abs(p.actual), 0);
  if (sumAct < 1e-6) return 0;
  const sumErr = points.reduce((s, p) => s + Math.abs(p.actual - p[key]), 0);
  return (sumErr / sumAct) * 100;
}

export function ForecastingDemo() {
  const [promoLift, setPromoLift] = useState(75);
  const [zeroRate, setZeroRate] = useState(0);
  const [noiseStd, setNoiseStd] = useState(12);
  const [horizonStep, setHorizonStep] = useState(21);
  const [playing, setPlaying] = useState(false);

  const { points, splitDay } = useMemo(
    () => runForecastSimulation(promoLift, zeroRate, noiseStd),
    [promoLift, zeroRate, noiseStd]
  );

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setHorizonStep((prev) => {
        if (prev >= 21) {
          setPlaying(false);
          return 21;
        }
        return prev + 1;
      });
    }, 180);
    return () => clearInterval(id);
  }, [playing]);

  const testSlice = points.slice(splitDay, splitDay + horizonStep);
  const wapeEts = calcWape(testSlice, "ets");
  const wapeArx = calcWape(testSlice, "arx");
  const wapeCroston = calcWape(testSlice, "croston");
  const bestWape = Math.min(wapeEts, wapeArx, wapeCroston);

  // SVG dimensions
  const W = 860;
  const H = 290;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const maxY = Math.max(
    180,
    ...points.map((p) => Math.max(p.actual, p.ets, p.arx, p.croston)) * 1.1
  );
  const xOf = (idx: number) => padL + (idx / (points.length - 1)) * (W - padL - padR);
  const yOf = (v: number) => padT + (1 - v / maxY) * (H - padT - padB);

  const buildPath = (arr: SeriesPoint[], getter: (p: SeriesPoint) => number, offset = 0) =>
    arr
      .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(offset + i).toFixed(1)},${yOf(getter(p)).toFixed(1)}`)
      .join(" ");

  const visibleTest = points.slice(splitDay, splitDay + horizonStep);

  return (
    <div className="demo-shell">
      <div className="demo-toolbar">
        <div className="demo-controls">
          <div className="slider-group">
            <div className="slider-label">
              <span>促销拉升强度</span>
              <span className="mono">+{promoLift}</span>
            </div>
            <input
              type="range"
              min={0}
              max={120}
              step={5}
              value={promoLift}
              onChange={(e) => setPromoLift(Number(e.target.value))}
            />
          </div>
          <div className="slider-group">
            <div className="slider-label">
              <span>零值间歇率</span>
              <span className="mono">{Math.round(zeroRate * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.75}
              step={0.05}
              value={zeroRate}
              onChange={(e) => setZeroRate(Number(e.target.value))}
            />
          </div>
          <div className="slider-group">
            <div className="slider-label">
              <span>随机波动 σ</span>
              <span className="mono">{noiseStd}</span>
            </div>
            <input
              type="range"
              min={2}
              max={30}
              step={2}
              value={noiseStd}
              onChange={(e) => setNoiseStd(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="demo-controls">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setPromoLift(85);
              setZeroRate(0);
              setNoiseStd(10);
              setHorizonStep(21);
            }}
          >
            预设：大促零售
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setPromoLift(0);
              setZeroRate(0.65);
              setNoiseStd(14);
              setHorizonStep(21);
            }}
          >
            预设：间歇备件
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (horizonStep >= 21) setHorizonStep(1);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "暂停推进" : "▶ 逐日滚动预测"}
          </button>
        </div>
      </div>

      <div className="demo-body">
        <div className="kpi-row">
          <div className="kpi-box">
            <div className="kpi-label">验证窗口进度</div>
            <div className="kpi-value">
              {horizonStep} / 21 <span style={{ fontSize: 13 }}>天</span>
            </div>
            <div className="kpi-sub">前 35 天训练 · 后 21 天盲测</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">Holt-Winters (ETS) WAPE</div>
            <div className={`kpi-value ${wapeEts === bestWape ? "good" : ""}`}>
              {wapeEts.toFixed(1)}%
            </div>
            <div className="kpi-sub">纯时间序列，无促销特征</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">ARX + 促销协变量 WAPE</div>
            <div className={`kpi-value ${wapeArx === bestWape ? "good" : ""}`}>
              {wapeArx.toFixed(1)}%
            </div>
            <div className="kpi-sub">引入未来促销日历特征</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">Croston-SBA WAPE</div>
            <div className={`kpi-value ${wapeCroston === bestWape ? "good" : ""}`}>
              {wapeCroston.toFixed(1)}%
            </div>
            <div className="kpi-sub">拆解需求间隔与批量</div>
          </div>
        </div>

        <div style={{ width: "100%", overflowX: "auto" }}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
            {/* Grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padT + frac * (H - padT - padB);
              const val = Math.round(maxY * (1 - frac));
              return (
                <g key={frac}>
                  <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#ecece7" strokeWidth="1" />
                  <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#777" className="mono">
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Promo shaded bands */}
            {points.map((p, i) =>
              p.promo > 0 ? (
                <rect
                  key={`pr-${i}`}
                  x={xOf(i) - 5}
                  y={padT}
                  width={10}
                  height={H - padT - padB}
                  fill="rgba(180, 83, 9, 0.09)"
                />
              ) : null
            )}

            {/* Split line */}
            <line
              x1={xOf(splitDay)}
              y1={padT}
              x2={xOf(splitDay)}
              y2={H - padB}
              stroke="#141518"
              strokeDasharray="4 4"
              strokeWidth="1.2"
            />
            <text x={xOf(splitDay) + 6} y={padT + 12} fontSize="11" fill="#141518" fontWeight="600">
              预测起点 (Day 36) →
            </text>

            {/* Train actual */}
            <path
              d={buildPath(points.slice(0, splitDay + 1), (p) => p.actual, 0)}
              fill="none"
              stroke="#141518"
              strokeWidth="1.8"
            />

            {/* Test actual (revealed up to horizonStep) */}
            {visibleTest.length > 0 && (
              <path
                d={buildPath(visibleTest, (p) => p.actual, splitDay)}
                fill="none"
                stroke="#141518"
                strokeWidth="2.2"
              />
            )}

            {/* Forecast curves */}
            {visibleTest.length > 0 && (
              <>
                <path
                  d={buildPath(visibleTest, (p) => p.ets, splitDay)}
                  fill="none"
                  stroke="#1d4ed8"
                  strokeWidth="2"
                  strokeDasharray="5 3"
                />
                <path
                  d={buildPath(visibleTest, (p) => p.arx, splitDay)}
                  fill="none"
                  stroke="#047857"
                  strokeWidth="2.3"
                />
                <path
                  d={buildPath(visibleTest, (p) => p.croston, splitDay)}
                  fill="none"
                  stroke="#b45309"
                  strokeWidth="1.8"
                  strokeDasharray="2 3"
                />
              </>
            )}

            {/* X-axis ticks */}
            {[1, 14, 28, 35, 42, 49, 56].map((d) => (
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
          <span>
            <strong style={{ color: "#141518" }}>━━</strong> 实际需求
          </span>
          <span>
            <strong style={{ color: "#047857" }}>━━</strong> ARX + 促销特征
          </span>
          <span>
            <strong style={{ color: "#1d4ed8" }}>╌╌</strong> Holt-Winters (ETS)
          </span>
          <span>
            <strong style={{ color: "#b45309" }}>┄┄</strong> Croston-SBA
          </span>
          <span>
            <span
              style={{
                display: "inline-block",
                width: 10,
                height: 10,
                background: "rgba(180,83,9,0.22)",
                verticalAlign: "middle",
                marginRight: 4,
              }}
            />
            阴影区 = 促销期
          </span>
        </div>
      </div>
    </div>
  );
}
