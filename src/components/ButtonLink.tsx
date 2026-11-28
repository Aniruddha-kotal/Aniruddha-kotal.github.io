import type { ReactNode } from 'react';
import styles from './ButtonLink.module.scss';

interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  /** `primary` is the filled cyan call to action, `ghost` is an outlined secondary one. */
  variant?: 'primary' | 'ghost';
  /** Makes the browser save the file instead of navigating to it. Use for the resume PDF. */
  download?: boolean;
  /** Opens in a new tab with safe rel attributes. */
  external?: boolean;
}

/** Pill-shaped link styled as a button. Magnetic hover is applied by the global controller. */
export function ButtonLink({
  href,
  children,
  variant = 'primary',
  download = false,
  external = false,
}: ButtonLinkProps) {
  return (
    <a
      data-magnetic
      href={href}
      className={`${styles.button} ${variant === 'primary' ? styles.primary : styles.ghost}`}
      {...(download ? { download: true } : {})}
      {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
    >
      {children}
    </a>
  );
}
