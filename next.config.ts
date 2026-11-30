import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // Fotos que sube la administradora: Cloudinary (las nuevas) y Firebase Storage (las anteriores).
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'firebasestorage.googleapis.com' },
    ],
  },
};

export default nextConfig;
