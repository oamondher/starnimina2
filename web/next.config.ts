import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  reactCompiler: true,
  serverExternalPackages: ["pdfkit", "qrcode", "canvas"],
};

export default nextConfig;
