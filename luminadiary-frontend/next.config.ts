import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Removed 'output: export' to allow dynamic routes in development
  // This allows dynamic routes like /habits/[id] and /diary/[id] to work without
  // requiring all IDs to be pre-generated in generateStaticParams
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  reactStrictMode: true,
  
  // Required headers for FHEVM v0.9 WASM support
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
      {
        source: '/:path*.wasm',
        headers: [
          { key: 'Content-Type', value: 'application/wasm' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
    ];
  },
};

export default nextConfig;

