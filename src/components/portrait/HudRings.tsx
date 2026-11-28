import styles from './HudRings.module.scss';

interface HudRingsProps {
  /** Words written around the outer ring. Repeated so the ring is always full. */
  labels: string[];
  /** Makes the SVG path id unique when several rings are on one page. */
  idSuffix?: string;
}

const CENTER = 300;
const round = (n: number) => Math.round(n * 100) / 100;

/** Tick marks around a circle. Every tenth is longer. */
function ticks() {
  return Array.from({ length: 120 }, (_, i) => {
    const angle = (i * 3 * Math.PI) / 180;
    const major = i % 10 === 0;
    const inner = major ? 214 : 224;
    const outer = 236;
    return {
      key: i,
      major,
      x1: round(CENTER + Math.cos(angle) * inner),
      y1: round(CENTER + Math.sin(angle) * inner),
      x2: round(CENTER + Math.cos(angle) * outer),
      y2: round(CENTER + Math.sin(angle) * outer),
    };
  });
}

/**
 * Technical line-work behind the portrait: dashed rings, a tick scale, technologies written around
 * the edge, and a crosshair. Purely decorative and hidden from assistive technology.
 * The rings turn slowly (CSS only) unless the user prefers reduced motion.
 */
export function HudRings({ labels, idSuffix = 'hud' }: HudRingsProps) {
  const pathId = `${idSuffix}-ring-text`;
  const radius = 266;
  const circumference = Math.round(2 * Math.PI * radius);
  const sequence = [...labels, ...labels].join('  ·  ') + '  ·  ';

  return (
    <svg className={styles.hud} viewBox="0 0 600 600" aria-hidden="true" focusable="false">
      <defs>
        <path
          id={pathId}
          d={`M ${CENTER - radius} ${CENTER} a ${radius} ${radius} 0 1 1 ${radius * 2} 0 a ${radius} ${radius} 0 1 1 ${-radius * 2} 0`}
        />
      </defs>

      {/* crosshair */}
      <line className={styles.cross} x1="0" y1={CENTER} x2="600" y2={CENTER} />
      <line className={styles.cross} x1={CENTER} y1="0" x2={CENTER} y2="600" />

      {/* outer ring with technologies written around it */}
      <g className={styles.spinSlow}>
        <circle className={styles.dotted} cx={CENTER} cy={CENTER} r="292" />
        <text className={styles.label}>
          <textPath href={`#${pathId}`} textLength={circumference} lengthAdjust="spacing">
            {sequence}
          </textPath>
        </text>
      </g>

      {/* tick scale */}
      <g className={styles.spinReverse}>
        {ticks().map((t) => (
          <line
            key={t.key}
            className={t.major ? styles.tickMajor : styles.tick}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
          />
        ))}
      </g>

      {/* inner dashed rings */}
      <circle className={styles.solid} cx={CENTER} cy={CENTER} r="236" />
      <g className={styles.spinSlow}>
        <circle className={styles.dashedPurple} cx={CENTER} cy={CENTER} r="196" />
      </g>
      <circle className={styles.solid} cx={CENTER} cy={CENTER} r="150" />

      {/* readout */}
      <text className={styles.readout} x="26" y="578">
        17.385°N · 78.487°E
      </text>
    </svg>
  );
}
