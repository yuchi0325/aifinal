"use client";
import { useState } from "react";
import type { AgentEvent } from "@/lib/types";
import { AGENTS } from "@/lib/ui";

/** 顯示多階段 Agent 的執行進度，可展開看每個 Agent 的輸出 JSON。 */
export default function AgentProgress({ events, running, compact = false }: { events: AgentEvent[]; running: boolean; compact?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const done = events.filter((e) => e.status === "done");
  const current = running ? events.at(-1) : null;
  const order = ["Planner", "Researcher", "Scheduler", "Reviewer"];

  return (
    <div className="rounded-[2rem] bg-white/90 p-6 shadow-xl shadow-slate-200/60 ring-1 ring-slate-200">
      {!compact && (
        <div className="mb-5 grid grid-cols-4 gap-2">
          {order.map((a) => {
            const isDone = done.some((e) => e.agent === a);
            const isRun = current?.agent === a && current.status === "running";
            return (
              <div key={a} className={`rounded-2xl p-3 text-center transition ${isRun ? "bg-brand-100 ring-2 ring-brand-600 animate-pulse" : isDone ? "bg-brand-50" : "bg-slate-50"}`}>
                <div className={`mx-auto grid h-9 w-9 place-items-center rounded-full text-sm font-bold ${isDone || isRun ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-500"}`}>{AGENTS[a].emoji}</div>
                <div className="mt-1 text-sm font-bold">{a}</div>
                <div className="text-xs text-ink/60">{AGENTS[a].role}</div>
              </div>
            );
          })}
        </div>
      )}
      <ol className="space-y-2">
        {done.map((e, i) => (
          <li key={i} className="rounded-2xl bg-slate-50 p-3">
            <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpen(open === i ? null : i)}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">{AGENTS[e.agent]?.emoji}</span>
              <span className="font-semibold">{e.agent}</span>
              <span className="text-ink/70">{e.title}</span>
              <span className="ml-auto text-xs text-ink/50">
                {e.info?.model} · {e.info ? `${(e.info.ms / 1000).toFixed(1)}s` : ""}
                {e.info?.tokens ? ` · ${e.info.tokens} tokens` : ""} {open === i ? "▲" : "▼"}
              </span>
            </button>
            {e.detail?.fixes?.length > 0 && (
              <div className="mt-2 rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-800">
                系統自動修正：{e.detail.fixes.join("；")}
              </div>
            )}
            {e.detail?.removed_invalid_ids?.length > 0 && (
              <div className="mt-2 rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-800">
                移除資料集中不存在的景點：{e.detail.removed_invalid_ids.join("、")}
              </div>
            )}
            {open === i && (
              <pre className="mt-2 max-h-72 overflow-auto rounded-xl bg-ink p-3 text-xs text-brand-200">
                {JSON.stringify(e.detail, null, 2)}
              </pre>
            )}
          </li>
        ))}
        {current && current.status === "running" && (
          <li className="flex items-center gap-3 rounded-2xl bg-brand-50 p-3">
            <span className="h-3 w-3 animate-ping rounded-full bg-brand-600" />
            <span className="font-semibold">{current.agent}</span>
            <span className="text-ink/70">{current.title}…</span>
          </li>
        )}
      </ol>
    </div>
  );
}
