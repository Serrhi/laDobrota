// La Dobrota — němá smyčka na pozadí (20 s, navazuje sama na sebe).
// Všechno je spočítané z čísla snímku a každý pohyb má periodu, která se do 600 snímků vejde celá.
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';

export const FPS = 30, FRAMES = 600;
const C = { bg: '#060504', gold: '#D1AF64', goldHi: '#E6CB85', ivory: '#F5EFE0', muted: '#C9BFAA' };
const SERIF = 'Cormorant Garamond', SANS = 'Manrope';
const TAU = Math.PI * 2;
const clamp = (v) => Math.min(1, Math.max(0, v));
const out3 = (t) => 1 - Math.pow(1 - clamp(t), 3);
const in3 = (t) => Math.pow(clamp(t), 3);

const useFonts = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const L = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2122', X = 'U+0100-024F,U+1E00-1EFF,U+20A0-20AB';
    const faces = [
      [SERIF, 'cormorant-garamond-latin', 'normal', '300 700', L], [SERIF, 'cormorant-garamond-latin-ext', 'normal', '300 700', X],
      [SERIF, 'cormorant-garamond-italic-latin', 'italic', '300 700', L], [SERIF, 'cormorant-garamond-italic-latin-ext', 'italic', '300 700', X],
      [SANS, 'manrope-latin', 'normal', '200 800', L], [SANS, 'manrope-latin-ext', 'normal', '200 800', X],
    ].map(([fam, file, style, weight, unicodeRange]) => new FontFace(fam, `url(${staticFile(`fonts/${file}.woff2`)}) format('woff2')`, { style, weight, unicodeRange }));
    Promise.all(faces.map((f) => f.load())).then((ff) => { ff.forEach((f) => document.fonts.add(f)); continueRender(h); });
  }, [h]);
};

// zlatý prach: pevně dané částice, každá za smyčku vystoupá právě o jednu výšku plátna
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const DUST = Array.from({ length: 34 }, (_, i) => ({ x: rnd(i, 1), y: rnd(i, 2), s: 2 + rnd(i, 3) * 5, a: 0.1 + rnd(i, 4) * 0.28, sway: 1 + Math.floor(rnd(i, 5) * 3), ph: rnd(i, 6), tw: 2 + Math.floor(rnd(i, 7) * 4) }));

const LINES = [
  [['15 sýrů z ', 0], ['9 zemí', 1], [' Evropy', 0]],
  [['Kravské, ovčí ', 0], ['i kozí', 1]],
  [['A k tomu ', 0], ['tři medy', 1]],
  [['Jaký sýr ', 0], ['jsi ty?', 1]],
];
const SLOT = FRAMES / LINES.length;       // 150 snímků na řádek

