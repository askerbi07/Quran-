"use client";

import type { QvpEngine } from "@quran.ws/engine";
import { cachedBytes } from "./idb";
import { BASE } from "./base";

// По умолчанию — локальное зеркало в public/mushaf (офлайн, без CDN).
// Переопределение NEXT_PUBLIC_QVP_BASE (абсолютный URL) оставлено как аварийный фолбэк.
const qvpBase = process.env.NEXT_PUBLIC_QVP_BASE || "/mushaf";
/** Относительная база получает basePath экспорта; абсолютная (CDN) остаётся как есть. */
export const QVP_BASE = qvpBase.startsWith("/") ? `${BASE}${qvpBase}` : qvpBase;

export const pageUrls = (p: number) => {
  const name = String(p).padStart(3, "0");
  return { qvp: `${QVP_BASE}/${name}.qvp`, qvl: `${QVP_BASE}/${name}.qvl` };
};

let enginePromise: Promise<{ engine: QvpEngine; mod: typeof import("@quran.ws/engine") }> | null = null;

/** Wasm-движок инициализируется один раз на вкладку. */
export function loadEngine() {
  enginePromise ??= (async () => {
    const mod = await import("@quran.ws/engine");
    const engine = await mod.QvpEngine.init(await cachedBytes(`${BASE}/engine/qvp_ffi.wasm`));
    return { engine, mod };
  })().catch((e) => {
    enginePromise = null;
    throw e;
  });
  return enginePromise;
}

export async function prefetchPage(p: number) {
  const u = pageUrls(p);
  await Promise.all([cachedBytes(u.qvp), cachedBytes(u.qvl)]);
}
