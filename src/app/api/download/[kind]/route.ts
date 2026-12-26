import { getAyahs, getSurahs, getTafsir } from "@/lib/data";

const KINDS = ["kuliev", "saadi", "translit", "arabic"] as const;

/** Офлайн-архивы в JSON: весь Коран или одна сура (?surah=2). */
export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const kind = (await params).kind as (typeof KINDS)[number];
  if (!KINDS.includes(kind)) return Response.json({ error: "Неизвестный архив" }, { status: 404 });
  const only = Number(new URL(req.url).searchParams.get("surah"));
  const surahs = (await getSurahs()).filter((s) => !only || s.n === only);

  const data = await Promise.all(
    surahs.map(async (s) => {
      if (kind === "saadi") return { surah: s.n, name: s.ru, groups: await getTafsir(s.n) };
      const ayahs = await getAyahs(s.n);
      return {
        surah: s.n,
        name: s.ru,
        ayahs: ayahs.map((a) =>
          kind === "kuliev"
            ? { key: `${s.n}:${a.n}`, text: a.tr, footnotes: a.fn ?? [] }
            : kind === "translit"
              ? { key: `${s.n}:${a.n}`, latin: a.lat, cyrillic: a.cyr }
              : { key: `${s.n}:${a.n}`, text: a.ar, page: a.page, juz: a.juz },
        ),
      };
    }),
  );

  return new Response(JSON.stringify(data), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="quran-${kind}${only ? `-${only}` : ""}.json"`,
    },
  });
}
