import { startArrivals, startHeader, startPainting } from './page.js';
import { startPlayer } from './player.js';
import { startFinder } from './finder.js';
import { startTrails } from './trails.js';
import { startVoice } from './voice.js';
import { startList } from './list.js';
import { startTie } from './tie.js';

const html = document.documentElement, { lang } = html, { base } = document.body.dataset;
const { [lang]: t } = await import(`./content/${lang}.js`).catch(e => { html.classList.remove('is-live'); throw e; });
const data = document.getElementById('catalog'), catalog = data ? JSON.parse(data.textContent) : [];

startHeader();
startPlayer(id => t.player.titles[id] ?? catalog.find(v => v.id === id)?.[lang]);
startFinder(catalog, t.finder, lang, base);
startTrails(catalog, t.trails, t.finder, lang, base);
startVoice(base);
startList(t.course);
startPainting();
startArrivals();

const root = document.querySelector('[data-walk]');
if (root) {
  const tie = startTie(root, t);
  if (html.classList.contains('is-live')) {
    import('./walk.js').then(m => m.startWalk(root, base)).then(walk => {
      tie.attach(walk);
      document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => {
        if (!html.classList.contains('is-live')) return;               // pages illustrées : un lien ordinaire
        e.preventDefault(); walk.goTo(a.dataset.go);
        const title = document.querySelector(`#${a.dataset.go} h2`);   // au clavier, la suite se lit à partir de cette étape
        title.tabIndex = -1; title.focus({ preventScroll: true });
      }));
      window.__walk = walk;                       // pour les essais automatiques
    }).catch(e => { console.warn('Разходката не тръгна, показваме картините.', e); html.classList.remove('is-live'); });
  }
}
