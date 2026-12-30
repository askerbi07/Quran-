"use client";

import { useState } from "react";
import type { Footnote } from "@/types/quran";

/** Текст перевода со сносками: маркеры [[n]] превращаются в кнопки с всплывающим пояснением. */
export default function FootnoteText({ text, notes }: { text: string; notes?: Footnote[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const parts = text.split(/\[\[(\d+)\]\]/);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;
        const n = Number(part);
        const note = notes?.[n - 1];
        if (!note) return null;
        return (
          <span key={i} className="relative">
            <button
              className="footnote-ref px-0.5 align-super text-xs font-extrabold text-emerald-text"
              aria-expanded={open === n}
              aria-label={`Сноска ${n}`}
              onClick={() => setOpen(open === n ? null : n)}
              onKeyDown={(e) => e.key === "Escape" && setOpen(null)}
            >
              {n}
            </button>
            {open === n && (
              <span role="note" className="popover absolute left-0 top-6 z-30 block w-64 max-w-[70vw] p-3 text-sm font-normal">
                {note.text}
              </span>
            )}
          </span>
        );
      })}
    </>
  );
}
