import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  serverExternalPackages: ["@prisma/client", "prisma"],
  outputFileTracingExcludes: {
    '*': [
      './public/resources/**',
      './public/resources/**/*',
      'public/resources/**',
      'public/resources/**/*',
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '50mb',
    },
    // Fixes the 10MB request body size limit for API routes
    proxyClientMaxBodySize: '50mb',
  },
  async redirects() {
    return [
      {
        source: '/duperset',
        destination: '/toolbox',
        permanent: true,
      },
      {
        source: '/duperset/:path*',
        destination: '/toolbox/:path*',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
