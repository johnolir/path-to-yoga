// Ce qui pousse au bord du chemin, saison par saison, et ce qui vole. Un sprite = 17 nombres (voir SPRITE_V).
import { clamp, mix, norm, rng, sub } from './math.js';
import { NEST, SEASONS, TREE_S, ground, pathX } from './relief.js';

const { hypot, abs } = Math;
const SIZE = 2048;
export const uv = (x, y, w, h, size = SIZE, height = size) => [(x + 1) / size, (y + 1) / height, (x + w - 1) / size, (y + h - 1) / height];
const cell = i => uv((i % 8) * 256, 1024 + (i >> 3) * 256, 256, 256);
const PLANT = 0, BLOSSOM = 1, DRIFT = 2, STANDING = 3, HANGING = 5;
export const CELLS = { stork: uv(0, 1536, 256, 512), fly: [uv(256, 1536, 256, 256), uv(256, 1792, 256, 256)], charm: uv(1024, 1536, 256, 512), roll: uv(1792, 1792, 256, 128) };

// « йога на бали » : les ballots de foin de sa vidéo Rz9UR81sqdQ
export const BALES = [[25.2, 5, 14, 2], [29.6, -4.3, 15, 2.1], [34.6, 5.4, 15, 2], [41.5, -5.6, 14, 2.1], [45, 6.4, 14, 2]]
  .map(([s, dx, cell, size]) => ({ tex: 'extras', uv: [(cell % 4) / 4, .75, (cell % 4 + 1) / 4, 1], s, dx, w: size, h: size, foot: .04 }));

// à l'arrêt « Спрете за миг », rien ne pousse devant la chienne
const onTifa = e => e.kind === PLANT && e.s > 86.5 && e.s < 91.3 && e.data[0] - pathX(e.s) > -3 && e.data[0] - pathX(e.s) < -.8;

const season = s => s < SEASONS.autumn ? 'summer' : s < SEASONS.winter ? 'autumn' : s < SEASONS.spring ? 'winter' : 'spring';
const TUFT = { summer: [1, 1, 1], autumn: [1.45, .95, .55], winter: [1.3, 1.15, 1.5], spring: [1.02, 1.1, .86] };

// Fleurs par tronçon de chemin : [de, à, combien, cellules, teinte]
const FLOWERS = [
  [-6, 10, 74, [4, 4, 7, 4, 5]], [8, 27, 118, [4, 4, 4, 7, 5, 9, 6]],
  [28, 47, 62, [15, 3, 7, 15], [1.25, .82, .6]], [30, 46, 26, [7, 4], [1.02, .82, 1.1]],
  [58, 76, 74, [10, 10, 10]], [70, 90, 104, [10, 11, 11, 7, 11, 7]],
  [84, 104, 104, [7, 5, 8, 7, 4, 8]], [98, 117, 64, [7, 8, 8, 7]],
];

