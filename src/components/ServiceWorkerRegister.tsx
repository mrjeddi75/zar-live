'use client';

import { useEffect } from 'react';

/**
 * سرویس‌ورکر را فقط در نسخه نهایی ثبت می‌کند تا سایت شرایط «نصب» را داشته باشد
 * و فایل‌های ایستا برای بارگذاری دوم سریع‌تر از حافظه مرورگر بیایند.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;

    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
    const register = () => {
      navigator.serviceWorker
        .register(`${basePath}/sw.js`, { scope: `${basePath}/` })
        .catch(() => {
          /* اگر مرورگر اجازه نداد، سایت بدون سرویس‌ورکر هم کار می‌کند */
        });
    };

    if (document.readyState === 'complete') {
      register();
      return;
    }

    window.addEventListener('load', register, { once: true });
    return () => window.removeEventListener('load', register);
  }, []);

  return null;
}
