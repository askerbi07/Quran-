import Link from "next/link";
import SearchBar from "@/components/SearchBar";
import SurahList, { ContinueReading } from "@/components/SurahList";
import { TajweedBanner } from "@/components/TajweedLegend";
import { getSurahs } from "@/lib/data";

export default async function Home() {
  const surahs = await getSurahs();
  return (
    <div className="space-y-6">
      <section className="hero-panel px-6 py-10 text-center">
        <div aria-hidden className="hero-ornament" />
        <div aria-hidden className="hero-corner hero-corner-tl" />
        <div aria-hidden className="hero-corner hero-corner-tr" />
        <div aria-hidden className="hero-corner hero-corner-bl" />
        <div aria-hidden className="hero-corner hero-corner-br" />
        <div className="relative space-y-3">
          <p lang="ar" dir="rtl" className="arabic-ui gold-text text-3xl sm:text-4xl">
            بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
          </p>
          <h1 className="gold-text text-2xl font-extrabold sm:text-3xl">Коран с цветным таджвидом</h1>
          <p className="muted mx-auto max-w-md text-sm">Мусхаф в цветах Dar Al-Ma’arifah, перевод Эльмира Кулиева, толкование ас-Саади и чтение с подсветкой.</p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link href="/page/1" className="btn btn-gold">
              Открыть мусхаф
            </Link>
            <Link href="/1:1" className="btn-outline">
              Аят за аятом
            </Link>
            <Link href="/settings#legend" className="btn-outline">
              Правила таджвида
            </Link>
          </div>
        </div>
      </section>
      <SearchBar />
      <ContinueReading />
      <h2 className="ornament text-sm font-bold uppercase tracking-widest">114 сур</h2>
      <SurahList surahs={surahs} />
      <TajweedBanner />
    </div>
  );
}
