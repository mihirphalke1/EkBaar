import type { Metadata, Viewport } from "next";
import { Mukta } from "next/font/google";
import { SwRegister } from "@/components/sw-register";
import { AppProvider } from "@/components/app-provider";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "EkBaar",
  description: "एक बार बोलिए, सब दर्ज हो जाएगा।",
  applicationName: "EkBaar",
  icons: { icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { url: "/icon.svg", type: "image/svg+xml" }], apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }] },
  appleWebApp: { capable: true, title: "EkBaar", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#0B5D4B", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" data-app="ekbaar" className={`${mukta.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground" style={{ lineHeight: 1.45 }}>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
        <SwRegister />
      </body>
    </html>
  );
}
