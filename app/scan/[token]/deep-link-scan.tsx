"use client";

import { useEffect, useRef, useState } from "react";
import { submitScan } from "@/app/hunt/actions";
import { ScanResult, type ScanOutcome } from "@/app/hunt/scan-result";

export function DeepLinkScan({ token }: { token: string }) {
  const started = useRef(false);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function submit() {
      try {
        if (!navigator.onLine) {
          setOutcome({ result: "error" });
          return;
        }
        const response = await submitScan(token);
        setOutcome("error" in response ? { result: "error" } : response);
      } catch {
        setOutcome({ result: "error" });
      }
    }

    void submit();
  }, [token]);

  if (!outcome) return <p className="my-auto text-center font-bold" role="status">Checking code...</p>;
  return <ScanResult outcome={outcome} />;
}
