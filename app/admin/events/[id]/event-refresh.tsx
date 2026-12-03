"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function EventRefresh() {
  const router = useRouter();

  useEffect(() => {
    let timer: number | undefined;
    const refreshWhileVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const onVisibilityChange = () => {
      window.clearInterval(timer);
      if (document.visibilityState === "visible") {
        refreshWhileVisible();
        timer = window.setInterval(refreshWhileVisible, 5000);
      }
    };

    if (document.visibilityState === "visible") timer = window.setInterval(refreshWhileVisible, 5000);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [router]);

  return null;
}
