"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useSettings } from "@/store/settings";
import { BASE } from "@/lib/base";
import AudioPlayer from "./AudioPlayer";
import BgControls from "./BgControls";
import TajweedTooltip from "./TajweedTooltip";

/** Переносит настройки в data-атрибуты <html>: слои переключаются чистым CSS без перерендера. */
function SettingsSync() {
  const s = useSettings();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void Promise.resolve(useSettings.persist.rehydrate()).then(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      // пустой/неизвестный выбор трактуем как тёмную (дефолт для новых посетителей)
      const t = s.theme ?? "dark";
      const isDark = t === "dark" || (t === "system" && media.matches);
      root.classList.toggle("dark", isDark);
      root.dataset.theme = isDark ? "dark" : "light";
      root.style.colorScheme = isDark ? "dark" : "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark ? "#060E1C" : "#F5EEDF");
    };
    apply();
    media.addEventListener("change", apply);
    for (const [k, v] of Object.entries(s.layers)) root.dataset[`l${k}`] = v ? "1" : "0";
    root.dataset.translit = s.translit;
    root.dataset.palette = s.palette;
    root.dataset.afont = s.arabicFont;
    root.style.setProperty("--arabic-size", `${s.arabicSize}px`);
    root.style.setProperty("--text-size", `${s.textSize}px`);
    return () => media.removeEventListener("change", apply);
  }, [ready, s.theme, s.layers, s.translit, s.palette, s.arabicFont, s.arabicSize, s.textSize]);

  return null;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 3_600_000, retry: 1 } } }));

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register(`${BASE}/sw.js`).catch(() => {});
    }
  }, []);

  return (
    <QueryClientProvider client={client}>
      <SettingsSync />
      {children}
      <TajweedTooltip />
      <AudioPlayer />
      <BgControls />
    </QueryClientProvider>
  );
}
