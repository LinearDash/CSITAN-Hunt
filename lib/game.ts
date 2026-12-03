import type { EventRow } from "./types";

export type TeamStatus = {
  team_name: string;
  event_status: EventRow["status"];
  finish_instruction: string | null;
  total_steps: number;
  step_number: number;
  finished: boolean;
  hint_text: string | null;
  hint_photo_url: string | null;
};

export type ScanResponse = {
  result: "accepted" | "duplicate" | "wrong_order" | "unknown" | "not_live" | "finished";
  finished: boolean;
  step_number: number;
  total_steps: number;
};
