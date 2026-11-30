import gsap from 'gsap';
import { ArrowLeft, ArrowRight, ExternalLink, Github, Gitlab } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { projectDescription, ui, type Lang } from '../data/i18n';
import type { Project } from '../lib/content';
import { formatDate } from '../lib/text';
import { ArchitectureSketch } from './ArchitectureSketch';
import { TechIcon } from './TechIcon';
import '../styles/case-file.css';

const DURATION = 5.5;

interface FeaturedProjectsCarouselProps {
  projects: Project[];
  title?: string;
  eyebrow?: string;
  intro?: string;
  limit?: number;
  showViewAll?: boolean;
  pageMode?: boolean;
  lang?: Lang;
}

/* ---------- case-file derivations (tag-driven, deliberately simple) ---------- */

type CaseStatus = 'hardened' | 'shipped' | 'in-progress';

const HARDENED_TAGS = ['aws', 'terraform', 'kubernetes', 'cognito'];

function caseStatus(project: Project): CaseStatus {
  const inDevelopment = project.date.getTime() > Date.now() || /in-development|in development/i.test(project.html);
  if (inDevelopment) return 'in-progress';
  return project.tags.some((tag) => HARDENED_TAGS.includes(tag.toLowerCase())) ? 'hardened' : 'shipped';
}

const STATUS_LABEL: Record<CaseStatus, string> = {
  hardened: 'HARDENED',
  shipped: 'SHIPPED',
  'in-progress': 'IN PROGRESS',
};

function caseSurface(project: Project) {
  const tags = project.tags.map((tag) => tag.toLowerCase());
  const any = (...names: string[]) => names.some((name) => tags.includes(name));
  if (any('mqtt', 'iot', 'esp32')) return 'device ↔ cloud';
  if (any('cli', 'tui')) return 'local workstation';
  if (any('lambda', 'api gateway', 'cloudfront')) return 'public API';
  if (any('kubernetes', 'networking')) return 'lab network';
  return 'web app';
}

const shortTitle = (title: string) => title.split(/\s+-\s+/)[0];
const caseId = (index: number) => `CASE-${String(index + 1).padStart(3, '0')}`;

const META_LABELS: Record<Lang, { scope: string; surface: string; stack: string; links: string; fig: string; noLinks: string }> = {
  en: { scope: 'Scope', surface: 'Surface', stack: 'Stack', links: 'Links', fig: 'FIG.1 · topology (tag-derived)', noLinks: 'private' },
  es: { scope: 'Alcance', surface: 'Superficie', stack: 'Stack', links: 'Enlaces', fig: 'FIG.1 · topologia (por tags)', noLinks: 'privado' },
};

function CaseMarks() {
  return (
    <>
      <span className="case-mark tl" aria-hidden="true" />
      <span className="case-mark tr" aria-hidden="true" />
      <span className="case-mark bl" aria-hidden="true" />
      <span className="case-mark br" aria-hidden="true" />
    </>
  );
}

function CaseBand({ project, index, className = '' }: { project: Project; index: number; className?: string }) {
  const status = caseStatus(project);
  return (
    <p className={`case-band flex items-center gap-2 truncate pb-2 text-[10px] ${className}`}>
      <span className="text-[var(--text)]">{caseId(index)}</span>
      <span aria-hidden="true">·</span>
      <span className="min-w-0 truncate">{shortTitle(project.title)}</span>
      <span aria-hidden="true">·</span>
      <span className="case-status shrink-0" data-status={status}>STATUS: {STATUS_LABEL[status]}</span>
    </p>
  );
}

