"use client";

import { useState } from "react";
import { btnPlain, card, sectionTitle } from "../../../ui";

const labels = { accepted: "Accepted", duplicate: "Duplicate", wrong_order: "Wrong order", unknown: "Unknown code" };

export type ScanEntry = {
  id: string;
  time: string;
  team: string;
  checkpoint: string;
  status: keyof typeof labels;
  flagged: boolean;
};

export function ScanFeed({ scans }: { scans: ScanEntry[] }) {
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const visible = onlyFlagged ? scans.filter((scan) => scan.flagged) : scans;
  return (
    <section className={`${card} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={sectionTitle}>Scan feed</h2>
        <label className={`${btnPlain} cursor-pointer`}>
          <input type="checkbox" className="size-5 accent-ink" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} />
          Show only flagged
        </label>
      </div>
      {visible.length === 0 ? <p>{onlyFlagged ? "No flagged scans in the latest entries." : "No scans yet."}</p> : (
        <ul className="divide-y-2 divide-ink/15">
          {visible.map((scan) => (
            <li key={scan.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3 wrap-anywhere">
              <time className="tabular-nums">{scan.time}</time>
              <strong>{scan.team}</strong>
              <span>{scan.checkpoint}</span>
              <span className="font-semibold">{labels[scan.status]}</span>
              {scan.flagged && <span className="rounded-md bg-tint-red px-2 py-1 font-bold">Flagged: scanned too fast</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
