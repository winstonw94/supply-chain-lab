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
import { ForecastingDemo } from "@/components/demos/ForecastingDemo";
import benchData from "@/data/benchmarks/forecasting.json";

export const metadata: Metadata = {
  title: "01 时间序列与需求预测",
  description:
    "从指数平滑、Croston、LightGBM 到时序基础模型（Chronos / TimesFM）：交互式预测实验室与真实多场景 Benchmark。",
};

const EVOLUTION: EvolutionStage[] = [
  {
    era: "1950s – 1990s · 第一代",
    name: "经典统计与单序列平滑",
    methods: "Moving Avg / Holt-Winters (ETS) / ARIMA / Croston-SBA",
    breakthrough:
      "用极少参数把序列拆解为“水平 + 趋势 + 季节性”；Croston 家族专门针对工业备件的零膨胀间歇需求拆解“间隔”与“批量”。",
    industryNote: "至今仍是 SAP IBP / ERP 里的默认底线基线，零黑盒、可解释性强。",
    limit: "只能单序列独立拟合，无法跨 SKU 借力，也极难优雅引入促销、价格、天气等非线性协变量。",
  },
  {
    era: "2010s – 2020 · 第二代",
    name: "全局树模型与特征工程（M5 霸主）",
    methods: "LightGBM / XGBoost / CatBoost + Tweedie Loss",
    breakthrough:
      "把成千上万个 SKU 拼成一张全局大表训练，天然吸收价格弹性、大促日历、门店层级、滞后滚动统计等异构特征。",
    industryNote: "Walmart M5 竞赛前排几乎被 LightGBM 屠榜；国内头部电商与零售补货的主力底座。",
    limit: "高度依赖高质量特征工程；新品冷启动（无历史滞后特征）或结构性突变时表现下滑。",
  },
  {
    era: "2019 – 2023 · 第三代",
    name: "概率深度时序网络",
    methods: "DeepAR (Amazon) / N-BEATS / TFT (Google)",
    breakthrough:
      "端到端学习跨序列共享表征，直接输出概率分位数（P50 / P90 / P95）而非单一均值点预测，天然衔接下游安全库存计算。",
    industryNote: "Amazon 提出 DeepAR 用于全站数百万 SKU 概率预测；Google 提出 TFT 融合静态/已知未来/历史协变量。",
    limit: "训练与调参成本高、GPU 依赖重；在中小规模表格数据上经常打不过精心调校的 LightGBM。",
  },
  {
    era: "2024 – 2026 · 第四代",
    name: "时序基础模型（Zero-Shot）",
    methods: "Amazon Chronos / Google TimesFM / Lag-Llama / Moirai",
    breakthrough:
      "在数十亿真实与合成时间点上预训练，实现“开箱即用零样本预测”——新上架 2 周的 SKU 也能直接套用通用季节与趋势先验。",
    industryNote: "Google Research 开源 TimesFM，Amazon 开源 Chronos；企业落地多采用“基础模型管冷启动 + 树模型管核心大促 SKU”的混合路由。",
    limit: "原生单变量版本吃不进复杂业务协变量（促销/渠道库存/限购），且推理延迟高于轻量树模型。",
    highlight: true,
  },
];

const PITFALLS: PitfallItem[] = [
  {
    tag: "头号暗坑",
    tone: "rose",
    title: "把“历史销量”当“真实需求”（截断偏差）",
    body: "如果某 SKU 过去有 10 天因为断货销量为 0，直接喂给再先进的模型，模型都会学成“这 10 天没人买”，导致下一轮继续少备货形成死亡螺旋。工程上必须先做缺货日标记与需求还原（Uncensoring）。",
  },
  {
    tag: "指标陷阱",
    tone: "amber",
    title: "只看 MAPE 不看 WAPE 与偏差 Bias",
    body: "供应链长尾 SKU 充满 0 值，MAPE 分母为 0 直接爆炸；同时如果模型整体系统性偏低 -8%，下游就会连续缺货。生产监控必须用 WAPE（加权绝对误差）+ Bias（方向偏差）+ 分位数覆盖率。",
  },
  {
    tag: "组织现实",
    tone: "blue",
    title: "层级不一致（Hierarchical Reconciliation）",
    body: "品类总监按大类拍的总盘子，和门店按 SKU 算出来的加总永远对不上。工程落地必须配合 MinT / Bottom-Up / Middle-Out 层级调和，否则业务团队根本不会采信。",
  },
  {
    tag: "架构选型",
    tone: "emerald",
    title: "按 ABC-XYZ 分类路由模型，别指望一招通吃",
    body: "高销量强促销的 AX/AY 品用 LightGBM（吃促销与价格特征）；长尾间歇的 CZ 品用 Croston-SBA；上市不足 30 天的新品路由给时序基础模型（Chronos / TimesFM）做零样本冷启动。",
  },
];

export default function ForecastingPage() {
  return (
    <LabShell>
      <div className="topic-hero">
        <div className="topic-kicker">TOPIC 01 · 输入层 · 需求感知</div>
        <h1 className="topic-title">时间序列与需求预测</h1>
        <p className="topic-subtitle">
          需求预测是整条供应链计划的起点。为什么 2026 年的工业界依然没有被大模型一统天下？这一页用同一套口径，把统计平滑、间歇备件法、树模型与时序基础模型放到同台实测，讲清每代技术的真实胜负边界。
        </p>
        <div className="topic-meta-strip">
          <span className="meta-pill">时间颗粒度：月 / 周 / 日</span>
          <span className="meta-pill">核心指标：WAPE · Bias · RMSE</span>
          <span className="meta-pill">离线实测脚本：benchmarks/bench_forecasting.py</span>
        </div>
      </div>

      <EvolutionSection
        stages={EVOLUTION}
        subtitle="从 1950 年代单序列平滑到 2026 年零样本时序基础模型，每一代演进都在解决上一代解不了的业务痛点："
      />

      <section className="lab-section">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <span className="section-num">02</span>微观真计算交互实验室
            </h2>
            <p className="section-desc">
              在浏览器里实时重跑 Holt-Winters、ARX+促销回归与 Croston-SBA。试着拖动“促销拉升”和“零值间歇率”，观察不同方法如何瞬间反转胜负：
            </p>
          </div>
        </div>
        <ForecastingDemo />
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
        verdict="没有“永远最好”的预测模型：有强促销与外部特征的成熟 SKU 首选 GBDT（LightGBM/CatBoost）；70%+ 零值的备件守住 Croston-SBA；新品冷启动再用 Chronos/TimesFM 零样本补位，并用 ABC-XYZ 路由器统一调度。"
      />
    </LabShell>
  );
}
