"use client";

export default function AdminError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-2xl bg-tint-red p-5">
      <h2 className="font-heading text-lg font-semibold text-brand-red">Something went wrong</h2>
      <p className="mt-1 text-sm">{error.message}</p>
      <button onClick={reset} className="mt-4 rounded-xl border border-ink/20 bg-white px-4 py-2 font-medium">Try again</button>
    </div>
  );
}
