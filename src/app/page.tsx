import Link from "next/link";
import SearchBar from "@/components/SearchBar";
import SurahList, { ContinueReading } from "@/components/SurahList";
import { TajweedBanner } from "@/components/TajweedLegend";
import { getSurahs } from "@/lib/data";

export default async function Home() {
  const surahs = await getSurahs();
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-emerald px-6 py-10 text-center text-white shadow-[0_18px_50px_rgb(13_95_79/0.28)] ring-1 ring-gold">
        <div aria-hidden className="hero-ornament" />
        <div aria-hidden className="hero-corners" />
        <div className="relative space-y-3">
          <p lang="ar" dir="rtl" className="arabic-ui text-3xl text-gold">
            بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
          </p>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Коран с цветным таджвидом</h1>
          <p className="mx-auto max-w-md text-sm text-white/85">Мусхаф в цветах Dar Al-Ma’arifah, перевод Эльмира Кулиева, толкование ас-Саади и чтение с подсветкой.</p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link href="/page/1" className="btn !bg-gold !text-[#2b1c0a]">
              Открыть мусхаф
            </Link>
            <Link href="/1:1" className="btn-outline !text-white">
              Аят за аятом
            </Link>
            <Link href="/settings#legend" className="btn-outline !text-white">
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
