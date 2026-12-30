"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BASE } from "@/lib/base";
import { useSettings } from "@/store/settings";
import { applyTheme } from "@/lib/theme";
import { Icon } from "./Icon";

const LINKS = [
  { href: "/", label: "Суры", icon: "home" },
  { href: "/page/1", label: "Мусхаф", icon: "book" },
  { href: "/search", label: "Поиск", icon: "search" },
  { href: "/audio", label: "Аудио", icon: "audio" },
  { href: "/settings", label: "Настройки", icon: "settings" },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace(/\/1$/, "")));

function ThemeToggle() {
  const toggle = () => {
    const theme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    applyTheme(theme);
    useSettings.getState().set({ theme });
  };
  return (
    <button type="button" className="btn-icon border border-line bg-surface" onClick={toggle} aria-label="Переключить тему" title="Переключить тему">
      <Icon name="moon" className="theme-icon-moon size-5" />
      <Icon name="sun" className="theme-icon-sun size-5" />
    </button>
  );
}

export function Header() {
  const path = usePathname();
  return (
    <header className="site-header sticky top-0 z-30">
      <div className="mx-auto flex max-w-[70rem] items-center gap-3 px-4 py-2.5">
        <Link href="/" className="brand">
          <img src={`${BASE}/patterns/logo-emblem.png`} alt="" width={40} height={40} className="size-10 object-contain" />
          <span>Коран</span>
        </Link>
        <nav className="ml-auto hidden gap-1 md:flex" aria-label="Основная навигация">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={isActive(path, l.href) ? "page" : undefined} className="nav-link">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto md:ml-1">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="bottom-nav fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 md:hidden" aria-label="Нижняя навигация">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={isActive(path, l.href) ? "page" : undefined} className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold">
          <span>
            <Icon name={l.icon} />
          </span>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
