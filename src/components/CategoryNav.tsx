'use client';

import { useEffect, useState } from 'react';
import { CATEGORY_META, CATEGORY_ORDER } from '@/lib/config';

/**
 * نوار چسبان بخش‌ها؛ در موبایل با اسکرول افقی و در دسکتاپ به‌صورت ردیفی نمایش
 * داده می‌شود تا با ۴۵ کارت، جابه‌جایی بین بخش‌ها آسان باشد.
 */
export function CategoryNav() {
  const [active, setActive] = useState<string>(`#cat-${CATEGORY_ORDER[0]}`);

  useEffect(() => {
    const sections = CATEGORY_ORDER.map((category) => document.getElementById(`cat-${category}`))
      .filter((element): element is HTMLElement => Boolean(element));

    if (sections.length === 0 || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(`#${visible.target.id}`);
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0, 0.25, 0.6] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="cat-nav" aria-label="بخش‌های بازار">
      {CATEGORY_ORDER.map((category) => {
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
