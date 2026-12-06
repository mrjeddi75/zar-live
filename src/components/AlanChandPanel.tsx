'use client';

/** ابزارک iframe رسمی؛ بدون قرار دادن کلید API یا اجرای اسکریپت ثالث در صفحه اصلی. */
const MARKETS = [
  { id: 'currency', title: 'ارز', symbols: 'usd,eur,aed,try,gbp,cad', url: 'https://alanchand.com/currencies-price', unit: 'قیمت فروش · تومان' },
  { id: 'gold', title: 'طلا و سکه', symbols: '18ayar,sekkeh,bahar,nim,rob,sek', url: 'https://alanchand.com/gold-price', unit: 'تومان' },
  { id: 'crypto', title: 'رمزارز', symbols: 'usdt,btc,eth,sol,doge', url: 'https://alanchand.com/crypto-price', unit: 'تومان و دلار' },
] as const;

export function AlanChandPanel() {
  return (
    <section className="alan-panel" aria-labelledby="alan-title">
      <div className="alan-intro">
        <div><span className="eyebrow">بازار در یک نگاه</span><h2 id="alan-title">قیمت‌های الان‌چند</h2><p>نرخ‌های پرکاربرد، مستقیماً از ابزارک رسمی الان‌چند.</p></div>
        <a href="https://alanchand.com/" target="_blank" rel="noopener noreferrer">مشاهده سایت منبع ↗</a>
      </div>
      <div className="alan-grid">
        {MARKETS.map((market) => {
          const params = new URLSearchParams({ widget: 'miniTable', type: market.id, theme: 'light', lang: 'fa', symbol: market.symbols, price_unit: 'irr' });
          return (
            <section className="alan-market" key={market.id} aria-labelledby={`alan-${market.id}`}>
              <div className="alan-market__head"><h3 id={`alan-${market.id}`}>{market.title}</h3><span>{market.unit}</span></div>
              <iframe title={`قیمت ${market.title} از الان‌چند`} src={`https://alanchand.com/script?${params}`} loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" />
              <a href={market.url} target="_blank" rel="noopener noreferrer">منبع: الان‌چند ↗</a>
            </section>
          );
        })}
      </div>
      <p className="alan-note">اگر جدول نمایش داده نشد، از لینک منبع استفاده کنید. به‌روزرسانی و دسترسی به نرخ‌ها به سرویس الان‌چند وابسته است.</p>
    </section>
  );
}
