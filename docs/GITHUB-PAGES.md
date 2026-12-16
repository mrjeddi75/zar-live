# راه‌اندازی سایت روی GitHub Pages

این پروژه یک سایت کاملاً ایستا است (پوشه `out/` بعد از build) و بدون سرور یا دیتابیس روی
GitHub Pages اجرا می‌شود. دو راه دارید: **انتشار خودکار با GitHub Actions** (پیشنهادی) یا
**انتشار دستی**.

## پیش‌نیازها

- Node.js نسخه ۲۰ یا بالاتر و npm
- یک مخزن (Repository) روی GitHub
- دسترسی به Settings → Pages در مخزن

## راه ۱ — انتشار خودکار با GitHub Actions (پیشنهادی)

فایل ورک‌فلو `.github/workflows/deploy-pages.yml` از قبل در پروژه هست و همین‌کار را انجام می‌دهد:
build می‌گیرد، `out/` را به‌عنوان artifact بارگذاری می‌کند و روی Pages منتشر می‌کند.

1. مخزن را بسازید و پروژه را push کنید:

   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```

2. در GitHub بروید به **Settings → Pages** و در بخش **Build and deployment** مقدار
   **Source** را روی **GitHub Actions** بگذارید.

3. از تب **Actions** ورک‌فلوی «Deploy to GitHub Pages» را ببینید. اولین اجرا چند دقیقه طول
   می‌کشد؛ وقتی سبز شد، آدرس سایت این‌جاست:

   - مخزن معمولی: `https://<username>.github.io/<repo>/`
   - مخزن `username.github.io`: `https://username.github.io/`

4. هر push روی `main` دوباره انتشار می‌دهد. برای اجرای دستی: Actions → Deploy to GitHub Pages →
   Run workflow.

### نکته مهم: basePath

GitHub Pages برای مخزن‌های معمولی سایت را زیر مسیر `/<repo>/` سرو می‌کند، پس فایل‌های JS و CSS
باید با همان پیشوند ساخته شوند. ورک‌فلو این کار را خودکار انجام می‌دهد:

```bash
NEXT_PUBLIC_BASE_PATH="/<repo>" npm run build
```

اگر **دامنه اختصاصی** دارید یا سایت را در ریشه (`username.github.io`) منتشر می‌کنید، این متغیر
باید خالی بماند (مقدار پیش‌فرض). اگر بعد از انتشار صفحه سفید ماند یا خطای ۴۰۴ برای فایل‌های
`_next` دیدید، یعنی همین متغیر اشتباه تنظیم شده است.

## راه ۲ — انتشار دستی

```bash
npm ci
npm run build              # خروجی در پوشه out/
```

سپس محتوای `out/` را روی شاخه `gh-pages` بگذارید:

```bash
cd out
touch .nojekyll            # جلوگیری از نادیده گرفتن فایل‌های _next توسط Jekyll
git init
git checkout -b gh-pages
git add -A
git commit -m "Deploy"
git push -f origin gh-pages
```

در **Settings → Pages** مقدار Source را روی **Deploy from a branch**، شاخه `gh-pages` و پوشه
`/ (root)` بگذارید.

> برای مخزن معمولی (`username.github.io/repo`) در این روش هم باید `NEXT_PUBLIC_BASE_PATH="/repo"`
> را قبل از build تنظیم کنید.

## دامنه اختصاصی

1. در ریشه پروژه فایل `public/CNAME` بسازید و دامنه را در آن بنویسید (مثلاً `market.example.com`).
2. در DNS رکورد `CNAME` را به `<username>.github.io` اشاره دهید.
3. در Settings → Pages گزینه Custom domain را وارد کنید و HTTPS را روشن بگذارید.
4. با دامنه اختصاصی، `NEXT_PUBLIC_BASE_PATH` را خالی بگذارید و دوباره build کنید.

## چک‌لیست بعد از انتشار

- صفحه اصلی باز می‌شود و کارت‌ها داده نشان می‌دهند (اتصال مرورگر به TGJU، تابلو طلای اتحادیه تهران از طریق واسط CORS و CoinGecko).
- آدرس `/favorites/` مستقیم هم باز می‌شود (به‌خاطر `trailingSlash`).
- دکمه‌های «بروزرسانی»، ستاره علاقه‌مندی و کلید تم روشن/تیره کار می‌کنند.
- فایل‌های `_next/` با کد ۲۰۰ بارگذاری می‌شوند (یعنی basePath درست است).

## عیب‌یابی سریع

| نشانه | علت احتمالی | راه حل |
|---|---|---|
| صفحه سفید و خطای ۴۰۴ برای `/_next/...` | basePath تنظیم نشده | `NEXT_PUBLIC_BASE_PATH="/<repo>" npm run build` |
| ۴۰۴ روی آدرس `/favorites/` | سرور آدرس‌های بدون اسلش را سرو می‌کند | مقدار `trailingSlash: true` در `next.config.mjs` را نگه دارید |
| فایل‌های `_next` با خطای ۴۰۴ ولی مسیر درست است | نبود `.nojekyll` | فایل خالی `.nojekyll` را در ریشه خروجی بگذارید |
| داده‌ها خالی و پیام «اتصال به منبع داده» | فیلترشکن/شبکه یا محدودیت سهمیه منبع | اتصال را بررسی کنید؛ برای CoinGecko کلید Demo در `.env.local` بگذارید |
| بخش «طلا و سکه» خطا می‌دهد ولی ارزها سالم‌اند | هر دو واسط CORS پیش‌فرض (`r.jina.ai` و `api.allorigins.win`) پاسخ ندادند | `NEXT_PUBLIC_ESTJT_PROXY_URL` را به واسط خودتان (مثلاً Cloudflare Worker) عوض کنید |
| خطای Pages در Actions | Pages روی Actions فعال نشده | Settings → Pages → Source: GitHub Actions |
