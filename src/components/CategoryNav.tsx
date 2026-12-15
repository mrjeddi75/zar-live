'use client';

import { useEffect, useState } from 'react';
import { CATEGORY_META, CATEGORY_ORDER } from '@/lib/config';
import type { Category } from '@/lib/types';

interface CategoryNavProps {
  /** بخش‌هایی که الان روی صفحه هستند؛ بخش فیلترشده در نوار نمی‌آید */
  categories?: Category[];
}

/**
 * نوار چسبان بخش‌ها؛ در موبایل با اسکرول افقی و در دسکتاپ به‌صورت ردیفی نمایش
 * داده می‌شود تا جابه‌جایی بین بخش‌ها آسان باشد.
 */
export function CategoryNav({ categories = CATEGORY_ORDER }: CategoryNavProps) {
  const [active, setActive] = useState<string>(`#cat-${categories[0] ?? CATEGORY_ORDER[0]}`);

  // ارتفاع واقعی هدر را می‌سنجیم تا نوار چسبان دقیقاً زیر آن بنشیند، نه ۷ پیکسل داخلش
  useEffect(() => {
    const topbar = document.querySelector<HTMLElement>('.topbar');
    if (!topbar) return undefined;

    const apply = () => {
      const height = Math.round(topbar.getBoundingClientRect().height);
      if (height > 0) {
        document.documentElement.style.setProperty('--topbar-height', `${height}px`);
      }
    };
    apply();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', apply);
      return () => window.removeEventListener('resize', apply);
    }
    const observer = new ResizeObserver(apply);
    observer.observe(topbar);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const present = categories.filter((category) => document.getElementById(`cat-${category}`));

    if (present.length === 0) {
      setActive(`#cat-${categories[0] ?? CATEGORY_ORDER[0]}`);
      return undefined;
    }

    // اگر بخش فعال فعلی با جستجو پنهان شده باشد، به اولین بخش دیده‌شده برمی‌گردیم
    setActive((current) =>
      present.some((category) => `#cat-${category}` === current)
        ? current
        : `#cat-${present[0]}`,
    );

    if (typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(`#${visible.target.id}`);
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0, 0.25, 0.6] },
    );

    for (const category of present) {
      const section = document.getElementById(`cat-${category}`);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [categories]);

  return (
    <nav className="cat-nav" aria-label="بخش‌های بازار">
      {categories.map((category) => {
        const href = `#cat-${category}`;
        return (
          <a
            key={category}
            href={href}
            className={`chip${active === href ? ' chip--active' : ''}`}
            aria-current={active === href ? 'true' : undefined}
          >
            {CATEGORY_META[category].title}
          </a>
        );
      })}
    </nav>
  );
}
