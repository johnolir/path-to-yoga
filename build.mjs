// Assemble les pages (src/) dans docs/, le dossier que GitHub Pages publie. Aucune dépendance.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'src'), out = join(root, 'docs');
const load = path => import(pathToFileURL(join(src, path)));
const CSS = ['base', 'header', 'walk', 'finder', 'trails', 'nicole', 'course', 'community', 'footer', 'player', 'contrast'];

const [{ bg }, { en }, { homePage }, { coursePage }] = await Promise.all(
  ['content/bg.js', 'content/en.js', 'pages/home.js', 'pages/course.js'].map(load));
const catalog = JSON.parse(readFileSync(join(src, 'content/catalog.json'), 'utf8'));

// [chemin, contenu] de tous les fichiers d'un dossier de src/
const files = (dir, keep = () => true) => readdirSync(join(src, dir), { recursive: true, withFileTypes: true })
  .filter(e => e.isFile() && !e.name.startsWith('.') && keep(e.name))
  .map(e => join(e.parentPath, e.name)).sort()
  .map(f => [relative(join(src, dir), f), readFileSync(f)]);
const under = (dir, list) => list.map(([f, data]) => [join(dir, f), data]);

// une version par contenu : les visiteurs ne gardent jamais un vieux CSS ou un vieux script
// le logo et le coup de pinceau des boutons voyagent dans la feuille de style : ils arrivent avec le texte, pas après
const image = f => readFileSync(join(src, 'assets/img', f));
const DATA = {
  'logo.svg': `data:image/svg+xml,${image('logo.svg').toString().trim().replace(/\s+/g, ' ').replace(/"/g, "'").replace(/[%#<>]/g, encodeURIComponent)}`,
  'brush.webp': `data:image/webp;base64,${image('brush.webp').toString('base64')}`,
};
const css = CSS.map(f => readFileSync(join(src, 'css', f + '.css'), 'utf8')).join('\n')
  .replace(/url\(assets\/img\/(logo\.svg|brush\.webp)\)/g, (_, f) => `url("${DATA[f]}")`);
const js = files('js'), content = under('content', files('content', f => f.endsWith('.js')));
const version = [css, ...[...js, ...content].map(([, data]) => data)].reduce((h, data) => h.update(data), createHash('sha256')).digest('hex').slice(0, 8);

// demandés d'un coup, sans attendre qu'un script découvre le suivant ; la page du cours n'a pas de marche
const modules = (lang, file) => [...js.map(([f]) => f).filter(f => !(/kurs|course/.test(file) && /^(walk|scene)/.test(f))), `content/${lang}.js`];

const PAGES = [
  ['index.html', homePage, bg, '', 'en/'], ['en/index.html', homePage, en, '../', '../'],
  ['kurs/index.html', coursePage, bg, '../', '../en/course/'], ['en/course/index.html', coursePage, en, '../../', '../../kurs/'],
];
const pages = PAGES.map(([file, render, t, base, other]) =>
  [file, render(t, { base, other, version, catalog, modules: modules(t.lang, file), home: file.startsWith('en') ? base + 'en/' : base || './' })]);

// On n'écrit que ce qui change et on retire le reste. Tout effacer puis tout recopier remplit de doublons un dossier synchronisé (iCloud).
const site = new Map([...under('assets', files('assets')), ...under(join('js', version), [...js, ...content]), ['site.css', css], ['.nojekyll', ''], ...pages]);
for (const [file, data] of site) {
  const to = join(out, file);
  if (existsSync(to) && readFileSync(to).equals(Buffer.from(data))) continue;
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, data);
}
const wanted = [...site.keys()];
for (const e of readdirSync(out, { recursive: true, withFileTypes: true })) {
  const file = relative(out, join(e.parentPath, e.name));
  if (!site.has(file) && !wanted.some(f => f.startsWith(file + sep))) rmSync(join(out, file), { recursive: true, force: true });
}
console.log(`docs/ : ${PAGES.length} pages, version ${version}`);
