/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // בונה גרסה עצמאית וקטנה של האתר, בשביל Docker
  output: 'standalone',
};

export default nextConfig;
