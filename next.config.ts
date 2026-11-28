import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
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
    return {
      beforeFiles: ["/api/plan", "/api/trips", "/api/destinations", "/api/email-itinerary"].map(source => ({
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
