import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { CHEESES, COUNTRIES, MILK, cheeseCount, cheesesFrom } from './data.js';
import MAP from './map.json';
import { CHEESE, CHEESE_AT, FPS, OV, Q, S, S2T, S6B_AT, TOTAL, VO_AT, s6Word, wordAt } from './timeline.js';

// ---------- palette & fonts ----------
const C = { bg: '#060504', panel: '#15110B', gold: '#D1AF64', goldHi: '#E6CB85', ivory: '#F5EFE0', muted: '#C9BFAA', line: 'rgba(209,175,100,0.28)' };
const SERIF = "'Cormorant Garamond', serif";
const SANS = "'Manrope', sans-serif";
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const LATEXT = 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF';
if (typeof document !== 'undefined' && !window.__ldFonts) {
  window.__ldFonts = true;
  const h = delayRender('fonts');
  const faces = [
    ['Cormorant Garamond', 'cormorant-garamond-latin', 'normal', '300 700', LATIN],
    ['Cormorant Garamond', 'cormorant-garamond-latin-ext', 'normal', '300 700', LATEXT],
    ['Cormorant Garamond', 'cormorant-garamond-italic-latin', 'italic', '300 700', LATIN],
    ['Cormorant Garamond', 'cormorant-garamond-italic-latin-ext', 'italic', '300 700', LATEXT],
    ['Manrope', 'manrope-latin', 'normal', '400 800', LATIN],
    ['Manrope', 'manrope-latin-ext', 'normal', '400 800', LATEXT],
  ].map(([fam, file, style, weight, unicodeRange]) => new FontFace(fam, `url(${staticFile(`fonts/${file}.woff2`)}) format('woff2')`, { style, weight, unicodeRange }));
  Promise.all(faces.map((f) => f.load().then(() => document.fonts.add(f)))).then(() => continueRender(h)).catch((e) => { console.error(e); continueRender(h); });
}

// ---------- math ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lin = (a, b, t) => clamp((t - a) / (b - a), 0, 1);
const eOut = (x) => 1 - Math.pow(1 - x, 3);
const eInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eBack = (x) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const wipeEase = Easing.bezier(0.65, 0, 0.35, 1);
const useT = () => useCurrentFrame() / FPS;
const F = (s) => Math.round(s * FPS);

// ---------- photos (native size + product bbox, measured from the files) ----------
const PH = {
  'camembert': { src: 'img/hires/camembert.jpg', w: 1512, h: 1512, bb: [73, 415, 1390, 1091] },
  'emental': { src: 'img/hires/emental.png', w: 1240, h: 1268, bb: [236, 225, 1030, 1147] },
  'manchego-dop': { src: 'img/hires/manchego-dop.png', w: 1536, h: 1024, bb: [406, 207, 1223, 823] },
  'raclette': { src: 'img/hires/raclette.jpg', w: 1536, h: 1024, bb: [359, 259, 1189, 743] },
  'ovci-farmarsky-syr': { src: 'img/hires/ovci-farmarsky-syr.png', w: 1024, h: 1536, bb: [81, 450, 983, 1041] },
  'gouda': { src: 'img/thumbs/gouda.jpg', w: 640, h: 480, bb: [87, 56, 554, 407] },
  'irsky-cheddar': { src: 'img/thumbs/irsky-cheddar.jpg', w: 640, h: 480, bb: [144, 57, 498, 384] },
  'karamelovy-syr-brunost': { src: 'img/thumbs/karamelovy-syr-brunost.jpg', w: 640, h: 480, bb: [76, 69, 566, 412] },
  'pecorino-s-pistaciemi': { src: 'img/thumbs/pecorino-s-pistaciemi.jpg', w: 640, h: 480, bb: [216, 57, 427, 423] },
};
// Product photo on an ivory tile (multiply), framed on the product and never shown above 100 % of native pixels.
const Photo = ({ id, w, h, fill = 0.82, kb = 1, dx = 0, dy = 0, radius = 24, style }) => {
  const p = PH[id];
  const bw = p.bb[2] - p.bb[0], bh = p.bb[3] - p.bb[1];
  const s = Math.min((w * fill) / bw, (h * fill) / bh, 1 / kb) * kb;
  const cx = (p.bb[0] + p.bb[2]) / 2, cy = (p.bb[1] + p.bb[3]) / 2;
  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: radius, overflow: 'hidden', background: C.ivory, ...style }}>
      <Img src={staticFile(p.src)} style={{ position: 'absolute', width: p.w * s, height: p.h * s, left: w / 2 - cx * s + dx, top: h / 2 - cy * s + dy, mixBlendMode: 'multiply', maxWidth: 'none' }} />
    </div>
  );
};

