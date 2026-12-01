import { describe, expect, it } from 'vitest';
import {
  changeTone,
  formatPercent,
  formatPrice,
  formatRelativeTime,
  formatTime,
} from '@/lib/format';

describe('changeTone', () => {
  it('جهت تغییر را برای رنگ‌آمیزی مشخص می‌کند', () => {
    expect(changeTone(2.5)).toBe('up');
    expect(changeTone(-0.4)).toBe('down');
    expect(changeTone(0)).toBe('flat');
    expect(changeTone(null)).toBe('flat');
  });
});

describe('formatPercent', () => {
  it('علامت مثبت و منفی را نشان می‌دهد', () => {
    expect(formatPercent(2.34)).toContain('+');
    expect(formatPercent(-1.2)).toContain('−');
    expect(formatPercent(2.34)).toContain('٪');
  });

  it('برای مقدار ناموجود خط تیره می‌گذارد', () => {
    expect(formatPercent(null)).toBe('—');
    expect(formatPercent(Number.NaN)).toBe('—');
  });
});

describe('formatPrice', () => {
  it('تومان را بدون اعشار نمایش می‌دهد', () => {
    expect(formatPrice(2_950_000, { quoteCurrency: 'IRT' })).not.toContain('٫');
  });

  it('دلار را با دو رقم اعشار نمایش می‌دهد', () => {
    expect(formatPrice(92.27, { quoteCurrency: 'USD' })).toContain('۲۷');
  });

  it('مقدار ناموجود را خط تیره می‌کند', () => {
    expect(formatPrice(null, { quoteCurrency: 'USD' })).toBe('—');
    expect(formatPrice(Number.NaN, { quoteCurrency: 'IRT' })).toBe('—');
  });
});

describe('formatTime', () => {
  it('ساعت را به وقت تهران نمایش می‌دهد', () => {
    const text = formatTime('2026-12-01T07:28:00.000Z');
    expect(text).toBe('۱۰:۵۸');
  });

  it('برای زمان نامعتبر خط تیره می‌گذارد', () => {
    expect(formatTime(null)).toBe('—');
    expect(formatTime('not-a-date')).toBe('—');
  });
});

describe('formatRelativeTime', () => {
  const now = Date.parse('2026-12-01T10:00:00.000Z');

  it('ثانیه‌های نزدیک را «همین حالا» می‌گوید', () => {
    expect(formatRelativeTime('2026-12-01T09:59:30.000Z', now)).toBe('همین حالا');
  });

  it('دقیقه و ساعت و روز را درست حساب می‌کند', () => {
    expect(formatRelativeTime('2026-12-01T09:55:00.000Z', now)).toContain('دقیقه');
    expect(formatRelativeTime('2026-12-01T06:00:00.000Z', now)).toContain('ساعت');
    expect(formatRelativeTime('2026-11-29T10:00:00.000Z', now)).toContain('روز');
  });

  it('برای زمان ناموجود خط تیره می‌گذارد', () => {
    expect(formatRelativeTime(null, now)).toBe('—');
  });
});
