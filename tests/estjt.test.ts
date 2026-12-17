import { describe, expect, it, vi } from 'vitest';
import { ASSETS, ESTJT_SOURCE, parseEstjtProxyUrls } from '@/lib/config';
import { DataSourceError } from '@/lib/errors';
import {
  buildEstjtRequestUrls,
  extractEstjtPayload,
  fetchEstjt,
  mapEstjt,
  parseEstjtTimestamp,
  type EstjtPayload,
} from '@/lib/sources/estjt';

const payload: EstjtPayload = {
  success: true,
  data: {
    ID: '2172828',
    date: '2026-12-15 12:20:03',
    date_display: '۲۴ آذر ۱۴۰۵ - ۱۵:۵۰:۰۳',
    GOLD: { value: 3700, compare_value: 9.48, compare_percent: 0.26 },
    IRG17: { value: 107200000, compare_value: -166273.12, compare_percent: 0.15 },
    IRG18: { value: 24747300, compare_value: -38345.8, compare_percent: 0.15 },
    IRG20: { value: 0, compare_value: 0, compare_percent: 0 },
    IRG24: { value: 32993000, compare_value: 1, compare_percent: 0.3 },
    IRCOLD: { value: 244500000, compare_value: -2764722.62, compare_percent: 1.12 },
    IRCNEW: { value: 250200000, compare_value: 967283.07, compare_percent: 0.39 },
    IRC2: { value: 130700000, compare_value: -1801137.98, compare_percent: 1.36 },
    IRC4: { value: 70900000, compare_value: 1072688.48, compare_percent: 1.54 },
    IRCGRAM: { value: 36000000, compare_value: -401137.98, compare_percent: 1.1 },
    SILVER: { value: 0, compare_value: 0, compare_percent: 0 },
  },
};

const estjtAssets = ASSETS.filter((asset) => asset.provider === 'estjt');
const directOnly = { ...ESTJT_SOURCE, proxyUrls: [] };

describe('parseEstjtProxyUrls', () => {
  it('پیش‌فرض دو واسط دارد و رشته خالی یعنی بدون واسط', () => {
    expect(parseEstjtProxyUrls(undefined)).toHaveLength(2);
    expect(parseEstjtProxyUrls('')).toEqual([]);
    expect(parseEstjtProxyUrls('https://a.example/{url}, https://b.example/{rawUrl}')).toEqual([
      'https://a.example/{url}',
      'https://b.example/{rawUrl}',
    ]);
  });
});

describe('parseEstjtTimestamp', () => {
  it('زمان UTC استjt را به ISO تبدیل می‌کند', () => {
    expect(parseEstjtTimestamp('2026-12-15 12:20:03')).toBe('2026-12-15T12:20:03.000Z');
  });

  it('ورودی نامعتبر را رد می‌کند', () => {
    expect(parseEstjtTimestamp('')).toBeNull();
    expect(parseEstjtTimestamp(undefined)).toBeNull();
    expect(parseEstjtTimestamp('2026/12/15 12:20:03')).toBeNull();
  });
});

describe('buildEstjtRequestUrls', () => {
  it('اول واسط‌ها را با جایگذاری درست می‌سازد و در آخر آدرس مستقیم estjt را می‌گذارد', () => {
    const urls = buildEstjtRequestUrls(ESTJT_SOURCE, 123456);
    expect(urls).toHaveLength(3);
    // r.jina.ai آدرس خام را می‌گیرد
    expect(urls[0]).toBe(
      'https://r.jina.ai/https://www.estjt.ir/wp-admin/admin-ajax.php?action=tablotala_timer&_=123456',
    );
    // allorigins آدرس کدگذاری‌شده را می‌گیرد
    expect(urls[1].startsWith('https://api.allorigins.win/get?url=')).toBe(true);
    expect(urls[1]).toContain(encodeURIComponent('action=tablotala_timer'));
    expect(decodeURIComponent(urls[1])).toContain('_=123456');
    // درخواست مستقیم
    expect(urls[2]).toContain('estjt.ir/wp-admin/admin-ajax.php');
    expect(urls[2]).toContain('_=123456');
  });

  it('بدون واسط فقط آدرس مستقیم را برمی‌گرداند', () => {
    const urls = buildEstjtRequestUrls(directOnly, 99);
    expect(urls).toHaveLength(1);
    expect(urls[0]).toBe(
      'https://www.estjt.ir/wp-admin/admin-ajax.php?action=tablotala_timer&_=99',
    );
  });
});

