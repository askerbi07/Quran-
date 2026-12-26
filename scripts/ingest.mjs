#!/usr/bin/env node
/**
 * Наполнение данными. Запуск: node scripts/ingest.mjs
 *   --pages=all | --pages=1-20   дополнительно зеркалировать .qvp/.qvl в public/mushaf
 *
 * Результат (коммитится в репозиторий, сайт не зависит от внешних API для текста):
 *   data/surahs.json, data/pages.json, data/surah/N.json, data/tafsir/N.json
 *   public/tajweed/*.qtd, public/engine/qvp_ffi.wasm, public/fonts/UthmanicHafs.ttf
 */
import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { Mushaf } from "@quran.ws/text";
import { bridgeJoins, decodeDraws } from "@quran.ws/tajweed";
import { RU_MEANINGS, RU_NAMES } from "./ru-names.mjs";

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const out = (...p) => path.join(ROOT, ...p);

// Контент Quran Foundation намеренно не используется: их Developer Terms запрещают
// включать его в сборку и хранить дольше недели.
const SAADI = "https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ru-tafseer-al-saddi"; // экспорт QUL (Tarteel)
const FAWAZ = "https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions";
const CLOUD = "https://api.alquran.cloud/v1";
export const QVP_VERSION = "v0.8.0";
export const QTD_VERSION = "v0.3.0";

async function get(url, type = "json", tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return type === "json" ? await res.json() : Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 800 * i));
    }
  }
}

async function write(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, typeof data === "string" || Buffer.isBuffer(data) ? data : JSON.stringify(data));
}

/** Группа легенды по id класса схемы. */
function groupOf(id) {
  if (id === "madd-lazim") return "m6";
  if (id === "madd-wajib") return "m45";
  if (id === "madd-jaiz") return "m246";
  if (id.startsWith("madd-2")) return "m2";
  if (id.startsWith("ghunnah")) return "gh";
  if (id.startsWith("silent") || id.startsWith("idgham") || id === "iqlab") return "sl";
  if (id === "qalqalah") return "qq";
  if (id.includes("tafkheem")) return "tf";
  throw new Error(`unknown tajweed class ${id}`);
}

/**
 * Слово → массив прогонов: "текст", [группа, "текст"] или [группа, "текст", 1].
 * Огласовки никогда не отделяются от буквы-основы: браузер красит знак цветом основы,
 * а при разрыве знак искажается или пропадает. Если схема красит только знак
 * (кинжальный алиф), прогон помечается флагом 1 и подчёркивается цветом правила.
 */
function runs(word, draws, classes) {
  const cps = Array.from(word);
  const clusters = [];
  cps.forEach((ch, i) => {
    if (i && /\p{M}/u.test(ch)) clusters.at(-1).text += ch;
    else clusters.push({ start: i, text: ch });
  });
  const style = clusters.map((c) => {
    const end = c.start + Array.from(c.text).length - 1;
    let letter = "";
    let mark = "";
    for (const d of draws) {
      if (d.last < c.start || d.first > end) continue;
      const g = groupOf(classes[d.classIndex].id);
      if (!d.marksOnly && d.first <= c.start) letter = g;
      else mark = g;
    }
    return letter || (mark ? `${mark}*` : "");
  });
  const chunks = [];
  const groups = [];
  clusters.forEach((c, i) => {
    if (i && style[i] === groups.at(-1)) chunks[chunks.length - 1] += c.text;
    else {
      chunks.push(c.text);
      groups.push(style[i]);
    }
  });
  const res = bridgeJoins(chunks).map((t, i) => {
    const g = groups[i];
    if (!g) return t;
    return g.endsWith("*") ? [g.slice(0, -1), t, 1] : [g, t];
  });
  // контроль целостности: разметка не меняет ни одного знака текста
  const joined = res.map((r) => (typeof r === "string" ? r : r[1])).join("").replaceAll("\u200d", "");
  if (joined !== word.replaceAll("\u200d", "")) throw new Error(`текст изменён: ${word}`);
  return res;
}