function CaseLinks({ project, lang, size = 'sm' }: { project: Project; lang: Lang; size?: 'sm' | 'md' }) {
  const box = size === 'md' ? 'h-11 w-11' : 'h-7 w-7';
  const icon = size === 'md' ? 17 : 14;
  if (!project.github && !project.gitlab && !project.demo) {
    return <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--faint)]">{META_LABELS[lang].noLinks}</span>;
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      {project.github && (
        <a href={project.github} target="_blank" rel="noreferrer" className={`pointer-events-auto grid ${box} place-items-center rounded-md border text-[var(--muted)] transition hover:text-[var(--accent)]`} style={{ borderColor: 'var(--border)' }} title="GitHub" aria-label={`${project.title} on GitHub`}>
          <Github size={icon} />
        </a>
      )}
      {project.gitlab && (
        <a href={project.gitlab} target="_blank" rel="noreferrer" className={`pointer-events-auto grid ${box} place-items-center rounded-md border text-[var(--muted)] transition hover:text-[var(--accent)]`} style={{ borderColor: 'var(--border)' }} title="GitLab" aria-label={`${project.title} on GitLab`}>
          <Gitlab size={icon} />
        </a>
      )}
      {project.demo && (
        <a href={project.demo} target="_blank" rel="noreferrer" className={`pointer-events-auto grid ${box} place-items-center rounded-md border text-[var(--muted)] transition hover:text-[var(--accent)]`} style={{ borderColor: 'var(--border)' }} title="Demo" aria-label={`${project.title} live demo`}>
          <ExternalLink size={icon} />
        </a>
      )}
    </span>
  );
}

function CaseMeta({ project, lang, compact = false }: { project: Project; lang: Lang; compact?: boolean }) {
  const labels = META_LABELS[lang];
  return (
    <dl className="case-meta text-sm">
      <dt>{labels.scope}</dt>
      <dd className={`${compact ? 'line-clamp-2 text-[0.8rem]' : 'text-[0.9rem]'} leading-snug text-[var(--muted)]`}>{projectDescription(project, lang)}</dd>
      <dt>{labels.surface}</dt>
      <dd className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text)]">{caseSurface(project)}</dd>
      <dt>{labels.stack}</dt>
      <dd>
        {compact ? (
          <span className="block truncate font-mono text-[11px] text-[var(--muted)]">{project.tags.join(' · ')}</span>
        ) : (
          <span className="flex flex-wrap gap-2">
            {project.tags.slice(0, 6).map((tag) => <TechIcon key={tag} name={tag} />)}
          </span>
        )}
      </dd>
      <dt>{labels.links}</dt>
      <dd><CaseLinks project={project} lang={lang} size={compact ? 'sm' : 'md'} /></dd>
    </dl>
  );
}

function CaseFigure({ project, lang, live, eager }: { project: Project; lang: Lang; live: boolean; eager: boolean }) {
  return (
    <figure className="case-figure m-0">
      <ArchitectureSketch project={project} live={live} />
      {project.image && (
        <span className="case-thumb" title="Screenshot">
          <img src={project.image} alt={`${project.title} screenshot`} loading={eager ? 'eager' : 'lazy'} />
        </span>
      )}
      <figcaption className="absolute left-2 bottom-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--faint)]">
        {META_LABELS[lang].fig}
      </figcaption>
    </figure>
  );
}

/* ---------- carousel ---------- */

