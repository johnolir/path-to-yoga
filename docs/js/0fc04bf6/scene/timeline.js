// Le scénario de la marche. L'unité p est l'écran : p = 1 quand on a défilé d'une hauteur de fenêtre.
// Chaque arrêt dit où est la caméra, de quel côté le papier s'ouvre pour le texte, et ce que Никол y fait.
// near : grossissement sur téléphone, où la scène n'occupe que le bas de l'écran (1.55 si rien n'est dit).
import { LAST_MAT_S, NEST, pathX } from './relief.js';
import { clamp, mix, monotone, smooth } from './math.js';

export const STOPS = [
  { id: 'start', from: -2, to: .3, camera: [-7.5, -7], side: 'left', near: 1.4 },
  { id: 'first', from: 1.3, to: 1.95, camera: [9.8, 11.9], side: 'left', pose: 0, at: 17.6 },
  { id: 'begin', from: 2.95, to: 3.65, camera: [30.2, 32.2], side: 'right', pose: 3, at: 38 },
  { id: 'strength', from: 4.65, to: 5.3, camera: [50.8, 52.9], side: 'left', pose: 1, at: 58.6 },
  { id: 'stork', from: 6.25, to: 6.95, camera: [66, 68.2], side: 'right', near: 1.2 },
  { id: 'breath', from: 7.95, to: 8.75, camera: [83.2, 85.2], side: 'left', near: 1.3, pose: 4, at: 91 },
  { id: 'tree', from: 9.85, to: 12, camera: [101.2, 101.5], side: 'left', pose: 7, at: LAST_MAT_S },
];
export const LENGTH = 10.6;                 // en écrans, hors dernier écran
const FADE = .32, WALK_AHEAD = 7.4, HERO_AT = 9;
const WINTER_COAT = [44, 72];               // manteau d'hiver sur ce tronçon

const cameraAt = monotone(STOPS.flatMap(s => [[Math.max(s.from, 0), s.camera[0]], [Math.min(s.to, LENGTH), s.camera[1]]]));
const walkerAt = monotone([
  [0, HERO_AT], [.35, HERO_AT],
  ...STOPS.slice(1).flatMap(s => s.at
    ? [[s.from - .22, s.at], [Math.min(s.to + .12, LENGTH), s.at + .001]]
    : [[s.from - .1, s.camera[0] + WALK_AHEAD], [s.to + .1, s.camera[1] + WALK_AHEAD]]),
]);

// ouverture d'un arrêt : 0 fermé, 1 le texte est là
export const openness = (stop, p) => smooth(stop.from - FADE, stop.from, p) * (1 - smooth(stop.to, stop.to + FADE, p));

// follow : à quel point la caméra suit la marcheuse des yeux entre deux arrêts (0 à 1), utile sur un écran étroit
export function stateAt(p, follow = 0) {
  p = clamp(p, 0, LENGTH);
  const s = cameraAt(p), open = STOPS.map(st => openness(st, p));
  let active = 0;
  open.forEach((o, i) => { if (o > open[active]) active = i; });
  const stop = STOPS[active], posing = stop.at ? smooth(stop.from - .3, stop.from + .02, p) * (1 - smooth(stop.to - .02, stop.to + .22, p)) : 0;
  const walker = walkerAt(p), o = open[active], subject = stop.id === 'stork' ? { x: pathX(NEST.s) + NEST.dx + 1.2, s: NEST.s } : { x: pathX(stop.at ?? walker), s: stop.at ?? walker };
  const aim = { x: mix(pathX(walker), subject.x, o), s: mix(walker, subject.s, o), weight: mix(follow * smooth(.3, .8, p), active ? .85 : 0, o) };
  return {
    p, s, open, active, walker, aim, posing: stop.id === 'tree' ? smooth(stop.from - .3, stop.from + .02, p) : posing,
    coat: smooth(WINTER_COAT[0], WINTER_COAT[0] + 3, walker) * (1 - smooth(WINTER_COAT[1], WINTER_COAT[1] + 3, walker)),
    fall: [smooth(20, 27, s) * (1 - smooth(40, 46, s)), smooth(41, 47, s) * (1 - smooth(60, 67, s)), .12 + smooth(70, 100, s) * .9],
  };
}
