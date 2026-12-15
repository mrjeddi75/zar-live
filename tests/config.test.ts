import { describe, expect, it } from 'vitest';
import { parseRefreshInterval, REFRESH_INTERVAL_MS } from '@/lib/config';

describe('parseRefreshInterval', () => {
  it('مقدار خالی، غیرعددی یا کوچک را به پیش‌فرض برمی‌گرداند', () => {
    expect(parseRefreshInterval(undefined)).toBe(60_000);
    expect(parseRefreshInterval('')).toBe(60_000);
    expect(parseRefreshInterval('nan')).toBe(60_000);
    expect(parseRefreshInterval(-5)).toBe(60_000);
    expect(parseRefreshInterval(5_000)).toBe(60_000);
    expect(parseRefreshInterval(Number.NaN)).toBe(60_000);
  });

  it('مقدار معتبر را نگه می‌دارد', () => {
    expect(parseRefreshInterval('90000')).toBe(90_000);
    expect(parseRefreshInterval(120_000)).toBe(120_000);
    expect(Number.isFinite(REFRESH_INTERVAL_MS)).toBe(true);
  });
});
