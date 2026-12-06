import { describe, expect, it } from 'vitest';
import {
  bubblePercent,
  coinIntrinsicToman,
  freshnessOf,
  withDerivedMetrics,
} from '@/lib/derived';
import type { CategoryResult, Quote } from '@/lib/types';

const makeQuote = (partial: Partial<Quote> & Pick<Quote, 'id' | 'labelFa' | 'price'>): Quote => ({
  unitFa: 'تومان',
  category: 'gold',
  quoteCurrency: 'IRT',
  changePercent: 0,
  changeAmount: null,
  updatedAt: null,
  sourceName: 'TGJU',
  ...partial,
});

describe('freshnessOf', () => {
  const now = Date.parse('2026-12-01T10:00:00.000Z');

  it('ردیف‌های ساعت ۰۰:۰۰ تهران را «نرخ روزانه» می‌داند', () => {
    // 2026-12-01 00:00 به وقت تهران
    expect(freshnessOf('2026-11-30T20:30:00.000Z', now)).toBe('daily');
  });

  it('داده تازه را live و داده کهنه را stale می‌داند', () => {
    expect(freshnessOf('2026-12-01T09:55:00.000Z', now)).toBe('live');
    expect(freshnessOf('2026-12-01T06:30:00.000Z', now)).toBe('stale');
  });

  it('روزانه قدیمی کهنه و زمان آینده نامعلوم است', () => {
    expect(freshnessOf('2026-11-29T20:30:00.000Z', now)).toBe('stale');
    expect(freshnessOf('2026-12-01T10:05:00.000Z', now)).toBe('unknown');
  });

  it('زمان ناموجود را unknown می‌دهد', () => {
    expect(freshnessOf(null, now)).toBe('unknown');
    expect(freshnessOf('نامعتبر', now)).toBe('unknown');
  });
});

describe('coinIntrinsicToman', () => {
  it('ارزش ذاتی یک سکه تمام را از انس و دلار حساب می‌کند', () => {
    const value = coinIntrinsicToman(8.133, 0.9, 3600, 3_000_000);
    const expected = (3600 / 31.1034768) * 8.133 * 0.9 * 3_000_000;
    expect(value).toBeCloseTo(expected, 0);
  });

  it('ورودی نامعتبر را رد می‌کند', () => {
    expect(coinIntrinsicToman(0, 0.9, 3600, 3_000_000)).toBeNull();
    expect(coinIntrinsicToman(8.133, 0.9, Number.NaN, 3_000_000)).toBeNull();
    expect(coinIntrinsicToman(8.133, 0.9, 3600, -1)).toBeNull();
  });
});

describe('bubblePercent', () => {
  it('اختلاف قیمت بازار با ارزش ذاتی را درصدی می‌دهد', () => {
    expect(bubblePercent(2_600_000_000, 2_500_000_000)).toBeCloseTo(4, 5);
    expect(bubblePercent(2_400_000_000, 2_500_000_000)).toBeCloseTo(-4, 5);
  });

  it('برای ارزش ذاتی صفر null می‌دهد', () => {
    expect(bubblePercent(100, 0)).toBeNull();
  });
});

describe('withDerivedMetrics', () => {
  const results: CategoryResult[] = [
    {
      category: 'currency',
      error: null,
      sourceName: 'TGJU',
      quotes: [makeQuote({ id: 'usd', labelFa: 'دلار', price: 3_000_000, category: 'currency' })],
    },
    {
      category: 'commodity',
      error: null,
      sourceName: 'TGJU',
      quotes: [makeQuote({ id: 'gold-ounce', labelFa: 'انس طلا', price: 3600, category: 'commodity' })],
    },
    {
      category: 'gold',
      error: null,
      sourceName: 'TGJU',
      quotes: [
        makeQuote({ id: 'sekke-emami', labelFa: 'سکه امامی', price: 2_600_000_000 }),
        makeQuote({ id: 'parsian-1g', labelFa: 'پارسیان', price: 272_800_000 }),
      ],
    },
  ];

  it('برای سکه‌های نقدی حباب حساب می‌کند', () => {
    const now = Date.parse('2026-12-01T10:00:00Z');
    const fresh = results.map((result) => ({ ...result, quotes: result.quotes.map((quote) => ({ ...quote, updatedAt: '2026-12-01T09:55:00Z' })) }));
    const enriched = withDerivedMetrics(fresh, now);
    const gold = enriched.find((result) => result.category === 'gold');
    const emami = gold?.quotes.find((quote) => quote.id === 'sekke-emami');
    const parsian = gold?.quotes.find((quote) => quote.id === 'parsian-1g');

    expect(typeof emami?.bubblePercent).toBe('number');
    expect(parsian?.bubblePercent).toBeUndefined();
  });

  it('برای نرخ‌های بدون زمان حباب نشان نمی‌دهد', () => {
    expect(withDerivedMetrics(results)[2].quotes[0].bubblePercent).toBeNull();
  });

  it('بدون نرخ دلار یا انس، چیزی تغییر نمی‌کند', () => {
    const withoutUsd = results.filter((result) => result.category !== 'currency');
    const enriched = withDerivedMetrics(withoutUsd);
    const emami = enriched
      .find((result) => result.category === 'gold')
      ?.quotes.find((quote) => quote.id === 'sekke-emami');
    expect(emami?.bubblePercent).toBeUndefined();
  });
});
