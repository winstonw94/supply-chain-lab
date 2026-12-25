"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

interface MatrixEntry {
  id: string;
  domain: "forecasting" | "sop" | "inventory" | "scheduling" | "solvers";
  domainLabel: string;
  scenario: string;
  uncertainty: "low" | "high";
  latency: "realtime" | "batch";
  recommended: string;
  paradigm: string;
  badgeTone: "emerald" | "blue" | "amber" | "violet";
  why: string;
  avoid: string;
  href: string;
}

const MATRIX_ENTRIES: MatrixEntry[] = [
  {
    id: "m1",
    domain: "forecasting",
    domainLabel: "01 需求预测",
    scenario: "成熟核心 SKU，含强促销、价格弹性与门店特征",
    uncertainty: "low",
    latency: "batch",
    recommended: "LightGBM / CatBoost 全局树模型（单品少样本可用 Ridge-ARX）",
    paradigm: "树模型 ML / 特征回归",
    badgeTone: "emerald",
    why: "天然吸收促销、价格、日历等异构协变量，训练秒级、精度稳居工业第一梯队。",
    avoid: "避免用纯单变量时序大模型（无法吃进未来已知促销排期）。",
    href: "/forecasting/",
  },
  {
    id: "m2",
    domain: "forecasting",
    domainLabel: "01 需求预测",
    scenario: "工业备件 / 长尾 SKU（70%+ 天数为零）",
    uncertainty: "high",
    latency: "batch",
    recommended: "Croston-SBA 间歇需求模型（或 Tweedie GBDT）",
    paradigm: "经典间歇统计",
    badgeTone: "blue",
    why: "拆分“需求间隔”与“单次领料量”，周度补货偏差最稳、零算力负担。",
    avoid: "避免用 MAPE 考核或直接套用标准 ARIMA / 连续曲线大模型。",
    href: "/forecasting/",
  },
  {
    id: "m3",
    domain: "forecasting",
    domainLabel: "01 需求预测",
    scenario: "新品冷启动（历史不足 14–21 天）",
    uncertainty: "high",
    latency: "realtime",
    recommended: "Chronos / TimesFM 时序基础模型（Zero-Shot）",
    paradigm: "时序基础模型 AI",
    badgeTone: "violet",
    why: "复用跨品类预训练先验，零本地训练即可抓出周周期与平滑趋势。",
    avoid: "避免在只有十几行样本时强行训练深度树模型导致严重过拟合。",
    href: "/forecasting/",
  },
  {
    id: "m4",
    domain: "sop",
    domainLabel: "02 计划 S&OP",
    scenario: "强季节性爬坡 / 已知供应瓶颈窗口（3–18 个月）",
    uncertainty: "low",
    latency: "batch",
    recommended: "多周期联合线性规划 (LP) + 计划抖动惩罚项",
    paradigm: "精确运筹 LP",
    badgeTone: "emerald",
    why: "跨月全局权衡持有成本、加班、外包与高毛利保供，提前 2–3 月自动预建库存。",
    avoid: "避免用单期 MRP 贪心规则（看不到下月瓶颈）或无抖动惩罚的纯利润模型。",
    href: "/sop/",
  },
  {
    id: "m5",
    domain: "sop",
    domainLabel: "02 计划 S&OP",
    scenario: "需求预测误差 > ±20% 且大客户缺货违约极高",
    uncertainty: "high",
    latency: "batch",
    recommended: "多情景鲁棒 S&OP + LLM What-if 情景副驾",
    paradigm: "随机规划 + AI 协同",
    badgeTone: "violet",
    why: "按毛利分位数预留弹性产能与安全缓冲，把高波动下的 OTIF 推升至 99%+。",
    avoid: "避免按单一预测均值卡死产能边界导致稍有波动就大面积违约。",
    href: "/sop/",
  },
  {
    id: "m6",
    domain: "inventory",
    domainLabel: "03 库存优化",
    scenario: "单仓补货，需求平稳且供应商交期波动剧烈",
    uncertainty: "high",
    latency: "realtime",
    recommended: "(s, S) 联合方差建模 + 报童临界分位数",
    paradigm: "随机库存建模",
    badgeTone: "emerald",
    why: "把交期方差 σ_LT 与缺货/持有比显式纳入安全库存，直接砍掉一半断货损失。",
    avoid: "避免静态 14 天 DOS 拍脑袋，或漏掉交期方差的简化教科书 EOQ 公式。",
    href: "/inventory/",
  },
  {
    id: "m7",
    domain: "inventory",
    domainLabel: "03 库存优化",
    scenario: "中心仓 (CDC) + 多区域仓 (RDC) 多级网络",
    uncertainty: "high",
    latency: "batch",
    recommended: "多级库存优化 MEIO（中心仓风险池化）",
    paradigm: "多级网络优化",
    badgeTone: "emerald",
    why: "利用 √N 风险池化效应把安全库存上移至中心仓，不降服务水平下压降 15%–25% 全网库存。",
    avoid: "避免各区域仓各自为战独立囤货（重复堆叠安全库存与牛鞭效应）。",
    href: "/inventory/",
  },
  {
    id: "m8",
    domain: "scheduling",
    domainLabel: "04 车间排产 APS",
    scenario: "多机台混线生产、强换模依赖（注塑/SMT/喷涂）",
    uncertainty: "low",
    latency: "batch",
    recommended: "Google OR-Tools CP-SAT / ALNS 大邻域搜索",
    paradigm: "约束规划 CP-SAT",
    badgeTone: "emerald",
    why: "原生表达区间非重叠与换线矩阵，自动聚簇同族批次并清零逾期，释放 15%+ 隐性产能。",
    avoid: "避免死守 EDD 派工规则（越赶交期越频繁换模，陷入排程悖论）。",
    href: "/scheduling/",
  },
  {
    id: "m9",
    domain: "scheduling",
    domainLabel: "04 车间排产 APS",
    scenario: "产线突发设备故障 / VIP 紧急插单（分钟级响应）",
    uncertainty: "high",
    latency: "realtime",
    recommended: "冻结窗 + 温启动增量重排 (SA / LNS)",
    paradigm: "增量元启发式",
    badgeTone: "amber",
    why: "锁死已备料工单，秒级把 VIP 急单切入同族窗口，最小化对全线计划的扰动。",
    avoid: "避免全盘推翻重算导致车间现场备料混乱、拒绝执行排程。",
    href: "/scheduling/",
  },
  {
    id: "m10",
    domain: "solvers",
    domainLabel: "05 规划求解引擎",
    scenario: "超大规模运输/调拨网络 LP（万级到百万级变量）",
    uncertainty: "low",
    latency: "realtime",
    recommended: "一阶原对偶 GPU 求解（Google PDLP / NVIDIA cuOpt）",
    paradigm: "GPU 一阶矩阵法",
    badgeTone: "violet",
    why: "纯矩阵向量乘法避开串行矩阵求逆，吃满 GPU 并行算力，较传统单纯形提速 10–100×。",
    avoid: "避免把百万维 LP 硬塞给单线程串行单纯形导致内存溢出。",
    href: "/solvers/",
  },
  {
    id: "m11",
    domain: "solvers",
    domainLabel: "05 规划求解引擎",
    scenario: "选址/排产等复杂组合优化，业务规则频繁微调",
    uncertainty: "high",
    latency: "batch",
    recommended: "LLM 建模翻译 + 热启动 + HiGHS/CP-SAT 精确求解",
    paradigm: "神经符号 AI + OR",
    badgeTone: "violet",
    why: "LLM 降低建模与不可行原因解释门槛，热启动大幅剪枝，求解器守住 100% 硬约束底线。",
    avoid: "严禁拿纯 LLM 直接输出排产表或分配数字（必产生硬约束幻觉）。",
    href: "/solvers/",
  },
];

