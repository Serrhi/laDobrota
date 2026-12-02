// La Dobrota — otočný 3D bochník sýra kreslený na <canvas> (bez knihoven).
// Bochník má vykrojený dílek, díry s hloubkou a očíslované body, které drží přímo na povrchu sýra.

const TAU = Math.PI * 2;
const LINE = '#F8E7B0';      // světlá zlatá linka
const GOLD = '#D1AF64';
const INK = '#14100A';
const DARK = '#060504';
const IVORY = '#F5EFE0';
const COL = { top: [236, 190, 80], side: [216, 152, 42], cut: [245, 218, 132], wall: [168, 114, 28], floor: [104, 70, 16] };

const R = 1;                  // poloměr bochníku
const H = 0.56;               // výška bochníku
const GAP = 0.86;             // šířka dílku v radiánech (asi 49°)
const WEDGE_AT = Math.PI / 2; // směr dílku v modelu
const SEG = 96;               // počet plošek po obvodu
const DEPTH = 0.09;           // hloubka děr
const REST = 0.3, OPEN = 0.74; // vysunutí dílku: v klidu a po „ukrojení“

// Díry: t = úhel, r = vzdálenost od středu, y = výška na boku, s = velikost
const TOP_HOLES = [
  { t: 3.4, r: 0.56, s: 0.14 }, { t: 4.5, r: 0.62, s: 0.1 }, { t: 5.45, r: 0.5, s: 0.13 },
  { t: 2.62, r: 0.7, s: 0.085 }, { t: 0.5, r: 0.66, s: 0.11 }, { t: 0.15, r: 0.26, s: 0.065 },
];
const WEDGE_TOP_HOLES = [{ t: WEDGE_AT + 0.14, r: 0.8, s: 0.07 }];
const SIDE_HOLES = [
  { t: 2.45, y: 0.04, s: 0.09 }, { t: 3.6, y: -0.03, s: 0.12 }, { t: 4.3, y: 0.07, s: 0.08 }, { t: 5.0, y: -0.05, s: 0.11 },
  { t: 5.8, y: 0.05, s: 0.09 }, { t: 6.5, y: -0.02, s: 0.1 }, { t: 7.0, y: 0.04, s: 0.08 },
];
const WEDGE_SIDE_HOLES = [{ t: WEDGE_AT - 0.05, y: -0.02, s: 0.1 }];
const CUT_HOLES = [{ rr: 0.42, y: 0.03, s: 0.1 }, { rr: 0.75, y: -0.08, s: 0.07 }];

