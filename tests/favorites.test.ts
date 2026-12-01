import { describe, expect, it } from 'vitest';
import {
  filterByFavorites,
  mergeFavorites,
  normalizeFavorites,
  parseFavorites,
  parseImportedFavorites,
  serializeFavorites,
  toFavoritesExport,
  toggleFavorite,
} from '@/lib/favorites';

describe('normalizeFavorites', () => {
  it('شناسه‌های تکراری را حذف و مقادیر نامعتبر را دور می‌ریزد', () => {
    expect(normalizeFavorites(['btc', 'btc', 42, '', '  ', 'eth'])).toEqual(['btc', 'eth']);
  });

  it('ورودی غیرآرایه را آرایه خالی می‌کند', () => {
    expect(normalizeFavorites(null)).toEqual([]);
    expect(normalizeFavorites('btc')).toEqual([]);
    expect(normalizeFavorites({ btc: true })).toEqual([]);
  });
});

describe('parseFavorites / serializeFavorites', () => {
  it('رفت و برگشت داده سالم را حفظ می‌کند', () => {
    expect(parseFavorites(serializeFavorites(['eth', 'usd']))).toEqual(['eth', 'usd']);
  });

  it('JSON خراب یا خالی را آرایه خالی می‌دهد', () => {
    expect(parseFavorites('{"oops":1}')).toEqual([]);
    expect(parseFavorites('not json')).toEqual([]);
    expect(parseFavorites(null)).toEqual([]);
  });
});

describe('toggleFavorite', () => {
  it('شناسه جدید را اضافه و شناسه موجود را حذف می‌کند', () => {
    expect(toggleFavorite([], 'btc')).toEqual(['btc']);
    expect(toggleFavorite(['btc', 'eth'], 'eth')).toEqual(['btc']);
  });

  it('آرایه ورودی را تغییر نمی‌دهد', () => {
    const original = ['btc'];
    toggleFavorite(original, 'eth');
    expect(original).toEqual(['btc']);
  });
});

describe('filterByFavorites', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('فقط شناسه‌های انتخاب‌شده را با ترتیب اصلی برمی‌گرداند', () => {
    expect(filterByFavorites(items, ['c', 'a'])).toEqual([{ id: 'a' }, { id: 'c' }]);
  });

  it('با فهرست خالی یا شناسه ناشناس چیزی برنمی‌گرداند', () => {
    expect(filterByFavorites(items, [])).toEqual([]);
    expect(filterByFavorites(items, ['zzz'])).toEqual([]);
  });
});

describe('toFavoritesExport / parseImportedFavorites', () => {
  const now = new Date('2026-12-01T10:00:00.000Z');

  it('فایل خروجی نسخه و تاریخ دارد و رفت و برگشت را حفظ می‌کند', () => {
    const payload = toFavoritesExport(['btc', 'usd'], now);
    expect(payload.version).toBe(1);
    expect(payload.exportedAt).toBe(now.toISOString());
    expect(parseImportedFavorites(JSON.stringify(payload))).toEqual(['btc', 'usd']);
  });

  it('آرایه ساده شناسه‌ها هم پذیرفته می‌شود', () => {
    expect(parseImportedFavorites('["sol","eth"]')).toEqual(['sol', 'eth']);
  });

  it('شناسه‌های ناشناس با فهرست دارایی‌های مجاز حذف می‌شوند', () => {
    const raw = JSON.stringify({ ids: ['btc', 'چیز-نامعتبر', 'eth'] });
    expect(parseImportedFavorites(raw, ['btc', 'eth', 'usd'])).toEqual(['btc', 'eth']);
  });

  it('فایل خراب را آرایه خالی می‌دهد', () => {
    expect(parseImportedFavorites('{')).toEqual([]);
    expect(parseImportedFavorites('{"version":1}')).toEqual([]);
  });
});

describe('mergeFavorites', () => {
  it('بدون تکرار ادغام می‌کند', () => {
    expect(mergeFavorites(['btc', 'eth'], ['eth', 'usd'])).toEqual(['btc', 'eth', 'usd']);
  });

  it('آرایه‌های ورودی را تغییر نمی‌دهد', () => {
    const a = ['btc'];
    const b = ['eth'];
    mergeFavorites(a, b);
    expect(a).toEqual(['btc']);
    expect(b).toEqual(['eth']);
  });
});
