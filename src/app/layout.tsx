import type { Metadata, Viewport } from "next";
import { Amiri, Amiri_Quran, Lora, Manrope, Scheherazade_New } from "next/font/google";
import localFont from "next/font/local";
import Link from "next/link";
import Providers from "@/components/Providers";
import { BottomNav, Header } from "@/components/Nav";
import { BASE } from "@/lib/base";
import { THEME_COLOR, themeScript } from "@/lib/theme";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-manrope" });
const lora = Lora({ subsets: ["latin", "cyrillic"], variable: "--font-lora" });
const amiri = Amiri({ subsets: ["arabic"], weight: "400", variable: "--font-amiri", preload: false });
const amiriQuran = Amiri_Quran({ subsets: ["arabic"], weight: "400", variable: "--font-amiri-quran", preload: false });
const scheherazade = Scheherazade_New({ subsets: ["arabic"], weight: "400", variable: "--font-scheherazade", preload: false });
const kfgqpc = localFont({ src: "../../public/fonts/UthmanicHafs.ttf", variable: "--font-kfgqpc", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://askerbi07.github.io/Quran-"),
  title: { default: "Коран с цветным таджвидом — читать онлайн на русском", template: "%s · Коран с таджвидом" },
  description: "Коран с цветным таджвидом Dar Al-Ma'arifah: арабский текст, транслитерация, перевод Эльмира Кулиева, толкование ас-Саади и аудио.",
  openGraph: { type: "website", locale: "ru_RU", siteName: "Коран с таджвидом" },
  manifest: "/manifest.webmanifest",
  icons: { icon: `${BASE}/icon.svg` },
};

export const viewport: Viewport = { themeColor: THEME_COLOR.light, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${manrope.variable} ${lora.variable} ${amiri.variable} ${amiriQuran.variable} ${scheherazade.variable} ${kfgqpc.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans">
        <Providers>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded-full focus:bg-emerald focus:px-4 focus:py-3 focus:text-on-accent">
            К содержимому
          </a>
          <Header />
          <main id="main" className="mx-auto w-full max-w-[60rem] px-4 pt-5 pb-10">
            {children}
          </main>
          <footer className="site-footer muted mx-auto max-w-3xl px-6 pt-4 pb-28 text-center text-xs leading-relaxed md:pb-12">
            <p className="ornament mb-4">۞</p>
            <p>
              Страницы и разметка таджвида:{" "}
              <a className="underline" href="https://github.com/quran-ws/quran-engine">
                Quran Engine
              </a>{" "}
              и quran-tajweed (MIT / CC BY 4.0), шрифт и набор страниц — KFGQPC. Перевод Э. Кулиева — Tanzil через AlQuran Cloud; толкование ас-Саади — QUL (Tarteel) через
              spa5k/tafsir_api. Транслитерация — fawazahmed0/quran-api и AlQuran Cloud. Аудио и тайминги — Quran Foundation и EveryAyah.
            </p>
            <p className="mt-2">
              <Link className="text-link" href="/downloads">
                Скачать для офлайна
              </Link>
            </p>
          </footer>
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
