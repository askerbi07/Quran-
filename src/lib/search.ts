import "server-only";
import { asc, count, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { searchAyahs } from "@/db/schema";
import { getAyahs, getSurahs, getTafsir } from "./data";
import { normalizeArabic, normalizeTranslit } from "./text";

export type Scope = "all" | "translation" | "tafsir" | "translit" | "arabic";
export interface SearchHit {
  key: string;
  surah: number;
  ayah: number;
  field: Exclude<Scope, "all">;
}
export interface SearchResult {
  hits: SearchHit[];
  total: number;
  engine: "postgres" | "memory";
}

const TOTAL_AYAHS = 6236;
export const PAGE_SIZE = 30;

type Row = typeof searchAyahs.$inferInsert;
let rowsCache: Promise<Row[]> | null = null;

function buildRows() {
  rowsCache ??= (async () => {
    const rows: Row[] = [];
    for (const s of await getSurahs()) {
      const [ayahs, tafsir] = await Promise.all([getAyahs(s.n), getTafsir(s.n)]);
      for (const a of ayahs) {
        rows.push({
          key: `${s.n}:${a.n}`,
          surah: s.n,
          ayah: a.n,
          translation: a.tr,
          // блок тафсира индексируется на первом аяте группы
          tafsir: tafsir.find((g) => g.from === a.n)?.text ?? "",
          translit: `${normalizeTranslit(a.lat)} | ${normalizeTranslit(a.cyr)}`,
          arabic: normalizeArabic(a.imlai),
        });
      }
    }
    return rows;
  })();
  return rowsCache;
}

let seeding: Promise<void> | null = null;
function ensureSeeded() {
  seeding ??= (async () => {
    // на свежей базе без drizzle-kit push таблица создаётся здесь (определение совпадает с db/schema.ts)
    await db.execute(sql`CREATE TABLE IF NOT EXISTS search_ayahs (
      key text PRIMARY KEY, surah integer NOT NULL, ayah integer NOT NULL,
      translation text NOT NULL, tafsir text NOT NULL, translit text NOT NULL, arabic text NOT NULL)`);
    const [{ n }] = await db.select({ n: count() }).from(searchAyahs);
    if (n >= TOTAL_AYAHS) return;
    const rows = await buildRows();
    for (let i = 0; i < rows.length; i += 400) {
      await db.insert(searchAyahs).values(rows.slice(i, i + 400)).onConflictDoNothing();
    }
  })().catch((e) => {
    seeding = null;
    throw e;
  });
  return seeding;
}

const isArabic = (q: string) => /[\u0600-\u06FF]/.test(q);
const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

export async function search(query: string, scope: Scope, page: number): Promise<SearchResult> {
  const q = query.trim().slice(0, 100);
  const arabic = isArabic(q);
  const needle = arabic ? normalizeArabic(q) : q.toLowerCase();
  const translit = normalizeTranslit(q);
  if (needle.length < 2) return { hits: [], total: 0, engine: "memory" };
  const fields: Exclude<Scope, "all">[] = arabic ? ["arabic"] : scope === "all" ? ["translation", "translit", "tafsir"] : [scope];
  const term = (f: string) => (f === "translit" ? translit : needle);
  const offset = (page - 1) * PAGE_SIZE;

  const classify = (r: Row): SearchHit => ({
    key: r.key,
    surah: r.surah,
    ayah: r.ayah,
    field: fields.find((f) => f !== "arabic" && r[f].toLowerCase().includes(term(f))) ?? (arabic ? "arabic" : fields.includes("translation") ? "translation" : "tafsir"),
  });

  try {
    await ensureSeeded();
    const conditions = fields.map((f) => ilike(searchAyahs[f], `%${escapeLike(term(f))}%`));
    // морфологический поиск по-русски в дополнение к подстроке
    if (!arabic && (scope === "all" || scope === "translation" || scope === "tafsir")) {
      const column =
        scope === "translation"
          ? sql`to_tsvector('russian', ${searchAyahs.translation})`
          : scope === "tafsir"
            ? sql`to_tsvector('russian', ${searchAyahs.tafsir})`
            : sql`to_tsvector('russian', ${searchAyahs.translation} || ' ' || ${searchAyahs.tafsir})`;
      conditions.push(sql`${column} @@ plainto_tsquery('russian', ${q})`);
    }
    const where = or(...conditions)!;
    const [rows, [{ n }]] = await Promise.all([
      db.select().from(searchAyahs).where(where).orderBy(asc(searchAyahs.surah), asc(searchAyahs.ayah)).limit(PAGE_SIZE).offset(offset),
      db.select({ n: count() }).from(searchAyahs).where(where),
    ]);
    return { hits: rows.map(classify), total: n, engine: "postgres" };
  } catch (e) {
    console.error("search: postgres unavailable, using memory", e);
    const rows = (await buildRows()).filter((r) => fields.some((f) => r[f].toLowerCase().includes(term(f))));
    return { hits: rows.slice(offset, offset + PAGE_SIZE).map(classify), total: rows.length, engine: "memory" };
  }
}
