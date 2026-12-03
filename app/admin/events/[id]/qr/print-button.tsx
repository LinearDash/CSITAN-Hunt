"use client";

import { Printer } from "lucide-react";
import { btn } from "@/app/admin/ui";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className={btn}>
      <Printer size={18} /> Print
    </button>
  );
}
