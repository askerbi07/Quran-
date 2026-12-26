/**
 * Prebuild для статического экспорта (output: "export").
 * 1. Копирует data/ в public/data/ (тексты, тафсир, мета страницы).
 * 2. Собирает public/data/search-index.json — зеркало строк buildRows() из бывшего src/lib/search.ts.
 * 3. Собирает public/downloads/{kuliev,saadi,translit,arabic}.json — зеркало бывшего /api/download/[kind]
 *    (весь Коран; фильтр ?surah= не воспроизводится, статика = полный Коран).
 */
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dataDir = path.join(root, "data");
const publicDir = path.join(root, "public");

/* Нормализаторы — точная копия src/lib/text.ts (иначе индекс разойдётся с поиском на клиенте). */
function normalizeArabic(s) {
  return s
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeTranslit(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[ӓ]/g, "а")
    .replace(/[ӥ]/g, "и")
    .replace(/[ӱ]/g, "у")
    .replace(/['`’ʼ~\-]/g, "")
    .replace(/ё/g, "е")
    .replace(/\s+/g, " ")
    .trim();
}

const readJson = (...parts) => readFile(path.join(dataDir, ...parts), "utf8").then((t) => JSON.parse(t));

async function main() {
  // 1) data -> public/data
  await cp(dataDir, path.join(publicDir, "data"), { recursive: true });
  await mkdir(path.join(publicDir, "downloads"), { recursive: true });

  const surahs = await readJson("surahs.json");
  const rows = [];
  const kuliev = [];
  const saadi = [];
  const translit = [];
  const arabic = [];

  for (const s of surahs) {
    const ayahs = await readJson("surah", `${s.n}.json`);
    let tafsir = [];
    try {
      tafsir = await readJson("tafsir", `${s.n}.json`);
    } catch {
      // сура без тафсира — допустимо
    }

    // поисковый индекс: блок тафсира индексируется на первом аяте группы
    for (const a of ayahs) {
      rows.push({
        key: `${s.n}:${a.n}`,
        surah: s.n,
        ayah: a.n,
        translation: a.tr,
        tafsir: tafsir.find((g) => g.from === a.n)?.text ?? "",
        translit: `${normalizeTranslit(a.lat)} | ${normalizeTranslit(a.cyr)}`,
        arabic: normalizeArabic(a.imlai),
      });
    }

    // архивы JSON (формат бывшего /api/download/[kind])
    saadi.push({ surah: s.n, name: s.ru, groups: tafsir });
    kuliev.push({
      surah: s.n,
      name: s.ru,
      ayahs: ayahs.map((a) => ({ key: `${s.n}:${a.n}`, text: a.tr, footnotes: a.fn ?? [] })),
    });
    translit.push({
      surah: s.n,
      name: s.ru,
      ayahs: ayahs.map((a) => ({ key: `${s.n}:${a.n}`, latin: a.lat, cyrillic: a.cyr })),
    });
    arabic.push({
      surah: s.n,
      name: s.ru,
      ayahs: ayahs.map((a) => ({ key: `${s.n}:${a.n}`, text: a.ar, page: a.page, juz: a.juz })),
    });
  }

  await writeFile(path.join(publicDir, "data", "search-index.json"), JSON.stringify(rows), "utf8");
  for (const [kind, data] of Object.entries({ kuliev, saadi, translit, arabic })) {
    await writeFile(path.join(publicDir, "downloads", `${kind}.json`), JSON.stringify(data), "utf8");
  }

  console.log(`prepare-public: ${rows.length} аятов в индексе, архивы: ${Object.keys({ kuliev, saadi, translit, arabic }).join(", ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
