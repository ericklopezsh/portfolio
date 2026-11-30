// ink.js — optional life for the e-ink page. The page works fully without it.
// 1) "ink dust": sparse specks drifting up, drawn at a low frame rate with
//    ghosting (previous frames fade out slowly), like an e-ink panel.
// 2) "refresh flash": a short ink/paper flash when the theme is toggled.
// Both stay off under prefers-reduced-motion.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const toggle = document.getElementById('theme');

  toggle?.addEventListener('change', () => {
    if (reduce.matches) return;
    root.classList.remove('flash');
    void root.offsetWidth; // restart the animation
    root.classList.add('flash');
  });

  const canvas = document.createElement('canvas');
  canvas.className = 'ink-dust';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  const FPS = 12;          // low refresh rate on purpose
  const GHOST = 0.3;       // how much of the last frame is erased each tick
  const AREA_PER_SPECK = 16000;
  const mouse = { x: -1e4, y: -1e4 };
  let w = 0, h = 0, specks = [], ink = '#222', raf = 0, last = 0;

  const readInk = () => {
    ink = getComputedStyle(root).getPropertyValue('--ink').trim() || ink;
    ctx.clearRect(0, 0, w, h);
  };

  const spawn = (y) => ({
    x: Math.random() * w,
    y,
    size: Math.random() < 0.8 ? 1 : 2,
    vy: -(Math.random() * 0.8 + 0.2),
    vx: 0,
    alpha: Math.random() * 0.35 + 0.15,
    phase: Math.random() * Math.PI * 2,
  });

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((w * h) / AREA_PER_SPECK);
    specks = Array.from({ length: n }, () => spawn(Math.random() * h));
    readInk();
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (now - last < 1000 / FPS) return;
    last = now;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = GHOST;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = ink;

    for (const s of specks) {
      const dx = s.x - mouse.x, dy = s.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 8100) { const d = Math.sqrt(d2) || 1; s.vx += (dx / d) * 1.5; s.y += (dy / d) * 1.5; }
      s.vx *= 0.85;
      s.phase += 0.08;
      s.x += Math.sin(s.phase) * 0.4 + s.vx;
      s.y += s.vy;
      if (s.y < -4 || s.x < -4 || s.x > w + 4) Object.assign(s, spawn(h + 4));
      ctx.globalAlpha = s.alpha;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }
  }

  const start = () => { if (!raf && !reduce.matches && !document.hidden) raf = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  let resizeTimer;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 150); });
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  reduce.addEventListener('change', () => { if (reduce.matches) { stop(); ctx.clearRect(0, 0, w, h); } else start(); });
  scheme.addEventListener('change', readInk);
  toggle?.addEventListener('change', readInk);

  resize();
  start();
})();
