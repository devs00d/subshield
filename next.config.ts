import type { NextConfig } from "next"

// Node 21.0 defines `navigator` without a userAgent, which randomly crashes
// pages in `next dev`. Removing it matches Node 20. Not needed on Node 22+.
if (typeof navigator !== "undefined" && !navigator.userAgent) {
  Reflect.deleteProperty(globalThis, "navigator")
}

const nextConfig: NextConfig = {
  devIndicators: false,
}

export default nextConfig
