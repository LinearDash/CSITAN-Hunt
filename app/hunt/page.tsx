import Link from "next/link";
import { Flag, ScanLine } from "lucide-react";
import { card, sticker } from "@/app/admin/ui";
import { signOut } from "@/app/login/actions";
import type { TeamStatus } from "@/lib/game";
import { requireTeam } from "@/lib/team";
import { badge, HuntFrame, huntButton, resultTitle } from "./frame";
import { WaitingRefresh } from "./waiting-refresh";

export default async function HuntPage() {
  const db = await requireTeam();
  const { data, error } = await db.rpc("my_status");
  if (error) throw error;
  const status: TeamStatus | null = data;

  return (
    <HuntFrame>
      <TeamHome status={status} />
      <form action={signOut} className="mt-auto text-center">
        <button className="min-h-12 px-4 text-sm font-semibold underline underline-offset-4">Log out</button>
      </form>
    </HuntFrame>
  );
}

function TeamHome({ status }: { status: TeamStatus | null }) {
  const centered = "my-auto space-y-4 text-center";
  if (!status) return <h1 className={`${centered} ${resultTitle}`}>This account is not a team.</h1>;

  if (status.finished) {
    const instruction = status.finish_instruction?.trim();
    return (
      <section className={centered}>
        <div className={`${badge} mb-6 bg-success`}><Flag size={58} aria-hidden="true" /></div>
        <h1 className={resultTitle}>You have finished.</h1>
        <p className="text-lg font-semibold">
          {instruction ? `Go to ${instruction} and wait for the results.` : "Please wait for the results."}
        </p>
      </section>
    );
  }

  if (status.event_status === "ended") {
    return (
      <section className={centered}>
        <h1 className={resultTitle}>The event has ended.</h1>
        <p className="text-lg font-semibold">Please wait for the results.</p>
      </section>
    );
  }

  if (status.total_steps === 0) {
    return (
      <section className={`${centered} ${card} text-lg font-semibold`}>
        {status.event_status === "draft" && <WaitingRefresh />}
        <h1>No route has been assigned to your team yet. Please ask an organiser.</h1>
      </section>
    );
  }

  if (status.event_status === "draft") {
    return (
      <section className={centered}>
        <WaitingRefresh />
        <div aria-hidden="true" className="mb-6 flex justify-center gap-3">
          {["bg-brand-red", "bg-brand-blue [animation-delay:140ms]", "bg-white [animation-delay:280ms]"].map((color) => (
            <span key={color} className={`size-12 rounded-lg border-[3px] border-ink shadow-pop-sm motion-safe:animate-[hunt-bounce_1.4s_ease-in-out_infinite] ${color}`} />
          ))}
        </div>
        <h1 className={resultTitle}>Waiting for the event to start</h1>
      </section>
    );
  }

  return <CurrentHint status={status} />;
}

function CurrentHint({ status }: { status: TeamStatus }) {
  const { team_name, step_number, total_steps, hint_text, hint_photo_url } = status;
  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3 font-bold">
        <h1 className="min-w-0 rounded-full bg-ink px-4 py-2 text-lg break-words text-white">{team_name}</h1>
        {total_steps > 0 && <p className="shrink-0">Step {step_number} of {total_steps}</p>}
      </div>
      {total_steps > 0 && (
        <div aria-hidden="true" className="flex gap-2">
          {Array.from({ length: total_steps }, (_, index) => {
            const step = index + 1;
            const color = step < step_number ? "bg-teal" : step === step_number
              ? "bg-white motion-safe:animate-[hunt-blink_2.4s_ease-in-out_infinite]"
              : "bg-white/40";
            return <div key={step} className={`h-[26px] min-w-0 flex-1 rounded-lg border-[3px] border-ink ${color}`} />;
          })}
        </div>
      )}
      <div className={`${card} space-y-3`}>
        {hint_text === null ? (
          <p className="text-[19px] leading-[1.45] font-semibold">Your current hint is unavailable. Please ask an organiser.</p>
        ) : (
          <>
            <h2 className={`${sticker} inline-block bg-brand-blue!`}>Hint {step_number}</h2>
            <p className="text-[19px] leading-[1.45] font-semibold break-words whitespace-pre-wrap">{hint_text}</p>
            {hint_photo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={hint_photo_url} alt="Hint photo" className="max-h-[220px] w-full rounded-xl border-[3px] border-ink object-cover" />
            )}
          </>
        )}
      </div>
      {hint_text !== null && (
        <Link href="/hunt/scan" className={`${huntButton} flex items-center justify-center gap-3 text-2xl uppercase`}>
          <ScanLine size={30} aria-hidden="true" /> Scan QR
        </Link>
      )}
    </section>
  );
}
