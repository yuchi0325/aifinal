import type { Itinerary } from "@/lib/types";
import { twd, yen } from "@/lib/ui";

/** 電子旅遊手冊：只在列印（另存 PDF）時顯示。 */
export default function Booklet({ it }: { it: Itinerary }) {
  return (
    <div className="booklet hidden print:block">
      <h1 className="text-3xl font-bold">WanderAI 旅遊手冊・{it.trip.destination} {it.trip.days} 日</h1>
      <p className="mt-1 text-sm">{it.trip.start_date || "日期未定"} · {it.trip.travelers} 人 · 偏好：{it.trip.preferences.join("、")} · 步調：{it.trip.pace}</p>
      <p className="mt-3">{it.summary}</p>
      <p className="mt-2 text-sm">每人預估 {twd(it.budget.per_person_twd)}（{yen(it.budget.per_person_jpy)}），預算 {twd(it.budget.budget_twd_per_person)}。{it.budget.note}</p>
      {it.days.map((d) => (
        <section key={d.day} className="mt-6 break-inside-avoid">
          <h2 className="border-b-2 border-black pb-1 text-xl font-bold">第 {d.day} 天 {d.date ? `（${d.date}）` : ""}・{d.theme}</h2>
          <table className="mt-2 w-full text-sm">
            <tbody>
              {d.stops.map((s) => (
                <tr key={s.attraction_id} className="border-b align-top">
                  <td className="w-24 py-1.5 font-semibold">{s.start}–{s.end}</td>
                  <td className="py-1.5">
                    <b>{s.name}</b>（{s.name_ja}）{s.transport && <span className="text-xs">　← {s.transport.mode} {s.transport.minutes} 分</span>}
                    <div className="text-xs">{s.description} 小提醒：{s.tip}</div>
                  </td>
                  <td className="w-16 py-1.5 text-right">{s.price_jpy ? yen(s.price_jpy) : "免費"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      <p className="mt-6 text-xs">由 WanderAI（Groq / Gemini 多 Agent 規劃）產生。營業時間與票價請以官方公告為準。</p>
    </div>
  );
}
