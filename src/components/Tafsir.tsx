"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BASE } from "@/lib/base";
import type { TafsirGroup } from "@/types/quran";

export function useTafsir(surah: number, enabled: boolean) {
  return useQuery({
    queryKey: ["tafsir", surah],
    enabled,
    queryFn: async () => {
      const res = await fetch(`${BASE}/data/tafsir/${surah}.json`);
      if (!res.ok) throw new Error("tafsir");
      return (await res.json()) as TafsirGroup[];
    },
  });
}

const range = (g: TafsirGroup) => (g.from === g.to ? `аяту ${g.from}` : `аятам ${g.from}–${g.to}`);

/**
 * Толкование ас-Саади. `initial` приходит с сервера (страница аята — для SEO),
 * иначе текст подгружается при раскрытии.
 */
export default function Tafsir({ surah, ayah, initial, defaultOpen = false }: { surah: number; ayah: number; initial?: TafsirGroup | null; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const { data, isLoading, isError, refetch } = useTafsir(surah, open && !initial);
  const group = initial ?? data?.find((g) => ayah >= g.from && ayah <= g.to);

  return (
    <div className="layer-tafsir border-t border-line pt-2">
      <button className="flex min-h-11 w-full items-center justify-between text-left text-sm font-extrabold text-emerald-text" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>Толкование ас-Саади</span>
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-tint text-lg">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="muted fade-in space-y-3 leading-relaxed" style={{ fontSize: "var(--text-size)" }}>
          {isLoading && <p>Загрузка толкования…</p>}
          {isError && (
            <p>
              Не удалось загрузить.{" "}
              <button className="underline" onClick={() => void refetch()}>
                Повторить
              </button>
            </p>
          )}
          {group && (
            <>
              {group.from !== group.to && <p className="text-xs uppercase tracking-wide text-gold-strong">Общее толкование к {range(group)}</p>}
              {group.text.split("\n").map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
