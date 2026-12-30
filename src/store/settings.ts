"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Palette } from "@/lib/tajweed";
import type { TajweedGroup } from "@/types/quran";

export type Theme = "light" | "dark" | "system";
export type Layers = { tajweed: boolean; translit: boolean; translation: boolean; tafsir: boolean; audio: boolean };
export type ArabicFont = "kfgqpc" | "amiri" | "scheherazade";

export interface SettingsState {
  theme: Theme;
  layers: Layers;
  translit: "lat" | "cyr";
  palette: Palette;
  arabicFont: ArabicFont;
  arabicSize: number;
  textSize: number;
  reciter: string;
  bookmarks: string[];
  lastRead: string | null;
  hiddenRules: TajweedGroup[];
  /** схема мусхафа: стандартная или «тахфиз» (все эмфатические) */
  heavyLetters: boolean;
  set: (patch: Partial<SettingsState>) => void;
  toggleLayer: (k: keyof Layers) => void;
  toggleBookmark: (key: string) => void;
  toggleRule: (g: TajweedGroup) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: "light",
      layers: { tajweed: true, translit: true, translation: true, tafsir: true, audio: true },
      translit: "lat",
      palette: "spec",
      arabicFont: "kfgqpc",
      arabicSize: 34,
      textSize: 17,
      reciter: "alafasy",
      bookmarks: [],
      lastRead: null,
      hiddenRules: [],
      heavyLetters: false,
      set: (patch) => set(patch),
      toggleLayer: (k) => set((s) => ({ layers: { ...s.layers, [k]: !s.layers[k] } })),
      toggleBookmark: (key) =>
        set((s) => ({ bookmarks: s.bookmarks.includes(key) ? s.bookmarks.filter((b) => b !== key) : [key, ...s.bookmarks] })),
      toggleRule: (g) =>
        set((s) => ({ hiddenRules: s.hiddenRules.includes(g) ? s.hiddenRules.filter((x) => x !== g) : [...s.hiddenRules, g] })),
    }),
    {
      name: "quran-settings",
      version: 2,
      skipHydration: true,
      // v2: светлая тема стала основной; остальные настройки и закладки сохраняются
      migrate: (state, version) => (version < 2 ? { ...(state as SettingsState), theme: "light" } : (state as SettingsState)),
    },
  ),
);
