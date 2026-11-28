import { content } from '@/content/content';
import { allImageNames } from '@/content/images';
import { Picture } from '@/components/Picture';
import styles from './page.module.scss';

// Task 2 preview page: a plain, unstyled-by-design listing of all content and optimised images.
// It is replaced by the real sections in Tasks 3 to 8.
export default function Home() {
  const { profile, links, stats, experience, skills, projects, education, achievements } = content;

  return (
    <main className={styles.main}>
      <p className={styles.label}>Task 2 / Content and images</p>
      <h1 className={styles.title}>{profile.role}</h1>
      <p className={styles.body}>{profile.summary}</p>

      <section aria-labelledby="stats">
        <h2 id="stats">Stats</h2>
        <ul>
          {stats.map((s) => (
            <li key={s.label}>
              {s.value}
              {s.suffix} · {s.label}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="exp">
        <h2 id="exp">Experience</h2>
        {experience.map((r) => (
          <article key={r.company}>
            <h3>
              {r.title} · {r.company} ({r.period})
            </h3>
            <ul>
              {r.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section aria-labelledby="skills">
        <h2 id="skills">Skills</h2>
        {skills.map((g) => (
          <p key={g.group}>
            <strong>{g.group}:</strong> {g.items.join(', ')}
          </p>
        ))}
      </section>

      <section aria-labelledby="projects">
        <h2 id="projects">Projects</h2>
        {projects.map((p) => (
          <p key={p.name}>
            <strong>{p.name}</strong> ({p.stack.join(', ')}): {p.summary}
          </p>
        ))}
      </section>

      <section aria-labelledby="edu">
        <h2 id="edu">Education and achievements</h2>
        {education.map((e) => (
          <p key={e.school}>
            {e.degree}, {e.school} ({e.period})
          </p>
        ))}
        <ul>
          {achievements.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="links">
        <h2 id="links">Links</h2>
        <ul>
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href}>{l.label}</a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="imgs">
        <h2 id="imgs">All optimised images</h2>
        <div className={styles.grid}>
          {allImageNames().map((name) => (
            <figure key={name}>
              <Picture name={name} alt={name} sizes="(min-width: 960px) 20vw, 45vw" />
              <figcaption>{name}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </main>
  );
}
