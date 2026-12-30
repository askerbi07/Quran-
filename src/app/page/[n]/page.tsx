import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import ArabicAyah from "@/components/ArabicAyah";
import MushafPage from "@/components/MushafPage";
import ReadingTracker from "@/components/ReadingTracker";
import TajweedLegend, { TajweedBanner } from "@/components/TajweedLegend";
import { BASE } from "@/lib/base";
import { getPages, getPage } from "@/lib/data";

type Props = { params: Promise<{ n: string }> };

export async function generateStaticParams() {
  const pages = await getPages();
  return pages.map((p) => ({ n: String(p.p) }));
}

async function load(params: Props["params"]) {
  const n = Number((await params).n);
  const page = Number.isInteger(n) ? await getPage(n) : null;
  if (!page) notFound();
  return { n, ...page };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n, surahs } = await load(params);
  const title = `Страница ${n} мусхафа — ${surahs.map((s) => s.ru).join(", ")}`;
  return {
    title,
    description: `Страница ${n} из 604: цветной таджвид в схеме Dar Al-Ma'arifah.`,
    alternates: { canonical: `${BASE}/page/${n}/` },
    openGraph: { title, url: `${BASE}/page/${n}/` },
  };
}

export default async function Page({ params }: Props) {
  const { n, meta, ayahs, surahs } = await load(params);
  const qr = await QRCode.toDataURL(`${process.env.NEXT_PUBLIC_SITE_URL || "https://askerbi07.github.io/Quran-"}/page/${n}`, { margin: 0, width: 156 });

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="sr-only">Страница {n} мусхафа с цветным таджвидом</h1>
      <MushafPage
        key={n}
        page={n}
        juz={meta.juz}
        surahs={surahs.map(({ n, ar, ru, ayahs }) => ({ n, ar, ru, ayahs }))}
        ayahs={meta.ayahs}
        qr={qr}
      >
        {ayahs.map((a) => (
          <ArabicAyah key={a.key} words={a.ayah.w} surah={a.surah} ayah={a.ayah.n} />
        ))}
      </MushafPage>
      <details className="card tj-dark" open>
        <summary className="min-h-11 cursor-pointer content-center font-extrabold text-emerald-text">Легенда цветов таджвида</summary>
        <p className="muted my-2 text-xs">Нажмите на правило, чтобы включить или выключить его цвет на странице.</p>
        <TajweedLegend interactive />
        <Link href="/settings#legend" className="text-link mt-2 text-sm">
          Подробные правила и условные обозначения
        </Link>
      </details>
      <TajweedBanner />
      <ReadingTracker fixed={`page/${n}`} />
    </div>
  );
}
