import { getSurah } from "@/lib/data";
import { RECITERS, everyayahUrl } from "@/lib/reciters";
import type { AyahAudio } from "@/types/quran";

interface QfFile {
  verse_key: string;
  url: string;
  segments?: number[][];
}

const absolute = (u: string) => (u.startsWith("//") ? `https:${u}` : u.startsWith("http") ? u : `https://verses.quran.com/${u}`);

export async function GET(_req: Request, { params }: { params: Promise<{ reciter: string; surah: string }> }) {
  const { reciter: rid, surah: s } = await params;
  const reciter = RECITERS.find((r) => r.id === rid);
  const n = Number(s);
  const surah = Number.isInteger(n) ? await getSurah(n) : null;
  if (!reciter || !surah) return Response.json({ error: "Не найдено" }, { status: 404 });

  let files = new Map<string, QfFile>();
  try {
    const res = await fetch(`https://api.quran.com/api/v4/recitations/${reciter.qfId}/by_chapter/${n}?fields=segments&per_page=300`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const json = (await res.json()) as { audio_files: QfFile[] };
      files = new Map(json.audio_files.map((f) => [f.verse_key, f]));
    }
  } catch {
    // Quran Foundation недоступен — отдаём EveryAyah без таймингов
  }

  const ayahs: AyahAudio[] = Array.from({ length: surah.ayahs }, (_, i) => {
    const fallback = everyayahUrl(reciter, n, i + 1);
    const f = files.get(`${n}:${i + 1}`);
    return {
      url: f ? absolute(f.url) : fallback,
      fallback,
      // формат QF: [индекс, номер слова, начало мс, конец мс]
      segments: (f?.segments ?? []).filter((x) => x.length >= 4).map((x) => [x[1], x[2], x[3]] as [number, number, number]),
    };
  });

  return Response.json({ ayahs }, { headers: { "Cache-Control": `public, max-age=${files.size ? 86400 : 60}` } });
}
