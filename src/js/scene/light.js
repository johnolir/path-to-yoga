// La lumière suit l'année : aube d'été, or d'automne, jour de neige, printemps, soir sous le cerisier.
import { hex, mix, smooth } from './math.js';

const KEYS = [
  { t: 0,   top: '#b4c8e6', mid: '#f0d3d6', low: '#ffcfa3', sun: '#ff9f6b', r3: '#b7aed0', r2: '#a49bc6', r1: '#8f93bd', mist: '#f8e3da', light: '#ffeadb', shade: '#8d7fb0', el: .235, az: .155, white: 0 },
  { t: .15, top: '#96c0e4', mid: '#d3e2ec', low: '#ffe3bd', sun: '#ffc070', r3: '#a9b8d8', r2: '#8fa8cb', r1: '#7d9fba', mist: '#eef0ec', light: '#fff4e2', shade: '#7c87b4', el: .33, az: .24, white: .5 },
  { t: .33, top: '#a4c0dc', mid: '#ecdfcf', low: '#ffd596', sun: '#ffa552', r3: '#bda9b8', r2: '#b0958f', r1: '#a08a78', mist: '#f8e6cf', light: '#fff0d8', shade: '#8a7a9c', el: .30, az: .27, white: .4 },
  { t: .52, top: '#adc4e4', mid: '#dfe3f1', low: '#fbe6e0', sun: '#ffcfa0', r3: '#c3cbe4', r2: '#aeb9dc', r1: '#9aa8d0', mist: '#f0f0f7', light: '#fdf8fa', shade: '#7f8cc0', el: .27, az: .25, white: .75 },
  { t: .72, top: '#82bbe6', mid: '#c5e0ee', low: '#f0f3e2', sun: '#ffdc8c', r3: '#a3bfdb', r2: '#86aecb', r1: '#76a3ab', mist: '#eaf3ee', light: '#fffaf0', shade: '#7190b0', el: .42, az: .30, white: 1 },
  { t: 1,   top: '#8cc0e6', mid: '#d9e6ec', low: '#ffe8cc', sun: '#ffcf86', r3: '#b3c0dd', r2: '#98add0', r1: '#88a5b8', mist: '#f5eee6', light: '#fff5e6', shade: '#7d8cb4', el: .34, az: .36, white: 1 },
].map(k => Object.fromEntries(Object.entries(k).map(([n, v]) => [n, typeof v === 'string' ? hex(v) : v])));

// La nuit du bas de page (image exportée, voir art/stills.html).
export const NIGHT = Object.fromEntries(Object.entries({
  top: '#28315f', mid: '#4b5590', low: '#a08bb0', sun: '#fff3cf', r3: '#565f98', r2: '#414b84', r1: '#313a6c', mist: '#6f73a6', light: '#8f9bd0', shade: '#39427a', el: .36, az: .3, white: .25,
}).map(([n, v]) => [n, typeof v === 'string' ? hex(v) : v]));

export function lightAt(u) {
  let i = 0;
  while (i < KEYS.length - 2 && u > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = smooth(a.t, b.t, u);
  return Object.fromEntries(Object.entries(a).map(([n, v]) => [n, Array.isArray(v) ? v.map((c, k) => mix(c, b[n][k], t)) : mix(v, b[n], t)]));
}
