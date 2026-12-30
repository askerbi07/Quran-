"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { RECITERS, everyayahUrl, reciterById } from "@/lib/reciters";
import { fetchSurahAudio } from "@/lib/audio";
import { usePlayer } from "@/store/player";
import { useSettings } from "@/store/settings";
import { Icon } from "./Icon";

export function useSurahAudio(reciter: string, surah: number | null) {
  return useQuery({
    queryKey: ["audio", reciter, surah],
    enabled: surah !== null,
    queryFn: async () => fetchSurahAudio(reciter, surah!),
  });
}

export default function AudioPlayer() {
  const p = usePlayer();
  const reciter = useSettings((s) => s.reciter);
  const setSettings = useSettings((s) => s.set);
  const { data, isError } = useSurahAudio(reciter, p.surah);
  const audio = useRef<HTMLAudioElement>(null);
  // Токен последнего запуска play(): отклонённые промисы старых src не должны глушить новый трек
  const playToken = useRef(0);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState<number | null>(null);

  const info = p.surah ? data?.ayahs[p.ayah - 1] : undefined;
  const src =
    p.surah === null ? null : (info?.url ?? (isError ? everyayahUrl(reciterById(reciter), p.surah, p.ayah) : null));

  // Загрузка нового аята
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    if (!src) {
      el.pause();
      return;
    }
    // Останавливаем старый запрос до смены src: его play()-промис больше не должен мешать новому
    el.pause();
    el.src = src;
    const token = ++playToken.current;
    if (usePlayer.getState().playing)
      el.play().catch((err) => {
        // Устаревший промис (token сменился) или отмена из-за смены src — игнорируем
        if (playToken.current !== token || err?.name === "AbortError") return;
        usePlayer.getState().setPlaying(false);
      });
  }, [src, p.nonce]);

  useEffect(() => {
    const el = audio.current;
    if (!el || !el.src || p.surah === null) return;
    if (p.playing && el.paused) {
      const token = playToken.current;
      el.play().catch((err) => {
        if (playToken.current !== token || err?.name === "AbortError") return;
        usePlayer.getState().setPlaying(false);
      });
    }
    if (!p.playing) el.pause();
  }, [p.playing, p.surah]);

  // Пословная синхронизация
  useEffect(() => {
    if (!p.playing || !info?.segments.length) return;
    let frame = 0;
    const tick = () => {
      const ms = (audio.current?.currentTime ?? 0) * 1000;
      const seg = info.segments.find(([, from, to]) => ms >= from && ms < to);
      if (seg) usePlayer.getState().setWord(seg[0]);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [p.playing, info]);

  // Следим за текущим аятом
  useEffect(() => {
    if (p.surah === null) return;
    document.getElementById(`ayah-${p.surah}-${p.ayah}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [p.surah, p.ayah]);

  const onError = () => {
    const el = audio.current;
    if (!el || p.surah === null) return;
    const fallback = info?.fallback ?? everyayahUrl(reciterById(reciter), p.surah, p.ayah);
    if (el.src !== fallback) {
      // Переключение на фолбэк: гасим старый src и запускаем новый play() со свежим токеном
      el.pause();
      const token = ++playToken.current;
      el.src = fallback;
      el.play().catch((err) => {
        if (playToken.current !== token || err?.name === "AbortError") return;
        p.setPlaying(false);
      });
    } else {
      p.setPlaying(false);
      setFailed(p.nonce);
    }
  };

  return (
    <>
      <audio
        ref={audio}
        preload="auto"
        onEnded={p.ended}
        onEmptied={() => setProgress(0)}
        onError={onError}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
      />
      {p.surah !== null && (
        <section data-player aria-label="Аудиоплеер" className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 px-3 md:bottom-4">
          <div className="player mx-auto max-w-2xl">
            <div className="mx-4 h-1.5 overflow-hidden rounded-full bg-tint">
              <div className="h-full rounded-full bg-emerald" style={{ width: `${progress * 100}%` }} />
            </div>
            <div className="flex flex-wrap items-center gap-1 px-2 pt-1.5 pb-2">
              <button className="btn-icon" onClick={() => p.step(-1)} aria-label="Предыдущий аят">
                <Icon name="prev" />
              </button>
              <button
                className="btn-icon btn-icon-primary"
                onClick={() => p.setPlaying(!p.playing)}
                aria-label={p.playing ? "Пауза" : "Воспроизвести"}
              >
                <Icon name={p.playing ? "pause" : "play"} />
              </button>
              <button className="btn-icon" onClick={() => p.step(1)} aria-label="Следующий аят">
                <Icon name="next" />
              </button>
              <Link href={`/${p.surah}:${p.ayah}`} className="inline-flex min-h-11 min-w-12 flex-1 items-center justify-center text-sm font-extrabold tabular-nums sm:flex-none" aria-live="polite">
                {p.surah}:{p.ayah}
              </Link>
              <select
                className="field order-last w-full min-w-0 !rounded-full !py-1.5 sm:order-none sm:w-auto sm:flex-1"
                value={reciter}
                onChange={(e) => setSettings({ reciter: e.target.value })}
                aria-label="Чтец"
              >
                {RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <button
                className={`btn-icon ${p.repeat ? "bg-tint !text-gold-strong" : "opacity-60"}`}
                onClick={p.toggleRepeat}
                aria-pressed={p.repeat}
                aria-label="Повторять аят"
              >
                <Icon name="repeat" />
              </button>
              <button className="btn-icon" onClick={p.stop} aria-label="Закрыть плеер">
                <Icon name="close" />
              </button>
            </div>
            {failed === p.nonce && (
              <p role="alert" className="px-3 pb-2 text-sm text-red-600">
                Аудио недоступно. Проверьте соединение.
              </p>
            )}
          </div>
        </section>
      )}
    </>
  );
}
