import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // 정리하며 없앤 주소는 새 위치로 (북마크·Notion 링크가 깨지지 않게)
  async redirects() {
    return [
      { source: "/setup", destination: "/settings", permanent: false },
      { source: "/guide", destination: "/notes", permanent: false },
      { source: "/prompts", destination: "/builder", permanent: false },
      { source: "/automation", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
