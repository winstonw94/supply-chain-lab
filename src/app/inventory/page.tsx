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
import { InventoryDemo } from "@/components/demos/InventoryDemo";
import benchData from "@/data/benchmarks/inventory.json";

export const metadata: Metadata = {
  title: "03 库存控制与随机建模",
  description:
    "从 EOQ、报童模型、(s, S) 到多级库存优化 MEIO 与自适应策略：120 天库存锯齿波实时仿真与多场景 Benchmark。",
};

const EVOLUTION: EvolutionStage[] = [
  {
    era: "1913 – 1960s · 第一代",
    name: "确定性公式与单期报童",
    methods: "EOQ 经济订货批量 / 报童模型 (Newsvendor) / 静态 DOS",
    breakthrough:
      "EOQ 首次用微积分平衡“订货固定成本”与“库存持有成本”；报童模型首次把“缺货边际损失”与“过剩贬值损失”写成临界分位数。",
    industryNote: "生鲜、快时尚、航空机票超售与消费电子末期备料至今都在用报童模型核心思想。",
    limit: "EOQ 假设需求与交期完全确定；如果只算需求方差而忽略供应商交期抖动，海运/芯片紧缺期立刻频繁断货。",
  },
  {
    era: "1960s – 1990s · 第二代",
    name: "随机再订货点与双不确定建模",
    methods: "(s, S) / (R, Q) / 需求+交期复合方差公式",
    breakthrough:
      "用“在手 + 在途”库存位置触发补货，并把交期方差 σ_LT 正式纳入安全库存计算，大幅降低长交期物料的断货风险。",
    industryNote: "ERP（SAP MM / Oracle）自动补货引擎的主力算法。",
    limit: "每个仓库各自为战，忽略上下游协同，导致牛鞭效应与全网安全库存重复堆叠。",
  },
  {
    era: "1990s – 2020 · 第三代",
    name: "多级库存优化（MEIO）",
    methods: "Echelon Base-Stock / Guaranteed-Service Model (GSM)",
    breakthrough:
      "把工厂、中心仓（CDC）、区域仓（RDC）、门店连成一张树/网统一求解，利用“风险池化效应（√N 法则）”把安全库存放到性价比最高的层级。",
    industryNote: "P&G、HP、Apple、京东零售大规模落地 MEIO，通常可在不降服务水平下压降 15%–25% 全网库存。",
    limit: "依赖准确的层级交期与需求相关性估计；遇到复杂约束（MOQ、整柜拼箱、保质期）时解析解难求。",
  },
  {
    era: "2020 – 2026 · 第四代",
    name: "仿真优化 + 强化学习 (DRL)",
    methods: "Differentiable Inventory Sim / Deep RL / 鲁棒分布优化 (DRO)",
    breakthrough:
      "不再强假设需求服从正态分布，直接把历史真实误差、交期拖尾、MOQ 与失销/延期交付放进可微仿真器，端到端学出动态补货策略。",
    industryNote: "Amazon 供应链科学团队发表多篇深度库存控制论文（Direct Backprop through Inventory Simulator），绕开传统“先预测再算库存”的误差放大。",
    limit: "黑盒策略难以向计划员解释“今天为什么多订 300 件”，工程上通常需加安全护栏（Guardrail）限幅。",
    highlight: true,
  },
];

const PITFALLS: PitfallItem[] = [
  {
    tag: "最常见公式错",
    tone: "rose",
    title: "安全库存只算了需求方差，漏掉了交期方差",
    body: "真实供应链里，交期从 5 天拖到 11 天的杀伤力远大于日销量多卖 20%。因为交期方差乘的是日均需求的平方（d²·σ_LT²），漏掉这一项会导致安全库存系统性低估 40% 以上。",
  },
  {
    tag: "正态分布陷阱",
    tone: "amber",
    title: "对长尾/间歇 SKU 硬套 Z·σ 正态公式",
    body: "日均销量 0.3 件的备件根本不是正态分布（而是泊松/负二项分布）。硬套 Z·σ 会算出荒谬的负数或极低安全库存，必须切到经验分位数或泊松/伽马分布。",
  },
  {
    tag: "主数据陷阱",
    tone: "blue",
    title: "没算“在途库存”或账实不符，引发疯狂重复下单",
    body: "再订货点判断的必须是“库存位置 = 现货 + 在途 - 已分配”，绝不是“现货”。如果 ERP 在途单据更新延迟 2 天，自动补货系统会连续两天重复下单导致爆仓。",
  },
  {
    tag: "组织协同",
    tone: "emerald",
    title: "先做单级 (s,S) + 交期方差治理，再谈 MEIO 和 RL",
    body: "80% 企业的库存红利来自把静态天数（拍脑袋备 14 天）升级为规范的 (s,S)/报童临界分位数并清理僵尸库存；等主数据与仓间调拨打通后，再上 MEIO 吃风险池化红利。",
  },
];

export default function InventoryPage() {
  return (
    <LabShell>
      <div className="topic-hero">
        <div className="topic-kicker">TOPIC 03 · 缓冲层 · 安全水位</div>
        <h1 className="topic-title">库存控制与随机建模</h1>
        <p className="topic-subtitle">
          库存是供应链用来对抗不确定性的“昂贵保险”。放少了断货丢单，放多了占压现金流变呆滞。这一页用 120 天实时锯齿波仿真和两级仓库风险池化实测，直观展示库存模型如何帮企业把每一分流动资金花在刀刃上。
        </p>
        <div className="topic-meta-strip">
          <span className="meta-pill">时间颗粒度：周 / 日</span>
          <span className="meta-pill">核心指标：年度总成本 · Fill Rate · 周转天数</span>
          <span className="meta-pill">离线实测脚本：benchmarks/bench_inventory.py</span>
        </div>
      </div>

      <EvolutionSection
        stages={EVOLUTION}
        subtitle="从 1913 年的 EOQ 微积分公式到多级风险池化 MEIO，再到 Amazon 的端到端可微库存仿真："
      />

      <section className="lab-section">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <span className="section-num">02</span>微观真计算交互实验室（120 天库存锯齿波仿真）
            </h2>
            <p className="section-desc">
              试着把“交期抖动 σ_LT”拉高到 3.5 天，然后对比“经典 EOQ（忽略交期方差）”与“(s, S) 联合建模”——立刻能看到红色缺货警报的巨大反差：
            </p>
          </div>
        </div>
        <InventoryDemo />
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
        verdict="单仓补货的核心分水岭在于“是否把交期方差和边际缺货成本纳入计算”——做到位就能用 (s,S)/报童公式拿走 80% 收益；多仓网络则靠 MEIO 中心仓风险池化进一步压降 15%–25% 全网库存。"
      />
    </LabShell>
  );
}
