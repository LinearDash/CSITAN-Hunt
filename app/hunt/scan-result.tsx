"use client";

import Link from "next/link";
import { Check, CircleHelp, Flag, X } from "lucide-react";
import type { ScanResponse } from "@/lib/game";
import { badge, huntButton, resultTitle } from "./frame";

export type ScanOutcome = ScanResponse | { result: "unknown" | "error" };

const messages = {
  accepted: { title: "Checkpoint accepted", line: "Your next hint is ready.", button: "Show next hint", icon: Check, success: true },
  final: { title: "You have finished", line: "That was the final checkpoint.", button: "Continue", icon: Flag, success: true },
  wrong_order: { title: "That is not your next checkpoint", line: "Keep following your hint.", button: "Scan again", icon: X },
  unknown: { title: "Unknown code", line: "That is not a CSITAN Hunt code.", button: "Scan again", icon: CircleHelp },
  duplicate: { title: "Already scanned", line: "You already scanned this checkpoint.", button: "Back to my hint", icon: X },
  not_live: { title: "The event is not running", line: "Scanning is closed right now.", button: "Back", icon: X },
  finished: { title: "You have finished", line: null, button: "Continue", icon: Flag, success: true },
  error: { title: "Something went wrong", line: "Could not reach the server. Check your connection and scan again.", button: "Try again", icon: X },
};

export function ScanResult({ outcome, onRetry }: { outcome: ScanOutcome; onRetry?: () => void }) {
  const { result } = outcome;
  const message = messages[result === "accepted" && outcome.finished ? "final" : result];
  const { title, line, button, icon: Icon } = message;
  const actionClass = `${huntButton} flex items-center justify-center text-xl`;
  const retry = result === "wrong_order" || result === "unknown" || result === "error";

  return (
    <section className="my-auto space-y-5 pb-8 text-center">
      <div role="status" className="space-y-4">
        <div className={`${badge} mb-6 ${"success" in message ? "bg-success" : "bg-brand-red text-white"}`}>
          <Icon size={60} strokeWidth={3} aria-hidden="true" />
        </div>
        <h1 className={resultTitle}>{title}</h1>
        {line && <p className="text-lg font-semibold">{line}</p>}
      </div>
      {retry && onRetry ? (
        <button type="button" className={actionClass} onClick={onRetry}>{button}</button>
      ) : (
        <Link replace prefetch={false} href={retry ? "/hunt/scan" : "/hunt"} className={actionClass}>{button}</Link>
      )}
    </section>
  );
}