export const Loop = () => {
  useFonts();
  const f = useCurrentFrame();
  const u = f / FRAMES;                    // 0..1 přes celou smyčku
  const glow = 1 + 0.06 * Math.sin(TAU * u * 2);
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: 'hidden' }}>
      {/* teplá záře za sýrem a jemná vinětace */}
      <div style={{ position: 'absolute', left: 800, top: 130, width: 1080, height: 860, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(209,175,100,0.26), rgba(209,175,100,0.07) 55%, rgba(209,175,100,0) 74%)', transform: `scale(${glow})` }} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(120% 90% at 62% 52%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)' }} />
      {DUST.map((p, i) => {
        const y = ((p.y - u) % 1 + 1) % 1;
        const x = p.x + 0.012 * Math.sin(TAU * (u * p.sway + p.ph));
        const fade = Math.sin(Math.PI * y);                                    // u okrajů zmizí
        const tw = 0.6 + 0.4 * Math.sin(TAU * (u * p.tw + p.ph));
        return <div key={i} style={{ position: 'absolute', left: x * 1920, top: y * 1080, width: p.s, height: p.s, borderRadius: '50%', background: C.goldHi, opacity: p.a * fade * tw, filter: p.s > 5 ? 'blur(1.5px)' : 'none' }} />;
      })}

      {/* 3D bochník: 600 snímků = jedna otáčka */}
      <Img src={staticFile(`cheese/c${String(f % FRAMES).padStart(4, '0')}.png`)} style={{ position: 'absolute', left: 742, top: 96, width: 1184, height: 888, maxWidth: 'none' }} />

      {/* včelka krouží kolem sýra */}
      <Img src={staticFile('img/bee.png')} style={{ position: 'absolute', left: 1560 + 46 * Math.sin(TAU * u * 2), top: 196 + 26 * Math.sin(TAU * (u * 3 + 0.2)), width: 92, transform: `rotate(${-8 + 7 * Math.sin(TAU * (u * 2 + 0.25))}deg)`, maxWidth: 'none' }} />
      <Img src={staticFile('img/bee.png')} style={{ position: 'absolute', left: 868 + 30 * Math.sin(TAU * (u * 3 + 0.5)), top: 792 + 22 * Math.sin(TAU * (u * 2 + 0.6)), width: 64, transform: `scaleX(-1) rotate(${-6 + 8 * Math.sin(TAU * (u * 3 + 0.1))}deg)`, opacity: 0.9, maxWidth: 'none' }} />

      {/* levý sloupec: značka, heslo, střídající se řádek */}
      <div style={{ position: 'absolute', left: 150, top: 236, width: 720 }}>
        <Img src={staticFile('img/wordmark.png')} style={{ width: 620, display: 'block', maxWidth: 'none' }} />
        <div style={{ width: 120, height: 2, background: C.gold, marginTop: 54 }} />
        <div style={{ fontFamily: SERIF, fontWeight: 300, fontSize: 104, lineHeight: 1.02, color: C.ivory, marginTop: 40, letterSpacing: '-0.01em' }}>
          Dobrota,<br />která <span style={{ fontStyle: 'italic', color: C.gold }}>zraje.</span>
        </div>
        <div style={{ position: 'relative', height: 84, marginTop: 58, overflow: 'hidden' }}>
          {LINES.map((line, i) => {
            const t = f - i * SLOT;                                 // snímek uvnitř vlastního okna
            if (t < 0 || t >= SLOT) return null;
            const enter = out3(t / 22), leave = in3((t - (SLOT - 20)) / 20);
            const y = (1 - enter) * 84 - leave * 84;
            return (
              <div key={i} style={{ position: 'absolute', left: 0, top: 0, transform: `translateY(${y}px)`, opacity: Math.min(enter, 1 - leave), fontFamily: SERIF, fontWeight: 400, fontSize: 60, lineHeight: '84px', color: C.ivory, whiteSpace: 'nowrap', fontVariantNumeric: 'lining-nums' }}>
                {line.map(([txt, em], k) => <span key={k} style={em ? { fontStyle: 'italic', color: C.gold } : null}>{txt}</span>)}
              </div>
            );
          })}
        </div>
        {/* tečky ukazují, který řádek právě běží */}
        <div style={{ display: 'flex', gap: 12, marginTop: 26 }}>
          {LINES.map((_, i) => { const on = Math.floor(f / SLOT) === i; const p = on ? (f % SLOT) / SLOT : 0;
            return <div key={i} style={{ width: 56, height: 3, borderRadius: 2, background: 'rgba(209,175,100,0.22)', overflow: 'hidden' }}><div style={{ width: `${p * 100}%`, height: '100%', background: C.gold }} /></div>; })}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 150, bottom: 74, fontFamily: SANS, fontWeight: 600, fontSize: 21, letterSpacing: '0.3em', color: C.muted, textTransform: 'uppercase' }}>
        ladobrota.pages.dev <span style={{ color: C.gold, margin: '0 14px' }}>·</span> @fif_ladobrota
      </div>
    </AbsoluteFill>
  );
};
