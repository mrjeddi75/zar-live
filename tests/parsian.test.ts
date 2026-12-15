import { describe, expect, it, vi } from 'vitest';
import { ASSETS } from '@/lib/config';
import {
  cellText,
  fetchParsianTable,
  mapParsianTable,
  resolveRecentJalaliDate,
  type ParsianTable,
} from '@/lib/sources/tgjuParsian';

const table: ParsianTable = {
  data: [
    ['<a href="profile/x">سکه پارسیان ۰/۹۰۰</a>', '<span dir="ltr">244,550,000</span>', '۷ آذر', '0', '-', '244,550,000'],
    ['<a href="profile/y">سکه پارسیان ۱/۰۰۰</a>', '<span dir="ltr">272,800,000</span>', '۸ آذر', '0', '-', '272,800,000'],
    ['<a href="profile/z">سکه پارسیان ۱/۱۰۰</a>', '<span dir="ltr">299,600,000</span>', '۸ آذر', '0', '-', '299,600,000'],
  ],
};

const parsianAssets = ASSETS.filter((asset) => asset.provider === 'tgju-parsian');

describe('cellText', () => {
  it('تگ‌های HTML را حذف و فاصله‌ها را تمیز می‌کند', () => {
    expect(cellText('<span dir="ltr">272,800,000</span>')).toBe('272,800,000');
    expect(cellText('  سکه   پارسیان ')).toBe('سکه پارسیان');
    expect(cellText(undefined)).toBe('');
  });
});

describe('resolveRecentJalaliDate', () => {
  const now = new Date('2026-12-01T08:00:00.000Z');

  it('تاریخ شمسی بدون سال را به تاریخ میلادی اخیر تبدیل می‌کند', () => {
    expect(resolveRecentJalaliDate('۸ آذر', now)).toBe('2026-11-28T20:30:00.000Z');
    expect(resolveRecentJalaliDate('۱۰ آذر', now)).toBe('2026-11-30T20:30:00.000Z');
  });

  it('برای تاریخ نامعتبر null می‌دهد', () => {
    expect(resolveRecentJalaliDate('', now)).toBeNull();
    expect(resolveRecentJalaliDate('ماه نامعلوم', now)).toBeNull();
    expect(resolveRecentJalaliDate('۱ فروردین', now)).toBeNull();
  });
});

describe('mapParsianTable', () => {
  const now = new Date('2026-12-01T08:00:00.000Z');

  it('سکه ۱ گرمی پارسیان را با قیمت و زمان پیدا می‌کند', () => {
    const quotes = mapParsianTable(table, parsianAssets, 'TGJU', now);
    expect(quotes).toHaveLength(1);
    expect(quotes[0].id).toBe('parsian-1g');
    // قیمت جدول ریالی است: ۲۷۲٬۸۰۰٬۰۰۰ ریال = ۲۷٬۲۸۰٬۰۰۰ تومان
    expect(quotes[0].price).toBe(27_280_000);
    expect(quotes[0].updatedAt).toBe('2026-11-28T20:30:00.000Z');
    expect(quotes[0].changePercent).toBeNull();
  });

  it('وقتی ردیف مورد نظر نباشد خطا می‌دهد', () => {
    expect(() =>
      mapParsianTable({ data: [['سکه پارسیان ۰/۱۰۰', '30,300,000', '۷ آذر', '0', '-']] }, parsianAssets),
    ).toThrowError();
  });
});

describe('fetchParsianTable', () => {
  it('خطای HTTP را گزارش می‌کند', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response('err', { status: 502 })) as unknown as typeof fetch;
    await expect(fetchParsianTable(fetchImpl)).rejects.toMatchObject({ code: 'http', status: 502 });
  });

  it('پاسخ بدون آرایه data را خطای parse می‌داند', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ nope: true }), { status: 200 })) as unknown as typeof fetch;
    await expect(fetchParsianTable(fetchImpl)).rejects.toMatchObject({ code: 'parse' });
  });

  it('جدول سالم را برمی‌گرداند', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(table), { status: 200 })) as unknown as typeof fetch;
    const result = await fetchParsianTable(fetchImpl);
    expect(result.data).toHaveLength(3);
  });
});
