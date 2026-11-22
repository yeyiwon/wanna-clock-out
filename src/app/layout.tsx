import type { Metadata, Viewport } from "next";
import { getSettings } from "@/lib/server-settings";
import "./globals.css";

export const metadata: Metadata = {
  title: "조간 대사표",
  description: "개인용 경제·금융 변화 브리핑과 회계 업무 도구함",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0d1117",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const s = await getSettings();
  return (
    <html lang="ko" data-theme={s.theme === "system" ? undefined : s.theme} data-density={s.density}>
      <head>
        {/* Pretendard: 한글 UI용 가변 서체. 쓰는 글자만 내려받는 동적 서브셋 */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
