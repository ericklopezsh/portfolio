import { ui, type Lang } from '../data/i18n';
import type { Certification } from '../lib/content';
import '../styles/ops-log.css';

/**
 * ROADMAP — credentials being worked towards. These are placeholders: edit freely.
 * status: 'IN PROGRESS' | 'PLANNED'
 */
const ROADMAP_CERTIFICATIONS: { issuer: string; title: string; status: 'IN PROGRESS' | 'PLANNED'; target: string }[] = [
  { issuer: 'CNCF', title: 'Certified Kubernetes Administrator (CKA)', status: 'IN PROGRESS', target: 'target 2027' },
  { issuer: 'CNCF', title: 'Certified Kubernetes Security Specialist (CKS)', status: 'PLANNED', target: 'target 2027' },
  { issuer: 'AWS', title: 'AWS Certified Security – Specialty', status: 'PLANNED', target: 'target 2027' },
];

/** Slugs listed here are shown first, in this order (security / architecture first). */
const PRIORITY = [
  'ccna-cybersecurity',
  'aws-well-architected-proficient',
  'aws-cloud-quest-solutions-architect',
];

/** Short, stable pseudo-ID from the slug (FNV-1a 32-bit → 8 hex chars). */
function credentialId(slug: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < slug.length; i += 1) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function orderCertifications(certs: Certification[]): Certification[] {
  const rank = (slug: string) => {
    const idx = PRIORITY.indexOf(slug);
    return idx === -1 ? PRIORITY.length : idx;
  };
  return certs
    .map((cert, index) => ({ cert, index }))
    .sort((a, b) => rank(a.cert.slug) - rank(b.cert.slug) || a.index - b.index)
    .map(({ cert }) => cert);
}

interface CertificationsSectionProps {
  certifications: Certification[];
  compact?: boolean;
  lang: Lang;
}

export function CertificationsSection({ certifications, compact = false, lang }: CertificationsSectionProps) {
  const ordered = orderCertifications(certifications);
  const visible = compact ? ordered.slice(0, 6) : ordered;

  return (
    <section id="certificaciones" className="container section-screen py-16">
      <div data-section-head className="mb-10 grid gap-4 md:grid-cols-[0.8fr_1.2fr] md:items-end">
        <div>
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-[var(--accent)]">§05 · Credentials</p>
          <h2 className="font-serif text-5xl leading-tight">{ui[lang].certificationsTitle}</h2>
        </div>
        <p className="max-w-2xl text-lg text-[var(--muted)]">
          {ui[lang].certificationsIntro}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((cert) => (
          <article key={cert.slug} data-section-item className="cred-card flex min-w-0 flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                {cert.issuer}
              </span>
              {cert.image && (
                <img src={cert.image} alt="" className="h-10 w-10 shrink-0 object-contain" loading="lazy" />
              )}
            </div>
            <h3 className="mt-3 mb-5 font-serif text-xl leading-snug text-[var(--text)]">{cert.title}</h3>
            <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3 font-mono text-xs text-[var(--faint)]" style={{ borderColor: 'var(--border)' }}>
              <span>ID {credentialId(cert.slug)}</span>
              <span>{cert.date}</span>
              {cert.link && (
                <a
                  href={cert.link}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-auto text-[var(--accent)] underline-offset-4 hover:underline"
                  aria-label={`Verify ${cert.title}`}
                >
                  verify ↗
                </a>
              )}
            </div>
          </article>
        ))}

        {ROADMAP_CERTIFICATIONS.map((item) => (
          <article key={item.title} data-section-item className="cred-card cred-card--roadmap flex min-w-0 flex-col p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
                {item.issuer}
              </span>
              <span className="cred-chip cred-chip--status">{item.status}</span>
            </div>
            <h3 className="mt-3 mb-5 font-serif text-xl leading-snug text-[var(--muted)]">{item.title}</h3>
            <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-dashed pt-3 font-mono text-xs text-[var(--faint)]" style={{ borderColor: 'var(--border)' }}>
              <span>roadmap</span>
              <span>{item.target}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