describe('extractEstjtPayload', () => {
  it('JSON خام، پاسخ contents و خروجی متنی r.jina.ai را می‌پذیرد', () => {
    expect(extractEstjtPayload(payload)?.data?.IRG18).toEqual(payload.data!.IRG18);
    expect(extractEstjtPayload({ contents: JSON.stringify(payload) })?.data?.IRG24).toEqual(
      payload.data!.IRG24,
    );
    const jinaText = `Title: \n\nURL Source: https://www.estjt.ir/...\n\nMarkdown Content:\n${JSON.stringify(payload)}`;
    expect(extractEstjtPayload(jinaText)?.data?.GOLD).toEqual(payload.data!.GOLD);
  });

  it('ورودی نامعتبر را رد می‌کند', () => {
    expect(extractEstjtPayload('<html></html>')).toBeNull();
    expect(extractEstjtPayload({ hello: 'world' })).toBeNull();
    expect(extractEstjtPayload(null)).toBeNull();
  });
});

describe('mapEstjt', () => {
  it('همه نرخ‌های موجود را تومانی و با علامت درست تغییر برمی‌گرداند', () => {
    const quotes = mapEstjt(payload, ASSETS, 'تابلو طلای اتحادیه تهران');
    const byId = Object.fromEntries(quotes.map((quote) => [quote.id, quote]));

    // قیمت‌ها تومانی‌اند و نباید بر ۱۰ تقسیم شوند
    expect(byId['gold-18'].price).toBe(24_747_300);
    expect(byId['gold-24'].price).toBe(32_993_000);
    expect(byId['mesghal'].price).toBe(107_200_000);
    expect(byId['sekke-emami'].price).toBe(250_200_000);
    expect(byId['sekke-bahar'].price).toBe(244_500_000);
    expect(byId['sekke-nim'].price).toBe(130_700_000);
    expect(byId['sekke-rob'].price).toBe(70_900_000);
    expect(byId['sekke-gerami'].price).toBe(36_000_000);
    expect(quotes).toHaveLength(9);

    // estjt درصد را بدون علامت می‌دهد؛ جهت از compare_value می‌آید
    expect(byId['gold-18'].changePercent).toBeCloseTo(-0.15);
    expect(byId['gold-18'].changeAmount).toBeCloseTo(-38_345.8);
    expect(byId['sekke-emami'].changePercent).toBeCloseTo(0.39);
    expect(byId['gold-24'].changePercent).toBeCloseTo(0.3);
    expect(byId['gold-18'].updatedAt).toBe('2026-12-15T12:20:03.000Z');
    expect(byId['gold-18'].sourceName).toBe('تابلو طلای اتحادیه تهران');
  });

  it('انس جهانی طلا را دلاری نگه می‌دارد', () => {
    const quotes = mapEstjt(payload, ASSETS);
    const ounce = quotes.find((quote) => quote.id === 'gold-ounce');
    expect(ounce?.price).toBeCloseTo(3700);
    expect(ounce?.quoteCurrency).toBe('USD');
    expect(ounce?.changePercent).toBeCloseTo(0.26);
  });

  it('فیلدهای صفر یا ناموجود را حذف می‌کند ولی بقیه را نگه می‌دارد', () => {
    const partial: EstjtPayload = {
      data: { date: '2026-12-15 12:20:03', IRG18: payload.data!.IRG18, IRCGRAM: { value: 0 } },
    };
    const quotes = mapEstjt(partial, ASSETS);
    expect(quotes.map((quote) => quote.id)).toEqual(['gold-18']);
  });

  it('ساختار نامعتبر یا پاسخ بدون نرخ خطا می‌دهد', () => {
    expect(() => mapEstjt({}, ASSETS)).toThrow(DataSourceError);
    expect(() => mapEstjt({ data: { date: '2026-12-15 12:20:03' } }, estjtAssets)).toThrow(
      DataSourceError,
    );
  });
});

