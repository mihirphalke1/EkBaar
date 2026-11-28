import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "EkBaar",
    short_name: "EkBaar",
    description: "आशा कार्यकर्ता के लिए: एक बार बोलिए, सब रजिस्टर और प्रोत्साहन दावा तैयार।",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "hi",
    categories: ["medical", "productivity"],
    background_color: "#F7F6F2",
    theme_color: "#0B5D4B",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    shortcuts: [
      { name: "पैसा (Paisa)", short_name: "पैसा", url: "/claim", icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "रजिस्टर (Register)", short_name: "रजिस्टर", url: "/registers", icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] },
    ],
  };
}