export function plant(tree, quality) {
  const rand = rng(77), list = [];
  const add = (s, x, y, w, h, tex, sway, kind, setting, tint = [1, 1, 1], alpha = 1) =>
    list.push({ s, kind, data: [x, y, -s, w, h, ...tex, sway, rand(), setting, kind, ...tint, alpha] });
  const onGround = (s, x, w, h, tex, sway, tint, alpha) => add(s, x, ground(x, s) - .06 * h, w, h, tex, sway, PLANT, s, tint, alpha);
  const side = () => rand() < .5 ? -1 : 1;
  const clearOfMats = (s, x) => !(s > 100 && s < 110.4 && abs(x - pathX(108)) < 2.6) && !(s < 10.5 && abs(x) < 1.3);

  for (let i = 0; i < 1300 * quality; i++) { // herbes
    const s = -5 + rand() ** .85 * 121, when = season(s), o = 1.38 + rand() ** 2.1 * 13, x = pathX(s) + side() * o, f = rand();
    if (when === 'winter' && rand() < .72 || !clearOfMats(s, x)) continue;
    const h = (.55 + rand() * .55 + o * .05) * (when === 'winter' ? .7 : 1);
    onGround(s, x, h * 1.25, h, cell(f < .34 ? 0 : f < .58 ? 2 : f < .76 ? 1 : f < .84 || when === 'winter' ? 3 : 15), .11, TUFT[when], when === 'winter' ? .7 : 1);
  }
  for (const [from, to, count, cells, tint] of FLOWERS) for (let i = 0; i < count * quality; i++) {
    const s = from + rand() * (to - from), o = 1.42 + rand() ** 1.7 * 7.5, x = pathX(s) + side() * o, c = cells[rand() * cells.length | 0];
    if (!clearOfMats(s, x)) continue;
    const h = (c === 9 ? 1.75 : c === 4 ? 1 : .78) * (.8 + rand() * .45);
    onGround(s, x, h, h, cell(c), .09, tint);
  }
  for (let i = 0; i < 14; i++) {
    const s = 4 + i * 8 + rand() * 3, x = pathX(s) + (i % 2 ? 1 : -1) * (1.75 + rand() * .5), h = .5 + rand() * .35;
    if (clearOfMats(s, x)) onGround(s, x, h * 1.1, h, cell(13), 0);
  }
  for (const s of [14, 32, 53, 71, 88]) onGround(s - .4, pathX(s) + (s % 2 ? 1 : -1) * 1.95, .95, .95, cell(14), 0); // маркировка

  const TREES = {
    summer: [[0, [1, 1, 1], .4], [2, [1, 1, 1], .35], [3, [1, 1, 1], .25]],
    autumn: [[1, [1.12, .92, .72], .42], [0, [1.5, .78, .5], .22], [2, [1.5, 1, .5], .22], [3, [1, 1, .92], .14]],
    winter: [[4, [1, 1, 1], .5], [3, [1.12, 1.1, 1.26], .5]],
    spring: [[0, [1.06, 1.08, .92], .4], [5, [1, 1, 1], .4], [2, [1.05, 1.08, .92], .2]],
  };
  const treeTex = k => k < 4 ? uv(k * 512, 512, 512, 512) : uv(1280 + (k - 4) * 256, 1792, 256, 256);
  for (let i = 0; i < 150 * quality; i++) {
    const s = 6 + rand() * 134, x = pathX(Math.min(s, 112)) + side() * (12 + rand() ** .8 * 62);
    if (hypot(x, s - TREE_S) < 20) continue;
    let f = rand(), pick = TREES[season(s)].find(t => (f -= t[2]) <= 0) ?? TREES[season(s)][0];
    const h = (pick[0] === 2 || pick[0] === 3 ? 8.5 : pick[0] > 3 ? 5.2 : 6.2) * (.7 + rand() * .6);
    add(s, x, ground(x, s) - .15, h, h, treeTex(pick[0]), .012, STANDING, s, pick[1]);
  }
  for (let i = 0; i < 16; i++) { // la neige garde quelques arbres près du chemin
    const s = 50 + i * 1.25 + rand() * 2, away = 6 + rand() * 9, h = 4.4 + rand() * 2.6, pine = rand() < .3, x = pathX(s) + (i % 2 ? 1 : -1) * (pine ? away + 5 : away); // un sapin trop près cacherait le menu
    add(s, x, ground(x, s) - .15, h, h, treeTex(pine ? 3 : 4), .012, STANDING, s, pine ? [1.1, 1.1, 1.22] : [1, 1, 1]);
  }
  const BUSH = { summer: [[0, [1, 1, 1]], [1, [1, 1, 1]]], autumn: [[2, [1.05, .86, .72]], [2, [1.02, .72, .62]]], winter: [[1, [1.06, 1.12, 1.22]]], spring: [[0, [1.04, 1.06, .95]], [1, [1.16, .98, .96]]] };
  for (let i = 0; i < 95 * quality; i++) {
    const s = 8 + rand() * 118, x = pathX(Math.min(s, 112)) + side() * (7.5 + rand() * 46), h = 2 + rand() * 1.8;
    if (hypot(x, s - TREE_S) < 13) continue;
    const kinds = BUSH[season(s)], [k, tint] = kinds[rand() * kinds.length | 0];
    add(s, x, ground(x, s) - .2 * h, h * 1.3, h, uv(1280 + k * 256, 1536, 256, 256), .02, STANDING, s, tint, season(s) === 'winter' ? .7 : 1);
  }
  const nx = pathX(NEST.s) + NEST.dx;
  add(NEST.s, nx, ground(nx, NEST.s) - .2, 3.7, 7.4, CELLS.stork, 0, STANDING, -99);

  blossoms(tree, quality, rand, add);
  charms(tree, rand, add);
  tree.ends.forEach((p, i) => add(-p[2] - .8, p[0], p[1] - .15, 2.3, 2.3, uv([0, 2, 1][i % 3] * 512, 0, 512, 512), .03, BLOSSOM, .1, [.95, .86, .9], .96));
  const drift = particles(quality, rand);
  return { list: list.filter(e => !onTifa(e)).sort((a, b) => b.s - a.s), drift };
}

