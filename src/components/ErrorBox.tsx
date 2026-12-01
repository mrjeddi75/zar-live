interface ErrorBoxProps {
  title: string;
  message: string;
  onRetry?: () => void;
  /** بروزرسانی در جریان است */
  busy?: boolean;
}

/** پیام خطای فارسی یک بخش؛ بقیه بخش‌ها به کار خود ادامه می‌دهند */
export function ErrorBox({ title, message, onRetry, busy = false }: ErrorBoxProps) {
  return (
    <div className="error-box" role="alert">
      <p className="error-box__title">{title}</p>
      <p className="error-box__message">{message}</p>
      {onRetry ? (
        <button type="button" className="btn btn--ghost" onClick={onRetry} disabled={busy}>
          {busy ? 'در حال تلاش…' : 'تلاش دوباره'}
        </button>
      ) : null}
    </div>
  );
}
