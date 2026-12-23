// Les parties de la page d'accueil qui suivent la marche.
import { esc, photo, play, quoted } from './layout.js';
import { choose, describe, results, three } from '../js/choose.js';
import { peaks } from './ridge.js';

export function nicole(t, { base }) {
  const n = t.nicole;
  return `<section class="nicole" id="nicole" aria-labelledby="nicole-title">
  <div class="nicole-hero">
    <figure class="nicole-photo">${photo('nicole', n.alt, { base, widths: [640, 1200, 2000], w: 2000, h: 1309, dense: '90vw', sizes: '(max-width: 60rem) 100vw, 68vw' })}</figure>
    <div class="nicole-text">
      <h2 id="nicole-title">${n.title}</h2>
      ${n.text.map(p => `<p>${p}</p>`).join('')}
    </div>
  </div>
  <div class="wrap album">
    <figure class="tifa">${photo('tifa', n.tifa.alt, { base, widths: [480, 960, 1500], w: 1500, h: 1000, dense: '72vw', sizes: '(max-width: 60rem) 92vw, 46vw' })}<figcaption>${quoted(t, n.tifa.quote)}</figcaption></figure>
    <figure class="road">${photo('bamboo', n.roadAlt, { base, widths: [480, 960, 1400], w: 1400, h: 1260, dense: '72vw', sizes: '(max-width: 60rem) 92vw, 32vw' })}<figcaption><blockquote class="nicole-quote"><p>${quoted(t, n.quote)}</p></blockquote></figcaption></figure>
    <div class="diary-intro"><h3>${n.diaryTitle}</h3><p>${n.diaryText}</p></div>
    ${n.diary.map(d => `<a class="diary diary-${d.photo}" href="https://www.youtube.com/watch?v=${d.id}" data-play="${d.id}">
      ${photo(d.photo, d.alt, { base, widths: [480, 800, 1300], w: 1300, h: d.photo === 'february' ? 1300 : d.photo === 'january' ? 936 : 1123, dense: '60vw', sizes: d.photo === 'february' ? '(max-width: 60rem) 68vw, 21vw' : '(max-width: 60rem) 92vw, 34vw' })}
      <span class="diary-text"><strong>${d.month}:</strong> ${d.title}, ${t.finder.min(d.min)}</span><span class="diary-quote">${quoted(t, d.quote)}</span></a>`).join('')}
  </div>
</section>`;
}

export function finder(t, { base, catalog }) {
  const f = t.finder, needs = Object.entries(f.needs), first = choose(catalog, { need: 'calm' });
  return `<section class="section finder" id="practice" aria-labelledby="practice-title">
  <div class="wrap">
    <h2 id="practice-title">${f.title}</h2>
    <p class="lead">${f.text}</p>
    <form class="finder-form" data-finder>
      <fieldset class="signpost"><legend class="visually-hidden">${f.needLabel}</legend>
        ${needs.map(([k, label], i) => `<label class="arm"><input type="radio" name="need" value="${k}"${i ? '' : ' checked'}><span>${label}</span></label>`).join('')}
      </fieldset>
      <div class="finder-side">
        <div class="finder-more">
          <fieldset class="chips"><legend>${f.timeLabel}</legend>
            ${Object.entries(f.times).map(([k, label], i) => `<label><input type="radio" name="time" value="${k}"${i ? '' : ' checked'}><span>${label}</span></label>`).join('')}
          </fieldset>
          <label class="check"><input type="checkbox" name="beginner"><span>${f.beginner}</span></label>
        </div>
        <p class="finder-status" role="status" data-finder-status>${f.found(3, first.exact.length)}</p>
        <ul class="picks" data-finder-list>${results(three(first), f, t.lang, base)}</ul>
        <button class="button button-quiet" type="button" data-finder-more>${f.more}</button>
      </div>
    </form>
  </div>
</section>`;
}

