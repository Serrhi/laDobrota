import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
const root = path.dirname(new URL(import.meta.url).pathname);
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const mode = process.argv[2] || 'stills';
const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.js'), publicDir: path.join(root, 'public') });
const composition = await selectComposition({ serveUrl, id: 'Promo', browserExecutable });
console.log('duration frames', composition.durationInFrames, (composition.durationInFrames / 30).toFixed(2) + 's');
if (mode === 'stills') {
  const ts = (process.argv[3] || '1,3').split(',').map(Number);
  for (const s of ts) {
    const frame = Math.min(composition.durationInFrames - 1, Math.round(s * 30));
    await renderStill({ serveUrl, composition, frame, output: path.join(root, process.env.STILLS || 'stills', `t${s.toFixed(2)}.png`), browserExecutable });
    console.log('still', s);
  }
} else {
  const out = process.argv[3];
  let last = -1;
  await renderMedia({ serveUrl, composition, codec: 'h264', outputLocation: out, browserExecutable, concurrency: 3, crf: 18, pixelFormat: 'yuv420p', audioCodec: 'aac', audioBitrate: '192k', x264Preset: 'medium',
    onProgress: ({ progress }) => { const p = Math.floor(progress * 20); if (p !== last) { last = p; console.log('progress', (progress * 100).toFixed(0) + '%'); } } });
  console.log('done', out);
}
