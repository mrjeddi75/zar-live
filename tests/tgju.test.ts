import { describe, expect, it, vi } from 'vitest';
import { ASSETS, TGJU_SOURCE } from '@/lib/config';
import { DataSourceError } from '@/lib/errors';
import {
  fetchTgjuSnapshot,
  mapTgjuSnapshot,
  parseTehranTimestamp,
  parseUpdatedAtFromEnglish,
  type TgjuSnapshot,
} from '@/lib/sources/tgju';

const snapshot: TgjuSnapshot = {
  current: {
    price_dollar_rl: {
      p: '2,849,800',
      h: '3,000,000',
      l: '2,800,000',
      d: '2,300',
      dp: 0.08,
      ts: '2026-12-15 15:51:05',
    },
    price_eur: { p: '3,073,700', d: '8,300', dp: 0.27, ts: '2026-12-15 15:51:08' },
    price_iqd: { p: '1,832', d: '4', dp: 0.22, ts: '2026-12-15 15:49:34' },
    oil_brent: { p: '84.02', d: '0.9', dp: 1.09, ts: '2026-12-15 15:50:47' },
    silver: { p: '42.68', d: '0.74', dp: 1.76, ts: '2026-12-15 15:50:40' },
    'basemetal-copper': { p: '5.2169', d: '0.025', dp: 0.49, ts: '2026-12-15 15:49:30' },
  },
};

describe('parseTehranTimestamp', () => {
  it('زمان ایران را با آفست ثابت +03:30 به ISO تبدیل می‌کند', () => {
    expect(parseTehranTimestamp('2026-12-01 10:58:16')).toBe('2026-12-01T07:28:16.000Z');
  });

  it('ورودی نامعتبر را رد می‌کند', () => {
    expect(parseTehranTimestamp('')).toBeNull();
    expect(parseTehranTimestamp('2026/12/01')).toBeNull();
  });
});

describe('parseUpdatedAtFromEnglish', () => {
  it('ساعت بدون تاریخ را با تاریخ امروز تهران ترکیب می‌کند', () => {
    const now = new Date('2026-12-01T07:30:00.000Z');
    expect(parseUpdatedAtFromEnglish('10:58:16', now)).toBe('2026-12-01T07:28:16.000Z');
  });

  it('ورودی نامعتبر را رد می‌کند', () => {
    expect(parseUpdatedAtFromEnglish(undefined)).toBeNull();
    expect(parseUpdatedAtFromEnglish('30 Nov')).toBeNull();
  });
});

describe('mapTgjuSnapshot', () => {
  it('ارزها و کالاهای موجود را با قیمت، درصد تغییر و زمان برمی‌گرداند', () => {
    const quotes = mapTgjuSnapshot(snapshot, ASSETS);
    const byId = Object.fromEntries(quotes.map((quote) => [quote.id, quote]));

    expect(quotes).toHaveLength(6);
    expect(byId['usd'].price).toBe(284_980);
    expect(byId['usd'].quoteCurrency).toBe('IRT');
    expect(byId['eur'].changePercent).toBeCloseTo(0.27);
    expect(byId['iqd'].price).toBeCloseTo(183.2);
    expect(byId['oil-brent'].price).toBeCloseTo(84.02);
    expect(byId['oil-brent'].updatedAt).toBe('2026-12-15T12:20:47.000Z');
    expect(byId['usd'].sourceName).toBe('TGJU');
  });

  it('نرخ‌های ریالی را به تومان تبدیل می‌کند و کالاهای دلاری را دست نمی‌زند', () => {
    const quotes = mapTgjuSnapshot(snapshot, ASSETS);
    const byId = Object.fromEntries(quotes.map((quote) => [quote.id, quote]));

    expect(byId['usd'].price).toBe(284_980);
    // مقدار تغییر هم مثل قیمت از ریال به تومان می‌رود
    expect(byId['eur'].changeAmount).toBe(830);
    expect(byId['oil-brent'].changeAmount).toBeCloseTo(0.9);
    expect(byId['silver-ounce'].price).toBeCloseTo(42.68);
    expect(byId['copper'].price).toBeCloseTo(5.2169);
  });

  it('دارایی‌های غایب در پاسخ را حذف می‌کند ولی بقیه را نگه می‌دارد', () => {
    const partial: TgjuSnapshot = {
      current: { price_dollar_rl: snapshot.current!.price_dollar_rl },
    };
    const quotes = mapTgjuSnapshot(partial, ASSETS);
    expect(quotes.map((quote) => quote.id)).toEqual(['usd']);
  });

  it('وقتی هیچ نرخی خوانده نشود خطای «خالی» می‌دهد', () => {
    expect(() => mapTgjuSnapshot({ current: {} }, ASSETS)).toThrow(DataSourceError);
  });
});

describe('fetchTgjuSnapshot', () => {
  it('در پاسخ HTTP ناموفق، خطای http با کد وضعیت می‌دهد', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response('nope', { status: 503 })) as unknown as typeof fetch;
    await expect(fetchTgjuSnapshot(fetchImpl, undefined, TGJU_SOURCE)).rejects.toMatchObject({
      code: 'http',
      status: 503,
    });
  });

  it('وقتی شبکه قطع است خطای network می‌دهد', async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch;
    await expect(fetchTgjuSnapshot(fetchImpl, undefined, TGJU_SOURCE)).rejects.toMatchObject({
      code: 'network',
    });
  });

  it('پاسخ JSON نامعتبر را خطای parse می‌داند', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response('<html></html>', { status: 200 })) as unknown as typeof fetch;
    await expect(fetchTgjuSnapshot(fetchImpl, undefined, TGJU_SOURCE)).rejects.toMatchObject({
      code: 'parse',
    });
  });

  it('پاسخ سالم را برمی‌گرداند', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify(snapshot), { status: 200 }),
      ) as unknown as typeof fetch;
    const result = await fetchTgjuSnapshot(fetchImpl, undefined, TGJU_SOURCE);
    expect(result.current?.price_dollar_rl?.p).toBe('2,849,800');
  });
});
