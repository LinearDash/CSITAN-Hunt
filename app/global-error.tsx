"use client";

import Link from "next/link";
import type { CSSProperties } from "react";

const button: CSSProperties = {
  display: "inline-flex", alignItems: "center", minHeight: 48, padding: "0 18px",
  border: "3px solid #1a1a1a", borderRadius: 12, boxShadow: "3px 3px #1a1a1a",
  background: "white", color: "inherit", font: "inherit", fontWeight: 700,
  textDecoration: "none", cursor: "pointer",
};

export default function GlobalError({ reset, retry }: { reset: () => void; retry?: () => void }) {
  return (
    <html lang="en">
      <body style={{
        margin: 0, minHeight: "100dvh", fontFamily: "system-ui, sans-serif", color: "#1a1a1a",
        background: "#f2a93b radial-gradient(#1a1a1a24 1.5px, transparent 1.6px) 0 0 / 16px 16px",
      }}>
        <title>CSITAN Hunt</title>
        <main style={{
          maxWidth: 400, margin: "0 auto", position: "relative", top: 48, width: "calc(100% - 40px)",
          boxSizing: "border-box", padding: 20, background: "white", border: "3px solid #1a1a1a",
          borderRadius: 16, boxShadow: "5px 5px #1a1a1a",
        }}>
          <h1 style={{ marginTop: 0, fontSize: 24 }}>Something went wrong</h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <button type="button" onClick={retry ?? reset} style={button}>Try again</button>
            <Link href="/" style={button}>Go home</Link>
          </div>
        </main>
      </body>
    </html>
  );
}