// ---------- typography helpers ----------
const Line = ({ t, at, dur = 0.8, children, style }) => {
  const p = eOut(lin(at, at + dur, t));
  return (
    <div style={{ overflow: 'hidden', padding: '0.06em 0.12em 0.24em', margin: '-0.06em -0.12em -0.24em', ...style }}>
      <div style={{ transform: `translateY(${(1 - p) * 115}%)`, visibility: p > 0 ? 'visible' : 'hidden' }}>{children}</div>
    </div>
  );
};
const Words = ({ t, at, text, stagger = 0.045, dur = 0.55, style }) => (
  <div style={style}>
    {text.split(' ').map((w, i) => {
      const p = eOut(lin(at + i * stagger, at + i * stagger + dur, t));
      return <span key={i} style={{ display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * 0.45}em)`, marginRight: '0.26em' }}>{w}</span>;
    })}
  </div>
);
const Eyebrow = ({ children, style }) => (
  <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: '0.32em', textTransform: 'uppercase', color: C.gold, ...style }}>{children}</div>
);
const Em = ({ children }) => <em style={{ fontStyle: 'italic', color: C.gold }}>{children}</em>;
const Rule = ({ t, at, width = 140, style }) => (
  <div style={{ height: 2, width: width * eInOut(lin(at, at + 0.7, t)), background: C.gold, ...style }} />
);

// ---------- scene shell with the cheese-hole wipe ----------
const BG = `radial-gradient(ellipse 75% 65% at 50% 52%, #17120B 0%, ${C.bg} 72%)`;
const Scene = ({ wipe, children }) => {
  const t = useT();
  let clip, ring = null;
  if (wipe) {
    const p = wipeEase(lin(0, OV, t));
    const r = p * 2350;
    if (p < 1) {
      clip = `circle(${r}px at ${wipe.x}px ${wipe.y}px)`;
      ring = <div style={{ position: 'absolute', left: wipe.x - r, top: wipe.y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `3px solid ${C.goldHi}`, opacity: 1 - p * p }} />;
    }
  }
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: clip, background: BG, overflow: 'hidden' }}>{children}</AbsoluteFill>
      {ring}
    </AbsoluteFill>
  );
};

// ---------- logo (PNG split into layers that assemble) ----------
const LOGO = staticFile('img/logo-full.png');
const Logo = ({ t, at = 0, width = 640, speed = 1, style }) => {
  const T = (x) => at + x / speed;
  const h = (width * 947) / 900;
  const sweep = -30 + 390 * eInOut(lin(T(0), T(1.7), t));
  const cheeseMask = `conic-gradient(from 200deg at 50% 36%, #000 ${sweep - 30}deg, transparent ${sweep}deg)`;
  const pW = eOut(lin(T(1.15), T(1.95), t));
  const pS = eOut(lin(T(1.6), T(2.3), t));
  const b1 = eOut(lin(T(1.9), T(2.9), t)), b2 = eOut(lin(T(2.2), T(3.2), t));
  const bob = (ph) => Math.sin((t - at) * 2.4 + ph) * 3;
  const layer = (clip, inner, extra = {}) => (
    <div style={{ position: 'absolute', inset: 0, clipPath: clip, ...extra }}>
      <Img src={LOGO} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', clipPath: clip, ...inner }} />
    </div>
  );
  return (
    <div style={{ position: 'relative', width, height: h, ...style }}>
      {layer('polygon(0 0, 100% 0, 100% 72.8%, 17% 72.8%, 17% 57.5%, 0 57.5%)', { WebkitMaskImage: cheeseMask, maskImage: cheeseMask })}
      {layer('polygon(0 57.5%, 17% 57.5%, 17% 72.8%, 0 72.8%)', { opacity: b1, transform: `translate(${(1 - b1) * -60}px, ${(1 - b1) * 30 + bob(0)}px)` })}
      {layer('inset(72.8% 0 13.6% 0)', { transform: `translateY(${(1 - pW) * 14}%)` })}
      {layer('inset(88.6% 26% 0 27%)', { transform: `translateY(${(1 - pS) * 11.4}%)` })}
      {layer('inset(85.4% 8% 0 75%)', { opacity: b2, transform: `translate(${(1 - b2) * 60}px, ${(1 - b2) * -30 + bob(1.7)}px)` })}
    </div>
  );
};

// =====================================================================
// S1 — logo
const S1 = () => {
  const t = useT();
  const glow = eOut(lin(0.1, 2.2, t));
  const most = lin(3.2, 4.0, t);
  return (
    <Scene>
      <div style={{ position: 'absolute', left: 960 - 700, top: 470 - 500, width: 1400, height: 1000, opacity: glow, background: 'radial-gradient(closest-side, rgba(209,175,100,0.16), rgba(209,175,100,0))' }} />
      <Logo t={t} at={0.15} width={640} style={{ position: 'absolute', left: 960 - 320, top: 150, transform: `scale(${0.96 + 0.04 * eOut(lin(0, 4.8, t))})` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 870, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26 }}>
        <div style={{ height: 1.5, width: 120 * eInOut(most), background: C.gold }} />
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: '0.5em', marginRight: '-0.5em', color: C.gold, opacity: eOut(lin(3.4, 4.0, t)) }}>MOST</div>
        <div style={{ height: 1.5, width: 120 * eInOut(most), background: C.gold }} />
      </div>
    </Scene>
  );
};

