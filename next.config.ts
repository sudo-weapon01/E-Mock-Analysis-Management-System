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
 * Preview mode makes the app usable without a reachable Supabase project by
 * signing in against a local demo cookie (see lib/demo/preview.ts). It is
 * opt-in via EMOCK_PREVIEW_MODE, and forced off in production regardless.
 *
 * Defaulting it to "on" in development means the sandbox preview keeps working
 * even though .env.local is not preserved between sessions.
 */
const previewMode = process.env.NODE_ENV === "production"
  ? "false"
  : (process.env.EMOCK_PREVIEW_MODE ?? "true");

const nextConfig: NextConfig = {
  env: {
    EMOCK_PREVIEW_MODE: previewMode,
  },
  poweredByHeader: false,
  // The preview host proxies dev requests from a different origin.
  allowedDevOrigins: ["*.e2b.app", "*.arena.ai", "localhost:3000"],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
