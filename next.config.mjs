import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: __dirname,
  /**
   * Backup apex → www (middleware does this first for all paths on `jjconnect.jp`, including `/_next/static`).
   * Keep Vercel Domains apex configured to redirect as well.
   */
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'jjconnect.jp' }],
        destination: 'https://www.jjconnect.jp/:path*',
        permanent: true,
      },
      // Retired pages (2026-12 reform): products taken offline, Arena / publishing removed, old login.
      ...[
        ['/mansion_home.html', '/services.html'],
        ['/mansion_info.html', '/services.html'],
        ['/property_report.html', '/services.html'],
        ['/property_report_info.html', '/services.html'],
        ['/ai.html', '/'],
        ['/home.html', '/'],
        ['/category.html', '/'],
        ['/feed', '/'],
        ['/publish', '/'],
        ['/admin-console.html', '/admin'],
        ['/admin.html', '/admin'],
        ['/admin_dashboard.html', '/admin'],
        ['/backend-status.html', '/'],
        ['/login.html', '/login'],
        ['/profile.html', '/account'],
      ].map(([source, destination]) => ({ source, destination, permanent: false })),
    ];
  },
  async rewrites() {
    return [
      { source: '/', destination: '/index.html' },
      // Language versions (scripts/build-site.mjs): /zh-tw and /en are their home pages.
      { source: '/zh-tw', destination: '/zh-tw/index.html' },
      { source: '/en', destination: '/en/index.html' },
    ];
  }
};

export default nextConfig;
