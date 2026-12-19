"use client";
import { useEffect, useRef, useState } from "react";
import type { ChatMsg } from "@/lib/types";

const SUGGEST = ["第二天想晚一點出門", "第一天下午增加甜點店", "第三天希望減少交通時間", "預算有點超過，幫我省一點", "下雨天備案：把第二天改成室內景點"];

export default function ChatPanel({ messages, onSend, busy }: { messages: ChatMsg[]; onSend: (m: string) => void; busy: boolean }) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);
  const send = (m: string) => {
    if (!m.trim() || busy) return;
    onSend(m.trim());
    setText("");
  };
  return (
    <div className="flex h-full flex-col rounded-[2rem] bg-white p-4 shadow-xl shadow-slate-200/60 ring-1 ring-slate-200">
      <h3 className="mb-2 flex items-center gap-2 font-bold">跟 AI 說你想怎麼改</h3>
      <div className="flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <p className="rounded-2xl bg-brand-50 p-3 text-sm text-brand-800">用一句話描述修改需求，AI 會保留原行程，只重新安排受影響的那一天。</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : ""}`}>
            <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.role === "user" ? "bg-brand-600 text-white" : "bg-slate-100"}`}>
              {m.content}
              {m.changes?.map((c) => (
                <div key={c.day} className="mt-2 rounded-xl bg-white/80 p-2 text-xs text-ink/80">
                  <b>第 {c.day} 天</b>
                  {c.start_time[0] !== c.start_time[1] && <div>{c.start_time[0]} → {c.start_time[1]}</div>}
                  {c.added.map((a) => <div key={a} className="text-brand-700">＋ {a}</div>)}
                  {c.removed.map((a) => <div key={a} className="text-brand-600">－ {a}</div>)}
                </div>
              ))}
            </div>
          </div>
        ))}
        {busy && <div className="w-fit animate-pulse rounded-2xl bg-slate-100 px-3 py-2 text-sm">AI 正在調整行程…</div>}
        <div ref={end} />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {SUGGEST.map((s) => (
          <button key={s} onClick={() => send(s)} disabled={busy} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs text-brand-800 hover:bg-brand-100 disabled:opacity-50">{s}</button>
        ))}
      </div>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="例如：第二天想晚一點出門" className="input flex-1" disabled={busy} />
        <button disabled={busy || !text.trim()} className="rounded-2xl bg-brand-600 px-4 font-bold text-white disabled:opacity-50">送出</button>
      </form>
    </div>
  );
}
