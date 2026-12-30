"use client";

import Link from "next/link";
import { RECITERS } from "@/lib/reciters";
import { useSettings, type ArabicFont, type Theme } from "@/store/settings";
import ArabicAyah from "./ArabicAyah";
import { LayerToggles } from "./SurahToolbar";
import type { Run } from "@/types/quran";

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={value === v} className="chip" onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function SettingsPanel({ sample }: { sample: Run[][] }) {
  const s = useSettings();
  return (
    <div className="space-y-6">
      <section className="card">
        <Choice<Theme> label="Тема оформления" value={s.theme} onChange={(theme) => s.set({ theme })} options={[["light", "Светлая"], ["dark", "Тёмная"], ["system", "Как в системе"]]} />
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Слои аята</h2>
        <LayerToggles />
      </section>

      <section className="card space-y-5">
        <Choice
          label="Цвета таджвида"
          value={s.palette}
          onChange={(palette) => s.set({ palette })}
          options={[["spec", "По таблице правил"], ["print", "Как в печатном издании"]]}
        />
        <p className="muted text-xs">В печатном издании къалькъаля — голубая, а твёрдая ра — тёмно-синяя; таблица сайта меняет эти два цвета местами.</p>
        <Choice
          label="Издание мусхафа"
          value={s.heavyLetters ? "tahfeez" : "standard"}
          onChange={(v) => s.set({ heavyLetters: v === "tahfeez" })}
          options={[["standard", "Выделять твёрдую ра"], ["tahfeez", "Все эмфатические буквы"]]}
        />
        <Choice<ArabicFont>
          label="Арабский шрифт"
          value={s.arabicFont}
          onChange={(arabicFont) => s.set({ arabicFont })}
          options={[["kfgqpc", "KFGQPC (мусхаф)"], ["amiri", "Amiri Quran"], ["scheherazade", "Scheherazade New"]]}
        />
        <label className="block">
          <span className="font-semibold">Размер арабского: {s.arabicSize}px</span>
          <input type="range" min={24} max={60} value={s.arabicSize} onChange={(e) => s.set({ arabicSize: Number(e.target.value) })} className="w-full accent-emerald" />
        </label>
        <label className="block">
          <span className="font-semibold">Размер перевода и тафсира: {s.textSize}px</span>
          <input type="range" min={14} max={24} value={s.textSize} onChange={(e) => s.set({ textSize: Number(e.target.value) })} className="w-full accent-emerald" />
        </label>
        <ArabicAyah words={sample} surah={1} ayah={1} />
        <label className="block">
          <span className="mb-2 block font-semibold">Чтец</span>
          <select className="field w-full" value={s.reciter} onChange={(e) => s.set({ reciter: e.target.value })}>
            {RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} — {r.style}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="card space-y-2">
        <h2 className="font-semibold">Закладки</h2>
        {s.bookmarks.length === 0 && <p className="muted text-sm">Пока пусто. Нажмите на значок закладки у аята.</p>}
        <ul className="flex flex-wrap gap-2">
          {s.bookmarks.map((b) => (
            <li key={b} className="flex items-center">
              <Link href={`/${b}`} className="badge">
                {b}
              </Link>
              <button className="btn-icon" aria-label={`Удалить закладку ${b}`} onClick={() => s.toggleBookmark(b)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
