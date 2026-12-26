import type { Metadata } from "next";
import Link from "next/link";
import SearchBar from "@/components/SearchBar";
import { getAyahs, getSurahs, getTafsirFor } from "@/lib/data";
import { PAGE_SIZE, search, type Scope } from "@/lib/search";

export const metadata: Metadata = { title: "Поиск по Корану", robots: { index: false } };
export const dynamic = "force-dynamic";

const SCOPES: [Scope, string][] = [
  ["all", "Везде"],
  ["translation", "Перевод"],
  ["tafsir", "Тафсир"],
  ["translit", "Транслитерация"],
];
const FIELD = { translation: "Перевод", tafsir: "Тафсир ас-Саади", translit: "Транслитерация", arabic: "Арабский текст" };

function highlight(text: string, q: string) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text.length > 220 ? `${text.slice(0, 220)}…` : text;
  const start = Math.max(0, i - 90);
  return (
    <>
      {start > 0 && "…"}
      {text.slice(start, i)}
      <mark className="rounded bg-gold/40 text-inherit">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length, i + q.length + 140)}
      {text.length > i + q.length + 140 && "…"}
    </>
  );
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; scope?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const scope = SCOPES.find(([s]) => s === sp.scope)?.[0] ?? "all";
  const page = Math.max(1, Number(sp.page) || 1);
  const result = q ? await search(q, scope, page) : null;
  const surahs = await getSurahs();
  const items = await Promise.all(
    (result?.hits ?? []).map(async (h) => {
      const a = (await getAyahs(h.surah))[h.ayah - 1];
      const text =
        h.field === "tafsir" ? ((await getTafsirFor(h.surah, h.ayah))?.text ?? "") : h.field === "translit" ? `${a.lat} — ${a.cyr}` : a.tr.replace(/\[\[\d+\]\]/g, "");
      return { ...h, text, arabic: a.ar };
    }),
  );
  const url = (s: Scope, p = 1) => `/search?q=${encodeURIComponent(q)}&scope=${s}&page=${p}`;
  const pages = result ? Math.ceil(result.total / PAGE_SIZE) : 0;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Поиск по Корану</h1>
      <SearchBar initial={q} />
      <nav className="flex flex-wrap gap-2" aria-label="Область поиска">
        {SCOPES.map(([s, label]) => (
          <Link key={s} href={url(s)} className={s === scope ? "btn" : "btn-outline"} aria-current={s === scope ? "true" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      {result && (
        <p className="muted text-sm" role="status">
          Найдено аятов: {result.total}
        </p>
      )}
      {!q && <p className="muted">Введите слово по-русски, по-арабски или транслитерацией — или номер аята, например 2:255.</p>}
      <ol className="space-y-3">
        {items.map((it) => (
          <li key={it.key}>
            <Link href={`/${it.key}`} prefetch={false} className="card block space-y-2 hover:border-gold">
              <span className="flex justify-between text-sm">
                <strong className="text-emerald-text">
                  {surahs[it.surah - 1].ru}, {it.key}
                </strong>
                <span className="muted text-xs">{FIELD[it.field]}</span>
              </span>
              <span lang="ar" dir="rtl" className="arabic-ui block text-2xl leading-loose">
                {it.arabic}
              </span>
              <span className="block text-sm leading-relaxed">{highlight(it.text, q)}</span>
            </Link>
          </li>
        ))}
      </ol>
      {pages > 1 && (
        <nav className="flex items-center justify-between" aria-label="Страницы результатов">
          {page > 1 ? (
            <Link className="btn-outline" href={url(scope, page - 1)}>
              ← Назад
            </Link>
          ) : (
            <span />
          )}
          <span className="muted text-sm">
            {page} / {pages}
          </span>
          {page < pages ? (
            <Link className="btn-outline" href={url(scope, page + 1)}>
              Дальше →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
