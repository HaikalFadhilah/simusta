"use client";

import { Printer } from "lucide-react";
import { tombol } from "@/components/ui";

export function TombolCetak() {
  return (
    <button type="button" onClick={() => window.print()} className={tombol("primary", "sm")}>
      <Printer className="size-4" /> Cetak / simpan PDF
    </button>
  );
}
