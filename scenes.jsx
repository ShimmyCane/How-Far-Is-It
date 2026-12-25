// Trip scenes — one canvas drawing per kind of distance. Each is
// scene(ctx, w, h, t, { journey, progress, mini }), progress in [0, 1].
// Scenes that are truly to scale say so in their caption; squeezed ones say that.

const CREAM = '#fff6e0', INK = '#241c46';

function text(c, str, x, y, size, { color = CREAM, align = 'center', halo, weight = 700, w } = {}) {
  c.font = `${weight} ${size}px "Atkinson Hyperlegible", sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle';
  if (w) { // keep the whole label on the canvas
    const half = c.measureText(str).width;
    const l = align === 'center' ? half / 2 : align === 'right' ? half : 0, r = align === 'center' ? half / 2 : align === 'left' ? half : 0;
    x = Math.max(l + 8, Math.min(w - r - 8, x));
  }
  if (halo) { c.strokeStyle = halo; c.lineWidth = size * 0.32; c.lineJoin = 'round'; c.strokeText(str, x, y); }
  c.fillStyle = color; c.fillText(str, x, y);
}
const lerp = (a, b, f) => a + (b - a) * f;
const labelSize = (w, h) => Math.max(12, Math.min(17, Math.min(w, h) * 0.034));
function caption(c, w, h, str, color = 'rgba(255,246,224,0.78)') {
  const s = Math.max(11, labelSize(w, h) * 0.85);
  text(c, str, w / 2, h - s * 1.2, s, { color, w, weight: 400 });
}
function sky(c, w, h, top, bottom) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
// Stars that drift past as you travel, nearer layers faster.
function starfield(c, w, h, progress, t, seed = 1, density = 1) {
  const r = seeded(seed), n = Math.round(Math.min(260, w * h / 2600) * density);
  for (let i = 0; i < n; i++) {
    const z = r(), x0 = r(), y = r() * h, tw = r();
    const x = (((x0 - progress * z * 0.5) % 1) + 1) % 1 * w;
    c.globalAlpha = 0.25 + z * 0.55 + Math.sin(t * 1.5 + tw * 9) * 0.15;
    disc(c, x, y, 0.4 + z * 1.3, i % 7 ? '#fff8e4' : '#b9d2ff');
  }
  c.globalAlpha = 1;
}
function route(c, pts, progress, color = '#ffd34d', width = 4) {
  // dashed whole way, solid part already done; returns position + heading
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = seg.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, progress));
  c.save(); c.globalAlpha = 0.6; c.setLineDash([1, width * 2.4]); stroke(c, pts, color, width * 0.8); c.restore();
  const done = [pts[0]]; let i = 0;
  while (i < seg.length - 1 && left > seg[i]) { left -= seg[i]; done.push(pts[i + 1]); i++; }
  const f = seg[i] ? Math.min(1, left / seg[i]) : 1;
  const pos = [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)];
  done.push(pos); stroke(c, done, color, width);
  return { x: pos[0], y: pos[1], a: Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) };
}
function traveler(c, mode, x, y, s, a, progress, t) {
  c.save(); c.translate(x, y);
  if (mode === 'walk' || mode === 'drive') { if (Math.cos(a) < -0.01) c.scale(-1, 1); }
  else { glow(c, 0, 0, s * 2, '255,214,90', 0.4); c.rotate(mode === 'rocket' ? a + Math.PI / 2 : a); }
  c.scale(s, s); (TRAVELER[mode] || TRAVELER.walk)(c, progress, t); c.restore();
}
function pin(c, x, y, str, size, w, color = '#e2402c') {
  disc(c, x, y, size * 0.42, '#fff'); disc(c, x, y, size * 0.27, color);
  if (str) text(c, str, x, y - size * 1.15, size, { color: INK, halo: '#fff', w });
}

// ─── one step, to scale against a ruler ────────────────────────────────────
function sceneSteps(c, w, h, t, { progress, mini }) {
  sky(c, w, h, '#ffe9c4', '#ffd290');
  const floor = h * 0.74, inch = Math.min(w / 58, h * 0.6 / 50), x0 = w / 2 - inch * 15;
  for (let i = 0; i < w / 60; i++) box(c, i * 60, 0, 30, floor, 'rgba(255,255,255,0.16)');
  box(c, 0, floor, w, h - floor, '#d98f52'); for (let i = 1; i < 4; i++) box(c, 0, floor + (h - floor) * i / 4, w, 1.5, 'rgba(120,64,24,0.28)');
  box(c, x0, floor + 8, inch * 30, Math.max(14, inch * 2.6), '#fff3c8', 3);
  for (let i = 0; i <= 30; i++) box(c, x0 + i * inch - 0.5, floor + 8, 1, (i % 6 ? 0.35 : 0.65) * Math.max(14, inch * 2.6), INK);
  [0, 30].forEach(i => text(c, i ? '30 inches' : '0', x0 + i * inch, floor + 22 + Math.max(14, inch * 2.6), labelSize(w, h), { color: INK, w }));
  const x = x0 + progress * inch * 30, s = inch * 24;
  c.save(); c.translate(x, floor - Math.abs(Math.sin(progress * Math.PI)) * inch * 1.5); c.scale(s, s); kidShape(c, 0.25 + progress * 0.5); c.restore();
}

// ─── the house, cut open ───────────────────────────────────────────────────
function sceneIndoor(c, w, h, t, { journey, progress, mini }) {
  sky(c, w, h, '#8fd3ee', '#dff3ea');
  const u = Math.min(w / 104, h / 84), X = v => w / 2 + (v - 50) * u, Y = v => h / 2 + (v - 41) * u;
  const B = (x, y, a, b, f, r = 0) => box(c, X(x), Y(y), a * u, b * u, f, r * u), P = (p, f) => poly(c, p.map(([x, y]) => [X(x), Y(y)]), f), L = (p, col, s) => stroke(c, p.map(([x, y]) => [X(x), Y(y)]), col, s * u);
  box(c, 0, Y(75), w, h, '#7cbd69'); cloud(c, X(8), Y(12), 9 * u); cloud(c, X(92), Y(6), 7 * u);
  P([[4, 29], [50, 3], [96, 29]], '#3f8f8c'); P([[13, 28], [50, 8], [87, 28]], '#f6cf97');
  B(9, 28, 82, 47, '#8a5733'); B(10.5, 30, 38, 20, '#ffd9b8'); B(51, 30, 38.5, 20, '#c4e9e4'); B(10.5, 52, 38, 21.5, '#fff0cc'); B(51, 52, 38.5, 21.5, '#f9dfa9');
  // bedroom + bathroom
  B(13, 42, 17, 6, '#e8583a', 1.4); B(13, 39.5, 5.5, 4, '#fff', 1.2); B(12, 36, 1.6, 14, '#7a4a2c', 0.5); B(35, 34, 7, 7, '#a8dcf0', 0.6); L([[38.5, 34], [38.5, 41]], '#fff', 0.5); L([[35, 37.5], [42, 37.5]], '#fff', 0.5);
  B(71, 43.5, 15, 5, '#fff', 2); B(70, 42.5, 17, 1.8, '#eef6f8', 0.9); disc(c, X(75), Y(42), 1.4 * u, '#ffd034'); B(58, 40, 5, 2, '#fff', 0.8); B(59.7, 42, 1.6, 8, '#e2ecef'); B(58, 32, 5, 6, '#eafaff', 0.6);
  // downstairs
  B(56, 62.5, 14, 6, '#4a7fb8', 1.6); B(54.5, 65.5, 17, 5, '#3f6fa6', 1.6); B(56, 70, 1.4, 3.5, '#5b3a22'); B(68.5, 70, 1.4, 3.5, '#5b3a22'); B(79, 57, 8, 16.5, '#c8452f', 0.6); disc(c, X(85.2), Y(66), 0.6 * u, '#ffd34d');
  B(14, 64, 12, 9.5, '#b8733f', 0.6); [0, 1, 2].forEach(i => B(15.2 + i * 3.6, 65.4, 2.8, 2.6, ['#e8583a', '#4faf5a', '#ffcf3f'][i], 0.3));
  // attic boxes + ladder + stairs
  B(24, 22.5, 6, 5.5, '#b5824f', 0.4); B(31, 24.5, 4.5, 3.5, '#9c6a3c', 0.4); L([[42.5, 27], [42.5, 49]], '#7a4a2c', 0.8); L([[46.5, 27], [46.5, 49]], '#7a4a2c', 0.8); for (let i = 0; i < 7; i++) L([[42.5, 29 + i * 3], [46.5, 29 + i * 3]], '#7a4a2c', 0.6);
  for (let i = 0; i < 8; i++) B(31 + i * 2.4, 50.5 + i * 2.9, 3, 23 - i * 2.9, '#c98d5a');
  B(9, 28, 82, 2, '#7a4a2c'); B(9, 50, 82, 2, '#7a4a2c'); B(49, 30, 2, 9, '#7a4a2c');
  const attic = journey.id === 'attic';
  const path = (attic ? [[27, 28], [44.5, 28], [44.5, 50], [32, 50], [51, 73.4], [83, 73.4]] : [[22, 50], [78, 50]]).map(([x, y]) => [X(x), Y(y)]);
  const at = route(c, path, progress, '#ffd34d', Math.max(3, u * 0.9));
  const fs = labelSize(w, h);
  if (!mini) { pin(c, path[0][0], path[0][1], '', fs); text(c, journey.fromLabel || 'start', path[0][0], path[0][1] - 15 * u, fs, { color: INK, halo: '#fff', w }); const e = path[path.length - 1]; pin(c, e[0], e[1], '', fs); text(c, journey.toLabel || journey.short, e[0], e[1] - 19 * u, fs, { color: INK, halo: '#fff', w }); }
  traveler(c, 'walk', at.x, at.y, 5.2 * u, at.a, progress * 0.6, t);
}

// ─── lay it on the ground and walk along it (true scale) ───────────────────
function sceneMeasure(c, w, h, t, { journey, progress, mini }) {
  const feet = journey.miles * 5280, pad = w * 0.09, ft = (w - pad * 2) / feet, fs = labelSize(w, h);
  const X = f => pad + f * ft; let ground;
  if (journey.id === 'whale') {
    sky(c, w, h, '#bdeaf4', '#eef9ee'); ground = h * 0.72; box(c, 0, ground, w, h, '#f0d49a');
    c.save(); c.translate(w / 2, ground - (w - pad * 2) * 0.17); c.scale((w - pad * 2) / 2, (w - pad * 2) / 2); drawWhale(c, 0); c.restore();
    [0, 1].forEach(i => { c.save(); c.translate(X(22 + i * 42), ground + h * 0.115); const k = ft * 35 / 1.9; box(c, -k * 0.95, -k * 0.56, k * 1.9, k * 0.42, '#ffbe2e', 4); for (let q = 0; q < 6; q++) box(c, -k * 0.82 + q * k * 0.28, -k * 0.48, k * 0.2, k * 0.14, '#33477f', 2); [-0.6, 0.6].forEach(q => disc(c, k * q, -k * 0.12, k * 0.12, INK)); c.restore(); });
    if (!mini) text(c, 'two school buses', w / 2, ground + h * 0.115 + fs * 1.3, fs, { color: INK, w });
  } else {
    sky(c, w, h, '#66b85f', '#3f9548'); ground = h * 0.52; const H = Math.min(h * 0.66, 160 * ft), top = h * 0.48 - H / 2;
    for (let i = 0; i < 10; i++) box(c, X(feet * i / 10), top, feet * ft / 10, H, i % 2 ? '#4aa650' : '#58b85a');
    for (let i = 0; i <= 20; i++) box(c, X(feet * i / 20) - (i % 2 ? 0.5 : 1), top, i % 2 ? 1 : 2, H, 'rgba(255,255,255,0.8)');
    if (!mini) for (let i = 1; i < 10; i++) text(c, String((5 - Math.abs(5 - i)) * 10), X(feet * i / 10), top + H * 0.85, Math.min(fs * 1.15, feet * ft / 14), { color: '#fff' });
    box(c, X(0) - 3, top, 6, H, '#fff'); box(c, X(feet) - 3, top, 6, H, '#ffd34d');
  }
  const pts = [[X(0), ground], [X(feet), ground]], at = route(c, pts, progress, '#e2402c', 4);
  if (!mini) { pin(c, pts[0][0], pts[0][1], '', fs); pin(c, pts[1][0], pts[1][1], '', fs); }
  const kid = Math.max(ft * 2.1, 5); // kidShape is ~1.95 units tall → 4 ft
  c.save(); c.translate(at.x, ground); c.scale(kid, kid); kidShape(c, progress * feet / 5); c.restore();
  if (!mini) { text(c, 'you', at.x, ground - kid * 2 - fs * 1.1, fs * 1.1, { color: '#c22f1c', halo: '#fff', w }); caption(c, w, h, journey.id === 'whale' ? 'Drawn to scale. That tiny person is you.' : 'Yard lines are to scale. You would look even smaller.', journey.id === 'whale' ? '#5b4a3a' : '#fff'); }
}

// ─── straight up ───────────────────────────────────────────────────────────
function sceneSky(c, w, h, t, { journey, progress, mini }) {
  const mi = journey.miles, y0 = h * 0.9, y1 = h * (mini ? 0.16 : 0.13), Y = m => lerp(y0, y1, m / mi), fs = labelSize(w, h);
  const g = c.createLinearGradient(0, y0, 0, 0), top = mi * y0 / (y0 - y1), at = m => Math.min(1, m / top);
  g.addColorStop(0, '#d5f2ff'); g.addColorStop(at(9), '#5cb8ea'); g.addColorStop(at(32), '#2458b8'); g.addColorStop(at(62), '#101c56'); g.addColorStop(1, '#070a26');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save(); c.beginPath(); c.rect(0, 0, w, Math.max(0, Y(50))); c.clip(); starfield(c, w, h, 0, t, 5); c.restore();
  oval(c, w / 2, y0 + w * 1.6, w * 2, w * 1.6, '#5aa85c'); for (let i = 0; i < 6; i++) roundTree(c, w * (0.08 + i * 0.17), y0 + 6 + (i % 2) * 5, h * 0.03);
  cloud(c, w * 0.2, Y(3), w * 0.05); cloud(c, w * 0.8, Y(4), w * 0.06);
  const marks = [[5.5, 'top of Mount Everest'], [7, 'jets'], [20, 'weather balloons'], [50, 'shooting stars'], [62, 'the edge of space'], [250, 'the Space Station']].filter(m => m[0] <= mi * 1.001);
  let last = Infinity;
  if (!mini) marks.reverse().forEach(([m, name]) => {
    const y = Y(m), above = m > 15; if (Math.abs(last - y) < fs * 1.7) return; last = y;
    c.save(); c.setLineDash([3, 7]); stroke(c, [[w * 0.08, y], [w * 0.92, y]], above ? 'rgba(255,255,255,0.4)' : 'rgba(36,28,70,0.35)', 1.2); c.restore();
    text(c, name, w * 0.08, y - fs * 0.8, fs, { align: 'left', color: above ? CREAM : INK }); text(c, `${m} mi`, w * 0.92, y - fs * 0.8, fs, { align: 'right', color: above ? CREAM : INK });
  });
  if (mi > 200) { c.save(); c.translate(w * 0.5, y1); c.scale(h * 0.11, h * 0.11); stationShape(c); c.restore(); }
  const x = w * 0.5, p = route(c, [[x, y0], [x, y1 + h * 0.03]], progress, '#ffd34d', 3);
  traveler(c, 'rocket', p.x, p.y, h * 0.045, -Math.PI / 2, progress, t);
  if (!mini) caption(c, w, h, 'Drawn to scale, straight up from the ground.', INK);
}

// ─── over the real globe ───────────────────────────────────────────────────
const flightCache = new Map();
function flightPath(j) {
  if (j.mapId === 'earth') return { at: f => [0, -78 + f * 360], loop: true };
  const key = j.from + '/' + j.to;
  if (!flightCache.has(key)) flightCache.set(key, greatCircle(j.from, j.to, 96));
  const pts = flightCache.get(key);
  return { at: f => { const i = Math.max(0, Math.min(1, f)) * (pts.length - 1), a = Math.floor(i), b = Math.min(pts.length - 1, a + 1); return [lerp(pts[a][0], pts[b][0], i - a), lerp(pts[a][1], pts[b][1], i - a)]; } };
}
function sceneGlobe(c, w, h, t, { journey, progress, mini }) {
  sky(c, w, h, '#0c1238', '#1d3a80'); starfield(c, w, h, progress * 0.2, t, 11);
  const path = flightPath(journey), here = path.at(progress);
  const mid = path.loop ? here : path.at(0.5 + (progress - 0.5) * 0.7);
  const lat0 = Math.max(-62, Math.min(62, mid[0] + (path.loop ? 14 : 0))), lon0 = mid[1];
  const R = Math.min(w, h) * 0.41, cx = w / 2, cy = h * 0.49, fs = labelSize(w, h), view = globeView(lat0, lon0);
  c.save(); c.translate(cx, cy); c.scale(R, R); drawEarth(c, lat0, lon0); c.restore();
  const at = f => { const [a, b] = path.at(f), [x, y, z] = view.project(a, b); return [cx + x * R, cy + y * R, z]; };
  const line = (from, to, col, lw, dash) => { let run = []; const n = 120; const flush = () => { if (run.length > 1) stroke(c, run, col, lw); run = []; }; c.save(); if (dash) c.setLineDash(dash); for (let i = 0; i <= n; i++) { const p = at(lerp(from, to, i / n)); if (p[2] > 0) run.push(p); else flush(); } flush(); c.restore(); };
  const lw = Math.max(3, R * 0.018); line(progress, 1, 'rgba(255,246,224,0.9)', lw * 0.7, [1, lw * 2.4]); if (progress > 0) line(0, progress, '#ffd34d', lw);
  [[0, journey.fromLabel || 'start'], [1, path.loop ? '' : journey.toLabel || journey.short]].forEach(([f, name]) => { const p = at(f); if (p[2] > 0.02) pin(c, p[0], p[1], mini ? '' : name, fs, w); });
  if (path.loop && !mini) [[-25, 'Atlantic Ocean'], [20, 'Africa'], [75, 'Indian Ocean'], [114, 'Indonesia'], [-170, 'Pacific Ocean'], [-120, 'Pacific Ocean'], [-60, 'South America']].forEach(([lon, name]) => { const p = view.project(-13, lon); if (p[2] > 0.5) text(c, name, cx + p[0] * R, cy + p[1] * R, fs, { color: '#fff', halo: 'rgba(20,50,90,0.75)' }); });
  const a = at(progress), b = at(progress + 0.004), z = at(progress - 0.004);
  traveler(c, 'fly', a[0], a[1], R * 0.09, Math.atan2(b[1] - z[1], b[0] - z[0]), progress, t);
}

// ─── Earth, Moon, Webb: sizes AND gap to scale ─────────────────────────────
function sceneNear(c, w, h, t, { journey, progress, mini }) {
  sky(c, w, h, '#0a0f34', '#13205c'); starfield(c, w, h, progress * 0.3, t, 23);
  const pad = w * 0.1, px = (w - pad * 2) / journey.miles, y = h * 0.52, fs = labelSize(w, h), xE = pad, xD = w - pad, rE = Math.max(3959 * px, 1.5);
  const moonX = xE + 238855 * px, isMoon = journey.body === 'moon', rM = Math.max(1079 * px, 1);
  const at = route(c, [[xE + rE, y], [xD - (isMoon ? rM : 0), y]], progress, '#ffd34d', 2.5);
  c.save(); c.translate(xE, y); c.scale(rE, rE); BODIES.earth(c, 0); c.restore();
  if (!isMoon) { c.strokeStyle = 'rgba(255,246,224,0.35)'; c.lineWidth = 1.2; c.setLineDash([3, 6]); c.beginPath(); c.arc(xE, y, 238855 * px, -1.2, 1.2); c.stroke(); c.setLineDash([]); if (!mini) text(c, "the Moon's path", xE + 238855 * px * 0.78, y + 238855 * px * 0.75, fs, { align: 'left', w }); }
  disc(c, isMoon ? xD : xE + Math.cos(0.9) * 238855 * px, isMoon ? y : y + Math.sin(0.9) * 238855 * px, Math.max(rM, 2), '#ece6d2');
  // magnifying glasses, since the real things are so small at this scale
  const lens = Math.min(w * 0.115, h * 0.17), ly = mini ? h * 0.24 : h * 0.22;
  [[Math.max(lens * 1.15, xE), xE, rE, 'Earth', c2 => BODIES.earth(c2, t)], [Math.min(w - lens * 1.15, xD), xD, isMoon ? rM : 2, journey.short, c2 => (BODIES[journey.body] || BODIES.moon)(c2, t)]].forEach(([lx, bx, br, name, draw]) => {
    stroke(c, [[lx, ly + lens], [bx, y - br - 3]], 'rgba(255,211,77,0.6)', 1.5); disc(c, lx, ly, lens, '#1a2a70'); c.save(); c.translate(lx, ly); c.scale(lens * 0.68, lens * 0.68); draw(c); c.restore();
    c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.beginPath(); c.arc(lx, ly, lens, 0, TAU); c.stroke(); if (!mini) text(c, name, lx, ly + lens + fs * 1.1, fs, { halo: '#101a4c', w });
  });
  traveler(c, 'rocket', at.x, at.y, Math.min(w, h) * 0.035, 0, progress, t);
  if (!mini) {
    if (isMoon) { const n = 30, d = (xD - xE) / n; for (let i = 0; i < n; i++) { c.strokeStyle = 'rgba(143,212,242,0.55)'; c.lineWidth = 1; c.beginPath(); c.arc(xE + rE + d * (i + 0.5), y + h * 0.13, Math.max(1, rE - 0.7), 0, TAU); c.stroke(); } text(c, 'You could line up 30 Earths in the gap.', w / 2, y + h * 0.13 + rE + fs * 1.3, fs, { w }); }
    caption(c, w, h, 'Drawn to scale. Space really is this empty.');
  }
}

// ─── the solar system from above (squeezed) ────────────────────────────────
const AU = { mercury: 0.39, venus: 0.72, earth: 1, mars: 1.52, jupiter: 5.2, saturn: 9.58, uranus: 19.2, neptune: 30.1, pluto: 39.5, voyager: 173 };
const PLANET_R = { mercury: 0.55, venus: 0.85, earth: 0.9, mars: 0.7, jupiter: 1.7, saturn: 1.45, uranus: 1.15, neptune: 1.1, pluto: 0.5, voyager: 1.2, sun: 2 };
const ANGLE = { mercury: 2.2, venus: 1.3, earth: 2.75, mars: 0.4, jupiter: -1, saturn: 0.72, uranus: -2.5, neptune: 1.9, pluto: 0.25, voyager: -0.95 };
function sceneSolar(c, w, h, t, { journey, progress, mini }) {
  sky(c, w, h, '#120f40', '#2a1f66'); starfield(c, w, h, progress * 0.15, t, 31);
  const dest = journey.body, toSun = dest === 'sun', maxAu = toSun ? 1 : Math.max(AU[dest] || 1.6, 1.52), fs = labelSize(w, h);
  const cx = w / 2, cy = h * 0.49, RX = w * 0.43, RY = Math.min(h * 0.4, w * 0.43), sunR = Math.min(w, h) * (toSun ? 0.1 : 0.055);
  const f = au => 0.17 + 0.83 * Math.log(1 + au * 1.6) / Math.log(1 + maxAu * 1.6), unit = Math.min(w, h) * (maxAu > 6 ? 0.021 : 0.032);
  const pos = id => { const a = ANGLE[id] + (id === 'voyager' ? 0 : t * 0.02 / Math.sqrt(AU[id])), k = f(AU[id]); return [cx + Math.cos(a) * RX * k, cy + Math.sin(a) * RY * k]; };
  const ids = Object.keys(AU).filter(id => AU[id] <= maxAu + 0.01);
  ids.forEach(id => { if (id === 'voyager') return; c.strokeStyle = id === dest ? 'rgba(255,211,77,0.75)' : 'rgba(200,200,255,0.24)'; c.lineWidth = id === dest ? 2 : 1.2; c.beginPath(); c.ellipse(cx, cy, RX * f(AU[id]), RY * f(AU[id]), 0, 0, TAU); c.stroke(); });
  if (maxAu > 3) { const r = seeded(5); for (let i = 0; i < 130; i++) { const a = r() * TAU + t * 0.01, k = f(2.3 + r() * 0.9); disc(c, cx + Math.cos(a) * RX * k, cy + Math.sin(a) * RY * k, 0.6 + r() * 0.9, 'rgba(214,190,160,0.75)'); } }
  if (dest === 'voyager') { c.strokeStyle = 'rgba(120,200,255,0.5)'; c.lineWidth = 6; c.beginPath(); c.ellipse(cx, cy, RX * f(121), RY * f(121), 0, 0, TAU); c.stroke(); if (!mini) text(c, "the Sun's bubble ends here", cx, cy + RY * f(121) - fs * 1.2, fs, { w }); }
  c.save(); c.translate(cx, cy); c.scale(sunR, sunR); BODIES.sun(c, t); c.restore();
  const E = pos('earth'), D = toSun ? [cx, cy] : pos(dest in AU ? dest : 'mars');
  const at = route(c, [E, D], progress, '#ffd34d', 3);
  ids.forEach(id => {
    const [x, y] = pos(id), big = id === dest ? 1.55 : 1, r = PLANET_R[id] * unit * big;
    c.save(); c.translate(x, y); c.scale(r, r); if (id === 'mercury') { disc(c, 0, 0, 1, '#b09a88'); disc(c, -0.3, -0.3, 0.3, '#d2c0b0'); } else BODIES[id](c, t); c.restore();
    if (!mini && (id === dest || id === 'earth' || AU[id] > maxAu * 0.2 || maxAu < 3)) text(c, id === 'voyager' ? 'Voyager 1' : id[0].toUpperCase() + id.slice(1), x, y + r * 1.15 + fs * 0.9, fs, { halo: 'rgba(24,18,74,0.8)', w, color: id === dest ? '#ffd34d' : CREAM });
  });
  if (!mini && toSun) text(c, 'Sun', cx, cy + sunR * 1.25 + fs, fs, { color: '#ffd34d' });
  traveler(c, 'rocket', at.x, at.y, Math.min(w, h) * 0.032, at.a, progress, t);
  if (!mini) caption(c, w, h, 'Not to scale: paths are squeezed together so they all fit.');
}

// ─── deep space: leave home, cross the dark, watch the place grow ──────────
function sceneDeep(c, w, h, t, { journey, progress, mini }) {
  const cosmic = journey.mapId === 'cosmos', body = journey.body, fs = labelSize(w, h), m = Math.min(w, h);
  if (cosmic) { sky(c, w, h, '#1a0624', '#3d0f33'); c.save(); c.globalAlpha = 0.75; c.translate(w * (0.75 - progress * 0.5), h / 2); c.scale(m * 0.5, m * 0.5); web(c, 17, w / m * 2.1, 1.05, mini ? 22 : 46, 0.42); c.restore(); const r = seeded(91); for (let i = 0; i < 40; i++) { const z = r(), x = (((r() - progress * (0.2 + z * 0.5)) % 1) + 1) % 1 * w; miniGalaxy(c, x, r() * h, m * (0.006 + z * 0.018), i, r() * 3); } }
  else { sky(c, w, h, '#0b0828', '#1c1250'); starfield(c, w, h, progress, t, 41, 1.5); }
  const y = h * 0.5, x0 = w * 0.13, x1 = w * 0.76, r1 = m * lerp(0.17, 0.27, progress), r0 = m * lerp(0.075, 0.03, progress);
  const pts = Array.from({ length: 41 }, (_, i) => { const f = i / 40; return [lerp(x0, x1 - r1 * 0.5, f), y - Math.sin(f * Math.PI) * h * 0.13]; });
  c.save(); c.translate(x1, y); c.scale(r1, r1); (BODIES[body === 'light_year' ? 'comets' : body] || BODIES.proxima)(c, t); c.restore();
  const at = route(c, pts, progress, '#ffd34d', 3);
  c.save(); c.translate(x0, y); c.scale(r0, r0); if (cosmic) BODIES.galaxy(c, t); else BODIES.sun(c, t); c.restore();
  if (!mini) { text(c, cosmic ? 'our Milky Way' : 'our Sun', x0, y + m * 0.115 + fs, fs, { w }); text(c, journey.short, x1, y + r1 * 1.12 + fs, fs * 1.15, { w, color: '#ffd34d' }); caption(c, w, h, cosmic ? 'Every smudge of light is a whole galaxy.' : 'Not to scale: at true size every star here would be invisible.'); }
  traveler(c, 'rocket', at.x, at.y, m * 0.035, at.a, progress, t);
}

// Inside and around the Milky Way: positions and sizes to scale.
function sceneGalaxy(c, w, h, t, { journey, progress, mini }) {
  sky(c, w, h, '#0f0624', '#2b0f45'); starfield(c, w, h, progress * 0.1, t, 53, 0.6);
  const fs = labelSize(w, h), m = Math.min(w, h), body = journey.body; let A, B, note, us = 'our Sun';
  const put = (id, x, y, r) => { c.save(); c.translate(x, y); c.scale(r, r); BODIES[id](c, t); c.restore(); };
  if (body === 'galaxy') { // disc radius ≈ 50,000 ly
    const R = m * 0.44; put('galaxy', w / 2, h * 0.48, R); const d = R * journey.miles / LIGHT_YEAR_MI / 50000; A = [w / 2 - d * Math.cos(0.45), h * 0.48 + d * Math.sin(0.45) * 0.85]; B = [w / 2, h * 0.48]; note = 'The Milky Way, seen from above. We live out in the suburbs.';
  } else {
    const ly = journey.miles / LIGHT_YEAR_MI, far = body === 'andromeda', k = Math.min(w * (far ? 0.72 : 0.6) / ly, h * 0.8 / 100000); A = [w * (far ? 0.12 : 0.24), h * (far ? 0.62 : 0.4)]; const a = far ? -0.3 : 0.32, dx = Math.min(ly * k, w * 0.74); B = [A[0] + dx * Math.cos(a), A[1] + Math.min(dx * Math.sin(Math.abs(a)), h * 0.32) * Math.sign(a)];
    put('galaxy', A[0], A[1], 50000 * k); put(body, B[0], B[1], (far ? 76000 : 16000) * k * 1.15); us = 'our Milky Way'; note = 'Sizes and distance are about to scale.';
  }
  const at = route(c, [A, B], progress, '#ffd34d', 3);
  if (!mini) { const off = body === 'galaxy' ? fs * 1.3 : 50000 * (B[0] - A[0]) / (journey.miles / LIGHT_YEAR_MI) + fs; pin(c, A[0], A[1], '', fs * 0.8); text(c, us, A[0], A[1] + off, fs, { halo: '#1d0b34', w }); text(c, body === 'galaxy' ? 'giant black hole' : journey.short, B[0], B[1] + m * (body === 'galaxy' ? 0.1 : 0.13), fs * 1.1, { color: '#ffd34d', halo: '#1d0b34', w }); caption(c, w, h, note); }
  traveler(c, 'rocket', at.x, at.y, m * 0.032, at.a, progress, t);
}

// The edge: we are in the middle, and the edge is the same distance every way.
function sceneEdge(c, w, h, t, { progress, mini }) {
  sky(c, w, h, '#0b0212', '#1f0818'); const R = Math.min(w, h) * 0.42, cx = w / 2, cy = h * 0.48, fs = labelSize(w, h);
  c.save(); c.translate(cx, cy); c.scale(R, R); BODIES.edge(c, t); c.restore();
  c.save(); c.globalAlpha = 0.5 * (1 - progress) + 0.15; c.strokeStyle = '#ffd34d'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R * Math.max(0.02, progress), 0, TAU); c.stroke(); c.restore();
  const at = route(c, [[cx, cy], [cx + Math.cos(-0.5) * R, cy + Math.sin(-0.5) * R]], progress, '#ffd34d', 3);
  if (!mini) { text(c, 'us', cx, cy + fs * 1.5, fs * 1.1, { halo: '#14040f' }); text(c, 'the oldest light there is', cx, cy - R * 0.78, fs, { halo: '#14040f', color: '#ffc861', w }); caption(c, w, h, 'Everything anyone has ever seen is inside this ball.'); }
  traveler(c, 'rocket', at.x, at.y, Math.min(w, h) * 0.032, at.a, progress, t);
}

// Anything without its own scene, and streets when the map library can't load.
function scenePlain(c, w, h, t, { journey, progress, mini }) {
  sky(c, w, h, '#a8dcf0', '#eaf6df'); const fs = labelSize(w, h), y = h * 0.62; oval(c, w / 2, h * 1.35, w * 0.9, h * 0.78, '#86c274'); cloud(c, w * 0.25, h * 0.2, w * 0.05); cloud(c, w * 0.72, h * 0.14, w * 0.06);
  const pts = Array.from({ length: 31 }, (_, i) => [lerp(w * 0.13, w * 0.87, i / 30), y + Math.sin(i / 30 * TAU) * h * 0.06]); stroke(c, pts, '#e9d9b0', 14);
  const at = route(c, pts, progress, '#e2402c', 4); pin(c, pts[0][0], pts[0][1], mini ? '' : journey.fromLabel || 'home', fs, w); pin(c, pts[30][0], pts[30][1], mini ? '' : journey.toLabel || journey.short, fs, w);
  traveler(c, journey.mode === 'walk' ? 'walk' : 'drive', at.x, at.y, h * 0.05, 0, progress * 2, t);
}

function sceneFor(j) {
  switch (j.mapId) {
    case 'steps': return sceneSteps;
    case 'indoor': return sceneIndoor;
    case 'measure': return sceneMeasure;
    case 'sky': return sceneSky;
    case 'earth': return sceneGlobe;
    case 'geo': return j.greatCircle ? sceneGlobe : scenePlain;
    case 'space': return j.body === 'moon' || j.body === 'webb' ? sceneNear : j.body === 'sun' || AU[j.body] ? sceneSolar : sceneDeep;
    case 'star': return sceneDeep;
    case 'galaxy': return sceneGalaxy;
    case 'cosmos': return j.body === 'edge' ? sceneEdge : sceneDeep;
    default: return scenePlain;
  }
}

function TripScene({ journey, progress, mini }) {
  const streets = journey.mapId === 'geo' && !journey.greatCircle && journey.from && journey.to && window.L;
  // keyed so nothing from the last place (its route, its map) leaks into the next
  if (streets) return <StreetMap key={journey.id} journey={journey} progress={progress} compact={mini} />;
  return <Canvas key={journey.id} className="scene-canvas" draw={sceneFor(journey)} data={{ journey, progress, mini }}
    label={mini ? undefined : `Drawing of the trip: ${journey.label}`} />;
}

Object.assign(window, { TripScene });
