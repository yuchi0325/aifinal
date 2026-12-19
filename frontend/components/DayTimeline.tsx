"use client";
import type { Day } from "@/lib/types";
import { CATEGORY, DAY_COLORS, catStyle, yen } from "@/lib/ui";

export default function DayTimeline({ day, highlight, onSelect, selected }: {
  day: Day; highlight: Set<string>; onSelect: (id: string) => void; selected: string | null;
}) {
  const color = DAY_COLORS[(day.day - 1) % DAY_COLORS.length];
  return (
    <ol className="relative space-y-1">
      {day.stops.map((s, i) => {
        const st = catStyle(s.category);
        const isNew = highlight.has(s.attraction_id);
        return (
          <li key={s.attraction_id}>
            {s.transport && (
              <div className="ml-[3.25rem] flex items-center gap-2 py-1.5 text-xs text-ink/55">
                <span className="h-6 border-l-2 border-dashed" style={{ borderColor: color }} />
                {s.transport.mode} 約 {s.transport.minutes} 分
                {s.transport.cost_jpy > 0 && ` · ${yen(s.transport.cost_jpy)}`} · {s.transport.km} km
                {s.wait_min > 0 && <span className="rounded-full bg-brand-50 px-2 text-brand-700">自由時間 {s.wait_min} 分</span>}
              </div>
            )}
            <button onClick={() => onSelect(s.attraction_id)}
              className={`group flex w-full gap-3 rounded-3xl p-2 text-left transition hover:bg-brand-50 ${selected === s.attraction_id ? "bg-brand-50 ring-2 ring-brand-600/40" : ""} ${isNew ? "animate-[pop_0.6s_ease]" : ""}`}>
              <div className="flex w-11 shrink-0 flex-col items-center">
                <span className="grid h-9 w-9 place-items-center rounded-full text-sm font-bold text-white shadow" style={{ background: color }}>{i + 1}</span>
                <span className="mt-1 text-[11px] font-semibold text-ink/60">{s.start}</span>
              </div>
              <div className="flex flex-1 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
                <div className="flex-1 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-bold">{s.name}</h4>
                    {isNew && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">NEW</span>}
                    {s.is_meal && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold text-brand-700">正餐</span>}
                    <span className="ml-auto text-xs text-ink/50">{s.start}–{s.end} · {s.duration_min} 分</span>
                  </div>
                  <p className="mt-1 text-sm text-ink/70">{s.description}</p>
                  {s.reason && <p className="mt-1 text-sm text-brand-700">推薦理由：{s.reason}</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                    {s.category.map((c) => CATEGORY[c] && (
                      <span key={c} className={`rounded-full px-2 py-0.5 ${CATEGORY[c].bg} ${CATEGORY[c].text}`}>{c}</span>
                    ))}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{s.area}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{s.open}–{s.close}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{s.price_jpy ? yen(s.price_jpy) : "免費"}</span>
                  </div>
                  {selected === s.attraction_id && <p className="mt-2 rounded-xl bg-brand-50 p-2 text-xs">小提醒：{s.tip}</p>}
                </div>
              </div>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
