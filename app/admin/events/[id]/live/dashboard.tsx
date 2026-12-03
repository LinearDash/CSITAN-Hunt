"use client";

import { useRef, useState } from "react";
import { btnPlain, card, sectionTitle } from "../../../ui";
import { advanceTeam, resetTeam } from "../../../actions";
import { ProgressButton } from "./progress-button";
import { ScanFeed, ScanRows, type ScanEntry } from "./scan-feed";

export type LiveTeam = {
  id: string;
  name: string;
  route: string;
  done: number;
  total: number;
  step: string;
  finished: string | null;
  lastScan: string | null;
  age: string | null;
  flagged: number;
  stalled: boolean;
};

const tabs = ["Teams", "Feed"] as const;

export function Dashboard({ teams, scans, eventId, live }: {
  teams: LiveTeam[];
  scans: ScanEntry[];
  eventId: string;
  live: boolean;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Teams");
  const [teamId, setTeamId] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = teams.find((team) => team.id === teamId);

  return (
    <>
      <div role="tablist" aria-label="Live dashboard" className="flex shrink-0 gap-2 px-1 md:hidden">
        {tabs.map((name) => (
          <button key={name} type="button" id={`tab-${name}`} role="tab" aria-controls={`panel-${name}`}
            aria-selected={tab === name} tabIndex={tab === name ? 0 : -1}
            className={`${btnPlain} flex-1 aria-selected:bg-ink aria-selected:text-white`}
            onClick={() => setTab(name)}
            onKeyDown={(event) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const next = event.key === "Home" ? "Teams" : event.key === "End" ? "Feed" : name === "Teams" ? "Feed" : "Teams";
              setTab(next);
              document.getElementById(`tab-${next}`)?.focus();
            }}>
            {name}
          </button>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section id="panel-Teams" role="tabpanel" aria-label="Teams" className={`${tab === "Teams" ? "block" : "hidden"} min-h-0 overflow-y-auto overscroll-contain p-1 md:block`}>
          {teams.length === 0 && <p className={card}>No teams yet.</p>}
          <div className="grid auto-rows-[76px] grid-cols-3 gap-2 md:grid-cols-[repeat(auto-fill,minmax(140px,1fr))]">
            {teams.map((team) => (
              <button key={team.id} type="button" aria-haspopup="dialog"
                aria-label={`${team.name}, ${team.finished ? "finished" : team.step.toLowerCase()}, ${team.flagged} flagged ${team.flagged === 1 ? "scan" : "scans"}${team.stalled ? ", stalled" : ""}`}
                onClick={() => { setTeamId(team.id); dialog.current?.showModal(); }}
                className={`flex min-w-0 flex-col justify-between rounded-xl border-[3px] px-2 py-1.5 text-left shadow-pop-sm active:translate-y-px ${team.stalled ? "border-dashed border-brand-red bg-tint-red" : "border-ink"} ${team.finished ? "bg-success" : team.stalled ? "" : "bg-white"}`}>
                <span className="flex w-full items-center justify-between gap-1">
                  <strong className="truncate text-sm">{team.name}</strong>
                  {team.flagged > 0 && <span className="shrink-0 rounded border border-ink bg-tint-red px-1 text-xs font-bold text-ink">! {team.flagged}</span>}
                </span>
                <span aria-hidden="true" className="flex w-full gap-0.5">
                  {Array.from({ length: team.total }, (_, index) => (
                    <span key={index} className={`h-2.5 min-w-0 flex-1 rounded-sm border ${team.finished || index < team.done ? "border-ink bg-teal" : index === team.done ? "border-ink bg-white" : "border-transparent bg-ink/15"}`} />
                  ))}
                </span>
                <span className="flex w-full justify-between gap-1 text-[11px] font-semibold tabular-nums">
                  <span>{team.finished ? "Finished" : `${team.done}/${team.total}`}</span>
                  <span className="text-right leading-tight">
                    {team.finished ?? team.age ?? "No scan"}
                    {team.finished && team.age && <span className="block">{team.age}</span>}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
        <div id="panel-Feed" role="tabpanel" aria-label="Feed" className={`${tab === "Feed" ? "flex" : "hidden"} min-h-0 min-w-0 p-1 md:flex`}>
          <ScanFeed scans={scans} />
        </div>
      </div>

      <dialog ref={dialog} aria-labelledby="team-detail-title" onClose={() => setTeamId(null)}
        className={`${card} fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100%-2rem))] overflow-y-auto backdrop:bg-ink/60`}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="team-detail-title" className={`${sectionTitle} wrap-anywhere`}>{selected?.name}</h2>
          <button type="button" className={btnPlain} onClick={() => dialog.current?.close()}>Close</button>
        </div>
        {selected && (
          <div key={selected.id} className="mt-3 space-y-3">
            <p className="font-bold wrap-anywhere">{selected.route} · {selected.step}{selected.finished && " · Finished"}</p>
            <p className="tabular-nums">Last scan {selected.lastScan ?? "—"} · {selected.flagged} flagged</p>
            <div className="flex flex-wrap gap-2">
              <ProgressButton action={advanceTeam.bind(null, eventId, selected.id)} label="Advance" disabled={!live || !!selected.finished}
                message={`Advance ${selected.name} by one step?`} />
              <ProgressButton action={resetTeam.bind(null, eventId, selected.id)} label="Reset" disabled={!live} danger
                message={`Reset ${selected.name} to the start and delete its scans?`} />
            </div>
            <section className="border-t-2 border-ink pt-2">
              <h3 className="font-bold">Recent scans</h3>
              <ScanRows scans={scans.filter((scan) => scan.teamId === selected.id).slice(0, 5)} empty="No scans in the latest feed." />
            </section>
          </div>
        )}
      </dialog>
    </>
  );
}
