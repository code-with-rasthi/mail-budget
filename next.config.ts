import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a second dev server (npm run dev:alt) run next to the main one with its own build folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["sanitize-html"],
};

export default nextConfig;
