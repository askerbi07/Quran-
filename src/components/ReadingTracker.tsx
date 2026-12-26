"use client";

import { useEffect } from "react";
import { useSettings } from "@/store/settings";

/** Запоминает последний прочитанный аят (по видимой карточке) или страницу. */
export default function ReadingTracker({ fixed }: { fixed?: string }) {
  useEffect(() => {
    const save = (key: string) => {
      if (useSettings.persist.hasHydrated()) useSettings.getState().set({ lastRead: key });
    };
    if (fixed) {
      const t = setTimeout(() => save(fixed), 800);
      return () => clearTimeout(t);
    }
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) save((hit.target as HTMLElement).dataset.ayah!);
      },
      { rootMargin: "-30% 0px -55% 0px" },
    );
    document.querySelectorAll("[data-ayah]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [fixed]);
  return null;
}
