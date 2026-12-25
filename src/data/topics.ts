export interface TopicMeta {
  id: string;
  num: string;
  slug: string;
  shortTitle: string;
  title: string;
  layer: string;
  horizon: string;
  summary: string;
  coreQuestion: string;
  benchmarkScript: string;
}

export const TOPICS: TopicMeta[] = [
  {
    id: "forecasting",
    num: "01",
    slug: "/forecasting/",
    shortTitle: "需求预测",
    title: "时间序列与需求预测",
    layer: "输入层 · 需求感知",
    horizon: "月 / 周 / 日",
    summary:
      "从指数平滑、ARIMA 到 LightGBM 特征工程，再到深度时序与时序基础模型（Chronos / TimesFM）。实测促销冲击、间歇性需求与新品冷启动下的真实胜负边界。",
    coreQuestion: "未来要卖多少？为什么很多场景树模型仍胜过大模型？",
    benchmarkScript: "benchmarks/bench_forecasting.py",
  },
  {
    id: "sop",
    num: "02",
    slug: "/sop/",
    shortTitle: "计划 S&OP",
    title: "产销协同与综合计划 (S&OP / IBP)",
    layer: "战术层 · 供需拉齐",
    horizon: "季 / 月",
    summary:
      "从 Excel 滚动对表、MRP/RCCP 能力校验，演进到多周期线性规划（LP）网络平衡、随机规划与 AI 辅助 What-if 情景博弈。",
    coreQuestion: "需求激增、产能受限、缺料涨价时，如何全局保利润与交付？",
    benchmarkScript: "benchmarks/bench_sop.py",
  },
  {
    id: "inventory",
    num: "03",
    slug: "/inventory/",
    shortTitle: "库存优化",
    title: "库存控制与随机建模",
    layer: "缓冲层 · 安全水位",
    horizon: "周 / 日",
    summary:
      "从 EOQ、报童模型、(s, S)/(R, Q) 策略到多级库存优化（MEIO）与强化学习/鲁棒控制。实时仿真需求与交期双不确定性下的服务水平—资金占用前沿。",
    coreQuestion: "安全库存该放多少、放在哪一级？资金占用与缺货如何权衡？",
    benchmarkScript: "benchmarks/bench_inventory.py",
  },
  {
    id: "scheduling",
    num: "04",
    slug: "/scheduling/",
    shortTitle: "车间排产",
    title: "高级计划与车间排产 (APS)",
    layer: "执行层 · 机台工单",
    horizon: "日 / 时 / 分",
    summary:
      "从 FIFO/EDD/SPT 派工规则到模拟退火/大邻域搜索，再到约束规划（CP-SAT）与动态插单重排。同屏对比甘特图、换线损耗与逾期惩罚。",
    coreQuestion: "哪台机台几点做哪张工单？换线和紧急插单怎么解？",
    benchmarkScript: "benchmarks/bench_scheduling.py",
  },
  {
    id: "solvers",
    num: "05",
    slug: "/solvers/",
    shortTitle: "规划求解",
    title: "规划求解引擎与 AI+OR 演进",
    layer: "底层底座 · 数学引擎",
    horizon: "毫秒 — 小时级求解",
    summary:
      "解剖单纯形、分支定界（MILP）、CP-SAT（Google OR-Tools）、元启发式、一阶法 GPU 求解（PDLP / NVIDIA cuOpt）以及 LLM 辅助建模 + 求解器闭环。",
    coreQuestion: "求解器凭什么从几小时提速到几秒？工业大厂都在怎么算？",
    benchmarkScript: "benchmarks/bench_solvers.py",
  },
];
