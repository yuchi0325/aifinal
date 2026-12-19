"use client";
import { useState } from "react";
import type { TripRequest } from "@/lib/types";
import { CATEGORY, PREFS } from "@/lib/ui";

const PRESETS: { label: string; req: Partial<TripRequest> }[] = [
  { label: "文青古都 3 日", req: { days: 3, travelers: 2, budget_twd: 12000, preferences: ["歷史文化", "美食", "拍照"], pace: "適中" } },
  { label: "親子輕鬆 2 日", req: { days: 2, travelers: 4, budget_twd: 8000, preferences: ["親子", "購物"], pace: "輕鬆", start_time: "09:30" } },
  { label: "甜點自然 4 日", req: { days: 4, travelers: 1, budget_twd: 15000, preferences: ["甜點", "自然景觀"], pace: "緊湊", start_time: "08:00" } },
];

export default function TripForm({ onSubmit, loading }: { onSubmit: (r: TripRequest) => void; loading: boolean }) {
  const [req, setReq] = useState<TripRequest>({
    destination: "京都",
    start_date: "",
    days: 3,
    travelers: 2,
    budget_twd: 12000,
    preferences: ["歷史文化", "美食"],
    pace: "適中",
    start_time: "09:00",
    notes: "",
  });
  const set = <K extends keyof TripRequest>(k: K, v: TripRequest[K]) => setReq((r) => ({ ...r, [k]: v }));
  const toggle = (p: string) =>
    set("preferences", req.preferences.includes(p) ? req.preferences.filter((x) => x !== p) : [...req.preferences, p]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...req, start_date: req.start_date || null });
      }}
      className="rounded-[2rem] bg-white/90 p-6 shadow-xl shadow-slate-200/60 ring-1 ring-slate-200 backdrop-blur md:p-8"
    >
      <div className="mb-5 flex flex-wrap gap-2">
        <span className="text-sm text-ink/60">快速範例：</span>
        {PRESETS.map((p) => (
          <button key={p.label} type="button" onClick={() => setReq((r) => ({ ...r, ...p.req }))}
            className="rounded-full bg-slate-50 px-3 py-1 text-sm font-medium text-ink hover:bg-brand-100">
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="目的地">
          <select value={req.destination} onChange={(e) => set("destination", e.target.value)} className="input">
            <option value="京都">日本・京都</option>
            <option disabled>大阪（即將推出）</option>
            <option disabled>東京（即將推出）</option>
          </select>
        </Field>
        <Field label="出發日期">
          <input type="date" value={req.start_date || ""} onChange={(e) => set("start_date", e.target.value)} className="input" />
        </Field>
        <Field label={`天數：${req.days} 天`}>
          <input type="range" min={1} max={5} value={req.days} onChange={(e) => set("days", +e.target.value)} className="w-full accent-brand-600" />
        </Field>
        <Field label="同行人數">
          <input type="number" min={1} max={10} value={req.travelers} onChange={(e) => set("travelers", Math.max(1, +e.target.value))} className="input" />
        </Field>
        <Field label="每人預算（新台幣，不含機票住宿）">
          <input type="number" min={1000} step={500} value={req.budget_twd} onChange={(e) => set("budget_twd", +e.target.value)} className="input" />
        </Field>
        <Field label="每日出發時間">
          <input type="time" value={req.start_time} onChange={(e) => set("start_time", e.target.value)} className="input" />
        </Field>
      </div>

      <Field label="旅遊偏好（可複選）" className="mt-5">
        <div className="flex flex-wrap gap-2">
          {PREFS.map((p) => {
            const on = req.preferences.includes(p);
            return (
              <button key={p} type="button" onClick={() => toggle(p)}
                className={`rounded-2xl px-4 py-2 text-sm font-semibold transition ${on ? `${CATEGORY[p].bg} ${CATEGORY[p].text} ring-2 ring-current scale-105` : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>
                {p}
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="旅遊步調" className="mt-5">
        <div className="grid grid-cols-3 gap-2">
          {(["輕鬆", "適中", "緊湊"] as const).map((p) => (
            <button key={p} type="button" onClick={() => set("pace", p)}
              className={`rounded-2xl py-2 text-sm font-semibold ${req.pace === p ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"}`}>
              {p}
            </button>
          ))}
        </div>
      </Field>

      <Field label="其他需求（選填）" className="mt-5">
        <textarea value={req.notes} onChange={(e) => set("notes", e.target.value)} rows={2} className="input"
          placeholder="例如：想看楓葉、膝蓋不好少爬坡、一定要吃湯豆腐…" />
      </Field>

      <button disabled={loading || req.preferences.length === 0}
        className="mt-6 w-full rounded-2xl bg-brand-600 py-4 text-lg font-bold text-white shadow-lg shadow-slate-200 transition hover:scale-[1.01] disabled:opacity-50">
        {loading ? "AI Agent 規劃中…" : "讓 AI 幫我規劃行程"}
      </button>
    </form>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold text-ink/80">{label}</span>
      {children}
    </label>
  );
}