// S2 — 3D cheese hero (three.js image sequence; placeholder until the frames exist)
const CheeseLayer = ({ t }) => {
  const appear = eOut(lin(0, 0.6, t));
  const glow = (
    <div style={{ position: 'absolute', left: 760, top: 140, width: 1120, height: 840, background: 'radial-gradient(closest-side, rgba(209,175,100,0.17), rgba(209,175,100,0))', opacity: appear }} />
  );
  if (!CHEESE.count) {
    // placeholder: neutral gold ring, only for timing previews
    return (
      <>
        {glow}
        <div style={{ position: 'absolute', left: 1320 - 300, top: 560 - 200, width: 600, height: 400, borderRadius: '50%', border: `2px dashed ${C.line}`, opacity: appear }} />
      </>
    );
  }
  const i = clamp(Math.round((t - CHEESE_AT) * FPS), 0, CHEESE.count - 1);
  return (
    <>
      {glow}
      <Img src={staticFile(`cheese/cheese_${String(i).padStart(4, '0')}.png`)} style={{ position: 'absolute', left: 760, top: 140, width: 1120, height: 840, opacity: appear }} />
    </>
  );
};
const S2 = () => {
  const t = useT();
  return (
    <Scene wipe={{ x: 960, y: 420 }}>
      <CheeseLayer t={t} />
      <div style={{ position: 'absolute', left: 150, top: 330, width: 720 }}>
        <Line t={t} at={0.6} dur={0.7}><Eyebrow>Sýrárna · Most</Eyebrow></Line>
        <div style={{ fontFamily: SERIF, fontWeight: 300, fontSize: 150, lineHeight: 1.0, color: C.ivory, marginTop: 34 }}>
          <Line t={t} at={S2T.tag}>Dobrota,</Line>
          <Line t={t} at={S2T.tag + 0.4}>která <Em>zraje.</Em></Line>
        </div>
        <Rule t={t} at={S2T.tag + 1.05} width={180} style={{ marginTop: 40 }} />
      </div>
    </Scene>
  );
};

