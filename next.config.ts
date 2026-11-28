import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { qualities: [75, 90] },
  async headers() {
    const production = process.env.NODE_ENV === "production";
    const csp = [
      "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'",
      ...(production ? [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https://upload.wikimedia.org https://thumb.wikimedia.org",
        "connect-src 'self' https://*.supabase.co https://en.wikipedia.org https://upload.wikimedia.org https://thumb.wikimedia.org",
        "form-action 'self'",
      ] : []),
    ].join("; ");
    return [{
      source: "/:path*",
      headers: [
        ...(production ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: csp },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }, {
      source: "/api/:path*",
      headers: [{ key: "Cache-Control", value: "private, no-store" }],
    }];
  },
  async rewrites() {
    const backendUrl = process.env.WAYFARER_BACKEND_URL?.trim();
    if (!backendUrl) return [];
    const backend = new URL(backendUrl);
    if (!["http:", "https:"].includes(backend.protocol) ||
        backend.pathname !== "/" || backend.search || backend.hash ||
        backend.username || backend.password) {
      throw new Error("WAYFARER_BACKEND_URL must be an HTTP(S) origin.");
    }
    if (process.env.NODE_ENV === "production" && backend.protocol !== "https:") {
      throw new Error("Production backend requests must use HTTPS.");
    }
    return {
      beforeFiles: ["/api/plan", "/api/trips", "/api/destinations", "/api/email-itinerary", "/api/health"].map(source => ({
        source,
        destination: backend.origin + source,
      })),
      afterFiles: [],
      fallback: [],
    };
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
