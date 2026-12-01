/**
 * تنظیمات Next.js
 * خروجی «export» یعنی پروژه به یک مجموعه فایل ایستا (HTML/JS/CSS) تبدیل می‌شود
 * تا بدون هیچ بک‌اند یا دیتابیسی روی هر هاست ایستا یا GitHub Pages اجرا شود.
 *
 * برای انتشار روی GitHub Pages در حالت «پروژه» (username.github.io/repo-name)
 * باید NEXT_PUBLIC_BASE_PATH=/repo-name هنگام build تنظیم شود؛
 * برای دامنه اختصاصی یا سایت کاربری (username.github.io) خالی بماند.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
};

export default nextConfig;
