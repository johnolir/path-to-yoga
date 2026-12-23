// Le cerisier : tronc et branches en tubes, et la liste des points où poser les fleurs et les martenitsi.
import { cross, mix, norm, rng, smooth, sub } from './math.js';
import { TREE_S, ground } from './relief.js';

const { sin, cos, PI, min, max, round } = Math;
const TWO_PI = PI * 2;

export function buildTree() {
  const rand = rng(21), baseY = ground(0, TREE_S), tips = [], ends = [], verts = [], index = [];

  const tube = (pts, r0, r1) => {
    const sides = 7, first = verts.length / 8;
    pts.forEach((p, i) => {
      const t = i / (pts.length - 1), dir = norm(sub(pts[min(i + 1, pts.length - 1)], pts[max(i - 1, 0)]));
      const a = norm(cross(dir, [.3, .1, 1])), b = cross(dir, a), r = mix(r0, r1, t);
      for (let j = 0; j <= sides; j++) {
        const q = j / sides * TWO_PI, n = a.map((v, k) => v * cos(q) + b[k] * sin(q));
        verts.push(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r, ...n, j / sides, smooth(0, 1, (p[1] - baseY - 3) / 8));
      }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) {
      const a = first + i * (sides + 1) + j;
      index.push(a, a + 1, a + sides + 1, a + 1, a + sides + 2, a + sides + 1);
    }
  };

  const grow = (start, dir, len, radius, level) => {
    const n = level ? 5 : 8, pts = [start];
    let p = start, d = dir;
    for (let i = 1; i <= n; i++) {
      d = norm([d[0] + (rand() - .5) * .34, d[1] + (rand() - .5) * .2 + (level ? .03 : .02), d[2] + (rand() - .5) * .34]);
      p = p.map((v, k) => v + d[k] * len / n);
      pts.push(p);
      if (level >= 2 && i > 1) tips.push({ p, level });
    }
    // les rameaux fins sont cachés dans les fleurs : on ne dessine que les grosses branches
    if (level < 3) tube(pts, radius, radius * (level ? .12 : .62));
    if (level === 1 || level === 2) ends.push(pts[n]);
    if (level === 4) return;
    const count = level ? (level < 2 ? 3 : 2 + (rand() < .5)) : 5, a0 = rand() * 6;
    for (let i = 0; i < count; i++) {
      const az = a0 + i * TWO_PI / count + (rand() - .5) * .6, spread = level ? .62 + rand() * .35 : .72 + rand() * .3;
      const from = pts[round(n * (level ? i / count * .5 + .5 : .8 + .2 * (i % 2)))];
      const nd = norm([d[0] * .55 + cos(az) * spread, d[1] * .55 + .34 + (rand() - .5) * .25 - (level > 2 ? .12 : 0), d[2] * .55 + sin(az) * spread]);
      grow(from, nd, len * (level ? .72 : .78) * (.85 + rand() * .3), radius * (level ? .52 : .5), level + 1);
    }
  };
  grow([0, baseY - .4, -TREE_S], norm([.09, 1, .05]), 6.1, .84, 0);

  for (let i = 0; i < 7; i++) { // racines
    const a = i / 7 * TWO_PI;
    tube([0, .25, .5, .75, 1].map(q => [cos(a) * (.35 + q * 1.7), baseY + .55 * (1 - q) ** 2 - .12, -TREE_S + sin(a) * (.35 + q * 1.5)]), .3, .05);
  }
  return { verts: new Float32Array(verts), index: new Uint32Array(index), tips, ends, baseY };
}