const rgb = (c, k) => `rgb(${Math.min(255, Math.round(c[0] * k))},${Math.min(255, Math.round(c[1] * k))},${Math.min(255, Math.round(c[2] * k))})`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function createCheese(canvas, opts = {}) {
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const markers = opts.markers || [];
  const st = {
    yaw: reduce ? 0.55 : -2.2, yawTo: reduce ? null : 0.55, vel: 0, pitch: 0.62, hold: false,
    wedge: reduce ? REST : 0, wedgeTo: REST, wedgeVel: 0,
    zoom: reduce ? 1 : 0.72, intro: reduce ? 1 : 0,
    dragging: false, lastX: 0, lastY: 0, moved: 0, idle: 0,
    active: 0, pickedAt: -1e9, hits: [],
    w: 0, h: 0, dpr: 1, lw: 2, visible: true, dirty: true, t: performance.now(),
  };

  let sinY = 0, cosY = 1, sinP = 0, cosP = 1, scale = 1, cx = 0, cy = 0;

  // model -> obrazovka; vrací [x, y, hloubka]
  const proj = (x, y, z) => {
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    const p = 1 / (1 - z2 * 0.085);
    return [cx + x1 * scale * p, cy - y2 * scale * p, z2];
  };
  // natočení plochy k divákovi (facing) a její osvětlení (k)
  const light = (nx, ny, nz) => {
    const x1 = nx * cosY + nz * sinY;
    const z1 = -nx * sinY + nz * cosY;
    const y2 = ny * cosP - z1 * sinP;
    const z2 = ny * sinP + z1 * cosP;
    const l = Math.max(0, x1 * -0.42 + y2 * 0.4 + z2 * 0.81);
    return { facing: z2, k: 0.6 + 0.42 * l };
  };

  const path = (pts) => { ctx.beginPath(); for (let i = 0; i < pts.length; i++) (i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1])); ctx.closePath(); };
  const stroke = (pts, w = 1) => { ctx.beginPath(); for (let i = 0; i < pts.length; i++) (i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1])); ctx.strokeStyle = LINE; ctx.lineWidth = st.lw * w; ctx.stroke(); };
  const bounds = (pts) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; };

  // Díra s hloubkou: stěna (světlejší) + dno (tmavé) posunuté dovnitř sýra
  function hole(rim, floor, k) {
    path(rim); ctx.fillStyle = rgb(COL.wall, k); ctx.fill();
    ctx.save(); ctx.clip(); path(floor); ctx.fillStyle = rgb(COL.floor, k); ctx.fill(); ctx.restore();
    path(rim); ctx.strokeStyle = LINE; ctx.lineWidth = st.lw * 0.7; ctx.stroke();
  }
  const ring = (n, fn) => { const pts = []; for (let i = 0; i < n; i++) pts.push(fn(TAU * i / n)); return pts; };

  // Jeden kus sýra: oblouk od a0 do a1, posunutý o (ox, oz)
  function drawPiece(a0, a1, ox, oz, topHoles, sideHoles) {
    const n = Math.max(6, Math.round(SEG * (a1 - a0) / TAU));
    const ang = (i) => a0 + (a1 - a0) * i / n;
    const P = (a, y, r = R) => proj(Math.cos(a) * r + ox, y, Math.sin(a) * r + oz);
    const C = (y) => proj(ox, y, oz);
    const items = [];

    // --- bok: souvislé viditelné úseky se spojitým stínováním ---
    const vis = [];
    for (let i = 0; i < n; i++) { const m = (ang(i) + ang(i + 1)) / 2; vis.push(light(Math.cos(m), 0, Math.sin(m)).facing > 0); }
    for (let i = 0; i < n;) {
      if (!vis[i]) { i++; continue; }
      let j = i; while (j < n && vis[j]) j++;
      const top = [], bot = [];
      for (let k = i; k <= j; k++) { top.push(P(ang(k), H / 2)); bot.push(P(ang(k), -H / 2)); }
      const from = i, to = j;
      items.push({ z: (top[0][2] + top[top.length - 1][2]) / 2, draw: () => {
        const shape = top.concat(bot.slice().reverse());
        const xa = top[0][0], xb = top[top.length - 1][0];
        let fill = rgb(COL.side, light(Math.cos(ang((from + to) / 2)), 0, Math.sin(ang((from + to) / 2))).k);
        if (Math.abs(xb - xa) > 2) {
          fill = ctx.createLinearGradient(xa, 0, xb, 0);
          const stops = 14;
          for (let s = 0; s <= stops; s++) {
            const a = ang(from + (to - from) * s / stops);
            const x = P(a, 0)[0];
            fill.addColorStop(clamp((x - xa) / (xb - xa), 0, 1), rgb(COL.side, light(Math.cos(a), 0, Math.sin(a)).k));
          }
        }
        path(shape); ctx.fillStyle = fill; ctx.fill();
        const b = bounds(shape);                         // dole lehce tmavší, aby měl bok objem
        const g = ctx.createLinearGradient(0, b[1], 0, b[3]);
        g.addColorStop(0, 'rgba(60,30,0,0)'); g.addColorStop(1, 'rgba(60,30,0,0.22)');
        ctx.fillStyle = g; ctx.fill();
        stroke(bot);
        stroke([top[0], bot[0]]); stroke([top[top.length - 1], bot[bot.length - 1]]);
      } });
      i = j;
    }
    // --- díry na boku ---
    for (const hd of sideHoles) {
      if (hd.t < a0 + hd.s + 0.05 || hd.t > a1 - hd.s - 0.05) continue;
      const L = light(Math.cos(hd.t), 0, Math.sin(hd.t));
      if (L.facing <= 0.1) continue;
      const rim = ring(22, (u) => P(hd.t + hd.s * Math.cos(u), hd.y + hd.s * Math.sin(u)));
      const floor = ring(22, (u) => P(hd.t + hd.s * 0.84 * Math.cos(u), hd.y + hd.s * 0.84 * Math.sin(u), R - DEPTH));
      items.push({ z: P(hd.t, hd.y)[2] + 0.03, draw: () => hole(rim, floor, L.k) });
    }
    // --- řezné plochy ---
    for (const cut of [{ a: a0, n: [Math.sin(a0), 0, -Math.cos(a0)] }, { a: a1, n: [-Math.sin(a1), 0, Math.cos(a1)] }]) {
      const L = light(cut.n[0], cut.n[1], cut.n[2]);
      if (L.facing <= 0.02) continue;
      const q = [C(H / 2), P(cut.a, H / 2), P(cut.a, -H / 2), C(-H / 2)];
      const ux = Math.cos(cut.a), uz = Math.sin(cut.a);
      const on = (rr, y, d) => proj(ux * rr + ox - cut.n[0] * d, y, uz * rr + oz - cut.n[2] * d);
      const holes = L.facing > 0.22 ? CUT_HOLES.map((hd) => [
        ring(20, (u) => on(hd.rr + hd.s * Math.cos(u), hd.y + hd.s * Math.sin(u), 0)),
        ring(20, (u) => on(hd.rr + hd.s * 0.84 * Math.cos(u), hd.y + hd.s * 0.84 * Math.sin(u), DEPTH)),
      ]) : [];
      items.push({ z: (q[0][2] + q[2][2]) / 2 - 0.02, draw: () => {
        path(q); ctx.fillStyle = rgb(COL.cut, L.k); ctx.fill();
        const b = bounds(q); const g = ctx.createLinearGradient(0, b[1], 0, b[3]);
        g.addColorStop(0, 'rgba(90,50,0,0)'); g.addColorStop(1, 'rgba(90,50,0,0.16)');
        ctx.fillStyle = g; ctx.fill();
        path(q); ctx.strokeStyle = LINE; ctx.lineWidth = st.lw; ctx.stroke();
        holes.forEach(([rim, floor]) => hole(rim, floor, L.k));
      } });
    }
    items.sort((p, q) => p.z - q.z).forEach((it) => it.draw());

    // --- horní plocha ---
    const top = [C(H / 2)];
    for (let i = 0; i <= n; i++) top.push(P(ang(i), H / 2));
    const LT = light(0, 1, 0);
    const b = bounds(top);
    const g = ctx.createLinearGradient(b[0], b[1], b[2], b[3]);
    g.addColorStop(0, rgb(COL.top, LT.k * 1.07)); g.addColorStop(1, rgb(COL.top, LT.k * 0.9));
    path(top); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = st.lw; ctx.stroke();
    for (const hd of topHoles) {
      const hx = Math.cos(hd.t) * hd.r + ox, hz = Math.sin(hd.t) * hd.r + oz;
      hole(ring(24, (u) => proj(hx + hd.s * Math.cos(u), H / 2, hz + hd.s * Math.sin(u))),
        ring(24, (u) => proj(hx + hd.s * 0.84 * Math.cos(u), H / 2 - DEPTH, hz + hd.s * 0.84 * Math.sin(u))), LT.k);
    }
  }

  // poloha bodu na sýru: where = 'top' | 'side' | 'wedge'
  function anchor(m) {
    if (m.where === 'side') {
      const p = proj(Math.cos(m.a) * R, m.b, Math.sin(m.a) * R);
      return { x: p[0], y: p[1], alpha: smooth(0.12, 0.38, light(Math.cos(m.a), 0, Math.sin(m.a)).facing) };
    }
    const off = m.where === 'wedge' ? st.wedge : 0;
    const a = m.where === 'wedge' ? WEDGE_AT : m.a;
    const p = proj(Math.cos(a) * m.b + Math.cos(WEDGE_AT) * off, H / 2, Math.sin(a) * m.b + Math.sin(WEDGE_AT) * off);
    return { x: p[0], y: p[1], alpha: 1 };
  }

  function drawMarkers(now) {
    const r = clamp(st.w * 0.036, 15, 23);
    st.hits = [];
    markers.forEach((m, i) => {
      const p = anchor(m);
      st.hits.push({ x: p.x, y: p.y, r: r * 1.5, on: p.alpha > 0.5 });
      if (p.alpha <= 0.01) return;
      const active = i === st.active;
      const bump = active ? Math.exp(-(now - st.pickedAt) / 260) : 0;
      const rr = r * (1 + 0.35 * bump);
      ctx.save(); ctx.globalAlpha = p.alpha;
      if (active && !reduce) {                       // pulzující kroužek kolem vybraného bodu
        for (const shift of [0, 0.5]) {
          const ph = ((now / 1700) + shift) % 1;
          ctx.beginPath(); ctx.arc(p.x, p.y, rr * (1 + 1.1 * ph), 0, TAU);
          ctx.strokeStyle = `rgba(245,239,224,${0.55 * (1 - ph)})`; ctx.lineWidth = 2; ctx.stroke();
        }
      }
      ctx.beginPath(); ctx.arc(p.x, p.y + rr * 0.14, rr, 0, TAU); ctx.fillStyle = 'rgba(40,20,0,0.35)'; ctx.fill();   // stín
      ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, TAU);
      ctx.fillStyle = active ? IVORY : DARK; ctx.fill();
      ctx.strokeStyle = active ? DARK : GOLD; ctx.lineWidth = active ? 2.5 : 2; ctx.stroke();
      ctx.fillStyle = active ? INK : GOLD;
      ctx.font = `700 ${Math.round(rr * 0.95)}px Manrope, system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), p.x, p.y + rr * 0.06);
      ctx.restore();
    });
  }

  function render(now) {
    const { w, h } = st;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    sinY = Math.sin(st.yaw); cosY = Math.cos(st.yaw); sinP = Math.sin(st.pitch); cosP = Math.cos(st.pitch);
    scale = w * 0.3 * st.zoom;
    // vysunutý dílek by vyjel z plátna, proto se celá scéna o půl vysunutí posune zpět
    const dx = Math.cos(WEDGE_AT - st.yaw), dz = Math.sin(WEDGE_AT - st.yaw);
    cx = w / 2 - dx * st.wedge * scale * 0.5;
    cy = h * 0.5 - dz * sinP * st.wedge * scale * 0.5;
    st.lw = Math.max(1.6, w * 0.0046);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    // měkká záře pod sýrem
    const gc = proj(Math.cos(WEDGE_AT) * st.wedge * 0.4, -H / 2, Math.sin(WEDGE_AT) * st.wedge * 0.4);
    ctx.save(); ctx.translate(gc[0], gc[1]); ctx.scale(1, Math.max(0.2, sinP));
    const glow = ctx.createRadialGradient(0, 0, scale * 0.5, 0, 0, scale * 1.7);
    glow.addColorStop(0, 'rgba(209,175,100,0.2)'); glow.addColorStop(1, 'rgba(209,175,100,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, scale * 1.7, 0, TAU); ctx.fill(); ctx.restore();

    const ox = Math.cos(WEDGE_AT) * st.wedge, oz = Math.sin(WEDGE_AT) * st.wedge;
    const wheel = () => drawPiece(WEDGE_AT + GAP / 2, WEDGE_AT + TAU - GAP / 2, 0, 0, TOP_HOLES, SIDE_HOLES);
    const wedge = () => drawPiece(WEDGE_AT - GAP / 2, WEDGE_AT + GAP / 2, ox, oz, WEDGE_TOP_HOLES, WEDGE_SIDE_HOLES);
    if (dz > 0) { wheel(); wedge(); } else { wedge(); wheel(); }   // dílek blíž k divákovi se kreslí navrch
    drawMarkers(now);
  }

  function step(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - st.t) / 1000); st.t = now;
    let moving = st.dirty; st.dirty = false;

    if (st.intro < 1) { st.intro = Math.min(1, st.intro + dt / 1.4); st.zoom = 0.72 + 0.28 * (1 - Math.pow(1 - st.intro, 3)); moving = true; }
    if (st.yawTo !== null && !st.dragging) {
      const d = st.yawTo - st.yaw;
      if (Math.abs(d) < 0.002) { st.yaw = st.yawTo; st.yawTo = null; st.idle = 0; } else st.yaw += d * Math.min(1, dt * 3.4);
      moving = true;
    } else if (!st.dragging) {
      if (Math.abs(st.vel) > 0.01) { st.yaw += st.vel * dt; st.vel *= Math.pow(0.04, dt); moving = true; } else {
        st.vel = 0; st.idle += dt;
        if (!reduce && !st.hold && st.idle > 4) { st.yaw += 0.14 * dt; moving = true; }
      }
    }
    const dw = st.wedgeTo - st.wedge;                 // pružina dílku
    if (Math.abs(dw) > 0.0008 || Math.abs(st.wedgeVel) > 0.0008) {
      st.wedgeVel += (dw * 80 - st.wedgeVel * 14) * dt; st.wedge += st.wedgeVel * dt; moving = true;
    }
    if (markers.length && st.active >= 0 && !reduce) moving = true;   // pulz vybraného bodu
    if (moving) render(now);
    if (st.visible && !document.hidden) raf = requestAnimationFrame(step);
  }
  let raf = 0;
  const kick = () => { st.dirty = true; if (!raf && st.visible && !document.hidden) { st.t = performance.now(); raf = requestAnimationFrame(step); } };

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    st.dpr = Math.min(2, window.devicePixelRatio || 1);
    st.w = r.width; st.h = r.height;
    canvas.width = Math.round(r.width * st.dpr); canvas.height = Math.round(r.height * st.dpr);
    kick();
  }

  const host = opts.host || canvas;
  const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hit = (e) => { const [x, y] = local(e); return st.hits.findIndex((m) => m.on && Math.hypot(m.x - x, m.y - y) <= m.r); };

  host.addEventListener('pointerdown', (e) => {
    st.dragging = true; st.moved = 0; st.lastX = e.clientX; st.lastY = e.clientY; st.vel = 0; st.yawTo = null; st.idle = 0;
    try { host.setPointerCapture(e.pointerId); } catch (err) { /* starší prohlížeče */ }
    kick();
  });
  host.addEventListener('pointermove', (e) => {
    if (!st.dragging) { host.classList.toggle('is-over-spot', hit(e) >= 0); return; }
    const dx = e.clientX - st.lastX, dy = e.clientY - st.lastY;
    st.lastX = e.clientX; st.lastY = e.clientY; st.moved += Math.abs(dx) + Math.abs(dy);
    if (st.moved > 6) { host.classList.add('is-dragging'); st.hold = false; }
    const k = 3.4 / Math.max(200, st.w);
    st.yaw += dx * k; st.vel = dx * k * 60;
    if (e.pointerType === 'mouse') st.pitch = clamp(st.pitch + dy * k * 0.5, 0.34, 1.02);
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
