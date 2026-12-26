import type { Metadata, Viewport } from "next";
import { Amiri_Quran, Manrope, Scheherazade_New } from "next/font/google";
import localFont from "next/font/local";
import Link from "next/link";
import Providers from "@/components/Providers";
import { BottomNav, Header } from "@/components/Nav";
import { BASE } from "@/lib/base";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-manrope" });
const amiri = Amiri_Quran({ subsets: ["arabic"], weight: "400", variable: "--font-amiri", preload: false });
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

export const viewport: Viewport = { themeColor: "#060E1C" };

// Тема применяется до первой отрисовки, чтобы не было вспышки.
// По умолчанию — тёмная; светлая только при явном сохранённом выборе (или «как в системе» + светлая ОС).
const themeScript = `(function(){try{
var t=(JSON.parse(localStorage.getItem('quran-settings')||'{}').state||{}).theme;
if(t!=='light'&&t!=='dark'&&t!=='system')t='dark';
var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
var r=document.documentElement;
r.classList.toggle('dark',d);
r.setAttribute('data-theme',d?'dark':'light');
r.style.colorScheme=d?'dark':'light';
var m=document.querySelector('meta[name="theme-color"]');
if(m)m.setAttribute('content',d?'#060E1C':'#F5EEDF');
}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`dark ${manrope.variable} ${amiri.variable} ${scheherazade.variable} ${kfgqpc.variable}`} data-theme="dark" style={{ colorScheme: "dark" }} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans">
        <Providers>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-emerald focus:p-3 focus:text-white">
            К содержимому
          </a>
          <Header />
          <main id="main" className="mx-auto w-full max-w-3xl px-4 pt-5 pb-48">
            {children}
          </main>
          <footer className="site-footer muted mx-auto max-w-3xl px-6 pt-6 pb-44 text-center text-xs leading-relaxed md:pb-32">
            <p className="ornament mb-3">۞</p>
            <p>
              Страницы и разметка таджвида:{" "}
              <a className="underline" href="https://github.com/quran-ws/quran-engine">
                Quran Engine
              </a>{" "}
              и quran-tajweed (MIT / CC BY 4.0), шрифт и набор страниц — KFGQPC. Перевод Э. Кулиева — Tanzil через AlQuran Cloud; толкование ас-Саади — QUL (Tarteel) через
              spa5k/tafsir_api. Транслитерация — fawazahmed0/quran-api и AlQuran Cloud. Аудио и тайминги — Quran Foundation и EveryAyah.
            </p>
            <p className="mt-2">
              <Link className="underline" href="/downloads">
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
