"use client";

import { useEffect, useMemo, useState } from "react";

interface JobItem {
  id: string;
  family: number; // 0:A, 1:B, 2:C, 3:D
  proc: number;
  due: number;
  weight: number;
  rush?: boolean;
}

interface PlacedBlock {
  job: JobItem;
  machine: number;
  setupStart: number;
  start: number;
  end: number;
  tardy: number;
}

const FAM_COLORS = ["#2563eb", "#059669", "#d97706", "#7c3aed"];
const FAM_NAMES = ["A型·主控板", "B型·射频盒", "C型·电源模组", "D型·散热壳"];

const SETUP_MAT = [
  [0.4, 2.8, 3.2, 3.5],
  [3.0, 0.4, 2.5, 3.2],
  [3.2, 2.6, 0.4, 2.8],
  [3.5, 3.2, 2.6, 0.4],
];

const BASE_JOBS: JobItem[] = [
  { id: "J01", family: 0, proc: 4.5, due: 18, weight: 1.5 },
  { id: "J02", family: 2, proc: 5.5, due: 20, weight: 1.0 },
  { id: "J03", family: 1, proc: 4.0, due: 16, weight: 2.0 },
  { id: "J04", family: 3, proc: 6.0, due: 25, weight: 1.0 },
  { id: "J05", family: 0, proc: 5.0, due: 22, weight: 1.5 },
  { id: "J06", family: 1, proc: 3.5, due: 15, weight: 2.0 },
  { id: "J07", family: 2, proc: 4.5, due: 24, weight: 1.0 },
  { id: "J08", family: 3, proc: 5.0, due: 21, weight: 1.5 },
  { id: "J09", family: 0, proc: 3.5, due: 19, weight: 1.0 },
  { id: "J10", family: 2, proc: 5.0, due: 26, weight: 1.5 },
  { id: "J11", family: 1, proc: 4.5, due: 23, weight: 1.0 },
  { id: "J12", family: 3, proc: 4.0, due: 27, weight: 1.0 },
  { id: "J13", family: 0, proc: 4.0, due: 28, weight: 1.5 },
  { id: "J14", family: 1, proc: 5.0, due: 29, weight: 1.0 },
];

const RUSH_JOBS: JobItem[] = [
  { id: "VIP1", family: 0, proc: 3.5, due: 10.5, weight: 5.0, rush: true },
  { id: "VIP2", family: 2, proc: 3.0, due: 11.5, weight: 5.0, rush: true },
];

function evalAssign(assign: number[][], jobs: JobItem[]) {
  const blocks: PlacedBlock[] = [];
  let makespan = 0;
  let totalSetup = 0;
  let totalTardiness = 0;
  let weightedTard = 0;

  assign.forEach((seq, m) => {
    let t = 0;
    let prevFam = -1;
    for (const jIdx of seq) {
      const job = jobs[jIdx];
      const setup = prevFam >= 0 ? SETUP_MAT[prevFam][job.family] : 0.4;
      const setupStart = t;
      const start = t + setup;
      const end = start + job.proc;
      const tardy = Math.max(0, end - job.due);
      blocks.push({ job, machine: m, setupStart, start, end, tardy });
      totalSetup += setup;
      totalTardiness += tardy;
      weightedTard += tardy * job.weight;
      t = end;
      prevFam = job.family;
    }
    if (t > makespan) makespan = t;
  });

  const obj = makespan * 1.4 + totalSetup * 1.2 + weightedTard * 3.5;
  return { blocks, makespan, totalSetup, totalTardiness, obj };
}

function buildListSchedule(order: number[], jobs: JobItem[], nM = 4): number[][] {
  const assign: number[][] = Array.from({ length: nM }, () => []);
  const mTime = new Array(nM).fill(0);
  const mFam = new Array(nM).fill(-1);
  for (const idx of order) {
    const j = jobs[idx];
    let bestM = 0;
    let bestEnd = 1e9;
    for (let m = 0; m < nM; m++) {
      const setup = mFam[m] >= 0 ? SETUP_MAT[mFam[m]][j.family] : 0.4;
      const end = mTime[m] + setup + j.proc;
      if (end < bestEnd) {
        bestEnd = end;
        bestM = m;
      }
    }
    assign[bestM].push(idx);
    mTime[bestM] = bestEnd;
    mFam[bestM] = j.family;
  }
  return assign;
}

