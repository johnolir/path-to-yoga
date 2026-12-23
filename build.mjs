// Assemble les pages (src/) dans docs/, le dossier que GitHub Pages publie. Aucune dépendance.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'src'), out = join(root, 'docs');
const load = path => import(pathToFileURL(join(src, path)));
const CSS = ['base', 'header', 'walk', 'finder', 'trails', 'nicole', 'course', 'community', 'footer', 'player'];

const [{ bg }, { en }, { homePage }, { coursePage }] = await Promise.all(
  ['content/bg.js', 'content/en.js', 'pages/home.js', 'pages/course.js'].map(load));
const catalog = JSON.parse(readFileSync(join(src, 'content/catalog.json'), 'utf8'));

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
cpSync(join(src, 'assets'), join(out, 'assets'), { recursive: true });
writeFileSync(join(out, 'site.css'), CSS.map(f => readFileSync(join(src, 'css', f + '.css'), 'utf8')).join('\n'));
writeFileSync(join(out, '.nojekyll'), '');

// une version par contenu : les visiteurs ne gardent jamais un vieux CSS ou un vieux script
const scripts = dir => readdirSync(join(src, dir), { recursive: true }).filter(f => f.endsWith('.js')).sort().map(f => join(dir, f));
const hash = createHash('sha256').update(readFileSync(join(out, 'site.css')));
for (const f of [...scripts('js'), ...scripts('content')]) hash.update(readFileSync(join(src, f)));
const version = hash.digest('hex').slice(0, 8);
cpSync(join(src, 'js'), join(out, 'js', version), { recursive: true });
for (const f of scripts('content')) cpSync(join(src, f), join(out, 'js', version, f));

// demandés d'un coup, sans attendre qu'un script découvre le suivant
const modules = lang => [...scripts('js').map(f => relative('js', f)), `content/${lang}.js`];

const PAGES = [
  ['index.html', homePage, bg, '', 'en/'], ['en/index.html', homePage, en, '../', '../'],
  ['kurs/index.html', coursePage, bg, '../', '../en/course/'], ['en/course/index.html', coursePage, en, '../../', '../../kurs/'],
];
for (const [file, render, t, base, other] of PAGES) {
  mkdirSync(dirname(join(out, file)), { recursive: true });
  writeFileSync(join(out, file), render(t, { base, other, version, catalog, modules: modules(t.lang), home: file.startsWith('en') ? base + 'en/' : base || './' }));
}
console.log(`docs/ : ${PAGES.length} pages, version ${version}`);
