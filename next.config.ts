import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image (Render) runs .next/standalone/server.js, which carries
  // only the files the app needs instead of all of node_modules (see
  // Dockerfile). Vercel builds without it: Next.js 16.3.0–16.3.4 crash on
  // Vercel when standalone output meets Vercel's build adapter ("ENOENT …
  // next-server.js.nft.json"), and Vercel doesn't use the standalone server.
  // Vercel sets VERCEL=1 during its builds.
  output: process.env.VERCEL ? undefined : "standalone",
};

export default nextConfig;
