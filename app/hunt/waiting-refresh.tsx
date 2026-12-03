"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function WaitingRefresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (navigator.onLine && document.visibilityState === "visible") router.refresh();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [router]);
  return null;
}
