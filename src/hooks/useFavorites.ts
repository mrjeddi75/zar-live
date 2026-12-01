'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  FAVORITES_STORAGE_KEY,
  normalizeFavorites,
  parseFavorites,
  serializeFavorites,
  toggleFavorite,
} from '@/lib/favorites';

export interface FavoritesState {
  /** فهرست شناسه دارایی‌های نشان‌شده */
  favorites: string[];
  /** آیا وضعیت از حافظه مرورگر خوانده شده است؟ (برای جلوگیری از اختلاف hydration) */
  ready: boolean;
  isFavorite: (id: string) => boolean;
  toggle: (id: string) => void;
  /** جایگزینی کامل فهرست (برای بارگذاری فایل پشتیبان) */
  setAll: (ids: string[]) => void;
  clear: () => void;
}

/**
 * مدیریت علاقه‌مندی‌ها در localStorage.
 * - روی همه صفحه‌ها مشترک است (صفحه اصلی و صفحه علاقه‌مندی‌ها)
 * - با تغییر در تب‌های دیگر مرورگر هم همگام می‌شود
 */
export function useFavorites(): FavoritesState {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setFavorites(parseFavorites(window.localStorage.getItem(FAVORITES_STORAGE_KEY)));
    } catch {
      setFavorites([]);
    }
    setReady(true);

    const onStorage = (event: StorageEvent) => {
      if (event.key !== FAVORITES_STORAGE_KEY) return;
      setFavorites(parseFavorites(event.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persist = useCallback((next: string[]) => {
    setFavorites(next);
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, serializeFavorites(next));
    } catch {
      // در حالت ناشناس یا پر بودن حافظه، فقط وضعیت این نشست تغییر می‌کند
    }
  }, []);

  const toggle = useCallback(
    (id: string) => {
      setFavorites((current) => {
        const next = toggleFavorite(current, id);
        try {
          window.localStorage.setItem(FAVORITES_STORAGE_KEY, serializeFavorites(next));
        } catch {
          /* نادیده گرفتن خطای حافظه */
        }
        return next;
      });
    },
    [],
  );

  const setAll = useCallback((ids: string[]) => persist(normalizeFavorites(ids)), [persist]);

  const clear = useCallback(() => persist(normalizeFavorites([])), [persist]);

  const isFavorite = useCallback((id: string) => favorites.includes(id), [favorites]);

  return { favorites, ready, isFavorite, toggle, setAll, clear };
}
