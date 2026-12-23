// Последната стъпка : la visiteuse choisit son mot du jour et attache sa мартеница au cerisier.
const KEY = 'path-to-yoga-word', today = () => new Date().toLocaleDateString('sv');

const read = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return v?.day === today() && Number.isInteger(v.word) ? v.word : null; } catch { return null; }
};
const write = word => { try { word != null ? localStorage.setItem(KEY, JSON.stringify({ word, day: today() })) : localStorage.removeItem(KEY); } catch { /* navigation privée : le mot vit le temps de la page */ } };

export function startTie(root, t) {
  const form = root.querySelector('[data-tie]'), done = root.querySelector('[data-tied]'), text = root.querySelector('[data-tied-text]'), foot = document.querySelector('[data-word]');
  let walk = null, flying = false;

  function show(rank) {
    const word = t.walk.tree.words[rank];         // le rang, pas le mot : la page anglaise le montre en anglais
    form.hidden = !!word; done.hidden = !word;
    if (word) text.textContent = t.walk.tree.tied(word);
    if (foot) { foot.hidden = !word; foot.textContent = word ? t.footer.word(word) : ''; }
    walk?.remeasure();
  }

  // мартеницата се откача от конеца и лети до клона
  async function fly() {
    const hook = walk?.hookOnScreen(), charm = walk?.thread.lastElementChild;
    if (!hook) return walk?.tie();
    const a = charm.getBoundingClientRect(), copy = charm.cloneNode();
    copy.style.cssText = `position:fixed;z-index:5;left:${a.left}px;top:${a.top}px;width:${a.width}px;margin:0;transform-origin:50% 0`;
    document.body.append(copy);
    walk.thread.classList.add('is-free');
    const dx = hook[0] - a.left - a.width / 2, dy = hook[1] - a.top, lift = Math.min(dy, 0) - innerHeight * .12;
    await copy.animate([
      { transform: 'none' },
      { transform: `translate(${dx * .45}px, ${lift}px) rotate(-24deg)`, offset: .5, easing: 'cubic-bezier(.4, 0, .5, 1)' },
      { transform: `translate(${dx}px, ${dy}px) rotate(5deg) scale(.8)` },
    ], { duration: 1250, easing: 'cubic-bezier(.3, 0, .3, 1)' }).finished;
    walk.tie();
    copy.remove();
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (flying) return;
    flying = true;
    const word = +new FormData(form).get('word');
    write(word);
    try { await fly(); } finally { flying = false; }
    show(word);
    done.focus({ preventScroll: true });
  });
  root.querySelector('[data-untie]').addEventListener('click', () => { write(null); walk?.untie(); show(null); form.querySelector(':checked').focus({ preventScroll: true }); });

  const saved = read();
  show(saved);
  return { attach(w) { walk = w; if (!done.hidden) walk.tie(); } };
}
