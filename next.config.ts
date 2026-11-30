import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // Fotos que sube la administradora (Firebase Storage).
    remotePatterns: [{ protocol: 'https', hostname: 'firebasestorage.googleapis.com' }],
  },
};

export default nextConfig;
