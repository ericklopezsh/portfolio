import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, type CSSProperties } from 'react';
import { ui, type Lang } from '../data/i18n';
import { ScrambleText } from './ScrambleText';

gsap.registerPlugin(ScrollTrigger);

type Layer = {
  id: string;
  plane: string;
  title: string;
  desc: Record<Lang, string>;
  controls: string[];
};

// Ordered inside-out: the code itself, then each surrounding layer of defense.
const layers: Layer[] = [
  {
    id: 'L1',
    plane: 'Code',
    title: 'Secure Code',
    desc: {
      en: 'Backend services designed with explicit authentication, authorization and input boundaries, reviewed against the OWASP Top 10 before they ship.',
      es: 'Servicios backend con authentication, authorization y validacion de entradas explicitas, revisados contra OWASP Top 10 antes de salir.',
    },
    controls: ['SAST', 'AuthN/Z', 'Secrets scan', 'Code review'],
  },
  {
    id: 'L2',
    plane: 'Pipeline',
    title: 'Secure Delivery',
    desc: {
      en: 'CI/CD pipelines as the supply-chain gate: dependency and image scanning, pinned versions, SBOMs and reproducible, reviewed releases.',
      es: 'Pipelines CI/CD como control de supply chain: escaneo de dependencias e imagenes, versiones fijadas, SBOMs y releases reproducibles.',
    },
    controls: ['CI/CD', 'SCA', 'Image scan', 'SBOM'],
  },
  {
    id: 'L3',
    plane: 'Cloud',
    title: 'Cloud Security Architecture',
    desc: {
      en: 'Least-privilege IAM, segmented networks and private endpoints on AWS and Azure, provisioned as reviewable Terraform instead of console clicks.',
      es: 'IAM de minimo privilegio, redes segmentadas y endpoints privados en AWS y Azure, provisionados como Terraform revisable y no a mano.',
    },
    controls: ['Terraform', 'IAM', 'VPC / VNet', 'AWS · Azure'],
  },
  {
    id: 'L4',
    plane: 'Runtime',
    title: 'Platform & Kubernetes Hardening',
    desc: {
      en: 'Kubernetes workloads with RBAC, network policies, resource limits and non-root containers, configured consistently across environments with Helm.',
      es: 'Workloads en Kubernetes con RBAC, network policies, resource limits y contenedores non-root, configurados de forma consistente con Helm.',
    },
    controls: ['Kubernetes', 'Helm', 'RBAC', 'NetworkPolicy'],
  },
  {
    id: 'L5',
    plane: 'Detection',
    title: 'Detection & Operations',
    desc: {
      en: 'Logs, metrics and audit trails centralized in Datadog and Splunk, with alerts tied to deployments so anomalies are caught and traced fast.',
      es: 'Logs, metrics y audit trails centralizados en Datadog y Splunk, con alertas ligadas a deployments para detectar y rastrear anomalias rapido.',
    },
    controls: ['Datadog', 'Splunk', 'Audit logs', 'Alerting'],
  },
];

export function SpecialtyScroll({ lang }: { lang: Lang }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!root.current) return;
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const slabs = gsap.utils.toArray<HTMLElement>('[data-layer]', root.current);

      // Each slab drops in tilted (like a plate seen in perspective) and settles flat onto the stack.
      slabs.forEach((slab, index) => {
        gsap.fromTo(
          slab,
          { opacity: 0, y: 70 + index * 10, rotateX: 32, scale: 0.97 },
          {
            opacity: 1,
            y: 0,
            rotateX: 0,
            scale: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: slab,
              start: 'top 96%',
              end: 'top 62%',
              scrub: 0.6,
            },
          },
        );
      });

      gsap.fromTo(
        '[data-layer-rail]',
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          transformOrigin: 'top center',
          scrollTrigger: { trigger: '[data-layer-stack]', start: 'top 80%', end: 'bottom 70%', scrub: true },
        },
      );
    }, root);

    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="container section-screen py-16">
      <div className="mb-10 grid gap-4 md:grid-cols-[0.8fr_1.2fr] md:items-end">
        <div>
          <p className="sec-eyebrow mb-4">§02 · Defense in depth</p>
          <h2 className="font-serif text-5xl leading-tight md:text-7xl">
            <ScrambleText text={ui[lang].focusTitle} />
          </h2>
        </div>
        <p className="max-w-2xl text-lg text-[var(--muted)]">{ui[lang].focusIntro}</p>
      </div>

      <div data-layer-stack className="relative" style={{ perspective: '1200px' }}>
        {/* Vertical rail linking the layers, drawn as you scroll */}
        <span aria-hidden="true" className="absolute bottom-6 left-[1.1rem] top-6 hidden w-px bg-[var(--border)] md:block" />
        <span data-layer-rail aria-hidden="true" className="absolute bottom-6 left-[1.1rem] top-6 hidden w-px bg-[var(--accent)] md:block" />

        <ol className="grid gap-5 md:pl-12">
          {layers.map((layer, index) => (
            <li
              key={layer.id}
              data-layer
              className="layer-slab grid gap-4 p-5 md:grid-cols-[150px_1fr_auto] md:items-start md:gap-6 md:p-6"
              style={{ '--layer-i': index, '--layer-strength': 0.35 + index * 0.16 } as CSSProperties}
            >
              <div className="flex items-baseline gap-3 md:flex-col md:gap-1">
                <span className="font-mono text-2xl leading-none text-[var(--accent)]">{layer.id}</span>
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--faint)]">{layer.plane}</span>
              </div>
              <div>
                <h3 className="font-serif text-2xl leading-tight md:text-3xl">{layer.title}</h3>
                <p className="mt-3 max-w-2xl text-[var(--muted)]">{layer.desc[lang]}</p>
              </div>
              <ul className="flex flex-wrap gap-2 md:max-w-[220px] md:justify-end" aria-label="Controls">
                {layer.controls.map((control) => (
                  <li
                    key={control}
                    className="border px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[var(--muted)]"
                    style={{ borderColor: 'var(--border)', background: 'var(--panel-2)' }}
                  >
                    {control}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
