import { describe, expect, it } from 'vitest';
import { normalizeDigits, toNumber } from '@/lib/parse';

describe('toNumber', () => {
  it('عدد با ویرگول هزارگان را می‌خواند', () => {
    expect(toNumber('2,950,000')).toBe(2_950_000);
  });

  it('ارقام فارسی را می‌خواند', () => {
    expect(toNumber('۲٬۹۵۰٬۰۰۰')).toBe(2_950_000);
  });

  it('فاصله و کاراکتر نامرئی را نادیده می‌گیرد', () => {
    expect(toNumber(' 92.27\u00a0')).toBe(92.27);
  });

  it('عدد منفی و درصد منفی را می‌خواند', () => {
    expect(toNumber('-1.42')).toBe(-1.42);
    expect(toNumber('−1.42')).toBe(-1.42);
  });

  it('مقادیر نامعتبر را null می‌دهد تا NaN وارد رابط کاربری نشود', () => {
    expect(toNumber('')).toBeNull();
    expect(toNumber('-')).toBeNull();
    expect(toNumber(undefined)).toBeNull();
    expect(toNumber(null)).toBeNull();
    expect(toNumber('نامشخص')).toBeNull();
    expect(toNumber(Number.NaN)).toBeNull();
  });

  it('عدد واقعی را دست‌نخورده برمی‌گرداند', () => {
    expect(toNumber(60581.41)).toBe(60581.41);
  });
});

describe('normalizeDigits', () => {
  it('ارقام فارسی و عربی را لاتین می‌کند', () => {
    expect(normalizeDigits('۱۲۳٤٥')).toBe('12345');
  });
});
