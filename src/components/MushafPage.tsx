"use client";

import type { CanvasRenderer, LayoutResult, LayoutSpec, QvpPage, QvpTajweed, ViewTransform } from "@quran.ws/engine";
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
  // Зум мусхафа: zoom > 1 — reflow движка (строки перекладываются заново под увеличенный
  // размер чернил), zoom ≤ 1 — визуальное масштабирование печатной раскладки;
  // панорамирование — когда контент не помещается во вьюпорт
  const zoom = useRef(1);
  const reflowed = useRef(false);
  const fit = useRef<LayoutResult | null>(null);
  const spec = useRef<LayoutSpec | null>(null);
  const maxZoom = useRef(4);
  const size = useRef({ w: 0, h: 0 });
  const pan = useRef({ x: 0, y: 0 });
  const panStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const panMoved = useRef(false);
  const [zoomPct, setZoomPct] = useState(100);
  const [maxZoomPct, setMaxZoomPct] = useState(400);
  const [selected, setSelected] = useState<{ key: string; rule: TajweedGroup | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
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

  // Вид = преобразование раскладки × множитель зума + панорамирование;
  // hit-тесты (viewToLayout) работают автоматически, т.к. используют тот же view.
  // У reflow fitScale = 1: контент шире не становится, но выше — его прокручивают панорамированием
  const applyView = useCallback(() => {
    const f = fit.current;
    if (!f) return;
    const scale = reflowed.current ? f.fitScale : f.fitScale * zoom.current;
    const cw = f.contentW * scale;
    const ch = f.contentH * scale;
    const { w, h } = size.current;
    // панорамирование только когда контент не помещается; иначе контент отцентрован, пан = 0
    const clampAxis = (p: number, fitOff: number, content: number, viewSize: number) => {
      if (content <= viewSize) return 0;
      return Math.min(-fitOff, Math.max(viewSize - content - fitOff, p));
    };
    pan.current = {
      x: clampAxis(pan.current.x, f.fitX, cw, w),
      y: clampAxis(pan.current.y, f.fitY, ch, h),
    };
    view.current = { scale, offsetX: f.fitX + pan.current.x, offsetY: f.fitY + pan.current.y };
    draw();
  }, [draw]);

  // Пересчёт раскладки под текущий зум: z > 1 — reflow (движок заново перекладывает строки
  // при увеличенном размере чернил), иначе — печатная раскладка
  const relayout = useCallback(() => {
    const l = loaded.current;
    const s = spec.current;
    if (!l || !s) return;
    if (zoom.current > 1.02) {
      fit.current = l.page.layout({ ...s, reflow: { zoom: zoom.current } });
      reflowed.current = true;
    } else {
      fit.current = l.page.layout(s);
      reflowed.current = false;
    }
  }, []);

  // factor > 1 — увеличить; (cx, cy) — якорь в CSS-пикселях относительно box (по умолчанию центр).
  // При reflow строки перекладываются заново, точка под якорем остаётся под курсором
  const zoomAt = useCallback(
    (factor: number, cx?: number, cy?: number) => {
      const l = loaded.current;
      if (!l || !fit.current) return;
      const hi = Math.min(4, Math.max(1.05, maxZoom.current));
      const next = Math.min(hi, Math.max(0.6, zoom.current * factor));
      if (Math.abs(next - zoom.current) < 1e-4) return;
      // точка раскладки под якорем до перекладки
      const ax = cx ?? size.current.w / 2;
      const ay = cy ?? size.current.h / 2;
      const v0 = view.current;
      const lx = (ax - v0.offsetX) / (v0.scale || 1);
      const ly = (ay - v0.offsetY) / (v0.scale || 1);
      zoom.current = next;
      setZoomPct(Math.round(next * 100));
      relayout();
      const f = fit.current;
      const s1 = reflowed.current ? f.fitScale : f.fitScale * zoom.current;
      pan.current = { x: ax - s1 * lx - f.fitX, y: ay - s1 * ly - f.fitY };
      applyView();
    },
    [applyView, relayout],
  );

  const resetZoom = useCallback(() => {
    zoom.current = 1;
    pan.current = { x: 0, y: 0 };
    setZoomPct(100);
    relayout();
    applyView();
  }, [applyView, relayout]);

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
    spec.current = { viewportW: width, viewportH: height };
    size.current = { w: width, h: height };
    // предел reflow: наибольший зум, при котором все слова страницы ещё помещаются в строку
    try {
      const mz = l.page.reflowMaxZoom(spec.current);
      maxZoom.current = Number.isFinite(mz) && mz >= 1 ? mz : 4;
    } catch {
      maxZoom.current = 4;
    }
    setMaxZoomPct(Math.round(Math.min(4, maxZoom.current) * 100));
    relayout();
    applyView();
  }, [applyView, relayout]);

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
      fit.current = null;
      spec.current = null;
      reflowed.current = false;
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

  // Ctrl/⌘ + колесо (и пинч трекпадом) — зум к курсору; listener непассивный, чтобы preventDefault сработал
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.002), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // Цвета: панель мусхафа тёмная в обеих темах сайта; правила таджвида из схемы .qtd
  useEffect(() => {
    const l = loaded.current;
    if (status !== "ready" || !l) return;
    l.page.setDefaultColor("#ece6d6");
    styles.current.forEach((h) => l.page.removeStyle(h));
    styles.current = [];
    if (tajweedOn) {
      l.tajweed.classes.forEach((c, i) => {
        const g = groupOfClass(c.id);
        if (!g || hidden.includes(g)) return;
        styles.current.push(l.page.styleTajweed(l.tajweed, { classIndex: i, color: ruleColor(g, palette, true) }));
      });
    }
    draw();
  }, [status, palette, tajweedOn, hidden, draw]);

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
      band.current = l.page.highlight(key, { mode: "band", band: "#d4a57438", radius: 3, ms: 200 });
      if (word && key === currentKey) {
        const idx = l.page.findWord(playSurah!, playAyah, word);
        if (idx >= 0) handles.push(l.page.highlight(`${key}:${word}`, { mode: "band", band: "#0d5f4f40", radius: 3 }));
      }
    }
    draw();
    return () => {
      if (loaded.current === l) handles.forEach((h) => l.page.removeHighlight(h));
    };
  }, [status, currentKey, word, selected, ayahs, playSurah, playAyah, draw]);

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
    // стрелки как у кнопок: влево — предыдущая страница, вправо — следующая;
    // "+"/"-" — зум, "0" — сброс кfit
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,select,textarea")) return;
      if (e.key === "ArrowLeft") go(pageNo - 1);
      if (e.key === "ArrowRight") go(pageNo + 1);
      if (e.key === "+" || e.key === "=") zoomAt(1.25);
      if (e.key === "-" || e.key === "_") zoomAt(0.8);
      if (e.key === "0") resetZoom();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pageNo, go, zoomAt, resetZoom]);

  // Панорамирование перетаскиванием при зуме; panMoved гасит выделение аята после драга
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    panStart.current = { x: e.clientX, y: e.clientY, ox: pan.current.x, oy: pan.current.y };
    panMoved.current = false;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture не обязателен */
    }
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = panStart.current;
    if (!s || zoom.current <= 1.01) return; // в режиме «вписать» не панорамируем
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!panMoved.current && Math.hypot(dx, dy) < 5) return;
    panMoved.current = true;
    pan.current = { x: s.ox + dx, y: s.oy + dy };
    applyView();
  };
  const onPointerEnd = () => {
    panStart.current = null;
  };

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const l = loaded.current;
    if (!l) return;
    if (panMoved.current) {
      panMoved.current = false;
      return;
    }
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
        if (panMoved.current) {
          touch.current = null;
          return; // был драг-пан при зуме — это не листание
        }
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

          <div className="mb-2 flex items-center justify-center gap-2" role="group" aria-label="Масштаб мусхафа">
            <button
              type="button"
              className="btn-outline min-h-9 px-3 text-lg leading-none"
              aria-label="Уменьшить текст"
              disabled={zoomPct <= 60}
              onClick={() => zoomAt(0.8)}
            >
              −
            </button>
            <span className="min-w-[3.5rem] text-center text-sm font-semibold text-gold-strong" aria-live="polite">
              {zoomPct}%
            </span>
            <button
              type="button"
              className="btn-outline min-h-9 px-3 text-lg leading-none"
              aria-label="Увеличить текст"
              disabled={zoomPct >= maxZoomPct}
              onClick={() => zoomAt(1.25)}
            >
              +
            </button>
            <button type="button" className="btn-outline min-h-9 px-3" disabled={zoomPct === 100} onClick={resetZoom}>
              Вписать
            </button>
          </div>

          <div
            ref={box}
            className="relative w-full"
            style={{ touchAction: zoomPct > 100 ? "none" : "auto" }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
          >
            <canvas
              ref={canvas}
              onClick={onClick}
              role="img"
              aria-label={`Страница мусхафа ${pageNo} с цветным таджвидом. Нажмите на слово, чтобы выбрать аят.`}
              className={`mx-auto block max-w-full ${zoomPct > 100 ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"} ${status === "ready" ? "fade-in" : "hidden"}`}
            />
            {status === "loading" && (
              <div className="grid aspect-[345/550] place-items-center" role="status">
                <span className="muted animate-pulse">Загружается страница {pageNo}…</span>
              </div>
            )}
          </div>

          {status === "error" && (
            <div role="alert" className="mb-3 rounded-lg bg-tint p-3 text-sm">
              Векторная страница недоступна — показан текстовый вариант с таджвидом.{" "}
              <button className="min-h-11 font-semibold underline" onClick={() => setAttempt((a) => a + 1)}>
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
        <div className="card tj-dark fade-in flex flex-wrap items-center gap-2" aria-live="polite">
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

      <nav className="flex items-center justify-between gap-2 [&>button]:shrink-0 [&>button]:whitespace-nowrap max-sm:[&>button]:px-4" aria-label="Листание страниц">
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
          <input key={pageNo} name="p" type="number" min={1} max={604} defaultValue={pageNo} className="field w-[4.5rem] !px-2 text-center" aria-label="Номер страницы" />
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
