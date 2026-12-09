import { createCheeseScene, REST, OPEN } from '/home/user/laDobrota/tools/src/cheese-scene.js';
const canvas = document.getElementById('c');
const sc = createCheeseScene(canvas, { preserve: true });
sc.resize(canvas.width, canvas.height, 1);
const ease = (t) => t * t * (3 - 2 * t), out = (t) => 1 - Math.pow(1 - t, 3), cl = (v) => Math.min(1, Math.max(0, v));
// 0-59 intro (spin in), 60-359 one full turn in 10 s; wedge slides out 120-150 and back 270-300
window.pose = (f) => {
  if (f < 60) { const t = out(f / 60); return { yaw: -2.2 + (0.55 + 2.2) * t, pitch: 0.5, wedge: REST * t, zoom: 0.8 + 0.2 * t }; }
  const g = f - 60;
  const w = g < 60 ? 0 : g < 90 ? ease((g - 60) / 30) : g < 210 ? 1 : g < 240 ? 1 - ease((g - 210) / 30) : 0;
  return { yaw: 0.55 + Math.PI * 2 * g / 300, pitch: 0.5, wedge: REST + (OPEN - REST) * w, zoom: 1 };
};
window.frame = (f) => { sc.draw(window.pose(f)); return canvas.toDataURL('image/png'); };
window.ready = true;
