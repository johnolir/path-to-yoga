// Gestes de base pour peindre : taches, pétales, feuilles, tiges.
import { rng } from './paint.js';
export const TAU = Math.PI * 2;
export function strokes(seed) {
  const R = rng(seed);
  const blob = (g, x, y, r, k = .35, n = 9, sq = 1) => {
    const o = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = r * (1 - k / 2 + R() * k); return [x + Math.cos(a) * q, y + Math.sin(a) * q * sq]; });
    g.beginPath(); g.moveTo((o[n - 1][0] + o[0][0]) / 2, (o[n - 1][1] + o[0][1]) / 2);
    o.forEach((p, i) => { const q = o[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }); g.fill();
  };
  const petal = (g, x, y, l, w, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .25, -w, l * .95, -w * .9, l, -w * .12); g.quadraticCurveTo(l * .88, 0, l, w * .12); g.bezierCurveTo(l * .95, w * .9, l * .25, w, 0, 0); g.fill(); g.restore(); };
  const leaf = (g, x, y, l, w, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .4, -w, l, 0); g.quadraticCurveTo(l * .45, w * .9, 0, 0); g.fill(); g.restore(); };
  const flower = (g, x, y, r) => { const a0 = R() * 6; for (let i = 0; i < 5; i++) petal(g, x, y, r * (.9 + R() * .25), r * .52, a0 + i * TAU / 5 + R() * .12); };
  const line = (g, p, w0, w1) => p.slice(1).forEach((q, i) => { g.lineWidth = w0 + (w1 - w0) * i / (p.length - 1); g.beginPath(); g.moveTo(...p[i]); g.lineTo(...q); g.stroke(); });
  const dots = (g, n, cx, cy, rx, ry, a, b) => { for (let i = 0; i < n; i++) { const t = R() * TAU, q = Math.sqrt(R()); g.beginPath(); g.arc(cx + Math.cos(t) * q * rx, cy + Math.sin(t) * q * ry, a + R() * (b - a), 0, 7); g.fill(); } };
  return { R, blob, petal, leaf, flower, line, dots };
}
