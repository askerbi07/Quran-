"use client";

import { useCallback, useEffect, useState } from "react";
import { cachedBytes, cachedKeys, clearCache } from "@/lib/idb";
import { QVP_BASE, prefetchPage } from "@/lib/mushaf";
import { BASE } from "@/lib/base";
import { fetchSurahAudio } from "@/lib/audio";
import { useSettings } from "@/store/settings";
import type { Surah } from "@/types/quran";

async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) await fn(items[i++]);
    }),
  );
}

async function savedPages() {
  const keys = (await cachedKeys()).map(String);
  return new Set(keys.filter((k) => k.startsWith(QVP_BASE) && k.endsWith(".qvp")).map((k) => Number(k.slice(-7, -4))));
}

export default function Downloads({ juzPages, surahs }: { juzPages: number[][]; surahs: Surah[] }) {
  const reciter = useSettings((s) => s.reciter);
  const [progress, setProgress] = useState<{ label: string; done: number; total: number } | null>(null);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState<Set<number>>(new Set());
  const [surah, setSurah] = useState(1);

  const refresh = useCallback(() => savedPages().then(setSaved), []);
  useEffect(() => {
    void savedPages().then(setSaved);
  }, []);

  const run = async <T,>(label: string, items: T[], fn: (x: T) => Promise<void>) => {
    let done = 0;
    let failed = 0;
    setMessage("");
    setProgress({ label, done, total: items.length });
    await pool(items, 4, async (x) => {
      try {
        await fn(x);
      } catch {
        failed++;
      }
      setProgress({ label, done: ++done, total: items.length });
    });
    setProgress(null);
    setMessage(failed ? `${label}: не удалось загрузить ${failed} из ${items.length}` : `${label}: сохранено для офлайна`);
    await refresh();
  };

  const downloadPages = async (label: string, pages: number[]) => {
    await cachedBytes(`${BASE}/engine/qvp_ffi.wasm`);
    await cachedBytes(`${BASE}/tajweed/dar-al-maarifa.qtd`);
    const cache = await caches.open("quran-pages");
    await run(label, pages, async (p) => {
      await prefetchPage(p);
      await cache.add(`${BASE}/page/${p}`);
    });
  };

  const downloadSurah = async () => {
    let ayahs;
    try {
      ({ ayahs } = await fetchSurahAudio(reciter, surah));
    } catch {
      return setMessage("Аудио сейчас недоступно");
    }
    const [audio, pages] = await Promise.all([caches.open("quran-audio"), caches.open("quran-pages")]);
    await Promise.all([pages.add(`${BASE}/${surah}`), pages.add(`${BASE}/data/tafsir/${surah}.json`)]).catch(() => {});
    await run(`Сура ${surah}: аудио и текст`, ayahs, async (a) => {
      const r = await fetch(a.url);
      if (!r.ok) throw new Error();
      await audio.put(a.url, r);
    });
  };

  return (
    <div className="space-y-6">
      {(progress || message) && (
        <div className="card" role="status">
          {progress ? (
            <>
              <p className="text-sm font-semibold">
                {progress.label}: {progress.done}/{progress.total}
              </p>
              <progress className="w-full accent-emerald" value={progress.done} max={progress.total} />
            </>
          ) : (
            <p className="text-sm">{message}</p>
          )}
        </div>
      )}

      <section className="card space-y-3">
        <h2 className="font-semibold">Страницы мусхафа по джузам</h2>
        <p className="muted text-sm">Векторные страницы и слой таджвида сохраняются в IndexedDB. Весь мусхаф — 604 страницы.</p>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {juzPages.map((pages, i) => {
            const all = pages.every((p) => saved.has(p));
            return (
              <button key={i} disabled={!!progress} className={all ? "btn !px-0" : "btn-outline !px-0"} onClick={() => downloadPages(`Джуз ${i + 1}`, pages)} aria-label={`Скачать джуз ${i + 1}${all ? " (сохранён)" : ""}`}>
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="muted text-xs">Сохранено страниц: {saved.size} из 604</p>
        <button
          className="btn-outline"
          disabled={!!progress}
          onClick={async () => {
            await clearCache();
            await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
            setMessage("Офлайн-кэш очищен");
            await refresh();
          }}
        >
          Очистить кэш
        </button>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Сура с аудио</h2>
        <div className="flex flex-wrap gap-2">
          <select className="field flex-1" value={surah} onChange={(e) => setSurah(Number(e.target.value))} aria-label="Сура">
            {surahs.map((s) => (
              <option key={s.n} value={s.n}>
                {s.n}. {s.ru} ({s.ayahs})
              </option>
            ))}
          </select>
          <button className="btn" disabled={!!progress} onClick={downloadSurah}>
            Сохранить офлайн
          </button>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Архивы JSON</h2>
        <ul className="flex flex-wrap gap-2">
          {[
            ["kuliev", "Перевод Кулиева"],
            ["saadi", "Тафсир ас-Саади"],
            ["translit", "Транслитерация"],
            ["arabic", "Арабский текст"],
          ].map(([k, label]) => (
            <li key={k}>
              <a className="btn-outline" href={`${BASE}/downloads/${k}.json`} download>
                {label}
              </a>
            </li>
          ))}
        </ul>
        <p className="muted text-xs">Для личного некоммерческого использования; права на перевод и тафсир принадлежат их правообладателям.</p>
      </section>
    </div>
  );
}
