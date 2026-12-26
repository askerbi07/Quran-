/** Арабская нормализация: убираем огласовки и знаки, объединяем формы алифа, йа и та-марбуты. */
export function normalizeArabic(s: string): string {
  return s
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

/** Латинская/кириллическая транслитерация без диакритики и апострофов. */
export function normalizeTranslit(s: string): string {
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

export type Ref = { surah: number; ayah: number | null };

/** «2», «2:255», «2 255», «2.255» */
export function parseRef(input: string): Ref | null {
  const m = /^\s*\/?(\d{1,3})(?:\s*[:. ]\s*(\d{1,3}))?\s*$/.exec(input);
  if (!m) return null;
  const surah = Number(m[1]);
  const ayah = m[2] ? Number(m[2]) : null;
  if (surah < 1 || surah > 114 || ayah === 0) return null;
  return { surah, ayah };
}

export const toArabicDigits = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
