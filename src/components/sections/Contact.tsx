import { content } from '@/content/content';
import { TextReveal } from '@/components/motion/TextReveal';
import { ArrowUpRight, Download, Mail } from 'lucide-react';
import { BackdropArt } from '@/components/BackdropArt';
import { ButtonLink } from '@/components/ButtonLink';
import { SocialIcon } from '@/components/icons/SocialIcon';
import { Section } from '@/components/Section/Section';
import styles from './sections.module.scss';

/** The only place the full name appears on the page. Resume download is wired up in Task 8. */
export function Contact() {
  const { profile, links, education, achievements, backgrounds } = content;
  return (
    <Section id="contact" index="05" title="Contact">
      <BackdropArt name={backgrounds.contact} side="right" opacity={0.5} />
      <div className={styles.contact}>
        <TextReveal
          as="p"
          by="words"
          className={styles.contactLead}
          text="Open to software developer roles. Let's talk."
        />
        <a data-magnetic className={styles.email} href={`mailto:${profile.email}`}>
          <Mail size={20} aria-hidden="true" strokeWidth={1.75} />
          {profile.email}
        </a>
        <div className={styles.actions} data-reveal>
          <ButtonLink href={profile.resumePath} download>
            <Download size={16} aria-hidden="true" strokeWidth={1.75} />
            Download resume
          </ButtonLink>
        </div>
        <ul className={styles.socials} data-reveal>
          {links.map((link) => (
            <li key={link.href}>
              <a data-magnetic href={link.href} target="_blank" rel="noreferrer noopener">
                <SocialIcon name={link.icon} size={18} className={styles.brand} />
                {link.label}
                <ArrowUpRight size={14} aria-hidden="true" strokeWidth={1.75} />
              </a>
            </li>
          ))}
        </ul>

        <div className={styles.meta} data-reveal>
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
