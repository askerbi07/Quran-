import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import type { Ayah, PageMeta, Surah, TafsirGroup } from "@/types/quran";

const read = cache(async <T,>(...parts: string[]): Promise<T> => {
  const file = path.join(process.cwd(), "data", ...parts);
  return JSON.parse(await readFile(file, "utf8")) as T;
});

export const getSurahs = () => read<Surah[]>("surahs.json");
export const getPages = () => read<PageMeta[]>("pages.json");

export async function getSurah(n: number): Promise<Surah | null> {
  return (await getSurahs())[n - 1] ?? null;
}
export const getAyahs = (n: number) => read<Ayah[]>("surah", `${n}.json`);
export const getTafsir = (n: number) => read<TafsirGroup[]>("tafsir", `${n}.json`);

export async function getTafsirFor(surah: number, ayah: number) {
  return (await getTafsir(surah)).find((g) => ayah >= g.from && ayah <= g.to) ?? null;
}

export async function getPage(p: number) {
  const meta = (await getPages())[p - 1];
  if (!meta) return null;
  const surahs = await getSurahs();
  const ayahs = await Promise.all(
    meta.ayahs.map(async (key) => {
      const [s, a] = key.split(":").map(Number);
      return { key, surah: s, ayah: (await getAyahs(s))[a - 1] };
    }),
  );
  const names = [...new Set(ayahs.map((a) => a.surah))].map((n) => surahs[n - 1]);
  return { meta, ayahs, surahs: names };
}
