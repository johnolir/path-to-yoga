import { esc, layout, photo, play, quoted } from './layout.js';

// lazy partout : des deux dessins de l'ouverture, seul celui qu'on voit est téléchargé
const twin = (base, name, w, h) => ['-pencil', ''].map(k => `<img${k ? '' : ' class="painted"'} src="${base}assets/sketch/${name}${k}.webp" alt="" width="${w}" height="${h}" loading="lazy" decoding="async">`).join('');

const hero = (c, base) => `<div class="course-hero" data-paint-track>
  <div class="course-stage">
    <div class="sketch-full wide" data-paint="1" data-paint-start=".34" role="img" aria-label="${esc(c.heroAlt)}">${twin(base, 'hero', 1920, 1080)}</div>
    <div class="course-title">
      <h1>${c.name}</h1>
      <p class="lead">${c.lead}</p>
      <p class="actions"><a class="button" href="#list">${c.join}</a><a class="button button-quiet" href="#taste">${c.taste}</a></p>
      <p class="draft">${c.draft}</p>
    </div>
    <div class="sketch-full tall" data-paint="1" data-paint-start=".34" role="img" aria-label="${esc(c.heroAlt)}">${twin(base, 'hero-tall', 900, 1100)}</div>
  </div>
</div>`;

const why = (t, c) => `<section class="section why" aria-labelledby="why-title"><div class="wrap">
  <div class="why-text"><h2 id="why-title">${c.whyTitle}</h2><p>${c.why}</p></div>
  <ul class="talks">${c.talks.map(([q, a, id]) => `<li><p class="ask"><span class="visually-hidden">${c.asks}: </span>${quoted(t, q)}</p><p class="answer"><strong>${c.answers}</strong> ${quoted(t, a)}</p></li>`).join('')}</ul>
</div></section>`;

const weeks = (c, base) => `<section class="section weeks" aria-labelledby="weeks-title">
  <div class="wrap"><h2 id="weeks-title">${c.weeksTitle}</h2><p class="lead">${c.weeksText}</p></div>
  <ol class="wrap">${c.weeks.map((w, i) => `<li class="week">
    <div class="sketch" data-paint="1" role="img" aria-label="${esc(w.alt)}">${twin(base, w.art, 1400, 1000)}</div>
    <div class="week-text"><h3><span>${c.week(i + 1)}</span> ${w.title}</h3><p>${w.text}</p><ul>${w.list.map(x => `<li>${x}</li>`).join('')}</ul></div>
  </li>`).join('')}</ol>
</section>`;

const inside = (c, base) => `<section class="section inside" aria-labelledby="inside-title"><div class="wrap">
  <div class="inside-side"><h2 id="inside-title">${c.getTitle}</h2><p class="draft">${c.notYet}</p><img src="${base}assets/img/halfmoon.webp" alt="${esc(c.getAlt)}" width="512" height="512" loading="lazy"></div>
  <dl>${c.get.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
</div></section>`;

const taste = (c, base) => {
  const [id, label] = c.tasteVideo;
  return `<section class="section taste" id="taste" aria-labelledby="taste-title"><div class="wrap">
  <a class="taste-photo" href="https://www.youtube.com/watch?v=${id}" data-play="${id}" aria-label="${esc(label)}">${photo('lake', c.tasteAlt, { base, widths: [640, 1280], w: 1280, h: 720, sizes: '(max-width: 60rem) 92vw, 60vw' })}</a>
  <div class="taste-text"><h2 id="taste-title">${c.tasteTitle}</h2><p>${c.tasteText}</p><p>${play(id, label, { cls: 'button' })}</p></div>
</div></section>`;
};

// comme à la fin de ses vidéos : elle se lève, le tapis reste
const matPhoto = (name, alt, base, cls) => photo(name, alt, { base, cls, widths: [640, 1200, 1920], w: 1920, h: 1080, dense: '90vw', sizes: '(max-width: 78rem) 100vw, 78rem' });
const teacher = (t, c, base, home) => `<section class="section teacher"><div class="wrap">
  <blockquote><p>${quoted(t, c.nicoleQuote)}</p></blockquote>
  <div class="teacher-text"><p>${c.nicoleText}</p><p><a class="text-link" href="${home}#nicole">${c.nicoleLink}</a></p></div>
</div></section>`;

const joining = (c, base) => `<section class="section joining" aria-labelledby="list-title"><div class="wrap">
  <figure><div class="mat" data-paint="1" data-paint-start="0">${matPhoto('mat', c.matAlt, base)}${matPhoto('mat-free', '', base, 'mat-free')}</div><figcaption>${c.matText}</figcaption></figure>
  <form class="list-form" id="list" data-list method="dialog" novalidate>
    <h2 id="list-title">${c.listTitle}</h2><p>${c.listText}</p>
    <label class="field"><span>${c.email}</span><input type="email" name="email" autocomplete="email" inputmode="email" required aria-describedby="list-error"></label>
    <label class="check"><input type="checkbox" name="consent" required aria-describedby="list-error"><span>${c.consent}</span></label>
    <p class="list-error" id="list-error" role="alert" data-list-error></p>
    <p><button class="button" type="submit">${c.send}</button></p>
    <p class="draft">${c.listDraft}</p>
  </form>
  <p class="price-line"><strong>${c.priceTitle}</strong> ${c.price}. ${c.priceText}</p>
  <p class="list-done" data-list-done tabindex="-1" hidden>${c.sent}</p>
</div></section>`;

const faq = c => `<section class="section faq" aria-labelledby="cfaq-title"><div class="wrap">
  <div class="faq-side"><h2 id="cfaq-title">${c.faqTitle}</h2><p class="draft">${c.notYet}</p></div>
  <div class="faq-list">${c.faq.map(([q, a]) => `<details><summary>${q}</summary><div><p>${a}</p></div></details>`).join('')}</div>
</div></section>`;

export function coursePage(t, ctx) {
  const c = t.course, { base, home } = ctx;
  return layout(t, ctx, { page: 'course', title: c.title, description: c.description, scripts: ['main.js'], body: [hero(c, base), why(t, c), weeks(c, base), inside(c, base), taste(c, base), teacher(t, c, base, home), joining(c, base), faq(c)].join('\n') });
}
