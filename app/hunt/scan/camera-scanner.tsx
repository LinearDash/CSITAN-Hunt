"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Camera } from "lucide-react";
import { Scanner, setZXingModuleOverrides, type IScannerHandle } from "@yudiel/react-qr-scanner";
import { BarcodeDetector } from "barcode-detector/ponyfill";
import { btnPlain, card } from "@/app/admin/ui";
import { submitScan } from "../actions";
import { ScanResult, type ScanOutcome } from "../scan-result";
import { CameraHelp } from "./camera-help";

const decoderUrl = new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url);
setZXingModuleOverrides({ locateFile: () => decoderUrl.href });

function scanToken(text: string) {
  try {
    const url = new URL(text);
    return /^\/scan\/([A-Za-z0-9_-]+)$/.exec(url.pathname)?.[1];
  } catch {
    return undefined;
  }
}

export function CameraScanner() {
  const camera = useRef<IScannerHandle>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const recentScans = useRef(new Map<string, number>());
  const [paused, setPaused] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);

  function stopCamera() {
    const stream = camera.current?.getStream() ?? camera.current?.getVideoElement()?.srcObject;
    if (stream instanceof MediaStream) stream.getTracks().forEach((track) => track.stop());
  }

  useEffect(() => {
    function restoreCamera(event: PageTransitionEvent) {
      if (event.persisted) setRevision((value) => value + 1);
    }
    window.addEventListener("pagehide", stopCamera);
    window.addEventListener("pageshow", restoreCamera);
    return () => {
      window.removeEventListener("pagehide", stopCamera);
      window.removeEventListener("pageshow", restoreCamera);
    };
  }, []);

  async function decode(text: string) {
    const token = scanToken(text);
    const code = token ?? text;
    const now = Date.now();
    const recent = recentScans.current;
    for (const [seen, time] of recent) {
      if (now - time >= 3000) recent.delete(seen);
    }
    if (recent.has(code)) {
      busy.current = false;
      setPaused(false);
      return;
    }

    setPhotoError(false);
    setPaused(true);

    if (!token) {
      recent.set(code, now);
      setOutcome({ result: "unknown" });
      return;
    }
    try {
      if (!navigator.onLine) {
        setOutcome({ result: "error" });
        return;
      }
      const response = await submitScan(token);
      if ("error" in response) {
        setOutcome({ result: "error" });
        return;
      }
      recent.set(code, Date.now());
      setOutcome(response);
    } catch {
      setOutcome({ result: "error" });
    }
  }

  async function readPhoto(file: File) {
    if (busy.current) return;
    busy.current = true;
    setPaused(true);
    setPhotoError(false);
    let code: string | undefined;
    try {
      const detector = new BarcodeDetector({ formats: ["qr_code"] });
      const [match] = await detector.detect(file);
      code = match?.rawValue;
    } catch {
      // A photo the browser cannot read is treated the same as a photo without a QR code.
    }
    if (code !== undefined) {
      await decode(code);
    } else {
      busy.current = false;
      setPaused(false);
      setPhotoError(true);
    }
  }

  function resume() {
    busy.current = false;
    setCameraError(null);
    setOutcome(null);
    setPaused(false);
  }

  if (outcome) return <ScanResult outcome={outcome} onRetry={resume} />;

  return (
    <section className="space-y-4">
      {cameraError !== null ? (
        <CameraHelp errorName={cameraError} onRetry={() => setCameraError(null)} />
      ) : (
        <figure>
          <div className="relative aspect-square overflow-hidden rounded-2xl border-[3px] border-ink bg-ink shadow-pop">
            <Scanner
              key={revision}
              ref={camera}
              formats={["qr_code"]}
              constraints={{
                facingMode: { ideal: "environment" },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              }}
              components={{ finder: false }}
              styles={{ container: { width: "100%", height: "100%" }, video: { objectFit: "cover" } }}
              sound={false}
              allowMultiple
              scanDelay={300}
              paused={paused}
              onError={({ cause }) => {
                stopCamera();
                setCameraError(cause instanceof DOMException || cause instanceof Error ? cause.name : "");
              }}
              onScan={([match]) => {
                if (busy.current || !match) return;
                busy.current = true;
                void decode(match.rawValue);
              }}
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-[16%]">
              {["top-0 left-0 rounded-tl-xl border-t-[5px] border-l-[5px]",
                "top-0 right-0 rounded-tr-xl border-t-[5px] border-r-[5px]",
                "bottom-0 left-0 rounded-bl-xl border-b-[5px] border-l-[5px]",
                "bottom-0 right-0 rounded-br-xl border-b-[5px] border-r-[5px]"].map((corner) => (
                <span key={corner} className={`absolute size-9 border-amber ${corner}`} />
              ))}
              <span className="absolute inset-x-1 top-1/2 h-[6px] rounded-full bg-amber motion-safe:animate-[hunt-scan_2.8s_ease-in-out_infinite]" />
            </div>
          </div>
          <figcaption className="mt-3 text-center text-lg font-bold">Point the camera at the QR code</figcaption>
        </figure>
      )}
      {paused && <p role="status" className="text-center font-bold">Checking code...</p>}
      {photoError && <p role="alert" className={card}>No QR code found in that photo. Try again.</p>}
      <input ref={fileInput} type="file" accept="image/*" capture="environment" hidden onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) void readPhoto(file);
      }} />
      <button type="button" disabled={paused} className={`${btnPlain} w-full`} onClick={() => fileInput.current?.click()}>
        <Camera size={20} aria-hidden="true" /> Take a photo instead
      </button>
      <Link href="/hunt" className={`${btnPlain} w-full`}><ArrowLeft size={20} aria-hidden="true" /> Back</Link>
    </section>
  );
}
