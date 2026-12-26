/** @type {import('next').NextConfig} */

// בענן: אם מוגדר API_ORIGIN, הדפדפן פונה לשרת דרך הכתובת של האתר עצמו (/api/...),
// ו-Next.js מעביר את הבקשה לשרת. כך מספיק שכתובת האתר פתוחה (למשל ב-NetFree), ואין צורך ב-CORS.
const API_ORIGIN = (process.env.API_ORIGIN || '').replace(/\/$/, '');

const nextConfig = {
  reactStrictMode: true,
  // בונה גרסה עצמאית וקטנה של האתר, בשביל Docker
  output: 'standalone',
  env: {
    KRIMEAL_BROWSER_API: API_ORIGIN ? '' : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8081',
  },
  async rewrites() {
    if (!API_ORIGIN) return [];
    return [
      { source: '/api/:path*', destination: `${API_ORIGIN}/api/:path*` },
      { source: '/uploads/:path*', destination: `${API_ORIGIN}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
