// Deterministic 3D cheese wheel for video (based on the site's assets/js/cheese3d.js).
// draw({yaw, pitch, wedge, zoom, cut}) renders one frame.
//  - wedge: how far the wedge is slid out (0 = flush, uncut wheel)
//  - cut:   0..1 progress of the "knife" lines (0 = no cut lines visible)
// Occlusion: the wheel is split into two convex halves (A, B) plus the wedge (W). Each pair is
// separated by a plane through the axis, so a correct painter's order follows from the eye position.
// No feature is shown/hidden by a facing threshold except true back-face culling at facing <= 0,
// where the face is exactly edge-on (zero projected area), so nothing pops.
const TAU = Math.PI * 2;
const LINE = '#F8E7B0';
const COL = { top: [236, 190, 80], side: [216, 152, 42], cut: [245, 218, 132], wall: [168, 114, 28], floor: [104, 70, 16] };
const R = 1, H = 0.56, GAP = 0.86, WEDGE_AT = Math.PI / 2, SEG = 120, DEPTH = 0.09;
const EYE = 1 / 0.085;
export const OPEN = 0.74;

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
const norm = (a, lo) => { while (a < lo) a += TAU; while (a >= lo + TAU) a -= TAU; return a; };

const A0 = WEDGE_AT - GAP / 2, A1 = WEDGE_AT + GAP / 2;      // wedge sector
const S = (TAU - GAP) / 2;                                  // each wheel half
const C = A1 + S;                                            // seam between the halves (opposite the wedge)

