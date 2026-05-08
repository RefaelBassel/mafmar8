import type { Metadata, Viewport } from 'next';
import './globals.css';
import PWARegister from '@/components/PWARegister';

export const metadata: Metadata = {
  title: 'הרפתקת הגמרא — מפמ"ר 2026',
  description: 'אפליקציית לימוד גמרא בסגנון RPG לקראת מבחן המפמ"ר',
  manifest: '/manifest.webmanifest',
  applicationName: 'הרפתקת הגמרא',
  appleWebApp: {
    capable: true,
    title: 'הרפתקת הגמרא',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#a4842b',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;700;900&family=Frank+Ruhl+Libre:wght@400;700;900&family=Noto+Rashi+Hebrew:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <div className="stars-bg" aria-hidden />
        <div className="relative z-10 min-h-screen">{children}</div>
        <PWARegister />
      </body>
    </html>
  );
}
