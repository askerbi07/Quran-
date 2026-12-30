"use client";

import { useState } from "react";
import { RECITERS } from "@/lib/reciters";
import { usePlayer } from "@/store/player";
import { useSettings } from "@/store/settings";
import type { Surah } from "@/types/quran";
import { Icon } from "./Icon";

export default function AudioHub({ surahs }: { surahs: Surah[] }) {
  const reciter = useSettings((s) => s.reciter);
  const set = useSettings((s) => s.set);
  const current = usePlayer((s) => s.surah);
  const [from, setFrom] = useState(1);
  const [picked, setPicked] = useState(1);
  const surah = surahs[picked - 1];

  return (
    <div className="space-y-4">
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Чтец</legend>
        {RECITERS.map((r) => (
          <label key={r.id} className={`card flex cursor-pointer items-center gap-3 !p-3 ${reciter === r.id ? "ayah-active" : ""}`}>
            <input type="radio" name="reciter" checked={reciter === r.id} onChange={() => set({ reciter: r.id })} className="accent-emerald" />
            <span>
              <span className="block text-sm font-bold">{r.name}</span>
              <span className="muted text-xs">{r.style} · арабский</span>
            </span>
          </label>
        ))}
      </fieldset>

      <form
        className="card flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          usePlayer.getState().playSurah(surah.n, surah.ayahs, Math.min(Math.max(1, from), surah.ayahs));
        }}
      >
        <label className="min-w-40 flex-1 text-sm font-semibold">
          Сура
          <select
            className="field mt-1 w-full"
            value={picked}
            onChange={(e) => {
              setPicked(Number(e.target.value));
              setFrom(1);
            }}
          >
            {surahs.map((s) => (
              <option key={s.n} value={s.n}>
                {s.n}. {s.ru}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          С аята
          <input type="number" min={1} max={surah.ayahs} value={from} onChange={(e) => setFrom(Number(e.target.value))} className="field mt-1 block w-24" />
        </label>
        <button className="btn">
          <Icon name="play" /> Слушать
        </button>
      </form>

      <ul className="grid gap-2 sm:grid-cols-2">
        {surahs.map((s) => (
          <li key={s.n}>
            <button className={`card flex min-h-14 w-full items-center gap-3 !px-4 !py-3 text-left ${current === s.n ? "ayah-active" : ""}`} onClick={() => usePlayer.getState().playSurah(s.n, s.ayahs)}>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-tint text-emerald-text">
                <Icon name="play" className="size-4" />
              </span>
              <span className="flex-1 text-sm font-semibold">
                {s.n}. {s.ru}
              </span>
              <span className="muted text-xs">{s.ayahs} аят.</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
