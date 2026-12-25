"use client";

import { useState } from "react";

export interface EvolutionStage {
  era: string;
  name: string;
  methods: string;
  breakthrough: string;
  industryNote?: string;
  limit: string;
  highlight?: boolean;
}

export interface BenchmarkMetricDef {
  key: string;
  label: string;
  unit?: string;
  lowerIsBetter: boolean;
  decimals?: number;
}

export interface BenchmarkRow {
  method: string;
  family: string;
  badgeTone: "emerald" | "blue" | "amber" | "rose" | "violet";
  metrics: Record<string, number>;
  verdict: string;
  recommended?: boolean;
}

export interface BenchmarkScenario {
  id: string;
  name: string;
  datasetDesc: string;
  takeaway: string;
  rows: BenchmarkRow[];
}

export interface PitfallItem {
  tag: string;
  tone: "rose" | "amber" | "blue" | "emerald";
  title: string;
  body: string;
}

export function EvolutionSection({
  stages,
  subtitle,
}: {
  stages: EvolutionStage[];
  subtitle: string;
}) {
  return (
    <section className="lab-section">
      <div className="section-head">
        <div>
          <h2 className="section-title">
            <span className="section-num">01</span>技术演进脉络
          </h2>
          <p className="section-desc">{subtitle}</p>
        </div>
      </div>

      <div className="evo-grid">
        {stages.map((s, idx) => (
          <div key={idx} className={`evo-card ${s.highlight ? "highlight" : ""}`}>
            <div className="evo-era">{s.era}</div>
            <div className="evo-name">{s.name}</div>
            <div className="evo-methods">{s.methods}</div>
            <p className="evo-detail">{s.breakthrough}</p>
            {s.industryNote && (
              <p className="evo-detail" style={{ color: "var(--ink)", fontSize: "12.5px" }}>
                <strong>工业界实践：</strong>
                {s.industryNote}
              </p>
            )}
            <div className="evo-limit">
              <strong>边界与局限：</strong>
              {s.limit}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function BenchmarkArena({
  scenarios,
  metricDefs,
  primaryMetricKey,
  scriptPath,
  generatedAt,
}: {
  scenarios: BenchmarkScenario[];
  metricDefs: BenchmarkMetricDef[];
  primaryMetricKey: string;
  scriptPath: string;
  generatedAt: string;
}) {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [sortKey, setSortKey] = useState(primaryMetricKey);

  const scenario = scenarios[scenarioIdx] || scenarios[0];
  const activeMetric = metricDefs.find((m) => m.key === sortKey) || metricDefs[0];

  const sortedRows = [...scenario.rows].sort((a, b) => {
    const va = a.metrics[activeMetric.key] ?? 0;
    const vb = b.metrics[activeMetric.key] ?? 0;
    return activeMetric.lowerIsBetter ? va - vb : vb - va;
  });

  const values = sortedRows.map((r) => r.metrics[activeMetric.key] ?? 0);
  const maxVal = Math.max(...values, 1e-9);
  const bestVal = activeMetric.lowerIsBetter ? Math.min(...values) : Math.max(...values);

  return (
    <section className="lab-section">
      <div className="section-head">
        <div>
          <h2 className="section-title">
            <span className="section-num">03</span>同台打擂 Benchmark（真实离线计算）
          </h2>
          <p className="section-desc">
            以下数据由仓库内 <code className="mono">{scriptPath}</code>{" "}
            真实运行生成（{generatedAt}），同一随机种子与评估口径横向对比。点击切换测试场景或排序指标：
          </p>
        </div>
      </div>

      <div className="bench-tabs">
        {scenarios.map((sc, i) => (
          <button
            key={sc.id}
            type="button"
            className={`btn btn-sm ${i === scenarioIdx ? "active" : ""}`}
            onClick={() => setScenarioIdx(i)}
          >
            {sc.name}
          </button>
        ))}
      </div>

      <div
        className="card"
        style={{ marginBottom: 14, padding: "14px 18px", background: "var(--surface-muted)" }}
      >
        <div style={{ fontSize: 13, color: "var(--ink-secondary)", marginBottom: 6 }}>
          <strong>测试集说明：</strong>
          {scenario.datasetDesc}
        </div>
        <div style={{ fontSize: 13.5, color: "var(--ink)" }}>
          <strong>核心结论：</strong>
          {scenario.takeaway}
        </div>
      </div>

      <div className="bench-tabs" style={{ alignItems: "center", marginBottom: 10 }}>
        <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>按指标排序与柱状对比：</span>
        {metricDefs.map((m) => (
          <button
            key={m.key}
            type="button"
            className={`btn btn-sm ${sortKey === m.key ? "btn-primary" : ""}`}
            onClick={() => setSortKey(m.key)}
          >
            {m.label} {m.lowerIsBetter ? "↓" : "↑"}
          </button>
        ))}
      </div>

      <div className="bench-table-wrap">
        <table className="bench-table">
          <thead>
            <tr>
              <th>方法 / 模型</th>
              <th>范式</th>
              {metricDefs.map((m) => (
                <th key={m.key}>
                  {m.label}
                  {m.unit ? ` (${m.unit})` : ""}
                </th>
              ))}
              <th>对比条 ({activeMetric.label})</th>
              <th>工程评语</th>
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => {
              const v = row.metrics[activeMetric.key] ?? 0;
              const isBest = Math.abs(v - bestVal) < 1e-9;
              const pct = Math.max(4, Math.min(100, (v / maxVal) * 100));
              const fillColor = isBest
                ? "var(--emerald)"
                : row.badgeTone === "violet"
                  ? "var(--violet)"
                  : row.badgeTone === "amber"
                    ? "var(--amber)"
                    : "var(--accent)";

              return (
                <tr key={row.method} className={isBest ? "winner-row" : ""}>
                  <td style={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                    {row.method}
                    {row.recommended && (
                      <span className="badge badge-emerald" style={{ marginLeft: 8 }}>
                        推荐基准
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={`badge badge-${row.badgeTone}`}>{row.family}</span>
                  </td>
                  {metricDefs.map((m) => {
                    const mv = row.metrics[m.key] ?? 0;
                    const dec = m.decimals ?? 1;
                    return (
                      <td
                        key={m.key}
                        className="mono"
                        style={{
                          fontWeight: m.key === activeMetric.key ? 700 : 500,
                          color: m.key === activeMetric.key && isBest ? "var(--emerald)" : "var(--ink)",
                        }}
                      >
                        {mv.toFixed(dec)}
                      </td>
                    );
                  })}
                  <td>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${pct}%`, background: fillColor }} />
                    </div>
                  </td>
                  <td style={{ fontSize: 12.5, color: "var(--ink-secondary)", minWidth: 200 }}>
                    {row.verdict}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function PitfallsSection({
  items,
  verdict,
}: {
  items: PitfallItem[];
  verdict: string;
}) {
  return (
    <section className="lab-section">
      <div className="section-head">
        <div>
          <h2 className="section-title">
            <span className="section-num">04</span>真实工程落地与踩坑清单
          </h2>
          <p className="section-desc">
            论文指标漂亮不等于产线能用。以下是真实供应链项目里最容易翻车的工程边界与选型原则：
          </p>
        </div>
      </div>

      <div className="grid-2">
        {items.map((item, idx) => (
          <div key={idx} className="pitfall-card">
            <h4>
              <span className={`badge badge-${item.tone}`}>{item.tag}</span>
              <span>{item.title}</span>
            </h4>
            <p>{item.body}</p>
          </div>
        ))}
      </div>

      <div className="verdict-box">
        <strong>一句话选型结论：</strong>
        {verdict}
      </div>
    </section>
  );
}
