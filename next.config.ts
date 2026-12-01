import type { NextConfig } from "next";
import { SECURITY_HEADERS_LIST } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS_LIST,
      },
    ];
  },
};

export default nextConfig;
