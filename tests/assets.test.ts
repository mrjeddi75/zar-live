import { describe, expect, it } from 'vitest';
import { ASSETS, CATEGORY_ORDER, assetsOfProvider } from '@/lib/config';

const byCategory = (category: string) => ASSETS.filter((asset) => asset.category === category);

describe('فهرست دارایی‌ها', () => {
  it('۱۳ ارز اصلی را از TGJU پوشش می‌دهد', () => {
    const currencies = byCategory('currency');
    expect(currencies).toHaveLength(13);
    expect(currencies.map((asset) => asset.id)).toEqual([
      'usd',
      'eur',
      'aed',
      'try',
      'gbp',
      'cad',
      'aud',
      'jpy',
      'cny',
      'rub',
      'chf',
      'sar',
      'iqd',
    ]);
    expect(currencies.every((asset) => asset.provider === 'tgju')).toBe(true);
  });

  it('همه نرخ‌های طلا و سکه estjt را دارد', () => {
    const gold = byCategory('gold');
    expect(gold).toHaveLength(8);
    expect(gold.map((asset) => asset.id)).toEqual([
      'gold-18',
      'gold-24',
      'mesghal',
      'sekke-emami',
      'sekke-bahar',
      'sekke-nim',
      'sekke-rob',
      'sekke-gerami',
    ]);
    expect(gold.every((asset) => asset.provider === 'estjt')).toBe(true);
    expect(gold.map((asset) => asset.estjtField)).toEqual([
      'IRG18',
      'IRG24',
      'IRG17',
      'IRCNEW',
      'IRCOLD',
      'IRC2',
      'IRC4',
      'IRCGRAM',
    ]);
  });

  it('در بازار جهانی انس از estjt و نفت، نقره و مس را از TGJU دارد', () => {
    const commodities = byCategory('commodity');
    expect(commodities).toHaveLength(4);
    expect(commodities.map((asset) => asset.id)).toEqual([
      'gold-ounce',
      'oil-brent',
      'silver-ounce',
      'copper',
    ]);
    expect(commodities.find((asset) => asset.id === 'gold-ounce')?.provider).toBe('estjt');
    expect(commodities.find((asset) => asset.id === 'gold-ounce')?.estjtField).toBe('GOLD');
  });

  it('ده رمزارز برتر را از CoinGecko پوشش می‌دهد', () => {
    const crypto = byCategory('crypto');
    expect(crypto).toHaveLength(10);
    expect(crypto.map((asset) => asset.coingeckoId)).toEqual([
      'bitcoin',
      'ethereum',
      'tether',
      'binancecoin',
      'solana',
      'ripple',
      'dogecoin',
      'cardano',
      'tron',
      'the-open-network',
    ]);
  });

  it('نرخ‌های estjt کلید پشتیبان TGJU دارند تا قطعی estjt بخش طلا را از کار نیندازد', () => {
    const fallbackKeys = ASSETS.filter(
      (asset) => asset.provider === 'estjt' && asset.tgjuFallbackKey,
    ).map((asset) => asset.tgjuFallbackKey);
    expect(fallbackKeys).toEqual([
      'tgju_gold_irg18',
      'mesghal',
      'sekee',
      'sekeb',
      'nim',
      'rob',
      'gerami',
      'ons',
    ]);
  });

  it('هر دارایی به یک منبع معلوم نسبت داده شده و شناسه‌ها یکتا هستند', () => {
    const ids = ASSETS.map((asset) => asset.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const asset of ASSETS) {
      if (asset.provider === 'estjt') expect(asset.estjtField).toBeTruthy();
      if (asset.provider === 'tgju') expect(asset.tgjuKey).toBeTruthy();
      if (asset.provider === 'coingecko') expect(asset.coingeckoId).toBeTruthy();
    }
    expect(assetsOfProvider('estjt')).toHaveLength(9);
    expect(assetsOfProvider('tgju')).toHaveLength(16);
    expect(assetsOfProvider('coingecko')).toHaveLength(10);
    expect(CATEGORY_ORDER).toEqual(['currency', 'gold', 'commodity', 'crypto']);
  });
});