describe('fetchEstjt', () => {
  const ok = (body: string | unknown) => () =>
    Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status: 200 }));

  it('پاسخ متنی r.jina.ai را می‌خواند و از اولین واسط استفاده می‌کند', async () => {
    const fetchImpl = vi.fn(
      ok(`Title: \n\nMarkdown Content:\n${JSON.stringify(payload)}`),
    );
    const result = await fetchEstjt(fetchImpl as unknown as typeof fetch, undefined, ESTJT_SOURCE, 1);
    expect(result.data?.IRG18).toEqual(payload.data!.IRG18);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(String((fetchImpl.mock.calls[0] as unknown[])[0])).toContain('r.jina.ai/');
  });

  it('اگر واسط اول خطا بدهد، واسط بعدی (allorigins) امتحان می‌شود', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('error', { status: 522 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ contents: JSON.stringify(payload) }), { status: 200 }),
      );
    const result = await fetchEstjt(fetchImpl as unknown as typeof fetch, undefined, ESTJT_SOURCE, 1);
    expect(result.data?.GOLD).toEqual(payload.data!.GOLD);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(String((fetchImpl.mock.calls[1] as unknown[])[0])).toContain('api.allorigins.win/get?url=');
  });

  it('اگر همه واسط‌ها خطا بدهند، درخواست مستقیم امتحان می‌شود', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('error', { status: 522 }))
      .mockResolvedValueOnce(new Response('error', { status: 522 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(payload), { status: 200 }));
    const result = await fetchEstjt(fetchImpl as unknown as typeof fetch, undefined, ESTJT_SOURCE, 1);
    expect(result.data?.IRG18).toEqual(payload.data!.IRG18);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(String((fetchImpl.mock.calls[2] as unknown[])[0])).toContain('estjt.ir/wp-admin/admin-ajax.php');
  });

  it('پاسخ خام JSON از واسط شخصی را هم قبول می‌کند', async () => {
    const fetchImpl = vi.fn(ok(payload));
    const config = { ...ESTJT_SOURCE, proxyUrls: ['https://proxy.example/raw?url={url}'] };
    const result = await fetchEstjt(fetchImpl as unknown as typeof fetch, undefined, config, 1);
    expect(result.data?.GOLD).toEqual(payload.data!.GOLD);
    expect(String((fetchImpl.mock.calls[0] as unknown[])[0])).toContain('proxy.example/raw?url=');
  });

  it('پاسخ HTTP ناموفق، خطای http با کد وضعیت می‌دهد', async () => {
    const fetchImpl = vi.fn(() =>
      Promise.resolve(new Response('nope', { status: 502 })),
    ) as unknown as typeof fetch;
    await expect(fetchEstjt(fetchImpl, undefined, directOnly, 1)).rejects.toMatchObject({
      code: 'http',
      status: 502,
    });
  });

  it('وقتی شبکه قطع است خطای network می‌دهد', async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch;
    await expect(fetchEstjt(fetchImpl, undefined, directOnly, 1)).rejects.toMatchObject({
      code: 'network',
    });
  });

  it('پاسخ نامعتبر را خطای parse می‌داند', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response('<html></html>', { status: 200 })) as unknown as typeof fetch;
    await expect(fetchEstjt(fetchImpl, undefined, directOnly, 1)).rejects.toMatchObject({
      code: 'parse',
    });
  });

  it('واسط کند بعد از سقف زمانی رها می‌شود و واسط بعدی امتحان می‌شود', async () => {
    let calls = 0;
    const fetchImpl = vi.fn((_url: RequestInfo | URL, init?: RequestInit) => {
      calls += 1;
      if (calls <= 2) {
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        });
      }
      return Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }));
    });
    const result = await fetchEstjt(
      fetchImpl as unknown as typeof fetch,
      undefined,
      ESTJT_SOURCE,
      1,
      10,
    );
    expect(result.data?.IRG18).toEqual(payload.data!.IRG18);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });
});