// S3 — introduction: rings + counters + milk
const Ring = ({ t, at, n, label, x }) => {
  const p = eOut(lin(at, at + 1.3, t));
  const show = eOut(lin(at - 0.1, at + 0.4, t));
  const R = 150, L = 2 * Math.PI * R;
  return (
    <div style={{ position: 'absolute', left: x - 200, top: 330, width: 400, height: 470, opacity: show, transform: `translateY(${(1 - show) * 30}px)` }}>
      <svg width={400} height={400} viewBox="0 0 400 400" style={{ position: 'absolute', left: 0, top: 0 }}>
        <circle cx={200} cy={200} r={R} fill="none" stroke={C.line} strokeWidth={2} />
        <circle cx={200} cy={200} r={R} fill="none" stroke={C.gold} strokeWidth={4} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} transform="rotate(-90 200 200)" />
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 108, textAlign: 'center', fontFamily: SERIF, fontWeight: 300, fontSize: 170, lineHeight: 1, color: C.goldHi, fontVariantNumeric: 'lining-nums tabular-nums' }}>{Math.round(n * p)}</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 420, textAlign: 'center', fontFamily: SANS, fontWeight: 500, fontSize: 34, color: C.ivory }}>{label}</div>
    </div>
  );
};
const S3 = () => {
  const t = useT();
  const v = (w, n = 0) => VO_AT.s3 + wordAt('s3', w, n);
  const milks = [['kravské', 'kravského'], ['ovčí', 'ovčího'], ['kozí', 'kozího']];
  return (
    <Scene wipe={{ x: 1340, y: 520 }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 96, textAlign: 'center' }}>
        <Line t={t} at={0.35} dur={0.6} style={{ display: 'inline-block' }}><Eyebrow>Kdo jsme</Eyebrow></Line>
        <div style={{ fontFamily: SERIF, fontWeight: 300, fontSize: 112, lineHeight: 1.05, color: C.ivory, marginTop: 22 }}>
          <Line t={t} at={0.55}>Studentská fiktivní <Em>firma</Em></Line>
        </div>
      </div>
      <Ring t={t} at={v('dvanáct')} n={12} label="studentů" x={500} />
      <Ring t={t} at={v('patnáct')} n={15} label="sýrů" x={960} />
      <Ring t={t} at={v('osmi')} n={8} label="evropských zemí" x={1420} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 900, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22 }}>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: '0.28em', textTransform: 'uppercase', color: C.gold, opacity: eOut(lin(v('Z', 1) - 0.1, v('Z', 1) + 0.5, t)), marginRight: 14 }}>3 druhy mléka</div>
        {milks.map(([lab, w]) => {
          const p = eOut(lin(v(w) - 0.05, v(w) + 0.45, t));
          return (
            <div key={lab} style={{ opacity: p, transform: `scale(${0.85 + 0.15 * eBack(p)})`, padding: '12px 30px', border: `1.5px solid ${C.gold}`, borderRadius: 999, fontFamily: SANS, fontWeight: 500, fontSize: 30, color: C.ivory, display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ width: 12, height: 12, borderRadius: 6, background: C.gold, display: 'inline-block' }} />{lab}
            </div>
          );
        })}
      </div>
    </Scene>
  );
};

