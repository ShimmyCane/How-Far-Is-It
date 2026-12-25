// Art library — every destination drawn in code on a canvas.
//
// ART[id](c, t) draws in unit space: center (0,0), radius 1. `t` is seconds, for
// gentle motion. Two families:
//   badges  — scenes that fill the square and get clipped to a circle (places on Earth)
//   bodies  — things floating in the dark, drawn without a frame (planets, stars, galaxies)
// The same drawings appear on the climb, inside the trips, and on arrival.

const { useRef: ArtRef, useEffect: ArtEffect } = React;
const TAU = Math.PI * 2;

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── small drawing helpers ─────────────────────────────────────────────────
function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); }
function oval(c, x, y, rx, ry, fill, rot = 0) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); }
function box(c, x, y, w, h, fill, r = 0) {
  c.fillStyle = fill; c.beginPath();
  if (r && c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
  c.fill();
}
function poly(c, pts, fill) {
  c.fillStyle = fill; c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath(); c.fill();
}
function stroke(c, pts, color, w, close) {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
  c.stroke();
}
function glow(c, x, y, r, rgb, a = 0.6) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.4, `rgba(${rgb},${a * 0.35})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function vfill(c, stops) {
  const g = c.createLinearGradient(0, -1, 0, 1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  c.fillStyle = g; c.fillRect(-1.05, -1.05, 2.1, 2.1);
}
function cloud(c, x, y, s, fill = '#fff') {
  c.fillStyle = fill; c.beginPath();
  c.arc(x - s * 0.55, y, s * 0.32, 0, TAU); c.arc(x, y - s * 0.16, s * 0.46, 0, TAU); c.arc(x + s * 0.55, y, s * 0.34, 0, TAU);
  c.rect(x - s * 0.55, y, s * 1.1, s * 0.32); c.fill();
}

// A sphere lit from the upper left. `paint` draws surface detail, clipped.
function ball(c, base, paint, shade = 0.62) {
  c.save();
  c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.clip();
  c.fillStyle = base; c.fillRect(-1, -1, 2, 2);
  if (paint) paint();
  const g = c.createRadialGradient(-0.42, -0.45, 0.1, -0.15, -0.15, 1.28);
  g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.35, 'rgba(255,255,255,0)');
  g.addColorStop(0.62, 'rgba(8,4,30,0.12)'); g.addColorStop(1, `rgba(8,4,30,${shade})`);
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function bands(c, list, wobble = 0) {
  let y = -1;
  for (const [h, col] of list) {
    c.fillStyle = col; c.beginPath(); c.moveTo(-1, y);
    for (let i = 0; i <= 16; i++) c.lineTo(-1 + i / 8, y + Math.sin(i * 0.9 + y * 9) * wobble);
    c.lineTo(1, y + h + 0.06); c.lineTo(-1, y + h + 0.06); c.fill();
    y += h;
  }
}

// ─── the real Earth, seen from above any point ─────────────────────────────
const LAND_XYZ = (window.LAND || []).map(ring => {
  const out = new Float32Array(ring.length / 2 * 3);
  for (let i = 0, j = 0; i < ring.length; i += 2, j += 3) {
    const lon = ring[i] * Math.PI / 180, lat = ring[i + 1] * Math.PI / 180;
    out[j] = Math.cos(lat) * Math.cos(lon); out[j + 1] = Math.cos(lat) * Math.sin(lon); out[j + 2] = Math.sin(lat);
  }
  return out;
});
// Returns project(lat, lon) → [x, y, z] on a unit globe; z > 0 faces us.
function globeView(lat0, lon0) {
  const a = lat0 * Math.PI / 180, b = lon0 * Math.PI / 180;
  const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
  const xyz = (X, Y, Z) => {
    const f = X * cb + Y * sb;
    return [Y * cb - X * sb, -(Z * ca - f * sa), Z * sa + f * ca];
  };
  const project = (lat, lon) => {
    const p = lat * Math.PI / 180, l = lon * Math.PI / 180;
    return xyz(Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p));
  };
  return { xyz, project };
}
function drawEarth(c, lat0, lon0) {
  const { xyz } = globeView(lat0, lon0);
  glow(c, 0, 0, 1.25, '120,200,255', 0.7);
  ball(c, '#2f86cf', () => {
    c.fillStyle = '#6fbf73'; c.strokeStyle = '#4f9d62'; c.lineWidth = 0.008;
    for (const ring of LAND_XYZ) {
      let seen = false, wound = 0, prev = null, wasBack = false;
      c.beginPath();
      for (let j = 0; j < ring.length; j += 3) {
        let [x, y, z] = xyz(ring[j], ring[j + 1], ring[j + 2]);
        const back = z < 0;
        // far-side points slide to the rim so shapes close along the horizon
        if (z < 0) { const h = Math.hypot(x, y) || 1; x /= h; y /= h; } else seen = true;
        const a = Math.atan2(y, x);
        let d = prev === null ? 0 : a - prev;
        if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
        wound += d;
        // between two far-side points follow the rim; a straight line would cut across the front
        if (back && wasBack) c.arc(0, 0, 1, prev, prev + d, d < 0);
        prev = a; wasBack = back;
        if (j) c.lineTo(x, y); else c.moveTo(x, y);
      }
      if (!seen) continue;
      c.closePath();
      // Rings run clockwise. One that circles us the other way encloses the point behind
      // the globe, so the land is what lies outside the traced shape: flip it with the rim.
      const behind = wound < -Math.PI;
      if (behind) { c.moveTo(1, 0); c.arc(0, 0, 1, 0, TAU); }
      c.fill(behind ? 'evenodd' : 'nonzero');
      c.stroke();
    }
    // ice caps
    c.fillStyle = 'rgba(255,255,255,0.9)';
    for (const pole of [1, -1]) {
      let seen = false; c.beginPath();
      const lat = pole > 0 ? 80 : -72, p = lat * Math.PI / 180;
      for (let k = 0; k <= 48; k++) {
        const l = k / 48 * TAU;
        let [x, y, z] = xyz(Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p));
        if (z < 0) { const h = Math.hypot(x, y) || 1; x /= h; y /= h; } else seen = true;
        if (k) c.lineTo(x, y); else c.moveTo(x, y);
      }
      if (seen) c.fill();
    }
  }, 0.5);
}

// ─── galaxies ──────────────────────────────────────────────────────────────
// One spiral, pre-scattered; each caller picks colors, tilt and turn.
const spiralCache = {};
function spiral(c, { seed = 1, arms = 2, n = 520, twist = 5.4, tilt = 1, rot = 0, turn = 0, core = '255,226,168', arm = ['#cfe0ff', '#ffffff', '#ffb8d8', '#a9b8ff'], size = 0.018 }) {
  const key = `${seed}/${arms}/${n}/${twist}`;
  const pts = spiralCache[key] || (spiralCache[key] = (() => {
    const r = seeded(seed), out = [];
    for (let i = 0; i < n; i++) {
      const d = Math.pow(r(), 0.72);
      const spread = (r() + r() + r() - 1.5) * (0.5 + 0.35 * (1 - d));
      const a = (i % arms) / arms * TAU + d * twist + spread * 0.62;
      out.push([d, a, 0.45 + r() * 1.1, r(), i % 4]);
    }
    return out;
  })());
  // fine dust when drawn large, bolder dots when it is a small medal
  size = Math.min(size, 0.0075 + 0.5 / Math.abs(c.getTransform().a || 1));
  c.save(); c.rotate(rot); c.scale(1, tilt);
  glow(c, 0, 0, 1.08, '150,130,230', 0.4);
  for (const [d, a, s, o, k] of pts) {
    c.globalAlpha = 0.35 + o * 0.6;
    const x = Math.cos(a + turn) * d, y = Math.sin(a + turn) * d;
    oval(c, x, y, size * s, size * s / Math.max(0.45, tilt), arm[k % arm.length]);
  }
  c.globalAlpha = 1;
  glow(c, 0, 0, 0.42, core, 1); glow(c, 0, 0, 0.2, '255,250,235', 1);
  c.restore();
}
function miniGalaxy(c, x, y, s, k, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  const cols = ['255,214,160', '190,205,255', '255,190,210', '255,236,205'];
  c.scale(1, k % 3 === 0 ? 0.8 : 0.38);
  glow(c, 0, 0, s, cols[k % 4], 0.95); disc(c, 0, 0, s * 0.16, '#fffaf0');
  c.restore();
}
function web(c, seed, w, h, n, alpha = 0.5) {
  const r = seeded(seed), nodes = Array.from({ length: n }, () => [(r() * 2 - 1) * w, (r() * 2 - 1) * h, r()]);
  c.lineCap = 'round';
  nodes.forEach((a, i) => {
    nodes.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1]), j]).sort((p, q) => p[0] - q[0]).slice(1, 4).forEach(([d, j]) => {
      if (j < i) return;
      const b = nodes[j];
      for (const [lw, al] of [[0.09, 0.10], [0.035, 0.22], [0.012, 0.55]]) {
        c.strokeStyle = `rgba(214,140,235,${al * alpha * 1.6})`; c.lineWidth = lw * Math.min(w, h);
        c.beginPath(); c.moveTo(a[0], a[1]);
        c.quadraticCurveTo((a[0] + b[0]) / 2 + (a[2] - 0.5) * d * 0.5, (a[1] + b[1]) / 2 + (b[2] - 0.5) * d * 0.5, b[0], b[1]); c.stroke();
      }
    });
  });
  nodes.forEach(([x, y, q]) => glow(c, x, y, (0.08 + q * 0.09) * Math.min(w, h), '255,216,190', 0.95 * alpha + 0.2));
}

function starDots(c, n, seed, spread = 1, color = '#fff') {
  const r = seeded(seed);
  for (let i = 0; i < n; i++) { c.globalAlpha = 0.3 + r() * 0.7; disc(c, (r() * 2 - 1) * spread, (r() * 2 - 1) * spread, 0.006 + r() * 0.014, color); }
  c.globalAlpha = 1;
}
function pine(c, x, y, h, col) {
  box(c, x - h * 0.05, y - h * 0.2, h * 0.1, h * 0.2, '#7a4a2c');
  for (let i = 0; i < 3; i++) poly(c, [[x, y - h + i * h * 0.22], [x - h * (0.17 + i * 0.07), y - h * 0.62 + i * h * 0.22], [x + h * (0.17 + i * 0.07), y - h * 0.62 + i * h * 0.22]], col);
}
function roundTree(c, x, y, s, col = '#3f9b5a') {
  box(c, x - s * 0.09, y - s * 0.6, s * 0.18, s * 0.6, '#8a5733');
  disc(c, x - s * 0.28, y - s * 0.72, s * 0.32, col); disc(c, x + s * 0.28, y - s * 0.72, s * 0.32, col); disc(c, x, y - s, s * 0.4, col);
  disc(c, x - s * 0.12, y - s * 1.08, s * 0.16, 'rgba(255,255,255,0.18)');
}
function starBall(c, r, hot, rgb, mid) {
  glow(c, 0, 0, r * 2.6, rgb, 0.75);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, hot); g.addColorStop(0.65, mid); g.addColorStop(1, `rgba(${rgb},1)`);
  disc(c, 0, 0, r, g);
}
function sparkle(c, x, y, s, col) {
  poly(c, [[x, y - s], [x + s * 0.12, y - s * 0.12], [x + s, y], [x + s * 0.12, y + s * 0.12], [x, y + s], [x - s * 0.12, y + s * 0.12], [x - s, y], [x - s * 0.12, y - s * 0.12]], col);
}
function drawWhale(c, t = 0) {
  // nose at x=-1, tail tip at x=1
  const flick = Math.sin(t * 1.4) * 0.05;
  c.fillStyle = '#3f7fa8'; c.beginPath();
  c.moveTo(-1, 0.02); c.bezierCurveTo(-0.98, -0.2, -0.6, -0.25, -0.25, -0.22);
  c.bezierCurveTo(0.2, -0.18, 0.55, -0.07, 0.82, -0.03 + flick);
  c.lineTo(1, -0.17 + flick); c.quadraticCurveTo(0.95, 0, 1, 0.13 + flick); c.lineTo(0.8, 0.04 + flick);
  c.bezierCurveTo(0.5, 0.1, 0.1, 0.24, -0.35, 0.23); c.bezierCurveTo(-0.75, 0.22, -0.97, 0.16, -1, 0.02); c.fill();
  c.fillStyle = '#cfe3ec'; c.beginPath(); c.moveTo(-0.985, 0.06); c.bezierCurveTo(-0.7, 0.08, -0.35, 0.09, 0.05, 0.15);
  c.bezierCurveTo(-0.15, 0.21, -0.25, 0.23, -0.35, 0.23); c.bezierCurveTo(-0.75, 0.22, -0.95, 0.17, -0.985, 0.06); c.fill();
  for (let i = 0; i < 5; i++) stroke(c, [[-0.9 + i * 0.03, 0.095 + i * 0.025], [-0.25 + i * 0.02, 0.12 + i * 0.022]], 'rgba(63,127,168,0.55)', 0.007);
  poly(c, [[-0.42, 0.12], [-0.2, 0.36], [-0.27, 0.12]], '#2f668a');
  poly(c, [[0.46, -0.11], [0.56, -0.17], [0.56, -0.085]], '#2f668a');
  disc(c, -0.68, 0.01, 0.018, '#12304a'); disc(c, -0.685, 0.005, 0.006, '#fff');
}

// ─── bodies (no frame) ─────────────────────────────────────────────────────
const RING = (c, front, cols, tilt = 0.32) => {
  // draw the back half before the planet and the front half after it
  c.save(); c.rotate(-0.3); c.scale(1, tilt);
  cols.forEach(([r, w, col]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, front ? 0 : Math.PI, front ? Math.PI : TAU); c.stroke(); });
  c.restore();
};
const shrink = (c, s, f) => { c.save(); c.scale(s, s); f(); c.restore(); };

const BODIES = {
  earth_loop: (c, t) => {
    shrink(c, 0.86, () => drawEarth(c, 12, -80 + t * 5));
    c.save(); c.rotate(-0.25); c.strokeStyle = '#ffd34d'; c.lineWidth = 0.05; c.setLineDash([0.1, 0.09]); c.beginPath(); c.ellipse(0, 0, 1.0, 0.3, 0, 0.1, Math.PI - 0.1); c.stroke(); c.setLineDash([]); c.restore();
  },
  earth: (c, t) => drawEarth(c, 18, -100 + t * 3),
  moon: (c) => {
    glow(c, 0, 0, 1.4, '255,248,214', 0.45);
    ball(c, '#ece6d2', () => {
      [[-0.3, -0.35, 0.34, 0.26], [0.18, -0.42, 0.24, 0.2], [0.35, -0.05, 0.27, 0.22], [-0.45, 0.12, 0.25, 0.3], [0.08, 0.05, 0.2, 0.14]].forEach(([x, y, a, b]) => oval(c, x, y, a, b, 'rgba(150,146,150,0.42)', x));
      const r = seeded(9);
      for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.94, s = 0.025 + r() * 0.07; const x = Math.cos(a) * d, y = Math.sin(a) * d; disc(c, x, y, s, 'rgba(120,112,112,0.35)'); disc(c, x + s * 0.25, y + s * 0.25, s * 0.75, 'rgba(255,252,238,0.4)'); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; stroke(c, [[-0.08, 0.66], [-0.08 + Math.cos(a) * 0.3, 0.66 + Math.sin(a) * 0.26]], 'rgba(255,255,248,0.35)', 0.02); }
      disc(c, -0.08, 0.66, 0.07, '#fffdf0');
    }, 0.5);
  },
  webb: (c, t) => {
    c.save(); c.translate(0, -0.08); c.rotate(Math.sin(t * 0.4) * 0.04);
    [0, 1, 2, 3].forEach(i => poly(c, [[-0.98, 0.52 + i * 0.07], [-0.2, 0.36 + i * 0.08], [0.98, 0.5 + i * 0.07], [0.15, 0.78 + i * 0.07]], ['#f2d6e6', '#cfa9cf', '#a583b8', '#7f649c'][i]));
    stroke(c, [[0, 0.5], [0, 0.1]], '#9aa0b8', 0.05);
    const R = 0.165, hx = R * Math.sqrt(3), cells = [];
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2 && (q || r)) cells.push([q, r]);
    cells.forEach(([q, r]) => {
      const x = R * 1.5 * q, y = hx * (r + q / 2) - 0.17, p = [];
      for (let k = 0; k < 6; k++) p.push([x + Math.cos(k * TAU / 6) * R * 0.95, y + Math.sin(k * TAU / 6) * R * 0.95]);
      poly(c, p, ['#ffcf4a', '#f7bb35', '#ffdc78'][Math.abs(q * 2 + r) % 3]);
    });
    stroke(c, [[-0.5, 0.2], [0, -0.32], [0.5, 0.2]], '#59607c', 0.025); stroke(c, [[0, -0.95], [0, -0.32]], '#59607c', 0.025); disc(c, 0, -0.3, 0.07, '#3d4460');
    c.restore();
    sparkle(c, -0.42, -0.5, 0.16 + Math.sin(t * 2) * 0.04, 'rgba(255,255,255,0.9)');
  },
  venus: (c, t) => { glow(c, 0, 0, 1.3, '255,220,150', 0.45); ball(c, '#e8b868', () => { bands(c, [[0.35, '#f3d79a'], [0.25, '#e4b266'], [0.3, '#f0cc88'], [0.28, '#d99f52'], [0.3, '#efc982'], [0.6, '#dba75c']], 0.07); [[-0.3, -0.2], [0.3, 0.2], [-0.1, 0.5]].forEach(([x, y], i) => oval(c, x + Math.sin(t * 0.3 + i) * 0.08, y, 0.5, 0.05, 'rgba(255,246,215,0.6)', -0.18)); }); },
  sun: (c, t) => {
    glow(c, 0, 0, 1.9, '255,180,60', 0.75);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.06, l = 1.16 + Math.sin(t * 1.3 + i * 2.1) * 0.06; poly(c, [[Math.cos(a - 0.12) * 0.9, Math.sin(a - 0.12) * 0.9], [Math.cos(a) * l, Math.sin(a) * l], [Math.cos(a + 0.12) * 0.9, Math.sin(a + 0.12) * 0.9]], '#ffb02e'); }
    const g = c.createRadialGradient(-0.2, -0.25, 0, 0, 0, 0.95); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffd84a'); g.addColorStop(1, '#ff9d1f'); disc(c, 0, 0, 0.93, g);
    [[0.35, 0.25, 0.08], [-0.4, 0.38, 0.06], [0.1, -0.45, 0.05]].forEach(([x, y, s]) => oval(c, x, y, s * 1.4, s, 'rgba(214,96,12,0.55)'));
  },
  mars: (c) => { glow(c, 0, 0, 1.25, '255,140,100', 0.35); ball(c, '#d2643a', () => { oval(c, -0.2, 0.15, 0.7, 0.2, '#a9452a', 0.15); oval(c, 0.45, -0.25, 0.4, 0.17, '#b9502f', -0.3); oval(c, -0.45, -0.4, 0.3, 0.13, '#e38657'); stroke(c, [[-0.5, 0.05], [-0.15, 0.1], [0.2, 0.04], [0.55, 0.1]], '#7d2e1c', 0.045); disc(c, -0.62, -0.12, 0.09, '#ec9a6b'); oval(c, 0, -0.97, 0.4, 0.14, '#fff6ef'); oval(c, 0.05, 1, 0.3, 0.1, '#fff6ef'); }); },
  jupiter: (c, t) => { ball(c, '#e6c9a0', () => { bands(c, [[0.22, '#b98f6b'], [0.2, '#f0dcbc'], [0.24, '#b5764a'], [0.12, '#e9c79a'], [0.3, '#f7ead2'], [0.24, '#c07e52'], [0.2, '#efd8b4'], [0.16, '#a9754f'], [0.5, '#cda780']], 0.028); const x = 0.32 + Math.sin(t * 0.15) * 0.1; oval(c, x, 0.36, 0.27, 0.16, '#f0d4b4'); oval(c, x, 0.36, 0.21, 0.115, '#c9482c'); oval(c, x, 0.36, 0.11, 0.05, '#e2714c'); }); },
  saturn: (c) => shrink(c, 0.72, () => {
    const R = [[1.38, 0.13, '#b59a6c'], [1.58, 0.2, '#ead09a'], [1.8, 0.14, '#cbb07c']];
    RING(c, false, R); ball(c, '#ecd08c', () => { c.rotate(-0.3); bands(c, [[0.4, '#cfae6c'], [0.3, '#f0d9a0'], [0.3, '#dcbb78'], [0.35, '#f6e4b4'], [0.3, '#d9b871'], [0.6, '#c6a262']], 0.012); }); RING(c, true, R);
  }),
  uranus: (c) => shrink(c, 0.88, () => { const R = [[1.4, 0.03, 'rgba(210,240,245,0.8)'], [1.5, 0.015, 'rgba(210,240,245,0.6)']]; c.save(); c.rotate(1.45); RING(c, false, R, 0.3); c.restore(); ball(c, '#9fe0e2', () => { c.rotate(1.2); bands(c, [[0.5, '#c4f0ec'], [0.5, '#a6e4e6'], [0.5, '#8fd4dc'], [0.6, '#79c2d0']], 0.01); }); c.save(); c.rotate(1.45); RING(c, true, R, 0.3); c.restore(); }),
  neptune: (c, t) => { glow(c, 0, 0, 1.25, '90,130,255', 0.4); ball(c, '#3f68dc', () => { bands(c, [[0.45, '#2f50be'], [0.35, '#4f7cee'], [0.4, '#3b62d6'], [0.4, '#5687f2'], [0.6, '#2c4bb4']], 0.03); oval(c, -0.2, 0.1, 0.24, 0.11, '#1f3a94'); [[0.2, -0.32], [-0.15, 0.27], [0.4, 0.4]].forEach(([x, y], i) => oval(c, x + Math.sin(t * 0.4 + i) * 0.06, y, 0.22, 0.025, 'rgba(255,255,255,0.75)', -0.08)); }); },
  pluto: (c) => ball(c, '#cdb197', () => { oval(c, -0.6, 0.2, 0.5, 0.26, '#7c4e38'); oval(c, 0.8, 0.35, 0.3, 0.2, '#8e5d43'); oval(c, 0, -0.95, 0.7, 0.3, '#e0bf95'); c.fillStyle = '#fbf0e0'; c.beginPath(); c.moveTo(0.18, 0.62); c.bezierCurveTo(-0.5, 0.2, -0.3, -0.28, 0.1, -0.05); c.bezierCurveTo(0.4, -0.35, 0.85, 0.1, 0.18, 0.62); c.fill(); }),
  voyager: (c, t) => {
    c.save(); c.rotate(-0.35 + Math.sin(t * 0.3) * 0.05);
    stroke(c, [[0.1, 0.1], [0.98, 0.42]], '#b9bfd2', 0.03); for (let i = 1; i < 6; i++) stroke(c, [[0.1 + i * 0.15, 0.06 + i * 0.054], [0.12 + i * 0.15, 0.17 + i * 0.054]], '#b9bfd2', 0.016);
    stroke(c, [[-0.05, 0.15], [-0.6, 0.72]], '#b9bfd2', 0.04); [0, 1, 2].forEach(i => { c.save(); c.translate(-0.36 - i * 0.13, 0.47 + i * 0.135); c.rotate(-0.8); box(c, -0.05, -0.08, 0.1, 0.16, '#4d536b', 0.02); c.restore(); });
    box(c, -0.27, 0.0, 0.54, 0.24, '#d9a83e', 0.04); box(c, -0.27, 0.0, 0.54, 0.07, '#8d6a24', 0.03); disc(c, 0.03, 0.15, 0.075, '#ffe08a'); disc(c, 0.03, 0.15, 0.02, '#8d6a24');
    c.fillStyle = '#eef1f8'; c.beginPath(); c.ellipse(0, -0.2, 0.62, 0.24, 0, 0, TAU); c.fill(); oval(c, 0, -0.24, 0.52, 0.17, '#c6ccdc');
    stroke(c, [[-0.3, -0.22], [0, -0.62], [0.3, -0.22]], '#8f97ad', 0.025); disc(c, 0, -0.62, 0.06, '#eef1f8'); c.restore();
  },
  light_year: (c, t) => { glow(c, 0, 0, 0.5, '255,214,120', 0.9); disc(c, 0, 0, 0.07, '#fff6d0'); BODIES.comets(c, t); },
  // the icy edge alone, for the trip there (the Sun is where that trip starts)
  comets: (c, t) => {
    const r = seeded(77);
    for (let i = 0; i < 170; i++) { const a = r() * TAU, d = 0.62 + r() * 0.4, z = r(); c.globalAlpha = 0.35 + z * 0.65; disc(c, Math.cos(a + t * 0.02) * d, Math.sin(a + t * 0.02) * d, 0.01 + z * 0.018, '#bfe4ff'); }
    c.globalAlpha = 1;
    const a = -0.9 + Math.sin(t * 0.2) * 0.1, x = Math.cos(a) * 0.72, y = Math.sin(a) * 0.72;
    c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, 0, 0.5, 0); g.addColorStop(0, 'rgba(190,232,255,0.95)'); g.addColorStop(1, 'rgba(190,232,255,0)'); poly(c, [[0, -0.06], [0.5, -0.13], [0.5, 0.13], [0, 0.06]], g); disc(c, 0, 0, 0.075, '#fff'); c.restore();
  },
  proxima: (c, t) => { starBall(c, 0.52, '#fff1df', '255,104,58', '#ffab6b'); const a = t * 0.5 + 0.6; c.strokeStyle = 'rgba(255,190,160,0.35)'; c.lineWidth = 0.012; c.beginPath(); c.ellipse(0, 0, 0.95, 0.3, -0.2, 0, TAU); c.stroke(); c.save(); c.rotate(-0.2); disc(c, Math.cos(a) * 0.95, Math.sin(a) * 0.3, 0.075, '#8fc6e8'); c.restore(); },
  trappist: (c, t) => {
    starBall(c, 0.26, '#ffe0c2', '232,64,40', '#ff8250');
    ['#d98a5c', '#e8c08a', '#8fb7d8', '#7cc7a4', '#6fa3e0', '#a9b8e8', '#e6ebf5'].forEach((col, i) => { const d = 0.38 + i * 0.105; c.strokeStyle = 'rgba(255,200,180,0.28)'; c.lineWidth = 0.008; c.beginPath(); c.ellipse(0, 0, d, d * 0.62, 0, 0, TAU); c.stroke(); const a = i * 2.3 + t * (0.7 - i * 0.07); disc(c, Math.cos(a) * d, Math.sin(a) * d * 0.62, 0.042 + (i % 3) * 0.008, col); });
  },
  pleiades: (c, t) => {
    const S = [[-0.5, 0.1, 1], [-0.12, -0.12, 1.25], [0.02, 0.3, 0.9], [0.3, -0.28, 1], [0.44, 0.05, 1.05], [0.62, -0.1, 0.7], [-0.72, -0.22, 0.75], [-0.68, 0.06, 0.6]];
    S.forEach(([x, y, s]) => { oval(c, x, y, 0.36 * s, 0.2 * s, 'rgba(90,140,255,0.1)', -0.6); glow(c, x, y, 0.42 * s, '110,160,255', 0.7); });
    S.forEach(([x, y, s], i) => { sparkle(c, x, y, 0.2 * s * (1 + Math.sin(t * 1.7 + i) * 0.1), '#dbe8ff'); disc(c, x, y, 0.05 * s, '#fff'); }); starDots(c, 26, 5, 0.85, '#cfe0ff');
  },
  orion: (c, t) => {
    const r = seeded(21);
    for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.62; glow(c, Math.cos(a) * d * 1.15, Math.sin(a) * d * 0.9, 0.2 + r() * 0.36, ['255,96,150', '255,140,110', '150,110,240', '90,190,220'][i % 4], 0.3); }
    c.fillStyle = 'rgba(40,14,54,0.55)'; c.beginPath(); c.moveTo(-0.5, -0.55); c.quadraticCurveTo(-0.12, -0.42, -0.1, -0.14); c.quadraticCurveTo(-0.34, -0.2, -0.62, -0.05); c.fill();
    glow(c, 0.06, 0.02, 0.36, '255,244,230', 0.9); [[0, 0], [0.1, 0.06], [0.12, -0.05], [0.03, 0.09]].forEach(([x, y], i) => sparkle(c, x, y, 0.085 + Math.sin(t * 2 + i) * 0.015, '#fff')); starDots(c, 34, 8, 0.85);
  },
  galaxy: (c, t) => spiral(c, { seed: 3, arms: 4, n: 1100, turn: -t * 0.03, tilt: 0.82, rot: -0.25 }),
  lmc: (c, t) => { const r = seeded(31); c.save(); c.rotate(-0.4); glow(c, 0, 0, 0.95, '170,150,240', 0.5); c.save(); c.scale(1, 0.34); glow(c, 0, 0, 0.62, '255,236,205', 0.95); c.restore(); for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.pow(r(), 0.8) * 0.86; c.globalAlpha = 0.3 + r() * 0.6; disc(c, Math.cos(a) * d, Math.sin(a) * d * 0.62, 0.007 + r() * 0.012, ['#dfe6ff', '#fff', '#bcd0ff'][i % 3]); } c.globalAlpha = 1; [[-0.42, -0.2, 0.2], [0.3, 0.22, 0.13], [0.5, -0.12, 0.1], [-0.2, 0.28, 0.09]].forEach(([x, y, s]) => glow(c, x, y, s, '255,90,160', 0.9)); c.restore(); },
  andromeda: (c, t) => { spiral(c, { seed: 12, arms: 2, twist: 7.5, n: 1000, tilt: 0.36, rot: -0.55, turn: t * 0.03, core: '255,232,190', arm: ['#c9d8ff', '#ffffff', '#ffd9b0', '#8fb0ff'] }); glow(c, -0.35, 0.5, 0.13, '255,240,215', 0.9); glow(c, 0.42, -0.02, 0.07, '255,240,215', 0.9); },
  m87: (c, t) => {
    glow(c, 0, 0, 1.15, '255,190,110', 0.4); c.save(); c.rotate(-0.55); const g = c.createLinearGradient(0.5, 0, 1.2, 0); g.addColorStop(0, 'rgba(150,200,255,0.95)'); g.addColorStop(1, 'rgba(150,200,255,0)'); poly(c, [[0.5, -0.03], [1.2, -0.1], [1.2, 0.1], [0.5, 0.03]], g); c.restore();
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, b = 0.5 + 0.5 * Math.sin(a - 0.3 + Math.sin(t * 0.5) * 0.3); c.strokeStyle = `rgb(255,${Math.round(90 + b * 130)},${Math.round(20 + b * 80)})`; c.lineWidth = 0.13 + b * 0.13; c.lineCap = 'butt'; c.beginPath(); c.arc(0, 0, 0.46, a, a + TAU / 46); c.stroke(); }
    c.save(); c.globalCompositeOperation = 'source-over'; disc(c, 0, 0, 0.37, '#07020c'); c.restore();
  },
  coma: (c) => { const r = seeded(44); glow(c, 0, 0, 1.1, '180,120,220', 0.4); for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.pow(r(), 0.8) * 0.9; miniGalaxy(c, Math.cos(a) * d, Math.sin(a) * d * 0.85, 0.05 + r() * 0.12, i, r() * 3); } miniGalaxy(c, -0.17, 0.02, 0.34, 0, 0.4); miniGalaxy(c, 0.24, -0.08, 0.3, 3, -0.4); },
  great_wall: (c) => { const r = seeded(63); c.save(); c.rotate(-0.35); for (let i = 0; i < 34; i++) glow(c, -0.95 + i * 0.058, Math.sin(i * 0.35) * 0.16, 0.2, '200,110,230', 0.32); for (let i = 0; i < 120; i++) { const x = r() * 2 - 1, y = Math.sin((x + 0.95) * 6) * 0.16 + (r() + r() - 1) * 0.24; miniGalaxy(c, x, y, 0.03 + r() * 0.05, i, r() * 3); } c.restore(); },
  first_galaxies: (c, t) => { const r = seeded(83); for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 1.5, y = (r() - 0.5) * 1.5; glow(c, x, y, 0.14 + r() * 0.1, '255,70,50', 0.75); disc(c, x, y, 0.025, '#ffd2b8'); } glow(c, 0, 0, 0.62 + Math.sin(t) * 0.03, '255,80,50', 0.9); [[0, 0, 0.15], [0.14, 0.08, 0.09], [-0.11, 0.1, 0.08], [0.04, -0.14, 0.07]].forEach(([x, y, s]) => glow(c, x, y, s * 1.6, '255,214,170', 1)); },
  edge: (c, t) => {
    glow(c, 0, 0, 1.25, '255,150,80', 0.5);
    c.save(); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.clip(); c.fillStyle = '#1a0726'; c.fillRect(-1, -1, 2, 2); c.rotate(t * 0.01); web(c, 7, 1, 1, 34, 0.75); c.restore();
    const r = seeded(51); for (let i = 0; i < 110; i++) { const a = i / 110 * TAU; c.strokeStyle = ['#ff9a4a', '#ffc861', '#e8543c', '#5f86d8', '#ffb052'][Math.floor(r() * 5)]; c.lineWidth = 0.05 + r() * 0.06; c.beginPath(); c.arc(0, 0, 0.96, a, a + 0.075); c.stroke(); }
    disc(c, 0, 0, 0.03, '#fff'); glow(c, 0, 0, 0.12, '255,255,255', 0.8);
  },
};

// ─── badges (clipped to a circle) ──────────────────────────────────────────
const BADGES = {
  steps: (c) => { vfill(c, [[0, '#ffe2ad'], [1, '#ffc977']]); [[-0.3, 0.35, -0.2], [0.3, -0.3, 0.2]].forEach(([x, y, r]) => { c.save(); c.translate(x, y); c.rotate(r); oval(c, 0, -0.1, 0.19, 0.28, '#d9552f'); oval(c, 0, 0.32, 0.13, 0.13, '#d9552f'); c.restore(); }); },
  bedroom: (c, t) => {
    vfill(c, [[0, '#bfe8e2'], [1, '#8fd0cc']]); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.02; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(i * 0.28, -1); c.lineTo(i * 0.28, 0.5); c.moveTo(-1, i * 0.28); c.lineTo(1, i * 0.28); c.stroke(); }
    box(c, -1, 0.55, 2, 0.6, '#e9a25e'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-0.78, 0.02); c.lineTo(0.78, 0.02); c.quadraticCurveTo(0.74, 0.62, 0.42, 0.62); c.lineTo(-0.42, 0.62); c.quadraticCurveTo(-0.74, 0.62, -0.78, 0.02); c.fill(); box(c, -0.85, -0.05, 1.7, 0.12, '#fff', 0.06); disc(c, -0.4, 0.68, 0.07, '#d9a83e'); disc(c, 0.4, 0.68, 0.07, '#d9a83e');
    [[-0.55, -0.1, 0.13], [-0.35, -0.16, 0.16], [0.42, -0.12, 0.15], [0.6, -0.08, 0.1]].forEach(([x, y, s]) => disc(c, x, y, s, '#f4fdff')); const b = Math.sin(t * 2) * 0.02; oval(c, 0.02, -0.16 + b, 0.2, 0.13, '#ffd034'); disc(c, -0.1, -0.34 + b, 0.12, '#ffd034'); poly(c, [[-0.2, -0.36 + b], [-0.34, -0.31 + b], [-0.2, -0.28 + b]], '#f07a2a'); disc(c, -0.13, -0.37 + b, 0.02, '#2b2140');
  },
  attic: (c) => { vfill(c, [[0, '#ffd99c'], [1, '#f3b36b']]); box(c, -0.55, -0.72, 1.1, 1.4, '#fff3dc', 0.04); box(c, -0.43, -0.6, 0.86, 1.28, '#c8452f', 0.03); [[-0.3, -0.46], [0.05, -0.46], [-0.3, 0.1], [0.05, 0.1]].forEach(([x, y]) => box(c, x, y, 0.25, 0.42, '#a83522', 0.03)); disc(c, 0.33, 0.06, 0.05, '#ffd34d'); box(c, -1, 0.68, 2, 0.5, '#8a6a4a'); box(c, -0.45, 0.72, 0.9, 0.14, '#4a7a5a', 0.03); roundTree(c, -0.78, 0.7, 0.42); roundTree(c, 0.78, 0.7, 0.42); },
  whale: (c, t) => { vfill(c, [[0, '#8fdcee'], [0.4, '#3aa4cf'], [1, '#134f86']]); [-0.6, 0, 0.5].forEach((x, i) => poly(c, [[x, -1], [x + 0.18, -1], [x - 0.2 + i * 0.1, 1], [x - 0.5 + i * 0.1, 1]], 'rgba(255,255,255,0.09)')); shrink(c, 0.88, () => drawWhale(c, t)); [[-0.7, -0.45, 0.05], [-0.62, -0.6, 0.035], [-0.74, -0.7, 0.025]].forEach(([x, y, s]) => disc(c, x, y, s, 'rgba(255,255,255,0.65)')); },
  field: (c) => { c.fillStyle = '#4fae55'; c.fillRect(-1, -1, 2, 2); for (let i = 0; i < 6; i++) if (i % 2) box(c, -1 + i / 3, -1, 1 / 3, 2, '#45a04c'); for (let i = 1; i < 6; i++) box(c, -1.012 + i / 3, -1, 0.024, 2, 'rgba(255,255,255,0.85)'); c.save(); c.rotate(-0.5); oval(c, 0, 0, 0.5, 0.29, '#96502c'); poly(c, [[-0.5, 0], [-0.36, -0.1], [-0.36, 0.1]], '#7f3f20'); poly(c, [[0.5, 0], [0.36, -0.1], [0.36, 0.1]], '#7f3f20'); box(c, -0.2, -0.02, 0.4, 0.04, '#fff'); [-0.14, -0.05, 0.04, 0.13].forEach(x => box(c, x - 0.012, -0.08, 0.03, 0.16, '#fff')); c.restore(); },
  park: (c) => { vfill(c, [[0, '#9fdcf2'], [1, '#e3f6e6']]); cloud(c, 0.35, -0.6, 0.3); oval(c, 0, 1.05, 1.5, 0.75, '#7cc66c'); roundTree(c, -0.52, 0.5, 0.62); roundTree(c, 0.72, 0.42, 0.4, '#57ad5c'); stroke(c, [[-0.05, 0.6], [0.02, -0.1], [0.42, -0.1], [0.5, 0.6]], '#d9552f', 0.05); [0.12, 0.3].forEach(x => { stroke(c, [[x, -0.1], [x, 0.32]], '#5b4a3a', 0.02); box(c, x - 0.07, 0.31, 0.14, 0.05, '#ffcf3f', 0.02); }); },
  school: (c) => { vfill(c, [[0, '#8fd0f0'], [1, '#e8f5ef']]); cloud(c, -0.5, -0.62, 0.26); box(c, -1, 0.5, 2, 0.6, '#78bd68'); box(c, -0.82, -0.05, 1.64, 0.58, '#f4d9a6'); poly(c, [[-0.3, -0.05], [0, -0.42], [0.3, -0.05]], '#d9552f'); box(c, -0.3, -0.06, 0.6, 0.6, '#fbe7bf'); box(c, -0.86, -0.12, 0.56, 0.08, '#d9552f'); box(c, 0.3, -0.12, 0.56, 0.08, '#d9552f'); box(c, -0.11, 0.2, 0.22, 0.33, '#4a7fb8', 0.02); disc(c, 0, -0.17, 0.09, '#fff'); stroke(c, [[0, -0.22], [0, -0.17], [0.04, -0.15]], '#33304a', 0.015); [-0.72, -0.5, 0.4, 0.62].forEach(x => box(c, x - 0.04, 0.08, 0.16, 0.18, '#6fb3dd', 0.02)); stroke(c, [[0.7, -0.12], [0.7, -0.72]], '#8d93a8', 0.025); poly(c, [[0.7, -0.72], [0.98, -0.64], [0.7, -0.54]], '#ffcf3f'); },
  family_house: (c, t) => { vfill(c, [[0, '#ffd3a1'], [1, '#fff0d4']]); disc(c, 0.55, -0.5, 0.2, '#ffb03d'); box(c, -1, 0.5, 2, 0.6, '#86c274'); box(c, -0.52, -0.1, 1.04, 0.62, '#fff5e2'); poly(c, [[-0.72, -0.05], [0, -0.58], [0.72, -0.05]], '#3f8f8c'); box(c, 0.28, -0.6, 0.14, 0.3, '#b86a4a'); for (let i = 0; i < 3; i++) disc(c, 0.36 + Math.sin(t + i) * 0.04, -0.7 - i * 0.12, 0.06 + i * 0.02, 'rgba(255,255,255,0.75)'); box(c, -0.12, 0.14, 0.24, 0.38, '#c8452f', 0.03); disc(c, 0.07, 0.34, 0.02, '#ffd34d'); [-0.4, 0.2].forEach(x => { box(c, x, 0.05, 0.2, 0.2, '#ffd977', 0.02); stroke(c, [[x + 0.1, 0.05], [x + 0.1, 0.25]], '#fff', 0.015); }); [-0.24, 0.24].forEach(x => { stroke(c, [[x, -0.06], [x, 0.02]], '#7a2c1c', 0.012); oval(c, x, 0.07, 0.055, 0.065, '#e2402c'); }); },
  far_school: (c) => { vfill(c, [[0, '#ff9f7a'], [0.55, '#ffd59a'], [1, '#ffe9bf']]); disc(c, -0.35, -0.12, 0.24, '#fff0b8'); [[-0.9, 0.3], [-0.68, 0.5], [-0.42, 0.36], [0.4, 0.62], [0.64, 0.42], [0.84, 0.3]].forEach(([x, h]) => box(c, x - 0.1, 0.25 - h, 0.2, h + 0.2, '#8a5a86')); poly(c, [[-0.22, 0.25], [0.12, 0.25], [1, 1.1], [-1, 1.1]], '#5a5670'); [0.36, 0.55, 0.82].forEach((y, i) => box(c, -0.03 - i * 0.004, y, 0.05 + i * 0.02, 0.09 + i * 0.04, '#ffe08a')); [[-0.74, 0.62, 0.9], [0.72, 0.55, 0.75]].forEach(([x, y, s]) => { stroke(c, [[x, y], [x + 0.04, y - 0.8 * s]], '#6b4636', 0.04); for (let k = 0; k < 7; k++) { const a = Math.PI + k * Math.PI / 6; c.strokeStyle = '#2f7a52'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x + 0.04, y - 0.8 * s); c.quadraticCurveTo(x + 0.04 + Math.cos(a) * 0.16, y - 0.8 * s - 0.14, x + 0.04 + Math.cos(a) * 0.28, y - 0.8 * s + Math.sin(a) * 0.12 + 0.1); c.stroke(); } }); },
  space_edge: (c, t) => { vfill(c, [[0, '#070a2c'], [0.4, '#173a8c'], [0.62, '#5cb8ea'], [0.75, '#d8f3ff'], [1, '#d8f3ff']]); c.save(); c.beginPath(); c.rect(-1, -1, 2, 1); c.clip(); starDots(c, 46, 4); c.restore(); oval(c, 0, 2.55, 2.5, 2.1, '#3a8fd2'); oval(c, -0.35, 0.72, 0.4, 0.09, '#6fbf73', -0.1); cloud(c, 0.4, 0.7, 0.2, 'rgba(255,255,255,0.85)'); c.save(); c.translate(0.1, -0.2 + Math.sin(t * 1.5) * 0.02); c.rotate(0.35); shrink(c, 0.42, () => rocketShape(c, t)); c.restore(); },
  sequoia: (c) => { vfill(c, [[0, '#bfe6d2'], [1, '#eef6d2']]); [-0.85, -0.55, 0.5, 0.8].forEach((x, i) => pine(c, x, 0.6, 0.8 + (i % 2) * 0.25, i % 2 ? '#6fae84' : '#5a9d76')); box(c, -1, 0.56, 2, 0.6, '#6b9f56'); c.fillStyle = '#b5562f'; c.beginPath(); c.moveTo(-0.4, 0.74); c.quadraticCurveTo(-0.22, 0.45, -0.2, -1); c.lineTo(0.2, -1); c.quadraticCurveTo(0.22, 0.45, 0.4, 0.74); c.fill(); [-0.12, -0.02, 0.1].forEach(x => stroke(c, [[x, -1], [x * 1.1, 0.1], [x * 1.8, 0.7]], '#8f3f20', 0.02)); [[-0.32, -0.72, 0.26], [0.34, -0.8, 0.27], [-0.25, -0.95, 0.24]].forEach(([x, y, s]) => disc(c, x, y, s, '#3f8a56')); c.save(); c.translate(0.55, 0.74); shrink(c, 0.2, () => kidShape(c, 0)); c.restore(); },
  iss: (c, t) => { vfill(c, [[0, '#060a2a'], [1, '#12306e']]); starDots(c, 40, 14); oval(c, 0, 2.3, 2.3, 1.75, '#7fd0ff'); oval(c, 0, 2.34, 2.3, 1.75, '#2f86cf'); oval(c, 0.35, 0.75, 0.4, 0.07, '#6fbf73', 0.1); c.save(); c.translate(0, -0.15 + Math.sin(t) * 0.02); c.rotate(-0.22); shrink(c, 0.9, () => stationShape(c)); c.restore(); },
  canyon: (c) => { vfill(c, [[0, '#7fc6ea'], [0.5, '#ffe3b8'], [1, '#ffe3b8']]); disc(c, 0.5, -0.5, 0.15, '#fff3c4'); ['#d98a5c', '#c8643c', '#a94c34', '#86382e'].forEach((col, i) => { const y = -0.2 + i * 0.26, g = 0.72 - i * 0.17; poly(c, [[-1, y], [-g - 0.12, y], [-g, y + 0.28], [-1, 1.1]], col); poly(c, [[1, y - 0.06], [g + 0.1, y - 0.06], [g, y + 0.28], [1, 1.1]], col); poly(c, [[-1, y + 0.26], [-g, y + 0.26], [-g + 0.05, 1.1], [-1, 1.1]], col); poly(c, [[1, y + 0.26], [g, y + 0.26], [g - 0.05, 1.1], [1, 1.1]], col); }); poly(c, [[-0.2, 0.1], [0.2, 0.1], [0.28, 1.1], [-0.28, 1.1]], '#e9b184'); c.fillStyle = '#3f9fb8'; c.beginPath(); c.moveTo(-0.04, 0.2); c.bezierCurveTo(0.16, 0.45, -0.2, 0.6, -0.16, 1.1); c.lineTo(0.14, 1.1); c.bezierCurveTo(0.04, 0.6, 0.24, 0.45, 0.02, 0.2); c.fill(); },
  hawaii: (c, t) => { vfill(c, [[0, '#ff9e80'], [0.5, '#ffd9a0'], [0.55, '#36b0c9'], [1, '#1f7fa8']]); disc(c, 0.3, -0.12, 0.26, '#fff0b0'); box(c, -1, 0.1, 2, 1, '#2f9fc0'); poly(c, [[-1, 0.12], [-0.55, -0.42], [-0.4, -0.38], [-0.28, -0.42], [0.2, 0.12]], '#4a7f62'); poly(c, [[-0.55, -0.42], [-0.4, -0.38], [-0.28, -0.42], [-0.34, -0.3], [-0.42, -0.34], [-0.5, -0.28]], '#e8583a'); for (let i = 0; i < 4; i++) stroke(c, [[-0.8 + i * 0.4 + Math.sin(t + i) * 0.05, 0.3 + i * 0.07], [-0.5 + i * 0.4 + Math.sin(t + i) * 0.05, 0.3 + i * 0.07]], 'rgba(255,255,255,0.6)', 0.025); oval(c, 0.55, 0.95, 0.9, 0.35, '#ffe2a6'); c.strokeStyle = '#8a5733'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(0.62, 0.75); c.quadraticCurveTo(0.6, 0.3, 0.4, 0.0); c.stroke(); for (let k = 0; k < 7; k++) { const a = Math.PI * 0.95 + k * Math.PI * 1.1 / 6; c.strokeStyle = k % 2 ? '#2f8f5a' : '#3faa6a'; c.lineWidth = 0.075; c.beginPath(); c.moveTo(0.4, 0); c.quadraticCurveTo(0.4 + Math.cos(a) * 0.3, -0.22 + Math.sin(a) * 0.1, 0.4 + Math.cos(a) * 0.48, Math.sin(a) * 0.2 + 0.08); c.stroke(); } },
  dalian: (c, t) => { vfill(c, [[0, '#f27a8a'], [0.5, '#ffc7a0'], [1, '#ffc7a0']]); disc(c, -0.42, -0.3, 0.22, '#fff0cf'); [[-0.75, 0.5, 0.16], [-0.5, 0.78, 0.15], [-0.25, 0.55, 0.18], [0.02, 0.95, 0.15], [0.26, 0.62, 0.18], [0.52, 0.8, 0.16], [0.78, 0.46, 0.18]].forEach(([x, h, w], i) => { box(c, x - w / 2, 0.3 - h, w, h, i % 2 ? '#8e3f6a' : '#a54d74', 0.02); for (let k = 0; k < h / 0.12 - 1; k++) box(c, x - w * 0.28, 0.36 - h + k * 0.12, w * 0.56, 0.035, 'rgba(255,221,150,0.8)'); }); box(c, -1, 0.28, 2, 0.9, '#3a7fa8'); const b = Math.sin(t * 1.3) * 0.02; poly(c, [[-0.2, 0.62 + b], [0.42, 0.62 + b], [0.3, 0.78 + b], [-0.1, 0.78 + b]], '#7a2f34'); [0, 1].forEach(i => poly(c, [[-0.02 + i * 0.24, 0.6 + b], [0.0 + i * 0.24, 0.14 + b + i * 0.08], [0.2 + i * 0.2, 0.28 + b + i * 0.06], [0.19 + i * 0.2, 0.6 + b]], '#e2402c')); for (let i = 0; i < 4; i++) stroke(c, [[-0.9 + i * 0.45, 0.5 + (i % 2) * 0.36], [-0.65 + i * 0.45, 0.5 + (i % 2) * 0.36]], 'rgba(255,255,255,0.4)', 0.025); },
  south_pole: (c, t) => { vfill(c, [[0, '#0f2a5c'], [0.6, '#4a8fb8'], [1, '#bfe4ee']]); starDots(c, 24, 6); [['80,240,180', -0.55], ['140,160,255', -0.36]].forEach(([rgb, y], k) => { for (let i = 0; i < 22; i++) { const x = -1 + i * 0.1, yy = y + Math.sin(i * 0.5 + t * 0.6 + k) * 0.12; const g = c.createLinearGradient(0, yy - 0.3, 0, yy + 0.1); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},0.55)`); c.fillStyle = g; c.fillRect(x, yy - 0.3, 0.11, 0.4); } }); oval(c, 0, 1.1, 1.6, 0.75, '#f7fcff'); for (let i = 0; i < 7; i++) box(c, -0.06, 0.52 - i * 0.12, 0.12, 0.121, i % 2 ? '#fff' : '#e2402c'); disc(c, 0, -0.32, 0.14, '#dfeaf2'); disc(c, -0.04, -0.37, 0.05, '#fff'); [-0.62, -0.38, 0.38, 0.62].forEach((x, i) => { stroke(c, [[x, 0.66], [x, 0.16]], '#7c8798', 0.02); poly(c, [[x, 0.16], [x + 0.2, 0.21 + Math.sin(t * 2 + i) * 0.015], [x, 0.3]], ['#ffcf3f', '#4a7fd8', '#4faf5a', '#f07a2a'][i]); }); },
  place: (c) => { vfill(c, [[0, '#a8dcf0'], [1, '#eef6e0']]); oval(c, 0, 1, 1.4, 0.6, '#86c274'); c.fillStyle = '#e2402c'; c.beginPath(); c.moveTo(0, 0.55); c.bezierCurveTo(-0.55, -0.05, -0.42, -0.6, 0, -0.6); c.bezierCurveTo(0.42, -0.6, 0.55, -0.05, 0, 0.55); c.fill(); disc(c, 0, -0.18, 0.17, '#fff'); },
};

