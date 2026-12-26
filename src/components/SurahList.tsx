"use client";

import Link from "next/link";
import { useState } from "react";
import { useSettings } from "@/store/settings";
import type { Surah } from "@/types/quran";

export function ContinueReading() {
  const last = useSettings((s) => s.lastRead);
  if (!last) return null;
  return (
    <Link href={last.startsWith("page/") ? `/${last}` : `/${last}`} className="btn-outline w-full">
      Продолжить чтение: {last.startsWith("page/") ? `страница ${last.slice(5)}` : `аят ${last}`} →
    </Link>
  );
}

export default function SurahList({ surahs, hrefBase = "" }: { surahs: Surah[]; hrefBase?: string }) {
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();
  const list = q ? surahs.filter((s) => `${s.n} ${s.ru} ${s.meaning} ${s.ar}`.toLowerCase().includes(q)) : surahs;
  return (
    <section aria-label="Список сур" className="space-y-3">
      <input className="field w-full" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Фильтр сур: название или номер" aria-label="Фильтр сур" />
      <ul className="grid gap-2 sm:grid-cols-2">
        {list.map((s) => (
          <li key={s.n}>
            <Link href={`${hrefBase}/${s.n}`} prefetch={false} className="card flex items-center gap-3 !p-3 transition hover:-translate-y-0.5 hover:border-gold">
              <span className="grid size-10 shrink-0 rotate-45 place-items-center rounded-lg border border-gold">
                <span className="-rotate-45 text-sm font-bold">{s.n}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{s.ru}</span>
                <span className="muted block truncate text-xs">
                  {s.meaning} · {s.ayahs} аят. · {s.type === "meccan" ? "мекканская" : "мединская"} · стр. {s.page}
                </span>
              </span>
              <span lang="ar" dir="rtl" className="arabic-ui text-xl text-emerald-text">
                {s.ar}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!list.length && <p className="muted text-center">Сура не найдена.</p>}
    </section>
  );
}
