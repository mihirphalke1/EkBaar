import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EkBaar",
    short_name: "EkBaar",
    description: "आशा कार्यकर्ता के लिए: एक बार बोलिए, सब रजिस्टर और प्रोत्साहन दावा तैयार।",
    start_url: "/",
    display: "standalone",
    lang: "hi",
    background_color: "#F7F6F2",
    theme_color: "#0B5D4B",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
