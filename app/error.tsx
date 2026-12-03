"use client";

import Link from "next/link";
import { btnPlain, card } from "./admin/ui";

export default function RootError({ reset, retry }: { reset: () => void; retry?: () => void }) {
  return (
    <main className="mx-auto max-w-md px-5 py-12">
      <div className={`${card} space-y-4`}>
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={retry ?? reset} className={btnPlain}>Try again</button>
          <Link href="/" className={btnPlain}>Go home</Link>
        </div>
      </div>
    </main>
  );
}
