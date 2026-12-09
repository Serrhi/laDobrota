import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
const root = path.dirname(new URL(import.meta.url).pathname);
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const mode = process.argv[2];
const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.js'), publicDir: path.join(root, 'public') });
const composition = await selectComposition({ serveUrl, id: 'Loop', browserExecutable });
if (mode === 'stills') {
  for (const fr of process.argv[3].split(',').map(Number)) { await renderStill({ serveUrl, composition, frame: fr, output: path.join(root, 'stills', `f${String(fr).padStart(4, '0')}.png`), browserExecutable }); console.log('still', fr); }
} else {
  let last = -1;
  await renderMedia({ serveUrl, composition, codec: 'h264', outputLocation: process.argv[3], browserExecutable, concurrency: 3, crf: 16, pixelFormat: 'yuv420p', muted: true, x264Preset: 'medium',
    onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; console.log('progress', Math.round(progress * 100) + '%'); } } });
  console.log('done');
}
