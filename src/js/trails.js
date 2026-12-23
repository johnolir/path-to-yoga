export function startTrails(catalog, t, finder, lang, base) {
  document.querySelectorAll('[data-trail]').forEach(trail => {
    const el = name => trail.querySelector(`[data-day-${name}]`), play = el('play');
    trail.addEventListener('click', e => {
      const a = e.target.closest('[data-day]');
      if (!a || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      const v = catalog.find(x => x.id === a.dataset.day);
      trail.querySelector('[aria-current]')?.removeAttribute('aria-current');
      a.setAttribute('aria-current', 'true');
      el('image').src = `${base}assets/thumbs/${v.id}.webp`;
      el('name').textContent = t.day(v.day); el('title').textContent = v[lang]; el('meta').textContent = finder.min(v.min);
      play.dataset.play = v.id; play.href = a.href; play.textContent = play.dataset.label;
    });
  });
}
