import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const PORTFOLIO_URL =
  process.env.NEXT_PUBLIC_PORTFOLIO_URL?.trim() ||
  "https://tejasportfoilo.vercel.app/";

const webRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  turbopack: {
    root: webRoot,
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/tejas",
        destination: PORTFOLIO_URL,
        permanent: false,
      },
      {
        source: "/tejas/:path*",
        destination: PORTFOLIO_URL,
        permanent: false,
      },
      {
        source: "/portfolio",
        destination: PORTFOLIO_URL,
        permanent: false,
      },
      {
        source: "/portfolio/:path*",
        destination: PORTFOLIO_URL,
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