export function SelectionMatrix() {
  const [domainFilter, setDomainFilter] = useState<string>("all");
  const [uncFilter, setUncFilter] = useState<string>("all");
  const [latFilter, setLatFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    return MATRIX_ENTRIES.filter((e) => {
      if (domainFilter !== "all" && e.domain !== domainFilter) return false;
      if (uncFilter !== "all" && e.uncertainty !== uncFilter) return false;
      if (latFilter !== "all" && e.latency !== latFilter) return false;
      return true;
    });
  }, [domainFilter, uncFilter, latFilter]);

  return (
    <section id="matrix" className="lab-section">
      <div className="section-head">
        <div>
          <h2 className="section-title">
            <span className="section-num">00</span>供应链决策技术选型地图（交互式速查）
          </h2>
          <p className="section-desc">
            按业务环节、不确定性高低与响应时延筛选，直接看“该用规则、统计、运筹、树模型还是 AI+OR”以及明确避坑建议：
          </p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: "14px 18px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "var(--ink-muted)", marginRight: 4 }}>业务环节：</span>
            {[
              ["all", "全部"],
              ["forecasting", "01 预测"],
              ["sop", "02 S&OP"],
              ["inventory", "03 库存"],
              ["scheduling", "04 排产"],
              ["solvers", "05 求解器"],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`btn btn-sm ${domainFilter === val ? "active" : ""}`}
                onClick={() => setDomainFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "var(--ink-muted)", marginRight: 4 }}>不确定性：</span>
            {[
              ["all", "不限"],
              ["low", "低/结构化"],
              ["high", "高波动/冷启动"],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`btn btn-sm ${uncFilter === val ? "btn-primary" : ""}`}
                onClick={() => setUncFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "var(--ink-muted)", marginRight: 4 }}>响应时延：</span>
            {[
              ["all", "不限"],
              ["realtime", "秒/分钟级"],
              ["batch", "日/周/月批算"],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`btn btn-sm ${latFilter === val ? "btn-primary" : ""}`}
                onClick={() => setLatFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bench-table-wrap">
        <table className="bench-table">
          <thead>
            <tr>
              <th>环节</th>
              <th>典型业务场景</th>
              <th>首选技术方案</th>
              <th>范式</th>
              <th>为什么选它 / 避坑红线</th>
              <th>实测入口</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id}>
                <td style={{ whiteSpace: "nowrap", fontWeight: 700, fontSize: 12.5 }}>
                  {row.domainLabel}
                </td>
                <td style={{ minWidth: 190, fontWeight: 500 }}>{row.scenario}</td>
                <td style={{ minWidth: 200, fontWeight: 700, color: "var(--ink)" }}>
                  {row.recommended}
                </td>
                <td>
                  <span className={`badge badge-${row.badgeTone}`}>{row.paradigm}</span>
                </td>
                <td style={{ fontSize: 12.5, color: "var(--ink-secondary)", minWidth: 260 }}>
                  <div>✓ {row.why}</div>
                  <div style={{ color: "var(--rose)", marginTop: 4 }}>✕ {row.avoid}</div>
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <Link href={row.href} className="btn btn-sm">
                    进实验室 →
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", padding: 24, color: "var(--ink-muted)" }}>
                  当前筛选组合下无匹配条目，请放宽条件查看全量选型地图。
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
