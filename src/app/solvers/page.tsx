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
import { SolversDemo } from "@/components/demos/SolversDemo";
import benchData from "@/data/benchmarks/solvers.json";

export const metadata: Metadata = {
  title: "05 规划求解引擎与 AI+OR 演进",
  description:
    "从单纯形、分支定界 MILP、Google OR-Tools CP-SAT 到 GPU 一阶法（PDLP / NVIDIA cuOpt）与 AI+OR 融合：交互式选址求解可视化与实测。",
};

const EVOLUTION: EvolutionStage[] = [
  {
    era: "1947 – 1990s · 第一代",
    name: "单纯形与经典分支定界",
    methods: "Simplex / 内点法 (IPM) / Branch-and-Bound / Cutting Planes",
    breakthrough:
      "用线性松弛提供数学下界，通过割平面与分支剪枝把指数级组合爆炸压进可控时间，奠定了整个现代运筹学与商业求解器（CPLEX / Gurobi）的基石。",
    industryNote: "Gurobi、CPLEX、FICO Xpress 以及开源之星 HiGHS 仍是精确求解 MILP 的黄金标准。",
    limit: "强依赖串行稀疏矩阵分解（LU/Cholesky），内存占用随变量规模超线性膨胀，很难直接吃满现代 GPU 算力。",
  },
  {
    era: "2000s – 2020 · 第二代",
    name: "约束规划与大规模邻域混合",
    methods: "Google OR-Tools CP-SAT / ALNS / Column Generation",
    breakthrough:
      "跳出纯线性代数框架，把布尔可满足性（SAT 冲突学习）与线性松弛、多线程大邻域搜索融合，在排产、排班、车辆路径（VRP）上大杀四方。",
    industryNote: "Google 开源的 OR-Tools CP-SAT 几乎改变了中小企业的排程/排班成本结构；Apple / Amazon / 顺丰在各自网络规划中大量结合列生成与定制启发式。",
    limit: "遇到千万级变量的超大型连续线性规划（如全球广告/全网库存调拨）时，CPU 依然会碰到内存墙。",
  },
  {
    era: "2021 – 2025 · 第三代",
    name: "一阶矩阵法与 GPU 加速求解",
    methods: "Google PDLP / NVIDIA cuOpt / cuPDLP / Sinkhorn",
    breakthrough:
      "彻底抛弃昂贵的矩阵求逆，改用纯矩阵—向量乘法（SpMV）的一阶原对偶梯度法，直接把百万到十亿维 LP/VRP 搬上 GPU 并行加速 10–100 倍。",
    industryNote: "Google Research 推出 PDLP（已内置 OR-Tools），NVIDIA 推出 GPU 运筹引擎 cuOpt 并开源核心组件，专门攻克超大规模网络规划与实时路径优化。",
    limit: "对高精度（1e-8）病态条件数问题收敛慢于内点法；整数规划（MILP）仍需与 CPU 侧分支定界混合协同。",
  },
  {
    era: "2024 – 2026 · 第四代",
    name: "AI + OR 协同范式（非替代）",
    methods: "LLM 自动建模 + 求解器验证 / 神经热启动 (Predict-then-Optimize) / Learning to Branch",
    breakthrough:
      "大模型不直接“算答案”（LLM 算组合优化必幻觉），而是做三件最擅长的事：① 把业务口语翻译成数学模型代码；② 用图神经网络预测高质量热启动初解与分支变量；③ 把不可行（Infeasible IIS）原因翻译成人话。",
    industryNote: "微软 OptiGuide、阿里 MindOpt Copilot、以及各类企业级 Agent 控制环都在走“LLM 编排 + 确定性求解器拍板”的神经符号路线。",
    limit: "LLM 生成的约束极易出现细微符号错误或漏边界，必须配合自动化单元测试与可行性护栏，绝不能裸跑上线。",
    highlight: true,
  },
];

const PITFALLS: PitfallItem[] = [
  {
    tag: "最大误区",
    tone: "rose",
    title: "拿纯 LLM 直接做排产/排班/路径求解",
    body: "组合优化要求 100% 满足硬约束（不能超产能、不能撞车、不能少发料）。纯 LLM 靠概率采样天生容易违背硬约束。正确架构永远是“LLM 管意图理解与建模翻译 + 运筹求解器管精确求解”。",
  },
  {
    tag: "建模决定上限",
    tone: "amber",
    title: "换了十万美金商业求解器，不如改好一个紧致公式（Tight Formulation）",
    body: "同一个供应链问题，松散的 Big-M 建模跑 2 小时出不来，换个紧致线性松弛（或切到 CP-SAT 区间约束）开源求解器 2 秒就能出 0% Gap。80% 的求解慢是建模问题，不是求解器不够贵。",
  },
  {
    tag: "不可行灾难",
    tone: "blue",
    title: "线上求解器返回 INFEASIBLE，整个计划系统直接瘫痪",
    body: "真实业务数据经常互相打架（比如客户硬交期早于物料到货日）。生产模型必须把非物理硬约束改写成带高额罚金的“软约束（Slack Variables）”，确保求解器永远能给出带告警说明的可行解。",
  },
  {
    tag: "开源选型",
    tone: "emerald",
    title: "2026 年的开源求解器已经足够打赢 90% 企业级场景",
    body: "纯 LP/MILP 首选开源 HiGHS 或 SCIP；排产/排班/组合逻辑首选 Google OR-Tools CP-SAT；超大规模网络流/VRP 看 Google PDLP 与 NVIDIA cuOpt。只有最后 10% 极致规模才需要上 Gurobi/COPT 商业许可。",
  },
];

export default function SolversPage() {
  return (
    <LabShell>
      <div className="topic-hero">
        <div className="topic-kicker">TOPIC 05 · 底层底座 · 数学引擎</div>
        <h1 className="topic-title">规划求解引擎与 AI+OR 演进</h1>
        <p className="topic-subtitle">
          S&OP 网络平衡、多级库存、车间排产背后跑的究竟是什么引擎？从 1947 年单纯形法，到 Google OR-Tools CP-SAT、PDLP 与 NVIDIA cuOpt 的 GPU 革命，再到“LLM 建模 + 求解器拍板”的 AI+OR 融合，这一页把底层算力讲透。
        </p>
        <div className="topic-meta-strip">
          <span className="meta-pill">覆盖问题：CFLP 选址 · 多维分配 · 千维网络流 LP</span>
          <span className="meta-pill">核心指标：最优间隙 Gap · 求解耗时 · 搜索节点数</span>
          <span className="meta-pill">离线实测脚本：benchmarks/bench_solvers.py</span>
        </div>
      </div>

      <EvolutionSection
        stages={EVOLUTION}
        subtitle="规划求解正在经历 30 年来最剧烈的技术跃迁——CPU 串行求逆 → GPU 矩阵一阶法 → 神经符号 AI+OR："
      />

      <section className="lab-section">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <span className="section-num">02</span>微观真计算交互实验室（设施选址与收敛轨迹）
            </h2>
            <p className="section-desc">
              拖动“运价系数”观察最优建仓数量如何动态变化，再分别播放“贪心构造 / 模拟退火 / 分支定界”的真实收敛曲线，直观理解什么叫“最优间隙（Gap）”与“下界剪枝”：
            </p>
          </div>
        </div>
        <SolversDemo />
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
        verdict="AI 没有取代规划求解，而是把规划求解推向了黄金时代：用 LLM 解决“建不起模、看不懂错”的门槛问题，用热启动和 GPU 一阶法解决“算得太慢”的规模问题，让确定性数学引擎真正跑进每一天的业务控制环。"
      />
    </LabShell>
  );
}
