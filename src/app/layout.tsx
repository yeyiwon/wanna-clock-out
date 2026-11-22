import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "퇴근하자",
  description: "빈칸만 채우면 완성되는 회계·재무 프롬프트, 오늘 할 일, 경제 한눈에",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { color: "#13112a" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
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
