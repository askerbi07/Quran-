import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Коран с цветным таджвидом",
    short_name: "Коран",
    lang: "ru",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f5f5",
    theme_color: "#0d5f4f",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
