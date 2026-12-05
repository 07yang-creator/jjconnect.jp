import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import '../public/navbar.css';

export const metadata: Metadata = {
  title: 'JJConnect — つなぐ、その先へ。',
  description: 'JJCONNECT',
  icons: {
    icon: [{ url: '/brand/jjconnect-logo.png?v=2', type: 'image/png' }],
    shortcut: '/brand/jjconnect-logo.png?v=2',
  },
};

/** The few React pages (login, account, admin, support) share the static site's navbar.js chrome. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="bg-gray-50 text-gray-900">
        <Script src="/navbar.js" strategy="afterInteractive" />
        <main className="min-h-[70vh]">{children}</main>
      </body>
    </html>
  );
}
