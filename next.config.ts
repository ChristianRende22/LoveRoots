import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Cache Components (default en Next 16): lo estático se prerenderiza y lo que depende
  // de la sesión llega en streaming dentro de <Suspense>.
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
  experimental: {
    serverActions: {
      // Subida de la lista de participantes. Vercel corta los requests a ~4.5 MB, así que el
      // límite es 4 MB (una lista de 500 personas en .xlsx pesa unos 30 KB).
      bodySizeLimit: '4mb',
    },
  },
  // Cabeceras de seguridad básicas para todas las rutas.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
