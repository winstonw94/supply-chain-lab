import Link from "next/link";
import { LabShell } from "@/components/LabShell";
import { SelectionMatrix } from "@/components/SelectionMatrix";
import { TOPICS } from "@/data/topics";

export default function HomePage() {
  const bizTopics = TOPICS.slice(0, 4);
  const engineTopic = TOPICS[4];

  return (
    <LabShell>
      {/* Hero */}
      <section className="topic-hero" style={{ paddingBottom: 34 }}>
        <div className="topic-kicker">SUPPLY CHAIN DECISION &amp; ALGORITHM LAB · lab.winstonwang.space</div>
        <h1 className="topic-title">
          供应链核心决策：技术演进、微观真计算与横向实测
        </h1>
        <p className="topic-subtitle">
          不写枯燥教科书，也不放写死的假动画。这里系统拆解供应链从<strong>需求预测 → S&amp;OP 产销协同 → 库存优化 → 车间排产 → 底层规划求解</strong>五个核心战场的方法演进，每个专题都配备<strong>浏览器端实时真计算交互动画</strong>与<strong>可复现 Python Benchmark 实测对比</strong>，把“什么场景该用什么技术、什么时候千万别无脑上 AI”讲透。
        </p>

        <div className="topic-meta-strip">
          <a href="#architecture" className="btn btn-primary btn-sm">
            查看 5 大专题闭环 ↓
          </a>
          <a href="#matrix" className="btn btn-sm">
            直达技术选型地图 ↓
          </a>
          <a
            href="https://github.com/winstonw94/supply-chain-lab"
            target="_blank"
            rel="noreferrer"
            className="btn btn-sm"
          >
            GitHub 源码与 Benchmark 脚本 ↗
          </a>
        </div>
      </section>

      {/* Closed-Loop Architecture */}
      <section id="architecture" className="lab-section">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <span className="section-num">MAP</span>供应链计划决策闭环（4 业务层 + 1 引擎底座）
            </h2>
            <p className="section-desc">
              按时间颗粒度从季/月级战术协同一直下钻到小时/分钟级机台排产，底层统一由数学规划与 AI+OR 引擎驱动：
            </p>
          </div>
        </div>

        <div className="grid-4" style={{ marginBottom: 16 }}>
          {bizTopics.map((t) => (
            <Link
              key={t.id}
              href={t.slug}
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                transition: "border-color 0.15s, transform 0.15s",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)" }}>
                  TOPIC {t.num}
                </span>
                <span className="badge badge-blue">{t.horizon}</span>
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em" }}>
                {t.title}
              </div>
              <div style={{ fontSize: 12, color: "var(--ink-muted)", fontWeight: 600 }}>
                {t.layer}
              </div>
              <p style={{ fontSize: 13, color: "var(--ink-secondary)", lineHeight: 1.6 }}>
                {t.summary}
              </p>
              <div
                style={{
                  marginTop: "auto",
                  paddingTop: 10,
                  borderTop: "1px dashed var(--border)",
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: "var(--accent)",
                }}
              >
                进入演进与实测实验室 →
              </div>
            </Link>
          ))}
        </div>

        {/* Horizontal Foundation Engine Layer */}
        <Link
          href={engineTopic.slug}
          className="card"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            borderColor: "var(--violet)",
            background: "linear-gradient(90deg, #faf8ff 0%, #ffffff 60%)",
          }}
        >
          <div style={{ maxWidth: 780 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <span className="badge badge-violet">底层数学底座 · TOPIC 05</span>
              <span className="mono" style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                支撑 02 S&amp;OP · 03 库存 · 04 排产的核心算力引擎
              </span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 6 }}>
              {engineTopic.title}
            </div>
            <p style={{ fontSize: 13.5, color: "var(--ink-secondary)" }}>{engineTopic.summary}</p>
          </div>
          <div className="btn btn-primary">进入求解器实验室 →</div>
        </Link>
      </section>

      {/* Interactive Decision Selection Matrix */}
      <SelectionMatrix />

      {/* Dual-Track Engineering Principle */}
      <section className="lab-section">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <span className="section-num">LAB</span>双轨真计算设计原则
            </h2>
            <p className="section-desc">
              为了同时满足“直观好懂”与“硬核可信”，本站所有 5 个专题统一采用双轨架构：
            </p>
          </div>
        </div>
        <div className="grid-3">
          <div className="pitfall-card">
            <h4>
              <span className="badge badge-blue">轨道 1</span>
              <span>浏览器端真·轻量计算</span>
            </h4>
            <p>
              所有交互动画（预测回归、S&amp;OP 跨月拉动、120 天库存锯齿波、4 机台甘特图退火、2D 选址分支定界）均由前端 TypeScript 实时求解，拖动参数立即重算，零假图。
            </p>
          </div>
          <div className="pitfall-card">
            <h4>
              <span className="badge badge-emerald">轨道 2</span>
              <span>Python 离线真实 Benchmark</span>
            </h4>
            <p>
              横向打擂对比表全部由仓库 <code className="mono">benchmarks/bench_*.py</code> 在统一随机种子与公开/压力场景下真实跑出，结果固化为静态 JSON，随时可拉源码一键复现。
            </p>
          </div>
          <div className="pitfall-card">
            <h4>
              <span className="badge badge-violet">供应链铁三角</span>
              <span>与主站体系清晰分工</span>
            </h4>
            <p>
              <strong>控制塔 (dashboard)</strong> 看物理现场 →{" "}
              <strong>操作型本体 (ontology)</strong> 看业务语义与 Agent 控制环 →{" "}
              <strong>算法实验室 (lab)</strong> 看底层数学演进与技术选型边界。
            </p>
          </div>
        </div>
      </section>
    </LabShell>
  );
}
