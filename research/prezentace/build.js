// La Dobrota — prezentace „Proč vzít na veletrh právě nás“ (9 slidů, černá a zlatá).
// Animace a přechody doplní animate.py podle souboru anim.json, který tenhle skript zapíše.
const path = require('path');
const fs = require('fs');
const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const pi = require('react-icons/pi');
const { applyTheme } = require('/root/.claude/skills/synced/a393794e-709f-4f04-8532-e9a370fb6bca_bedb0bb8-ea99-4865-8dd7-9e6d491d5e61/pptx/scripts/apply_theme.js');

const IMG = path.join(__dirname, 'img');
const OUT = process.argv[2];

const THEME = {
  name: 'La Dobrota',
  headFontFace: 'Cambria',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '14100A', lt1: 'F5EFE0', dk2: '060504', lt2: 'C9BFAA',
    accent1: 'D1AF64', accent2: 'E6CB85', accent3: '15110B', accent4: '8A6A1E', accent5: '2A2114', accent6: 'B9AE98',
    hlink: 'D1AF64', folHlink: 'E6CB85',
  },
};
const BG = THEME.colors.dk2;

async function icon(Comp, hex) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: '#' + hex, size: 384 }));
  const buf = await sharp(Buffer.from(svg)).resize(384, 384, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return 'image/png;base64,' + buf.toString('base64');
}

