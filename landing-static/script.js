// AptiIQ landing page - standalone behaviour.
// 1. Floating geometry behind the hero (a lightweight 2D canvas take on the
//    Three.js scene used inside the React app).
// 2. Scroll-reveal for cards (replaces framer-motion's whileInView).

const canvas = document.getElementById('hero-bg');

if (canvas) {
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let width = 0;
  let height = 0;

  const resize = () => {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // --- geometry -----------------------------------------------------------
  const PHI = 1.6180339887;
  const unique = (verts) => {
    const seen = new Set();
    return verts.filter((v) => {
      const key = v.map((n) => n.toFixed(3)).join(',');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  const icoVerts = unique(
    [1, -1].flatMap((s1) =>
      [1, -1].flatMap((s2) => [
        [0, s1, s2 * PHI],
        [s1, s2 * PHI, 0],
        [s2 * PHI, 0, s1],
      ])
    )
  );
  const octaVerts = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  const torusVerts = [];
  const torusEdges = [];
  const TORUS_RING = 16;
  const TORUS_TUBE = 8;
  for (let i = 0; i < TORUS_RING; i++) {
    const u = (i / TORUS_RING) * Math.PI * 2;
    for (let j = 0; j < TORUS_TUBE; j++) {
      const v = (j / TORUS_TUBE) * Math.PI * 2;
      const R = 0.85;
      const r = 0.26;
      const x = (R + r * Math.cos(v)) * Math.cos(u);
      const y = r * Math.sin(v);
      const z = (R + r * Math.cos(v)) * Math.sin(u);
      torusVerts.push([x, y, z]);
      const nextI = (i + 1) % TORUS_RING;
      const nextJ = (j + 1) % TORUS_TUBE;
      torusEdges.push([i * TORUS_TUBE + j, nextI * TORUS_TUBE + j]);
      torusEdges.push([i * TORUS_TUBE + j, i * TORUS_TUBE + nextJ]);
    }
  }
  const edgesOf = (verts, max) => {
    const edges = [];
    for (let i = 0; i < verts.length; i++) {
      for (let j = i + 1; j < verts.length; j++) {
        const a = verts[i];
        const b = verts[j];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        if (d <= max) edges.push([i, j]);
      }
    }
    return edges;
  };

  const SHAPES = [
    { x: 0.1, y: 0.28, scale: 46, color: '#4f46e5', speed: 0.45, kind: 'ico', wireframe: true },
    { x: 0.9, y: 0.26, scale: 50, color: '#d97706', speed: 0.38, kind: 'torus', wireframe: false },
    { x: 0.13, y: 0.76, scale: 40, color: '#d97706', speed: 0.55, kind: 'octa', wireframe: true },
    { x: 0.87, y: 0.78, scale: 44, color: '#4f46e5', speed: 0.42, kind: 'ico', wireframe: false },
    { x: 0.52, y: 0.14, scale: 36, color: '#059669', speed: 0.5, kind: 'octa', wireframe: true },
    { x: 0.44, y: 0.92, scale: 42, color: '#6366f1', speed: 0.35, kind: 'torus', wireframe: true },
  ].map((shape) => ({
    ...shape,
    verts: shape.kind === 'ico' ? icoVerts : shape.kind === 'octa' ? octaVerts : torusVerts,
    edges: shape.kind === 'ico' ? edgesOf(icoVerts, 2.1) : shape.kind === 'octa' ? edgesOf(octaVerts, 1.5) : torusEdges,
    rx: Math.random() * Math.PI,
    ry: Math.random() * Math.PI,
  }));

  const PARTICLES = Array.from({ length: 140 }, (_, i) => {
    const rand = (seed) => {
      const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return value - Math.floor(value);
    };
    return {
      x: (rand(i * 3 + 1) - 0.5) * 22,
      y: (rand(i * 3 + 2) - 0.5) * 14,
      z: (rand(i * 3 + 3) - 0.5) * 10 - 2,
    };
  });

  // --- drawing ------------------------------------------------------------
  const project = (v, rx, ry, cx, cy, scale) => {
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const x1 = v[0] * cosY + v[2] * sinY;
    const z1 = -v[0] * sinY + v[2] * cosY;
    const cosX = Math.cos(rx);
    const sinX = Math.sin(rx);
    const y1 = v[1] * cosX - z1 * sinX;
    const z2 = v[1] * sinX + z1 * cosX;
    const depth = 1 / (1 + (z2 + 3) * 0.14);
    return [cx + x1 * scale * depth, cy - y1 * scale * depth, depth];
  };

  const drawShape = (shape) => {
    const cx = shape.x * width + pointer.x * 14;
    const cy = shape.y * height + pointer.y * 10;
    const points = shape.verts.map((v) => project(v, shape.rx, shape.ry, cx, cy, shape.scale));
    if (!shape.wireframe) {
      ctx.beginPath();
      points.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.closePath();
      ctx.fillStyle = shape.color;
      ctx.globalAlpha = 0.1;
      ctx.fill();
    }
    ctx.globalAlpha = shape.wireframe ? 0.32 : 0.22;
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const [a, b] of shape.edges) {
      const p1 = points[a];
      const p2 = points[b];
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  const drawParticles = () => {
    const ry = performance.now() * 0.00002;
    for (const particle of PARTICLES) {
      const p = project([particle.x, particle.y, particle.z], 0.1, ry, width / 2 + pointer.x * 18, height / 2 + pointer.y * 14, 26);
      ctx.globalAlpha = 0.18 + p[2] * 0.2;
      ctx.fillStyle = '#6366f1';
      ctx.beginPath();
      ctx.arc(p[0], p[1], 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const frame = (time) => {
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    ctx.clearRect(0, 0, width, height);
    drawParticles();
    for (const shape of SHAPES) {
      shape.rx += 0.0016 * shape.speed;
      shape.ry += 0.0024 * shape.speed;
      drawShape(shape);
    }
    if (!reduceMotion) requestAnimationFrame(frame);
  };

  resize();
  window.addEventListener('resize', () => {
    resize();
    if (reduceMotion) frame(0);
  });
  window.addEventListener('pointermove', (event) => {
    pointer.tx = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (event.clientY / window.innerHeight - 0.5) * 2;
  });
  requestAnimationFrame(frame);
}

// --- floating header, reading progress and active nav ----------------------
const header = document.querySelector('.site-header');
const prog = document.querySelector('.prog');
const onScroll = () => {
  if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  if (prog) {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    prog.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
  }
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const navLinks = [...document.querySelectorAll('.header-nav a')];
// Warm paper tints that shift subtly as each section takes over the screen.
const TONES = { features: '#faf8f4', roles: '#f6f0e5', 'how-it-works': '#fbf7ef', 'get-started': '#f8f2e8' };
if ('IntersectionObserver' in window && navLinks.length) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        navLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + entry.target.id));
        const tone = TONES[entry.target.id];
        if (tone) document.body.style.backgroundColor = tone;
      }
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  document.querySelectorAll('section[id]').forEach((section) => sectionObserver.observe(section));
}

// --- marquee bands ---------------------------------------------------------
document.querySelectorAll('.marquee[data-items]').forEach((band) => {
  const group = () =>
    `<div class="marquee-group">${band.dataset.items
      .split('|')
      .map((item) => `<span>${item} <i>✦</i></span>`)
      .join('')}</div>`;
  band.innerHTML = `<div class="marquee-track">${group()}${group()}</div>`;
});

// --- scroll reveal ---------------------------------------------------------
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.1 }
  );
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}
