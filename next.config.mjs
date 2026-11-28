/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true }, // images are pre-optimized by scripts/optimize-images.mjs
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
