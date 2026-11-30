import { useId } from 'react';
import type { Project } from '../lib/content';
import '../styles/case-file.css';

type Role = 'client' | 'edge' | 'compute' | 'data';

interface SketchNode {
  role: Role;
  label: string;
  /** Inside the trust boundary. */
  inside: boolean;
}

interface Sketch {
  nodes: SketchNode[];
  boundary: string;
}

const has = (tags: Set<string>, ...names: string[]) => names.some((name) => tags.has(name.toLowerCase()));
const pick = (tags: Set<string>, pairs: [string, string][]) => pairs.filter(([tag]) => tags.has(tag.toLowerCase())).map(([, label]) => label);

/** Derives a small, generic left-to-right topology from a project's tags. */
export function sketchFor(project: Pick<Project, 'tags'>): Sketch {
  const tags = new Set(project.tags.map((tag) => tag.toLowerCase()));

  // Local tooling: the workstation is the trusted zone, the remote API sits outside.
  if (has(tags, 'CLI', 'TUI')) {
    const runtime = pick(tags, [['Go', 'Go TUI'], ['Python', 'Python'], ['Rust', 'Rust']])[0] ?? 'CLI';
    const nodes: SketchNode[] = [
      { role: 'client', label: 'terminal', inside: true },
      { role: 'compute', label: runtime, inside: true },
    ];
    if (has(tags, 'fzf')) nodes.splice(1, 0, { role: 'edge', label: 'fzf / gh', inside: true });
    nodes.push({ role: 'data', label: has(tags, 'GitHub') ? 'GitHub API' : 'remote API', inside: false });
    return { nodes, boundary: 'local workstation' };
  }

  const nodes: SketchNode[] = [];

  // Client
  if (has(tags, 'ESP32', 'IoT')) nodes.push({ role: 'client', label: 'ESP32 device', inside: false });
  else if (has(tags, 'Kubernetes', 'Networking') && !has(tags, 'React', 'Angular')) nodes.push({ role: 'client', label: 'operator', inside: false });
  else {
    const spa = pick(tags, [['React', 'React SPA'], ['Angular', 'Angular SPA']])[0];
    nodes.push({ role: 'client', label: spa ?? 'browser', inside: false });
  }

  // Edge
  const edge = pick(tags, [['CloudFront', 'CloudFront'], ['MQTT', 'MQTT broker'], ['Networking', 'ingress / DNS']])[0];
  if (edge) nodes.push({ role: 'edge', label: has(tags, 'Cognito') && edge === 'CloudFront' ? 'CDN + Cognito' : edge, inside: false });
  else if (has(tags, 'Cognito')) nodes.push({ role: 'edge', label: 'Cognito', inside: false });

  // Compute
  const compute = pick(tags, [
    ['Lambda', 'Lambda'],
    ['Kubernetes', 'K8s cluster'],
    ['Express', 'Express API'],
    ['Node.js', 'Node API'],
    ['Springboot', 'Spring Boot'],
    ['.NET Framework', '.NET MVC'],
    ['Go', 'Go services'],
    ['Docker', 'containers'],
    ['Python', 'Python API'],
  ])[0];
  nodes.push({ role: 'compute', label: compute ?? 'app server', inside: true });

  // Data
  const stores = pick(tags, [
    ['S3', 'S3'],
    ['Postgres', 'Postgres'],
    ['MongoDB', 'MongoDB'],
    ['MySQL', 'MySQL'],
    ['Redis', 'Redis'],
  ]);
  const clouds = pick(tags, [['GCP', 'GCP'], ['Gemini', 'Gemini'], ['AWS', 'AWS'], ['Azure', 'Azure']]);
  if (stores.length) nodes.push({ role: 'data', label: stores.slice(0, 2).join(' · '), inside: true });
  else if (clouds.length) nodes.push({ role: 'data', label: clouds.slice(0, 2).join(' · '), inside: true });
  else nodes.push({ role: 'data', label: 'SQL store', inside: true });

  return { nodes, boundary: 'private' };
}

const W = 360;
const H = 128;
const BOX_W = 74;
const BOX_H = 34;
const PAD = 12;
const BOX_Y = 58;

interface ArchitectureSketchProps {
  project: Pick<Project, 'tags' | 'title'>;
  className?: string;
  /** Animate the connector dashes (disabled under prefers-reduced-motion). */
  live?: boolean;
}

export function ArchitectureSketch({ project, className = '', live = false }: ArchitectureSketchProps) {
  const uid = useId().replace(/:/g, '');
  const { nodes, boundary } = sketchFor(project);
  const n = nodes.length;
  const gap = n > 1 ? (W - PAD * 2 - BOX_W * n) / (n - 1) : 0;
  const xs = nodes.map((_, i) => PAD + i * (BOX_W + gap));

  const insideIdx = nodes.map((node, i) => (node.inside ? i : -1)).filter((i) => i >= 0);
  const bx0 = insideIdx.length ? xs[insideIdx[0]] - 7 : 0;
  const bx1 = insideIdx.length ? xs[insideIdx[insideIdx.length - 1]] + BOX_W + 7 : 0;

  const summary = nodes.map((node) => node.label).join(' → ');

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`arch-sketch ${className}`}
      data-live={live ? '' : undefined}
      role="img"
      aria-label={`Architecture sketch for ${project.title}: ${summary}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <pattern id={`grid-${uid}`} width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M12 0H0V12" className="arch-grid" />
        </pattern>
        <marker id={`arrow-${uid}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0L8 4L0 8z" className="arch-arrowhead" />
        </marker>
      </defs>

      <rect width={W} height={H} fill={`url(#grid-${uid})`} />

      {insideIdx.length > 0 && (
        <g>
          <rect x={bx0} y={BOX_Y - 24} width={bx1 - bx0} height={BOX_H + 40} rx="3" className="arch-boundary" />
          <text x={bx0 + 5} y={BOX_Y - 28} className="arch-boundary-label">
            {`TRUST BOUNDARY · ${boundary.toUpperCase()}`}
          </text>
        </g>
      )}

      {nodes.slice(0, -1).map((node, i) => (
        <line
          key={`edge-${node.label}`}
          x1={xs[i] + BOX_W + 2}
          y1={BOX_Y + BOX_H / 2}
          x2={xs[i + 1] - 3}
          y2={BOX_Y + BOX_H / 2}
          className="arch-link"
          markerEnd={`url(#arrow-${uid})`}
        />
      ))}

      {nodes.map((node, i) => (
        <g key={`${node.role}-${node.label}`}>
          <text x={xs[i] + BOX_W / 2} y={BOX_Y - 6} textAnchor="middle" className="arch-role">
            {node.role.toUpperCase()}
          </text>
          <rect x={xs[i]} y={BOX_Y} width={BOX_W} height={BOX_H} rx="2" className={`arch-node ${node.inside ? 'is-inside' : ''}`} />
          <text x={xs[i] + BOX_W / 2} y={BOX_Y + BOX_H / 2 + 3.5} textAnchor="middle" className="arch-label">
            {node.label.length > 13 ? `${node.label.slice(0, 12)}…` : node.label}
          </text>
          <text x={xs[i] + 3} y={BOX_Y + BOX_H + 10} className="arch-ref">
            {`N${i + 1}`}
          </text>
        </g>
      ))}
    </svg>
  );
}
