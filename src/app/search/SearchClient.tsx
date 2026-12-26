"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import SearchBar from "@/components/SearchBar";
import { BASE } from "@/lib/base";
import { normalizeArabic, normalizeTranslit } from "@/lib/text";
import type { Ayah, Surah } from "@/types/quran";

type Scope = "all" | "translation" | "tafsir" | "translit" | "arabic";
type Field = Exclude<Scope, "all">;

interface IndexRow {
  key: string;
  surah: number;
  ayah: number;
  translation: string;
  tafsir: string;
  translit: string;
  arabic: string;
}
interface Hit {
  key: string;
  surah: number;
  ayah: number;
  field: Field;
  text: string;
  arabic: string;
}

const PAGE_SIZE = 30;

const SCOPES: [Scope, string][] = [
  ["all", "Везде"],
  ["translation", "Перевод"],
  ["tafsir", "Тафсир"],
  ["translit", "Транслитерация"],
];
const FIELD: Record<Field, string> = { translation: "Перевод", tafsir: "Тафсир ас-Саади", translit: "Транслитерация", arabic: "Арабский текст" };

/* Кэши на уровне модуля: индекс и тексты сура-загрузок тянутся один раз за вкладку. */
let indexCache: Promise<IndexRow[]> | null = null;
const loadIndex = () =>
  (indexCache ??= fetch(`${BASE}/data/search-index.json`).then(async (r) => {
    if (!r.ok) throw new Error("index");
    return (await r.json()) as IndexRow[];
  }));

let surahsCache: Promise<Surah[]> | null = null;
const loadSurahs = () =>
  (surahsCache ??= fetch(`${BASE}/data/surahs.json`).then(async (r) => {
    if (!r.ok) throw new Error("surahs");
    return (await r.json()) as Surah[];
  }));

const surahCache = new Map<number, Promise<Ayah[]>>();
function loadSurah(n: number): Promise<Ayah[]> {
  let p = surahCache.get(n);
  if (!p) {
    p = fetch(`${BASE}/data/surah/${n}.json`).then(async (r) => {
      if (!r.ok) throw new Error("surah");
      return (await r.json()) as Ayah[];
    });
    surahCache.set(n, p);
  }
  return p;
}

const isArabic = (q: string) => /[\u0600-\u06FF]/.test(q);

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

/**
 * Поиск по статическому индексу public/data/search-index.json.
 * Логика повторяет memory-фолбэк бывшего src/lib/search.ts (подстрока по нормализованным полям,
 * сортировка по сура+аят, тафсир-блок на первом аяте группы).
 */
export default function SearchClient() {
  const sp = useSearchParams();
  const qRaw = (sp.get("q") ?? "").trim();
  const scope = SCOPES.find(([s]) => s === sp.get("scope"))?.[0] ?? "all";
  const page = Math.max(1, Number(sp.get("page")) || 1);

  const [hits, setHits] = useState<Hit[] | null>(null);
  const [total, setTotal] = useState(0);
  const [surahNames, setSurahNames] = useState<Surah[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    void loadSurahs().then(setSurahNames).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const q = qRaw.slice(0, 100);
    const arabic = isArabic(q);
    const needle = arabic ? normalizeArabic(q) : q.toLowerCase();
    const translit = normalizeTranslit(q);
    if (needle.length < 2) {
      setHits(null);
      setTotal(0);
      setLoading(false);
      return;
    }
    const fields: Field[] = arabic ? ["arabic"] : scope === "all" ? ["translation", "translit", "tafsir"] : [scope];
    const term = (f: string) => (f === "translit" ? translit : needle);
    setLoading(true);
    setError(false);
    void (async () => {
      try {
        const rows = await loadIndex();
        const matched = rows.filter((r) => fields.some((f) => r[f].toLowerCase().includes(term(f))));
        const offset = (page - 1) * PAGE_SIZE;
        const pageRows = matched.slice(offset, offset + PAGE_SIZE);
        // отображаемые поля (арабский текст, перевод без сносок, «лат —кириллица») берём из surah/N.json
        const bySurah = new Map<number, Ayah[]>();
        for (const n of new Set(pageRows.map((r) => r.surah))) bySurah.set(n, await loadSurah(n));
        if (cancelled) return;
        setTotal(matched.length);
        setHits(
          pageRows.map((r) => {
            const a = bySurah.get(r.surah)![r.ayah - 1];
            const field = fields.find((f) => f !== "arabic" && r[f].toLowerCase().includes(term(f))) ?? (arabic ? "arabic" : fields.includes("translation") ? "translation" : "tafsir");
            const text = field === "tafsir" ? r.tafsir : field === "translit" ? `${a.lat} — ${a.cyr}` : a.tr.replace(/\[\[\d+\]\]/g, "");
            return { key: r.key, surah: r.surah, ayah: r.ayah, field, text, arabic: a.ar };
          }),
        );
      } catch {
        if (!cancelled) {
          setError(true);
          setHits(null);
          setTotal(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [qRaw, scope, page]);

  const url = (s: Scope, p = 1) => `/search?q=${encodeURIComponent(qRaw)}&scope=${s}&page=${p}`;
  const pages = hits ? Math.ceil(total / PAGE_SIZE) : 0;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Поиск по Корану</h1>
      <SearchBar initial={qRaw} />
      <nav className="flex flex-wrap gap-2" aria-label="Область поиска">
        {SCOPES.map(([s, label]) => (
          <Link key={s} href={url(s)} className={s === scope ? "btn" : "btn-outline"} aria-current={s === scope ? "true" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      {hits && (
        <p className="muted text-sm" role="status">
          Найдено аятов: {total}
        </p>
      )}
      {!qRaw && <p className="muted">Введите слово по-русски, по-арабски или транслитерацией — или номер аята, например 2:255.</p>}
      {loading && (
        <p className="muted" role="status">
          Ищем…
        </p>
      )}
      {error && <p className="muted">Не удалось загрузить поисковый индекс. Обновите страницу.</p>}
      <ol className="space-y-3">
        {(hits ?? []).map((it) => (
          <li key={it.key}>
            <Link href={`/${it.key}`} className="card block space-y-2 hover:border-gold">
              <span className="flex justify-between text-sm">
                <strong className="text-emerald-text">
                  {surahNames[it.surah - 1]?.ru}, {it.key}
                </strong>
                <span className="muted text-xs">{FIELD[it.field]}</span>
              </span>
              <span lang="ar" dir="rtl" className="arabic-ui block text-2xl leading-loose">
                {it.arabic}
              </span>
              <span className="block text-sm leading-relaxed">{highlight(it.text, qRaw)}</span>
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
