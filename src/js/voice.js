// Един откъс с гласа на Никол, от нейния дневник за януари.
export function startVoice(base) {
  const button = document.querySelector('[data-voice]');
  if (!button) return;
  const idle = button.textContent, caption = document.querySelector('[data-voice-text]');
  let audio;
  const label = on => { button.textContent = on ? button.dataset.stopLabel : idle; caption.classList.toggle('is-on', on); };
  document.addEventListener('click', e => { if (e.target.closest('[data-play]')) audio?.pause(); });   // une vidéo s'ouvre : on se tait
  button.addEventListener('click', () => {
    audio ??= Object.assign(new Audio(base + 'assets/voice.m4a'), { onplay: () => label(true), onpause: () => label(false), onended: () => label(false) });
    if (audio.paused) { audio.currentTime = 0; audio.play().catch(() => label(false)); } else audio.pause();
  });
}
