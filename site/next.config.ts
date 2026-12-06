import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const siteDir = path.dirname(fileURLToPath(import.meta.url));
const prepared = spawnSync(process.execPath, [path.join(siteDir, "scripts/prepare.mjs")], {
  stdio: "inherit",
});
if (prepared.status !== 0) {
  throw new Error("Catalog prepare failed. The site reads template-gallery/pin.json and public/template-gallery from the KonniBot repo.");
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: siteDir,
  async redirects() {
    return [{ source: "/templates", destination: "/gallery", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/trailer.mp4",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
