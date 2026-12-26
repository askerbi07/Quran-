"use client";

import { toArabicDigits } from "@/lib/text";
import { usePlayer } from "@/store/player";
import type { Run } from "@/types/quran";

export default function ArabicAyah({ words, surah, ayah }: { words: Run[][]; surah: number; ayah: number }) {
  const activeWord = usePlayer((s) => (s.surah === surah && s.ayah === ayah ? s.word : null));
  return (
    <p lang="ar" dir="rtl" className="arabic">
      {words.map((runs, i) => (
        <span key={i}>
          <span className={activeWord === i + 1 ? "word word-active" : "word"}>
            {runs.map((r, j) =>
              typeof r === "string" ? (
                r
              ) : (
                <span key={j} data-tj={r[0]} className={r[2] ? `tjm tjm-${r[0]}` : `tj tj-${r[0]}`}>
                  {r[1]}
                </span>
              ),
            )}
          </span>{" "}
        </span>
      ))}
      <span className="ayah-end" aria-label={`Конец аята ${ayah}`}>
        {toArabicDigits(ayah)}
      </span>
    </p>
  );
}
