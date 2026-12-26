"use client";

import type { CanvasRenderer, QvpPage, QvpTajweed, ViewTransform } from "@quran.ws/engine";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { cachedBytes } from "@/lib/idb";
import { BASE } from "@/lib/base";
import { loadEngine, pageUrls, prefetchPage } from "@/lib/mushaf";
import { RULE_BY_ID, groupOfClass, ruleColor } from "@/lib/tajweed";
import { toArabicDigits } from "@/lib/text";
import { usePlayer } from "@/store/player";
import { useSettings } from "@/store/settings";
import type { TajweedGroup } from "@/types/quran";

interface Props {
  page: number;
  juz: number;
  surahs: { n: number; ar: string; ru: string; ayahs: number }[];
  ayahs: string[];
  qr: string;
  /** HTML-разметка тех же аятов: fallback и текст для скринридеров */
  children: React.ReactNode;
}

interface Loaded {
  page: QvpPage;
  tajweed: QvpTajweed;
  renderer: CanvasRenderer;
  letters: boolean;
}

export default function MushafPage({ page: pageNo, juz, surahs, ayahs, qr, children }: Props) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const loaded = useRef<Loaded | null>(null);
  const view = useRef<ViewTransform>({ scale: 1, offsetX: 0, offsetY: 0 });
  const styles = useRef<number[]>([]);
  const band = useRef<number | null>(null);
  const frame = useRef(0);
  const touch = useRef<number | null>(null);
  const [selected, setSelected] = useState<{ key: string; rule: TajweedGroup | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [dark, setDark] = useState(false);
  // статус привязан к конкретной загрузке: новая загрузка автоматически считается «loading»
  const [result, setResult] = useState<{ key: string; status: "ready" | "error" } | null>(null);

  const palette = useSettings((s) => s.palette);
  const tajweedOn = useSettings((s) => s.layers.tajweed);
  const hidden = useSettings((s) => s.hiddenRules);
  const heavy = useSettings((s) => s.heavyLetters);
  const loadKey = `${pageNo}:${heavy}:${attempt}`;
  const status = result?.key === loadKey ? result.status : "loading";
  const playSurah = usePlayer((s) => s.surah);
  const playAyah = usePlayer((s) => s.ayah);
  const playing = usePlayer((s) => s.playing);
  const word = usePlayer((s) => s.word);
  const currentKey = playSurah ? `${playSurah}:${playAyah}` : null;

  const draw = useCallback(() => {
    cancelAnimationFrame(frame.current);
    const step = (now: number) => {
      const l = loaded.current;
      if (!l) return;
      const moving = l.page.tick(now);
      l.renderer.draw(l.page, view.current, Number(canvas.current?.dataset.dpr ?? 2));
      if (moving) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, []);

  const resize = useCallback(() => {
    const l = loaded.current;
    const el = canvas.current;
    const holder = box.current;
    if (!l || !el || !holder) return;
    const width = holder.clientWidth;
    const height = Math.round((width * l.page.height) / l.page.width);
    // минимум 2 пикселя буфера на CSS-пиксель
    const dpr = Math.max(2, window.devicePixelRatio || 1);
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
    el.width = Math.round(width * dpr);
    el.height = Math.round(height * dpr);
    el.dataset.dpr = String(dpr);
    const layout = l.page.layout({ viewportW: width, viewportH: height });
    view.current = { scale: layout.fitScale, offsetX: layout.fitX, offsetY: layout.fitY };
    draw();
  }, [draw]);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.classList.contains("dark"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  // Ленивая загрузка: только текущая страница, соседние — в фоне
  useEffect(() => {
    let cancelled = false;
    let owned: { page?: QvpPage; tajweed?: QvpTajweed } = {};
    (async () => {
      const urls = pageUrls(pageNo);
      const scheme = heavy ? "dar-al-maarifa-tahfeez" : "dar-al-maarifa";
      const [{ engine, mod }, qvp, qvl, qtd] = await Promise.all([
        loadEngine(),
        cachedBytes(urls.qvp),
        cachedBytes(urls.qvl).catch(() => null),
        cachedBytes(`${BASE}/tajweed/${scheme}.qtd`),
      ]);
      if (cancelled || !canvas.current) return;
      const p = engine.loadPage(qvp);
      const letters = qvl ? p.attachLetters(qvl) : false;
      const tajweed = engine.loadTajweed(qtd);
      owned = { page: p, tajweed };
      loaded.current = { page: p, tajweed, renderer: new mod.CanvasRenderer(canvas.current), letters };
      styles.current = [];
      band.current = null;
      resize();
      setResult({ key: loadKey, status: "ready" });
      for (const n of [pageNo + 1, pageNo - 1]) if (n >= 1 && n <= 604) prefetchPage(n).catch(() => {});
    })().catch((e) => {
      console.error(e);
      if (!cancelled) setResult({ key: loadKey, status: "error" });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame.current);
      loaded.current = null;
      owned.page?.free();
      owned.tajweed?.free();
    };
  }, [pageNo, heavy, loadKey, resize]);

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(resize);
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [resize]);

  // Цвета: чернила по теме + правила таджвида из схемы .qtd
  useEffect(() => {
    const l = loaded.current;
    if (status !== "ready" || !l) return;
    l.page.setDefaultColor(dark ? "#ece6d6" : "#1f1c18");
    styles.current.forEach((h) => l.page.removeStyle(h));
    styles.current = [];
    if (tajweedOn) {
      l.tajweed.classes.forEach((c, i) => {
        const g = groupOfClass(c.id);
        if (!g || hidden.includes(g)) return;
        styles.current.push(l.page.styleTajweed(l.tajweed, { classIndex: i, color: ruleColor(g, palette, dark) }));
      });
    }
    draw();
  }, [status, palette, tajweedOn, hidden, dark, draw]);

  // Подсветка звучащего (или выбранного) аята и слова
  useEffect(() => {
    const l = loaded.current;
    if (status !== "ready" || !l) return;
    const key = currentKey && ayahs.includes(currentKey) ? currentKey : (selected?.key ?? null);
    if (band.current !== null) {
      l.page.removeHighlight(band.current);
      band.current = null;
    }
    const handles: number[] = [];
    if (key) {
      band.current = l.page.highlight(key, { mode: "band", band: dark ? "#d4a57438" : "#d4a57448", radius: 3, ms: 200 });
      if (word && key === currentKey) {
        const idx = l.page.findWord(playSurah!, playAyah, word);
        if (idx >= 0) handles.push(l.page.highlight(`${key}:${word}`, { mode: "band", band: "#0d5f4f40", radius: 3 }));
      }
    }
    draw();
    return () => {
      if (loaded.current === l) handles.forEach((h) => l.page.removeHighlight(h));
    };
  }, [status, currentKey, word, selected, ayahs, dark, playSurah, playAyah, draw]);

  // Воспроизведение суры само перелистывает страницу
  const wasHere = useRef(false);
  useEffect(() => {
    if (!currentKey) return;
    if (ayahs.includes(currentKey)) wasHere.current = true;
    else if (playing && wasHere.current && pageNo < 604) {
      wasHere.current = false;
      router.push(`/page/${pageNo + 1}`);
    }
  }, [currentKey, playing, ayahs, pageNo, router]);

  const go = useCallback(
    (n: number) => {
      if (n >= 1 && n <= 604) router.push(`/page/${n}`);
    },
    [router],
  );

  useEffect(() => {
    // стрелки как у кнопок: влево — предыдущая страница, вправо — следующая
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,select,textarea")) return;
      if (e.key === "ArrowLeft") go(pageNo - 1);
      if (e.key === "ArrowRight") go(pageNo + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pageNo, go]);

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const l = loaded.current;
    if (!l) return;
    const { offsetX, offsetY } = e.nativeEvent;
    const pt = l.page.viewToLayout(view.current, offsetX, offsetY);
    const hit = l.page.hitTestView(pt.x, pt.y);
    if (!hit || hit.word < 0 || !hit.ayahKey) return setSelected(null);
    let rule: TajweedGroup | null = null;
    const letter = l.letters ? l.page.hitTestLetterView(pt.x, pt.y) : null;
    if (letter) {
      const cls = l.page.tajweedClassAt(l.tajweed, letter.word, letter.at);
      if (cls !== null) rule = groupOfClass(l.tajweed.classes[cls].id);
    }
    setSelected({ key: hit.ayahKey, rule });
  };

  const sel = selected && { ...selected, surah: surahs.find((s) => s.n === Number(selected.key.split(":")[0])), ayah: Number(selected.key.split(":")[1]) };

  return (
    <div
      className="space-y-3"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? 0);
        if (touch.current !== null && Math.abs(dx) > 70) go(pageNo + (dx > 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      <div className="mushaf-frame">
        <div className="mushaf-inner">
          <header className="mushaf-head" dir="rtl" lang="ar">
            <span>{surahs.map((s) => `سورة ${s.ar}`).join(" · ")}</span>
            <span>الجزء {toArabicDigits(juz)}</span>
          </header>

          <div ref={box} className="relative w-full">
            <canvas
              ref={canvas}
              onClick={onClick}
              role="img"
              aria-label={`Страница мусхафа ${pageNo} с цветным таджвидом. Нажмите на слово, чтобы выбрать аят.`}
              className={`mx-auto block max-w-full cursor-pointer ${status === "ready" ? "fade-in" : "hidden"}`}
            />
            {status === "loading" && (
              <div className="grid aspect-[345/550] place-items-center" role="status">
                <span className="muted animate-pulse">Загружается страница {pageNo}…</span>
              </div>
            )}
          </div>

          {status === "error" && (
            <div role="alert" className="mb-3 rounded-lg bg-gold/15 p-3 text-sm">
              Векторная страница недоступна — показан текстовый вариант с таджвидом.{" "}
              <button className="font-semibold underline" onClick={() => setAttempt((a) => a + 1)}>
                Повторить
              </button>
            </div>
          )}
          <div className={status === "error" ? "block" : "sr-only"}>{children}</div>

          <footer className="flex items-center justify-between gap-2 pt-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`QR-код страницы ${pageNo}`} width={52} height={52} className="rounded bg-white p-0.5" />
            <div className="page-medallion" aria-label={`Страница ${pageNo}`}>
              <span lang="ar">{toArabicDigits(pageNo)}</span>
              <small>{pageNo}</small>
            </div>
            <span className="w-[52px] text-right text-[10px] leading-tight text-gold-strong">Хафс · Мадина</span>
          </footer>
        </div>
      </div>

      {sel && (
        <div className="card fade-in flex flex-wrap items-center gap-2" aria-live="polite">
          <strong>
            {sel.surah?.ru}, {sel.key}
          </strong>
          {sel.rule && (
            <span className="flex items-center gap-1.5 text-sm">
              <span className="size-3 rounded-full" style={{ background: `var(--tj-${sel.rule})` }} />
              {RULE_BY_ID[sel.rule].title}
            </span>
          )}
          <span className="ml-auto flex gap-2">
            <button className="btn" onClick={() => usePlayer.getState().playAyah(sel.surah!.n, sel.ayah, sel.surah!.ayahs)}>
              Слушать
            </button>
            <Link className="btn-outline" href={`/${sel.key}`}>
              Перевод и тафсир
            </Link>
          </span>
        </div>
      )}

      <nav className="flex items-center justify-between gap-2" aria-label="Листание страниц">
        <button className="btn-outline" disabled={pageNo <= 1} onClick={() => go(pageNo - 1)}>
          ← Пред.
        </button>
        <form
          dir="ltr"
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            go(Number(new FormData(e.currentTarget).get("p")));
          }}
        >
          <input key={pageNo} name="p" type="number" min={1} max={604} defaultValue={pageNo} className="field w-20 text-center" aria-label="Номер страницы" />
          <span className="muted text-sm">/ 604</span>
        </form>
        <button className="btn-outline" disabled={pageNo >= 604} onClick={() => go(pageNo + 1)}>
          След. →
        </button>
      </nav>

      <button
        className="btn w-full"
        onClick={() => {
          const [s, a] = ayahs[0].split(":").map(Number);
          usePlayer.getState().playSurah(s, surahs.find((x) => x.n === s)!.ayahs, a);
        }}
      >
        Слушать с этой страницы
      </button>
    </div>
  );
}
