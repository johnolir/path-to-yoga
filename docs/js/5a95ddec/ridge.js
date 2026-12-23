// Профил на маршрут : chaque jour est un sommet, sa hauteur est la durée. Même échelle pour les trois parcours.
const EDGE = .045, LOW = .16, PER_MINUTE = .0172;

export const peaks = minutes => minutes.map((m, i) => ({
  x: minutes.length === 1 ? .5 : EDGE + (1 - 2 * EDGE) * i / (minutes.length - 1),
  y: LOW + m * PER_MINUTE,                       // 0 = bas de l'image, 1 = haut
}));
