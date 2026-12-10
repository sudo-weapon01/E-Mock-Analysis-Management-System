import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const securityHeaders = [
  // Strict-Transport-Security (HTTPS only)
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Prevent the app from being framed (clickjacking)
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Content-Security-Policy: self-hosted fonts + Supabase only, no CDN scripts.
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // 'unsafe-inline'/'unsafe-eval' are required by Next.js inline bootstrap scripts and
      // Supabase realtime websockets; images allow Supabase storage + data URIs (passport photos).
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.supabase.co",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      ...(isProd ? ["upgrade-insecure-requests"] : []),
    ].join("; "),
  },
];

/**
 * Preview mode keeps sign-in working when there is no database (see
 * lib/demo/preview.ts). `EMOCK_PREVIEW_MODE` is passed through untouched so a
 * deployment can force it either way; when it is unset the decision is made
 * automatically from whether Supabase credentials exist.
 */
const nextConfig: NextConfig = {
  env: {
    EMOCK_PREVIEW_MODE: process.env.EMOCK_PREVIEW_MODE ?? "",
  },
  poweredByHeader: false,
  images: {
    // Passport photos, logos, signatures and stamps are served from private
    // Supabase Storage buckets through signed URLs.
    remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }],
  },
  // @react-pdf/renderer ships font/yoga assets that must stay outside the
  // server bundle (recommended by the Next.js docs for Node-only libraries).
  serverExternalPackages: ["@react-pdf/renderer"],
  // The preview host proxies dev requests from a different origin.
  allowedDevOrigins: ["*.e2b.app", "*.arena.ai", "localhost:3000"],
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        // The service worker must never be cached by the browser, otherwise a
        // new deploy keeps serving the previous shell.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
