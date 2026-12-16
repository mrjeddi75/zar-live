import { describe, expect, it } from 'vitest';
import { ASSETS } from '@/lib/config';
import { buildQuote, RIAL_PER_TOMAN, tomanFromRial } from '@/lib/quote';

const usd = ASSETS.find((asset) => asset.id === 'usd')!;
const btc = ASSETS.find((asset) => asset.id === 'btc')!;

describe('tomanFromRial', () => {
  it('هر ۱۰ ریال را یک تومان می‌کند', () => {
    expect(RIAL_PER_TOMAN).toBe(10);
    expect(tomanFromRial(2_950_000)).toBe(295_000);
  });

  it('مقدار نامعتبر را null می‌دهد', () => {
    expect(tomanFromRial(null)).toBeNull();
    expect(tomanFromRial(undefined)).toBeNull();
    expect(tomanFromRial(Number.NaN)).toBeNull();
  });
});

describe('buildQuote', () => {
  it('قیمت و مقدار تغییر دارایی ایرانی را به تومان تبدیل می‌کند', () => {
    const quote = buildQuote({
      asset: usd,
      price: 2_950_000,
      changeAmount: 67_400,
      changePercent: 2.07,
      sourceName: 'TGJU',
    });

    expect(quote.price).toBe(295_000);
    expect(quote.changeAmount).toBe(6_740);
    expect(quote.quoteCurrency).toBe('IRT');
    expect(quote.unitFa).toBe('تومان');
  });

  it('با rateUnit: toman قیمت تومانی را بدون تبدیل نگه می‌دارد', () => {
    const quote = buildQuote({
      asset: usd,
      price: 286_600,
      changeAmount: 800,
      changePercent: 0.28,
      sourceName: 'تابلو طلای اتحادیه تهران',
      rateUnit: 'toman',
    });

    expect(quote.price).toBe(286_600);
    expect(quote.changeAmount).toBe(800);
  });

  it('دارایی دلاری را بدون تغییر نگه می‌دارد', () => {
    const quote = buildQuote({
      asset: btc,
      price: 60_581.41,
      changePercent: 4.45,
      sourceName: 'CoinGecko',
    });

    expect(quote.price).toBeCloseTo(60_581.41);
    expect(quote.changeAmount).toBeNull();
    expect(quote.updatedAt).toBeNull();
    expect(quote.quoteCurrency).toBe('USD');
  });
});
