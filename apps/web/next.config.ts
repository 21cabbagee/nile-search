import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@nile/shared', '@nile/engine', '@nile/crawler'],
  serverExternalPackages: ['sql.js']
};

export default nextConfig;
