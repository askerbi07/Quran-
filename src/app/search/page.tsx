import type { Metadata } from "next";
import { Suspense } from "react";
import SearchClient from "./SearchClient";

export const metadata: Metadata = { title: "Поиск по Корану", robots: { index: false } };

export default function SearchPage() {
  return (
    <Suspense fallback={<p className="muted">Загрузка…</p>}>
      <SearchClient />
    </Suspense>
  );
}
