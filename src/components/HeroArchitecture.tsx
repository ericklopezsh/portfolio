import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../data/i18n';
import '../styles/hero-architecture.css';

const W = 420;
const H = 470;
const NODE_W = 104;
const NODE_H = 36;

type NodeId = 'client' | 'waf' | 'gateway' | 'auth' | 'api' | 'worker' | 'db' | 'kms';

type ArchNode = {
  id: NodeId;
  ref: string;
  label: string;
  x: number;
  y: number;
  control: string;
};

const nodes: ArchNode[] = [
  { id: 'client', ref: 'N-01', label: 'client', x: 210, y: 64, control: 'TLS 1.3 · HSTS · CSP' },
  { id: 'waf', ref: 'N-02', label: 'cdn / waf', x: 120, y: 158, control: 'rate limit · OWASP rules' },
  { id: 'gateway', ref: 'N-03', label: 'api gateway', x: 300, y: 158, control: 'JWT · mTLS' },
  { id: 'auth', ref: 'N-04', label: 'auth-svc', x: 90, y: 264, control: 'least-privilege IAM · OIDC' },
  { id: 'api', ref: 'N-05', label: 'api-svc', x: 210, y: 264, control: 'least-privilege IAM · signed images' },
  { id: 'worker', ref: 'N-06', label: 'worker', x: 330, y: 264, control: 'least-privilege IAM · no ingress' },
  { id: 'db', ref: 'N-07', label: 'postgres', x: 150, y: 372, control: 'encrypted at rest · KMS' },
  { id: 'kms', ref: 'N-08', label: 'kms / vault', x: 290, y: 372, control: 'key rotation · audit log' },
];

type Edge = { id: string; from: NodeId; to: NodeId; d: string };

const edges: Edge[] = [
  { id: 'e1', from: 'client', to: 'waf', d: 'M210 82 V111 H120 V138' },
  { id: 'e2', from: 'waf', to: 'gateway', d: 'M172 158 H246' },
  { id: 'e3', from: 'gateway', to: 'auth', d: 'M300 176 V214 H90 V244' },
  { id: 'e4', from: 'gateway', to: 'api', d: 'M300 176 V214 H210 V244' },
  { id: 'e5', from: 'api', to: 'worker', d: 'M262 264 H276' },
  { id: 'e6', from: 'auth', to: 'db', d: 'M100 282 V320 H124 V352' },
  { id: 'e7', from: 'api', to: 'db', d: 'M190 282 V352' },
  { id: 'e8', from: 'worker', to: 'kms', d: 'M322 282 V352' },
];

const zones = [
  { label: 'PUBLIC', x: 20, y: 36, w: 380, h: 56 },
  { label: 'DMZ', x: 20, y: 124, w: 380, h: 68 },
  { label: 'PRIVATE SUBNET', x: 20, y: 228, w: 380, h: 72 },
  { label: 'DATA', x: 20, y: 336, w: 380, h: 72 },
];

const copy = {
  en: { key: 'control', hint: 'hover or focus a node to inspect its security control', title: 'Request path architecture with trust boundaries' },
  es: { key: 'control', hint: 'pasa el cursor o enfoca un nodo para ver su control de seguridad', title: 'Arquitectura del flujo de una petición con fronteras de confianza' },
};

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function Crosshair({ x, y }: { x: number; y: number }) {
  return (
    <g className="harch-cross">
      <line x1={x - 6} y1={y} x2={x + 6} y2={y} />
      <line x1={x} y1={y - 6} x2={x} y2={y + 6} />
      <circle cx={x} cy={y} r={3} />
    </g>
  );
}

