import type { Metadata } from "next";
import Downloads from "@/components/Downloads";
import { BASE } from "@/lib/base";
import { getPages, getSurahs } from "@/lib/data";

export const metadata: Metadata = { title: "Скачать для офлайна", alternates: { canonical: `${BASE}/downloads/` } };

export default async function Page() {
  const [pages, surahs] = await Promise.all([getPages(), getSurahs()]);
  const juzPages: number[][] = Array.from({ length: 30 }, () => []);
  for (const p of pages) juzPages[p.juz - 1].push(p.p);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Офлайн и архивы</h1>
      <Downloads juzPages={juzPages} surahs={surahs} />
    </div>
  );
}
