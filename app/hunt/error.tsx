"use client";

import { btnPlain, card } from "../admin/ui";
import { HuntFrame, resultTitle } from "./frame";

export default function HuntError({ reset, retry }: { reset: () => void; retry?: () => void }) {
  return (
    <HuntFrame>
      <section className={`${card} my-auto space-y-4`}>
        <h1 className={resultTitle}>Something went wrong. Your progress is saved.</h1>
        <p>Log in again on any phone to continue the hunt.</p>
        <button type="button" onClick={retry ?? reset} className={btnPlain}>Try again</button>
      </section>
    </HuntFrame>
  );
}
