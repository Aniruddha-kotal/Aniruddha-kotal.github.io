import { content } from '@/content/content';
import { Section } from '@/components/Section/Section';
import styles from './sections.module.scss';

/** The only place the full name appears on the page. Resume download is wired up in Task 8. */
export function Contact() {
  const { profile, links, education, achievements } = content;
  return (
    <Section id="contact" index="06" title="Contact">
      <div className={styles.contact}>
        <p className={styles.contactLead}>Open to software developer roles. Let&apos;s talk.</p>
        <a className={styles.email} href={`mailto:${profile.email}`}>
          {profile.email}
        </a>
        <ul className={styles.socials}>
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noreferrer noopener">
                {link.label} ↗
              </a>
            </li>
          ))}
        </ul>

        <div className={styles.meta}>
          <div>
            <h3 className={styles.cardTitle}>Education</h3>
            {education.map((e) => (
              <p key={e.school}>
                {e.degree}, {e.school} ({e.period})
              </p>
            ))}
          </div>
          <div>
            <h3 className={styles.cardTitle}>Achievements</h3>
            <ul className={styles.bullets}>
              {achievements.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        </div>

        <p className={styles.footer}>
          © {new Date().getFullYear()} {profile.name}
        </p>
      </div>
    </Section>
  );
}
