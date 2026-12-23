import { esc, layout, play, quoted } from './layout.js';
import { catalogData, community, faq, finder, nicole, teaser, trails } from './sections.js';
import { LENGTH } from '../js/scene/timeline.js';

const SIDES = { start: 'left', first: 'left', begin: 'right', strength: 'left', stork: 'right', breath: 'left', tree: 'left' };
const quote = (t, text) => `<blockquote><p>${quoted(t, text)}</p></blockquote>`;

function stop(id, inner, base, extra = '') {
  return `<section class="stop stop-${id}" id="${id}" data-stop="${id}" data-side="${SIDES[id]}">
  <div class="stop-text">${inner}</div>
  <img class="stop-picture" src="${base}assets/stills/${id}.webp" width="1280" height="800" alt="" loading="lazy" decoding="async">${extra}
</section>`;
}

function walk(t, { base }) {
  const w = t.walk, link = ([id, label, min]) => play(id, label, { meta: min });
  const chapter = (id, body, end = '') => stop(id, `<h2>${w[id].title}</h2><p class="when">${w[id].when}</p>${body}<p class="actions">${link(w[id].video)}</p>${end}`, base);
  const stops = [
    stop('start', `<h1>${w.start.title}</h1><p class="lead">${w.start.text}</p>
      <p class="actions"><a class="button" href="#first" data-go="first">${w.start.go}</a><a class="button button-quiet" href="#practice">${w.start.choose}</a></p>`, base),
    chapter('first', `<p>${w.first.text}</p>`, `<p class="walk-hint">${w.first.hint}</p>`),
    chapter('begin', `<p>${w.begin.text}</p>${quote(t, w.begin.quote)}`),
    chapter('strength', `<p>${w.strength.text}</p>${quote(t, w.strength.quote)}`),
    chapter('stork', `${quote(t, w.stork.quote)}<p>${w.stork.text}</p>`),
    stop('breath', `<h2>${w.breath.title}</h2><p class="when">${w.breath.when}</p><p class="if-live">${w.breath.text}</p><p class="if-still">${w.breath.still}</p>
      <p class="breath-guide" aria-hidden="true"><span class="in">${w.breath.inhale}</span><span class="out">${w.breath.exhale}</span></p>
      <p class="voice-text" data-voice-text>${quoted(t, w.breath.voice)} <small>${w.breath.voiceFrom}</small></p>
      <p class="actions"><button class="button button-quiet" type="button" data-voice data-stop-label="${esc(w.breath.stop)}">${w.breath.listen}</button>${link(w.breath.video)}</p>`, base),
    stop('tree', `<h2>${w.tree.title}</h2><p class="when">${w.tree.when}</p><p>${w.tree.text}</p>
      <form data-tie><fieldset class="words"><legend>${w.tree.legend}</legend>${w.tree.words.map((x, i) => `<label><input type="radio" name="word" value="${esc(x)}"${i ? '' : ' checked'}><span>${x}</span></label>`).join('')}</fieldset>
      <p class="actions"><button class="button" type="submit">${w.tree.tie}</button></p></form>
      <div data-tied hidden tabindex="-1"><p class="tied" data-tied-text></p><p class="actions"><a class="button" href="#practice">${w.tree.next}</a><button class="text-link" type="button" data-untie>${w.tree.again}</button></p></div>`, base),
  ];
  // dans le document, les phrases suivent l'ordre de la marche
  const sayings = t.sayings.map(s => `<p class="saying" data-from="${s.from}" data-to="${s.to}">${s.text}${s.note ? `<small>${s.note}</small>` : ''}</p>`);
  return `<div class="walk" id="top" style="--length:${LENGTH}" data-walk>
<div class="walk-stage" role="group" aria-label="${esc(t.home.walkLabel)}">
<canvas class="walk-canvas" aria-hidden="true"></canvas>
<button class="button wind" type="button" data-wind data-start="${esc(t.walk.wind.start)}"><span>${t.walk.wind.stop}</span><span class="visually-hidden"> (${t.walk.wind.what})</span></button>
${stops.map((s, i) => s + (sayings[i] ?? '')).join('\n')}
<div class="thread" aria-hidden="true"><i></i><img src="${base}assets/img/martenitsa.webp" alt="" width="256" height="256"></div>
</div>
</div>`;
}

// Avant le premier affichage : on ne choisit la marche animée que si l'appareil peut (vraie carte graphique) et veut,
// et on demande tout de suite ses peintures, en petit sur téléphone. Placé avant la feuille de style, sinon il l'attend.
const live = base => `<script>(function(d,s){if(matchMedia('(prefers-reduced-motion: reduce)').matches||innerHeight<300||!document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true}))return;d.classList.add('is-live');d.dataset.art=s;['plants'+s,'walk'+s,'mat'].forEach(function(n){var i=new Image();i.fetchPriority='high';i.src='${base}assets/scene/'+n+'.webp'})})(document.documentElement,Math.min(innerWidth,innerHeight)<560?'-s':'')</script>`;

export function homePage(t, ctx) {
  return layout(t, ctx, { page: 'home', title: t.home.title, description: t.home.description, head: live(ctx.base), scripts: ['main.js'], body: [walk, nicole, finder, trails, teaser, community, faq, catalogData].map(part => part(t, ctx)).join('\n') });
}
