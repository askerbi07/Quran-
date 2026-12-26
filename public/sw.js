/* Офлайн-кэш. Страницы .qvp/.qvl/.qtd дополнительно лежат в IndexedDB. */
const STATIC = "quran-static-v1";
const PAGES = "quran-pages";
const AUDIO = "quran-audio";
/* База экспорта: sw.js лежит в /Quran-/sw.js, значит и всё под /Quran-/ */
const BASE = new URL("./", self.location).pathname;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.add(BASE)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![STATIC, PAGES, AUDIO].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/* Safari и Chrome запрашивают аудио диапазонами — нарезаем их из полного файла в кэше. */
async function audioResponse(request) {
  const cached = await (await caches.open(AUDIO)).match(request.url);
  if (!cached) return fetch(request);
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.get("range") || "");
  if (!range) return cached;
  const buf = await cached.arrayBuffer();
  const start = Number(range[1]);
  const end = range[2] ? Number(range[2]) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Range": `bytes ${start}-${end}/${buf.byteLength}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

async function cacheFirst(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) (await caches.open(STATIC)).put(request, res.clone());
  return res;
}

async function networkFirst(request) {
  try {
    const res = await fetch(request);
    if (res.ok) (await caches.open(PAGES)).put(request, res.clone());
    return res;
  } catch (err) {
    const hit = (await caches.match(request)) || (request.mode === "navigate" && ((await caches.match(new URL(request.url).pathname)) || (await caches.match(BASE))));
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.pathname.endsWith(".mp3")) return e.respondWith(audioResponse(request));
  if (url.origin !== location.origin) return;
  const STATIC_DIRS = ["_next/static/", "engine/", "tajweed/", "fonts/", "mushaf/", "ornaments/"];
  if (STATIC_DIRS.some((p) => url.pathname.startsWith(BASE + p))) return e.respondWith(cacheFirst(request));
  e.respondWith(networkFirst(request));
});
