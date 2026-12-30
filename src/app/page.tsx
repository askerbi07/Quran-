import Link from "next/link";
import SearchBar from "@/components/SearchBar";
import SurahList, { ContinueReading } from "@/components/SurahList";
import { TajweedBanner } from "@/components/TajweedLegend";
import { getSurahs } from "@/lib/data";

export default async function Home() {
  const surahs = await getSurahs();
  return (
    <div className="space-y-6">
      <section className="hero">
        <p className="ornament">۞</p>
        <p lang="ar" dir="rtl" className="arabic-title mt-2 text-2xl text-gold-strong sm:text-3xl">
          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
        </p>
        <h1 className="mt-2">Коран с цветным таджвидом</h1>
        <p className="muted mx-auto mt-3 max-w-lg text-[0.95rem] leading-relaxed">Мусхаф в цветах Dar Al-Ma’arifah, перевод Эльмира Кулиева, толкование ас-Саади и чтение с подсветкой.</p>
        <div className="segment mt-6">
          <Link href="/page/1" className="btn">
            Открыть мусхаф
          </Link>
          <Link href="/1:1" className="btn-outline">
            Аят за аятом
          </Link>
          <Link href="/settings#legend" className="btn-outline">
            Правила таджвида
          </Link>
        </div>
      </section>
      <div className="card space-y-3">
        <SearchBar />
        <ContinueReading />
      </div>
      <h2 className="ornament pt-2 text-xl font-semibold text-ink">114 сур</h2>
      <SurahList surahs={surahs} />
      <TajweedBanner />
    </div>
  );
}
