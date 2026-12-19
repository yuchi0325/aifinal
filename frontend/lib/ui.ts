export const CATEGORY: Record<string, { emoji: string; bg: string; text: string; grad: string }> = {
  歷史文化: { emoji: "", bg: "bg-brand-50", text: "text-brand-700", grad: "bg-brand-50" },
  美食: { emoji: "", bg: "bg-brand-50", text: "text-brand-700", grad: "bg-brand-50" },
  甜點: { emoji: "", bg: "bg-brand-50", text: "text-brand-700", grad: "bg-brand-50" },
  自然景觀: { emoji: "", bg: "bg-brand-50", text: "text-brand-700", grad: "bg-brand-50" },
  購物: { emoji: "", bg: "bg-brand-50", text: "text-brand-700", grad: "bg-brand-50" },
  拍照: { emoji: "", bg: "bg-brand-50", text: "text-brand-700", grad: "bg-brand-50" },
  親子: { emoji: "", bg: "bg-brand-50", text: "text-brand-700", grad: "bg-brand-50" },
};

export const PREFS = ["歷史文化", "美食", "甜點", "自然景觀", "購物", "拍照", "親子"];

// 每天用主色（teal）的不同深淺，方便在地圖上區分；換主色時這裡也要換成對應色碼
export const DAY_COLORS = ["#0F766E", "#14B8A6", "#134E4A", "#0D9488", "#115E59"];

export const AGENTS: Record<string, { emoji: string; role: string }> = {
  Planner: { emoji: "1", role: "分析需求、拆解任務" },
  Researcher: { emoji: "2", role: "挑選景點與推薦理由" },
  Scheduler: { emoji: "3", role: "排定每日路線與時間" },
  Reviewer: { emoji: "4", role: "檢查緊湊度、預算與衝突" },
  Modifier: { emoji: "改", role: "依對話調整行程" },
};

export function catStyle(cats: string[]) {
  const key = cats.find((c) => CATEGORY[c]) || "拍照";
  return CATEGORY[key];
}

export const yen = (n: number) => `¥${n.toLocaleString()}`;
export const twd = (n: number) => `NT$${n.toLocaleString()}`;
