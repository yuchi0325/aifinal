import type { AgentEvent, Change, ChatMsg, Itinerary, TripRequest } from "./types";

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

export async function health(): Promise<{ ok: boolean; mode: string; model: string } | null> {
  try {
    const r = await fetch(`${API_BASE}/api/health`, { cache: "no-store" });
    return r.ok ? r.json() : null;
  } catch {
    return null;
  }
}

/** 呼叫串流 API，逐一回報 Agent 事件，最後回傳完整行程。 */
export async function planStream(
  req: TripRequest,
  onEvent: (e: AgentEvent | { type: "mode"; mode: string }) => void,
): Promise<Itinerary> {
  const r = await fetch(`${API_BASE}/api/plan/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!r.ok || !r.body) throw new Error(`伺服器錯誤 ${r.status}`);
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let result: Itinerary | null = null;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const parts = buf.split("\n\n");
    buf = parts.pop() || "";
    for (const p of parts) {
      const line = p.split("\n").find((l) => l.startsWith("data:"));
      if (!line) continue;
      const e = JSON.parse(line.slice(5));
      if (e.type === "result") result = e.itinerary;
      else if (e.type === "error") throw new Error(e.message);
      else onEvent(e);
    }
  }
  if (!result) throw new Error("沒有收到行程結果");
  return result;
}

export async function modify(
  itinerary: Itinerary,
  message: string,
  history: ChatMsg[],
): Promise<{ itinerary: Itinerary; reply: string; intent: string; changes: Change[]; fixes: string[] }> {
  const r = await fetch(`${API_BASE}/api/modify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      itinerary,
      message,
      history: history.map(({ role, content }) => ({ role, content })),
    }),
  });
  if (!r.ok) {
    const t = await r.json().catch(() => ({}));
    throw new Error(t.detail || `伺服器錯誤 ${r.status}`);
  }
  return r.json();
}
