"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="rounded-xl bg-brand-blue px-4 py-2.5 font-semibold text-white">
      Print
    </button>
  );
}
