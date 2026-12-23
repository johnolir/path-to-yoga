// Relie le défilement à la scène peinte : caméra, marcheuse, papier dégagé pour les textes, fil de la martenitsa.
import { createScene } from './scene/index.js';
import { LENGTH, STOPS, openness, stateAt } from './scene/timeline.js';
import { clamp, mix, smooth } from './scene/math.js';

const BREATH_IN = 4, BREATH_OUT = 6;        // secondes
const CYCLE = 1.7, MAX_CYCLES = 2.1;        // mètres par cycle de pas, cycles par seconde au plus
const WALK = { linen: 16, coat: 0, wave: [28, 29, 30, 31, 30, 29] };
const walkCell = c => [(c % 8) / 8, Math.floor(c / 8) / 4, (c % 8) / 8 + .125, Math.floor(c / 8) / 4 + .25];
const poseCell = c => [(c % 4) / 4, Math.floor(c / 4) / 2, (c % 4) / 4 + .25, Math.floor(c / 4) / 2 + .5];
const extraCell = c => [(c % 4) / 4, Math.floor(c / 4) / 4, (c % 4) / 4 + .25, Math.floor(c / 4) / 4 + .25];
const FEET = { wide: .9, tall: .95 };       // où se posent les pieds aux arrêts, en hauteur d'écran
const MIN_HEIGHT = 300;                     // en dessous (zoom à 400 %), les textes ne tiennent plus : pages illustrées
const FOLLOW = .85;                         // sur téléphone, la caméra garde la marcheuse dans le cadre
const SMOOTH = 48, TOO_SLOW = 12, LESS = .7;   // images par seconde ; finesse gardée à chaque essai
const POSE_METRES = 512 / 235;              // une case de posture fait 512 px, à 235 px par mètre

const picture = src => new Promise((done, fail) => {
  const i = new Image();
  i.onload = () => done(i);
  i.onerror = () => fail(new Error('image introuvable : ' + src));
  i.src = src;
});