// ─── little travelers (unit size, facing right; the rocket points up) ──────
function kidShape(c, phase) {
  // feet at y=0, head top at about y=-1.95
  const s = Math.sin(phase * TAU) * 0.32;
  stroke(c, [[0, -0.75], [s, -0.06]], '#2f3a6e', 0.17); stroke(c, [[0, -0.75], [-s, -0.06]], '#3d4a86', 0.17);
  oval(c, s + 0.08, -0.05, 0.18, 0.09, '#d9552f'); oval(c, -s + 0.08, -0.05, 0.18, 0.09, '#d9552f');
  box(c, -0.5, -1.3, 0.28, 0.5, '#2f8f8a', 0.1);
  c.fillStyle = '#ffcf3f'; c.beginPath(); c.moveTo(-0.24, -1.32); c.lineTo(0.22, -1.32); c.lineTo(0.36, -0.62); c.lineTo(-0.36, -0.62); c.fill();
  stroke(c, [[0, -1.18], [s * 0.9 + 0.12, -0.82]], '#f0b92a', 0.13);
  disc(c, 0.02, -1.58, 0.29, '#f3c39c');
  c.fillStyle = '#ffcf3f'; c.beginPath(); c.arc(0, -1.62, 0.34, Math.PI * 0.72, Math.PI * 1.92); c.quadraticCurveTo(0.1, -1.72, -0.06, -1.5); c.fill();
  disc(c, 0.17, -1.56, 0.035, '#2b2140');
}
function carShape(c) { box(c, -0.95, -0.55, 1.9, 0.4, '#e8583a', 0.14); c.fillStyle = '#e8583a'; c.beginPath(); c.moveTo(-0.62, -0.5); c.lineTo(-0.4, -0.95); c.lineTo(0.3, -0.95); c.lineTo(0.6, -0.5); c.fill(); poly(c, [[-0.46, -0.54], [-0.32, -0.85], [-0.06, -0.85], [-0.06, -0.54]], '#d8f0fa'); poly(c, [[0.03, -0.54], [0.03, -0.85], [0.25, -0.85], [0.44, -0.54]], '#d8f0fa'); [-0.52, 0.52].forEach(x => { disc(c, x, -0.16, 0.2, '#2b2140'); disc(c, x, -0.16, 0.08, '#d8dbe6'); }); disc(c, 0.9, -0.4, 0.06, '#ffe08a'); }
function planeShape(c) { poly(c, [[-0.1, 0], [-0.5, -0.95], [-0.24, -0.95], [0.36, 0], [-0.24, 0.95], [-0.5, 0.95]], '#d5dcea'); poly(c, [[-0.72, 0], [-1, -0.4], [-0.84, -0.4], [-0.45, 0], [-0.84, 0.4], [-1, 0.4]], '#e8583a'); oval(c, 0, 0, 1, 0.17, '#fff'); disc(c, 0.76, 0, 0.09, '#4a7fb8'); }
function rocketShape(c, t = 0) { const f = 0.42 + Math.sin(t * 22) * 0.08; poly(c, [[-0.2, 0.7], [0, 0.72 + f * 1.4], [0.2, 0.7]], '#ff9d2e'); poly(c, [[-0.1, 0.7], [0, 0.7 + f * 0.8], [0.1, 0.7]], '#fff0b0'); poly(c, [[-0.3, 0.2], [-0.62, 0.8], [-0.25, 0.68]], '#d9402c'); poly(c, [[0.3, 0.2], [0.62, 0.8], [0.25, 0.68]], '#d9402c'); c.fillStyle = '#f6f8ff'; c.beginPath(); c.moveTo(0, -1); c.bezierCurveTo(0.42, -0.55, 0.4, 0.2, 0.25, 0.72); c.lineTo(-0.25, 0.72); c.bezierCurveTo(-0.4, 0.2, -0.42, -0.55, 0, -1); c.fill(); c.fillStyle = '#d9402c'; c.beginPath(); c.moveTo(0, -1); c.quadraticCurveTo(0.2, -0.8, 0.27, -0.56); c.lineTo(-0.27, -0.56); c.quadraticCurveTo(-0.2, -0.8, 0, -1); c.fill(); disc(c, 0, -0.18, 0.16, '#33477f'); disc(c, 0, -0.18, 0.11, '#8fd4f2'); }
function stationShape(c) { box(c, -0.95, -0.03, 1.9, 0.06, '#c3c9d8'); [-0.88, -0.6, 0.42, 0.7].forEach(x => { [-0.5, 0.06].forEach(y => { box(c, x, y, 0.19, 0.44, '#d9962e', 0.01); for (let i = 1; i < 5; i++) box(c, x, y + i * 0.088, 0.19, 0.012, '#8a5a18'); }); }); box(c, -0.3, -0.1, 0.62, 0.2, '#f2f4fa', 0.08); box(c, -0.08, -0.34, 0.17, 0.66, '#dfe3ee', 0.07); disc(c, 0.22, 0, 0.05, '#4a7fb8'); }
const TRAVELER = {
  walk: (c, p) => kidShape(c, p * 14), drive: (c) => carShape(c), fly: (c) => planeShape(c), rocket: (c, p, t) => rocketShape(c, t),
};

