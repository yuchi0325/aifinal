"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import AgentProgress from "@/components/AgentProgress";
import Booklet from "@/components/Booklet";
import ChatPanel from "@/components/ChatPanel";
import DayTimeline from "@/components/DayTimeline";
import TripForm from "@/components/TripForm";
import { health, modify, planStream } from "@/lib/api";
import type { AgentEvent, ChatMsg, Itinerary, SavedTrip, TripRequest } from "@/lib/types";
import { DAY_COLORS, twd, yen } from "@/lib/ui";

const TripMap = dynamic(() => import("@/components/TripMap"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center rounded-[1.5rem] bg-brand-50 text-brand-700">地圖載入中…</div>,
});

const STORE = "wanderai.trips";

function loadTrips(): SavedTrip[] {
  try { return JSON.parse(localStorage.getItem(STORE) || "[]"); } catch { return []; }
}

export default function Home() {
  const [view, setView] = useState<"form" | "planning" | "result">("form");
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [it, setIt] = useState<Itinerary | null>(null);
  const [error, setError] = useState("");
  const [activeDay, setActiveDay] = useState<number | "all">(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [highlight, setHighlight] = useState<Set<string>>(new Set());
  const [server, setServer] = useState<{ mode: string; model: string } | null | undefined>(undefined);
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [showTrips, setShowTrips] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    setTrips(loadTrips());
    health().then(setServer);
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(""), 2500); return () => clearTimeout(t); } }, [toast]);

  async function start(req: TripRequest) {
    setView("planning"); setEvents([]); setError(""); setChat([]); setHighlight(new Set());
    try {
      const result = await planStream(req, (e) => {
        if (e.type === "agent") setEvents((prev) => [...prev, e as AgentEvent]);
      });
      setIt(result); setActiveDay(1); setSelected(null); setView("result");
    } catch (e: any) {
      setError(e.message || "規劃失敗");
    }
  }

  async function send(message: string) {
    if (!it) return;
    const next: ChatMsg[] = [...chat, { role: "user", content: message }];
    setChat(next); setBusy(true);
    try {
      const r = await modify(it, message, chat);
      setIt(r.itinerary);
      setChat([...next, { role: "assistant", content: r.reply, changes: r.changes }]);
      const added = new Set(r.itinerary.days.flatMap((d) => d.stops).filter((s) => r.changes.some((c) => c.added.includes(s.name))).map((s) => s.attraction_id));
      setHighlight(added);
      if (r.changes[0]) setActiveDay(r.changes[0].day);
    } catch (e: any) {
      setChat([...next, { role: "assistant", content: `${e.message}` }]);
    } finally { setBusy(false); }
  }

  function save() {
    if (!it) return;
    const t: SavedTrip = {
      id: crypto.randomUUID(),
      title: `${it.trip.destination} ${it.trip.days} 日・${it.trip.preferences.join("/")}`,
      savedAt: new Date().toLocaleString("zh-TW"),
      itinerary: it, chat,
    };
    const all = [t, ...trips].slice(0, 20);
    setTrips(all); localStorage.setItem(STORE, JSON.stringify(all)); setToast("已儲存到「我的行程」");
  }
  function removeTrip(id: string) {
    const all = trips.filter((t) => t.id !== id);
    setTrips(all); localStorage.setItem(STORE, JSON.stringify(all));
  }

  const day = useMemo(() => (it && activeDay !== "all" ? it.days.find((d) => d.day === activeDay) : null), [it, activeDay]);
  const dayIssues = it?.review.issues.filter((i) => activeDay === "all" || i.day === activeDay || i.day === null) || [];

  return (
    <main className="min-h-screen bg-slate-50 text-ink print:bg-white">

      <header className="relative z-10 mx-auto flex max-w-7xl items-center gap-3 px-5 py-4 print:hidden">
        <button onClick={() => setView("form")} className="flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-600 text-lg font-black text-white">W</span>
          <span className="text-xl font-black tracking-tight">Wander<span className="text-brand-600">AI</span></span>
        </button>
        <span className={`ml-2 rounded-full px-3 py-1 text-xs font-semibold ${server === undefined ? "bg-slate-100" : server === null ? "bg-brand-100 text-brand-700" : server.mode !== "demo" ? "bg-brand-100 text-brand-700" : "bg-brand-100 text-brand-800"}`}>
          {server === undefined ? "連線中…" : server === null ? "後端未連線" : server.mode !== "demo" ? `${server.mode === "groq" ? "Groq" : "Gemini"} · ${server.model}` : "示範模式（未設定 API Key）"}
        </span>
        <button onClick={() => setShowTrips(true)} className="ml-auto rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-sm ring-1 ring-slate-200">我的行程 ({trips.length})</button>
      </header>

      <div className="relative z-10 mx-auto max-w-7xl px-5 pb-16">
        {view === "form" && (
          <section className="mx-auto max-w-3xl">
            <div className="py-6 text-center">
              <h1 className="text-4xl font-black leading-tight md:text-5xl">說出你的旅行想像，<br /><span className="bg-brand-600 bg-clip-text text-transparent">AI Agent 團隊</span>幫你排好</h1>
              <p className="mt-3 text-ink/70">Planner 拆解需求 → Researcher 挑景點 → Scheduler 排路線 → Reviewer 把關，再用一句話就能修改。</p>
            </div>
            <TripForm onSubmit={start} loading={false} />
          </section>
        )}

        {view === "planning" && (
          <section className="mx-auto max-w-3xl py-6">
            <h2 className="mb-4 text-center text-2xl font-black">AI Agent 團隊正在合作規劃…</h2>
            <AgentProgress events={events} running={!error} />
            {error && (
              <div className="mt-4 rounded-2xl bg-brand-50 p-4 text-brand-700">
                {error}
                <button onClick={() => setView("form")} className="ml-3 underline">返回修改</button>
              </div>
            )}
          </section>
        )}

        {view === "result" && it && (
          <section className="print:hidden">
            {/* 總覽 */}
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="rounded-[2rem] bg-brand-600 p-6 text-white shadow-xl lg:col-span-6">
                <div className="text-sm opacity-90">{it.trip.start_date || "日期未定"} · {it.trip.travelers} 人 · {it.trip.pace} · {it.trip.preferences.join("、")}</div>
                <h2 className="mt-1 text-3xl font-black">{it.trip.destination} {it.trip.days} 日探索之旅</h2>
                <p className="mt-2 text-white/90">{it.summary}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={save} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-brand-600">儲存行程</button>
                  <button onClick={() => window.print()} className="rounded-full bg-white/20 px-4 py-2 text-sm font-bold ring-1 ring-white/60">匯出旅遊手冊 PDF</button>
                  <button onClick={() => setView("form")} className="rounded-full bg-white/20 px-4 py-2 text-sm font-bold ring-1 ring-white/60">重新規劃</button>
                </div>
              </div>
              <div className="rounded-[2rem] bg-white p-5 shadow-xl shadow-slate-200/60 lg:col-span-3">
                <div className="text-sm font-semibold text-ink/60">每人預估花費</div>
                <div className={`mt-1 text-3xl font-black ${it.budget.within_budget ? "text-brand-600" : "text-brand-500"}`}>{twd(it.budget.per_person_twd)}</div>
                <div className="text-xs text-ink/50">{!it.budget.within_budget && <b className="text-ink">超出預算・</b>}預算 {twd(it.budget.budget_twd_per_person)} · 全團 {twd(it.budget.group_twd)}</div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full ${it.budget.within_budget ? "bg-brand-600" : "bg-brand-400"}`} style={{ width: `${Math.min(100, (it.budget.per_person_twd / it.budget.budget_twd_per_person) * 100)}%` }} />
                </div>
                <div className="mt-3 space-y-0.5 text-xs text-ink/70">
                  <div>門票 {yen(it.budget.attractions_jpy)}　餐飲 {yen(it.budget.food_jpy)}</div>
                  <div>交通 {yen(it.budget.transport_jpy)}</div>
                  <div className="text-ink/40">{it.budget.note}</div>
                </div>
              </div>
              <div className="rounded-[2rem] bg-white p-5 shadow-xl shadow-slate-200/60 lg:col-span-3">
                <div className="text-sm font-semibold text-ink/60">Reviewer 評分</div>
                <div className="mt-1 text-3xl font-black text-brand-600">{it.review.score}<span className="text-base text-ink/40"> / 100</span></div>
                <p className="mt-1 text-sm text-ink/70">{it.review.comment}</p>
                <button onClick={() => setShowLog(!showLog)} className="mt-3 text-sm font-semibold text-brand-600 underline">
                  {showLog ? "收合" : "查看"} AI Agent 工作過程
                </button>
              </div>
            </div>

            {showLog && <div className="mt-4"><AgentProgress events={it.agent_log} running={false} compact /></div>}

            {/* 日期切換 */}
            <div className="mt-6 flex flex-wrap gap-2">
              {it.days.map((d) => (
                <button key={d.day} onClick={() => setActiveDay(d.day)}
                  className={`rounded-2xl px-4 py-2 text-left transition ${activeDay === d.day ? "bg-brand-700 text-white shadow-lg" : "bg-white text-ink"}`}>
                  <div className="text-xs opacity-80">Day {d.day}{d.date ? ` · ${d.date.slice(5)}` : ""}</div>
                  <div className="font-bold">{d.theme}</div>
                </button>
              ))}
              <button onClick={() => setActiveDay("all")} className={`rounded-2xl px-4 py-2 font-bold ${activeDay === "all" ? "bg-ink text-white" : "bg-white"}`}>全部</button>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="rounded-[2rem] bg-white/90 p-4 shadow-xl shadow-slate-200/60">
                  {day ? (
                    <>
                      <div className="mb-3 flex flex-wrap items-center gap-3 px-2 text-sm text-ink/70">
                        <span className="font-bold text-ink">{day.start_time} 出發 → {day.end_time} 結束</span>
                        <span>交通共 {day.travel_minutes} 分</span>
                        <span>{day.stops.length} 站</span>
                      </div>
                      <DayTimeline day={day} highlight={highlight} onSelect={setSelected} selected={selected} />
                    </>
                  ) : (
                    <div className="space-y-4">
                      {it.days.map((d) => (
                        <div key={d.day} className="rounded-2xl bg-slate-50 p-4">
                          <div className="font-bold" style={{ color: DAY_COLORS[(d.day - 1) % 5] }}>Day {d.day}・{d.theme}　<span className="text-sm text-ink/50">{d.start_time}–{d.end_time}</span></div>
                          <div className="mt-1 text-sm text-ink/70">{d.stops.map((s) => s.name).join(" → ")}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {dayIssues.length > 0 && (
                    <div className="mt-4 space-y-1.5 rounded-2xl bg-slate-50 p-3 text-sm">
                      <div className="font-semibold">Reviewer 檢查提醒</div>
                      {dayIssues.map((i, k) => (
                        <div key={k} className={i.level === "error" ? "text-brand-600" : i.level === "warning" ? "text-brand-700" : "text-brand-700"}>
                          <b>{i.level === "error" ? "錯誤" : i.level === "warning" ? "注意" : "提醒"}</b>　{i.message}
                        </div>
                      ))}
                    </div>
                  )}
                  {it.review.suggestions.length > 0 && (
                    <div className="mt-3 rounded-2xl bg-brand-50 p-3 text-sm">
                      <div className="font-semibold">旅行小建議</div>
                      <ul className="ml-5 list-disc">{it.review.suggestions.map((s) => <li key={s}>{s}</li>)}</ul>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-4 lg:sticky lg:top-4 lg:col-span-5 lg:self-start">
                <div className="h-[340px] overflow-hidden rounded-[2rem] bg-white p-2 shadow-xl shadow-slate-200/60">
                  <TripMap days={it.days} activeDay={activeDay} selected={selected} onSelect={setSelected} />
                </div>
                <div className="h-[460px]"><ChatPanel messages={chat} onSend={send} busy={busy} /></div>
              </div>
            </div>
          </section>
        )}
        {view === "result" && it && <Booklet it={it} />}
      </div>

      {showTrips && (
        <div className="fixed inset-0 z-[1000] flex justify-end bg-black/30 print:hidden" onClick={() => setShowTrips(false)}>
          <aside className="h-full w-full max-w-sm overflow-y-auto bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center"><h3 className="text-lg font-bold">我的行程</h3><button className="ml-auto" onClick={() => setShowTrips(false)}>關閉</button></div>
            {trips.length === 0 && <p className="mt-4 text-sm text-ink/60">還沒有儲存的行程。</p>}
            {trips.map((t) => (
              <div key={t.id} className="mt-3 rounded-2xl bg-slate-50 p-3">
                <div className="font-semibold">{t.title}</div>
                <div className="text-xs text-ink/50">{t.savedAt}</div>
                <div className="mt-2 flex gap-2 text-sm">
                  <button className="rounded-full bg-brand-600 px-3 py-1 text-white" onClick={() => { setIt(t.itinerary); setChat(t.chat); setActiveDay(1); setView("result"); setShowTrips(false); }}>開啟</button>
                  <button className="rounded-full bg-white px-3 py-1" onClick={() => removeTrip(t.id)}>刪除</button>
                </div>
              </div>
            ))}
          </aside>
        </div>
      )}
      {toast && <div className="fixed bottom-6 left-1/2 z-[1001] -translate-x-1/2 rounded-full bg-ink px-5 py-2 text-white shadow-lg print:hidden">{toast}</div>}
    </main>
  );
}
