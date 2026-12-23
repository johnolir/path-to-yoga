// Изборът на практика : fonctions pures, partagées par la page (serveur) et le navigateur.
const TIMES = { any: () => true, short: m => m <= 15, mid: m => m > 15 && m <= 25, long: m => m > 25 };
const MIDDLE = { any: 15, short: 10, mid: 20, long: 32 };

export const practices = catalog => catalog.filter(v => v.kind !== 'diary' && v.kind !== 'talk');

// { exact: celles qui répondent à tout, near: les plus proches quand il en manque }
export function choose(catalog, { need, time = 'any', beginner = false }) {
  // d'abord celles dont c'est le premier but
  const pool = practices(catalog).filter(v => v.needs.includes(need)).sort((a, b) => a.needs.indexOf(need) - b.needs.indexOf(need));
  // start : pour tous les niveaux, mais Никол la conseille aussi aux débutants
  const suits = v => v.level === 'beginner' ? 2 : v.start ? 1 : 0, easier = (a, b) => beginner ? suits(b) - suits(a) : 0;
  const fits = v => TIMES[time](v.min) && (!beginner || suits(v) > 0);
  const exact = pool.filter(fits).sort(easier);
  const near = pool.filter(v => !fits(v)).sort((a, b) => easier(a, b) || Math.abs(a.min - MIDDLE[time]) - Math.abs(b.min - MIDDLE[time]));
  return { exact, near };
}

export function three(result, page = 0) {
  const list = result.exact.length ? result.exact : result.near.slice(0, 3);
  const from = page % Math.max(1, Math.ceil(list.length / 3)) * 3;
  return list.slice(from, from + 3);
}

export const describe = (v, t) => [t.min(v.min), t.levels[v.level], ...v.gear.map(g => t.gear[g])].filter(Boolean).join(', ');

export function results(list, t, lang, base) {
  const link = v => `href="https://www.youtube.com/watch?v=${v.id}" data-play="${v.id}"`;
  return list.map((v, i) => `<li class="pick"><a ${link(v)}><img src="${base}assets/thumbs/${v.id}.webp" alt="" width="480" height="270" loading="lazy" decoding="async"><span class="pick-text"><strong>${v[lang]}</strong><span>${describe(v, t)}</span></span></a></li>`).join('');
}
