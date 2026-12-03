"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { submitScan } from "@/app/hunt/actions";
import { ScanResult, type ScanOutcome } from "@/app/hunt/scan-result";

export function DeepLinkScan({ token }: { token: string }) {
  const started = useRef(false);
  const pending = useRef(false);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);

  const submit = useCallback(async () => {
    if (pending.current) return;
    pending.current = true;
    setOutcome(null);
    try {
      const response = await submitScan(token);
      setOutcome("error" in response ? { result: "error" } : response);
    } catch {
      setOutcome({ result: "error" });
    } finally {
      pending.current = false;
    }
  }, [token]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void submit();
  }, [submit]);

  if (!outcome) return <p className="my-auto text-center font-bold" role="status">Checking code...</p>;
  return <ScanResult outcome={outcome} onRetry={outcome.result === "error" ? submit : undefined} />;
}
