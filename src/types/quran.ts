export type TajweedGroup = "m6" | "m45" | "m246" | "m2" | "gh" | "sl" | "qq" | "tf";

/** Прогон слова: текст, [группа таджвида, текст] или [группа, текст, 1] — правило относится только к огласовке. */
export type Run = string | [TajweedGroup, string] | [TajweedGroup, string, 1];

export interface Surah {
  n: number;
  ar: string;
  ru: string;
  meaning: string;
  ayahs: number;
  type: "meccan" | "medinan";
  page: number;
  juz: number;
  basmala: boolean;
}

export interface Footnote {
  id: string;
  text: string;
}

export interface Ayah {
  n: number;
  page: number;
  juz: number;
  hizb: number | null;
  /** Текст KFGQPC (Хафс) без знаков вакфа */
  ar: string;
  /** Современное написание — для арабского поиска */
  imlai: string;
  /** Слова с разметкой таджвида */
  w: Run[][];
  lat: string;
  cyr: string;
  /** Перевод Кулиева; сноски помечены как [[n]] */
  tr: string;
  fn?: Footnote[];
}

/** Блок тафсира: один может покрывать несколько аятов (group_ayah_key). */
export interface TafsirGroup {
  group: string;
  from: number;
  to: number;
  text: string;
}

export interface PageMeta {
  p: number;
  juz: number;
  ayahs: string[];
}

export interface AyahAudio {
  url: string;
  fallback: string;
  /** [номер слова, начало мс, конец мс] */
  segments: [number, number, number][];
}
