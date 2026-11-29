import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Üst klasörlerdeki başka package-lock dosyaları kök sanılmasın
  outputFileTracingRoot: path.join(__dirname),
  poweredByHeader: false,
};

export default nextConfig;
