"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useSettings } from "@/store/settings";
import { BASE } from "@/lib/base";
import { applyTheme } from "@/lib/theme";
import AudioPlayer from "./AudioPlayer";
import BgControls from "./BgControls";
import TajweedTooltip from "./TajweedTooltip";

/* Флаг панели «Слои фона»: false — панель и её кнопка скрыты на всех страницах,
   в новом «бумажном» стиле фоновые слои не используются. Поставь true, чтобы вернуть BgControls. */
const ENABLE_BG_CONTROLS = false;

/** Переносит настройки в data-атрибуты <html>: слои переключаются чистым CSS без перерендера. */
function SettingsSync() {
  const s = useSettings();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void Promise.resolve(useSettings.persist.rehydrate()).then(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    applyTheme(s.theme);
    if (s.theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [ready, s.theme]);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    for (const [k, v] of Object.entries(s.layers)) root.dataset[`l${k}`] = v ? "1" : "0";
    root.dataset.translit = s.translit;
    root.dataset.palette = s.palette;
    root.dataset.afont = s.arabicFont;
    root.style.setProperty("--arabic-size", `${s.arabicSize}px`);
    root.style.setProperty("--text-size", `${s.textSize}px`);
  }, [ready, s.layers, s.translit, s.palette, s.arabicFont, s.arabicSize, s.textSize]);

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
      {ENABLE_BG_CONTROLS && <BgControls />}
    </QueryClientProvider>
  );
}
