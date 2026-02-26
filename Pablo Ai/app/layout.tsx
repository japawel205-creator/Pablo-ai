import type { Metadata } from "next";
import { Sora, Space_Grotesk } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
});

export const metadata: Metadata = {
  title: "PabloAI - Polski Inteligentny Asystent AI",
  description: "Ultra-premium aplikacja AI dla polskich użytkowników.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <body className={`${sora.variable} ${spaceGrotesk.variable}`}>{children}</body>
    </html>
  );
}
