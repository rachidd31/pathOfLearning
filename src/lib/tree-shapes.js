// Shape engine for the talent tree.
// Every shape becomes R(θ): the distance from the centre to the outline, for 360 angles, normalised to max 1.
// Nodes keep their place in the graph (sector angle θ, depth t ∈ [0,1]); the shape only decides where that lands.

export const N = 360;

/* ---------- polygon / parametric presets ---------- */
const poly = (n, r = 1, rot = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [r * Math.cos(rot + (i * 2 * Math.PI) / n), r * Math.sin(rot + (i * 2 * Math.PI) / n)]);
const star = (n, inner) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n; const r = i % 2 ? inner : 1; return [r * Math.cos(a), r * Math.sin(a)]; });
const curve = (f, steps = 240) => Array.from({ length: steps }, (_, i) => f((i / steps) * 2 * Math.PI));
const polar = (f) => Array.from({ length: N }, (_, i) => Math.max(0.05, f((i / N) * 2 * Math.PI)));

/** distance from origin to the polygon along angle a (first hit = stays inside even for odd shapes) */
function rayPoly(pts, a) {
  const dx = Math.cos(a), dy = Math.sin(a); let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    const ex = x2 - x1, ey = y2 - y1; const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
    const t = (x1 * ey - y1 * ex) / den; const u = (x1 * dy - y1 * dx) / den;
    if (t > 1e-6 && u >= 0 && u <= 1 && t < best) best = t;
  }
  return best === Infinity ? 0 : best;
}
const centre = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2; return pts.map(([x, y]) => [x - cx, y - cy]); };
export const polyToR = (pts, shift = [0, 0]) => { const p = centre(pts).map(([x, y]) => [x - shift[0], y - shift[1]]); return normalise(Array.from({ length: N }, (_, i) => rayPoly(p, (i / N) * 2 * Math.PI))); };
const normalise = (R) => { const m = Math.max(...R) || 1; return R.map((r) => Math.round((r / m) * 1000) / 1000); };

const heart = curve((t) => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
const leaf = curve((t) => [0.62 * Math.sin(t) * Math.abs(Math.sin(t)) ** 0.15, -Math.cos(t)]);
const tree = [[0, -1], [0.45, -0.45], [0.25, -0.45], [0.62, 0.1], [0.35, 0.1], [0.75, 0.6], [0.12, 0.6], [0.12, 1], [-0.12, 1], [-0.12, 0.6], [-0.75, 0.6], [-0.35, 0.1], [-0.62, 0.1], [-0.25, -0.45], [-0.45, -0.45]];
const shield = [[-0.8, -0.85], [0.8, -0.85], [0.8, 0.05], [0.55, 0.55], [0, 0.95], [-0.55, 0.55], [-0.8, 0.05]];
const drop = curve((t) => [Math.sin(t) * (1 - Math.cos(t)) * 0.55, Math.cos(t)]);
const gear = polar((a) => (Math.cos(10 * a) > 0.2 ? 1 : 0.82));
const flower = polar((a) => 0.62 + 0.38 * Math.abs(Math.cos(3 * a)));
const cloud = polar((a) => 0.82 + 0.18 * Math.abs(Math.sin(4 * a + 0.4)));
const brain = polar((a) => 0.86 + 0.07 * Math.sin(9 * a) + 0.07 * Math.cos(2 * a));

/** presets: R plus default tweaks. `tree` shifts the centre into the canopy so the trunk still gets nodes. */
export const PRESETS = [
  { id: 'circle', label: 'Circle', R: polar(() => 1) },
  { id: 'hexagon', label: 'Hexagon', R: polyToR(poly(6, 1, 0)) },
  { id: 'octagon', label: 'Octagon', R: polyToR(poly(8, 1, Math.PI / 8)) },
  { id: 'diamond', label: 'Diamond', R: polyToR(poly(4)), tweak: { sy: 1.15 } },
  { id: 'star', label: 'Star', R: polyToR(star(5, 0.5)) },
  { id: 'burst', label: 'Burst', R: polyToR(star(12, 0.72)) },
  { id: 'heart', label: 'Heart', R: polyToR(heart, [0, -1.5]) },
  { id: 'flower', label: 'Flower', R: flower },
  { id: 'gear', label: 'Gear', R: gear },
  { id: 'cloud', label: 'Cloud', R: cloud, tweak: { sx: 1.25, sy: 0.85 } },
  { id: 'brain', label: 'Brain', R: brain, tweak: { sx: 1.18, sy: 0.92 } },
  { id: 'shield', label: 'Shield', R: polyToR(shield) },
  { id: 'leaf', label: 'Leaf', R: polyToR(leaf) },
  { id: 'drop', label: 'Drop', R: polyToR(drop, [0, 0.25]) },
  { id: 'tree', label: 'Tree', R: polyToR(tree, [0, -0.12]) },
  { id: 'spiral', label: 'Spiral', R: polar(() => 1), tweak: { twist: 140 } },
  { id: 'galaxy', label: 'Galaxy', R: flower, tweak: { twist: 220, spacing: 0.8 } }
];
export const DEFAULT_TWEAK = { twist: 0, rot: 0, sx: 1, sy: 1, spacing: 1, size: 1, tint: true, outline: true };
export const DEFAULT_SHAPE = { kind: 'preset', id: 'circle', tweak: { ...DEFAULT_TWEAK } };

/* ---------- masks (text, emoji, image, drawing) → R ---------- */
const G = 160; // mask grid size
/** mask: Uint8Array G*G of 0/1. Centre = deepest point inside (distance transform), so odd shapes still work. */
export function maskToR(mask, size = G) {
  const INF = 1e9; const d = new Float32Array(size * size);
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? INF : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= size || y >= size ? 0 : d[y * size + x]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x; if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
  for (let y = size - 1; y >= 0; y--) for (let x = size - 1; x >= 0; x--) { const i = y * size + x; if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
  let best = 0, cx = size / 2, cy = size / 2, area = 0, sx = 0, sy = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const v = d[y * size + x]; if (v) { area++; sx += x; sy += y; } }
  if (!area) return null;
  // deepest point, nudged toward the centroid so the core sits where the eye expects it
  const mx = sx / area, my = sy / area;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const v = d[y * size + x] - 0.08 * Math.hypot(x - mx, y - my); if (v > best) { best = v; cx = x; cy = y; } }
  const inside = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); return ix >= 0 && iy >= 0 && ix < size && iy < size && mask[iy * size + ix]; };
  const R = Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * Math.PI; const dx = Math.cos(a), dy = Math.sin(a); let r = 0; while (r < size * 1.5 && inside(cx + 0.5 + dx * (r + 0.5), cy + 0.5 + dy * (r + 0.5))) r += 0.5; return Math.max(r, 1.5); });
  return normalise(R);
}

