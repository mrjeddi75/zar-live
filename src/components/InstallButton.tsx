'use client';

import { useEffect, useState } from 'react';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return window.matchMedia('(display-mode: standalone)').matches || iosStandalone;
}

function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

/**
 * دکمه نصب برنامه: در اندروید/دسکتاپ پنجره نصب مرورگر را باز می‌کند و
 * در آیفون راهنمای «افزودن به صفحه اصلی» را نشان می‌دهد.
 */
export function InstallButton() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (isStandalone()) {
      setInstalled(true);
      return;
    }

    // دکمه همیشه دیده می‌شود؛ اگر مرورگر پنجره نصب نداد، راهنما باز می‌شود
    setVisible(true);

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
      setVisible(true);
    };
    const onInstalled = () => {
      setInstalled(true);
      setVisible(false);
      setSheetOpen(false);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSheetOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [sheetOpen]);

  if (!visible || installed) return null;

  const install = async () => {
    if (!promptEvent) {
      setSheetOpen(true);
      return;
    }

    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === 'accepted') setVisible(false);
    setPromptEvent(null);
  };

  return (
    <>
      <button
        type="button"
        className="icon-btn"
        onClick={install}
        aria-label="نصب برنامه"
        title="نصب برنامه"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
          <path
            d="M12 3.5v11m0 0l-4-4m4 4l4-4M5 17.5v1.2A1.8 1.8 0 0 0 6.8 20.5h10.4a1.8 1.8 0 0 0 1.8-1.8v-1.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {sheetOpen ? (
        <div
          className="install-sheet"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSheetOpen(false);
          }}
        >
          <div className="install-sheet__card">
            <h2 className="install-sheet__title" id="install-title">
              نصب بازار امروز
            </h2>
            <p className="install-sheet__text">
              این سایت را مثل یک برنامه روی صفحه اصلی بگذارید. بعد از نصب، با یک ضربه باز می‌شود و
              نوار مرورگر را نشان نمی‌دهد.
            </p>
            <ol className="install-sheet__steps">
              {isIos() ? (
                <>
                  <li>در Safari دکمه اشتراک‌گذاری (مربع با فلش) را بزنید.</li>
                  <li>گزینه «Add to Home Screen» را انتخاب کنید.</li>
                  <li>روی «Add» بزنید.</li>
                </>
              ) : (
                <>
                  <li>منوی مرورگر را باز کنید.</li>
                  <li>گزینه «Install app» یا «Add to Home screen» را بزنید.</li>
                  <li>نصب را تأیید کنید. اگر این گزینه نبود، از Chrome یا Safari استفاده کنید.</li>
                </>
              )}
            </ol>
            <button
              type="button"
              className="btn btn--primary install-sheet__close"
              onClick={() => setSheetOpen(false)}
            >
              بستن
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
