export interface Reciter {
  id: string;
  name: string;
  style: string;
  lang: "ar";
  /** id в Quran Foundation API (тайминги по словам) */
  qfId: number;
  /** каталог на everyayah.com (fallback) */
  everyayah: string;
}

export const RECITERS: Reciter[] = [
  { id: "alafasy", name: "Мишари Рашид аль-Афаси", style: "мураттал", lang: "ar", qfId: 7, everyayah: "Alafasy_128kbps" },
  { id: "abdulbasit", name: "Абдуль-Басит Абдус-Самад", style: "мураттал", lang: "ar", qfId: 2, everyayah: "Abdul_Basit_Murattal_192kbps" },
  { id: "husary", name: "Махмуд Халиль аль-Хусари", style: "мураттал", lang: "ar", qfId: 6, everyayah: "Husary_128kbps" },
  { id: "minshawi", name: "Мухаммад Сиддик аль-Миншави", style: "мураттал", lang: "ar", qfId: 9, everyayah: "Minshawy_Murattal_128kbps" },
  { id: "sudais", name: "Абдуррахман ас-Судайс", style: "мураттал", lang: "ar", qfId: 3, everyayah: "Abdurrahmaan_As-Sudais_192kbps" },
  { id: "shuraym", name: "Сауд аш-Шурейм", style: "мураттал", lang: "ar", qfId: 10, everyayah: "Saood_ash-Shuraym_128kbps" },
];

export const reciterById = (id: string) => RECITERS.find((r) => r.id === id) ?? RECITERS[0];

const pad = (n: number) => String(n).padStart(3, "0");

export const everyayahUrl = (r: Reciter, surah: number, ayah: number) =>
  `https://everyayah.com/data/${r.everyayah}/${pad(surah)}${pad(ayah)}.mp3`;
