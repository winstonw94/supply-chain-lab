# Supply Chain Decision & Algorithm Lab (`lab.winstonwang.space`)

供应链核心决策问题的技术演进、微观真计算交互实验室与可复现横向 Benchmark：

- **00 · 技术选型地图** (`/`)：按业务环节、不确定性与响应时延快速检索最优技术范式与避坑红线
- **01 · 时间序列与需求预测** (`/forecasting/`)：ETS / Croston-SBA / Ridge-ARX / GBDT / Foundation Prior
- **02 · 计划与产销协同 S&OP** (`/sop/`)：Chase / Level / 单期 MRP / 多周期联合 LP / 多情景鲁棒 S&OP
- **03 · 库存控制与随机建模** (`/inventory/`)：固定 DOS / EOQ / $(s,S)$ 双不确定 / 报童临界分位数 / MEIO 多级风险池化
- **04 · 高级计划与车间排产 APS** (`/scheduling/`)：FIFO / SPT / EDD / 换线感知贪心 / 模拟退火 / ALNS 大邻域精确重排
- **05 · 规划求解引擎与 AI+OR** (`/solvers/`)：单纯形与分支定界 / CP-SAT / GPU 一阶法 (PDLP / cuOpt) / AI 热启动与神经符号协同

## 本地运行与复现 Benchmark

```bash
# 1. 重新运行全部 5 组 Python 实测基准（输出到 src/data/benchmarks/*.json）
python benchmarks/run_all.py

# 2. 启动本地开发服务器
npm install
npm run dev

# 3. 类型检查与静态导出构建
npm run typecheck
npm run build
```
