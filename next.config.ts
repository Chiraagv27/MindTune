import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

/** Public origin allowed to read same-site responses. Same-origin script tags do not need CORS. */
function allowedOrigin(): string {
  const fromSite = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (fromSite) return fromSite;
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelHost) return `https://${vercelHost}`;
  return "https://mind-tune-red.vercel.app";
}

const securityHeaders = [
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

function withOptionalSentry(config: NextConfig): NextConfig {
  const token = process.env.SENTRY_AUTH_TOKEN?.trim();
  if (!token) return config;

  const org = process.env.SENTRY_ORG?.trim();
  const project = process.env.SENTRY_PROJECT?.trim();
  if (!org || !project) {
    console.warn(
      "[sentry] SENTRY_AUTH_TOKEN is set but SENTRY_ORG or SENTRY_PROJECT is missing. Source map upload is skipped.",
    );
    return config;
  }

  return withSentryConfig(config, {
    org,
    project,
    authToken: token,
    silent: true,
    telemetry: false,
    suppressOnRouterTransitionStartWarning: true,
    errorHandler(error: Error) {
      console.warn(`[sentry] Source map upload failed: ${error.message}`);
    },
  });
}

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react"],
    // Next's in-process checker drops diagnostics in `__tests__` and `*.test.ts`.
    // The Vercel preview runs `tsc` on the whole tsconfig instead. Use that same
    // check locally and in CI so a test-only type error fails `next build`.
    useTypeScriptCli: true,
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

export default withOptionalSentry(nextConfig);
