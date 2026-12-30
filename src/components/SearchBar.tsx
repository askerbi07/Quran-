"use client";

import { useRouter } from "next/navigation";
import { BASE } from "@/lib/base";
import { parseRef } from "@/lib/text";
import { Icon } from "./Icon";

/** Быстрый переход «2:255» или полнотекстовый поиск. */
export default function SearchBar({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  return (
    <form
      role="search"
      action={`${BASE}/search`}
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
        if (!q) return;
        const ref = parseRef(q);
        router.push(ref ? `/${ref.surah}${ref.ayah ? `:${ref.ayah}` : ""}` : `/search?q=${encodeURIComponent(q)}`);
      }}
    >
      <input key={initial} name="q" type="search" defaultValue={initial} className="field min-w-0 flex-1 !rounded-full" placeholder="2:255 или слово…" aria-label="Поиск по Корану или переход к аяту" />
      <button className="btn !w-12 shrink-0 !px-0" aria-label="Найти">
        <Icon name="search" />
      </button>
    </form>
  );
}
