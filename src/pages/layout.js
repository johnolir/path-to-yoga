// Le cadre commun à toutes les pages.
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const attrs = o => Object.entries(o).filter(([, v]) => v !== false && v != null).map(([k, v]) => v === true ? ` ${k}` : ` ${k}="${esc(v)}"`).join('');

// les guillemets de la langue de la page
export const quoted = (t, s) => t.lang === 'bg' ? `„${s}“` : `“${s}”`;

// Typographie : un nombre reste avec son unité ; en bulgare, un mot d'une lettre ne finit pas une ligne et « по-лек » ne se coupe pas.
const UNIT = /(\d) (?=(?:мин|min|ч|h|дни|days)(?!\p{L}))/gu, SHORT = /(?<!\p{L})([авикосу]) (?=[\p{L}„])/giu, DEGREE = /(?<!\p{L})(по|най)-(?=\p{L})/giu;
export const tidy = html => html.replace(/<script[\s\S]*?<\/script>|>[^<>]+</g, part => part[0] === '<' ? part : part.replace(UNIT, '$1\u00a0').replace(SHORT, '$1\u00a0').replace(DEGREE, '$1-\u2060'));

// un bouton qui lance une vidéo ; sans JavaScript, c'est un simple lien vers YouTube
export const play = (id, label, { cls = 'text-link', meta = '', series } = {}) =>
  `<a${attrs({ class: cls, href: `https://www.youtube.com/watch?v=${id}`, 'data-play': id, 'data-series': series })}>${label}${meta ? `<small> ${meta}</small>` : ''}</a>`;

// dense : la largeur annoncée par les téléphones à 3 pixels par point, pour qu'ils prennent la taille en dessous (l'œil ne voit pas la différence, le forfait si)
export const photo = (name, alt, { sizes = '100vw', dense, widths = [480, 960, 1600], w, h, cls, lazy = true, base }) =>
  `<img${attrs({ class: cls, src: `${base}assets/photos/${name}-${widths[1] ?? widths[0]}.webp`, srcset: widths.map(x => `${base}assets/photos/${name}-${x}.webp ${x}w`).join(', '), sizes: dense ? `(max-width: 40rem) and (min-resolution: 2.5dppx) ${dense}, ${sizes}` : sizes, width: w, height: h, alt, loading: lazy ? 'lazy' : 'eager', decoding: 'async' })}>`;

function header(t, { home, other }, page) {
  const at = hash => page === 'home' ? hash : home + hash;
  return `
<a class="skip" href="#main">${t.skip}</a>
<header class="header" data-header>
  <a class="logo" href="${page === 'home' ? '#top' : home}" aria-label="${esc(t.brand)}"><span class="logo-ink"></span></a>
  <button class="menu-button" type="button" aria-expanded="false" aria-controls="nav" data-menu><span class="when-closed">${t.menu}</span><span class="when-open">${t.player.close}</span></button>
  <nav class="nav" id="nav" aria-label="${esc(t.navLabel)}">
    <a href="${at('#practice')}">${t.nav.practice}</a>
    <a href="${at('#trails')}">${t.nav.trails}</a>
    <a href="${at('#nicole')}">${t.nav.nicole}</a>
    <a href="${t.courseHref(home)}"${page === 'course' ? ' aria-current="page"' : ''}>${t.nav.course}</a>
    <a class="lang" href="${other}" hreflang="${t.other.code}" lang="${t.other.code}" title="${esc(t.other.title)}">${t.other.label}</a>
  </nav>
</header>`;
}

function footer(t) {
  const f = t.footer;
  return `
<footer class="footer" id="contact">
  <div class="wrap">
    <p class="footer-namaste">${f.namaste}</p>
    <p class="footer-smile">${f.smile}</p>
    <p class="footer-word" data-word hidden></p>
    <div class="footer-row">
      <ul class="footer-links">${f.links.map(([label, href]) => `<li><a href="${href}" rel="me">${label}</a></li>`).join('')}</ul>
      <div class="footer-notes">${f.notes.map(n => `<p>${n}</p>`).join('')}</div>
    </div>
  </div>
</footer>`;
}

const player = t => `
<dialog class="player" data-player aria-label="${esc(t.player.label)}">
  <div class="player-frame" data-player-frame></div>
  <div class="player-bar"><p data-player-title></p><p class="player-actions"><a data-player-link href="#" target="_blank" rel="noopener">${t.player.youtube}</a><button type="button" data-player-close autofocus>${t.player.close}</button></p></div>
</dialog>`;

export function layout(t, ctx, { page, title, description, body, head = '', scripts }) {
  const { base, version, other, modules } = ctx;
  return tidy(`<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#fdf9f5">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:image" content="${t.site}assets/img/share${t.lang === 'bg' ? '' : '-en'}.jpg">
<link rel="alternate" hreflang="${t.other.code}" href="${other}">
<link rel="icon" href="${base}assets/img/icon.png" type="image/png">
<link rel="apple-touch-icon" href="${base}assets/img/icon.png">
${head}
<link rel="preload" href="${base}assets/fonts/ysabeau.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}site.css?v=${version}">
${modules.map(m => `<link rel="modulepreload" href="${base}js/${version}/${m}">`).join('\n')}
</head>
<body data-base="${base}" class="page-${page}">
${header(t, ctx, page)}
<main id="main">
${body}
</main>
${footer(t)}
${player(t)}
${scripts.map(s => `<script type="module" src="${base}js/${version}/${s}" onerror="document.documentElement.classList.remove('is-live')"></script>`).join('\n')}
</body>
</html>
`);
}
