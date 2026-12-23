import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bg } from '../src/content/bg.js';
import { en } from '../src/content/en.js';
import { choose, three } from '../src/js/choose.js';
import { LENGTH, STOPS, stateAt } from '../src/js/scene/timeline.js';

const catalog = JSON.parse(readFileSync(new URL('../src/content/catalog.json', import.meta.url), 'utf8'));
const shape = o => Array.isArray(o) ? o.map(shape) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : typeof o;

test('les deux langues ont exactement les mêmes textes', () => {
  const strip = c => { const { sayings, ...rest } = c; return shape({ ...rest, sayings: sayings.map(({ note, ...s }) => s) }); };
  assert.deepEqual(strip(en), strip(bg));
});

test('chaque réponse du sélecteur propose au moins une pratique', () => {
  for (const need of Object.keys(bg.finder.needs)) for (const time of Object.keys(bg.finder.times)) for (const beginner of [true, false]) {
    const picks = three(choose(catalog, { need, time, beginner }), 1);
    assert.ok(picks.length >= 1, `${need} ${time} ${beginner}`);
    assert.equal(new Set(picks.map(v => v.id)).size, picks.length);
    for (const v of picks) assert.ok(v.needs.includes(need));
  }
});

test('les vidéos citées ont un identifiant valide, celles du catalogue existent', () => {
  const ids = [...bg.nicole.diary.map(d => d.id), ...Object.values(bg.walk).flatMap(s => s.video ? [s.video[0]] : [])];
  for (const id of ids) assert.ok(catalog.some(v => v.id === id), id);
  for (const { id } of bg.trails.list) assert.ok(catalog.filter(v => v.series === id).length >= 7);
});

test('la marche avance toujours et chaque arrêt s’ouvre', () => {
  let before = stateAt(0);
  for (let p = 0; p <= LENGTH; p += .01) { const now = stateAt(p); assert.ok(now.s >= before.s - 1e-9 && now.walker >= before.walker - 1e-9, `p=${p}`); before = now; }
  STOPS.forEach((s, i) => assert.ok(stateAt(Math.max(s.from, 0) + .1).open[i] > .9, s.id));
});
