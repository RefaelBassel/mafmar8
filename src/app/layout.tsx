import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'הרפתקת הגמרא — מפמ"ר 2026',
  description: 'אפליקציית לימוד גמרא בסגנון RPG לקראת מבחן המפמ"ר',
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
      </body>
    </html>
  );
}
