import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://lab.winstonwang.space"),
  title: {
    default: "供应链决策与算法实验室 · Supply Chain Lab",
    template: "%s · Supply Chain Lab",
  },
  description:
    "供应链核心决策问题的技术演进、微观真计算交互动画与可复现横向实测：需求预测、S&OP产销协同、库存优化、APS车间排产与规划求解引擎。",
  openGraph: {
    title: "供应链决策与算法实验室 · lab.winstonwang.space",
    description:
      "从传统规则、经典运筹到机器学习与 AI+OR：可交互算法动画 + Python 真实 Benchmark 对比。",
    url: "https://lab.winstonwang.space",
    siteName: "Winston Wang · Supply Chain Lab",
    locale: "zh_CN",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
