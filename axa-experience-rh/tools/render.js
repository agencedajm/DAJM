// Rendu image par image : node tools/render.js sortie.mp4 [workers] [fps]
// Chaque worker capture une tranche d'images et l'encode ; les tranches sont concaténées puis la bande-son est ajoutée.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const path = require('path'), fs = require('fs'), os = require('os');
const OUT = path.resolve(process.argv[2] || 'video/out.mp4');
const NW = +(process.argv[3] || 4), FPS = +(process.argv[4] || 25);
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html') + '?render';
const AUDIO = path.join(ROOT, 'assets/audio/bande_son_2015.m4a');
const DUR = 214.84, N = Math.ceil(DUR * FPS);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'axarender-'));
const from = +(process.env.FROM || 0), to = +(process.env.TO || N);

async function worker(k, a, b) {
  const seg = path.join(TMP, `seg_${k}.mp4`);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', String(FPS), seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  const br = await chromium.launch({ args: ['--disable-gpu-vsync', '--disable-frame-rate-limit'] });
  const p = await br.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(URL); await p.evaluate(() => window.__ready);
  const t0 = Date.now();
  for (let i = a; i < b; i++) {
    await p.evaluate(t => window.__render(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((i - a) % 250 === 0) console.log(`w${k} ${i - a}/${b - a} ${((Date.now() - t0) / Math.max(1, i - a)).toFixed(0)} ms/img`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close();
  return seg;
}
(async () => {
  const per = Math.ceil((to - from) / NW), jobs = [];
  for (let k = 0; k < NW; k++) { const a = from + k * per, b = Math.min(to, a + per); if (a < b) jobs.push(worker(k, a, b)); }
  const segs = await Promise.all(jobs);
  const list = path.join(TMP, 'list.txt'); fs.writeFileSync(list, segs.map(s => `file '${s}'`).join('\n'));
  const silent = path.join(TMP, 'video.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent]);
  const ss = (from / FPS).toFixed(3);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-ss', ss, '-i', AUDIO, '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', OUT]);
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log('OK', OUT);
})();