/** ru.transliteration содержит лишние пробелы внутри слов; новое слово всегда с прописной. */
function cleanCyr(s) {
  const tokens = s.replace(/\r|\n/g, "").trim().split(/\s+/);
  let res = "";
  for (const t of tokens) {
    const first = t.replace(/^['`’ʼ~]+/, "")[0] ?? "";
    const startsWord = !res || (first && first !== first.toLowerCase() && first === first.toUpperCase()) || /^[ۚۖۗۛۘۙۜ۩]/.test(t);
    res += (res && startsWord ? " " : "") + t;
  }
  return res.replace(/[ۚۖۗۛۘۙۜ۩~]/g, "").replace(/-\s+/g, "-").replace(/\s+/g, " ").trim();
}

const clean = (t) => t.replace(/\r/g, "").replace(/<[^>]+>/g, "").replace(/\n{2,}/g, "\n").trim();

/**
 * Открытые выгрузки Кулиева идут без сносок. Если у вас есть лицензированный набор, положите
 * scripts/input/kuliev-footnotes.json: { "2:2": { "text": "…[[1]]", "notes": ["…"] } }
 */
async function loadFootnotes() {
  try {
    return JSON.parse(await fs.readFile(out("scripts/input/kuliev-footnotes.json"), "utf8"));
  } catch {
    return {};
  }
}

async function main() {
  console.log("→ Базовые наборы данных");
  const mushaf = await Mushaf.hafs();
  const qtdPath = require.resolve("@quran.ws/tajweed-schemes/draws/dar-al-maarifa");
  const draws = decodeDraws(new Uint8Array(await fs.readFile(qtdPath)));
  const classes = draws.header.classes;

  const lat = (await get(`${FAWAZ}/ara-quranphoneticst-la.min.json`)).quran;
  const cyr = (await get(`${CLOUD}/quran/ru.transliteration`)).data.surahs;
  const arabicMeta = (await get(`${CLOUD}/quran/quran-uthmani`)).data.surahs; // хизбы и тип суры
  const kuliev = await get(`${CLOUD}/quran/ru.kuliev`)
    .then((r) => r.data.surahs.flatMap((s) => s.ayahs.map((a) => ({ chapter: s.number, verse: a.numberInSurah, text: a.text }))))
    .catch(async () => (await get(`${FAWAZ}/rus-elmirkuliev.min.json`)).quran);
  const byKey = (rows) => new Map(rows.map((r) => [`${r.chapter}:${r.verse}`, r.text]));
  const latMap = byKey(lat);
  const kulievMap = byKey(kuliev);
  const extraNotes = await loadFootnotes();

  const surahs = [];
  const pages = new Map();
  let footnoteCount = 0;
  let previousLast = "";

  for (let s = 1; s <= 114; s++) {
    const info = mushaf.surah(s);
    const saadiRaw = await get(`${SAADI}/${s}.json`);
    const saadi = Array.isArray(saadiRaw) ? saadiRaw : saadiRaw.ayahs;
    const ayahs = [];

    for (let a = 1; a <= info.ayahCount; a++) {
      const key = `${s}:${a}`;
      const ay = mushaf.ayah(s, a);
      const plain = ay.text.split(" ");
      const printed = ay.render({ marks: true }).split(/\s+/).filter((t) => t !== "۞" && t !== "۩");
      const ayahDraws = draws.ayah(s, a);
      const words = plain.map((w, i) => {
        const r = runs(w, ayahDraws.filter((d) => d.word === i + 1), classes);
        const p = printed[i] ?? w;
        // знаки вакфа/саджда не окрашиваются — добавляются отдельным прогоном
        const tail = p.startsWith(w) ? p.slice(w.length) : "";
        return tail ? [...r, tail] : r;
      });

      const extra = extraNotes[key];
      const notes = (extra?.notes ?? []).map((text, i) => ({ id: `${key}-${i + 1}`, text }));
      const tr = { text: extra?.text ?? kulievMap.get(key).trim(), notes };
      footnoteCount += notes.length;
      const page = ay.page.number;
      const juz = ay.juz.number;

      ayahs.push({
        n: a,
        page,
        juz,
        hizb: Math.ceil(arabicMeta[s - 1].ayahs[a - 1].hizbQuarter / 4),
        ar: ay.text,
        imlai: [ay.rasm_imlai].flat().join(" "),
        w: words,
        lat: (latMap.get(key) ?? "").trim(),
        cyr: cleanCyr(cyr[s - 1].ayahs[a - 1].text),
        tr: tr.text,
        ...(tr.notes.length ? { fn: tr.notes } : {}),
      });

      if (!pages.has(page)) pages.set(page, { p: page, juz, ayahs: [] });
      pages.get(page).ayahs.push(key);
    }

    // Группировка тафсира (group_ayah_key): соседние аяты с одинаковым текстом — один блок.
    const texts = new Map(saadi.map((t) => [Number(t.ayah), clean(t.text ?? "")]));
    // дефект выгрузки: первые аяты суры могут повторять комментарий к концу предыдущей (103:1–2)
    for (let a = 1; a <= info.ayahCount && texts.get(a) && texts.get(a) === previousLast; a++) texts.set(a, "");
    const groups = [];
    let pendingFrom = null;
    for (let a = 1; a <= info.ayahCount; a++) {
      const text = texts.get(a) ?? "";
      const last = groups.at(-1);
      if (text && last?.text === text) last.to = a;
      else if (text) {
        groups.push({ group: `${s}:${pendingFrom ?? a}`, from: pendingFrom ?? a, to: a, text });
        pendingFrom = null;
      } else if (last) last.to = a;
      else pendingFrom ??= a;
    }
    previousLast = groups.at(-1)?.text ?? "";

    await write(out("data/surah", `${s}.json`), ayahs);
    await write(out("data/tafsir", `${s}.json`), groups);
    surahs.push({
      n: s,
      ar: info.nameAr,
      ru: RU_NAMES[s - 1],
      meaning: RU_MEANINGS[s - 1],
      ayahs: info.ayahCount,
      type: arabicMeta[s - 1].revelationType === "Meccan" ? "meccan" : "medinan",
      page: ayahs[0].page,
      juz: ayahs[0].juz,
      basmala: s !== 1 && s !== 9,
    });
    process.stdout.write(`${s} `);
  }

  await write(out("data/surahs.json"), surahs);
  await write(out("data/pages.json"), [...pages.values()].sort((a, b) => a.p - b.p));

  console.log(`\n→ Ассеты (сносок Кулиева найдено: ${footnoteCount})`);
  for (const scheme of ["dar-al-maarifa", "dar-al-maarifa-tahfeez"]) {
    await write(out("public/tajweed", `${scheme}.qtd`), await fs.readFile(require.resolve(`@quran.ws/tajweed-schemes/draws/${scheme}`)));
  }
  const engineDir = path.dirname(require.resolve("@quran.ws/engine/package.json"));
  await write(out("public/engine/qvp_ffi.wasm"), await fs.readFile(path.join(engineDir, "web/qvp_ffi.wasm")));
  const textDir = out("node_modules/@quran.ws/text/data");
  await write(out("public/fonts/UthmanicHafs.ttf"), await fs.readFile(path.join(textDir, "UthmanicHafs-v-3.0.ttf")));

  const range = process.argv.find((a) => a.startsWith("--pages="))?.slice(8);
  if (range) {
    const [from, to] = range === "all" ? [1, 604] : range.split("-").map(Number);
    for (let p = from; p <= (to ?? from); p++) {
      const name = String(p).padStart(3, "0");
      for (const ext of ["qvp", "qvl"]) {
        await write(out("public/mushaf", `${name}.${ext}`), await get(`https://cdn.quran.ws/qvp/${QVP_VERSION}/${name}.${ext}`, "bin"));
      }
    }
    console.log(`Страницы ${from}-${to ?? from} сохранены. Задайте NEXT_PUBLIC_QVP_BASE=/mushaf`);
  }
  console.log("✓ Готово");
}

await main();
