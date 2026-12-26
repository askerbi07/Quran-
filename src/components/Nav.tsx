"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSettings } from "@/store/settings";
import { BASE } from "@/lib/base";
import { Icon } from "./Icon";

const LINKS = [
  { href: "/", label: "Суры", icon: "home" },
  { href: "/page/1", label: "Мусхаф", icon: "book" },
  { href: "/search", label: "Поиск", icon: "search" },
  { href: "/audio", label: "Аудио", icon: "audio" },
  { href: "/settings", label: "Настройки", icon: "settings" },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace(/\/1$/, "")));

export function Header() {
  const path = usePathname();
  const set = useSettings((s) => s.set);
  return (
    <header className="glass sticky top-0 z-30 !border-x-0 !border-t-0">
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2">
        <Link href="/" className="flex items-center gap-[10px] font-extrabold">
          <img src={`${BASE}/patterns/logo-emblem.svg`} alt="Коран" className="logo-emblem" />
          <span className="logo-text">Коран</span>
        </Link>
        <nav className="ml-auto hidden md:flex" aria-label="Основная навигация">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(path, l.href) ? "page" : undefined}
              className={`rounded-full px-3 py-2 text-sm font-semibold hover:bg-gold/15 ${isActive(path, l.href) ? "bg-gold/20 text-emerald-text" : ""}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <button
          className="btn-icon ml-auto md:ml-1"
          aria-label="Переключить тему (светлая / тёмная)"
          title="Светлая / тёмная тема"
          onClick={() => set({ theme: document.documentElement.classList.contains("dark") ? "light" : "dark" })}
        >
          <Icon name="sun" className="theme-icon-sun size-5 text-gold-strong" />
          <Icon name="moon" className="theme-icon-moon size-5 text-gold" />
        </button>
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="glass fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 !border-x-0 !border-b-0 md:hidden" aria-label="Нижняя навигация">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={isActive(path, l.href) ? "page" : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${isActive(path, l.href) ? "text-emerald-text" : "muted"}`}
        >
          <Icon name={l.icon} />
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
