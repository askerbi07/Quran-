/**
 * База пути статического экспорта (GitHub Pages).
 * Next.js сам добавляет basePath к href ссылок/роутера, но не к fetch(),
 * CSS url(), регистрации service worker и строкам метаданных — здесь только они.
 */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "/Quran-";
