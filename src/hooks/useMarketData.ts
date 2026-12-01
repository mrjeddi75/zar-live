'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { REFRESH_INTERVAL_MS, REQUEST_TIMEOUT_MS } from '@/lib/config';
import { withDerivedMetrics } from '@/lib/derived';
import { loadMarketData, pendingResults } from '@/lib/market-data';
import { toDataSourceError, userMessageFor } from '@/lib/errors';
import type { CategoryResult } from '@/lib/types';

export type LoadStatus = 'loading' | 'refreshing' | 'ready' | 'error';

export interface MarketDataState {
  results: CategoryResult[];
  status: LoadStatus;
  /** زمان آخرین دریافت موفق */
  lastUpdated: string | null;
  /** بروزرسانی دستی */
  refresh: () => void;
  /** متن پیام کلی (مثلاً وقتی همه منابع خطا دادند) */
  globalError: string | null;
}

/**
 * قلاب دریافت داده بازار.
 * - هنگام بارگذاری، دکمه «بروزرسانی» و هر بازه REFRESH_INTERVAL_MS دوباره صدا زده می‌شود
 * - وقتی تب مرورگر پنهان است بروزرسانی خودکار متوقف می‌شود تا سهمیه منبع هدر نرود
 * - درخواست قبلی با AbortController لغو می‌شود تا پاسخ‌های قدیمی روی جدید ننشینند
 */
export function useMarketData(intervalMs: number = REFRESH_INTERVAL_MS): MarketDataState {
  const [results, setResults] = useState<CategoryResult[]>(() => pendingResults());
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const hasLoadedRef = useRef(false);
  const mountedRef = useRef(true);

  const run = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // سقف زمانی: اگر منبع پاسخ نداد، درخواست لغو و پیام خطا نمایش داده می‌شود
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    setStatus((current) => (hasLoadedRef.current ? 'refreshing' : 'loading'));

    try {
      const outcome = await loadMarketData({ signal: controller.signal });
      if (!mountedRef.current) return;

      setResults(withDerivedMetrics(outcome.results));
      if (outcome.fetchedAt) setLastUpdated(outcome.fetchedAt);

      const allFailed = outcome.results.every((result) => result.error !== null);
      setGlobalError(
        allFailed ? 'دریافت داده از هیچ‌کدام از منابع ممکن نشد. اتصال اینترنت را بررسی کنید.' : null,
      );
      setStatus('ready');
      hasLoadedRef.current = true;
    } catch (error) {
      if (!mountedRef.current) return;
      setGlobalError(userMessageFor(toDataSourceError(error)));
      setStatus(hasLoadedRef.current ? 'ready' : 'error');
      if (!hasLoadedRef.current) {
        setResults((current) =>
          current.map((result) => ({ ...result, error: userMessageFor(toDataSourceError(error)) })),
        );
      }
    } finally {
      clearTimeout(timeout);
      if (abortRef.current === controller) abortRef.current = null;
    }
  }, []);

  const refresh = useCallback(() => {
    void run();
  }, [run]);

  useEffect(() => {
    mountedRef.current = true;
    void run();

    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void run();
    }, intervalMs);

    const onVisible = () => {
      if (document.visibilityState === 'visible') void run();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      mountedRef.current = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      abortRef.current?.abort();
    };
  }, [intervalMs, run]);

  return { results, status, lastUpdated, refresh, globalError };
}
