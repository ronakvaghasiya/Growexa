import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@growexa/ui", "@growexa/env", "@growexa/auth"],
};

export default nextConfig;
