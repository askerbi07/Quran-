import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AyahCard from "@/components/AyahCard";
import ReadingTracker from "@/components/ReadingTracker";
import SearchBar from "@/components/SearchBar";
import SurahToolbar from "@/components/SurahToolbar";
import { TajweedBanner } from "@/components/TajweedLegend";
import { getAyahs, getSurah, getSurahs, getTafsirFor } from "@/lib/data";
import { BASE } from "@/lib/base";
import { parseRef } from "@/lib/text";

type Props = { params: Promise<{ ref: string }> };

export const revalidate = 86400;

export async function generateStaticParams() {
  const surahs = await getSurahs();
  const refs = surahs.flatMap((s) => [
    String(s.n),
    ...Array.from({ length: s.ayahs }, (_, i) => `${s.n}:${i + 1}`),
  ]);
  // Файловые системы Windows запрещают ":" в именах — страницы вида /26:78
  // генерируются только в CI (Linux). Локально на Windows они пропускаются.
  if (process.platform === "win32") return refs.filter((r) => !r.includes(":")).map((ref) => ({ ref }));
  return refs.map((ref) => ({ ref }));
}

async function resolve(params: Props["params"]) {
  const raw = decodeURIComponent((await params).ref);
  const ref = /^\d{1,3}(:\d{1,3})?$/.test(raw) ? parseRef(raw) : null;
  if (!ref) notFound();
  const surah = await getSurah(ref.surah);
  if (!surah || (ref.ayah && ref.ayah > surah.ayahs)) notFound();
  return { surah, ayah: ref.ayah };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { surah, ayah } = await resolve(params);
  const ayahs = await getAyahs(surah.n);
  const title = ayah ? `Сура ${surah.n} «${surah.ru}», аят ${ayah}` : `Сура ${surah.n} «${surah.ru}» (${surah.meaning})`;
  const description = ayahs[(ayah ?? 1) - 1].tr.replace(/\[\[\d+\]\]/g, "").slice(0, 160);
  const url = `${BASE}/${surah.n}${ayah ? `:${ayah}` : ""}/`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "article", locale: "ru_RU" } };
}

export default async function ReaderPage({ params }: Props) {
  const { surah, ayah } = await resolve(params);
  const [all, surahs] = await Promise.all([getAyahs(surah.n), getSurahs()]);
  const list = ayah ? [all[ayah - 1]] : all;
  const tafsir = ayah ? await getTafsirFor(surah.n, ayah) : undefined;
  const prev = surahs[surah.n - 2];
  const next = surahs[surah.n];

  const prevHref = ayah ? (ayah > 1 ? `/${surah.n}:${ayah - 1}` : prev && `/${prev.n}:${prev.ayahs}`) : prev && `/${prev.n}`;
  const nextHref = ayah ? (ayah < surah.ayahs ? `/${surah.n}:${ayah + 1}` : next && `/${next.n}:1`) : next && `/${next.n}`;

  const nav = (
    <nav className="flex justify-between gap-2" aria-label="Навигация по аятам и сурам">
      {prevHref ? (
        <Link className="btn-outline" href={prevHref} prefetch={false}>
          ← {ayah ? "Пред. аят" : prev.ru}
        </Link>
      ) : (
        <span />
      )}
      {nextHref ? (
        <Link className="btn-outline" href={nextHref} prefetch={false}>
          {ayah ? "След. аят" : next.ru} →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );

  return (
    <div className="space-y-5">
      <header className="pt-2 text-center">
        <p className="ornament">۞</p>
        <p lang="ar" dir="rtl" className="arabic-title mt-1 text-4xl text-emerald-text">
          سورة {surah.ar}
        </p>
        <h1 className="page-title mt-1">
          {surah.n}. {surah.ru}
          {ayah ? `, аят ${ayah}` : ""}
        </h1>
        <p className="muted text-sm">
          {surah.meaning} · {surah.ayahs} аятов · {surah.type === "meccan" ? "мекканская" : "мединская"}
        </p>
        {ayah && (
          <p className="mt-2">
            <Link className="text-link text-sm font-bold text-emerald-text" href={`/${surah.n}`}>
              Вся сура
            </Link>
          </p>
        )}
      </header>

      <div className="card space-y-4">
        <SearchBar />
        <SurahToolbar surah={surah.n} total={surah.ayahs} page={list[0].page} />
      </div>

      {!ayah && surah.basmala && (
        <p lang="ar" dir="rtl" className="arabic !text-center text-gold-strong">
          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
        </p>
      )}

      <div className="space-y-4">
        {list.map((a) => (
          <AyahCard key={`${surah.n}:${a.n}`} surah={surah.n} total={surah.ayahs} data={a} tafsir={tafsir} single={Boolean(ayah)} />
        ))}
      </div>

      {nav}
      <TajweedBanner />
      <ReadingTracker />
    </div>
  );
}
