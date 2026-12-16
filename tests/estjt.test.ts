import { describe, expect, it, vi } from 'vitest';
import { ASSETS, ESTJT_SOURCE } from '@/lib/config';
import { DataSourceError } from '@/lib/errors';
import {
  buildEstjtRequestUrl,
  fetchEstjt,
  mapEstjt,
  parseEstjtTimestamp,
  type EstjtPayload,
} from '@/lib/sources/estjt';

const payload: EstjtPayload = {
  success: true,
  data: {
    ID: '2172828',
    date: '2026-12-15 12:20:03',
    date_display: '۲۴ آذر ۱۴۰۵ - ۱۵:۵۰:۰۳',
    GOLD: { value: 3700, compare_value: 9.48, compare_percent: 0.26 },
    IRG17: { value: 107200000, compare_value: -166273.12, compare_percent: 0.15 },
    IRG18: { value: 24747300, compare_value: -38345.8, compare_percent: 0.15 },
    IRG20: { value: 0, compare_value: 0, compare_percent: 0 },
    IRG24: { value: 32993000, compare_value: 1, compare_percent: 0.3 },
    IRCOLD: { value: 244500000, compare_value: -2764722.62, compare_percent: 1.12 },
    IRCNEW: { value: 250200000, compare_value: 967283.07, compare_percent: 0.39 },
    IRC2: { value: 130700000, compare_value: -1801137.98, compare_percent: 1.36 },
    IRC4: { value: 70900000, compare_value: 1072688.48, compare_percent: 1.54 },
    IRCGRAM: { value: 36000000, compare_value: -401137.98, compare_percent: 1.1 },
    SILVER: { value: 0, compare_value: 0, compare_percent: 0 },
  },
};

const estjtAssets = ASSETS.filter((asset) => asset.provider === 'estjt');

describe('parseEstjtTimestamp', () => {
  it('زمان UTC استjt را به ISO تبدیل می‌کند', () => {
    expect(parseEstjtTimestamp('2026-12-15 12:20:03')).toBe('2026-12-15T12:20:03.000Z');
  });

  it('ورودی نامعتبر را رد می‌کند', () => {
    expect(parseEstjtTimestamp('')).toBeNull();
    expect(parseEstjtTimestamp(undefined)).toBeNull();
    expect(parseEstjtTimestamp('2026/12/15 12:20:03')).toBeNull();
  });
});