// Nuages de fleurs, éclairés d'en haut à droite, du plus loin au plus près.
function blossoms(tree, quality, rand, add) {
  const tex = c => uv(c * 512, 0, 512, 512), c = [0, 1, 2].map(k => tree.tips.reduce((a, t) => a + t.p[k], 0) / tree.tips.length);
  for (const { p, level } of tree.tips) {
    if (level < 3 && rand() < .55 || rand() < .2 + (1 - quality) * .45) continue;
    const w = (rand() < .3 ? 3.1 : 1.3) + rand() * 1.5, q = [p[0] + (rand() - .5) * 1.1, p[1] + (rand() - .5) * .8, p[2] + (rand() - .5) * 1.1];
    const n = norm(sub(q, c)), l = clamp(.5 + .62 * (n[0] * .42 + n[1] * .86));
    const kind = l > .72 ? (rand() < .7 ? 3 : 1) : l > .42 ? (rand() < .6 ? 0 : 1) : (rand() < .62 ? 2 : 0);
    add(-q[2], q[0], q[1], w, w, tex(kind), .03, BLOSSOM, .08 + rand() * .62, [mix(.88, 1.02, l), mix(.72, 1.02, l), mix(.82, 1.02, l)], mix(.9, .97, l));
  }
}

// Quelques martenitsi déjà nouées aux branches basses. La première place, côté ciel, attend celle de la visiteuse.
function charms(tree, rand, add) {
  const mine = tree.tips.filter(t => t.p[0] > 2.2 && t.p[0] < 3.6).sort((a, b) => a.p[1] - b.p[1])[0];
  const low = tree.tips.filter(t => t.p[1] < tree.baseY + 9.4 && abs(t.p[0]) < 8).map(t => [rand(), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
  tree.hooks = [mine.p];
  for (const t of low) {
    if (tree.hooks.some(h => hypot(h[0] - t.p[0], h[1] - t.p[1]) < 1.5)) continue;
    tree.hooks.push(t.p);
    if (tree.hooks.length > 9) break;
  }
  tree.hooks.slice(1).forEach(p => add(-p[2] - .5, p[0], p[1] + .1, .62, 1.24, CELLS.charm, .16, HANGING, 0));
}

// Ce qui tombe : feuilles d'automne (0), neige (1), pétales (2).
function particles(quality, rand) {
  const tex = k => uv(1024 + (k % 2) * 128, 1280 + (k >> 1) * 128, 128, 128), out = [];
  const LEAF = [[1, .62, .34], [.86, .5, .3], [1, .8, .42]];
  for (let i = 0; i < 300 * quality; i++) {
    const group = i % 3, w = (group === 1 ? .05 : .13) + rand() * (group === 1 ? .06 : .1), tint = group === 0 ? LEAF[rand() * 3 | 0] : group === 1 ? [1.02, 1.08, 1.14] : [1, 1, 1];
    out.push([rand() * 26, rand() * 15, rand() * 30, w, group === 1 ? w : w, ...tex(group === 1 ? 3 : rand() * 4 | 0), 0, rand(), group, DRIFT, ...tint, 1]);
  }
  return out;
}
