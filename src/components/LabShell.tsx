"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOPICS } from "@/data/topics";

export function LabShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";

  const isActive = (slug: string) => {
    if (slug === "/") return pathname === "/" || pathname === "";
    return pathname.startsWith(slug.replace(/\/$/, ""));
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", maxWidth: "100%", overflowX: "clip" }}>
      <header className="lab-header">
        <div className="lab-header-inner">
          <Link href="/" className="lab-brand">
            <span className="lab-brand-badge">SC·LAB</span>
            <span>供应链决策与算法实验室</span>
          </Link>

          <nav className="lab-nav" aria-label="主导航">
            <Link href="/" className={`lab-nav-link ${isActive("/") ? "active" : ""}`}>
              00 选型总图
            </Link>
            {TOPICS.map((t) => (
              <Link
                key={t.id}
                href={t.slug}
                className={`lab-nav-link ${isActive(t.slug) ? "active" : ""}`}
              >
                {t.num} {t.shortTitle}
              </Link>
            ))}
          </nav>

          <a
            href="https://winstonwang.space"
            target="_blank"
            rel="noreferrer"
            className="lab-nav-ext"
          >
            主站 ↗
          </a>
        </div>
      </header>

      <main className="lab-main" style={{ flex: 1, width: "100%" }}>
        {children}
      </main>

      <footer className="lab-footer">
        <div className="lab-footer-inner">
          <div>
            <strong>lab.winstonwang.space</strong> · 供应链技术演进、微观真计算与可复现 Benchmark 实验室
          </div>
          <div className="lab-footer-links">
            <a href="https://winstonwang.space" target="_blank" rel="noreferrer">
              Winston 主站
            </a>
            <a href="https://ontology.winstonwang.space" target="_blank" rel="noreferrer">
              供应链本体
            </a>
            <a href="https://dashboard.winstonwang.space" target="_blank" rel="noreferrer">
              数字孪生控制塔
            </a>
            <a href="https://build.winstonwang.space" target="_blank" rel="noreferrer">
              Winston Builds
            </a>
            <a href="https://winstonwang.space/#ask" target="_blank" rel="noreferrer">
              向我追问 ↗
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
