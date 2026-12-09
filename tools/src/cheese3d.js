// La Dobrota — interaktivní 3D bochník pro web: otáčení tažením, setrvačnost, vysunutí dílku
// a očíslované body, které drží na povrchu sýra. Scéna samotná je v cheese-scene.js.
// Sestavený soubor pro web vznikne příkazem v tools/build-cheese.sh → assets/js/cheese3d.js
import { createCheeseScene, REST, OPEN, WEDGE_AT } from './cheese-scene.js';

const TAU = Math.PI * 2;
const GOLD = '#D1AF64', INK = '#14100A', DARK = '#060504', IVORY = '#F5EFE0';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function createCheese(canvas, opts = {}) {
  const scene = createCheeseScene(canvas);          // vyhodí chybu, když prohlížeč neumí WebGL
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const markers = opts.markers || [];
  const host = opts.host || canvas.parentElement;

  // průhledná vrstva nad sýrem, na kterou se kreslí čísla
  const overlay = document.createElement('canvas');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.className = 'stage__marks';
  canvas.after(overlay);
  const ctx = overlay.getContext('2d');

  const st = {
    yaw: reduce ? 0.55 : -2.4, yawTo: reduce ? null : 0.55, vel: 0, pitch: 0.5, hold: false,
    wedge: reduce ? REST : 0, wedgeTo: REST, wedgeVel: 0,
    zoom: reduce ? 1 : 0.8, intro: reduce ? 1 : 0,
    dragging: false, lastX: 0, lastY: 0, lastT: 0, moved: 0, idle: 0,
    active: 0, pickedAt: -1e9, hits: [],
    w: 0, h: 0, dpr: 1, visible: true, dirty: true, t: performance.now(),
  };

  function drawMarkers(now) {
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    ctx.clearRect(0, 0, st.w, st.h);
    const r = clamp(st.w * 0.036, 15, 23);
    st.hits = [];
    markers.forEach((m, i) => {
      const p = scene.anchor(m.where, m.a, m.b);
      const x = p.x * st.w, y = p.y * st.h;
      const alpha = m.where === 'side' ? smooth(0.1, 0.34, p.facing) : 1;
      st.hits.push({ x, y, r: r * 1.5, on: alpha > 0.5 });
      if (alpha <= 0.01) return;
      const active = i === st.active;
      const rr = r * (1 + (active ? 0.35 * Math.exp(-(now - st.pickedAt) / 260) : 0));
      ctx.save(); ctx.globalAlpha = alpha;
      if (active && !reduce) {
        for (const shift of [0, 0.5]) {
          const ph = ((now / 1700) + shift) % 1;
          ctx.beginPath(); ctx.arc(x, y, rr * (1 + 1.1 * ph), 0, TAU);
          ctx.strokeStyle = `rgba(245,239,224,${0.6 * (1 - ph)})`; ctx.lineWidth = 2; ctx.stroke();
        }
      }
      ctx.beginPath(); ctx.arc(x, y + rr * 0.14, rr, 0, TAU); ctx.fillStyle = 'rgba(40,20,0,0.35)'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU);
      ctx.fillStyle = active ? IVORY : DARK; ctx.fill();
      ctx.strokeStyle = active ? DARK : GOLD; ctx.lineWidth = active ? 2.5 : 2; ctx.stroke();
      ctx.fillStyle = active ? INK : GOLD;
      ctx.font = `700 ${Math.round(rr * 0.95)}px Manrope, system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), x, y + rr * 0.06);
      ctx.restore();
    });
  }

  function render(now) {
    scene.draw({ yaw: st.yaw, pitch: st.pitch, wedge: st.wedge, zoom: st.zoom });
    drawMarkers(now);
  }

  let raf = 0;
  function step(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - st.t) / 1000); st.t = now;
    let moving = st.dirty; st.dirty = false;
    if (st.intro < 1) { st.intro = Math.min(1, st.intro + dt / 1.5); st.zoom = 0.8 + 0.2 * (1 - Math.pow(1 - st.intro, 3)); moving = true; }
    if (st.yawTo !== null && !st.dragging) {
      const d = st.yawTo - st.yaw;
      if (Math.abs(d) < 0.002) { st.yaw = st.yawTo; st.yawTo = null; st.idle = 0; } else st.yaw += d * Math.min(1, dt * 3.2);
      moving = true;
    } else if (!st.dragging) {
      if (Math.abs(st.vel) > 0.01) { st.yaw += st.vel * dt; st.vel *= Math.pow(0.03, dt); moving = true; } else {
        st.vel = 0; st.idle += dt;
        if (!reduce && !st.hold && st.idle > 3) { st.yaw += 0.22 * smooth(3, 4.5, st.idle) * dt; moving = true; }
      }
    }
    const dw = st.wedgeTo - st.wedge;                 // pružina dílku
    if (Math.abs(dw) > 0.0006 || Math.abs(st.wedgeVel) > 0.0006) {
      st.wedgeVel += (dw * 70 - st.wedgeVel * 13) * dt; st.wedge += st.wedgeVel * dt; moving = true;
    }
    if (markers.length && st.active >= 0 && !reduce) moving = true;   // pulz vybraného bodu
    if (moving) render(now);
    if (st.visible && !document.hidden) raf = requestAnimationFrame(step);
  }
  const kick = () => { st.dirty = true; if (!raf && st.visible && !document.hidden) { st.t = performance.now(); raf = requestAnimationFrame(step); } };

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    st.dpr = Math.min(2, window.devicePixelRatio || 1);
    st.w = r.width; st.h = r.height;
    scene.resize(r.width, r.height, st.dpr);
    overlay.width = Math.round(r.width * st.dpr); overlay.height = Math.round(r.height * st.dpr);
    kick();
  }

  const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hit = (e) => { const [x, y] = local(e); return st.hits.findIndex((m) => m.on && Math.hypot(m.x - x, m.y - y) <= m.r); };

  host.addEventListener('pointerdown', (e) => {
    st.dragging = true; st.moved = 0; st.lastX = e.clientX; st.lastY = e.clientY; st.lastT = performance.now(); st.vel = 0; st.yawTo = null; st.idle = 0;
    try { host.setPointerCapture(e.pointerId); } catch (err) { /* starší prohlížeče */ }
    kick();
  });
  host.addEventListener('pointermove', (e) => {
    if (!st.dragging) { host.classList.toggle('is-over-spot', hit(e) >= 0); return; }
    const dx = e.clientX - st.lastX, dy = e.clientY - st.lastY;
    st.lastX = e.clientX; st.lastY = e.clientY; st.moved += Math.abs(dx) + Math.abs(dy);
    if (st.moved > 6) { host.classList.add('is-dragging'); st.hold = false; }
    const k = 3.6 / Math.max(200, st.w);
    const now = performance.now(), dtE = Math.max(0.008, (now - st.lastT) / 1000); st.lastT = now;
    st.yaw += dx * k; st.vel = clamp(dx * k / dtE, -4, 4);          // setrvačnost po puštění, s rozumným stropem
    if (e.pointerType === 'mouse') st.pitch = clamp(st.pitch + dy * k * 0.4, 0.36, 0.68);
    kick();
  });
  const up = (e) => {
    if (!st.dragging) return;
    st.dragging = false; host.classList.remove('is-dragging'); st.idle = 0;
    if (st.moved <= 6) { st.vel = 0; const i = e ? hit(e) : -1; if (i >= 0 && opts.onPick) opts.onPick(i); }
    kick();
  };
  host.addEventListener('pointerup', up);
  host.addEventListener('pointercancel', () => up(null));
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { st.yaw -= 0.2; st.idle = 0; st.yawTo = null; st.hold = false; kick(); e.preventDefault(); }
    if (e.key === 'ArrowRight') { st.yaw += 0.2; st.idle = 0; st.yawTo = null; st.hold = false; kick(); e.preventDefault(); }
    if (e.key === 'Enter' || e.key === ' ') { api.toggleWedge(); e.preventDefault(); }
    const n = Number(e.key) - 1;
    if (n >= 0 && n < markers.length && opts.onPick) opts.onPick(n);
  });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', kick);

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver((en) => { st.visible = en[0].isIntersecting; if (st.visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(kick);

  const api = {
    // vybere bod i a natočí bochník tak, aby byl vidět
    select(i, turn = true) {
      st.active = i; st.pickedAt = performance.now();
      const m = markers[i];
      if (turn && m) {
        const a = m.where === 'wedge' ? WEDGE_AT : m.a;
        let target = a - Math.PI / 2 + (m.where === 'side' ? 0 : 0.55);
        while (target - st.yaw > Math.PI) target -= TAU;
        while (target - st.yaw < -Math.PI) target += TAU;
        st.yawTo = target; st.vel = 0; st.hold = true;
      }
      kick();
    },
    toggleWedge() { api.setWedge(st.wedgeTo < (REST + OPEN) / 2); },
    setWedge(open) { st.wedgeTo = open ? OPEN : REST; if (opts.onWedge) opts.onWedge(open); kick(); },
  };
  resize();
  return api;
}
