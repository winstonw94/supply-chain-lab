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
import { SchedulingDemo } from "@/components/demos/SchedulingDemo";
import benchData from "@/data/benchmarks/scheduling.json";

export const metadata: Metadata = {
  title: "04 高级计划与车间排产 (APS)",
  description:
    "从派工规则(FIFO/EDD/SPT)、模拟退火到约束规划 CP-SAT 与动态插单重排：实时 4 机台甘特图优化演示与 Benchmark。",
};

const EVOLUTION: EvolutionStage[] = [
  {
    era: "1960s – 1990s · 第一代",
    name: "静态派工规则与人工甘特图",
    methods: "FIFO / SPT / EDD / 临界比 CR / Excel 排程板",
    breakthrough:
      "按单一局部指标（交期最早、工时最短）快速排出可执行工单顺序，透明直观、零算力要求。",
    industryNote: "中小离散制造工厂的默认做法，往往高度依赖老师傅脑中的“换模经验”。",
    limit: "经典“排程悖论”：死守 EDD 赶交期会引发疯狂跨品类换模，换线损耗吃掉 30% 有效产能，反而导致全线大面积逾期。",
  },
  {
    era: "1990s – 2015 · 第二代",
    name: "元启发式局部搜索",
    methods: "模拟退火 (SA) / 遗传算法 (GA) / 禁忌搜索 (Tabu) / ALNS",
    breakthrough:
      "通过跨机台移动、交换、大邻域拆解重插，在秒级/分钟级同时权衡换线矩阵、机台技能约束与加权逾期。",
    industryNote: "国内大量注塑、SMT、线束、化工排程 APS 软件的核心算法底座。",
    limit: "无法证明是否到达全局最优（无下界 Gap），且面对复杂前后道工序联动（Job-Shop）时邻域设计非常吃工程经验。",
  },
  {
    era: "2015 – 2024 · 第三代",
    name: "约束规划与混合整数求解器",
    methods: "Google OR-Tools CP-SAT / IBM CP Optimizer / Time-Indexed MILP",
    breakthrough:
      "用原生 IntervalVar + NoOverlap 约束表达工单占机、换线矩阵、模具资源与班次日历；CP-SAT 把 SAT 冲突学习 + 线性松弛 + 并行 LNS 融合，刷新全球车间排产纪录。",
    industryNote: "Google 开源的 OR-Tools CP-SAT 已成为现代 APS 排程的工业事实标准，中小规模排产往往几秒直出全局最优解。",
    limit: "当工单数突破数万、带多级物料齐套约束时，仍需拆分成“滚动时间窗 + 分层求解”。",
  },
  {
    era: "2024 – 2026 · 第四代",
    name: "事件驱动重排 + AI 异常协同",
    methods: "温启动增量重排 / GNN 神经启发式 / LLM 异常解释与调权",
    breakthrough:
      "设备突然故障或 VIP 急单插入时，锁定已开工区段并局部重排（把扰动控制在最小范围）；AI 负责把“为什么把工单 A 挪到 M3”翻译成车间主任听得懂的话。",
    industryNote: "半导体晶圆厂与汽车总装车间正将实时 MES 遥测直接接入增量重排引擎，分钟级消化产线扰动。",
    limit: "车间最大的敌人不是算法不够深，而是“刚排好 10 分钟，现场报工延迟/缺料/跳单导致排程瞬间过时”。",
    highlight: true,
  },
];

const PITFALLS: PitfallItem[] = [
  {
    tag: "重排灾难",
    tone: "rose",
    title: "为省 15 分钟换线，把明天已经备好料的 20 张工单全打乱",
    body: "车间最痛恨“跳来跳去的排程”。工程落地必须划分“冻结区（如未来 8 小时锁死不动）+ 泥浆区（加高额变更惩罚）+ 自由优化区”，否则再优的甘特图车间也不会执行。",
  },
  {
    tag: "假瓶颈",
    tone: "amber",
    title: "只建了机台约束，漏掉了模具、治具、熟练工与物料齐套",
    body: "很多 APS 上线即吃灰，是因为算法以为 M1 和 M2 能同时生产 A 产品，但全厂其实只有 1 套 A 模具。排产建模前必须先盘清真正的二次资源约束（Secondary Resources）。",
  },
  {
    tag: "目标函数冲突",
    tone: "blue",
    title: "“设备利用率高”与“交期准时”天然打架",
    body: "为了追求零换线，求解器会把同品类凑成超大批量，导致其他品类全部逾期。必须用多目标加权或字典序（先保 VIP 零逾期 → 再压换线总耗时 → 最后均衡负载）。",
  },
  {
    tag: "工程选型",
    tone: "emerald",
    title: "90% 车间排产首选 Google OR-Tools CP-SAT，别手搓 MILP",
    body: "排产里有大量“非重叠（NoOverlap）”和“依赖顺序换线”逻辑，用传统 MILP 写 Big-M 约束会极慢；CP-SAT 原生支持区间变量与换线回路约束，建模快 5 倍、求解快 10–100 倍。",
  },
];

export default function SchedulingPage() {
  return (
    <LabShell>
      <div className="topic-hero">
        <div className="topic-kicker">TOPIC 04 · 执行层 · 机台工单</div>
        <h1 className="topic-title">高级计划与车间排产 (APS)</h1>
        <p className="topic-subtitle">
          车间排产是供应链里离物理世界最近、约束最琐碎的一层：换模时间矩阵、交期权重、VIP 紧急插单、机台并行冲突。这一页用真实的 4 机台甘特图优化动画，让你亲眼看到算法如何把一团乱麻的排程一步步拧紧。
        </p>
        <div className="topic-meta-strip">
          <span className="meta-pill">时间颗粒度：日 / 时 / 分</span>
          <span className="meta-pill">核心指标：总逾期 · 换线耗时 · Makespan</span>
          <span className="meta-pill">离线实测脚本：benchmarks/bench_scheduling.py</span>
        </div>
      </div>

      <EvolutionSection
        stages={EVOLUTION}
        subtitle="从单指标派工规则到元启发式，再到 Google OR-Tools CP-SAT 成为现代 APS 事实标准："
      />

      <section className="lab-section">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <span className="section-num">02</span>微观真计算交互实验室（4 机台甘特图优化）
            </h2>
            <p className="section-desc">
              先切到 FIFO 或 EDD 看看红框逾期和灰色换线损耗，再点“▶ 播放排程优化过程”或注入 VIP 紧急插单，观察算法如何自动把同色产品族聚簇、消除逾期：
            </p>
          </div>
        </div>
        <SchedulingDemo />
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
        verdict="只要车间存在显著的“跨品类换线损耗”或“多机台交期冲突”，从派工规则升级到 CP-SAT / ALNS 往往能直接释放 10%–25% 的隐性产能；但成功上线的前提是设好冻结窗、建全模具/齐套约束并打通现场实时报工。"
      />
    </LabShell>
  );
}
