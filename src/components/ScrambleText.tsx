import gsap from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLayoutEffect, useRef } from 'react';

gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin);

const DEFAULT_CHARS = '01<>/{}[]#$%&=+*';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Scrambles ("decrypts") the element's text once when it scrolls into view.
 * No-op under prefers-reduced-motion. Re-runs if `text` changes (e.g. language switch).
 */
export function useScramble<T extends HTMLElement>(text: string, options: { chars?: string; duration?: number } = {}) {
  const ref = useRef<T>(null);
  const { chars = DEFAULT_CHARS, duration = 1.1 } = options;

  // Layout effect so the text is in place before first paint; React never owns the text node.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = text;
    if (prefersReducedMotion()) return;

    let tween: gsap.core.Tween | undefined;
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => {
        tween = gsap.to(el, {
          duration,
          ease: 'none',
          scrambleText: { text, chars, revealDelay: 0.25, speed: 0.6, tweenLength: false },
        });
      },
    });

    return () => {
      trigger.kill();
      tween?.kill();
      el.textContent = text;
    };
  }, [text, chars, duration]);

  return ref;
}

/** Accessible scramble: screen readers get the plain text, the animated copy is aria-hidden. */
export function ScrambleText({ text, className, chars, duration }: { text: string; className?: string; chars?: string; duration?: number }) {
  const ref = useScramble<HTMLSpanElement>(text, { chars, duration });
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden="true" />
    </span>
  );
}