const canvas = () => { const c = document.createElement('canvas'); c.width = G; c.height = G; return c; };
const readMask = (ctx, test) => { const { data } = ctx.getImageData(0, 0, G, G); const m = new Uint8Array(G * G); for (let i = 0; i < G * G; i++) m[i] = test(data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]) ? 1 : 0; return m; };

/** text or emoji (e.g. "M", "∑", "🦁", "🇲🇦") → R */
export function textToR(text) {
  const c = canvas(); const ctx = c.getContext('2d', { willReadFrequently: true });
  const t = String(text || '').trim().slice(0, 6) || '?';
  let fs = 150; ctx.font = `900 ${fs}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
  const w = ctx.measureText(t).width; fs = Math.min(150, (fs * (G * 0.92)) / Math.max(w, 1));
  ctx.font = `900 ${fs}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(t, G / 2, G / 2 + fs * 0.04);
  return maskToR(readMask(ctx, (r, g, b, a) => a > 100));
}

/** image (map, logo, silhouette, meme…) → R. Dark pixels are the shape unless invert. Transparent PNGs use alpha. */
export function imageToR(img, { threshold = 140, invert = false } = {}) {
  const c = canvas(); const ctx = c.getContext('2d', { willReadFrequently: true });
  const s = Math.min(G / img.width, G / img.height) * 0.96; const w = img.width * s, h = img.height * s;
  ctx.drawImage(img, (G - w) / 2, (G - h) / 2, w, h);
  return maskToR(readMask(ctx, (r, g, b, a) => { if (a < 100) return invert; const dark = 0.299 * r + 0.587 * g + 0.114 * b < threshold; return invert ? !dark : dark; }));
}

/** freehand polygon (points in 0..1) → R */
export function drawingToR(points) {
  if (!points || points.length < 3) return null;
  const c = canvas(); const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x * G, y * G) : ctx.moveTo(x * G, y * G))); ctx.closePath(); ctx.fillStyle = '#000'; ctx.fill();
  return maskToR(readMask(ctx, (r, g, b, a) => a > 100));
}

/* ---------- projection ---------- */
export function shapeR(shape) {
  if (shape?.kind === 'custom' && Array.isArray(shape.R) && shape.R.length === N) return shape.R;
  return (PRESETS.find((p) => p.id === shape?.id) || PRESETS[0]).R;
}
const lerpR = (R, deg) => { const f = (((deg % 360) + 360) % 360) * (N / 360); const i = Math.floor(f), j = (i + 1) % N; return R[i] + (R[j] - R[i]) * (f - i); };

/** returns P(deg, t) → [x, y] in SVG units (radius ~ BASE), honouring twist, rotation, stretch and spacing */
export function projector(shape, BASE = 450) {
  const R = shapeR(shape); const k = { ...DEFAULT_TWEAK, ...(shape?.tweak || {}) };
  return (deg, t) => {
    const tt = Math.pow(Math.max(0, Math.min(1.2, t)), k.spacing);
    const a = deg + k.rot + k.twist * tt;
    const r = tt * lerpR(R, a) * BASE;
    const rad = (a * Math.PI) / 180;
    return [r * Math.cos(rad) * k.sx, r * Math.sin(rad) * k.sy];
  };
}

/** SVG path of the outline (t = 1) */
export function outlinePath(P) {
  let d = ''; for (let a = 0; a <= 360; a += 2) { const [x, y] = P(a, 1); d += (a ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } return d + 'Z';
}
/** SVG path of one sector wedge from a0 to a1 (deg), following the twist */
export function wedgePath(P, a0, a1) {
  const pts = [];
  for (let t = 0; t <= 1.0001; t += 0.05) pts.push(P(a0, t));
  for (let a = a0; a <= a1 + 0.001; a += 2) pts.push(P(a, 1));
  for (let t = 1; t >= -0.0001; t -= 0.05) pts.push(P(a1, t));
  return 'M' + pts.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + 'Z';
}
