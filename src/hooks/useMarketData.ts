'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { REFRESH_INTERVAL_MS, REQUEST_TIMEOUT_MS } from '@/lib/config';
import { withDerivedMetrics } from '@/lib/derived';
import { logSourceError, toDataSourceError, userMessageFor } from '@/lib/errors';
import { initialResults, loadMarketData } from '@/lib/market-data';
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

/** وقتی کاربر به تب برمی‌گردد، داده تازه‌تر از این مقدار دوباره گرفته نمی‌شود */
const VISIBLE_REFRESH_MIN_MS = 20_000;

/** بازه نامعتبر (NaN، صفر یا منفی) نباید setInterval را از کار بیندازد */
function safeInterval(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : REFRESH_INTERVAL_MS;
}

/**
 * قلاب دریافت داده بازار.
 * - هنگام بارگذاری، دکمه «بروزرسانی» و هر بازه REFRESH_INTERVAL_MS دوباره صدا زده می‌شود
 * - وقتی تب مرورگر پنهان است بروزرسانی خودکار متوقف می‌شود تا سهمیه منبع هدر نرود
 * - درخواست قبلی با AbortController لغو می‌شود و پاسخ درخواستِ منقضی نادیده می‌ماند
 */
export function useMarketData(intervalMs: number = REFRESH_INTERVAL_MS): MarketDataState {
  const [results, setResults] = useState<CategoryResult[]>(() => initialResults());
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const hasLoadedRef = useRef(false);
  const mountedRef = useRef(true);
  const lastRunAtRef = useRef(0);

  const run = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    lastRunAtRef.current = Date.now();

    // سقف زمانی: اگر منبع پاسخ نداد، درخواست لغو و پیام خطا نمایش داده می‌شود
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    setStatus(hasLoadedRef.current ? 'refreshing' : 'loading');

    try {
      const outcome = await loadMarketData({ signal: controller.signal });

      // پاسخ درخواستی که دیگر جاری نیست نباید روی داده تازه بنشیند
      if (!mountedRef.current || abortRef.current !== controller) return;

      setResults(withDerivedMetrics(outcome.results));
      if (outcome.fetchedAt) setLastUpdated(outcome.fetchedAt);

      const allFailed = outcome.results.every((result) => result.error !== null);
      setGlobalError(
        allFailed ? 'دریافت داده از هیچ‌کدام از منابع ممکن نشد. اتصال اینترنت را بررسی کنید.' : null,
      );
      setStatus('ready');
      hasLoadedRef.current = true;
    } catch (error) {
      if (!mountedRef.current || abortRef.current !== controller) return;

      logSourceError('useMarketData', error);
      const message = userMessageFor(toDataSourceError(error));
      setGlobalError(message);
      setStatus(hasLoadedRef.current ? 'ready' : 'error');
      if (!hasLoadedRef.current) {
        setResults((current) => current.map((result) => ({ ...result, error: message })));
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

    const interval = safeInterval(intervalMs);
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void run();
    }, interval);

    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastRunAtRef.current < VISIBLE_REFRESH_MIN_MS) return;
      void run();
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
