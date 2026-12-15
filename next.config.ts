import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// PostHog answers from names under posthog.com that change over time, so its docs ask for all of
// them. The address we set is added too, in case it is our own.
const analytics = process.env.NEXT_PUBLIC_POSTHOG_HOST
  ? ` https://*.posthog.com ${new URL(process.env.NEXT_PUBLIC_POSTHOG_HOST).origin}`
  : "";

/**
 * Set here rather than with per-request nonces, because nonces force every page to render on
 * each request and the landing page should stay static. Next.js needs inline scripts and styles
 * without nonces; we never render model or website text as HTML, so nothing untrusted can use them.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self'${analytics}${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The badge in the corner of the demo looks like part of the product. Errors still show.
  devIndicators: false,
  // The rules for coding agents live in CLAUDE.md, so Next.js should not write an AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Loads its own files from disk. Only the local demo uses it, never a production build.
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
