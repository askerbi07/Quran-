import type { AyahAudio, Surah } from "@/types/quran";
import { BASE } from "./base";
import { RECITERS, everyayahUrl } from "./reciters";

interface QfFile {
  verse_key: string;
  url: string;
  segments?: number[][];
}

const absolute = (u: string) => (u.startsWith("//") ? `https:${u}` : u.startsWith("http") ? u : `https://verses.quran.com/${u}`);

let surahsCache: Promise<Surah[]> | null = null;
const loadSurahs = () =>
  (surahsCache ??= fetch(`${BASE}/data/surahs.json`).then(async (r) => {
    if (!r.ok) throw new Error("surahs");
    return (await r.json()) as Surah[];
  }));

/**
 * Аудио суры для клиента: Quran Foundation (пословные тайминги) с фолбэком на EveryAyah.
 * Заменяет бывший роут /api/audio/[reciter]/[surah] — статический экспорт не имеет сервера.
 */
export async function fetchSurahAudio(reciterId: string, surah: number): Promise<{ ayahs: AyahAudio[] }> {
  const reciter = RECITERS.find((r) => r.id === reciterId);
  const meta = (await loadSurahs())[surah - 1];
  if (!reciter || !meta) throw new Error("Не найдено");

  let files = new Map<string, QfFile>();
  try {
    const res = await fetch(`https://api.quran.com/api/v4/recitations/${reciter.qfId}/by_chapter/${surah}?fields=segments&per_page=300`, {
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const json = (await res.json()) as { audio_files: QfFile[] };
      files = new Map(json.audio_files.map((f) => [f.verse_key, f]));
    }
  } catch {
    // Quran Foundation недоступен — отдаём EveryAyah без таймингов
  }

  const ayahs: AyahAudio[] = Array.from({ length: meta.ayahs }, (_, i) => {
    const fallback = everyayahUrl(reciter, surah, i + 1);
    const f = files.get(`${surah}:${i + 1}`);
    return {
      url: f ? absolute(f.url) : fallback,
      fallback,
      // формат QF: [индекс, номер слова, начало мс, конец мс]
      segments: (f?.segments ?? []).filter((x) => x.length >= 4).map((x) => [x[1], x[2], x[3]] as [number, number, number]),
    };
  });

  return { ayahs };
}
