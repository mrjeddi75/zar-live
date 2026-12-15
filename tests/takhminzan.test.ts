import { describe, expect, it, vi } from 'vitest';
import { ASSETS, TAKHMINZAN_SOURCE } from '@/lib/config';
import { DataSourceError } from '@/lib/errors';
import {
  fetchTakhminzan,
  mapTakhminzan,
  parseTakhminzanTimestamp,
  type TakhminzanPayload,
} from '@/lib/sources/takhminzan';

const payload: TakhminzanPayload = {
  USD: {
    symbol: 'USD',
    close: '286600',
    closeChgPer: 0.28,
    changeReferencePrice: '285800',
    lastTradeDate: '2026/12/15',
    lastTradeTime: '14:53:12',
    title: 'دلار',
    category: 'ارز آزاد',
  },
  Gold18: {
    symbol: 'Gold18',
    close: '24782000',
    closeChgPer: 2.52,
    changeReferencePrice: '24172000',
    lastTradeDate: '2026/12/15',
    lastTradeTime: '14:53:12',
    title: 'طلای ۱۸ عیار / 750',
    category: 'طلا',
  },
  IMCOIN: {
    symbol: 'IMCOIN',
    close: '250800000',
    closeChgPer: 2.41,
    changeReferencePrice: '244900000',
    lastTradeDate: '2026/12/15',
    lastTradeTime: '14:53:12',
    title: 'سکه امامی',
    category: 'سکه نقدی',
  },
  PARSIAN_1000: {
    symbol: 'PARSIAN_1000',
    close: '25440000',
    closeChgPer: -3.49,
    changeReferencePrice: '26360000',
    lastTradeDate: '2026/12/15',
    lastTradeTime: '11:17:02',
    title: 'سکه پارسیان ۱٬۰۰۰ میلی‌گرم',
    category: 'سکه پارسیان',
  },
  BRENT: {
    symbol: 'BRENT',
    close: '83.76',
    closeChgPer: -1.39,
    changeReferencePrice: '84.94',
    lastTradeDate: '2026/12/15',
    lastTradeTime: '14:52:25',
    title: 'نفت برنت',
    category: 'انرژی جهانی',
  },
  XAU: {
    symbol: 'XAU',
    close: '3697',
    closeChgPer: 0.85,
    changeReferencePrice: '3665.87',
    lastTradeDate: '2026/12/15',
    lastTradeTime: '14:53:12',
    title: 'انس طلا',
    category: 'انس های جهانی',
  },
  marketDetails: { something: true },
  formatted: { something: true },
};

const takhminzanAssets = ASSETS.filter((asset) => asset.provider === 'takhminzan');

describe('parseTakhminzanTimestamp', () => {
  it('تاریخ و ساعت ایران را با آفست ثابت +03:30 به ISO تبدیل می‌کند', () => {
    expect(parseTakhminzanTimestamp('2026/12/15', '14:53:12')).toBe('2026-12-15T11:23:12.000Z');
  });

  it('ورودی نامعتبر را رد می‌کند', () => {
    expect(parseTakhminzanTimestamp('', '14:53:12')).toBeNull();
    expect(parseTakhminzanTimestamp('2026/12/15', '')).toBeNull();
    expect(parseTakhminzanTimestamp('2026-12-15', '14:53:12')).toBeNull();
    expect(parseTakhminzanTimestamp('2026/12/15', 'بعدازظهر')).toBeNull();
  });
});

describe('mapTakhminzan', () => {
  it('دارایی‌های موجود را با قیمت تومانی، درصد و مقدار تغییر برمی‌گرداند', () => {
    const quotes = mapTakhminzan(payload, ASSETS, 'تخمین‌زن');
    const byId = Object.fromEntries(quotes.map((quote) => [quote.id, quote]));

    // قیمت تخمین‌زن از ابتدا تومانی است و نباید بر ۱۰ تقسیم شود
    expect(byId['usd'].price).toBe(286_600);
    expect(byId['usd'].quoteCurrency).toBe('IRT');
    expect(byId['usd'].changePercent).toBeCloseTo(0.28);
    expect(byId['usd'].changeAmount).toBe(800);
    expect(byId['gold-18'].price).toBe(24_782_000);
    expect(byId['gold-18'].changeAmount).toBe(610_000);
    expect(byId['sekke-emami'].price).toBe(250_800_000);
    expect(byId['parsian-1g'].price).toBe(25_440_000);
    expect(byId['parsian-1g'].changeAmount).toBe(-920_000);
    expect(byId['gold-18'].updatedAt).toBe('2026-12-15T11:23:12.000Z');
    expect(byId['parsian-1g'].updatedAt).toBe('2026-12-15T07:47:02.000Z');
    expect(byId['usd'].sourceName).toBe('تخمین‌زن');
  });

  it('کالاهای دلاری را بدون تغییر واحد نگه می‌دارد', () => {
    const quotes = mapTakhminzan(payload, ASSETS);
    const byId = Object.fromEntries(quotes.map((quote) => [quote.id, quote]));

    expect(byId['oil-brent'].price).toBeCloseTo(83.76);
    expect(byId['oil-brent'].quoteCurrency).toBe('USD');
    expect(byId['gold-ounce'].price).toBeCloseTo(3697);
    expect(quotes).toHaveLength(6);
  });

  it('دارایی‌های غایب در پاسخ را حذف می‌کند ولی بقیه را نگه می‌دارد', () => {
    const partial: TakhminzanPayload = { USD: payload.USD };
    const quotes = mapTakhminzan(partial, ASSETS);
    expect(quotes.map((quote) => quote.id)).toEqual(['usd']);
  });

  it('کلیدهای غیرردیفی مثل marketDetails را نادیده می‌گیرد', () => {
    expect(() =>
      mapTakhminzan(
        { marketDetails: payload.marketDetails, formatted: payload.formatted },
        takhminzanAssets,
      ),
    ).toThrow(DataSourceError);
  });

  it('وقتی هیچ نرخی خوانده نشود خطای «خالی» می‌دهد', () => {
    expect(() => mapTakhminzan({}, ASSETS)).toThrow(DataSourceError);
  });
});

describe('fetchTakhminzan', () => {
  it('در پاسخ HTTP ناموفق، خطای http با کد وضعیت می‌دهد', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response('nope', { status: 503 })) as unknown as typeof fetch;
    await expect(fetchTakhminzan(fetchImpl, undefined, TAKHMINZAN_SOURCE)).rejects.toMatchObject({
      code: 'http',
      status: 503,
    });
  });

  it('وقتی شبکه قطع است خطای network می‌دهد', async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch;
    await expect(fetchTakhminzan(fetchImpl, undefined, TAKHMINZAN_SOURCE)).rejects.toMatchObject({
      code: 'network',
    });
  });

  it('پاسخ JSON نامعتبر را خطای parse می‌داند', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response('<html></html>', { status: 200 })) as unknown as typeof fetch;
    await expect(fetchTakhminzan(fetchImpl, undefined, TAKHMINZAN_SOURCE)).rejects.toMatchObject({
      code: 'parse',
    });
  });

  it('پاسخ سالم را برمی‌گرداند', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 })) as unknown as typeof fetch;
    const result = await fetchTakhminzan(fetchImpl, undefined, TAKHMINZAN_SOURCE);
    expect((result.USD as { close?: string }).close).toBe('286600');
  });
});