export function HeroArchitecture({ lang }: { lang: Lang }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState<NodeId | null>(null);
  const t = copy[lang];
  const activeNode = nodes.find((node) => node.id === active) ?? null;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      edges.forEach((edge, index) => {
        const path = svg.querySelector<SVGPathElement>(`[data-edge="${edge.id}"]`);
        const packet = svg.querySelector<SVGCircleElement>(`[data-packet="${edge.id}"]`);
        if (!path || !packet) return;
        const length = path.getTotalLength();
        const state = { t: 0 };
        gsap.set(packet, { opacity: 0 });
        gsap
          .timeline({ repeat: -1, repeatDelay: 1.1 + (index % 3) * 0.35, delay: 0.6 + index * 0.32 })
          .set(packet, { opacity: 1 })
          .to(state, {
            t: 1,
            duration: Math.max(0.5, length / 70),
            ease: 'none',
            onUpdate: () => {
              const point = path.getPointAtLength(state.t * length);
              packet.setAttribute('cx', String(point.x));
              packet.setAttribute('cy', String(point.y));
            },
          })
          .to(packet, { opacity: 0, duration: 0.15 })
          .set(state, { t: 0 });
      });
    }, svg);
    return () => ctx.revert();
  }, []);

  const callout = (() => {
    if (!activeNode) return null;
    const text = activeNode.control;
    const w = Math.min(W - 24, text.length * 5.5 + 20);
    const h = 30;
    const above = activeNode.y > 100;
    const x = Math.min(Math.max(activeNode.x - w / 2, 12), W - 12 - w);
    const y = above ? activeNode.y - NODE_H / 2 - h - 10 : activeNode.y + NODE_H / 2 + 10;
    const anchorY = above ? activeNode.y - NODE_H / 2 : activeNode.y + NODE_H / 2;
    const lineEndY = above ? y + h : y;
    return (
      <g pointerEvents="none">
        <line className="harch-callout-line" x1={activeNode.x} y1={anchorY} x2={activeNode.x} y2={lineEndY} />
        <rect className="harch-callout-box" x={x} y={y} width={w} height={h} rx={3} />
        <text className="harch-callout-key" x={x + 8} y={y + 11}>
          {activeNode.ref} · CONTROL
        </text>
        <text className="harch-callout-text" x={x + 8} y={y + 23}>
          {text}
        </text>
      </g>
    );
  })();

  return (
    <figure className="harch" aria-label={t.title}>
      <svg ref={svgRef} className="harch-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={t.title}>
        <defs>
          <pattern id="harch-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path className="harch-grid-line" d="M20 0 H0 V20" fill="none" />
          </pattern>
          <marker id="harch-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path className="harch-arrow" d="M0 0 L8 4 L0 8 z" />
          </marker>
        </defs>

        <rect x="8" y="8" width={W - 16} height={H - 16} fill="url(#harch-grid)" />
        <rect className="harch-frame" x="8" y="8" width={W - 16} height={H - 16} />

        <Crosshair x={8} y={8} />
        <Crosshair x={W - 8} y={8} />
        <Crosshair x={8} y={H - 8} />
        <Crosshair x={W - 8} y={H - 8} />

        <text className="harch-meta" x="20" y="25">FIG.01 — REQUEST PATH</text>
        <text className="harch-meta" x={W - 20} y="25" textAnchor="end">x:000 y:000</text>
        <text className="harch-meta" x="20" y={H - 18}>SCALE 1:1 · REV 2026.10</text>
        <text className="harch-meta" x={W - 20} y={H - 18} textAnchor="end">x:{W} y:{H}</text>

        {zones.map((zone) => (
          <g key={zone.label}>
            <rect className="harch-zone" x={zone.x} y={zone.y} width={zone.w} height={zone.h} rx={8} />
            <text className="harch-zone-label" x={zone.x + 8} y={zone.y + 12}>
              {zone.label}
            </text>
          </g>
        ))}

        {edges.map((edge) => (
          <path
            key={edge.id}
            data-edge={edge.id}
            className={`harch-edge${active && (edge.from === active || edge.to === active) ? ' is-active' : ''}`}
            d={edge.d}
            markerEnd="url(#harch-arrow)"
          />
        ))}

        {edges.map((edge) => (
          <circle key={edge.id} data-packet={edge.id} className="harch-packet" r={2.6} cx={-10} cy={-10} opacity={0} />
        ))}

        {nodes.map((node) => (
          <g
            key={node.id}
            className={`harch-node${active === node.id ? ' is-active' : ''}`}
            tabIndex={0}
            aria-label={`${node.label}: ${node.control}`}
            onMouseEnter={() => setActive(node.id)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(node.id)}
            onBlur={() => setActive(null)}
            onClick={() => setActive(node.id)}
          >
            <rect className="harch-node-box" x={node.x - NODE_W / 2} y={node.y - NODE_H / 2} width={NODE_W} height={NODE_H} rx={4} />
            <text className="harch-node-id" x={node.x - NODE_W / 2 + 6} y={node.y - NODE_H / 2 + 9}>
              {node.ref}
            </text>
            <circle className="harch-node-status" cx={node.x + NODE_W / 2 - 7} cy={node.y - NODE_H / 2 + 7} r={2.2} />
            <text className="harch-node-label" x={node.x} y={node.y + 6} textAnchor="middle">
              {node.label}
            </text>
          </g>
        ))}

        {callout}
      </svg>

      <figcaption className="harch-caption" aria-live="polite">
        <span className="harch-caption-key">{activeNode ? activeNode.ref : t.key}</span>
        <span className="harch-caption-value">
          {activeNode ? (
            <>
              <strong>{activeNode.label}</strong> — {activeNode.control}
            </>
          ) : (
            t.hint
          )}
        </span>
      </figcaption>
    </figure>
  );
}

export function RedactedText({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.redact-bar',
        { scaleX: 1 },
        { scaleX: 0, duration: 0.45, ease: 'power2.inOut', stagger: 0.12, delay: 0.9 },
      );
    }, el);
    return () => ctx.revert();
  }, [text]);

  const words = text.split(' ');

  return (
    <p ref={ref} className={`redacted-line ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <span key={`${word}-${index}`}>
            <span className="redact-word">
              {word}
              <span className="redact-bar" />
            </span>
            {index < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </p>
  );
}
