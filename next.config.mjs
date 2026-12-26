/** @type {import('next').NextConfig} */
const allowedDevOrigins = [
  'localhost:3000',
  '*.ngrok-free.app',
  '*.ngrok-free.dev',
  '*.ngrok.app',
  '*.ngrok.io',
  '*.trycloudflare.com',
];

if (process.env.NEXT_PUBLIC_APP_URL) {
  try {
    const host = new URL(process.env.NEXT_PUBLIC_APP_URL).host;
    if (host && !allowedDevOrigins.includes(host)) {
      allowedDevOrigins.push(host);
    }
  } catch {}
}

const nextConfig = {
  allowedDevOrigins,
  experimental: {
    optimizePackageImports: ['lucide-react', 'date-fns', 'recharts'],
  },
  images: {
    dangerouslyAllowSVG: false,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), geolocation=(), payment=(self)',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'Content-Security-Policy',
            value: (() => {
              let customPosthogOrigin = '';
              if (process.env.NEXT_PUBLIC_POSTHOG_HOST) {
                try {
                  customPosthogOrigin = ` ${new URL(process.env.NEXT_PUBLIC_POSTHOG_HOST).origin}`;
                } catch {}
              }
              return [
                "default-src 'self'",
                `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://www.googletagmanager.com https://app.posthog.com https://sdk.cashfree.com https://tfhub.dev${customPosthogOrigin}`,
                "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com",
                "img-src 'self' data: https: blob:",
                "font-src 'self' https://fonts.gstatic.com data:",
                `connect-src 'self' https://cdn.jsdelivr.net https://tfhub.dev https://storage.googleapis.com https://www.google-analytics.com https://app.posthog.com https://us.i.posthog.com https://eu.i.posthog.com https://api.cashfree.com https://sandbox.cashfree.com https://sdk.cashfree.com https://payments.cashfree.com https://payments-test.cashfree.com${customPosthogOrigin}`,
                "worker-src 'self' blob:",
                "frame-ancestors 'none'",
                "base-uri 'self'",
                "form-action 'self' https://payments.cashfree.com https://payments-test.cashfree.com",
                "object-src 'none'",
              ].join('; ') + ';';
            })(),
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/subject',
        destination: '/subjects',
        permanent: true,
      },
      {
        source: '/subject/:path*',
        destination: '/subjects/:path*',
        permanent: true,
      },
      {
        source: '/cheatsheet',
        destination: '/cheatsheets',
        permanent: true,
      },
      {
        source: '/cheatsheet/:path*',
        destination: '/cheatsheets/:path*',
        permanent: true,
      },
      {
        source: '/report',
        destination: '/feedback',
        permanent: true,
      },
      {
        source: '/report/:path*',
        destination: '/feedback',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
