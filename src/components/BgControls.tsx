"use client";

import { useEffect, useRef, useState } from "react";

type Theme = "light" | "dark";

type Slider = {
  prop: string;
  label: string;
  min: number;
  max: number;
  step: number;
  def: Record<Theme, number>;
  digits: number;
};

/* Дефолты light = значения из globals.css (:root); дефолты dark = зафиксированные
   пользователем значения (:root.dark). Диапазоны с запасом, чтобы дефолты не упёрлись в границу ползунка. */
const SLIDERS: Slider[] = [
  { prop: "bg-pattern-opacity", label: "Орнамент фона", min: 0, max: 0.6, step: 0.01, def: { light: 0.39, dark: 0.6 }, digits: 2 },
  { prop: "bg-pattern-center-opacity", label: "Затухание к центру", min: 0, max: 0.5, step: 0.01, def: { light: 0.3, dark: 0.5 }, digits: 2 },
  { prop: "bg-noise-opacity", label: "Фактура бумаги", min: 0, max: 0.3, step: 0.005, def: { light: 0.1, dark: 0.2 }, digits: 3 },
  { prop: "bg-vignette-opacity", label: "Виньетка", min: 0, max: 0.8, step: 0.01, def: { light: 0.5, dark: 0.8 }, digits: 2 },
  { prop: "header-pattern-opacity", label: "Орнамент шапки", min: 0, max: 0.5, step: 0.01, def: { light: 0.24, dark: 0.5 }, digits: 2 },
  { prop: "header-tile-opacity", label: "Тайл шапки", min: 0, max: 1, step: 0.01, def: { light: 1, dark: 1 }, digits: 2 },
  { prop: "hero-overlay-opacity", label: "Затемнение героя", min: 0, max: 1, step: 0.01, def: { light: 0.7, dark: 0.68 }, digits: 2 },
  { prop: "card-opacity", label: "Поверхность карточек", min: 0.5, max: 1, step: 0.01, def: { light: 0.94, dark: 0.94 }, digits: 2 },
];

const STORE_KEY = "bg-controls";

const isDark = () => typeof document !== "undefined" && document.documentElement.classList.contains("dark");
const themeOf = (): Theme => (isDark() ? "dark" : "light");

function loadStore(): Record<Theme, Record<string, number>> {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    return { light: raw.light || {}, dark: raw.dark || {} };
  } catch {
    return { light: {}, dark: {} };
  }
}

function merged(s: Slider, theme: Theme, store: Record<Theme, Record<string, number>>): number {
  const v = store[theme][s.prop];
  return typeof v === "number" && isFinite(v) ? v : s.def[theme];
}

export default function BgControls() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("dark");
  const [values, setValues] = useState<Record<string, number>>({});
  const storeRef = useRef<Record<Theme, Record<string, number>>>({ light: {}, dark: {} });

  useEffect(() => {
    storeRef.current = loadStore();
    const t = themeOf();
    setTheme(t);
    setValues(Object.fromEntries(SLIDERS.map((s) => [s.prop, merged(s, t, storeRef.current)])));
    const apply = (th: Theme) => {
      for (const s of SLIDERS) {
        document.documentElement.style.setProperty(`--${s.prop}`, String(merged(s, th, storeRef.current)));
      }
    };
    apply(t);
    // переключение темы: html получает/теряет класс dark — применяем набор новой темы
    const mo = new MutationObserver(() => {
      const nt = themeOf();
      setTheme(nt);
      setValues(Object.fromEntries(SLIDERS.map((s) => [s.prop, merged(s, nt, storeRef.current)])));
      apply(nt);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const onSlide = (s: Slider, v: number) => {
    document.documentElement.style.setProperty(`--${s.prop}`, String(v));
    storeRef.current[theme][s.prop] = v;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(storeRef.current));
    } catch {
      /* приватный режим — просто не сохраняем */
    }
    setValues((prev) => ({ ...prev, [s.prop]: v }));
  };

  const reset = () => {
    storeRef.current[theme] = {};
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(storeRef.current));
    } catch {
      /* noop */
    }
    for (const s of SLIDERS) {
      document.documentElement.style.setProperty(`--${s.prop}`, String(s.def[theme]));
    }
    setValues(Object.fromEntries(SLIDERS.map((s) => [s.prop, s.def[theme]])));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Скрыть настройки фона" : "Настройки прозрачности фона"}
        aria-expanded={open}
        title="Прозрачность фоновых слоёв"
        className="fixed right-2 top-1/2 z-50 grid size-9 -translate-y-1/2 place-items-center rounded-full border shadow-lg"
        style={{
          background: "color-mix(in srgb, var(--bg) 88%, transparent)",
          borderColor: "color-mix(in srgb, var(--gold) 45%, transparent)",
          color: "var(--gold-strong)",
          backdropFilter: "blur(6px)",
        }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2 4h8M13 4h1M2 8h2M7 8h7M2 12h9M14 12h0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="11.5" cy="4" r="1.7" fill="currentColor" />
          <circle cx="5.5" cy="8" r="1.7" fill="currentColor" />
          <circle cx="12.5" cy="12" r="1.7" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <section
          aria-label="Прозрачность фоновых слоёв"
          className="glass fixed right-2 top-1/2 z-50 max-h-[min(80vh,560px)] w-64 max-w-[calc(100vw-3.5rem)] -translate-y-1/2 overflow-y-auto rounded-2xl border p-3 shadow-2xl"
          style={{ borderColor: "color-mix(in srgb, var(--gold) 40%, transparent)" }}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold" style={{ color: "var(--gold-strong)" }}>
              Слои фона
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={reset}
                className="rounded-lg border px-2 py-0.5 text-xs font-semibold"
                style={{ borderColor: "color-mix(in srgb, var(--gold) 40%, transparent)", color: "var(--ink)" }}
              >
                Сброс
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Скрыть панель"
                className="grid size-6 place-items-center rounded-lg border text-xs"
                style={{ borderColor: "color-mix(in srgb, var(--gold) 40%, transparent)", color: "var(--ink)" }}
              >
                ✕
              </button>
            </div>
          </div>
          {SLIDERS.map((s) => (
            <label key={s.prop} className="mb-2.5 block">
              <span className="mb-0.5 flex items-baseline justify-between gap-2 text-[11px] leading-tight" style={{ color: "var(--muted, var(--ink))" }}>
                <span>{s.label}</span>
                <span className="tabular-nums font-semibold" style={{ color: "var(--gold-strong)" }}>
                  {(values[s.prop] ?? s.def[theme]).toFixed(s.digits)}
                </span>
              </span>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={values[s.prop] ?? s.def[theme]}
                onChange={(e) => onSlide(s, Number(e.target.value))}
                className="w-full"
                style={{ accentColor: "var(--gold-strong)" }}
                aria-label={`${s.label}: --${s.prop}`}
              />
            </label>
          ))}
          <p className="mt-1 text-[10px] leading-snug opacity-70">Значения сохраняются отдельно для светлой и тёмной темы.</p>
        </section>
      )}
    </>
  );
}