export type TripRequest = {
  destination: string;
  start_date: string | null;
  days: number;
  travelers: number;
  budget_twd: number;
  preferences: string[];
  pace: "輕鬆" | "適中" | "緊湊";
  start_time: string;
  notes: string;
};

export type Transport = { mode: string; minutes: number; cost_jpy: number; km: number } | null;

export type Stop = {
  attraction_id: string;
  name: string;
  name_ja: string;
  area: string;
  category: string[];
  is_meal: boolean;
  lat: number;
  lng: number;
  start: string;
  end: string;
  duration_min: number;
  wait_min: number;
  open: string;
  close: string;
  price_jpy: number;
  transport: Transport;
  reason: string;
  description: string;
  tip: string;
};

export type Day = {
  day: number;
  date: string | null;
  theme: string;
  start_time: string;
  end_time: string;
  travel_minutes: number;
  transport_jpy: number;
  stops: Stop[];
};

export type Issue = { day: number | null; level: "error" | "warning" | "info"; message: string };

export type AgentEvent = {
  type: "agent";
  agent: string;
  status: "running" | "done";
  title: string;
  detail?: any;
  info?: { model: string; ms: number; tokens: number | null } | null;
};

export type Itinerary = {
  trip: TripRequest;
  summary: string;
  days: Day[];
  budget: {
    per_person_jpy: number;
    per_person_twd: number;
    group_twd: number;
    attractions_jpy: number;
    food_jpy: number;
    transport_jpy: number;
    budget_twd_per_person: number;
    within_budget: boolean;
    jpy_to_twd: number;
    note: string;
  };
  review: { score: number; verdict: string; comment: string; suggestions: string[]; issues: Issue[] };
  plan: any;
  agent_log: AgentEvent[];
  mode: "groq" | "gemini" | "demo";
};

export type Change = { day: number; added: string[]; removed: string[]; start_time: [string, string] };

export type ChatMsg = { role: "user" | "assistant"; content: string; changes?: Change[] };

export type SavedTrip = { id: string; title: string; savedAt: string; itinerary: Itinerary; chat: ChatMsg[] };
