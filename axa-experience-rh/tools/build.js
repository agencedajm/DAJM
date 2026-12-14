// Assemble index.html : polices, GSAP, icônes Lucide et script principal intégrés.
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), nm = path.join(__dirname, 'node_modules');
const src = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const main = src('main.js');
const names = new Set([...main.matchAll(/(?:\bic|\bn|icon)\s*:\s*'([a-z0-9-]+)'/g)].map(m => m[1]));
[...main.matchAll(/icon\('([a-z0-9-]+)'/g)].forEach(m => names.add(m[1]));
const icons = {};
for (const n of names) {
  const f = path.join(nm, 'lucide-static/icons', n + '.svg');
  if (!fs.existsSync(f)) { console.error('icône absente :', n); process.exit(1); }
  icons[n] = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s+/g, ' ').trim();
}
const font = (pkg, file, fam, w, st) => `@font-face{font-family:'${fam}';font-style:${st};font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(nm, '@fontsource', pkg, 'files', file)).toString('base64')}) format('woff2')}`;
const fonts = [
  font('source-serif-4', 'source-serif-4-latin-400-normal.woff2', 'Source Serif 4', 400, 'normal'),
  font('source-serif-4', 'source-serif-4-latin-400-italic.woff2', 'Source Serif 4', 400, 'italic'),
  font('source-serif-4', 'source-serif-4-latin-600-normal.woff2', 'Source Serif 4', 600, 'normal'),
  font('source-sans-3', 'source-sans-3-latin-300-normal.woff2', 'Source Sans 3', 300, 'normal'),
  font('source-sans-3', 'source-sans-3-latin-400-normal.woff2', 'Source Sans 3', 400, 'normal'),
  font('source-sans-3', 'source-sans-3-latin-600-normal.woff2', 'Source Sans 3', 600, 'normal'),
  font('source-sans-3', 'source-sans-3-latin-700-normal.woff2', 'Source Sans 3', 700, 'normal'),
].join('\n');
let html = src('template.html');
html = html.replace('/*FONTS*/', () => fonts).replace('/*CSS*/', () => src('style.css'))
  .replace('/*GSAP*/', () => fs.readFileSync(path.join(nm, 'gsap/dist/gsap.min.js'), 'utf8'))
  .replace('/*ICONS*/', () => JSON.stringify(icons)).replace('/*PORTRAITS*/', () => src('portraits.json').replace(/\s+/g, ''))
  .replace('/*MAIN*/', () => main);
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' Ko,', names.size, 'icônes');
