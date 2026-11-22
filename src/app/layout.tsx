import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_KR, Noto_Serif_KR } from "next/font/google";
import { getSettings } from "@/lib/server-settings";
import "./globals.css";

const serif = Noto_Serif_KR({ weight: ["600", "700"], subsets: ["latin"], variable: "--font-serif", display: "swap", preload: false });
const sans = IBM_Plex_Sans_KR({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-sans", display: "swap", preload: false });
const mono = IBM_Plex_Mono({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "조간 대사표",
  description: "개인용 경제·금융 브리핑과 회계 업무 도구함",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f0e8" },
    { media: "(prefers-color-scheme: dark)", color: "#121315" },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const s = await getSettings();
  return (
    <html
      lang="ko"
      data-theme={s.theme === "system" ? undefined : s.theme}
      data-density={s.density}
      className={`${serif.variable} ${sans.variable} ${mono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
