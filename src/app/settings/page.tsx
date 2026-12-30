import type { Metadata } from "next";
import SettingsPanel from "@/components/SettingsPanel";
import { BASE } from "@/lib/base";
import { TajweedBanner, TajweedPoster } from "@/components/TajweedLegend";
import { getAyahs } from "@/lib/data";

export const metadata: Metadata = { title: "Настройки и правила таджвида", alternates: { canonical: `${BASE}/settings/` } };

export default async function Settings() {
  const sample = (await getAyahs(1))[0].w;
  return (
    <div className="space-y-6">
      <h1 className="page-title">Настройки</h1>
      <SettingsPanel sample={sample} />
      <div id="legend" className="scroll-mt-20 space-y-4">
        <h2 className="ornament pt-2 text-xl font-semibold">Таджвид</h2>
        <TajweedPoster />
        <TajweedBanner />
      </div>
    </div>
  );
}
