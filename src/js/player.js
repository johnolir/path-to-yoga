// Видеото се зарежда едва при натискане : rien n'est demandé à YouTube avant le clic.
export function startPlayer(titleOf) {
  const box = document.querySelector('[data-player]'), frame = box.querySelector('[data-player-frame]');
  const title = box.querySelector('[data-player-title]'), link = box.querySelector('[data-player-link]');

  function open(id, label) {
    if (!/^[\w-]{11}$/.test(id)) return;
    const video = document.createElement('iframe');
    video.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&hl=${document.documentElement.lang}`;
    video.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    video.referrerPolicy = 'strict-origin-when-cross-origin';
    video.title = title.textContent = titleOf(id) ?? label;
    link.href = 'https://www.youtube.com/watch?v=' + id;
    frame.replaceChildren(video);
    box.showModal();
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-play]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    open(a.dataset.play, a.textContent.trim());
  });
  box.addEventListener('close', () => frame.replaceChildren());
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-player-close]')) box.close(); });
}
