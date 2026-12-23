import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Settings saves the logo as a data URL inside the server action body; the default limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  devIndicators: false, // hide the Next.js "N" badge in dev
  async headers() {
    return [
      {
        // Browsers must always re-check the service worker script.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ]
  },
}

export default nextConfig
