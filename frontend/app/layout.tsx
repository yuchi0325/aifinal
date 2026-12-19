import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WanderAI — AI 互動式旅遊規劃平台",
  description: "Gemini 多 Agent 旅遊規劃：Planner、Researcher、Scheduler、Reviewer 協作排出你的京都行程",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&display=swap" />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