function runSaTrace(init: number[][], jobs: JobItem[]): number[][][] {
  // Deterministic PRNG so every run is reproducible
  let seed = 202604;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let curr = init.map((s) => [...s]);
  let currObj = evalAssign(curr, jobs).obj;
  let best = curr.map((s) => [...s]);
  let bestObj = currObj;

  const snapshots: number[][][] = [best.map((s) => [...s])];
  const nM = curr.length;
  const totalIters = 720;

  for (let it = 0; it < totalIters; it++) {
    const temp = 14 * Math.pow(0.015, it / totalIters);
    const cand = curr.map((s) => [...s]);
    const nonEmpty = cand.map((s, m) => (s.length > 0 ? m : -1)).filter((m) => m >= 0);
    if (rand() < 0.55) {
      const m1 = nonEmpty[Math.floor(rand() * nonEmpty.length)];
      const i1 = Math.floor(rand() * cand[m1].length);
      const [jid] = cand[m1].splice(i1, 1);
      const m2 = Math.floor(rand() * nM);
      const i2 = Math.floor(rand() * (cand[m2].length + 1));
      cand[m2].splice(i2, 0, jid);
    } else {
      const m1 = nonEmpty[Math.floor(rand() * nonEmpty.length)];
      const m2 = nonEmpty[Math.floor(rand() * nonEmpty.length)];
      const i1 = Math.floor(rand() * cand[m1].length);
      const i2 = Math.floor(rand() * cand[m2].length);
      [cand[m1][i1], cand[m2][i2]] = [cand[m2][i2], cand[m1][i1]];
    }
    const candObj = evalAssign(cand, jobs).obj;
    const delta = candObj - currObj;
    if (delta < 0 || rand() < Math.exp(-delta / Math.max(temp, 1e-4))) {
      curr = cand;
      currObj = candObj;
      if (currObj < bestObj) {
        best = curr.map((s) => [...s]);
        bestObj = currObj;
      }
    }
    if ((it + 1) % 30 === 0) {
      snapshots.push(best.map((s) => [...s]));
    }
  }
  return snapshots;
}

type SchedMode = "fifo" | "edd" | "sa";

