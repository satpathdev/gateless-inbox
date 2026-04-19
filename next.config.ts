import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep @satpath/gateless as an external package in the server bundle so
  // the `ws` runtime require resolves against node_modules at runtime
  // rather than being bundled. Client bundles rely on package.json's
  // "browser": { "ws": false } plus "sideEffects": false for tree-shaking.
  serverExternalPackages: ["@satpath/gateless"],

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Prevent MIME-type sniffing
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Don't let the demo be framed (clickjacking protection)
          { key: "X-Frame-Options", value: "DENY" },
          // Don't leak the demo's path to outbound links (GitHub, npm)
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Disable powerful APIs we don't use
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
