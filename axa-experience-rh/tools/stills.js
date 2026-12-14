// Usage : node tools/stills.js dossier_sortie t1 t2 ...  (captures 960x540 pour contrôle)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, ...ts] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html') + '?render');
  await p.evaluate(() => window.__ready);
  for (const t of ts) {
    await p.evaluate(t => window.__render(+t), t);
    await p.screenshot({ path: `${out}/s_${String(t).padStart(6, '0')}.jpg`, type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 1920, height: 1080 } });
  }
  if (errs.length) console.log('ERREURS', errs.slice(0, 10));
  await b.close();
})();