export function SchedulingDemo() {
  const [mode, setMode] = useState<SchedMode>("sa");
  const [withRush, setWithRush] = useState(false);
  const [saStep, setSaStep] = useState(24);
  const [playing, setPlaying] = useState(false);

  const jobs = useMemo(() => (withRush ? [...BASE_JOBS, ...RUSH_JOBS] : BASE_JOBS), [withRush]);

  const fifoAssign = useMemo(
    () => buildListSchedule(jobs.map((_, i) => i), jobs),
    [jobs]
  );
  const eddAssign = useMemo(
    () =>
      buildListSchedule(
        jobs.map((_, i) => i).sort((a, b) => jobs[a].due - jobs[b].due),
        jobs
      ),
    [jobs]
  );
  const saTrace = useMemo(() => runSaTrace(fifoAssign, jobs), [fifoAssign, jobs]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setSaStep((s) => {
        if (s >= saTrace.length - 1) {
          setPlaying(false);
          return saTrace.length - 1;
        }
        return s + 1;
      });
    }, 140);
    return () => clearInterval(id);
  }, [playing, saTrace.length]);

  const activeAssign =
    mode === "fifo"
      ? fifoAssign
      : mode === "edd"
        ? eddAssign
        : saTrace[Math.min(saStep, saTrace.length - 1)];

  const res = useMemo(() => evalAssign(activeAssign, jobs), [activeAssign, jobs]);
  const fifoRes = useMemo(() => evalAssign(fifoAssign, jobs), [fifoAssign, jobs]);

  const W = 860;
  const H = 260;
  const padL = 74;
  const padR = 20;
  const padT = 22;
  const padB = 30;
  const maxT = Math.max(36, fifoRes.makespan * 1.08, res.makespan * 1.08);
  const xOf = (t: number) => padL + (t / maxT) * (W - padL - padR);
  const rowH = (H - padT - padB) / 4;

  return (
    <div className="demo-shell">
      <div className="demo-toolbar">
        <div className="demo-controls">
          <button
            type="button"
            className={`btn btn-sm ${mode === "fifo" ? "active" : ""}`}
            onClick={() => {
              setPlaying(false);
              setMode("fifo");
            }}
          >
            FIFO 先到先排
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === "edd" ? "active" : ""}`}
            onClick={() => {
              setPlaying(false);
              setMode("edd");
            }}
          >
            EDD 最早交期
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === "sa" ? "active" : ""}`}
            onClick={() => {
              setMode("sa");
              setSaStep(saTrace.length - 1);
            }}
          >
            优化求解 (SA 退火)
          </button>
        </div>

        <div className="demo-controls">
          <button
            type="button"
            className={`btn btn-sm ${withRush ? "btn-accent" : ""}`}
            onClick={() => {
              setWithRush((v) => !v);
              setSaStep(saTrace.length - 1);
            }}
          >
            {withRush ? "✓ 已注入 2 张 VIP 紧急插单" : "🚨 注入 VIP 紧急插单"}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setMode("sa");
              if (saStep >= saTrace.length - 1) setSaStep(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "暂停演化" : "▶ 播放排程优化过程"}
          </button>
        </div>
      </div>

      <div className="demo-body">
        <div className="kpi-row">
          <div className="kpi-box">
            <div className="kpi-label">总交期逾期 (Tardiness)</div>
            <div
              className={`kpi-value ${
                res.totalTardiness < 0.5 ? "good" : res.totalTardiness < 10 ? "warn" : "bad"
              }`}
            >
              {res.totalTardiness.toFixed(1)} <span style={{ fontSize: 13 }}>h</span>
            </div>
            <div className="kpi-sub">FIFO 基线为 {fifoRes.totalTardiness.toFixed(1)} h</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">总换线/换模耗时</div>
            <div className={`kpi-value ${res.totalSetup < fifoRes.totalSetup * 0.75 ? "good" : ""}`}>
              {res.totalSetup.toFixed(1)} <span style={{ fontSize: 13 }}>h</span>
            </div>
            <div className="kpi-sub">同族聚簇可省大量换模</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">最大完工时间 (Makespan)</div>
            <div className="kpi-value">
              {res.makespan.toFixed(1)} <span style={{ fontSize: 13 }}>h</span>
            </div>
            <div className="kpi-sub">4 台机台最晚结束时刻</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-label">求解迭代进度</div>
            <div className="kpi-value">
              {mode === "sa" ? `${saStep * 30} / 720` : "单趟规则"}
            </div>
            <div className="kpi-sub">
              {mode === "sa" ? "真实邻域搜索快照" : "O(N log N) 静态排序"}
            </div>
          </div>
        </div>

        <div style={{ width: "100%", overflowX: "auto" }}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
            {/* Time grid */}
            {[0, 6, 12, 18, 24, 30, 36].map((h) => {
              if (h > maxT) return null;
              const x = xOf(h);
              return (
                <g key={h}>
                  <line x1={x} y1={padT} x2={x} y2={H - padB} stroke="#ecece7" strokeWidth="1" />
                  <text x={x} y={H - 10} textAnchor="middle" fontSize="10" fill="#6b7280" className="mono">
                    {h}h
                  </text>
                </g>
              );
            })}

            {/* Machine lanes */}
            {[0, 1, 2, 3].map((m) => {
              const y = padT + m * rowH;
              return (
                <g key={m}>
                  <rect
                    x={padL}
                    y={y + 4}
                    width={W - padL - padR}
                    height={rowH - 8}
                    fill="#f8f8f5"
                    rx="4"
                  />
                  <text x={padL - 10} y={y + rowH / 2 + 4} textAnchor="end" fontSize="12" fontWeight="700" fill="#374151" className="mono">
                    M{m + 1} 产线
                  </text>
                </g>
              );
            })}

            {/* Gantt blocks + setup blocks */}
            {res.blocks.map((b) => {
              const y = padT + b.machine * rowH + 8;
              const bh = rowH - 16;
              const sx = xOf(b.setupStart);
              const sw = Math.max(2, xOf(b.start) - sx);
              const jx = xOf(b.start);
              const jw = Math.max(8, xOf(b.end) - jx);
              const col = FAM_COLORS[b.job.family];
              const isTardy = b.tardy > 0.05;

              return (
                <g key={b.job.id}>
                  {/* Setup changeover block */}
                  <rect
                    x={sx}
                    y={y + 4}
                    width={sw}
                    height={bh - 8}
                    fill="#d1d5db"
                    rx="2"
                  />
                  {/* Job processing block */}
                  <rect
                    x={jx}
                    y={y}
                    width={jw}
                    height={bh}
                    fill={col}
                    opacity={isTardy ? 0.92 : 0.88}
                    stroke={isTardy ? "#be123c" : b.job.rush ? "#141518" : "none"}
                    strokeWidth={isTardy ? 2.4 : b.job.rush ? 2 : 0}
                    rx="4"
                  />
                  <text
                    x={jx + jw / 2}
                    y={y + bh / 2 + 4}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#ffffff"
                    className="mono"
                  >
                    {b.job.id}
                  </text>
                </g>
              );
            })}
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
          {FAM_NAMES.map((name, idx) => (
            <span key={name}>
              <strong style={{ color: FAM_COLORS[idx] }}>■</strong> {name}
            </span>
          ))}
          <span><strong style={{ color: "#9ca3af" }}>■</strong> 灰色块 = 换线/换模损耗</span>
          <span><strong style={{ color: "#be123c" }}>▢</strong> 红框 = 交期逾期工单</span>
        </div>
      </div>
    </div>
  );
}
