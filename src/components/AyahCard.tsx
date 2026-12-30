"use client";

import Link from "next/link";
import { memo, useState } from "react";
import { RULE_BY_ID } from "@/lib/tajweed";
import { usePlayer } from "@/store/player";
import { useSettings } from "@/store/settings";
import type { Ayah, TafsirGroup, TajweedGroup } from "@/types/quran";
import ArabicAyah from "./ArabicAyah";
import FootnoteText from "./FootnoteText";
import { Icon } from "./Icon";
import Tafsir from "./Tafsir";

interface Props {
  surah: number;
  total: number;
  data: Ayah;
  tafsir?: TafsirGroup | null;
  single?: boolean;
}

function AyahCard({ surah, total, data, tafsir, single }: Props) {
  const key = `${surah}:${data.n}`;
  const active = usePlayer((s) => s.surah === surah && s.ayah === data.n);
  const playing = usePlayer((s) => s.playing && s.surah === surah && s.ayah === data.n);
  const bookmarked = useSettings((s) => s.bookmarks.includes(key));
  const toggleBookmark = useSettings((s) => s.toggleBookmark);
  const [rules, setRules] = useState(false);

  const present = [...new Set(data.w.flat().flatMap((r) => (typeof r === "string" ? [] : [r[0]])))] as TajweedGroup[];

  const onPlay = () => {
    const player = usePlayer.getState();
    if (active) player.setPlaying(!player.playing);
    else player.playAyah(surah, data.n, total);
  };

  return (
    <article
      id={`ayah-${surah}-${data.n}`}
      data-ayah={key}
      aria-current={active ? "true" : undefined}
      className={`card ayah-card scroll-mt-24 space-y-4 ${active ? "ayah-active" : ""}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/${key}`} className="badge" aria-label={`Аят ${key}`}>
          {key}
        </Link>
        <div className="ml-auto flex items-center gap-1">
          <Link href={`/page/${data.page}`} className="muted mr-1 inline-flex min-h-11 items-center text-xs hover:underline">
            стр. {data.page} · джуз {data.juz}
          </Link>
          <button className="btn-icon layer-audio border border-line" onClick={onPlay} aria-label={playing ? `Пауза, аят ${key}` : `Слушать аят ${key}`}>
            <Icon name={playing ? "pause" : "play"} />
          </button>
          <button
            className={`btn-icon border border-line ${bookmarked ? "!text-gold-strong bg-tint" : "opacity-60"}`}
            onClick={() => toggleBookmark(key)}
            aria-pressed={bookmarked}
            aria-label={`Закладка на аят ${key}`}
          >
            <Icon name="bookmark" />
          </button>
        </div>
      </header>

      <div className="rule" aria-hidden>
        ۞
      </div>

      <ArabicAyah words={data.w} surah={surah} ayah={data.n} />

      {present.length > 0 && (
        <div className="layer-tajweed text-xs">
          <button className="muted min-h-11 underline underline-offset-4" aria-expanded={rules} onClick={() => setRules(!rules)}>
            Правила в этом аяте ({present.length})
          </button>
          {rules && (
            <ul className="fade-in mt-2 grid gap-1 sm:grid-cols-2">
              {present.map((g) => (
                <li key={g} className="flex items-center gap-2">
                  <span className="size-3 shrink-0 rounded-full" style={{ background: `var(--tj-${g})` }} />
                  {RULE_BY_ID[g].title}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <section className="layer-translit border-t border-line pt-4">
        <h3 className="section-title">Транслитерация</h3>
        <p className="translit-lat italic leading-relaxed text-emerald-text" lang="ar-Latn">
          {data.lat}
        </p>
        <p className="translit-cyr italic leading-relaxed text-emerald-text">{data.cyr}</p>
      </section>

      <section className="layer-translation border-t border-line pt-4">
        <h3 className="section-title">Перевод</h3>
        <p className="leading-relaxed" style={{ fontSize: "var(--text-size)" }}>
          <FootnoteText text={data.tr} notes={data.fn} />
        </p>
      </section>

      <Tafsir surah={surah} ayah={data.n} initial={tafsir} defaultOpen={single} />
    </article>
  );
}

export default memo(AyahCard);
