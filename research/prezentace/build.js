// La Dobrota — prezentace „Proč vzít na veletrh právě nás“ (8 slidů, černá a zlatá).
const path = require('path');
const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa');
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
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: '#' + hex, size: 256 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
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
  const IVORY = C.background1, MUTED = C.background2, GOLD = C.accent1, PANEL = C.accent3, INK = C.text1;

  // ---------- rozvržení ----------
  const footer = [
    { text: { text: 'LA DOBROTA · SÝRÁRNA', options: { x: 0.7, y: 6.92, w: 5, h: 0.3, fontSize: 10, color: MUTED, charSpacing: 4, margin: 0 } } },
  ];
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
      ...footer,
      { placeholder: { options: { name: 'body', type: 'body', x: 0.7, y: 0.5, w: 11.9, h: 0.32, fontSize: 12, bold: true, color: GOLD, charSpacing: 6, valign: 'middle', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 0.88, w: 11.9, h: 0.95, align: 'left', fontSize: 38, color: IVORY, valign: 'middle', margin: 0 }, text: '' } },
    ],
  });
  pres.defineSlideMaster({
    title: 'ZAVER', background: { color: BG },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 1.0, y: 3.35, w: 11.33, h: 1.25, align: 'center', valign: 'middle', fontSize: 58, color: IVORY, margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 1.0, y: 4.7, w: 11.33, h: 0.6, align: 'center', valign: 'middle', fontSize: 24, color: GOLD, margin: 0 }, text: '' } },
    ],
  });

  const T = (slide, text, o) => slide.addText(text, { isTextBox: true, margin: 0, color: IVORY, valign: 'top', ...o });
  const head = (slide, eyebrow, title) => {
    slide.addText(eyebrow, { placeholder: 'body', bullet: false });
    slide.addText(title, { placeholder: 'title' });
  };
  const disc = async (slide, Comp, x, y, d, name) => {
    slide.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: GOLD }, line: { color: GOLD, width: 0 }, objectName: name + ' – kruh' });
    slide.addImage({ data: await icon(Comp, THEME.colors.dk1), x: x + d * 0.26, y: y + d * 0.26, w: d * 0.48, h: d * 0.48, objectName: name + ' – ikona', altText: '' });
  };
  const step = (slide, n, x, y, d) => {
    slide.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: BG }, line: { color: GOLD, width: 1.5 }, objectName: `Krok ${n} – kruh` });
    T(slide, String(n), { x, y, w: d, h: d, align: 'center', valign: 'middle', fontSize: 20, bold: true, color: GOLD, objectName: `Krok ${n} – číslo` });
  };

  // ---------- 1 · Otevření ----------
  pres.addSection({ title: 'Úvod' });
  let s = pres.addSlide({ masterName: 'UVOD', sectionTitle: 'Úvod' });
  s.addImage({ path: path.join(IMG, 'logo.png'), x: 4.57, y: 0.55, w: 4.2, h: 4.42, objectName: 'Logo La Dobrota', altText: 'Logo La Dobrota – sýrárna: bochník sýra a dvě včelky' });
  s.addText('Kdo z vás dnes měl sýr?', { placeholder: 'title' });
  s.addText('LA DOBROTA · SÝRÁRNA Z MOSTU', { placeholder: 'body', bullet: false });
  s.addNotes('Kdo z vás dnes měl sýr? Na chlebu, na pizze, jen tak z lednice?\n(počkat na ruce)\nSkoro všichni. A kdo z vás ví, odkud ten sýr byl?\n(pauza)\nPřesně proto jsme tady. Jsme La Dobrota, sýrárna z Mostu.');

  // ---------- 2 · Kdo jsme ----------
  s = pres.addSlide({ masterName: 'OBSAH', sectionTitle: 'Úvod' });
  head(s, 'KDO JSME', 'Dvanáct studentů, jedna sýrárna');
  [['12', 'studentů v týmu'], ['15', 'sýrů v nabídce'], ['8', 'zemí Evropy']].forEach(([n, label], i) => {
    const x = 0.7 + i * 4.1;
    T(s, n, { x, y: 2.05, w: 3.7, h: 1.35, fontSize: 88, fontFace: THEME.headFontFace, color: GOLD, valign: 'middle', objectName: `Číslo ${n}` });
    T(s, label, { x, y: 3.42, w: 3.7, h: 0.4, fontSize: 18, color: IVORY, objectName: `Popisek ${n}` });
  });
  const tiles = [['gouda', 'Gouda', 'Holandsko'], ['manchego-dop', 'Manchego', 'Španělsko'], ['karamelovy-syr-brunost', 'Brunost', 'Norsko'], ['camembert', 'Camembert', 'Francie'], ['kozi-syr-s-medem', 'Kozí sýr s medem', 'Holandsko']];
  tiles.forEach(([file, name, land], i) => {
    const x = 0.7 + i * 2.44;
    s.addImage({ path: path.join(IMG, `syr-${file}.png`), x, y: 4.3, w: 2.16, h: 1.62, objectName: `Fotka – ${name}`, altText: `${name}, ${land}` });
    T(s, [{ text: name, options: { bold: true, color: IVORY, breakLine: true } }, { text: land, options: { color: MUTED } }], { x, y: 6.0, w: 2.16, h: 0.6, fontSize: 13, objectName: `Popis – ${name}` });
  });
  s.addNotes('Je nás dvanáct. Do nabídky jsme vybrali patnáct sýrů z osmi zemí Evropy: kravské, ovčí i kozí.\nOd holandské goudy přes španělské Manchego až po norský sýr, který chutná jako karamel.\nNechtěli jsme prodávat „prostě sýr“. Chtěli jsme, aby každý náš sýr měl příběh.');

  // ---------- 3 · Co už máme hotové ----------
  pres.addSection({ title: 'Co máme' });
  s = pres.addSlide({ masterName: 'OBSAH', sectionTitle: 'Co máme' });
  head(s, 'CO UŽ MÁME HOTOVÉ', 'Přišli jsme s hotovou firmou');
  const rows = [
    [fa.FaIdCard, 'Logo a vizitky', 'Černá a zlatá, bochník sýra a dvě včelky. Na vizitce je QR kód.'],
    [fa.FaGlobe, 'Web na jedno naskenování', 'Stačí namířit telefon na QR kód a jste u nás.'],
    [fa.FaCube, '3D sýr, mapa a kvíz', 'Bochník se dá otočit, na mapě Evropy je vidět, odkud který sýr je.'],
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = 2.2 + i * 1.45;
    await disc(s, rows[i][0], 0.7, y, 0.78, rows[i][1]);
    T(s, rows[i][1], { x: 1.75, y: y - 0.04, w: 4.9, h: 0.42, fontSize: 22, bold: true, objectName: `${rows[i][1]} – nadpis` });
    T(s, rows[i][2], { x: 1.75, y: y + 0.42, w: 4.9, h: 0.75, fontSize: 15, color: MUTED, objectName: `${rows[i][1]} – text` });
  }
  s.addImage({ path: path.join(IMG, 'telefon-r.png'), x: 7.25, y: 1.95, w: 2.35, h: 4.65, objectName: 'Web na telefonu', altText: 'Domovská stránka webu La Dobrota na telefonu s 3D bochníkem sýra' });
  s.addImage({ path: path.join(IMG, 'vizitka.png'), x: 9.95, y: 2.35, w: 2.68, h: 1.53, objectName: 'Vizitka', altText: 'Vizitka La Dobrota s QR kódem a kontakty' });
  T(s, 'QR kód na vizitce vede přímo na web', { x: 9.95, y: 4.1, w: 2.68, h: 0.6, fontSize: 14, color: MUTED, objectName: 'Popisek vizitky' });
  T(s, 'ladobrota.pages.dev', { x: 9.95, y: 4.78, w: 2.68, h: 0.4, fontSize: 17, bold: true, color: GOLD, objectName: 'Adresa webu' });
  s.addNotes('Nepřišli jsme s nápadem. Přišli jsme s hotovou firmou.\nMáme logo, vizitky a web. Stačí namířit telefon na QR kód a jste u nás.\n(naskenovat QR kód z vizitky a ukázat web naživo)\nNa webu si můžete otočit 3D bochník sýra, kliknout na mapu Evropy a zjistit, odkud který sýr je.');

  // ---------- 4 · Proč si nás lidé zapamatují ----------
  s = pres.addSlide({ masterName: 'OBSAH', sectionTitle: 'Co máme' });
  head(s, 'PROČ SI NÁS LIDÉ ZAPAMATUJÍ', 'Leták vyhodí. Kvíz si zahraje');
  const steps = [['Naskenuje QR kód', 'Z vizitky nebo přímo u stánku.'], ['Zjistí, jaký je sýr', 'Šest otázek, jedna minuta.'], ['Přijde s výsledkem', 'Ukáže ho u nás a má o čem mluvit.']];
  steps.forEach(([h, t], i) => {
    const y = 2.25 + i * 1.4;
    step(s, i + 1, 0.7, y, 0.72);
    T(s, h, { x: 1.7, y: y - 0.05, w: 3.9, h: 0.42, fontSize: 22, bold: true, objectName: `Krok ${i + 1} – nadpis` });
    T(s, t, { x: 1.7, y: y + 0.4, w: 3.9, h: 0.5, fontSize: 15, color: MUTED, objectName: `Krok ${i + 1} – text` });
  });
  s.addImage({ path: path.join(IMG, 'kviz-r.png'), x: 6.35, y: 1.95, w: 5.6, h: 4.67, objectName: 'Výsledek kvízu', altText: 'Výsledek sýrového kvízu: Jsi Gouda – pohodář, se kterým si rozumí každý' });
  s.addNotes('U stánku na veletrhu máte na člověka pár vteřin. Leták vyhodí. Ale kvíz si zahraje.\nNáš kvíz mu za minutu řekne, jaký je sýr. A s výsledkem přijde k nám.\n(nechat jednoho člověka z publika odpovědět na první otázku)\nOdchází s úsměvem a ví, kdo je La Dobrota. To je rozdíl mezi stánkem, kolem kterého se projde, a stánkem, u kterého se stojí fronta.');

  // ---------- 5 · Proč zrovna my ----------
  pres.addSection({ title: 'Proč my' });
  s = pres.addSlide({ masterName: 'OBSAH', sectionTitle: 'Proč my' });
  head(s, 'PROČ ZROVNA MY', 'Tři důvody, proč vzít právě nás');
  const why = [
    ['01', 'Jsme připravení', 'Logo, vizitky i web už máme hotové. Co jiní teprve plánují, my můžeme ukázat.'],
    ['02', 'Jsme vidět', 'Černá a zlatá, bochník sýra a dvě včelky. Náš stánek nikdo nepřehlédne.'],
    ['03', 'Jsme tým', 'Je nás dvanáct a každý ví, co má na starosti.'],
  ];
  why.forEach(([n, h, t], i) => {
    const x = 0.7 + i * 4.08;
    s.addShape(pres.ShapeType.roundRect, { x, y: 2.15, w: 3.78, h: 3.7, rectRadius: 0.22, fill: { color: PANEL }, line: { color: C.accent4, width: 0.75 }, objectName: `Karta ${n}` });
    T(s, n, { x: x + 0.4, y: 2.5, w: 3.0, h: 0.95, fontSize: 60, fontFace: THEME.headFontFace, color: GOLD, valign: 'middle', objectName: `Karta ${n} – číslo` });
    T(s, h, { x: x + 0.4, y: 3.7, w: 3.0, h: 0.5, fontSize: 24, bold: true, objectName: `Karta ${n} – nadpis` });
    T(s, t, { x: x + 0.4, y: 4.3, w: 3.0, h: 1.3, fontSize: 16, color: MUTED, objectName: `Karta ${n} – text` });
  });
  s.addNotes('Za prvé: jsme připravení. Co jiní teprve plánují, my už máme.\nZa druhé: jsme vidět. Černá a zlatá, bochník sýra a dvě včelky. Náš stánek nepřehlédnete.\nZa třetí: jsme tým. Dvanáct lidí, každý ví, co dělá — [doplnit: obchod, marketing, účetnictví, web].\n(každý bod může říct jiný člen týmu)');

  // ---------- 6 · Jak se budeme prezentovat? ----------
  s = pres.addSlide({ masterName: 'OBSAH', sectionTitle: 'Proč my' });
  head(s, 'NÁŠ STÁNEK', 'Jak se budeme prezentovat?');
  const cols = [
    [fa.FaStore, 'Stánek', 'Černá a zlatá, stejně jako naše vizitky a web. Kdo uvidí jedno, pozná i druhé.'],
    [fa.FaTshirt, 'Tým', 'Všichni celí v černém, na tričku malé logo La Dobrota. Každý ví, co říct.'],
    [fa.FaTabletAlt, 'Web', 'Poběží na tabletu přímo na stánku. 3D sýr i mapu si každý vyzkouší na místě.'],
  ];
  for (let i = 0; i < cols.length; i++) {
    const x = 0.7 + i * 4.08;
    await disc(s, cols[i][0], x, 2.3, 1.05, cols[i][1]);
    T(s, cols[i][1], { x, y: 3.6, w: 3.6, h: 0.6, fontSize: 30, fontFace: THEME.headFontFace, objectName: `${cols[i][1]} – nadpis` });
    T(s, cols[i][2], { x, y: 4.25, w: 3.6, h: 1.3, fontSize: 16, color: MUTED, objectName: `${cols[i][1]} – text` });
  }
  T(s, 'Nevypadáme jako školní projekt. Vypadáme jako firma.', { x: 0.7, y: 5.85, w: 11.9, h: 0.5, fontSize: 22, italic: true, color: GOLD, objectName: 'Shrnutí' });
  s.addNotes('Možná si teď říkáte: dobře, ale jak se budete prezentovat?\n(pauza)\nStánek. Černá a zlatá, stejně jako naše vizitky a web. Kdo uvidí jedno, pozná i druhé.\nTým. Všichni celí v černém, na tričku malé logo La Dobrota. Tak, jak nás vidíte teď. A každý z nás bude vědět, co říct: jeden vítá, druhý ukazuje sýry, třetí pouští kvíz.\nWeb. Poběží na tabletu přímo na stánku, takže si 3D sýr i mapu může každý vyzkoušet hned na místě.\nVšechno ladí dohromady. Nevypadáme jako školní projekt, vypadáme jako firma.');

  // ---------- 7 · Co na veletrhu uděláme ----------
  s = pres.addSlide({ masterName: 'OBSAH', sectionTitle: 'Proč my' });
  head(s, 'CO NA VELETRHU UDĚLÁME', 'Nebudeme sedět za stolem');
  s.addImage({ path: path.join(IMG, 'syr3d-r.png'), x: 0.5, y: 2.0, w: 5.9, h: 4.37, objectName: '3D sýr z webu', altText: 'Otočný 3D bochník sýra s očíslovanými body z webu La Dobrota' });
  const plan = [
    [fa.FaQrcode, 'Vizitka s QR kódem', 'Dostane ji každý, kdo půjde kolem.'],
    [fa.FaQuestion, '„Jaký sýr jsi ty?“', 'Otázka, na kterou chce znát odpověď každý.'],
    [fa.FaTabletAlt, 'Tablet na stánku', 'Kvíz, mapa i 3D sýr k vyzkoušení na místě.'],
  ];
  for (let i = 0; i < plan.length; i++) {
    const y = 2.25 + i * 1.4;
    await disc(s, plan[i][0], 6.95, y, 0.78, plan[i][1]);
    T(s, plan[i][1], { x: 8.0, y: y - 0.04, w: 4.6, h: 0.42, fontSize: 22, bold: true, objectName: `${plan[i][1]} – nadpis` });
    T(s, plan[i][2], { x: 8.0, y: y + 0.42, w: 4.6, h: 0.5, fontSize: 15, color: MUTED, objectName: `${plan[i][1]} – text` });
  }
  s.addNotes('A co u toho stánku budeme dělat? Nebudeme sedět za stolem.\nKaždý, kdo půjde kolem, dostane vizitku s QR kódem a otázku: „Jaký sýr jsi ty?“\n[Pokud to půjde: A kdo bude chtít, ochutná.]\nBudeme školu reprezentovat tak, aby si nás pamatovali i příští rok.');

  // ---------- 8 · Závěr ----------
  pres.addSection({ title: 'Závěr' });
  s = pres.addSlide({ masterName: 'ZAVER', sectionTitle: 'Závěr' });
  s.addImage({ path: path.join(IMG, 'mark.png'), x: 5.4, y: 0.85, w: 2.53, h: 2.24, objectName: 'Znak La Dobrota', altText: 'Bochník sýra z loga La Dobrota' });
  s.addText([{ text: 'Dobrota, která ' }, { text: 'zraje', options: { italic: true, color: GOLD } }], { placeholder: 'title' });
  s.addText('Vezměte nás na veletrh. Dobrotu přivezeme my.', { placeholder: 'body', bullet: false });
  T(s, 'ladobrota.pages.dev   ·   Instagram @fif_ladobrota', { x: 1.0, y: 6.35, w: 11.33, h: 0.4, align: 'center', fontSize: 14, color: MUTED, objectName: 'Kontakty' });
  s.addNotes('Dobrý sýr potřebuje čas, aby uzrál. My jsme ten čas dostali a využili jsme ho.\nTeď potřebujeme jen jedno: místo, kde to ukážeme.\nVezměte nás na veletrh. Dobrotu přivezeme my.\nDěkujeme.');

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('written', OUT);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