(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';            // 13.33 x 7.5 in
  pres.title = 'La Dobrota – proč vzít na veletrh právě nás';
  pres.author = 'La Dobrota';
  pres.company = 'La Dobrota';
  pres.subject = 'Prezentace fiktivní firmy';
  pres.lang = 'cs-CZ';
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;
  const IVORY = C.background1, MUTED = C.background2, GOLD = C.accent1, PANEL = C.accent3;

  // Choreografie: každý objekt na slidu má svůj nástup. cue(efekt, [objekty], odstup do dalšího v ms)
  const CUES = {};
  let slideNo = 0, clock = 0;
  const cue = (fx, names, gap = 220) => { (CUES[slideNo] = CUES[slideNo] || []).push({ fx, names, at: clock }); clock += gap; };

  // ---------- rozvržení ----------
  const num = { x: 12.03, y: 6.92, w: 0.6, h: 0.3, fontSize: 10, color: MUTED, align: 'right' };
  pres.defineSlideMaster({
    title: 'UVOD', background: { color: BG },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 1.2, y: 5.25, w: 10.93, h: 0.95, align: 'center', valign: 'middle', fontSize: 40, color: IVORY, margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 1.2, y: 6.2, w: 10.93, h: 0.45, align: 'center', valign: 'middle', fontSize: 15, color: GOLD, charSpacing: 6, margin: 0 }, text: '' } },
    ],
  });
  pres.defineSlideMaster({
    title: 'OBSAH', background: { color: BG }, slideNumber: num,
    objects: [
      { text: { text: 'LA DOBROTA · SÝRÁRNA', options: { x: 0.7, y: 6.92, w: 5, h: 0.3, fontSize: 10, color: MUTED, charSpacing: 4, margin: 0 } } },
      { image: { path: path.join(IMG, 'mark-vcelky.png'), x: 11.58, y: 0.36, w: 1.05, h: 0.796 } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.7, y: 0.5, w: 10.8, h: 0.32, fontSize: 12, bold: true, color: GOLD, charSpacing: 6, valign: 'middle', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 0.88, w: 10.8, h: 0.95, align: 'left', fontSize: 38, color: IVORY, valign: 'middle', margin: 0 }, text: '' } },
    ],
  });
  pres.defineSlideMaster({
    title: 'ZAVER', background: { color: BG },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 1.0, y: 3.75, w: 11.33, h: 1.3, align: 'center', valign: 'middle', fontSize: 60, color: IVORY, margin: 0 }, text: '' } },
    ],
  });

  const T = (slide, text, o) => slide.addText(text, { isTextBox: true, margin: 0, color: IVORY, valign: 'top', ...o });
  const add = (masterName, sectionTitle) => { slideNo += 1; clock = 150; return pres.addSlide({ masterName, sectionTitle }); };
  // hlavička: nadtitulek se odkryje zleva, titulek vyjede, pod ním se natáhne zlatá linka
  const head = (slide, eyebrow, title) => {
    slide.addText(eyebrow, { placeholder: 'body', bullet: false });
    slide.addText(title, { placeholder: 'title' });
    slide.addShape(pres.ShapeType.rect, { x: 0.7, y: 1.98, w: 1.1, h: 0.025, fill: { color: GOLD }, line: { color: GOLD, width: 0 }, objectName: 'Linka pod titulkem' });
    cue('wipe', ['@body'], 150); cue('rise', ['@title'], 350); cue('wipe', ['Linka pod titulkem'], 350);
  };
  const hair = (slide, x, y, h, name) => { slide.addShape(pres.ShapeType.rect, { x, y, w: 0.012, h, fill: { color: C.accent4 }, line: { color: C.accent4, width: 0 }, objectName: name }); return name; };
  // ikona: tenká zlatá linka v tmavém kruhu se zlatým okrajem
  const disc = async (slide, Comp, x, y, d, name) => {
    slide.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: PANEL }, line: { color: GOLD, width: 1.25 }, objectName: name + ' – kruh' });
    slide.addImage({ data: await icon(Comp, THEME.colors.accent1), x: x + d * 0.22, y: y + d * 0.22, w: d * 0.56, h: d * 0.56, objectName: name + ' – ikona', altText: '' });
    return [name + ' – kruh', name + ' – ikona'];
  };
  const step = (slide, n, x, y, d) => {
    slide.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: PANEL }, line: { color: GOLD, width: 1.25 }, objectName: `Krok ${n} – kruh` });
    T(slide, String(n), { x, y, w: d, h: d, align: 'center', valign: 'middle', fontSize: 26, fontFace: THEME.headFontFace, color: GOLD, objectName: `Krok ${n} – číslo` });
    return [`Krok ${n} – kruh`, `Krok ${n} – číslo`];
  };
  // řádek: ikona nebo číslo vlevo, nadpis a text vpravo; celý řádek nastoupí najednou
  const row = (slide, names, title, text, x, y, w) => {
    T(slide, title, { x, y: y - 0.02, w, h: 0.45, fontSize: 24, bold: true, objectName: `${title} – nadpis` });
    T(slide, text, { x, y: y + 0.47, w, h: 0.8, fontSize: 16, color: MUTED, objectName: `${title} – text` });
    cue('rise', [...names, `${title} – nadpis`, `${title} – text`], 260);
  };

  // ---------- 1 · Otevření ----------
  pres.addSection({ title: 'Úvod' });
  let s = add('UVOD', 'Úvod');
  s.addImage({ path: path.join(IMG, 'logo.png'), x: 4.57, y: 0.55, w: 4.2, h: 4.42, objectName: 'Logo La Dobrota', altText: 'Logo La Dobrota – sýrárna: bochník sýra a dvě včelky' });
  s.addText('Kdo z vás dnes měl sýr?', { placeholder: 'title' });
  s.addText('LA DOBROTA · SÝRÁRNA Z MOSTU', { placeholder: 'body', bullet: false });
  cue('zoom', ['Logo La Dobrota'], 700); cue('rise', ['@title'], 450); cue('wipe', ['@body']);
  s.addNotes('Kdo z vás dnes měl sýr? Na chlebu, na pizze, jen tak z lednice?\n(počkat na ruce)\nSkoro všichni. A kdo z vás ví, odkud ten sýr byl?\n(pauza)\nPřesně proto jsme tady. Jsme La Dobrota, sýrárna z Mostu.');

  // ---------- 2 · Kdo jsme ----------
  s = add('OBSAH', 'Úvod');
  head(s, 'KDO JSME', 'Dvanáct studentů, jedna sýrárna');
  [['12', 'studentů v týmu'], ['15', 'sýrů v nabídce'], ['9', 'zemí Evropy']].forEach(([n, label], i) => {
    const x = 0.7 + i * 4.1;
    const names = [`Číslo ${n}`, `Popisek ${n}`];
    if (i) names.unshift(hair(s, x - 0.35, 2.5, 1.35, `Dělicí linka ${i}`));
    T(s, n, { x, y: 2.3, w: 3.5, h: 1.2, fontSize: 84, fontFace: THEME.headFontFace, color: GOLD, valign: 'middle', objectName: `Číslo ${n}` });
    T(s, label, { x, y: 3.5, w: 3.5, h: 0.4, fontSize: 18, color: IVORY, objectName: `Popisek ${n}` });
    cue('rise', names, 260);
  });
  const tiles = [['gouda', 'Kravská gouda', 'Holandsko'], ['manchego-dop', 'Manchego', 'Španělsko'], ['karamelovy-syr', 'Karamelový sýr', 'Norsko'], ['camembert', 'Camembert', 'Francie'], ['kozi-syr-s-medem', 'Kozí sýr s medem', 'Holandsko']];
  clock += 150;
  tiles.forEach(([file, name, land], i) => {
    const x = 0.7 + i * 2.4325;
    s.addImage({ path: path.join(IMG, `syr-${file}.png`), x, y: 4.25, w: 2.2, h: 1.65, objectName: `Fotka – ${name}`, altText: `${name}, ${land}` });
    T(s, [{ text: name, options: { bold: true, color: IVORY, fontSize: 14, breakLine: true } }, { text: land, options: { color: MUTED, fontSize: 12 } }], { x, y: 5.98, w: 2.2, h: 0.55, fontSize: 14, objectName: `Popis – ${name}` });
    cue('rise', [`Fotka – ${name}`, `Popis – ${name}`], 170);
  });
  s.addNotes('Je nás dvanáct. Do nabídky jsme vybrali patnáct sýrů z devíti zemí Evropy: kravské, ovčí i kozí.\nOd holandské goudy přes španělské Manchego až po norský sýr, který chutná jako karamel.\nNechtěli jsme prodávat „prostě sýr“. Chtěli jsme, aby každý náš sýr měl příběh.');

  // ---------- 3 · Co už máme hotové ----------
  pres.addSection({ title: 'Co máme' });
  s = add('OBSAH', 'Co máme');
  head(s, 'CO UŽ MÁME HOTOVÉ', 'Přišli jsme s hotovou firmou');
  const done = [
    [pi.PiIdentificationCardLight, 'Logo a vizitky', 'Černá a zlatá, bochník sýra a dvě včelky.'],
    [pi.PiGlobeLight, 'Web', 'Funguje na telefonu i na počítači a je na něm celá nabídka.'],
    [pi.PiCubeLight, '3D sýr, mapa a kvíz', 'Bochník se dá otočit, na mapě Evropy je vidět, odkud který sýr je.'],
  ];
  for (let i = 0; i < done.length; i++) {
    const y = 2.5 + i * 1.4;
    const names = await disc(s, done[i][0], 0.7, y, 0.95, done[i][1]);
    row(s, names, done[i][1], done[i][2], 1.95, y + 0.02, 4.6);
  }
  s.addImage({ path: path.join(IMG, 'telefon-ram.png'), x: 7.15, y: 1.85, w: 2.284, h: 4.7, objectName: 'Web na telefonu', altText: 'Telefon s domovskou stránkou webu La Dobrota a 3D bochníkem sýra' });
  cue('zoom', ['Web na telefonu'], 350);
  s.addShape(pres.ShapeType.roundRect, { x: 9.85, y: 2.75, w: 2.78, h: 1.64, rectRadius: 0.1, fill: { color: BG }, line: { color: GOLD, width: 1 }, objectName: 'Rámeček vizitky' });
  s.addImage({ path: path.join(IMG, 'vizitka.png'), x: 9.91, y: 2.81, w: 2.66, h: 1.52, objectName: 'Vizitka', altText: 'Vizitka La Dobrota s kontakty a QR kódem' });
  T(s, 'Naše vizitka', { x: 9.85, y: 4.6, w: 2.78, h: 0.4, fontSize: 18, bold: true, objectName: 'Vizitka – nadpis' });
  T(s, 'S kontakty a QR kódem, který vede na web.', { x: 9.85, y: 5.02, w: 2.78, h: 0.8, fontSize: 15, color: MUTED, objectName: 'Vizitka – text' });
  cue('zoom', ['Rámeček vizitky', 'Vizitka'], 200); cue('rise', ['Vizitka – nadpis', 'Vizitka – text']);
  s.addNotes('Nepřišli jsme s nápadem. Přišli jsme s hotovou firmou.\nMáme logo, vizitky a web.\nNa webu si můžete otočit 3D bochník sýra, kliknout na mapu Evropy a zjistit, odkud který sýr je.\nA nemusíte nám to věřit. Vyzkoušejte si to sami — na dalším slidu.');

  // ---------- 4 · Zkuste to hned (velký QR kód) ----------
  s = add('OBSAH', 'Co máme');
  head(s, 'ZKUSTE TO HNED', 'Jaký sýr jste vy?');
  s.addShape(pres.ShapeType.roundRect, { x: 0.7, y: 2.3, w: 4.25, h: 4.25, rectRadius: 0.28, fill: { color: IVORY }, line: { color: IVORY, width: 0 }, objectName: 'Podklad QR kódu' });
  s.addImage({ path: path.join(IMG, 'qr-kviz.png'), x: 0.87, y: 2.47, w: 3.91, h: 3.91, objectName: 'QR kód na kvíz', altText: 'QR kód, který vede na sýrový kvíz na adrese ladobrota.pages.dev/kviz' });
  cue('zoom', ['Podklad QR kódu', 'QR kód na kvíz'], 450);
  const scan = [['Namiřte telefon na QR kód', 'Otevře se náš sýrový kvíz.'], ['Odpovězte na šest otázek', 'Zabere to asi minutu.'], ['Zjistěte, jaký sýr jste', 'Výsledek si nechte, za chvíli se zeptáme.']];
  scan.forEach(([h, t], i) => {
    const y = 2.4 + i * 1.25;
    row(s, step(s, i + 1, 5.75, y, 0.85), h, t, 6.9, y + 0.0, 5.6);
  });
  T(s, 'ladobrota.pages.dev/kviz', { x: 5.75, y: 6.08, w: 6.8, h: 0.47, fontSize: 22, bold: true, color: GOLD, valign: 'bottom', objectName: 'Adresa kvízu' });
  cue('wipe', ['Adresa kvízu']);
  s.addNotes('Vytáhněte telefony a namiřte je na QR kód.\n(počkat, až lidé kód naskenují)\nJe to náš sýrový kvíz. Šest otázek, asi minuta. Zjistíte, jaký sýr jste.\n(nechat publiku chvíli čas, klidně se zeptat: „Už někdo ví?“)');

  // ---------- 5 · A výsledek? ----------
  s = add('OBSAH', 'Co máme');
  head(s, 'A CO VÁM VYŠLO?', 'Leták vyhodí. Výsledek si zapamatují');
  s.addImage({ path: path.join(IMG, 'kviz-r.png'), x: 0.7, y: 2.3, w: 5.096, h: 4.25, objectName: 'Výsledek kvízu', altText: 'Výsledek sýrového kvízu: Jsi Gouda – pohodář, se kterým si rozumí každý' });
  cue('zoom', ['Výsledek kvízu'], 450);
  const answer = [
    [pi.PiSmileyLight, 'Odcházejí s úsměvem', 'Každý chce vědět, jaký sýr je.'],
    [pi.PiChatCircleDotsLight, 'Mají o čem mluvit', 'S výsledkem přijdou k našemu stánku.'],
    [pi.PiMedalLight, 'Vědí, kdo je La Dobrota', 'Stánek, u kterého se stojí fronta.'],
  ];
  for (let i = 0; i < answer.length; i++) {
    const y = 2.6 + i * 1.4;
    const names = await disc(s, answer[i][0], 6.55, y, 0.95, answer[i][1]);
    row(s, names, answer[i][1], answer[i][2], 7.8, y + 0.02, 4.8);
  }
  s.addNotes('Tak co vám vyšlo? Gouda? Manchego? Karamelový sýr?\n(nechat pár lidí odpovědět)\nA teď si všimněte, co se stalo. Před minutou jste nás neznali. Teď víte, jaký sýr jste, a pamatujete si nás.\nU stánku na veletrhu máte na člověka pár vteřin. Leták vyhodí. Ale kvíz si zahraje a s výsledkem přijde k nám.\nTo je rozdíl mezi stánkem, kolem kterého se projde, a stánkem, u kterého se stojí fronta.');

  // ---------- 6 · Proč zrovna my ----------
  pres.addSection({ title: 'Proč my' });
  s = add('OBSAH', 'Proč my');
  head(s, 'PROČ ZROVNA MY', 'Tři důvody, proč vzít právě nás');
  const why = [
    ['01', 'Jsme připravení', 'Logo, vizitky i web už máme hotové. Co jiní teprve plánují, my můžeme ukázat.'],
    ['02', 'Jsme vidět', 'Černá a zlatá, bochník sýra a dvě včelky. Náš stánek nikdo nepřehlédne.'],
    ['03', 'Jsme tým', 'Je nás dvanáct a každý ví, co má na starosti.'],
  ];
  why.forEach(([n, h, t], i) => {
    const x = 0.7 + i * 4.075;
    s.addShape(pres.ShapeType.roundRect, { x, y: 2.35, w: 3.78, h: 4.2, rectRadius: 0.22, fill: { color: PANEL }, line: { color: C.accent4, width: 0.75 }, objectName: `Karta ${n}` });
    T(s, n, { x: x + 0.42, y: 2.75, w: 2.95, h: 1.05, fontSize: 66, fontFace: THEME.headFontFace, color: GOLD, valign: 'middle', objectName: `Karta ${n} – číslo` });
    T(s, h, { x: x + 0.42, y: 4.05, w: 2.95, h: 0.5, fontSize: 26, bold: true, objectName: `Karta ${n} – nadpis` });
    T(s, t, { x: x + 0.42, y: 4.7, w: 2.95, h: 1.5, fontSize: 17, color: MUTED, objectName: `Karta ${n} – text` });
    cue('rise', [`Karta ${n}`, `Karta ${n} – číslo`, `Karta ${n} – nadpis`, `Karta ${n} – text`], 320);
  });
  s.addNotes('Za prvé: jsme připravení. Co jiní teprve plánují, my už máme.\nZa druhé: jsme vidět. Černá a zlatá, bochník sýra a dvě včelky. Náš stánek nepřehlédnete.\nZa třetí: jsme tým. Dvanáct lidí, každý ví, co dělá — [doplnit: obchod, marketing, účetnictví, web].\n(každý bod může říct jiný člen týmu)');

  // ---------- 7 · Jak se budeme prezentovat? ----------
  s = add('OBSAH', 'Proč my');
  head(s, 'NÁŠ STÁNEK', 'Jak se budeme prezentovat?');
  const cols = [
    [pi.PiStorefrontLight, 'Stánek', 'Černá a zlatá, stejně jako naše vizitky a web. Kdo uvidí jedno, pozná i druhé.'],
    [pi.PiTShirtLight, 'Tým', 'Všichni celí v černém, na tričku malé logo La Dobrota. Každý ví, co říct.'],
    [pi.PiDeviceTabletLight, 'Web', 'Poběží na tabletu přímo na stánku. 3D sýr i mapu si každý vyzkouší na místě.'],
  ];
  for (let i = 0; i < cols.length; i++) {
    const x = 0.7 + i * 4.075;
    const names = [];
    if (i) names.push(hair(s, x - 0.36, 2.6, 3.8, `Dělicí linka ${i}`));
    names.push(...await disc(s, cols[i][0], x, 2.6, 1.35, cols[i][1]));
    T(s, cols[i][1], { x, y: 4.2, w: 3.45, h: 0.68, fontSize: 34, fontFace: THEME.headFontFace, objectName: `${cols[i][1]} – nadpis` });
    T(s, cols[i][2], { x, y: 4.98, w: 3.45, h: 1.5, fontSize: 18, color: MUTED, objectName: `${cols[i][1]} – text` });
    cue('rise', [...names, `${cols[i][1]} – nadpis`, `${cols[i][1]} – text`], 320);
  }
  s.addNotes('Možná si teď říkáte: dobře, ale jak se budete prezentovat?\n(pauza)\nStánek. Černá a zlatá, stejně jako naše vizitky a web. Kdo uvidí jedno, pozná i druhé.\nTým. Všichni celí v černém, na tričku malé logo La Dobrota. Tak, jak nás vidíte teď. A každý z nás bude vědět, co říct: jeden vítá, druhý ukazuje sýry, třetí pouští kvíz.\nWeb. Poběží na tabletu přímo na stánku, takže si 3D sýr i mapu může každý vyzkoušet hned na místě.\nVšechno ladí dohromady.');

  // ---------- 8 · Co na veletrhu uděláme ----------
  s = add('OBSAH', 'Proč my');
  head(s, 'CO NA VELETRHU UDĚLÁME', 'Nebudeme sedět za stolem');
  s.addImage({ path: path.join(IMG, 'syr-loop.gif'), x: 0.45, y: 2.12, w: 5.9, h: 4.425, objectName: 'Otáčející se 3D sýr', altText: 'Animace: 3D bochník sýra z webu La Dobrota se otáčí a vysouvá se z něj dílek' });
  cue('fade', ['Otáčející se 3D sýr'], 450);
  const plan = [
    [pi.PiQrCodeLight, 'Vizitka s QR kódem', 'Dostane ji každý, kdo půjde kolem.'],
    [pi.PiQuestionLight, '„Jaký sýr jsi ty?“', 'Otázka, na kterou chce znát odpověď každý.'],
    [pi.PiDeviceTabletLight, 'Tablet na stánku', 'Kvíz, mapa i 3D sýr k vyzkoušení na místě.'],
  ];
  for (let i = 0; i < plan.length; i++) {
    const y = 2.6 + i * 1.4;
    const names = await disc(s, plan[i][0], 6.85, y, 0.95, plan[i][1]);
    row(s, names, plan[i][1], plan[i][2], 8.1, y + 0.02, 4.5);
  }
  s.addNotes('A co u toho stánku budeme dělat? Nebudeme sedět za stolem.\nKaždý, kdo půjde kolem, dostane vizitku s QR kódem a otázku: „Jaký sýr jsi ty?“\n[Pokud to půjde: A kdo bude chtít, ochutná.]\nBudeme školu reprezentovat tak, aby si nás pamatovali i příští rok.');

  // ---------- 9 · Závěr ----------
  pres.addSection({ title: 'Závěr' });
  s = add('ZAVER', 'Závěr');
  s.addImage({ path: path.join(IMG, 'mark-vcelky.png'), x: 4.865, y: 0.9, w: 3.6, h: 2.729, objectName: 'Znak La Dobrota', altText: 'Bochník sýra se dvěma včelkami z loga La Dobrota' });
  s.addText([{ text: 'Dobrota, která ' }, { text: 'zraje', options: { italic: true, color: GOLD } }], { placeholder: 'title' });
  s.addShape(pres.ShapeType.rect, { x: 6.115, y: 5.25, w: 1.1, h: 0.025, fill: { color: GOLD }, line: { color: GOLD, width: 0 }, objectName: 'Linka pod heslem' });
  T(s, 'ladobrota.pages.dev   ·   Instagram @fif_ladobrota', { x: 1.0, y: 5.55, w: 11.33, h: 0.45, align: 'center', fontSize: 18, color: MUTED, objectName: 'Kontakty' });
  cue('zoom', ['Znak La Dobrota'], 700); cue('rise', ['@title'], 500); cue('wipe', ['Linka pod heslem'], 300); cue('fade', ['Kontakty']);
  s.addNotes('Dobrý sýr potřebuje čas, aby uzrál. My jsme ten čas dostali a využili jsme ho.\nTeď potřebujeme jen jedno: místo, kde to ukážeme.\nVezměte nás na veletrh. Dobrotu přivezeme my.\nDěkujeme.');

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  fs.writeFileSync(path.join(path.dirname(OUT), 'anim.json'), JSON.stringify(CUES, null, 1));
  console.log('written', OUT, 'slides', slideNo);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
