// Le terrain et le chemin. Repère : s = distance le long du chemin (vers -z), x = côté, y = hauteur, en mètres.
import { smooth } from './math.js';

const { sin, exp, abs, hypot } = Math;

export const TREE_S = 118;              // le cerisier
export const LAST_MAT_S = 108;          // le tapis sous l'arbre
export const FIRST_MAT = [1.5, 9.5];    // le tapis qui devient le chemin
export const NEST = { s: 78, dx: -3.9 };
export const SEASONS = { autumn: 26, winter: 48, spring: 70 };

export const pathX = s => smooth(10, 36, s) * (1 - smooth(95, 113, s)) * (7.4 * sin((s - 5) * .066) + 2.6 * sin((s - 5) * .145 + .5));

const bump = (x, s, a, cx, cs, wx, ws) => a * exp(-((x - cx) ** 2 / (2 * wx * wx) + (s - cs) ** 2 / (2 * ws * ws)));
const raw = (x, s) => bump(x, s, 22, 0, 123, 44, 40) + bump(x, s, 14, -60, 68, 24, 20) + bump(x, s, 10, 54, 50, 23, 18)
  + bump(x, s, 18, 88, 110, 30, 30) + bump(x, s, 16, -100, 124, 34, 30) + .6 * sin(s * .11 + x * .03) + .55 * sin(x * .09 - s * .05);
const TOP = raw(0, 113);

// Le pré est aplani sur le chemin et en haut, sous l'arbre.
export function ground(x, s) {
  const c = pathX(s), onPath = 1 - smooth(.9, 6, abs(x - c));
  const h = raw(x, s) * (1 - onPath) + raw(c, s) * onPath;
  const terrace = 1 - smooth(9, 21, hypot(x * .9, s - 114));
  return h * (1 - terrace) + TOP * terrace;
}
