"""Run all 5 Supply Chain Lab Python benchmarks sequentially."""
import subprocess
import sys
from pathlib import Path

SCRIPTS = [
    "bench_forecasting.py",
    "bench_sop.py",
    "bench_inventory.py",
    "bench_scheduling.py",
    "bench_solvers.py",
]

base = Path(__file__).resolve().parent
for s in SCRIPTS:
    print(f"=== Running {s} ===")
    res = subprocess.run([sys.executable, str(base / s)], check=True)
print("All 5 benchmarks completed successfully.")
