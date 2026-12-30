import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "/Quran-";

/* Локальный предпросмотр на Node-сервере (next start) без basePath: PREVIEW_SERVER=1.
   Без флага — статический экспорт для GitHub Pages, как и раньше. */
const preview = process.env.PREVIEW_SERVER === "1";

const nextConfig: NextConfig = preview
  ? { images: { unoptimized: true }, env: { NEXT_PUBLIC_BASE_PATH: "" } }
  : { output: "export", basePath, trailingSlash: true, images: { unoptimized: true } };

export default nextConfig;
