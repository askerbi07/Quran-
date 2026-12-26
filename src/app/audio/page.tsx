import type { Metadata } from "next";
import AudioHub from "@/components/AudioHub";
import { BASE } from "@/lib/base";
import { getSurahs } from "@/lib/data";

export const metadata: Metadata = { title: "Аудио — слушать Коран", alternates: { canonical: `${BASE}/audio/` } };

export default async function Audio() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Слушать Коран</h1>
      <AudioHub surahs={await getSurahs()} />
    </div>
  );
}
