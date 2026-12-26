"use client";

import { create } from "zustand";

export interface PlayerState {
  surah: number | null;
  ayah: number;
  /** всего аятов в суре */
  total: number;
  mode: "ayah" | "surah";
  playing: boolean;
  /** номер звучащего слова (с 1), если есть тайминги */
  word: number | null;
  repeat: boolean;
  /** меняется при каждом новом запуске, чтобы перезапустить тот же аят */
  nonce: number;
  playAyah: (surah: number, ayah: number, total: number) => void;
  playSurah: (surah: number, total: number, from?: number) => void;
  setPlaying: (p: boolean) => void;
  setWord: (w: number | null) => void;
  toggleRepeat: () => void;
  step: (d: 1 | -1) => void;
  ended: () => void;
  stop: () => void;
}

export const usePlayer = create<PlayerState>((set, get) => ({
  surah: null,
  ayah: 1,
  total: 0,
  mode: "ayah",
  playing: false,
  word: null,
  repeat: false,
  nonce: 0,
  playAyah: (surah, ayah, total) => set((s) => ({ surah, ayah, total, mode: "ayah", playing: true, word: null, nonce: s.nonce + 1 })),
  playSurah: (surah, total, from = 1) =>
    set((s) => ({ surah, ayah: from, total, mode: "surah", playing: true, word: null, nonce: s.nonce + 1 })),
  setPlaying: (playing) => set({ playing }),
  setWord: (word) => {
    if (get().word !== word) set({ word });
  },
  toggleRepeat: () => set((s) => ({ repeat: !s.repeat })),
  step: (d) =>
    set((s) => {
      const ayah = Math.min(s.total, Math.max(1, s.ayah + d));
      return ayah === s.ayah ? s : { ayah, playing: true, word: null, nonce: s.nonce + 1 };
    }),
  ended: () => {
    const s = get();
    if (s.repeat) return set({ nonce: s.nonce + 1, word: null });
    if (s.mode === "surah" && s.ayah < s.total) return set({ ayah: s.ayah + 1, word: null, nonce: s.nonce + 1 });
    set({ playing: false, word: null });
  },
  stop: () => set({ surah: null, playing: false, word: null }),
}));
