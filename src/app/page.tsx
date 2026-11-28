import styles from './page.module.scss';

export default function Home() {
  return (
    <main className={styles.main}>
      <p className={styles.label}>Task 1 / Design system</p>
      <h1 className={styles.title}>Software Developer</h1>
      <p className={styles.body}>
        Dark base, purple glow, cyan accent. Fonts: Teko, Audiowide and Electrolize.
      </p>
      <div className={styles.swatches} aria-label="Colour palette">
        <span className={styles.bg}>60%</span>
        <span className={styles.purple}>30%</span>
        <span className={styles.cyan}>10%</span>
      </div>
    </main>
  );
}
