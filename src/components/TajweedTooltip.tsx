"use client";

import { useEffect, useState } from "react";
import { RULE_BY_ID } from "@/lib/tajweed";
import type { TajweedGroup } from "@/types/quran";

type Tip = { x: number; y: number; group: TajweedGroup };

/** Одна делегированная подсказка на всю страницу: наведение мышью или тап по цветной букве. */
export default function TajweedTooltip() {
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    const show = (e: Event) => {
      const el = (e.target as Element | null)?.closest?.("[data-tj]") as HTMLElement | null;
      if (!el || document.documentElement.dataset.ltajweed === "0") return setTip(null);
      const r = el.getBoundingClientRect();
      setTip({ x: r.left + r.width / 2, y: r.top, group: el.dataset.tj as TajweedGroup });
    };
    const over = (e: PointerEvent) => e.pointerType === "mouse" && show(e);
    const hide = () => setTip(null);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setTip(null);
    document.addEventListener("pointerover", over);
    document.addEventListener("click", show);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", hide, { passive: true });
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("click", show);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", hide);
    };
  }, []);

  if (!tip) return null;
  const rule = RULE_BY_ID[tip.group];
  const left = Math.min(Math.max(tip.x, 140), window.innerWidth - 140);
  return (
    <div
      role="tooltip"
      className="glass pointer-events-none fixed z-50 w-64 -translate-x-1/2 -translate-y-full rounded-xl p-3 text-center text-sm shadow-xl"
      style={{ left, top: Math.max(tip.y - 8, 96) }}
    >
      <p className="flex items-center justify-center gap-2 font-semibold">
        <span className="size-3 shrink-0 rounded-full" style={{ background: `var(--tj-${tip.group})` }} />
        {rule.title}
      </p>
      <p lang="ar" dir="rtl" className="arabic-label mt-1 text-base">
        {rule.ar}
      </p>
    </div>
  );
}
