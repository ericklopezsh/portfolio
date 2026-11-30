import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TechIcon } from './TechIcon';
import { ui, type Lang } from '../data/i18n';
import '../styles/pipeline.css';

gsap.registerPlugin(ScrollTrigger);

type Stage = {
  id: string;
  name: { en: string; es: string };
  desc: { en: string; es: string };
  tools: string[];
  chips?: string[];
  status?: boolean;
};

const stages: Stage[] = [
  {
    id: 'code',
    name: { en: 'Code', es: 'Code' },
    desc: {
      en: 'Reviewed changes on versioned branches; history is the audit trail.',
      es: 'Cambios revisados en branches versionadas; el historial es el audit trail.',
    },
    tools: ['Git', 'GitHub', 'GitLab'],
  },
  {
    id: 'build',
    name: { en: 'Build', es: 'Build' },
    desc: {
      en: 'Reproducible container images produced by CI runners.',
      es: 'Container images reproducibles generadas por CI runners.',
    },
    tools: ['Docker', 'GitHub Actions', 'Azure DevOps'],
  },
  {
    id: 'scan',
    name: { en: 'Scan', es: 'Scan' },
    desc: {
      en: 'SAST, secret detection and image CVEs gate the merge.',
      es: 'SAST, deteccion de secrets y CVEs de imagen bloquean el merge.',
    },
    tools: ['Trivy'],
    chips: ['Semgrep', 'Gitleaks'],
    status: true,
  },
  {
    id: 'sign',
    name: { en: 'Sign', es: 'Sign' },
    desc: {
      en: 'Artifacts signed with an SBOM attached; secrets come from a vault.',
      es: 'Artifacts firmados con SBOM adjunto; los secrets salen de un vault.',
    },
    tools: ['Vault'],
    chips: ['Cosign', 'SBOM'],
  },
  {
    id: 'deploy',
    name: { en: 'Deploy', es: 'Deploy' },
    desc: {
      en: 'Declarative rollout through IaC and Helm charts, on any cloud.',
      es: 'Rollout declarativo con IaC y Helm charts, en cualquier cloud.',
    },
    tools: ['Terraform', 'Kubernetes', 'Helm', 'AWS', 'Azure', 'GCP'],
  },
  {
    id: 'observe',
    name: { en: 'Observe', es: 'Observe' },
    desc: {
      en: 'Metrics, traces and logs close the feedback loop.',
      es: 'Metrics, traces y logs cierran el feedback loop.',
    },
    tools: ['Prometheus', 'Grafana', 'OpenTelemetry', 'Datadog', 'Splunk'],
  },
];

const foundations = [
  { label: { en: 'Languages', es: 'Lenguajes' }, tools: ['Java', 'Go', 'Python', 'SQL'] },
  { label: { en: 'Services', es: 'Services' }, tools: ['Spring Boot', 'FastAPI', 'Express', 'Linux'] },
  { label: { en: 'Data', es: 'Data' }, tools: ['PostgreSQL', 'MySQL', 'MongoDB', 'Vector Databases'] },
  { label: { en: 'Messaging', es: 'Messaging' }, tools: ['Kafka', 'RabbitMQ', 'MQTT'] },
];

const copy = {
  en: {
    intro: 'How I ship: every change travels the same path from commit to production, with security checks built into the line rather than bolted on at the end.',
    meta: ['pipeline: main', 'trigger: push', 'policy: fail on critical'],
    foundations: 'Foundations',
    fixed: 'fixed',
  },
  es: {
    intro: 'Como entrego: cada cambio recorre el mismo camino del commit a produccion, con security checks integrados en la linea y no agregados al final.',
    meta: ['pipeline: main', 'trigger: push', 'policy: fail on critical'],
    foundations: 'Fundamentos',
    fixed: 'fixed',
  },
};

export function StackBand({ lang }: { lang: Lang }) {
  const trackRef = useRef<HTMLOListElement>(null);
  const t = copy[lang];

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const nodes = gsap.utils.toArray<HTMLElement>('[data-pl-stage]', track);
      const conns = gsap.utils.toArray<HTMLElement>('[data-pl-conn]', track);
      gsap.set(nodes, { '--lit': 0 });
      gsap.set(conns, { '--p': 0 });
      const tl = gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: track,
          start: 'top 78%',
          end: 'bottom 55%',
          scrub: 0.6,
        },
      });
      nodes.forEach((node, i) => {
        tl.to(node, { '--lit': 1 });
        if (conns[i]) tl.to(conns[i], { '--p': 1, duration: 0.8 });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="tooling" className="container section-screen py-16">
      <div data-section-head className="mb-10 grid gap-4 md:grid-cols-[0.7fr_1.3fr] md:items-end">
        <div>
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-[var(--faint)]">§06 · Toolchain</p>
          <h2 className="font-serif text-5xl leading-tight md:text-7xl">{ui[lang].stackTitle}</h2>
        </div>
        <p className="max-w-2xl text-lg text-[var(--muted)]">{t.intro}</p>
      </div>

      <div className="pl-frame p-4 sm:p-6 md:p-8">
        <div className="pl-meta mb-6 flex flex-wrap gap-x-5 gap-y-1 pb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--faint)]">
          {t.meta.map((m) => <span key={m}>{m}</span>)}
        </div>

        <ol ref={trackRef} className="pl-track" aria-label="DevSecOps pipeline">
          {stages.map((stage, i) => (
            <li key={stage.id} data-pl-stage className="pl-stage flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="pl-num font-mono text-xs tracking-[0.14em]">{String(i + 1).padStart(2, '0')}</span>
                <span className="pl-led" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-2xl leading-tight">{stage.name[lang]}</h3>
              <p className="text-sm leading-snug text-[var(--muted)]">{stage.desc[lang]}</p>

              {stage.status && (
                <p className="pl-status font-mono text-[11px] leading-relaxed tracking-[0.06em]">
                  <span className="pl-sev-critical">0 CRITICAL</span>
                  <span className="text-[var(--faint)]"> · </span>
                  <span className="pl-sev-high">2 HIGH</span>
                  <span className="text-[var(--faint)]"> → </span>
                  <span className="pl-sev-ok">{t.fixed}</span>
                </p>
              )}

              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                {stage.tools.map((tool) => <TechIcon key={tool} name={tool} tone="mono" />)}
                {stage.chips?.map((chip) => <span key={chip} className="pl-chip">{chip}</span>)}
              </div>

              {i < stages.length - 1 && (
                <span data-pl-conn className="pl-conn" aria-hidden="true">
                  <span className="pl-conn-line" />
                  <span className="pl-conn-fill" />
                  <span className="pl-conn-head" />
                  <span className="pl-packet" />
                </span>
              )}
            </li>
          ))}
        </ol>

        <dl className="mt-8 grid gap-4 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4" style={{ borderColor: 'var(--border)' }}>
          {foundations.map((group) => (
            <div key={group.label.en} className="min-w-0">
              <dt className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--faint)]">
                {t.foundations} / {group.label[lang]}
              </dt>
              <dd className="flex flex-wrap gap-2">
                {group.tools.map((tool) => <TechIcon key={tool} name={tool} tone="mono" />)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
