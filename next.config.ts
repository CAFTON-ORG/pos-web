import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image runs .next/standalone/server.js, which carries only the
  // files the app needs instead of all of node_modules (see Dockerfile).
  output: "standalone",
};

export default nextConfig;