// S4 — map of cheeses
const MOST = [474, 458];
const EVENTS = [
  { k: 'nl', w: 'Gouda', ids: ['gouda'] },
  { k: 'fr', w: 'Kamembér', ids: ['camembert', 'emental'] },
  { k: 'ch', w: 'Raklet', ids: ['raclette'] },
  { k: 'gb', w: 'Čedar', ids: ['irsky-cheddar'] },
  { k: 'no', w: 'Karamelový', ids: ['karamelovy-syr-brunost'] },
  { k: 'it', w: 'Pekoríno', ids: ['pecorino-s-pistaciemi'] },
  { k: 'es', w: 'Mančego', ids: ['manchego-dop'] },
  { k: 'cz', w: 'ovčí', ids: ['ovci-farmarsky-syr'] },
].map((e) => ({ ...e, at: VO_AT.s4 + wordAt('s4', e.w) - 0.12 }));
const cheese = (id) => CHEESES.find((c) => c.id === id);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pt = (k) => [COUNTRIES[k].x * 8, COUNTRIES[k].y * 7.8];
const route = (k) => {
  const [x0, y0] = pt(k), [x1, y1] = MOST;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  let nx = -dy / len, ny = dx / len; if (ny > 0) { nx = -nx; ny = -ny; }   // bulge upwards
  const c = [mx + nx * len * 0.22, my + ny * len * 0.22];
  return { d: `M${x0},${y0} Q${c[0]},${c[1]} ${x1},${y1}`, at: (u) => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * c[0] + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * c[1] + u * u * y1] };
};
const S4 = () => {
  const t = useT();
  const cur = EVENTS.reduce((acc, e, i) => (t >= e.at ? i : acc), -1);
  const push = 1 + 0.05 * eInOut(lin(0, 18, t));
  const finale = EVENTS[7].at;
  return (
    <Scene wipe={{ x: 530, y: 540 }}>
      {/* map panel */}
      <div style={{ position: 'absolute', left: 80, top: 90, width: 900, height: 900, borderRadius: 36, overflow: 'hidden', border: `1px solid ${C.line}`, background: 'radial-gradient(ellipse at 45% 55%, #15110B, #0B0906 75%)' }}>
        <svg viewBox="0 0 800 780" width={880} height={858} style={{ position: 'absolute', left: 10, top: 20, overflow: 'visible', transform: `scale(${push})`, transformOrigin: '52% 55%' }}>
          <path d={MAP.land} fill="#1E1810" stroke={C.bg} strokeWidth={1} opacity={eOut(lin(0, 0.9, t))} />
          {Object.entries(MAP.countries).map(([k, d]) => {
            const i = EVENTS.findIndex((e) => e.k === k);
            const e = EVENTS[i];
            const on = eOut(lin(e.at, e.at + 0.4, t));
            const next = i < 7 ? EVENTS[i + 1].at : 1e9;
            const act = on * (1 - 0.6 * eOut(lin(next, next + 0.5, t))) ;
            const fin = eOut(lin(finale + 0.6, finale + 1.4, t));
            const op = 0.1 + 0.9 * Math.max(act, on * 0.4 + fin * 0.25);
            return (
              <g key={k}>
                <path d={d} fill={C.gold} fillOpacity={op} stroke="none" />
                <path d={d} fill="none" stroke={C.goldHi} strokeWidth={1.2} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - eInOut(lin(0.25 + i * 0.06, 1.25 + i * 0.06, t))} opacity={0.75} />
              </g>
            );
          })}
          {/* routes to Most */}
          {EVENTS.filter((e) => e.k !== 'cz').map((e) => {
            const r = route(e.k);
            const p = eInOut(lin(e.at + 0.15, e.at + 1.05, t));
            const fin = eOut(lin(finale + 0.3, finale + 1.0, t));
            const [dx, dy] = r.at(p);
            return (
              <g key={e.k}>
                <path d={r.d} fill="none" stroke={C.goldHi} strokeWidth={2} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={0.55 + 0.45 * fin} />
                {p > 0 && p < 1 && <circle cx={dx} cy={dy} r={5} fill={C.ivory} />}
              </g>
            );
          })}
          {/* country dots */}
          {EVENTS.filter((e) => e.k !== 'cz').map((e) => {
            const [x, y] = pt(e.k);
            const p = eBack(lin(e.at, e.at + 0.45, t));
            const ring = lin(e.at, e.at + 1.1, t);
            return (
              <g key={e.k} transform={`translate(${x} ${y})`}>
                {ring > 0 && ring < 1 && <circle r={9 + 30 * eOut(ring)} fill="none" stroke={C.ivory} strokeWidth={2} opacity={0.7 * (1 - ring)} />}
                <circle r={Math.max(0, 8 * p)} fill={C.ivory} stroke={C.bg} strokeWidth={2} />
              </g>
            );
          })}
          {/* Most */}
          {(() => {
            const p = eBack(lin(0.6, 1.1, t));
            const f = lin(finale, finale + 1.4, t);
            return (
              <g transform={`translate(${MOST[0]} ${MOST[1]})`}>
                {f > 0 && f < 1 && <circle r={12 + 46 * eOut(f)} fill="none" stroke={C.goldHi} strokeWidth={2.5} opacity={1 - f} />}
                <circle r={Math.max(0, 11 * p)} fill={C.bg} stroke={C.goldHi} strokeWidth={3} />
                <circle r={Math.max(0, 4.5 * p)} fill={C.goldHi} />
                <text x={16} y={-14} fill={C.ivory} fontFamily="Manrope" fontWeight={700} fontSize={17} letterSpacing="0.08em" opacity={eOut(lin(0.8, 1.3, t))}>MOST</text>
              </g>
            );
          })()}
        </svg>
      </div>
      {/* right column */}
      <div style={{ position: 'absolute', left: 1060, top: 110, width: 780 }}>
        <Line t={t} at={0.2} dur={0.6}><Eyebrow>Mapa sýrů</Eyebrow></Line>
        <div style={{ fontFamily: SERIF, fontWeight: 300, fontSize: 96, lineHeight: 1.04, color: C.ivory, marginTop: 16 }}>
          <Line t={t} at={0.35}>Z osmi zemí <Em>Evropy</Em></Line>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 1060, top: 345, width: 800, height: 600 }}>
        {EVENTS.map((e, i) => {
          const next = i < 7 ? EVENTS[i + 1].at : 1e9;
          const out = eInOut(lin(next - 0.2, next + 0.15, t));
          if (t < e.at - 0.05 || out >= 1) return null;
          const n = cheesesFrom(e.k).length;
          return (
            <div key={e.k} style={{ position: 'absolute', inset: 0, opacity: 1 - out, transform: `translateY(${-out * 24}px)` }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 26 }}>
                <div style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 84, lineHeight: 1, color: C.ivory }}>
                  <Line t={t} at={e.at} dur={0.55}>{COUNTRIES[e.k].name}</Line>
                </div>
              </div>
              <div style={{ marginTop: 18, fontFamily: SANS, fontWeight: 600, fontSize: 22, letterSpacing: '0.24em', textTransform: 'uppercase', color: C.gold, opacity: eOut(lin(e.at + 0.15, e.at + 0.5, t)) }}>
                {cheeseCount(n)} · {String(i + 1).padStart(2, '0')} / 08
              </div>
              <div style={{ marginTop: 34, display: 'flex', flexDirection: 'column', gap: 18 }}>
                {e.ids.map((id, j) => {
                  const a = e.at + 0.12 + j * 0.9 * (e.k === 'fr' ? 1.0 : 0);
                  const at = e.k === 'fr' && j === 1 ? VO_AT.s4 + wordAt('s4', 'ementál') - 0.12 : a;
                  const p = eOut(lin(at, at + 0.5, t));
                  const c = cheese(id);
                  return (
                    <div key={id} style={{ opacity: p, transform: `translateX(${(1 - p) * 40}px)`, display: 'flex', alignItems: 'center', gap: 30, padding: 18, border: `1px solid ${C.line}`, borderRadius: 26, background: C.panel, width: 760 }}>
                      <Photo id={id} w={210} h={158} radius={16} fill={0.86} />
                      <div>
                        <div style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 48, lineHeight: 1.05, color: C.ivory }}>{c.short || c.name}</div>
                        <div style={{ marginTop: 12, fontFamily: SANS, fontWeight: 500, fontSize: 20, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.muted }}>{cap(MILK[c.milk].adj)} sýr</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {/* progress */}
      <div style={{ position: 'absolute', left: 1060, top: 960, display: 'flex', gap: 12 }}>
        {EVENTS.map((e, i) => (
          <div key={e.k} style={{ width: 58, height: 5, borderRadius: 3, background: 'rgba(209,175,100,0.22)', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${100 * eOut(lin(e.at, e.at + 0.5, t))}%`, background: i === cur ? C.goldHi : 'rgba(209,175,100,0.7)' }} />
          </div>
        ))}
      </div>
    </Scene>
  );
};

// S5 — quality
const QINFO = {
  'manchego-dop': { country: 'es' },
  'camembert': { country: 'fr' },
  'emental': { country: 'fr' },
};
const Slide = ({ t, s, i }) => {
  const c = cheese(s.id);
  const lt = t - s.start;
  const kb = 1 + 0.045 * lin(0, s.len + OV, lt);
  const tileIn = eOut(lin(0.05, 0.8, lt));
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {/* parallax rings */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <circle cx={540 - lt * 6} cy={540} r={470 + lt * 4} fill="none" stroke="rgba(209,175,100,0.12)" strokeWidth={1.5} />
        <circle cx={540 + lt * 3} cy={540} r={530 + lt * 2} fill="none" stroke="rgba(209,175,100,0.07)" strokeWidth={1.5} />
      </svg>
      <div style={{ position: 'absolute', left: 110, top: 150, transform: `translateX(${(1 - tileIn) * -30}px)`, boxShadow: '0 40px 90px rgba(0,0,0,0.55)', borderRadius: 36 }}>
        <Photo id={s.id} w={860} h={780} radius={36} fill={0.84} kb={kb} dx={-lt * 4} />
      </div>
      <div style={{ position: 'absolute', left: 1060, top: 250, width: 760 }}>
        <Line t={lt} at={0.25} dur={0.6}><Eyebrow>{cap(MILK[c.milk].adj)} sýr · {COUNTRIES[QINFO[s.id].country].name}</Eyebrow></Line>
        <div style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 112, lineHeight: 1.0, color: C.ivory, marginTop: 26 }}>
          <Line t={lt} at={0.35}>{c.short || c.name}</Line>
        </div>
        <Rule t={lt} at={0.7} width={130} style={{ marginTop: 40 }} />
        <Words t={lt} at={0.75} text={c.text} style={{ marginTop: 40, fontFamily: SANS, fontWeight: 400, fontSize: 38, lineHeight: 1.45, color: C.ivory }} />
        <div style={{ marginTop: 48, fontFamily: SANS, fontWeight: 600, fontSize: 20, letterSpacing: '0.24em', color: C.muted, opacity: eOut(lin(0.6, 1.1, lt)) }}>{String(i + 1).padStart(2, '0')} / 03</div>
      </div>
    </div>
  );
};
const S5 = () => {
  const t = useT();
  const introOut = eInOut(lin(Q.slides[0].start, Q.slides[0].start + OV, t));
  return (
    <Scene wipe={{ x: 960, y: 540 }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', opacity: 1 - introOut }}>
        <Line t={t} at={0.25} dur={0.6} style={{ display: 'inline-block' }}><Eyebrow>Kvalita</Eyebrow></Line>
        <div style={{ fontFamily: SERIF, fontWeight: 300, fontSize: 130, lineHeight: 1.05, color: C.ivory, marginTop: 30 }}>
          <Line t={t} at={0.4}>Každý sýr má svůj <Em>charakter.</Em></Line>
        </div>
      </div>
      {Q.slides.map((s, i) => {
        if (t < s.start) return null;
        const lt = t - s.start;
        const p = wipeEase(lin(0, OV, lt));
        const r = p * 2350;
        const clip = p < 1 ? `circle(${r}px at 540px 540px)` : undefined;
        return (
          <React.Fragment key={s.id}>
            <AbsoluteFill style={{ clipPath: clip, background: BG }}><Slide t={t} s={s} i={i} /></AbsoluteFill>
            {p < 1 && <div style={{ position: 'absolute', left: 540 - r, top: 540 - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `3px solid ${C.goldHi}`, opacity: 1 - p * p }} />}
          </React.Fragment>
        );
      })}
    </Scene>
  );
};

// S6 — end card
const S6 = () => {
  const t = useT();
  const v = s6Word;
  const tLogo = v('La') - 0.3;
  const exit = eInOut(lin(tLogo - 0.75, tLogo - 0.15, t));
  const end = lin(S.s6.len - 0.7, S.s6.len, t);
  return (
    <Scene wipe={{ x: 960, y: 540 }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', opacity: 1 - exit, transform: `translateY(${-exit * 40}px)` }}>
        <div style={{ fontFamily: SERIF, fontWeight: 300, fontSize: 118, lineHeight: 1.05, color: C.ivory }}>
          <Line t={t} at={0.25}>Zjistěte, jaký sýr <Em>jste vy.</Em></Line>
        </div>
        <Words t={t} at={0.9} text="Sýrový kvíz na ladobrota.pages.dev" style={{ marginTop: 34, fontFamily: SANS, fontWeight: 500, fontSize: 32, color: C.muted }} />
      </div>
      <Logo t={t} at={tLogo} speed={1.6} width={440} style={{ position: 'absolute', left: 960 - 220, top: 70 }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 600, textAlign: 'center', fontFamily: SERIF, fontWeight: 300, fontSize: 92, color: C.ivory }}>
        <Line t={t} at={v('Dobrota', 1) - 0.1} style={{ display: 'inline-block' }}>Dobrota, která <Em>zraje.</Em></Line>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 772, display: 'flex', justifyContent: 'center' }}>
        <Rule t={t} at={v('zraje') + 0.4} width={160} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 810, textAlign: 'center', fontFamily: SANS, fontWeight: 500, fontSize: 38, color: C.ivory, opacity: eOut(lin(v('zraje') + 0.5, v('zraje') + 1.1, t)) }}>
        ladobrota.pages.dev<span style={{ color: C.gold, margin: '0 26px' }}>·</span>@fif_ladobrota
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 900, textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 21, letterSpacing: '0.3em', textTransform: 'uppercase', color: C.muted, opacity: eOut(lin(v('zraje') + 0.8, v('zraje') + 1.4, t)) }}>
        Studentská fiktivní firma · Most
      </div>
      <AbsoluteFill style={{ background: C.bg, opacity: eInOut(end) }} />
    </Scene>
  );
};

// =====================================================================
const Seq = ({ s, children }) => <Sequence from={F(s.start)} durationInFrames={F(s.len)}>{children}</Sequence>;
const VOClip = ({ at, file }) => <Sequence from={F(at)} layout="none"><Audio src={staticFile(`vo/${file}`)} /></Sequence>;

export const Promo = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Seq s={S.s1}><S1 /></Seq>
    <Seq s={S.s2}><S2 /></Seq>
    <Seq s={S.s3}><S3 /></Seq>
    <Seq s={S.s4}><S4 /></Seq>
    <Seq s={S.s5}><S5 /></Seq>
    <Seq s={S.s6}><S6 /></Seq>
    <VOClip at={S.s1.start + VO_AT.s1} file="s1.mp3" />
    <VOClip at={S.s2.start + VO_AT.s2} file="s2.mp3" />
    <VOClip at={S.s3.start + VO_AT.s3} file="s3.mp3" />
    <VOClip at={S.s4.start + VO_AT.s4} file="s4.mp3" />
    <VOClip at={S.s5.start + Q.introVo} file="s5a.wav" />
    {Q.slides.map((s) => <VOClip key={s.id} at={S.s5.start + s.vo} file={`s5${s.clip}.wav`} />)}
    <VOClip at={S.s6.start + VO_AT.s6} file="s6a.wav" />
    <VOClip at={S.s6.start + S6B_AT} file="s6b.wav" />
  </AbsoluteFill>
);
export { TOTAL };
