import type { NextConfig } from "next";

/** Public origin allowed to read same-site responses. Same-origin script tags do not need CORS. */
function allowedOrigin(): string {
  const fromSite = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (fromSite) return fromSite;
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelHost) return `https://${vercelHost}`;
  return "https://mind-tune-red.vercel.app";
}

const isDev = process.env.NODE_ENV !== "production";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://robohash.org https://www.gravatar.com https://*.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=(), interest-cohort=()",
  },
];

/** Public SEO files. Not private, so caches may store them and recheck after a day. */
const publicSeoCacheHeaders = [
  { key: "Cache-Control", value: "public, max-age=86400, must-revalidate" },
];

/** Stop public JS/CSS from being readable by arbitrary third-party origins. */
const staticAssetHeaders = [
  { key: "Access-Control-Allow-Origin", value: allowedOrigin() },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async headers() {
    return [
      { source: "/_next/static/:path*", headers: [...securityHeaders, ...staticAssetHeaders] },
      { source: "/sitemap.xml", headers: [...securityHeaders, ...publicSeoCacheHeaders] },
      { source: "/robots.txt", headers: [...securityHeaders, ...publicSeoCacheHeaders] },
      { source: "/:path*", headers: securityHeaders },
    ];
  },
};

export default nextConfig;
