import type { Metadata } from "next";
import { LabShell } from "@/components/LabShell";
import {
  BenchmarkArena,
  EvolutionSection,
  PitfallsSection,
  type BenchmarkMetricDef,
  type BenchmarkScenario,
  type EvolutionStage,
  type PitfallItem,
} from "@/components/TopicTemplate";
import { SopDemo } from "@/components/demos/SopDemo";
import benchData from "@/data/benchmarks/sop.json";

export const metadata: Metadata = {
  title: "02 计划与产销协同 (S&OP / IBP)",
  description:
    "从 Excel 滚动对表、MRP/RCCP 到多周期联合 LP 与多情景鲁棒规划：交互式产销平衡 What-if 推演与真实 Benchmark。",
};

const EVOLUTION: EvolutionStage[] = [
  {
    era: "1980s – 2000s · 第一代",
    name: "电子表格对表与传统 MRP",
    methods: "Excel 滚动平衡 / 无限产能 MRP / Chase & Level 规则",
    breakthrough:
      "建立月度“需求评审 → 供应评审 → 产销平衡会”的五步组织节奏，把销售、制造与采购拉到同一张数字表上。",
    industryNote: "至今仍是大量制造企业的真实底盘，核心价值在跨部门对齐口径而非算法本身。",
    limit: "无限产能假设导致计划不可执行；每次改一个假设都要手工重算几张巨型表格，无法做全局利润最优。",
  },
  {
    era: "2000s – 2015 · 第二代",
    name: "约束驱动计划与 RCCP",
    methods: "粗能力计划 RCCP / 启发式优先级分配 / 早期 APO",
    breakthrough:
      "把瓶颈产线工时、关键物料上限引入计划层，按毛利或客户等级做短缺分配，不再开出“纸面可行、现场完不成”的空头计划。",
    industryNote: "SAP APO / Kinaxis RapidResponse 早期核心卖点：几分钟内看清短缺冲击（Pegging 追溯）。",
    limit: "单期启发式只看当月不看跨月，不会在淡季主动提前预建库存来应对 3 个月后的旺季或断供。",
  },
  {
    era: "2015 – 2023 · 第三代",
    name: "多周期全局 LP / MILP 网络规划",
    methods: "多周期线性规划 (LP) / 混合整数规划 (MILP) / IBP 财务集成",
    breakthrough:
      "把 12–18 个月的产能、加班、外包、跨厂调拨、库存持有与缺货罚金写成统一目标函数，直接优化税前利润（EBITDA）而非单纯交付率。",
    industryNote: "Apple / 华为 / 头部消费电子与汽车主机厂在产销协同中普遍采用全局网络 LP 统筹多工厂产能与关键芯片分配。",
    limit: "确定性 LP 把预测均值当真理，面对需求剧烈波动或突发断供时，边界解过于脆弱（一点扰动就大面积缺货）。",
  },
  {
    era: "2024 – 2026 · 第四代",
    name: "随机鲁棒规划 + AI 情景博弈",
    methods: "Stochastic S&OP / 实时内存仿真 / LLM What-if 决策副驾",
    breakthrough:
      "直接把预测概率分布输入优化器，输出抗波动的弹性缓冲方案；同时用 LLM 把高管自然语言问题（“如果欧洲涨价 5% 且芯片少 20%”）秒转成求解器情景对比。",
    industryNote: "Kinaxis Maestro、o9 Digital Brain、Palantir Foundry Ontology 都在往“实时本体数据 + 求解器 + AI 情景副驾”融合。",
    limit: "算力与数据治理门槛极高——如果主数据（BOM、换算工时、真实毛利）不准，AI 只会更快地算出错误答案。",
    highlight: true,
  },
];

const PITFALLS: PitfallItem[] = [
  {
    tag: "计划抖动",
    tone: "rose",
    title: "利润多了 1%，产线月度负荷抖动 40%（Plan Nervousness）",
    body: "纯数学 LP 为了抠最后 0.5% 的利润，经常让工厂这个月满负荷加班、下个月突然停线。生产落地必须在目标函数里显式加入“产能变化惩罚项”或“冻结窗口（Time Fence）”。",
  },
  {
    tag: "财务口径",
    tone: "amber",
    title: "缺货罚金（Shortage Penalty）拍脑袋，导致求解器集体摆烂",
    body: "如果缺货罚金设得比加班费低，求解器会理直气壮地选择“直接缺货不加班”。工程上必须与财务、销售共同标定分层客户缺货成本，或设为硬性最低 OTIF 约束。",
  },
  {
    tag: "组织博弈",
    tone: "blue",
    title: "S&OP 的 70% 难点在激励对齐，30% 在算法",
    body: "销售怕缺货喜欢报高预测，工厂怕考核呆滞喜欢压低排产。好的 S&OP 工具不是替人拍板，而是把“如果按销售口径 vs 按工厂口径”的利润/库存/交付代价透明摊在桌面上。",
  },
  {
    tag: "数据粒度",
    tone: "emerald",
    title: "S&OP 千万别做到单 SKU 单机台级",
    body: "产销协同是战术层决策，应按“产品族 × 工厂/产线组 × 月/周”聚合建模。过度细化不仅让预测噪声淹没宏观趋势，还会让跨部门评审会陷入无意义的细节扯皮。",
  },
];

export default function SopPage() {
  return (
    <LabShell>
      <div className="topic-hero">
        <div className="topic-kicker">TOPIC 02 · 战术层 · 供需拉齐</div>
        <h1 className="topic-title">产销协同与综合计划 (S&OP / IBP)</h1>
        <p className="topic-subtitle">
          需求预测回答“卖多少”，车间排产回答“怎么干”，而 S&OP 是中间最值钱的“全局翻译官”：在 3–18 个月的窗口里，把销售需求、工厂产能、关键物料和财务利润拉到同一个最优平衡点。
        </p>
        <div className="topic-meta-strip">
          <span className="meta-pill">时间颗粒度：季 / 月</span>
          <span className="meta-pill">核心指标：期望利润 · OTIF · 计划抖动</span>
          <span className="meta-pill">离线实测脚本：benchmarks/bench_sop.py</span>
        </div>
      </div>

      <EvolutionSection
        stages={EVOLUTION}
        subtitle="从手工 Excel 对表到多周期利润优化，再到随机规划与 AI What-if 情景推演："
      />

      <section className="lab-section">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <span className="section-num">02</span>微观真计算交互实验室（What-if 产销推演）
            </h2>
            <p className="section-desc">
              试着把“5–7 月物料断供”拉到 40%，再切换 Chase 追随、Level 均衡与多周期联合 LP——注意观察绿色虚线（预建库存）如何在断供来临前 2–3 个月主动爬坡：
            </p>
          </div>
        </div>
        <SopDemo />
      </section>

      <BenchmarkArena
        scenarios={benchData.scenarios as BenchmarkScenario[]}
        metricDefs={benchData.metricDefs as BenchmarkMetricDef[]}
        primaryMetricKey={benchData.primaryMetricKey}
        scriptPath={benchData.scriptPath}
        generatedAt={benchData.generatedAt}
      />

      <PitfallsSection
        items={PITFALLS}
        verdict="只要存在明显的淡旺季或供应瓶颈，多周期 LP 相对单期规则就能稳定多榨出 5%–15% 的边际利润；当预测误差超过 ±15% 时，务必升级到多情景鲁棒缓冲，并把“计划抖动惩罚”写死在目标函数里。"
      />
    </LabShell>
  );
}
