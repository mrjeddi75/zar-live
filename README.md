# بازار امروز (Zar Live)

داشبورد فارسی و راست‌چین نرخ لحظه‌ای بازارهای مالی: ۱۲ ارز، ۹ مورد طلا و سکه، ۱۴ کالای جهانی و
۱۰ رمزارز برتر — بدون بک‌اند و بدون دیتابیس، با Next.js و خروجی کاملاً ایستا.

- 🔗 نسخه اجرا‌شده: https://mrjeddi75.github.io/zar-live/
- ⭐ علاقه‌مندی‌ها: ستاره هر کارت را بزنید تا در صفحه `/favorites/` ذخیره شود (فقط در مرورگر شما)
- 🌗 تم روشن و تیره با ذخیره انتخاب
- 🔄 بروزرسانی دستی و خودکار (پیش‌فرض هر ۶۰ ثانیه)
- 🛡️ خطای هر منبع فقط همان بخش را متوقف می‌کند

## اجرا

```bash
npm install
npm run dev       # http://localhost:3000
npm test          # ۶۴ تست
npm run build     # خروجی ایستا در out/
npm run preview   # نمایش خروجی build
```

## داده‌ها

| بخش | منبع | کلید |
|---|---|---|
| ارز، طلا و سکه، کالاهای جهانی | TGJU (API عمومی) | لازم نیست |
| سکه ۱ گرمی پارسیان | جدول سکه‌های پارسیان TGJU | لازم نیست |
| رمزارزها | CoinGecko | اختیاری (`NEXT_PUBLIC_COINGECKO_DEMO_KEY`) |

برای تغییر منبع یا افزودن دارایی: `src/lib/config.ts` و فایل `.env.local` (نمونه: `.env.example`).

## انتشار روی GitHub Pages

ورک‌فلوی آماده در `.github/workflows/deploy-pages.yml` است: با هر push روی `main` سایت build و
منتشر می‌شود. راهنمای کامل: [docs/GITHUB-PAGES.md](docs/GITHUB-PAGES.md)

## مستندات

- [README.fa.md](README.fa.md) — توضیح کامل فارسی پروژه، ساختار و تنظیمات
- [docs/GITHUB-PAGES.md](docs/GITHUB-PAGES.md) — انتشار، دامنه اختصاصی و عیب‌یابی
