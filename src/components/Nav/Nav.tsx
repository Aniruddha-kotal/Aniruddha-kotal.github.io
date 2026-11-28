'use client';

import { useEffect, useState } from 'react';
import { scrollToId } from '@/lib/scroll';
import styles from './Nav.module.scss';

export const NAV_ITEMS = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'gallery', label: 'Moments' },
  { id: 'contact', label: 'Contact' },
] as const;

/**
 * Logo-free navigation. Plain `#hash` links work without JavaScript. With JavaScript, clicks go
 * through Lenis for smooth scrolling and the current section is highlighted.
 */
export function Nav() {
  const [active, setActive] = useState<string>('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (sections.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    setOpen(false);
    scrollToId(id);
  };

  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Primary">
        <a data-magnetic href="#top" className={styles.top} onClick={(e) => go(e, 'top')}>
          <span className="sr-only">Back to top</span>
          <span aria-hidden="true">+</span>
        </a>

        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls="primary-menu"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Close' : 'Menu'}
        </button>

        <ul id="primary-menu" className={`${styles.list} ${open ? styles.open : ''}`}>
          {NAV_ITEMS.map((item, index) => (
            <li key={item.id}>
              <a
                data-magnetic
                href={`#${item.id}`}
                className={`${styles.link} ${active === item.id ? styles.active : ''}`}
                aria-current={active === item.id ? 'location' : undefined}
                onClick={(e) => go(e, item.id)}
              >
                <span className={styles.index}>{String(index + 1).padStart(2, '0')}</span>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
