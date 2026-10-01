import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // MAX_UPLOAD_BYTES (10MB) plus room for multipart overhead.
      bodySizeLimit: "11mb",
    },
  },
};

export default nextConfig;
