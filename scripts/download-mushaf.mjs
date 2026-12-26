// Зеркало векторных страниц мусхафа: 604 .qvp + 604 .qvl с CDN в public/mushaf/.
// Нужно для локальных сборок с NEXT_PUBLIC_QVP_BASE=/mushaf (см. .env.production).
// На GitHub Actions .env.production не попадает, поэтому там используется
// встроенный CDN-адрес по умолчанию (https://cdn.quran.ws/qvp/v0.8.0).
//
// CDN сбрасывает длинные соединения после ~20 KB (обычные GET зависают),
// поэтому файлы качаются чанками Range по 10 KB (проверенный лимит) —
// тот же приём, что в scripts/download-qvp.mjs соседнего проекта.
// RESUMABLE: полностью существующие файлы пропускаются.
// Запуск: node scripts/download-mushaf.mjs
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "mushaf");
const CDN = "https://cdn.quran.ws/qvp/v0.8.0";
const PAGES = 604;
const CONCURRENCY = 10;
const CHUNK = 10_000;

mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function probeTotal(url) {
  let lastErr;
  for (let i = 1; i <= 5; i++) {
    try {
      const res = await fetch(url, {
        headers: { Range: "bytes=0-0" },
        signal: AbortSignal.timeout(15_000),
      });
      if (res.status !== 206) throw new Error(`probe HTTP ${res.status}`);
      const total = Number(/\/(\d+)$/.exec(res.headers.get("Content-Range") ?? "")?.[1]);
      await res.arrayBuffer();
      if (!total) throw new Error("no total in Content-Range");
      return total;
    } catch (e) {
      lastErr = e;
      await sleep(500 * i);
    }
  }
  throw lastErr;
}

async function fetchChunk(url, start, end) {
  let lastErr;
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { Range: `bytes=${start}-${end}` },
        signal: AbortSignal.timeout(8_000),
      });
      if (res.status !== 206) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length !== end - start + 1) throw new Error(`got ${buf.length}, expected ${end - start + 1}`);
      return buf;
    } catch (e) {
      lastErr = e;
      await sleep(Math.min(2_000 * attempt, 10_000));
    }
  }
  throw lastErr;
}

async function downloadFile(url, dest) {
  const total = await probeTotal(url);
  const parts = [];
  for (let start = 0; start < total; start += CHUNK) {
    const end = Math.min(start + CHUNK - 1, total - 1);
    parts.push(await fetchChunk(url, start, end));
  }
  const buf = Buffer.concat(parts);
  if (buf.length !== total) throw new Error(`size mismatch: ${buf.length} != ${total}`);
  writeFileSync(dest, buf);
}

const todo = [];
for (let p = 1; p <= PAGES; p++) {
  const name = String(p).padStart(3, "0");
  for (const ext of ["qvp", "qvl"]) {
    const dest = join(outDir, `${name}.${ext}`);
    if (!existsSync(dest)) todo.push({ url: `${CDN}/${name}.${ext}`, dest });
  }
}

if (todo.length === 0) {
  console.log("Все файлы уже на месте — зеркало полное.");
  process.exit(0);
}

console.log(`Скачиваю ${todo.length} файлов (параллельно ${CONCURRENCY})...`);

let cursor = 0;
let done = 0;
let failed = 0;
const started = Date.now();

const workers = Array.from({ length: CONCURRENCY }, async () => {
  while (cursor < todo.length) {
    const t = todo[cursor++];
    try {
      await downloadFile(t.url, t.dest);
      done++;
      if (done % 50 === 0) {
        console.log(`... ${done}/${todo.length} (${Math.round((Date.now() - started) / 1000)}s)`);
      }
    } catch (e) {
      failed++;
      console.error(`FAIL ${t.url}: ${e.message}`);
    }
  }
});

await Promise.all(workers);

if (failed > 0) {
  console.error(`Готово с ошибками: скачано ${done}, ошибок ${failed}. Повторите запуск — существующие файлы пропускаются.`);
  process.exit(1);
}
console.log(`Готово: ${done} файлов в public/mushaf за ${Math.round((Date.now() - started) / 1000)}s`);