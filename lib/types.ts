export type EventRow = {
  id: string;
  name: string;
  description: string | null;
  status: "draft" | "live" | "ended";
  finish_instruction: string | null;
  min_scan_interval_seconds: number;
  created_at: string;
};

export type Checkpoint = {
  id: string;
  name: string;
  hint_text: string;
  hint_photo_url: string | null;
  scan_token: string;
  is_final: boolean;
};

export type Route = {
  id: string;
  name: string;
  route_steps: { checkpoint_id: string; step_order: number }[];
};