export function createCheeseRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const st = { yaw: 0.55, pitch: 0.62, wedge: 0, zoom: 1, cut: 0, lw: 2 };
  let sinY = 0, cosY = 1, sinP = 0, cosP = 1, scale = 1, cx = 0, cy = 0;
  let gTop = null, gY0 = 0, gY1 = 1;

  const proj = (x, y, z) => {
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    const p = 1 / (1 - z2 / EYE);
    return [cx + x1 * scale * p, cy - y2 * scale * p, z2];
  };
  // eye position in model space
  const eye = () => [-EYE * cosP * sinY, EYE * sinP, EYE * cosP * cosY];
  // facing of a face with normal n through point p: sign of n . (eye - p)  (true perspective back-face test)
  const facingAt = (n, p) => { const e = eye(); return n[0] * (e[0] - p[0]) + n[1] * (e[1] - p[1]) + n[2] * (e[2] - p[2]); };
  const shade = (nx, ny, nz) => {
    const x1 = nx * cosY + nz * sinY;
    const z1 = -nx * sinY + nz * cosY;
    const y2 = ny * cosP - z1 * sinP;
    const z2 = ny * sinP + z1 * cosP;
    const l = Math.max(0, x1 * -0.42 + y2 * 0.4 + z2 * 0.81);
    return 0.6 + 0.42 * l;
  };
  const path = (pts, close = true) => { ctx.beginPath(); for (let i = 0; i < pts.length; i++) (i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1])); if (close) ctx.closePath(); };
  const stroke = (pts, w = 1, alpha = 1) => {
    if (alpha <= 0.001) return;
    path(pts, false); ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = LINE; ctx.lineWidth = st.lw * w; ctx.stroke(); ctx.restore();
  };
  const lerpP = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  function hole(rim, floor, k) {
    path(rim); ctx.fillStyle = rgb(COL.wall, k); ctx.fill();
    ctx.save(); ctx.clip(); path(floor); ctx.fillStyle = rgb(COL.floor, k); ctx.fill(); ctx.restore();
    path(rim); ctx.strokeStyle = LINE; ctx.lineWidth = st.lw * 0.7; ctx.stroke();
  }
  const ring = (n, fn) => { const pts = []; for (let i = 0; i < n; i++) pts.push(fn(TAU * i / n)); return pts; };

  // One convex sector piece [a0, a1] shifted by (ox, oz).
  // e0 / e1: kind of each end: 'cut' (real cut, drawn with cut progress) or 'seam' (internal, invisible)
  function drawPiece(a0, a1, ox, oz, topHoles, sideHoles, e0, e1) {
    // Flush neighbours (internal seams, and uncut wedge ends) overlap by a hair so anti-aliasing never shows a seam line.
    const EPS = 0.012, flush = 1 - clamp(st.cut / 0.2, 0, 1);
    const x0 = e0 === 'seam' ? EPS : EPS * flush, x1 = e1 === 'seam' ? EPS : EPS * flush;
    const b0 = a0 - x0, b1 = a1 + x1;
    const n = Math.max(8, Math.round(SEG * (b1 - b0) / TAU));
    const ang = (i) => b0 + (b1 - b0) * i / n;
    const P = (a, y, r = R) => proj(Math.cos(a) * r + ox, y, Math.sin(a) * r + oz);
    const M = (a, y, r = R) => [Math.cos(a) * r + ox, y, Math.sin(a) * r + oz];
    const Cn = (y) => proj(ox, y, oz);
    const items = [];
    const cutA = clamp((st.cut - 0.85) / 0.15, 0, 1);  // full cut-face outlines only once the knife is through
    const endAlpha = (kind) => (kind === 'cut' ? cutA : 0);

    // side band: contiguous front-facing runs
    const vis = [];
    for (let i = 0; i < n; i++) { const m = (ang(i) + ang(i + 1)) / 2; vis.push(facingAt([Math.cos(m), 0, Math.sin(m)], M(m, 0)) > 0); }
    for (let i = 0; i < n;) {
      if (!vis[i]) { i++; continue; }
      let j = i; while (j < n && vis[j]) j++;
      const top = [], bot = [];
      for (let k = i; k <= j; k++) { top.push(P(ang(k), H / 2)); bot.push(P(ang(k), -H / 2)); }
      const from = i, to = j;
      items.push({ z: (top[0][2] + top[top.length - 1][2]) / 2, draw: () => {
        const shape = top.concat(bot.slice().reverse());
        const xa = top[0][0], xb = top[top.length - 1][0];
        let fill = rgb(COL.side, shade(Math.cos(ang((from + to) / 2)), 0, Math.sin(ang((from + to) / 2))));
        if (Math.abs(xb - xa) > 1) {
          fill = ctx.createLinearGradient(xa, 0, xb, 0);
          const stops = 16;
          for (let s = 0; s <= stops; s++) {
            const a = ang(from + (to - from) * s / stops);
            const x = P(a, 0)[0];
            fill.addColorStop(clamp((x - xa) / (xb - xa), 0, 1), rgb(COL.side, shade(Math.cos(a), 0, Math.sin(a))));
          }
        }
        path(shape); ctx.fillStyle = fill; ctx.fill();
        const g = ctx.createLinearGradient(0, gY0, 0, gY1);   // world-anchored shading: no seams between pieces
        g.addColorStop(0, 'rgba(60,30,0,0)'); g.addColorStop(1, 'rgba(60,30,0,0.22)');
        ctx.fillStyle = g; ctx.fill();
        stroke(bot);
        // vertical edges: silhouette edges always; piece ends follow the knife
        const startEnd = from === 0 ? e0 : null, endEnd = to === n ? e1 : null;
        const edge = (tp, bp, kind) => {
          if (!kind) return stroke([tp, bp]);
          const f = kind === 'cut' ? clamp((st.cut - 0.55) / 0.3, 0, 1) : 0;   // knife runs down the rim
          if (f > 0) stroke([tp, lerpP(tp, bp, f)]);
        };
        edge(top[0], bot[0], startEnd); edge(top[top.length - 1], bot[bot.length - 1], endEnd);
      } });
      i = j;
    }
    // side holes (clipped to the band they sit in, culled only when exactly edge-on)
    for (const hd of sideHoles) {
      if (hd.t < a0 + hd.s + 0.05 || hd.t > a1 - hd.s - 0.05) continue;
      if (facingAt([Math.cos(hd.t), 0, Math.sin(hd.t)], M(hd.t, hd.y)) <= 0) continue;
      const k = shade(Math.cos(hd.t), 0, Math.sin(hd.t));
      const rim = ring(28, (u) => P(hd.t + hd.s * Math.cos(u), hd.y + hd.s * Math.sin(u)));
      const floor = ring(28, (u) => P(hd.t + hd.s * 0.84 * Math.cos(u), hd.y + hd.s * 0.84 * Math.sin(u), R - DEPTH));
      // clip to the visible part of the band so a hole near the silhouette never sticks out
      items.push({ z: P(hd.t, hd.y)[2] + 0.03, draw: () => {
        ctx.save();
        const band = [];
        const lo = hd.t - hd.s * 1.4, hi = hd.t + hd.s * 1.4;
        for (let s = 0; s <= 24; s++) { const a = lo + (hi - lo) * s / 24; if (facingAt([Math.cos(a), 0, Math.sin(a)], M(a, 0)) > 0) band.push(a); }
        if (band.length >= 2) {
          const tp = band.map((a) => P(a, H / 2)), bp = band.map((a) => P(a, -H / 2)).reverse();
          path(tp.concat(bp)); ctx.clip();
        }
        hole(rim, floor, k);
        ctx.restore();
      } });
    }
    // cut faces (only at 'cut' ends; internal seams are never drawn)
    const ends = [{ a: a0, kind: e0, n: [Math.sin(a0), 0, -Math.cos(a0)] }, { a: a1, kind: e1, n: [-Math.sin(a1), 0, Math.cos(a1)] }];
    for (const cut of ends) {
      if (cut.kind !== 'cut') continue;
      const mid = M(cut.a, 0, 0.5);
      if (facingAt(cut.n, mid) <= 0) continue;
      const k = shade(cut.n[0], cut.n[1], cut.n[2]);
      const q = [Cn(H / 2), P(cut.a, H / 2), P(cut.a, -H / 2), Cn(-H / 2)];
      const ux = Math.cos(cut.a), uz = Math.sin(cut.a);
      const on = (rr, y, d) => proj(ux * rr + ox - cut.n[0] * d, y, uz * rr + oz - cut.n[2] * d);
      const holes = CUT_HOLES.map((hd) => [
        ring(24, (u) => on(hd.rr + hd.s * Math.cos(u), hd.y + hd.s * Math.sin(u), 0)),
        ring(24, (u) => on(hd.rr + hd.s * 0.84 * Math.cos(u), hd.y + hd.s * 0.84 * Math.sin(u), DEPTH)),
      ]);
      items.push({ z: (q[0][2] + q[2][2]) / 2 - 0.02, draw: () => {
        path(q); ctx.fillStyle = rgb(COL.cut, k); ctx.fill();
        const g = ctx.createLinearGradient(0, gY0, 0, gY1);
        g.addColorStop(0, 'rgba(90,50,0,0)'); g.addColorStop(1, 'rgba(90,50,0,0.16)');
        ctx.fillStyle = g; ctx.fill();
        ctx.save(); path(q); ctx.clip();
        holes.forEach(([rim, floor]) => hole(rim, floor, k));
        ctx.restore();
        stroke([q[0], q[1], q[2], q[3], q[0]], 1, cutA);
      } });
    }
    items.sort((p, q) => p.z - q.z).forEach((it) => it.draw());

    // top face
    const rim = [];
    for (let i = 0; i <= n; i++) rim.push(P(ang(i), H / 2));
    const c0 = Cn(H / 2);
    path([c0].concat(rim)); ctx.fillStyle = gTop; ctx.fill();
    ctx.strokeStyle = gTop; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save(); path([c0].concat(rim)); ctx.clip();
    const kT = shade(0, 1, 0);
    for (const hd of topHoles) {
      const hx = Math.cos(hd.t) * hd.r + ox, hz = Math.sin(hd.t) * hd.r + oz;
      hole(ring(28, (u) => proj(hx + hd.s * Math.cos(u), H / 2, hz + hd.s * Math.sin(u))),
        ring(28, (u) => proj(hx + hd.s * 0.84 * Math.cos(u), H / 2 - DEPTH, hz + hd.s * 0.84 * Math.sin(u))), kT);
    }
    ctx.restore();
    stroke(rim);
    // radial top edges: the knife draws them from the rim to the centre
    const kf = clamp(st.cut / 0.55, 0, 1);
    const r0 = P(a0, H / 2), r1 = P(a1, H / 2);
    if (e0 === 'cut' && kf > 0) stroke([r0, lerpP(r0, c0, kf)]);
    if (e1 === 'cut' && kf > 0) stroke([r1, lerpP(r1, c0, kf)]);
  }

  function draw(s) {
    Object.assign(st, s);
    const w = canvas.width, h = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    sinY = Math.sin(st.yaw); cosY = Math.cos(st.yaw); sinP = Math.sin(st.pitch); cosP = Math.cos(st.pitch);
    scale = w * 0.3 * st.zoom;
    cx = w / 2; cy = h * 0.5;
    // keep the whole (wheel + slid wedge) group centred: shift by half the wedge offset in screen space
    const ox = Math.cos(WEDGE_AT) * st.wedge, oz = Math.sin(WEDGE_AT) * st.wedge;
    const mid = proj(ox * 0.5, 0, oz * 0.5), o = proj(0, 0, 0);
    cx -= mid[0] - o[0]; cy -= mid[1] - o[1];
    st.lw = Math.max(1.6, w * 0.0046);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    // world-anchored gradients
    // light is fixed relative to the camera: gradient over the screen bbox of the whole wheel's top
    let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
    for (let i = 0; i < 48; i++) { const a = TAU * i / 48; const q = proj(Math.cos(a) * R, H / 2, Math.sin(a) * R); bx0 = Math.min(bx0, q[0]); bx1 = Math.max(bx1, q[0]); by0 = Math.min(by0, q[1]); by1 = Math.max(by1, q[1]); }
    gTop = ctx.createLinearGradient(bx0, by0, bx1, by1);
    const kT = shade(0, 1, 0);
    gTop.addColorStop(0, rgb(COL.top, kT * 1.07)); gTop.addColorStop(1, rgb(COL.top, kT * 0.9));
    gY0 = proj(0, H / 2, 0)[1] - scale * 0.6; gY1 = proj(0, -H / 2, 0)[1] + scale * 0.6;

    // soft glow
    const gc = proj(ox * 0.4, -H / 2, oz * 0.4);
    ctx.save(); ctx.translate(gc[0], gc[1]); ctx.scale(1, Math.max(0.2, sinP));
    const glow = ctx.createRadialGradient(0, 0, scale * 0.5, 0, 0, scale * 1.7);
    glow.addColorStop(0, 'rgba(209,175,100,0.2)'); glow.addColorStop(1, 'rgba(209,175,100,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, scale * 1.7, 0, TAU); ctx.fill(); ctx.restore();

    const inA = (t) => norm(t, A1) < C, holesA = TOP_HOLES.filter((h) => inA(h.t)), holesB = TOP_HOLES.filter((h) => !inA(h.t));
    const sideA = SIDE_HOLES.map((h) => ({ ...h, t: norm(h.t, A1) })).filter((h) => h.t < C);
    const sideB = SIDE_HOLES.map((h) => ({ ...h, t: norm(h.t, C) })).filter((h) => h.t < A0 + TAU);
    const pieces = {
      A: () => drawPiece(A1, C, 0, 0, holesA, sideA, 'cut', 'seam'),
      B: () => drawPiece(C, A0 + TAU, 0, 0, holesB, sideB, 'seam', 'cut'),
      W: () => drawPiece(A0, A1, ox, oz, WEDGE_TOP_HOLES, WEDGE_SIDE_HOLES, 'cut', 'cut'),
    };
    // separating planes through the axis; the piece on the eye's side is drawn later
    const e = eye();
    const side = (a) => Math.sin(a) * e[0] - Math.cos(a) * e[2];   // n=(sin a,0,-cos a)
    // plane A1 separates W (positive side? check by sector midpoint) and A
    const sideOf = (a, mid) => Math.sign(Math.sin(a) * Math.cos(mid) - Math.cos(a) * Math.sin(mid));
    const later = (plane, X, midX, Y, midY) => {   // returns which of X/Y is closer to the eye
      const se = Math.sign(side(plane));
      return se === sideOf(plane, midX) ? X : (se === sideOf(plane, midY) ? Y : null);
    };
    const mW = WEDGE_AT, mA = A1 + S / 2, mB = C + S / 2;
    const rel = [
      [later(A1, 'W', mW, 'A', mA), 'W', 'A'],
      [later(A0, 'W', mW, 'B', mB), 'W', 'B'],
      [later(C, 'A', mA, 'B', mB), 'A', 'B'],
    ];
    // topological order: a piece is drawn after every piece it is closer than
    const order = ['A', 'B', 'W'].sort((p, q) => {
      for (const [front, x, y] of rel) {
        if ((x === p && y === q) || (x === q && y === p)) { if (front === p) return 1; if (front === q) return -1; }
      }
      return 0;
    });
    // sort() with a pairwise comparator over 3 items can be inconsistent; resolve explicitly
    const closer = (p, q) => rel.some(([f, x, y]) => f === p && (x === q || y === q));
    const ord = ['A', 'B', 'W'];
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((ix) => ix.map((i) => ord[i]));
    const ok = perms.find((pm) => pm.every((p, i) => pm.slice(0, i).every((q) => !closer(q, p))));
    (ok || order).forEach((k) => pieces[k]());
  }
  return { draw };
}
