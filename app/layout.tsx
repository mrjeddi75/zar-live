import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/vazirmatn';
import { ServiceWorkerRegister } from '@/components/ServiceWorkerRegister';
import './globals.css';

const TITLE = 'بازار امروز — نرخ لحظه‌ای بازارهای مالی';
const DESCRIPTION =
  'نمایش لحظه‌ای نرخ ارز، طلا و سکه، فلزات و کالاهای جهانی و ۱۰ رمزارز برتر؛ فارسی، راست‌چین و با امکان نشان‌کردن دارایی‌های محبوب.';

/**
 * آدرس پایه سایت برای متادیتای اشتراک‌گذاری (og:url و og:image).
 * روی GitHub Pages به‌صورت پیش‌فرض origin + NEXT_PUBLIC_BASE_PATH ساخته می‌شود.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://mrjeddi75.github.io').replace(
  /\/+$/,
  '',
);
const siteUrl = `${siteOrigin}${basePath}`;
const ogImage = {
  url: `${siteUrl}/og-image.png`,
  width: 1200,
  height: 630,
  alt: 'بازار امروز — نرخ لحظه‌ای بازارهای مالی',
};

export const metadata: Metadata = {
  metadataBase: new URL(`${siteUrl}/`),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: 'بازار امروز',
  manifest: `${basePath}/manifest.json`,
  appleWebApp: {
    capable: true,
    title: 'بازار امروز',
    statusBarStyle: 'default',
  },
  robots: { index: true, follow: true },
  alternates: { canonical: `${siteUrl}/` },
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    url: `${siteUrl}/`,
    siteName: 'بازار امروز',
    title: TITLE,
    description: DESCRIPTION,
    images: [ogImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: [ogImage.url],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#070c17' },
    { media: '(prefers-color-scheme: light)', color: '#f1f4fa' },
  ],
};

/**
 * پیش از رندر صفحه، تم ذخیره‌شده کاربر را اعمال می‌کند تا هنگام بارگذاری
 * پرش رنگ (flash) نداشته باشیم.
 */
const themeInit = `(function(){try{var t=localStorage.getItem('bazaar-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
