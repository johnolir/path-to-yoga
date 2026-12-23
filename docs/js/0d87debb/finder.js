import { choose, results, three } from './choose.js';

// à l'ouverture, une direction selon l'heure de la visiteuse
const byHour = h => h < 5 ? 'sleep' : h < 11 ? 'energy' : h < 18 ? 'flexibility' : h < 22 ? 'calm' : 'sleep';

export function startFinder(catalog, t, lang, base) {
  const form = document.querySelector('[data-finder]');
  if (!form) return;
  const list = form.querySelector('[data-finder-list]'), status = form.querySelector('[data-finder-status]'), more = form.querySelector('[data-finder-more]');
  let page = 0;
  const show = () => {
    const f = new FormData(form), found = choose(catalog, { need: f.get('need'), time: f.get('time'), beginner: f.has('beginner') }), picks = three(found, page);
    list.innerHTML = results(picks, t, lang, base);
    list.classList.remove('is-new'); void list.offsetWidth; list.classList.add('is-new');
    status.textContent = found.exact.length ? t.found(picks.length, found.exact.length) : t.near;
    more.hidden = found.exact.length <= 3;
  };
  form.querySelector(`[value="${byHour(new Date().getHours())}"]`).checked = true;
  form.addEventListener('change', e => {
    page = 0; show();
    // sur téléphone les réponses sont sous le poteau : on y descend
    if (e.target.name === 'need' && matchMedia('(max-width: 60rem)').matches) form.querySelector('.finder-side').scrollIntoView({ behavior: 'smooth' });
  });
  form.addEventListener('submit', e => e.preventDefault());
  more.addEventListener('click', () => { page++; show(); });
  show();
}
