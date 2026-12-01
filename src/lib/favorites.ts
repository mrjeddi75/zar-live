/** کلید ذخیره‌سازی علاقه‌مندی‌ها در مرورگر */
export const FAVORITES_STORAGE_KEY = 'bazaar-favorites-v1';

/**
 * اعتبارسنجی مقدار خوانده‌شده از localStorage.
 * هر داده نامعتبر (رشته خراب، آرایه ناقص، شناسه تکراری) به فهرست سالم تبدیل می‌شود
 * تا رابط کاربری هرگز با مقدار غیرمنتظره از کار نیفتد.
 */
export function normalizeFavorites(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids = value.filter((item): item is string => typeof item === 'string' && item.trim() !== '');
  return [...new Set(ids)];
}

/** خواندن فهرست از رشته JSON ذخیره‌شده */
export function parseFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    return normalizeFavorites(JSON.parse(raw));
  } catch {
    return [];
  }
}

/** تبدیل فهرست به رشته برای ذخیره */
export function serializeFavorites(ids: string[]): string {
  return JSON.stringify(normalizeFavorites(ids));
}

/** افزودن یا حذف یک شناسه (بدون تغییر دادن آرایه ورودی) */
export function toggleFavorite(ids: string[], id: string): string[] {
  const normalized = normalizeFavorites(ids);
  return normalized.includes(id)
    ? normalized.filter((item) => item !== id)
    : [...normalized, id];
}

/** فیلتر کردن نرخ‌ها بر اساس فهرست علاقه‌مندی‌ها، با حفظ ترتیب اصلی */
export function filterByFavorites<T extends { id: string }>(items: T[], favorites: string[]): T[] {
  const set = new Set(normalizeFavorites(favorites));
  return items.filter((item) => set.has(item.id));
}

/** قالب فایل خروجی/ورودی علاقه‌مندی‌ها */
export interface FavoritesExport {
  version: 1;
  exportedAt: string;
  ids: string[];
}

export function toFavoritesExport(ids: string[], now: Date = new Date()): FavoritesExport {
  return { version: 1, exportedAt: now.toISOString(), ids: normalizeFavorites(ids) };
}

/**
 * خواندن فایل ورودی؛ هم قالب همین پروژه و هم آرایه ساده شناسه‌ها پذیرفته می‌شود.
 * اگر فهرست دارایی‌های شناخته‌شده داده شود، شناسه‌های ناشناس حذف می‌شوند.
 */
export function parseImportedFavorites(raw: string, knownIds?: string[]): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  const candidate =
    Array.isArray(parsed) ? parsed : typeof parsed === 'object' && parsed !== null
      ? (parsed as { ids?: unknown }).ids
      : null;

  const ids = normalizeFavorites(candidate);
  if (!knownIds) return ids;
  const known = new Set(knownIds);
  return ids.filter((id) => known.has(id));
}

/** ادغام دو فهرست بدون تکرار */
export function mergeFavorites(first: string[], second: string[]): string[] {
  return normalizeFavorites([...first, ...second]);
}
