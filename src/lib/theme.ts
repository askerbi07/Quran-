import type { Theme } from "@/store/settings";

/** Цвет системной панели браузера для каждой темы (= --bg). */
export const THEME_COLOR = { light: "#f5f2e8", dark: "#0b1626" } as const;

export const resolveTheme = (theme: Theme): "light" | "dark" =>
  theme === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;

export function applyTheme(theme: Theme) {
  const mode = resolveTheme(theme);
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  root.dataset.theme = mode;
  root.style.colorScheme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[mode]);
}

/**
 * Выполняется до первой отрисовки, чтобы не было вспышки.
 * Выбор берётся только из настроек версии 2+ (раньше тема была принудительно тёмной).
 */
export const themeScript = `(function(){try{
var s=JSON.parse(localStorage.getItem('quran-settings')||'null');
var t=s&&s.version>=2&&s.state&&s.state.theme||'light';
var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
if(!d)return;
var r=document.documentElement;
r.classList.add('dark');
r.setAttribute('data-theme','dark');
r.style.colorScheme='dark';
var m=document.querySelector('meta[name="theme-color"]');
if(m)m.setAttribute('content','${THEME_COLOR.dark}');
}catch(e){}})();`;
