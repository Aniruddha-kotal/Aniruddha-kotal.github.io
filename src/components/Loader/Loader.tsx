import styles from './Loader.module.scss';

/**
 * Full-screen intro loader. Rendered on the server so it paints with the first HTML, with no
 * JavaScript needed to show it. The counter and bar are pure CSS animations.
 * <LoaderGate /> hides it once fonts and the page have loaded. If JavaScript never runs, a CSS
 * fallback animation hides it after a few seconds so content is never blocked.
 * There is intentionally no logo or name here.
 */
export function Loader() {
  return (
    <div className={styles.loader} id="loader" role="status" aria-live="polite">
      <span className="sr-only">Loading</span>

      <span className={`${styles.corner} ${styles.tl}`} aria-hidden="true" />
      <span className={`${styles.corner} ${styles.tr}`} aria-hidden="true" />
      <span className={`${styles.corner} ${styles.bl}`} aria-hidden="true" />
      <span className={`${styles.corner} ${styles.br}`} aria-hidden="true" />

      <p className={styles.label} aria-hidden="true">
        Initialising interface
      </p>
      <p className={styles.count} aria-hidden="true" />
      <div className={styles.track} aria-hidden="true">
        <span className={styles.bar} />
      </div>
    </div>
  );
}
