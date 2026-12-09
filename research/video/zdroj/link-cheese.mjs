// Copies the WebGL cheese PNG sequence (if present) into public/cheese and writes src/cheese-seq.json.
// Usage: node link-cheese.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname);
const SEQ = path.resolve(root, '../../cheese3d/seq');
const dst = path.join(root, 'public', 'cheese');
let frames = [];
if (fs.existsSync(SEQ)) frames = fs.readdirSync(SEQ).filter((f) => /^cheese_\d{4}\.png$/.test(f)).sort();
// require a contiguous run from 0000
let count = 0;
while (count < frames.length && frames[count] === `cheese_${String(count).padStart(4, '0')}.png`) count++;
fs.rmSync(dst, { recursive: true, force: true });
let meta = null;
if (count > 0) {
  fs.mkdirSync(dst, { recursive: true });
  for (let i = 0; i < count; i++) fs.copyFileSync(path.join(SEQ, frames[i]), path.join(dst, frames[i]));
  const mp = path.join(SEQ, 'seq.json');
  if (fs.existsSync(mp)) meta = JSON.parse(fs.readFileSync(mp, 'utf8'));
}
fs.writeFileSync(path.join(root, 'src', 'cheese-seq.json'), JSON.stringify({ count, meta }, null, 1));
console.log('cheese frames:', count, meta ? 'seq.json found' : 'no seq.json');
