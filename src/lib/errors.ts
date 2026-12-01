// خطاهای لایه داده با کد مشخص تا پیام فارسی مناسب به کاربر نشان داده شود
export type DataErrorCode = 'network' | 'http' | 'parse' | 'empty';

export class DataSourceError extends Error {
  readonly code: DataErrorCode;
  /** کد وضعیت HTTP در صورت وجود */
  readonly status?: number;

  constructor(code: DataErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'DataSourceError';
    this.code = code;
    this.status = status;
  }
}

/** تبدیل هر خطای ناخواسته به DataSourceError */
export function toDataSourceError(error: unknown): DataSourceError {
  if (error instanceof DataSourceError) return error;
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new DataSourceError('network', 'درخواست لغو شد');
  }
  const message = error instanceof Error ? error.message : String(error);
  return new DataSourceError('network', message);
}

/** پیام فارسی مناسب برای نمایش به کاربر، بر اساس کد خطا */
export function userMessageFor(error: unknown): string {
  const err = toDataSourceError(error);
  switch (err.code) {
    case 'network':
      return 'اتصال به منبع داده برقرار نشد. اتصال اینترنت یا فیلترشکن را بررسی کنید.';
    case 'http':
      return `منبع داده در دسترس نیست${err.status ? ` (کد ${err.status})` : ''}. کمی بعد دوباره تلاش کنید.`;
    case 'parse':
      return 'پاسخ منبع داده قابل خواندن نبود؛ ساختار داده تغییر کرده است.';
    case 'empty':
      return 'منبع داده نرخی برای این بخش برنگرداند.';
    default:
      return 'خطای نامشخص در دریافت داده رخ داد.';
  }
}
