export type Mode = "karvon" | "bozor" | "qala";

export type QuizSet = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  created_at: string;
  updated_at: string;
};

export type Question = {
  id: string;
  set_id: string;
  position: number;
  text: string;
  image_url: string | null;
  choices: string[];
  correct_index: number;
  time_limit: number;
};

export type PlayerQuestion = Pick<Question, "id" | "text" | "image_url" | "choices" | "time_limit">;

export type Game = {
  id: string;
  host_id: string;
  set_id: string;
  code: string;
  mode: Mode;
  status: "lobby" | "playing" | "ended";
  goal: number;
  duration_sec: number | null;
  started_at: string | null;
  ends_at: string | null;
  winner: string | null;
};

export type Player = {
  id: string;
  game_id: string;
  nickname: string;
  avatar: string;
  team: "a" | "b" | null;
  score: number;
  correct_count: number;
  answer_count: number;
  streak: number;
  upgrades: number;
  finished_at: string | null;
};

export type PlayerSession = { player_id: string; game_id: string; token: string; team: "a" | "b" | null };

export const MODES: Mode[] = ["karvon", "bozor", "qala"];
export const DEFAULT_GOAL: Record<Mode, number> = { karvon: 15, bozor: 1000, qala: 40 };
