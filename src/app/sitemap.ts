import type { MetadataRoute } from "next";
import { getSurahs } from "@/lib/data";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://askerbi07.github.io/Quran-";
  const surahs = await getSurahs();
  const url = (path: string, priority: number) => ({ url: `${base}${path}`, priority });
  return [
    url("/", 1),
    url("/audio/", 0.5),
    url("/downloads/", 0.3),
    url("/settings/", 0.3),
    ...surahs.flatMap((s) => [
      url(`/${s.n}/`, 0.9),
      url(`/tafsir/${s.n}/`, 0.5),
      ...Array.from({ length: s.ayahs }, (_, i) => url(`/${s.n}:${i + 1}/`, 0.6)),
    ]),
    ...Array.from({ length: 604 }, (_, i) => url(`/page/${i + 1}/`, 0.7)),
  ];
}
