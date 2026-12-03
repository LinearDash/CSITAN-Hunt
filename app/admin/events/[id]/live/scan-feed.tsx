"use client";

import { useState } from "react";
import { sectionTitle } from "../../../ui";

const labels = { accepted: "Accepted", duplicate: "Duplicate", wrong_order: "Wrong order", unknown: "Unknown code" };

export type ScanEntry = {
  id: string;
  teamId: string;
  time: string;
  team: string;
  checkpoint: string;
  status: keyof typeof labels;
  flagged: boolean;
};

export function ScanRows({ scans, empty }: { scans: ScanEntry[]; empty: string }) {
  if (!scans.length) return <p className="p-2 text-sm">{empty}</p>;
  return (
    <ul className="divide-y divide-ink/20">
      {scans.map((scan) => (
        <li key={scan.id} className={`grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1.2fr)_auto] items-center gap-1.5 border-l-4 px-2 py-2 text-xs ${scan.flagged ? "border-l-brand-red bg-tint-red/50" : "border-l-transparent"}`}>
          <time className="tabular-nums">{scan.time}</time>
          <strong className="truncate" title={scan.team}>{scan.team}</strong>
          <span className="truncate" title={scan.checkpoint}>{scan.checkpoint}</span>
          <span className={`rounded border border-ink px-1 py-0.5 font-bold ${scan.flagged ? "bg-tint-red" : "bg-tint-blue"}`}>
            {scan.flagged ? "Too fast" : labels[scan.status]}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ScanFeed({ scans }: { scans: ScanEntry[] }) {
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const visible = onlyFlagged ? scans.filter((scan) => scan.flagged) : scans;
  return (
    <section className="flex min-h-0 w-full flex-col rounded-2xl border-[3px] border-ink bg-white shadow-pop-sm">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 border-b-[3px] border-ink px-3 py-1">
        <h2 className={sectionTitle}>Scan feed</h2>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
          <input type="checkbox" className="size-5 accent-ink" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} />
          Show only flagged
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-b-xl">
        <ScanRows scans={visible} empty={onlyFlagged ? "No flagged scans in the latest entries." : "No scans yet."} />
      </div>
    </section>
  );
}
