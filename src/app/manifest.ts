import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Quản Lý Tài Khoản Thuê",
    short_name: "Thuê TK",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f6fb",
    theme_color: "#1458c4",
    lang: "vi",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
