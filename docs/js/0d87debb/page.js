// En-tête, menu, et ce qui s'anime une fois arrivé à l'écran.
export function startHeader() {
  const header = document.querySelector('[data-header]'), button = document.querySelector('[data-menu]'), walk = document.querySelector('[data-walk]');
  let last = scrollY;
  const menu = open => { header.classList.toggle('menu-open', open); button.setAttribute('aria-expanded', open); };
  const onScroll = () => {
    const y = scrollY, walking = walk?.closest('.is-live') && y < walk.offsetHeight - innerHeight * .98;
    header.classList.toggle('is-solid', !walking && y > 40);
    if (Math.abs(y - last) < 6) return;
    header.classList.toggle('is-away', !walking && y > last && y > 300 && !header.classList.contains('menu-open'));
    last = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  button.addEventListener('click', () => menu(!header.classList.contains('menu-open')));
  header.querySelector('nav').addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  header.addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); button.focus(); } });
  document.addEventListener('click', e => { if (!header.contains(e.target)) menu(false); });
  header.addEventListener('focusout', e => { if (e.relatedTarget && !header.contains(e.relatedTarget)) menu(false); });
}

// Рисунката с молив се оцветява, докато слизате. data-paint = part peinte à la fin (0 à 1).
export function startPainting() {
  const seen = new Set(), still = matchMedia('(prefers-reduced-motion: reduce)').matches, all = document.querySelectorAll('[data-paint]');
  if (still) return all.forEach(el => el.style.setProperty('--painted', el.dataset.paint));
  if (!all.length) return;
  const update = () => seen.forEach(el => {
    const r = el.getBoundingClientRect(), track = el.closest('[data-paint-track]')?.getBoundingClientRect(), from = +(el.dataset.paintStart ?? .1);
    const t = track ? -track.top / Math.max(track.height - innerHeight, innerHeight * .4) : (innerHeight * .92 - r.top) / (innerHeight * .55 + r.height * .35);
    el.style.setProperty('--painted', (from + (el.dataset.paint - from) * Math.min(1, Math.max(0, t))).toFixed(3));
  });
  const io = new IntersectionObserver(es => { es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target)); update(); });
  all.forEach(el => io.observe(el));
  addEventListener('scroll', update, { passive: true });
}

export function startArrivals() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .35 });
  document.querySelectorAll('.branch').forEach(el => io.observe(el));
}