export async function startWalk(root, base) {
  const stage = root.querySelector('.walk-stage'), canvas = root.querySelector('canvas');
  const size = document.documentElement.dataset.art, small = size === '-s', at = name => `${base}assets/scene/${name}`; // taille choisie dans pages/home.js
  const [atlas, walk, mat] = await Promise.all([picture(at(`plants${size}.webp`)), picture(at(`walk${size}.webp`)), picture(at('mat.webp'))]);
  const scene = createScene(canvas, { atlas, walk, mat, quality: small ? .62 : 1 });
  if (!scene) throw new Error('WebGL2 indisponible');

  const texts = STOPS.map(s => root.querySelector(`[data-stop="${s.id}"]`));
  const sayings = [...root.querySelectorAll('.saying')].map(el => ({ el, from: +el.dataset.from, to: +el.dataset.to }));
  const thread = root.querySelector('.thread'), guide = root.querySelector('.breath-guide'), player = document.querySelector('[data-player]');
  const view = { w: 0, h: 0, tall: false, scale: 1, boxes: [] };
  const now = { p: 0, phase: 0, start: 0, last: 0, air: 0, still: false, swing: 0, swingSpeed: 0, frames: 0, span: 0, tried: 0, slow: 0, capped: false, next: 0, pose: false, charm: 0, charmTo: 0, over: false, running: false, visible: true, pointer: [0, 0], aim: [0, 0] };

  for (const [name, file] of [['pose', 'poses'], ['extras', 'extras']]) picture(at(`${file}${size}.webp`)).then(i => { scene.addTexture(name, i); now[name] = true; }, console.warn);

  // gros caractères, zoom : si un texte dépasse de l'écran, on passe aux pages illustrées
  const tooBig = () => texts.some(el => { const b = el.firstElementChild; return b.offsetTop < -16 || b.offsetTop + b.offsetHeight - 16 > el.offsetHeight; });
  let lettered = false;                     // avant l'arrivée de la police, les hauteurs sont fausses

  function measure() {
    if (now.over) return;
    view.w = stage.clientWidth; view.h = stage.clientHeight;
    if (view.h < MIN_HEIGHT || lettered && tooBig()) return giveUp();
    view.tall = view.w <= 960 && view.h > view.w;
    const s = Math.max(small ? 1 : 1.4, Math.min(devicePixelRatio || 1, 1.5)) * view.scale;
    scene.resize(view.w * s, view.h * s);
    view.unit = s;
    view.safe = texts[0].offsetHeight / view.h;      // la part de l'écran que la barre d'adresse ne cache jamais
    // où s'arrête chaque bloc de texte, pour savoir jusqu'où dégager le papier
    view.boxes = texts.map(el => { const b = el.querySelector('.stop-text'); return { l: b.offsetLeft, r: b.offsetLeft + b.offsetWidth, b: b.offsetTop + b.offsetHeight }; });
  }

  // Le papier dégagé glisse depuis le bord ; le texte est découvert par le même bord mouillé.
  function clearing(i, amount) {
    const { w, h, tall, boxes } = view, box = boxes[i], right = STOPS[i].side === 'right', e = amount;
    if (tall) {
      const end = Math.min(box.b / h + .06, .82), c = mix(-.2, end, e), t = mix(-.2 * h, Math.max(end * h, box.b + 58), e); // le texte ouvert n'est jamais estompé
      return { cut: [0, -1, c - 1], shift: [0, -end * .92 * e], zoom: mix(1, (1 - end) * (STOPS[i].near ?? 1.55), e), wipe: `linear-gradient(to bottom, #000 ${(t - 70).toFixed(0)}px, #0000 ${(t - 10).toFixed(0)}px)` };
    }
    const gap = Math.max(.045, 72 / w), end = right ? 1 - box.l / w + gap : box.r / w + gap, c = mix(-.2, end, e), x = mix(-.42, end, e) * w; // le texte part avant la peinture
    return right
      ? { cut: [-1, 0, c - 1], shift: [-.8 * end * e, 0], wipe: `linear-gradient(to left, #000 ${(x - (w - box.r) - 90).toFixed(0)}px, #0000 ${(x - (w - box.r) - 20).toFixed(0)}px)` }
      : { cut: [1, 0, c], shift: [.8 * end * e, 0], wipe: `linear-gradient(to right, #000 ${(x - box.l - 90).toFixed(0)}px, #0000 ${(x - box.l - 20).toFixed(0)}px)` };
  }

  function people(st, time) {
    // elle se dissout dans l'eau, puis la posture se peint : jamais deux corps à la fois
    const walkerSize = { w: .975, h: 1.95, foot: .055, tex: 'walk', s: st.walker }, list = [], posing = now.pose ? st.posing : 0, away = 1 - smooth(0, .58, posing), pose = smooth(.42, 1, posing);
    if (away > .01) {
      const f = ((Math.floor(now.phase * 12) % 12) + 12) % 12, waving = st.p < .42 && time % 6 < 3.2;
      const linen = waving ? WALK.wave[Math.floor(time * 7) % 6] : WALK.linen + f;
      if (st.coat < 1) list.push({ ...walkerSize, uv: walkCell(linen), alpha: 1, wash: away });
      if (st.coat > 0) list.push({ ...walkerSize, uv: walkCell(WALK.coat + f), alpha: st.coat, wash: away });
    }
    const stop = STOPS[st.active];
    if (pose > .01 && stop.pose != null) {
      const gone = stop.id === 'tree' ? Math.max(now.charm, smooth(LENGTH - .34, LENGTH - .04, st.p)) : 0; // le mot est noué, ou la marche finie : elle laisse sa place
      list.push({ tex: 'pose', uv: poseCell(stop.pose), s: stop.at, w: POSE_METRES, h: POSE_METRES, foot: .035, wash: pose * (1 - gone) });
    }
    return [...list, ...companions(st, time)];
  }

  // le papillon de la première vidéo, et Тифа
  function companions(st, time) {
    const { id } = STOPS[st.active], here = st.open[st.active];
    if (here < .01) return [];
    if (id === 'first') {
      const beat = [4, 5, 6, 7][Math.floor(time * 11) % 4], rest = Math.sin(time * .5) > .55;
      return [{ tex: 'extras', uv: extraCell(rest ? 5 : beat), s: 15.4 + Math.sin(time * .37) * .6, dx: -1.7 + Math.sin(time * .61) * .6, w: .46, h: .46, foot: -(1.9 + Math.sin(time * 1.1) * .5 + Math.sin(time * .43) * .6), wash: here }];
    }
    if (id === 'breath') return [{ tex: 'extras', uv: extraCell(2), s: 90.8, dx: -1.75, w: 1.05, h: 1.05, foot: .03, wash: here }];
    if (id === 'tree') return [{ tex: 'extras', uv: extraCell(time % 9 < 5.5 ? 1 : 0), s: 107.2, dx: -1.95, w: 1.05, h: 1.05, foot: .03, wash: here }];
    return [];
  }

  function breathing(time) {
    const t = time % (BREATH_IN + BREATH_OUT), inhale = t < BREATH_IN;
    return { inhale, level: inhale ? smooth(0, BREATH_IN, t) : 1 - smooth(BREATH_IN, BREATH_IN + BREATH_OUT, t) };
  }

  function tick(ms) {
    if (!now.running) return;
    now.next = requestAnimationFrame(tick);
    frame(ms);
  }
  function frame(ms) {
    const time = ms / 1000, gap = time - now.last || .016, dt = clamp(gap, 0, .1), first = !now.start, back = !now.last;
    now.last = time;
    if (now.start && time - now.start > 3) adapt(gap);   // les premières secondes, tout se charge encore
    if (now.over) return;
    now.air += now.still ? 0 : dt;            // l'horloge de tout ce qui bouge seul : vent, oiseaux, souffle du soleil
    if (first) now.start = time;
    const wanted = clamp(-root.getBoundingClientRect().top / view.h, 0, LENGTH), before = now.p;
    now.p = back ? wanted : mix(now.p, wanted, 1 - Math.exp(-dt * 7));
    if (Math.abs(now.p - wanted) < .0004) now.p = wanted;

    const st = stateAt(now.p, view.tall ? FOLLOW : 0), walked = st.walker - (now.walker ?? st.walker), steps = clamp(walked / CYCLE, -MAX_CYCLES * dt, MAX_CYCLES * dt);
    now.walker = st.walker;
    now.phase += steps;
    if (Math.abs(walked) < .002) now.phase = mix(now.phase, Math.round(now.phase * 2) / 2, 1 - Math.exp(-dt * 6)); // elle pose les pieds

    const main = clearing(st.active, st.open[st.active]), breath = breathing(now.air), b = st.open[5];
    // elle garde les pieds dans l'image : aux arrêts, et tant qu'elle repart tout près de nous
    const near = (1 - smooth(6.6, 9.4, st.walker - st.s)) * (1 - st.open[4]), standing = Math.max(near, STOPS[st.active].at ? st.open[st.active] : 0);
    now.pointer = now.pointer.map((v, k) => mix(v, now.aim[k], 1 - Math.exp(-dt * 3)));
    now.charm = mix(now.charm, now.charmTo, 1 - Math.exp(-dt * 5));
    const age = time - now.start;
    scene.draw({
      s: st.s, time: now.air, unit: view.unit, aim: st.aim, foot: { y: (view.tall ? FEET.tall : FEET.wide) * view.safe, weight: standing }, cut: main.cut, amt: 1, shift: main.shift, zoom: main.zoom, fall: st.fall, people: people(st, now.air),
      left: STOPS[st.active].id === 'tree' ? 1 - smooth(.5, 1, st.posing) * (1 - Math.max(now.charm, smooth(LENGTH - .34, LENGTH - .04, st.p))) : 1, // un seul tapis : le peint apparaît quand elle se lève
      reveal: clamp(age / 2.6), unroll: smooth(.9, 2.5, age), breath: mix(Math.sin(now.air * .6) * .3, breath.level * 2 - 1, b), sunR: 1 + b * breath.level * (view.tall ? 1 : .6),
      pointer: now.pointer, charm: now.charm > .01 ? now.charm * (view.tall ? 2 : 1.15) : 0, bloom: now.charm * .06,
    });
    paintTexts(st, main, breath);
    swingThread(st, now.p - before, dt);
  }

  function paintTexts(st, main, breath) {
    texts.forEach((el, i) => {
      const open = i === st.active && st.open[i] > .001;
      el.classList.toggle('is-open', st.open[i] > .6);
      el.firstElementChild.style.setProperty('--wipe', open ? main.wipe : 'linear-gradient(#0000,#0000)');
    });
    for (const { el, from, to } of sayings) {
      const a = smooth(from, from + .2, st.p), z = smooth(to - .2, to, st.p);
      el.style.setProperty('--wipe', `linear-gradient(98deg, #0000 ${(z * 130 - 22).toFixed(1)}%, #000 ${(z * 130).toFixed(1)}% ${(a * 130 - 22).toFixed(1)}%, #0000 ${(a * 130).toFixed(1)}%)`);
      el.style.opacity = a > 0 && z < 1 ? 1 : 0;   // et non visibility : un lecteur d'écran les lit à leur place
    }
    guide?.classList.toggle('is-in', breath.inhale);
  }

  // La martenitsa pend au bout du fil et balance quand on marche.
  function swingThread(st, moved, dt) {
    now.swingSpeed += (-now.swing * 38 - now.swingSpeed * 3.2) * dt + clamp(moved * 60, -9, 9) * .5;
    now.swing = clamp(now.swing + now.swingSpeed * dt, -14, 14);
    thread.style.transform = `translateY(${((.16 + st.p / LENGTH * .5) * view.h).toFixed(1)}px) rotate(${(now.swing * .12).toFixed(2)}deg)`;
    thread.lastElementChild.style.transform = `rotate(${now.swing.toFixed(2)}deg)`;
  }

  // Si l'appareil peine, on essaie de peindre moins fin. Sans gain, la limite est ailleurs (économie d'énergie) : on rend la finesse.
  // Et s'il n'y arrive vraiment pas, quatre mesures de suite, pages illustrées.
  function adapt(gap) {
    if (gap > .4) { now.frames = now.span = 0; return; }   // le navigateur a mis la page en veille : ce n'est pas la machine
    now.frames++; now.span += gap;
    if (now.span < 1.2) return;
    const fps = now.frames / now.span, before = now.tried;
    now.frames = now.span = now.tried = 0;
    now.slow = fps < TOO_SLOW ? now.slow + 1 : 0;
    if (before && fps < before * 1.15) { now.capped = true; view.scale /= LESS; return measure(); }
    if (fps > SMOOTH) return;
    if (view.scale > .55 && !now.capped) { now.tried = fps; view.scale *= LESS; measure(); } else if (now.slow > 3) giveUp();
  }

  const run = () => {
    const go = now.visible && !document.hidden && !now.over && !player.open;
    if (go && !now.running) { cancelAnimationFrame(now.next); now.last = 0; now.next = requestAnimationFrame(tick); }
    now.running = go;
  };
  new IntersectionObserver(es => { now.visible = es.at(-1).isIntersecting; run(); }, { rootMargin: '-1px 0px' }).observe(stage);
  new MutationObserver(run).observe(player, { attributeFilter: ['open'] });   // pendant une vidéo, le paysage se repose
  document.addEventListener('visibilitychange', run);
  const resized = new ResizeObserver(() => {
    const h = view.h;
    measure();
    if (h !== view.h && now.visible && !now.over) scrollTo({ top: root.getBoundingClientRect().top + scrollY + now.p * view.h, behavior: 'instant' }); // téléphone tourné : même étape
  });
  [stage, ...texts.map(el => el.firstElementChild)].forEach(el => resized.observe(el)); // un texte qui grandit (la voix) repousse aussi la peinture
  document.fonts.ready.then(() => { lettered = true; measure(); });
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { now.aim = [e.clientX / view.w * 2 - 1, 1 - e.clientY / view.h * 2]; }, { passive: true });
  // au clavier, atteindre un lien d'une étape fait marcher jusqu'à elle
  root.addEventListener('focusin', e => {
    if (e.target.tabIndex < 0) return;
    const i = texts.findIndex(el => el.contains(e.target));
    if (i >= 0 && openness(STOPS[i], now.p) < .9) goTo(STOPS[i].id, 'auto');
  });
  const wind = root.querySelector('[data-wind]'), word = wind.firstElementChild, stop = word.textContent;
  wind.addEventListener('click', () => { now.still = !now.still; word.textContent = now.still ? wind.dataset.start : stop; });
  // la carte graphique lâche ou l'écran devient minuscule : on passe aux pages illustrées, au même endroit
  function giveUp() {
    // la page change de hauteur : on garde sous les yeux l'étape en cours, ou ce qui était lu plus bas
    const stop = texts[Math.max(0, STOPS.findLastIndex(s => s.from - .3 <= now.p))], read = now.visible ? null : document.elementFromPoint(innerWidth / 2, innerHeight / 2), y = read?.getBoundingClientRect().top ?? 0;
    now.over = true; now.running = false;
    document.documentElement.classList.remove('is-live');
    sayings.forEach(({ el }) => { el.style.opacity = ''; });
    scrollBy({ top: (read ?? stop).getBoundingClientRect().top - y, behavior: 'instant' });
  }
  canvas.addEventListener('webglcontextlost', giveUp);

  function goTo(id, behavior = 'smooth') {
    const s = STOPS.find(x => x.id === id), top = root.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + Math.min(Math.max(s.from, 0) + .12, LENGTH) * view.h, behavior });
  }
  measure();
  frame(performance.now());                 // une première image tout de suite, même dans un onglet en arrière-plan
  now.start = 0;                            // la peinture d'arrivée attend que la page soit regardée
  root.classList.add('is-painted');
  return { goTo, thread, hookOnScreen: () => { const q = scene.project([scene.hook[0], scene.hook[1], scene.hook[2] + .5]); return q && [q[0] * view.w, q[1] * view.h]; }, tie: () => { now.charmTo = 1; thread.classList.add('is-free'); }, untie: () => { now.charmTo = 0; thread.classList.remove('is-free'); }, remeasure: measure };
}