function trail(t, { base, catalog }, x) {
  const days = catalog.filter(v => v.series === x.id).sort((a, b) => a.day - b.day), T = t.trails;
  const top = peaks(days.map(v => v.min)), sum = days.reduce((a, v) => a + v.min, 0), [first] = days;
  return `<article class="trail trail-${x.mark}" data-trail="${x.id}">
    <header class="trail-head">
      <img class="trail-mark" src="${base}assets/img/mark-${x.mark}.webp" width="240" height="190" alt="${esc(x.markName)}" loading="lazy">
      <h3>${x.title}</h3>
      <p class="trail-total">${T.total(days.length, sum)}</p>
      <p>${x.text}</p>
    </header>
    <div class="trail-day" data-day-panel>
      <img src="${base}assets/thumbs/${first.id}.webp" alt="" width="480" height="270" loading="lazy" data-day-image>
      <p role="status"><strong data-day-name>${T.day(1)}</strong> <span data-day-title>${first[t.lang]}</span> <span class="soft" data-day-meta>${t.finder.min(first.min)}</span></p>
      <a class="button${x.mark === 'green' ? '' : ' button-quiet'}" href="https://www.youtube.com/watch?v=${first.id}" data-play="${first.id}" data-day-play data-label="${esc(T.play)}">${T.start}</a>
    </div>
    <p class="trail-hint" aria-hidden="true">${T.swipe}</p>
    <div class="trail-scroll" tabindex="-1"><ol class="ridge" style="--days:${days.length}">
      <li class="ridge-art" aria-hidden="true"><img src="${base}assets/trails/${x.id}.webp" alt="" width="${x.id === 'strength15' ? 1800 : 1500}" height="640" loading="lazy" decoding="async"></li>
      ${days.map((v, i) => `<li style="left:${(top[i].x * 100).toFixed(2)}%;bottom:${(top[i].y * 100).toFixed(2)}%"><a href="https://www.youtube.com/watch?v=${v.id}" data-day="${v.id}"${i ? '' : ' aria-current="true"'}><span class="visually-hidden">${T.day(v.day)}: ${v[t.lang]}, ${t.finder.min(v.min)}</span><span aria-hidden="true">${v.day}</span></a></li>`).join('')}
    </ol></div>
  </article>`;
}

export const trails = (t, ctx) => `<section class="section trails" id="trails" aria-labelledby="trails-title">
  <div class="wrap"><h2 id="trails-title">${t.trails.title}</h2><p class="lead">${t.trails.text}</p></div>
  <div class="wrap">${t.trails.list.map(x => trail(t, ctx, x)).join('')}</div>
</section>`;

export const teaser = (t, { base, home }) => `<section class="teaser" id="course" aria-labelledby="teaser-title">
  <div class="wrap teaser-text"><h2 id="teaser-title">${t.teaser.title}</h2><p class="lead">${t.teaser.text}</p><p><a class="button" href="${t.courseHref(home)}">${t.teaser.link}</a></p></div>
  <div class="sketch" data-paint=".62" role="img" aria-label="${esc(t.teaser.alt)}">
    <img src="${base}assets/sketch/teaser-pencil.webp" alt="" width="1920" height="1000" loading="lazy" decoding="async"><img class="painted" src="${base}assets/sketch/teaser.webp" alt="" width="1920" height="1000" loading="lazy" decoding="async">
  </div>
</section>`;

export function community(t, { base, catalog }) {
  const c = t.community, [id, label] = c.watch;
  return `<section class="section community" id="community" aria-labelledby="community-title">
  <div class="wrap community-text"><h2 id="community-title">${quoted(t, c.title)}</h2><p>${c.text}</p><p>${play(id, c.watch[1])}</p></div>
  <div class="branch-scroll"><div class="branch">
    <img class="branch-art" src="${base}assets/img/branch.webp" alt="" width="2000" height="500" loading="lazy" decoding="async">
    <ul class="tags" aria-label="${esc(c.listLabel)}">${c.tags.map(([v, text]) => `<li><figure><blockquote><p>${text}</p></blockquote><figcaption>${play(v, catalog.find(x => x.id === v)?.[t.lang] ?? t.player.titles[v])}</figcaption></figure></li>`).join('')}</ul>
  </div></div>
  <div class="wrap community-end"><p class="soft">${c.note}</p><a class="button" href="https://www.youtube.com/@path_to_yoga?sub_confirmation=1">${c.subscribe}</a></div>
</section>`;
}

export const faq = (t, { base }) => `<section class="section faq" aria-labelledby="faq-title"><div class="wrap">
  <div class="faq-side"><h2 id="faq-title">${t.faq.title}</h2><figure><img src="${base}assets/img/tifa-back.webp" alt="${esc(t.faq.tifaAlt)}" width="256" height="140" loading="lazy"><figcaption>${t.faq.tifa}</figcaption></figure></div>
  <div class="faq-list">${t.faq.items.map(([q, a, id, label]) => `<details><summary>${q}</summary><div><p>${a}</p>${id ? `<p>${play(id, label)}</p>` : ''}</div></details>`).join('')}</div>
</div></section>`;

export const catalogData = (t, { catalog }) => `<script type="application/json" id="catalog">${JSON.stringify(catalog.map(v => ({
  id: v.id, [t.lang]: v[t.lang], min: v.min, level: v.level, kind: v.kind, start: v.start, needs: v.needs, gear: v.gear, series: v.series ?? undefined, day: v.day ?? undefined, meta: describe(v, t.finder),
}))).replace(/</g, '\\u003c')}</script>`;
