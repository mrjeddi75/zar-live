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
      p: '2,950,000',
      h: '3,000,000',
      l: '2,950,000',
      d: '0',
      dp: 0,
      ts: '2026-11-30 00:00:00',
    },
    price_eur: { p: '3,248,800', d: '67400', dp: 2.07, ts: '2026-11-30 00:00:00' },
    geram18: { p: '257,853,000', d: '0', dp: 0, ts: '2026-11-30 00:00:00' },
    sekee: { p: '2,620,050,000', d: '0', dp: 0, ts: '2026-11-30 00:00:00' },
    sekeb: { p: '2,559,650,000', d: '0', dp: 0, ts: '2026-11-30 00:00:00' },
    nim: { p: '1,392,300,000', d: '0', dp: 0, ts: '2026-11-30 00:00:00' },
    rob: { p: '750,800,000', d: '0', dp: 0, ts: '2026-11-30 00:00:00' },
    oil_brent: { p: '92.27', d: '1.4423', dp: 1.59, ts: '2026-12-01 10:58:35' },
    ons: { p: '3,637.04', d: '8.06', dp: 0.22, ts: '2026-12-01 10:57:53' },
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
  it('همه دارایی‌های موجود را با قیمت، درصد تغییر و زمان برمی‌گرداند', () => {
    const quotes = mapTgjuSnapshot(snapshot, ASSETS);
    const byId = Object.fromEntries(quotes.map((quote) => [quote.id, quote]));

    expect(quotes).toHaveLength(9);
    expect(byId['usd'].price).toBe(295_000);
    expect(byId['usd'].quoteCurrency).toBe('IRT');
    expect(byId['eur'].changePercent).toBeCloseTo(2.07);
    expect(byId['oil-brent'].price).toBeCloseTo(92.27);
    expect(byId['oil-brent'].updatedAt).toBe('2026-12-01T07:28:35.000Z');
    expect(byId['usd'].sourceName).toBe('TGJU');
  });

  it('نرخ‌های ریالی را به تومان تبدیل می‌کند و کالاهای دلاری را دست نمی‌زند', () => {
    const quotes = mapTgjuSnapshot(snapshot, ASSETS);
    const byId = Object.fromEntries(quotes.map((quote) => [quote.id, quote]));

    expect(byId['gold-18'].price).toBe(25_785_300);
    expect(byId['sekke-emami'].price).toBe(262_005_000);
    // مقدار تغییر هم مثل قیمت از ریال به تومان می‌رود
    expect(byId['eur'].changeAmount).toBe(6_740);
    expect(byId['oil-brent'].changeAmount).toBeCloseTo(1.4423);
  });

  it('دارایی‌های غایب در پاسخ را حذف می‌کند ولی بقیه را نگه می‌دارد', () => {
    const partial: TgjuSnapshot = { current: { price_dollar_rl: snapshot.current!.price_dollar_rl } };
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
    expect(result.current?.price_dollar_rl?.p).toBe('2,950,000');
  });
});
