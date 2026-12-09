const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
(async () => {
  const dir = path.join(__dirname, 'dist'); const out = path.join(__dirname, 'seq'); fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, s) => { const f = path.join(dir, q.url.split('?')[0]); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(f).pipe(s); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1050 } });
  await p.goto(`http://127.0.0.1:${srv.address().port}/seq.html`); await p.waitForFunction('window.ready === true');
  const N = 360;
  for (let f = 0; f < N; f++) { const url = await p.evaluate((i) => window.frame(i), f); fs.writeFileSync(path.join(out, `cheese_${String(f).padStart(4, '0')}.png`), Buffer.from(url.split(',')[1], 'base64')); }
  fs.writeFileSync(path.join(out, 'seq.json'), JSON.stringify({ fps: 30, width: 1400, height: 1050, frames: N, alpha: true,
    intro: [0, 59], loop: [60, 359], note: 'Frames 60-359 are one seamless full turn (10 s); frame 360 would equal frame 60.',
    wedge: { rest: [60, 119], slidesOut: [120, 150], open: [150, 270], slidesBack: [270, 300], restAgain: [300, 359] } }, null, 1));
  await b.close(); srv.close(); console.log('frames', N);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
