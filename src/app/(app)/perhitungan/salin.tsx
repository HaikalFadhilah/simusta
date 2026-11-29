"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { tombol } from "@/components/ui";

/** Salin tabel sebagai TSV supaya bisa ditempel ke Excel / Word. */
export function TombolSalin({ teks }: { teks: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className={tombol("ghost", "sm")}
      onClick={async (e) => {
        // Tombol ada di dalam <summary>: jangan ikut melipat panel.
        e.preventDefault();
        await navigator.clipboard.writeText(teks);
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
    >
      {ok ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      <span aria-live="polite">{ok ? "Tersalin" : "Salin tabel"}</span>
    </button>
  );
}