function artFor(j) {
  const id = j.body && BODIES[j.body] ? j.body : (j.art || j.id);
  if (BODIES[id]) return { draw: BODIES[id], framed: false };
  return { draw: BADGES[id] || BADGES.place, framed: true };
}
// Draw a destination at (x, y) with radius r, framed only when it needs a frame.
function drawArt(c, j, x, y, r, t) {
  const { draw, framed } = artFor(j);
  c.save(); c.translate(x, y); c.scale(r, r);
  if (framed) { c.save(); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.clip(); draw(c, t); c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 0.09; c.beginPath(); c.arc(0, 0, 0.96, 0, TAU); c.stroke(); }
  else draw(c, t);
  c.restore();
}

// ─── canvas component ──────────────────────────────────────────────────────
const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// `draw(ctx, w, h, t, props)` runs each frame, or only when props change if `still`
// is set or the person asked their device for less motion.
function Canvas({ draw, label, still, className, data }) {
  const ref = ArtRef(null);
  const live = ArtRef({});
  live.current = { draw, data };
  const paint = ArtRef(null);
  const frozen = still || reducedMotion();
  ArtEffect(() => {
    const el = ref.current, c = el.getContext('2d');
    let raf = 0, w = 0, h = 0;
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth; h = el.clientHeight;
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    paint.current = (t) => {
      if (w < 2 || h < 2) return;
      c.clearRect(0, 0, w, h); c.save(); live.current.draw(c, w, h, t, live.current.data); c.restore();
    };
    const loop = (ms) => { paint.current(ms / 1000); raf = requestAnimationFrame(loop); };
    const ro = new ResizeObserver(() => { size(); paint.current(frozen ? 2 : performance.now() / 1000); });
    ro.observe(el); size();
    if (frozen) paint.current(2); else raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [frozen]);
  ArtEffect(() => { if (frozen && paint.current) paint.current(2); });
  return <canvas ref={ref} className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

const drawMedal = (c, w, h, t, j) => drawArt(c, j, w / 2, h / 2, Math.min(w, h) * (artFor(j).framed ? 0.46 : 0.38), t);
function Medal({ journey, still, className }) {
  return <Canvas draw={drawMedal} data={journey} still={still} className={className} />;
}

Object.assign(window, {
  TAU, seeded, disc, oval, box, poly, stroke, glow, cloud, starDots, sparkle, spiral, miniGalaxy, web, drawEarth, globeView, drawWhale,
  kidShape, rocketShape, stationShape, TRAVELER, BODIES, drawArt, artFor, Canvas, Medal, reducedMotion,
});
