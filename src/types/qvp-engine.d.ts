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
  export class QvpTajweed {
    classes: TajweedClass[];
    free(): void;
  }
  export class QvpPage {
    width: number;
    height: number;
    attachLetters(bytes: Uint8Array): boolean;
    layout(spec: { viewportW: number; viewportH: number }): { fitScale: number; fitX: number; fitY: number };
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
