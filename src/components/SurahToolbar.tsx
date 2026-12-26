"use client";

import Link from "next/link";
import { useSettings, type Layers } from "@/store/settings";
import { usePlayer } from "@/store/player";
import { Icon } from "./Icon";

export const LAYER_LABELS: [keyof Layers, string][] = [
  ["tajweed", "Таджвид"],
  ["translit", "Транслит"],
  ["translation", "Перевод"],
  ["tafsir", "Тафсир"],
  ["audio", "Аудио"],
];

export function LayerToggles() {
  const layers = useSettings((s) => s.layers);
  const toggle = useSettings((s) => s.toggleLayer);
  const script = useSettings((s) => s.translit);
  const set = useSettings((s) => s.set);
  return (
    <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Отображаемые слои">
      {LAYER_LABELS.map(([k, label]) => (
        <button key={k} aria-pressed={layers[k]} onClick={() => toggle(k)} className={layers[k] ? "btn !px-4" : "btn-outline !px-4"}>
          {label}
        </button>
      ))}
      <button className="btn-outline !px-4" onClick={() => set({ translit: script === "lat" ? "cyr" : "lat" })} aria-label="Алфавит транслитерации">
        {script === "lat" ? "Lat → Кир" : "Кир → Lat"}
      </button>
    </div>
  );
}

export default function SurahToolbar({ surah, total, page }: { surah: number; total: number; page: number }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-center gap-2">
        <button className="btn layer-audio" onClick={() => usePlayer.getState().playSurah(surah, total)}>
          <Icon name="play" /> Слушать суру
        </button>
        <Link className="btn-outline" href={`/page/${page}`}>
          <Icon name="book" /> Режим «Мусхаф»
        </Link>
      </div>
      <LayerToggles />
    </div>
  );
}
