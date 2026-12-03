"use server";

import { requireTeam } from "@/lib/team";
import type { ScanResponse } from "@/lib/game";

export async function submitScan(token: string): Promise<ScanResponse | { error: true }> {
  const db = await requireTeam();
  if (typeof token !== "string" || token.length > 200) return { error: true };

  const { data, error } = await db.rpc("process_scan", { p_token: token });
  return error || !data ? { error: true } : data;
}