export function FeaturedProjectsCarousel({
  projects,
  title = 'Featured projects',
  eyebrow = 'Work',
  intro,
  limit = 5,
  showViewAll = true,
  pageMode = false,
  lang = 'en',
}: FeaturedProjectsCarouselProps) {
  const featured = useMemo(() => projects.slice(0, limit), [projects, limit]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [opening, setOpening] = useState<{ slug: string; x: number; y: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const progressTween = useRef<gsap.core.Tween | null>(null);

  const move = (direction: 1 | -1) => {
    setActive((current) => (current + direction + featured.length) % featured.length);
  };

  const openProject = (slug: string, event: React.MouseEvent<HTMLButtonElement>) => {
    setOpening({ slug, x: event.clientX, y: event.clientY });
    window.setTimeout(() => {
      window.location.assign(`/projects/${slug}`);
    }, 520);
  };

  useEffect(() => {
    if (!root.current || !progress.current || featured.length < 2) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (reduced) return;
      gsap.fromTo(
        '[data-active-slide] [data-slide-copy]',
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, stagger: 0.07, duration: 0.55, ease: 'power3.out' },
      );
      gsap.fromTo(
        '[data-active-slide] .arch-node',
        { opacity: 0 },
        { opacity: 1, stagger: 0.08, duration: 0.4, ease: 'power2.out' },
      );
    }, root);

    gsap.killTweensOf(progress.current);
    gsap.set(progress.current, { scaleX: 0, transformOrigin: 'left center' });
    progressTween.current = gsap.to(progress.current, {
      scaleX: 1,
      duration: DURATION,
      ease: 'none',
      onComplete: () => move(1),
    });

    return () => {
      progressTween.current?.kill();
      progressTween.current = null;
      ctx.revert();
    };
  }, [active, featured.length]);

  useEffect(() => {
    progressTween.current?.paused(paused);
  }, [paused]);

  useEffect(() => {
    if (!pageMode || paused || featured.length < 2) return;
    const id = window.setInterval(() => move(1), 4200);
    return () => window.clearInterval(id);
  }, [pageMode, paused, featured.length]);

  if (!featured.length) return null;

  const offsetFor = (index: number) => {
    const raw = (index - active + featured.length) % featured.length;
    return raw > featured.length / 2 ? raw - featured.length : raw;
  };

  return (
    <section className={pageMode ? 'container section-screen py-16' : 'container py-12'} data-work>
      {!pageMode && (
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--faint)]">{eyebrow}</p>
            <h1 className="mt-3 font-serif text-4xl leading-tight md:text-6xl">{title}</h1>
            {intro && <p className="mt-4 text-lg text-[var(--muted)]">{intro}</p>}
          </div>
          {showViewAll && <a className="hidden items-center gap-2 text-sm font-medium text-[var(--accent)] md:inline-flex" href="/projects">
            Ver todo <ArrowRight size={17} />
          </a>}
        </div>
      )}

      {pageMode && (
        <div data-section-head className="mb-8 grid gap-4 md:grid-cols-[0.7fr_1.3fr] md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--faint)]">§04 · CASE FILES</p>
            <h2 className="mt-3 font-serif text-5xl leading-tight md:text-7xl">{title}</h2>
          </div>
          <div>
            <p className="max-w-2xl text-lg text-[var(--muted)]">
              {intro ?? 'A navigable selection of distributed systems, cloud infrastructure labs, backend platforms and automation work.'}
            </p>
          </div>
        </div>
      )}

      {pageMode && (
        <div
          className="relative min-h-[600px] overflow-hidden md:min-h-[560px]"
          style={{ perspective: '1400px' }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
        >
          <div className="absolute inset-x-0 top-4 h-[500px]" style={{ transformStyle: 'preserve-3d' }}>
            {featured.map((project, index) => {
              const offset = offsetFor(index);
              const depth = Math.abs(offset);
              const isActive = offset === 0;
              const visible = depth <= 3;
              const transform = `
                translateX(calc(-50% + ${offset * 205}px))
                translateZ(${-depth * 120}px)
                rotateY(${-offset * 28}deg)
                scale(${1 - Math.min(depth, 3) * 0.08})
              `;

              return (
                <article
                  key={project.slug}
                  className="project-orbit-card case-file panel absolute left-1/2 top-0 flex h-[510px] w-[min(86vw,360px)] flex-col overflow-hidden rounded-lg transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] md:h-[460px] md:w-[min(86vw,520px)]"
                  style={{
                    transform,
                    opacity: visible ? 1 : 0,
                    zIndex: 20 - depth,
                    pointerEvents: visible ? 'auto' : 'none',
                  }}
                >
                  <button
                    type="button"
                    onClick={(event) => isActive ? openProject(project.slug, event) : setActive(index)}
                    className="group absolute inset-0 z-0 text-left"
                    aria-label={isActive ? `Open ${project.title}` : `Focus ${project.title}`}
                    tabIndex={isActive ? 0 : -1}
                  />
                  <CaseMarks />

                  <div className="pointer-events-none relative z-10 flex h-full min-w-0 flex-col px-5 pb-5 pt-5 md:px-6">
                    <CaseBand project={project} index={index} />

                    <div className="mt-3 flex items-baseline justify-between gap-3">
                      <h3 className="min-w-0 truncate font-serif text-2xl leading-tight text-[var(--text)] md:text-3xl">{shortTitle(project.title)}</h3>
                      <span className="shrink-0 font-mono text-[10px] capitalize text-[var(--faint)]">{formatDate(project.date)}</span>
                    </div>

                    <div className="mt-3">
                      <CaseFigure project={project} lang={lang} live={isActive} eager={index === active} />
                    </div>

                    <div className="mt-3 min-h-0 flex-1 overflow-hidden">
                      <CaseMeta project={project} lang={lang} compact />
                    </div>

                    <span className="mt-3 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
                      {ui[lang].openCase} <ArrowRight size={14} />
                      <span className="ml-auto text-[var(--faint)]">
                        {String(index + 1).padStart(2, '0')} / {String(featured.length).padStart(2, '0')}
                      </span>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-3">
            <button type="button" onClick={() => move(-1)} className="grid h-11 w-11 place-items-center rounded-lg border text-[var(--muted)] transition hover:text-[var(--accent)]" style={{ borderColor: 'var(--border)' }} aria-label="Previous project">
              <ArrowLeft size={18} />
            </button>
            <div className="flex min-w-36 items-center gap-3">
              <span className="font-mono text-xs text-[var(--faint)]">{String(active + 1).padStart(2, '0')}</span>
              <span className="h-px flex-1 bg-[var(--border)]" />
              <span className="font-mono text-xs text-[var(--faint)]">{String(featured.length).padStart(2, '0')}</span>
            </div>
            <button type="button" onClick={() => move(1)} className="grid h-11 w-11 place-items-center rounded-lg border text-[var(--muted)] transition hover:text-[var(--accent)]" style={{ borderColor: 'var(--border)' }} aria-label="Next project">
              <ArrowRight size={18} />
            </button>
          </div>

          {opening && (
            <span
              className="project-open-ripple fixed z-[80] h-8 w-8 rounded-full bg-[var(--accent)]"
              style={{ left: opening.x - 16, top: opening.y - 16 }}
              aria-hidden="true"
            />
          )}
        </div>
      )}

      {!pageMode && (
      <div
        ref={root}
        className="panel flex flex-col overflow-hidden rounded-lg"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="flex flex-1 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ transform: `translateX(-${active * 100}%)` }}>
          {featured.map((project, index) => (
            <article
              key={project.slug}
              className="case-file relative min-w-full overflow-hidden md:grid md:grid-cols-[1.05fr_0.95fr]"
              data-active-slide={index === active ? true : undefined}
            >
              <CaseMarks />

              <div className="flex min-w-0 flex-col justify-center gap-4 border-b p-5 md:border-b-0 md:border-r md:p-9" style={{ borderColor: 'var(--border)' }}>
                <CaseBand project={project} index={index} />
                <a href={`/projects/${project.slug}`} className="block" tabIndex={index === active ? 0 : -1} aria-label={`Open ${project.title}`}>
                  <CaseFigure project={project} lang={lang} live={index === active} eager={index === 0} />
                </a>
              </div>

              <div className="flex min-h-[420px] min-w-0 flex-col p-6 md:p-9">
                <p data-slide-copy className="font-mono text-xs capitalize text-[var(--faint)]">{formatDate(project.date)}</p>
                <h3 data-slide-copy className="mt-2 max-w-xl font-serif text-3xl leading-[1.06] md:text-5xl">{project.title}</h3>

                <div data-slide-copy className="mt-5">
                  <CaseMeta project={project} lang={lang} />
                </div>

                <div data-slide-copy className="mt-6 flex flex-wrap items-center gap-3">
                  <a href={`/projects/${project.slug}`} tabIndex={index === active ? 0 : -1} className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5">
                    {ui[lang].openCase} <ArrowRight size={17} />
                  </a>
                </div>

                <div data-slide-copy className="mt-auto grid gap-4 pt-6 md:grid-cols-[1fr_auto] md:items-center">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-[var(--faint)]">{String(active + 1).padStart(2, '0')}</span>
                    <span className="h-px flex-1 overflow-hidden bg-[var(--border)]">
                      {index === active && <span ref={progress} className="block h-full w-full origin-left scale-x-0 bg-[var(--accent)]" />}
                    </span>
                    <span className="font-mono text-xs text-[var(--faint)]">{String(featured.length).padStart(2, '0')}</span>
                  </div>

                  <div className="flex gap-2">
                    <button type="button" onClick={() => move(-1)} className="grid h-11 w-11 place-items-center rounded-lg border text-[var(--muted)] transition hover:text-[var(--accent)]" style={{ borderColor: 'var(--border)' }} aria-label="Previous project">
                      <ArrowLeft size={18} />
                    </button>
                    <button type="button" onClick={() => move(1)} className="grid h-11 w-11 place-items-center rounded-lg border text-[var(--muted)] transition hover:text-[var(--accent)]" style={{ borderColor: 'var(--border)' }} aria-label="Next project">
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      )}
    </section>
  );
}
