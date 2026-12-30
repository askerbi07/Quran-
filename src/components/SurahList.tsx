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
      <input className="field w-full !rounded-full" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Фильтр сур: название или номер" aria-label="Фильтр сур" />
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((s) => (
          <li key={s.n} className="min-w-0">
            <Link href={`${hrefBase}/${s.n}`} prefetch={false} className="card flex h-full items-center gap-3 !px-4 !py-3.5">
              <span className="seal">
                <span>{s.n}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-serif text-[1.05rem] font-semibold">{s.ru}</span>
                <span className="muted line-clamp-2 text-xs leading-relaxed">
                  {s.meaning} · {s.ayahs} аят. · {s.type === "meccan" ? "мекканская" : "мединская"} · стр. {s.page}
                </span>
              </span>
              <span lang="ar" dir="rtl" className="arabic-title shrink-0 text-xl text-emerald-text">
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
