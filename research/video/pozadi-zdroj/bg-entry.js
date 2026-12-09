import { createCheeseScene, REST, OPEN } from '/home/user/laDobrota/tools/src/cheese-scene.js';
const canvas = document.getElementById('c');
const sc = createCheeseScene(canvas, { preserve: true });
sc.resize(canvas.width, canvas.height, 1);
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);          // smootherstep
const N = 600;                                                     // 20 s loop: one full turn
window.pose = (f) => {
  const w = f < 120 ? 0 : f < 180 ? ease((f - 120) / 60) : f < 390 ? 1 : f < 450 ? 1 - ease((f - 390) / 60) : 0;
  return { yaw: 0.55 + Math.PI * 2 * f / N, pitch: 0.5, wedge: REST + (OPEN - REST) * w, zoom: 1 };
};
window.frame = (f) => { sc.draw(window.pose(f)); return canvas.toDataURL('image/png'); };
window.ready = true;
