import { getSurah, getTafsir } from "@/lib/data";

export async function GET(_req: Request, { params }: { params: Promise<{ surah: string }> }) {
  const n = Number((await params).surah);
  if (!Number.isInteger(n) || !(await getSurah(n))) return Response.json({ error: "Сура не найдена" }, { status: 404 });
  return Response.json(await getTafsir(n), { headers: { "Cache-Control": "public, max-age=86400" } });
}
