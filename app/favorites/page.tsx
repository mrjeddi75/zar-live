import Link from 'next/link';

/** مسیر قدیمی را نگه می‌داریم، اما هیچ منبع دیگری را فراخوانی نمی‌کنیم. */
export default function FavoritesPage() {
  return (
    <main className="page">
      <div className="empty-state empty-state--card">
        <h1>علاقه‌مندی‌ها در دسترس نیست</h1>
        <p>قیمت‌ها اکنون مستقیماً از ابزارک الان‌چند نمایش داده می‌شوند.</p>
        <Link href="/" className="btn btn--primary">مشاهده قیمت‌ها</Link>
      </div>
    </main>
  );
}
