"use client";

export default function AdminError({ reset, retry }: { reset: () => void; retry?: () => void }) {
  return (
    <div className="rounded-2xl border-[3px] border-ink bg-tint-red p-6 shadow-pop">
      <h2 className="font-heading text-lg font-semibold text-brand-red">Something went wrong</h2>
      <button onClick={retry ?? reset} className="mt-4 min-h-12 rounded-xl border-[3px] border-ink bg-white px-5 font-bold shadow-pop-sm">
        Try again
      </button>
    </div>
  );
}
