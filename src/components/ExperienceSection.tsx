import type { Experience } from '../lib/content';
import { ui, type Lang } from '../data/i18n';
import '../styles/ops-log.css';

const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
  ene: '01', abr: '04', ago: '08', dic: '12',
};

/** Turns `2026-Mar-to-2026-May` into `2026-03 → 2026-05`. Falls back to the raw string. */
function formatRange(raw: string): string {
  const parts = raw.split(/-to-/i);
  const fmt = (part: string) => {
    const match = part.trim().match(/^(\d{4})-([A-Za-z]{3})/);
    if (!match) return part.trim();
    const month = MONTHS[match[2].toLowerCase()];
    return month ? `${match[1]}-${month}` : part.trim();
  };
  if (parts.length === 2) return `${fmt(parts[0])} → ${fmt(parts[1]) || 'now'}`;
  return fmt(raw);
}

/** Derives a short audit-log category from tags/title. */
function deriveCategory(experience: Experience): string {
  const haystack = [...experience.tags, experience.title].join(' ').toLowerCase();
  if (/kubernetes|terraform|helm|platform/.test(haystack)) return 'platform';
  if (/\bai\b|rag|llm|systems/.test(haystack)) return 'systems';
  if (/backend|api|delivery/.test(haystack)) return 'delivery';
  return 'ops';
}

export function ExperienceSection({ experiences, lang }: { experiences: Experience[]; lang: Lang }) {
  return (
    <section id="experiencia" className="container section-screen py-16">
      <div data-section-head className="mb-10 grid gap-4 md:grid-cols-[0.7fr_1.3fr] md:items-end">
        <div>
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-[var(--accent)]">§03 · Operations log</p>
          <h2 className="font-serif text-5xl leading-tight md:text-7xl">{ui[lang].experienceTitle}</h2>
        </div>
        <p className="max-w-2xl text-lg text-[var(--muted)]">
          {ui[lang].experienceIntro}
        </p>
      </div>

      <ol className="ops-log">
        {experiences.map((experience) => {
          const category = deriveCategory(experience);
          return (
            <li data-section-item key={experience.slug} className="ops-log__entry relative pb-10 last:pb-0">
              <span className="ops-log__node" aria-hidden="true" />
              <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-xs font-normal leading-relaxed md:text-sm">
                <time className="text-[var(--faint)] whitespace-nowrap">{formatRange(experience.date)}</time>
                <span className="text-[var(--accent-2)] whitespace-nowrap">[{category}]</span>
                <span className="min-w-0 text-[var(--text)]">
                  <span className="text-[var(--accent)]">{experience.company}</span>
                  <span className="text-[var(--faint)]"> — </span>
                  {experience.title}
                </span>
              </h3>
              <div className="ops-log__body mt-3 max-w-3xl text-sm md:text-base" dangerouslySetInnerHTML={{ __html: experience.html }} />
              {experience.tags.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2" aria-label="Stack">
                  {experience.tags.map((tag) => (
                    <li key={tag} className="cred-chip">{tag}</li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
