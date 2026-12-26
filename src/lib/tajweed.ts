import type { TajweedGroup } from "@/types/quran";

export type Palette = "spec" | "print";

export interface TajweedRule {
  id: TajweedGroup;
  color: string;
  title: string;
  ar: string;
  how: string;
  /** Цвета: [светлая, тёмная] */
  spec: [string, string];
  print: [string, string];
}

/** Порядок соответствует легенде плаката. «spec» — таблица ТЗ, «print» — цвета печатного издания. */
export const RULES: TajweedRule[] = [
  { id: "m6", color: "Тёмно-бордовый", title: "Долгота 6 звуков — обязательно", ar: "مدّ ٦ حركات لزوماً", how: "Мадд лязим: тяните ровно шесть харакатов.", spec: ["#7a0c2e", "#e0668a"], print: ["#9a1040", "#e0668a"] },
  { id: "m45", color: "Красный", title: "Долгота 4 или 5 звуков — обязательно", ar: "مدّ واجب ٤ أو ٥ حركات", how: "Мадд ваджиб (муттасыль, мунфасыль): четыре-пять харакатов.", spec: ["#e0142d", "#ff5d6c"], print: ["#ff1f3a", "#ff5d6c"] },
  { id: "m246", color: "Оранжевый", title: "Долгота 2, 4 или 6 звуков — возможно", ar: "مدّ ٢ أو ٤ أو ٦ جوازاً", how: "Мадд арид при остановке: допускается два, четыре или шесть харакатов.", spec: ["#e8690b", "#ff9c4a"], print: ["#ff7a1a", "#ff9c4a"] },
  { id: "m2", color: "Коричневый", title: "Долгота 2 звука", ar: "مدّ حركتان", how: "Естественный мадд: два хараката.", spec: ["#8b5a2b", "#c99a6b"], print: ["#b8860b", "#e8c15a"] },
  { id: "gh", color: "Зелёный", title: "Говорить в нос + долгота 2 звука (гунна)", ar: "إخفاء، ومواقع الغُنَّة (حركتان)", how: "Ихфа, икляб и гунна: носовой призвук длительностью два хараката.", spec: ["#17854a", "#4fd08a"], print: ["#3f8a55", "#7fcf95"] },
  { id: "sl", color: "Серый", title: "Не произносится", ar: "إدغام، وما لا يُلفَظ", how: "Немые буквы и идгам: буква не читается самостоятельно.", spec: ["#9b999a", "#757b7a"], print: ["#a5a3a4", "#757b7a"] },
  { id: "qq", color: "Тёмно-синий", title: "Звонкий взрывной согласный (къалькъаля)", ar: "قلقلة", how: "Буквы ق ط ب ج د с сукуном читаются с лёгким отскоком.", spec: ["#1d3a8a", "#8ea2ff"], print: ["#0b93d6", "#5cc8ff"] },
  { id: "tf", color: "Голубой", title: "Эмфатические (твёрдые) согласные", ar: "تفخيم", how: "Произносите твёрдо, с подъёмом корня языка (в издании Dar Al-Ma'arifah выделяется ра).", spec: ["#0b93d6", "#5cc8ff"], print: ["#264f86", "#8fb4ee"] },
];

export const RULE_BY_ID = Object.fromEntries(RULES.map((r) => [r.id, r])) as Record<TajweedGroup, TajweedRule>;

/** Группа легенды по id класса в схеме .qtd */
export function groupOfClass(id: string): TajweedGroup | null {
  if (id === "madd-lazim") return "m6";
  if (id === "madd-wajib") return "m45";
  if (id === "madd-jaiz") return "m246";
  if (id.startsWith("madd-2")) return "m2";
  if (id.startsWith("ghunnah")) return "gh";
  if (id.startsWith("silent") || id.startsWith("idgham") || id === "iqlab") return "sl";
  if (id === "qalqalah") return "qq";
  if (id.includes("tafkh")) return "tf";
  return null;
}

export function ruleColor(id: TajweedGroup, palette: Palette, dark: boolean): string {
  return RULE_BY_ID[id][palette][dark ? 1 : 0];
}

export const WAQF_SIGNS = [
  { sign: "مـ", text: "Обязательная остановка" },
  { sign: "لا", text: "Останавливаться нельзя" },
  { sign: "ج", text: "Остановка допустима" },
  { sign: "صلى", text: "Лучше продолжить чтение" },
  { sign: "قلى", text: "Лучше остановиться" },
  { sign: "∴", text: "Остановиться только у одного из двух знаков" },
  { sign: "س", text: "Сакта — короткая пауза без вдоха" },
  { sign: "۩", text: "Суджуд ат-тиляуа (земной поклон)" },
  { sign: "۞", text: "Начало четверти хизба" },
];
