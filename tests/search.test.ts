import { describe, expect, it } from 'vitest';
import { filterQuotes, matchesQuery, normalizeSearchText, sortQuotes } from '@/lib/search';
import type { Quote } from '@/lib/types';

const quote = (id: string, labelFa: string, changePercent: number | null): Quote => ({
  id,
  labelFa,
  unitFa: 'تومان',
  category: 'currency',
  price: 1000,
  quoteCurrency: 'IRT',
  changePercent,
  changeAmount: null,
  updatedAt: null,
  sourceName: 'TGJU',
});

const quotes = [
  quote('usd', 'دلار آمریکا', 0.5),
  quote('eur', 'یورو', -1.2),
  quote('gold-18', 'طلای ۱۸ عیار (هر گرم)', 2.4),
  quote('parsian-1g', 'سکه ۱ گرمی پارسیان', null),
];

describe('normalizeSearchText', () => {
  it('ارقام فارسی و نیم‌فاصله را یکدست می‌کند', () => {
    expect(normalizeSearchText('طلای ۱۸\u200cعیار')).toBe('طلای 18 عیار');
  });

  it('ی و ک عربی را به فارسی تبدیل می‌کند', () => {
    expect(normalizeSearchText('علي')).toBe('علی');
    expect(normalizeSearchText('كاردانو')).toBe('کاردانو');
  });
});

describe('matchesQuery', () => {
  it('بخشی از نام را پیدا می‌کند', () => {
    expect(matchesQuery({ id: 'gold-18', labelFa: 'طلای ۱۸ عیار (هر گرم)' }, 'طلا')).toBe(true);
    expect(matchesQuery({ id: 'btc', labelFa: 'بیت‌کوین' }, 'bitcoin')).toBe(false);
  });

  it('چند کلمه را با هم می‌سنجد', () => {
    expect(matchesQuery({ id: 'gold-18', labelFa: 'طلای ۱۸ عیار' }, '۱۸ عیار')).toBe(true);
    expect(matchesQuery({ id: 'gold-18', labelFa: 'طلای ۱۸ عیار' }, '۲۴ عیار')).toBe(false);
  });

  it('عبارت خالی همه را می‌پذیرد', () => {
    expect(matchesQuery({ id: 'usd', labelFa: 'دلار' }, '   ')).toBe(true);
  });
});

describe('filterQuotes', () => {
  it('فقط موارد منطبق را برمی‌گرداند', () => {
    expect(filterQuotes(quotes, 'سکه').map((item) => item.id)).toEqual(['parsian-1g']);
  });

  it('بدون عبارت، همه را دست‌نخورده می‌دهد', () => {
    expect(filterQuotes(quotes, '')).toHaveLength(4);
  });
});

describe('sortQuotes', () => {
  it('بیشترین رشد و بیشترین افت را درست مرتب می‌کند', () => {
    expect(sortQuotes(quotes, 'change-desc').map((item) => item.id)).toEqual([
      'gold-18',
      'usd',
      'eur',
      'parsian-1g',
    ]);
    expect(sortQuotes(quotes, 'change-asc').map((item) => item.id)).toEqual([
      'eur',
      'usd',
      'gold-18',
      'parsian-1g',
    ]);
  });

  it('در حالت پیش‌فرض ترتیب ورودی حفظ می‌شود', () => {
    expect(sortQuotes(quotes, 'default')).toEqual(quotes);
  });

  it('آرایه ورودی را تغییر نمی‌دهد', () => {
    const before = [...quotes];
    sortQuotes(quotes, 'change-desc');
    expect(quotes).toEqual(before);
  });
});