describe('buildEstjtRequestUrl', () => {
  it('آدرس estjt را با پارامتر یکتا در قالب واسط می‌گذارد', () => {
    const url = buildEstjtRequestUrl(ESTJT_SOURCE, 123456);
    expect(url.startsWith('https://api.allorigins.win/get?url=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('action=tablotala_timer');
    expect(decodeURIComponent(url)).toContain('_=123456');
  });

  it('اگر واسط خالی باشد آدرس مستقیم estjt را برمی‌گرداند', () => {
    const url = buildEstjtRequestUrl({ ...ESTJT_SOURCE, proxyUrl: '' }, 99);
    expect(url.startsWith('https://www.estjt.ir/wp-admin/admin-ajax.php')).toBe(true);
    expect(url).toContain('_=99');
  });
});

describe('mapEstjt', () => {
  it('همه نرخ‌های موجود را تومانی و با علامت درست تغییر برمی‌گرداند', () => {
    const quotes = mapEstjt(payload, ASSETS, 'تابلو طلای اتحادیه تهران');
    const byId = Object.fromEntries(quotes.map((quote) => [quote.id, quote]));

    // قیمت‌ها تومانی‌اند و نباید بر ۱۰ تقسیم شوند
    expect(byId['gold-18'].price).toBe(24_747_300);
    expect(byId['gold-24'].price).toBe(32_993_000);
    expect(byId['mesghal'].price).toBe(107_200_000);
    expect(byId['sekke-emami'].price).toBe(250_200_000);
    expect(byId['sekke-bahar'].price).toBe(244_500_000);
    expect(byId['sekke-nim'].price).toBe(130_700_000);
    expect(byId['sekke-rob'].price).toBe(70_900_000);
    expect(byId['sekke-gerami'].price).toBe(36_000_000);
    expect(quotes).toHaveLength(9);

    // estjt درصد را بدون علامت می‌دهد؛ جهت از compare_value می‌آید
    expect(byId['gold-18'].changePercent).toBeCloseTo(-0.15);
    expect(byId['gold-18'].changeAmount).toBeCloseTo(-38_345.8);
    expect(byId['sekke-emami'].changePercent).toBeCloseTo(0.39);
    expect(byId['gold-24'].changePercent).toBeCloseTo(0.3);
    expect(byId['gold-18'].updatedAt).toBe('2026-12-15T12:20:03.000Z');
    expect(byId['gold-18'].sourceName).toBe('تابلو طلای اتحادیه تهران');
  });

  it('انس جهانی طلا را دلاری نگه می‌دارد', () => {
    const quotes = mapEstjt(payload, ASSETS);
    const ounce = quotes.find((quote) => quote.id === 'gold-ounce');
    expect(ounce?.price).toBeCloseTo(3700);
    expect(ounce?.quoteCurrency).toBe('USD');
    expect(ounce?.changePercent).toBeCloseTo(0.26);
  });

  it('فیلدهای صفر یا ناموجود را حذف می‌کند ولی بقیه را نگه می‌دارد', () => {
    const partial: EstjtPayload = {
      data: { date: '2026-12-15 12:20:03', IRG18: payload.data!.IRG18, IRCGRAM: { value: 0 } },
    };
    const quotes = mapEstjt(partial, ASSETS);
    expect(quotes.map((quote) => quote.id)).toEqual(['gold-18']);
  });

  it('ساختار نامعتبر یا پاسخ بدون نرخ خطا می‌دهد', () => {
    expect(() => mapEstjt({}, ASSETS)).toThrow(DataSourceError);
    expect(() => mapEstjt({ data: { date: '2026-12-15 12:20:03' } }, estjtAssets)).toThrow(
      DataSourceError,
    );
  });
});

describe('fetchEstjt', () => {
  const ok = (body: unknown) => () =>
    Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));

  it('پاسخ پیچیده‌شده در contents (واسط allorigins) را باز می‌کند', async () => {
    const fetchImpl = vi.fn(ok({ contents: JSON.stringify(payload), status: { http_code: 200 } }));
    const result = await fetchEstjt(fetchImpl as unknown as typeof fetch, undefined, ESTJT_SOURCE, 1);
    expect(result.data?.IRG18).toEqual(payload.data!.IRG18);
    const calledUrl = String((fetchImpl.mock.calls[0] as unknown[])[0]);
    expect(calledUrl).toContain('api.allorigins.win/get?url=');
  });

  it('پاسخ خام JSON از واسط شخصی را هم قبول می‌کند', async () => {
    const fetchImpl = vi.fn(ok(payload));
    const config = { ...ESTJT_SOURCE, proxyUrl: 'https://proxy.example/raw?url={url}' };
    const result = await fetchEstjt(fetchImpl as unknown as typeof fetch, undefined, config, 1);
    expect(result.data?.GOLD).toEqual(payload.data!.GOLD);
    expect(String((fetchImpl.mock.calls[0] as unknown[])[0])).toContain('proxy.example/raw?url=');
  });

  it('پاسخ HTTP ناموفق، خطای http با کد وضعیت می‌دهد', async () => {
    const fetchImpl = vi.fn(() =>
      Promise.resolve(new Response('nope', { status: 502 })),
    ) as unknown as typeof fetch;
    await expect(fetchEstjt(fetchImpl, undefined, ESTJT_SOURCE, 1)).rejects.toMatchObject({
      code: 'http',
      status: 502,
    });
  });

  it('وقتی شبکه قطع است خطای network می‌دهد', async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch;
    await expect(fetchEstjt(fetchImpl, undefined, ESTJT_SOURCE, 1)).rejects.toMatchObject({
      code: 'network',
    });
  });

  it('پاسخ نامعتبر را خطای parse می‌داند', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response('<html></html>', { status: 200 })) as unknown as typeof fetch;
    await expect(fetchEstjt(fetchImpl, undefined, ESTJT_SOURCE, 1)).rejects.toMatchObject({
      code: 'parse',
    });

    const badShape = vi.fn(ok({ hello: 'world' })) as unknown as typeof fetch;
    await expect(fetchEstjt(badShape, undefined, ESTJT_SOURCE, 1)).rejects.toMatchObject({
      code: 'parse',
    });
  });
});
