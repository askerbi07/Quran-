import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSurah, getSurahs, getTafsir } from "@/lib/data";
import { BASE } from "@/lib/base";

type Props = { params: Promise<{ surah: string }> };

export async function generateStaticParams() {
  return (await getSurahs()).map((s) => ({ surah: String(s.n) }));
}

async function load(params: Props["params"]) {
  const n = Number((await params).surah);
  const surah = Number.isInteger(n) ? await getSurah(n) : null;
  if (!surah) notFound();
  return surah;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await load(params);
  return { title: `Тафсир ас-Саади: сура «${s.ru}»`, alternates: { canonical: `${BASE}/tafsir/${s.n}/` } };
}

export default async function TafsirPage({ params }: Props) {
  const surah = await load(params);
  const groups = await getTafsir(surah.n);
  return (
    <article className="space-y-4">
      <h1 className="text-2xl font-extrabold">
        Толкование ас-Саади: {surah.n}. {surah.ru}
      </h1>
      <Link className="btn-outline" href={`/${surah.n}`}>
        Читать суру
      </Link>
      {groups.map((g) => (
        <section key={g.group} className="card space-y-3" id={`a${g.from}`}>
          <h2>
            <Link href={`/${surah.n}:${g.from}`} className="badge">
              {surah.n}:{g.from}
              {g.to > g.from ? `–${g.to}` : ""}
            </Link>
          </h2>
          {g.text.split("\n").map((p, i) => (
            <p key={i} className="leading-relaxed" style={{ fontSize: "var(--text-size)" }}>
              {p}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
