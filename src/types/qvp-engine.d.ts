// Минимальные типы для @quran.ws/engine 0.12 (пакет поставляется без .d.ts).
declare module "@quran.ws/engine" {
  export interface ViewTransform {
    scale: number;
    offsetX: number;
    offsetY: number;
  }
  export interface Hit {
    word: number;
    line: number;
    ayahKey?: string;
    wordKey?: string;
    isExact: boolean;
  }
  export interface TajweedClass {
    index: number;
    id: string;
    rgba: number;
  }
  export interface ReflowSpec {
    /** размер чернил кратен fit-to-width; ≤ 1 — печатная страница */
    zoom?: number;
    fill?: "ragged" | "justified" | "centred" | "centered";
    breaks?: "greedy" | "even" | "fitted" | "printed";
    gaps?: "printed";
    wordGap?: number;
    maxStretch?: number;
    relax?: number;
  }
  export interface LayoutSpec {
    viewportW: number;
    viewportH: number;
    padTop?: number;
    padBottom?: number;
    padLeft?: number;
    padRight?: number;
    lineSpacing?: number;
    fillHeight?: boolean;
    gridLines?: number;
    cropLeft?: number;
    cropRight?: number;
    maxAspectSlack?: number;
    bannerZoom?: number;
    surahFrames?: boolean;
    reflow?: ReflowSpec;
  }
  export interface LayoutResult {
    scale: number;
    offsetX: number;
    offsetY: number;
    contentW: number;
    contentH: number;
    lineSpacing: number;
    lineDy: Float32Array;
    slots: Array<[number, number]>;
    /** преобразование вида: хост рисует в fitX + fitScale·viewX; у reflow fitScale = 1 */
    fitScale: number;
    fitX: number;
    fitY: number;
    reflowed: boolean;
    rows: number;
    omitted: Set<number> | null;
  }
  export class QvpTajweed {
    classes: TajweedClass[];
    free(): void;
  }
  export class QvpPage {
    width: number;
    height: number;
    attachLetters(bytes: Uint8Array): boolean;
    layout(spec: LayoutSpec): LayoutResult;
    /** наибольший zoom reflow, при котором все слова страницы помещаются в строку */
    reflowMaxZoom(spec: LayoutSpec): number;
    setDefaultColor(color: string): void;
    styleTajweed(t: QvpTajweed, opts?: { classIndex?: number; color?: string }): number;
    removeStyle(handle: number): void;
    highlight(target: string, style?: { mode?: "ink" | "band" | "both"; band?: string; ink?: string; radius?: number; ms?: number }): number;
    removeHighlight(handle: number): void;
    findWord(surah: number, ayah: number, word: number): number;
    viewToLayout(view: ViewTransform, x: number, y: number): { x: number; y: number };
    hitTestView(x: number, y: number): Hit | null;
    hitTestExact(x: number, y: number): Hit | null;
    hitTestLetterView(x: number, y: number): { word: number; at: number } | null;
    tajweedClassAt(t: QvpTajweed, word: number, at: number): number | null;
    tick(now: number): boolean;
    free(): void;
  }
  export class QvpEngine {
    static init(wasm: Uint8Array | ArrayBuffer): Promise<QvpEngine>;
    loadPage(bytes: Uint8Array): QvpPage;
    loadTajweed(bytes: Uint8Array): QvpTajweed;
  }
  export class CanvasRenderer {
    constructor(canvas: HTMLCanvasElement);
    draw(page: QvpPage, view: ViewTransform, dpr: number): void;
  }
  export const wasmUrl: URL;
}
