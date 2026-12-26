"use client";

import { RULES, WAQF_SIGNS } from "@/lib/tajweed";
import { useSettings } from "@/store/settings";

export default function TajweedLegend({ interactive = false }: { interactive?: boolean }) {
  const hidden = useSettings((s) => s.hiddenRules);
  const toggle = useSettings((s) => s.toggleRule);
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Легенда цветов таджвида">
      {RULES.map((r) => {
        const off = interactive && hidden.includes(r.id);
        const body = (
          <>
            <span className="mt-0.5 size-5 shrink-0 rounded-md ring-1 ring-gold/50" style={{ background: off ? "transparent" : `var(--tj-${r.id})` }} />
            <span className="text-left text-sm leading-snug">
              <span className="font-semibold">{r.color}</span> — {r.title}
            </span>
          </>
        );
        return (
          <li key={r.id}>
            {interactive ? (
              <button className={`flex min-h-11 w-full items-start gap-3 rounded-lg p-1.5 hover:bg-gold/10 ${off ? "opacity-50" : ""}`} aria-pressed={!off} onClick={() => toggle(r.id)}>
                {body}
              </button>
            ) : (
              <span className="flex items-start gap-3 p-1.5">{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Блоки-пояснения как на плакате мусхафа. */
export function TajweedPoster() {
  return (
    <div className="space-y-4">
      <section className="card">
        <h2 className="poster-title">
          <span>01</span> Цветные буквы
        </h2>
        <p className="muted mb-3 text-sm">Цвет буквы или знака показывает, как её читать. Чёрные (основные) буквы читаются обычным образом.</p>
        <TajweedLegend />
      </section>
      <section className="card">
        <h2 className="poster-title">
          <span>02</span> Правила чтения
        </h2>
        <dl className="grid gap-3 md:grid-cols-2">
          {RULES.map((r) => (
            <div key={r.id} className="border-l-4 pl-3" style={{ borderColor: `var(--tj-${r.id})` }}>
              <dt className="flex flex-wrap items-baseline justify-between gap-2 text-sm font-semibold">
                {r.title}
                <span lang="ar" dir="rtl" className="arabic-label" style={{ color: `var(--tj-${r.id})` }}>
                  {r.ar}
                </span>
              </dt>
              <dd className="muted text-sm">{r.how}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="card">
        <h2 className="poster-title">
          <span>03</span> Условные обозначения
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {WAQF_SIGNS.map((w) => (
            <li key={w.sign} className="flex items-center gap-3 text-sm">
              <span lang="ar" dir="rtl" className="arabic-ui grid size-10 shrink-0 place-items-center rounded-full border border-gold/60 text-lg">
                {w.sign}
              </span>
              {w.text}
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <h2 className="mb-2 font-semibold text-emerald-text">Цветовые обозначения помогают различать правила таджвида</h2>
        <ul className="space-y-1 text-sm">
          {[
            "видеть долготу гласных и тянуть нужное число харакатов;",
            "замечать носовое звучание (гунну);",
            "не произносить немые буквы;",
            "правильно читать звуки къалькъаля;",
            "отличать твёрдые согласные от мягких.",
          ].map((t) => (
            <li key={t} className="flex gap-2">
              <span className="text-gold-strong" aria-hidden>
                ✓
              </span>
              {t}
            </li>
          ))}
        </ul>
        <p className="muted mt-3 text-xs">Цвета не заменяют обучения у преподавателя: правильное произношение перенимается на слух.</p>
      </section>
    </div>
  );
}

export function TajweedBanner() {
  return (
    <p className="rounded-2xl bg-emerald px-4 py-3 text-center font-semibold text-white ring-2 ring-gold ring-offset-2 ring-offset-transparent">
      Читайте Коран, обращая внимание на правила произношения
    </p>
  );
}
