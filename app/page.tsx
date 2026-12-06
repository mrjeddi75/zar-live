import { AlanChandPanel } from '@/components/AlanChandPanel';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function HomePage() {
  return (
    <main className="page">
      <header className="topbar">
        <div className="topbar__brand">
          <span className="logo" aria-hidden="true">◈</span>
          <div className="topbar__titles">
            <h1 className="topbar__title">بازار امروز</h1>
            <p className="topbar__subtitle">ارز، طلا و رمزارز در یک نگاه</p>
          </div>
        </div>
        <ThemeToggle />
      </header>
      <AlanChandPanel />
      <footer className="footer"><p>نرخ‌ها برای اطلاع‌رسانی هستند و توصیه معاملاتی محسوب نمی‌شوند.</p></footer>
    </main>
  );
}
