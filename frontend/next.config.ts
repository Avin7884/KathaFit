import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  env: {
    VITE_API_URL: process.env.VITE_API_URL
  },
  outputFileTracingRoot: __dirname
};

export default nextConfig;
