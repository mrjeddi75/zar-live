import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/vazirmatn';
import './globals.css';

export const metadata: Metadata = {
  title: 'بازار امروز — نرخ لحظه‌ای بازارهای مالی',
  description:
    'نمایش لحظه‌ای نرخ ارز، طلا و سکه، فلزات و کالاهای جهانی و ۱۰ رمزارز برتر؛ فارسی، راست‌چین و با امکان نشان‌کردن دارایی‌های محبوب.',
  applicationName: 'بازار امروز',
  robots: { index: true, follow: true },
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
      <body>{children}</body>
    </html>
  );
}
