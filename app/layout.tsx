import type { Metadata, Viewport } from "next";
import { Mukta } from "next/font/google";
import { SwRegister } from "@/components/sw-register";
import "./globals.css";

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "EkBaar",
  description: "एक बार बोलिए, सब दर्ज हो जाएगा।",
};

export const viewport: Viewport = { themeColor: "#0B5D4B" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" data-app="ekbaar" className={`${mukta.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground">
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
