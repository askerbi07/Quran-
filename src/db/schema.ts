import { sql } from "drizzle-orm";
import { index, integer, pgTable, text } from "drizzle-orm/pg-core";

/** Поисковый индекс; наполняется из data/*.json при первом запросе. */
export const searchAyahs = pgTable(
  "search_ayahs",
  {
    key: text("key").primaryKey(),
    surah: integer("surah").notNull(),
    ayah: integer("ayah").notNull(),
    translation: text("translation").notNull(),
    tafsir: text("tafsir").notNull(),
    translit: text("translit").notNull(),
    arabic: text("arabic").notNull(),
  },
  (t) => [index("search_ayahs_fts").using("gin", sql`to_tsvector('russian', ${t.translation} || ' ' || ${t.tafsir})`)],
);
