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

  const ANIM = {};                         // číslo slidu -> skupiny objektů, které se objeví postupně
  let slideNo = 0;
  const group = (...names) => { (ANIM[slideNo] = ANIM[slideNo] || []).push(names); };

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
      { image: { path: path.join(IMG, 'mark.png'), x: 11.86, y: 0.42, w: 0.77, h: 0.68 } },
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
  const add = (masterName, sectionTitle) => { slideNo += 1; return pres.addSlide({ masterName, sectionTitle }); };
  const head = (slide, eyebrow, title) => {
    slide.addText(eyebrow, { placeholder: 'body', bullet: false });
    slide.addText(title, { placeholder: 'title' });
  };
  // ikona: tenká zlatá linka v tmavém kruhu se zlatým okrajem
  const disc = async (slide, Comp, x, y, d, name) => {
    slide.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: PANEL }, line: { color: GOLD, width: 1.25 }, objectName: name + ' – kruh' });
    slide.addImage({ data: await icon(Comp, THEME.colors.accent1), x: x + d * 0.22, y: y + d * 0.22, w: d * 0.56, h: d * 0.56, objectName: name + ' – ikona', altText: '' });
    return [name + ' – kruh', name + ' – ikona'];
  };
  const step = (slide, n, x, y, d) => {
    slide.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: PANEL }, line: { color: GOLD, width: 1.25 }, objectName: `Krok ${n} – kruh` });
    T(slide, String(n), { x, y, w: d, h: d, align: 'center', valign: 'middle', fontSize: 24, fontFace: THEME.headFontFace, color: GOLD, objectName: `Krok ${n} – číslo` });
    return [`Krok ${n} – kruh`, `Krok ${n} – číslo`];
  };
  // řádek: ikona nebo číslo vlevo, nadpis a text vpravo
  const row = (slide, names, title, text, x, y, w) => {
    T(slide, title, { x, y: y - 0.04, w, h: 0.42, fontSize: 22, bold: true, objectName: `${title} – nadpis` });
    T(slide, text, { x, y: y + 0.42, w, h: 0.75, fontSize: 15, color: MUTED, objectName: `${title} – text` });
    group(...names, `${title} – nadpis`, `${title} – text`);
  };

  // ---------- 1 · Otevření ----------
  pres.addSection({ title: 'Úvod' });
  let s = add('UVOD', 'Úvod');
  s.addImage({ path: path.join(IMG, 'logo.png'), x: 4.57, y: 0.55, w: 4.2, h: 4.42, objectName: 'Logo La Dobrota', altText: 'Logo La Dobrota – sýrárna: bochník sýra a dvě včelky' });
  group('Logo La Dobrota');
  s.addText('Kdo z vás dnes měl sýr?', { placeholder: 'title' });
  s.addText('LA DOBROTA · SÝRÁRNA Z MOSTU', { placeholder: 'body', bullet: false });
  s.addNotes('Kdo z vás dnes měl sýr? Na chlebu, na pizze, jen tak z lednice?\n(počkat na ruce)\nSkoro všichni. A kdo z vás ví, odkud ten sýr byl?\n(pauza)\nPřesně proto jsme tady. Jsme La Dobrota, sýrárna z Mostu.');

  // ---------- 2 · Kdo jsme ----------
  s = add('OBSAH', 'Úvod');
  head(s, 'KDO JSME', 'Dvanáct studentů, jedna sýrárna');
  [['12', 'studentů v týmu'], ['15', 'sýrů v nabídce'], ['8', 'zemí Evropy']].forEach(([n, label], i) => {
    const x = 0.7 + i * 4.1;
    T(s, n, { x, y: 2.05, w: 3.7, h: 1.35, fontSize: 88, fontFace: THEME.headFontFace, color: GOLD, valign: 'middle', objectName: `Číslo ${n}` });
    T(s, label, { x, y: 3.42, w: 3.7, h: 0.4, fontSize: 18, color: IVORY, objectName: `Popisek ${n}` });
    group(`Číslo ${n}`, `Popisek ${n}`);
  });
  const tiles = [['gouda', 'Gouda', 'Holandsko'], ['manchego-dop', 'Manchego', 'Španělsko'], ['karamelovy-syr-brunost', 'Brunost', 'Norsko'], ['camembert', 'Camembert', 'Francie'], ['kozi-syr-s-medem', 'Kozí sýr s medem', 'Holandsko']];
  tiles.forEach(([file, name, land], i) => {
    const x = 0.7 + i * 2.44;
    s.addImage({ path: path.join(IMG, `syr-${file}.png`), x, y: 4.3, w: 2.16, h: 1.62, objectName: `Fotka – ${name}`, altText: `${name}, ${land}` });
    T(s, [{ text: name, options: { bold: true, color: IVORY, breakLine: true } }, { text: land, options: { color: MUTED } }], { x, y: 6.0, w: 2.16, h: 0.6, fontSize: 13, objectName: `Popis – ${name}` });
    group(`Fotka – ${name}`, `Popis – ${name}`);
  });
  s.addNotes('Je nás dvanáct. Do nabídky jsme vybrali patnáct sýrů z osmi zemí Evropy: kravské, ovčí i kozí.\nOd holandské goudy přes španělské Manchego až po norský sýr, který chutná jako karamel.\nNechtěli jsme prodávat „prostě sýr“. Chtěli jsme, aby každý náš sýr měl příběh.');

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
    const y = 2.25 + i * 1.45;
    const names = await disc(s, done[i][0], 0.7, y, 0.86, done[i][1]);
    row(s, names, done[i][1], done[i][2], 1.85, y + 0.04, 4.6);
  }
  s.addImage({ path: path.join(IMG, 'telefon-ram.png'), x: 7.2, y: 1.72, w: 2.42, h: 4.98, objectName: 'Web na telefonu', altText: 'Telefon s domovskou stránkou webu La Dobrota a 3D bochníkem sýra' });
  group('Web na telefonu');
  s.addShape(pres.ShapeType.roundRect, { x: 10.0, y: 2.55, w: 2.63, h: 1.56, rectRadius: 0.1, fill: { color: BG }, line: { color: GOLD, width: 1 }, objectName: 'Rámeček vizitky' });
  s.addImage({ path: path.join(IMG, 'vizitka.png'), x: 10.06, y: 2.61, w: 2.51, h: 1.44, objectName: 'Vizitka', altText: 'Vizitka La Dobrota s kontakty a QR kódem' });
  T(s, 'Naše vizitka', { x: 10.0, y: 4.3, w: 2.63, h: 0.35, fontSize: 16, bold: true, objectName: 'Vizitka – nadpis' });
  T(s, 'S kontakty a QR kódem, který vede na web.', { x: 10.0, y: 4.68, w: 2.63, h: 0.7, fontSize: 14, color: MUTED, objectName: 'Vizitka – text' });
  group('Rámeček vizitky', 'Vizitka', 'Vizitka – nadpis', 'Vizitka – text');
  s.addNotes('Nepřišli jsme s nápadem. Přišli jsme s hotovou firmou.\nMáme logo, vizitky a web.\nNa webu si můžete otočit 3D bochník sýra, kliknout na mapu Evropy a zjistit, odkud který sýr je.\nA nemusíte nám to věřit. Vyzkoušejte si to sami — na dalším slidu.');

  // ---------- 4 · Zkuste to hned (velký QR kód) ----------
  s = add('OBSAH', 'Co máme');
  head(s, 'ZKUSTE TO HNED', 'Jaký sýr jste vy?');
  s.addShape(pres.ShapeType.roundRect, { x: 0.7, y: 2.05, w: 4.55, h: 4.55, rectRadius: 0.3, fill: { color: IVORY }, line: { color: IVORY, width: 0 }, objectName: 'Podklad QR kódu' });
  s.addImage({ path: path.join(IMG, 'qr-kviz.png'), x: 0.88, y: 2.23, w: 4.19, h: 4.19, objectName: 'QR kód na kvíz', altText: 'QR kód, který vede na sýrový kvíz na adrese ladobrota.pages.dev/kviz' });
  group('Podklad QR kódu', 'QR kód na kvíz');
  const scan = [['Namiřte telefon na QR kód', 'Otevře se náš sýrový kvíz.'], ['Odpovězte na šest otázek', 'Zabere to asi minutu.'], ['Zjistěte, jaký sýr jste', 'Výsledek si nechte, za chvíli se zeptáme.']];
  scan.forEach(([h, t], i) => {
    const y = 2.3 + i * 1.35;
    row(s, step(s, i + 1, 6.1, y, 0.8), h, t, 7.2, y + 0.02, 5.3);
  });
  T(s, 'ladobrota.pages.dev/kviz', { x: 6.1, y: 6.15, w: 6.4, h: 0.45, fontSize: 20, bold: true, color: GOLD, objectName: 'Adresa kvízu' });
  group('Adresa kvízu');
  s.addNotes('Vytáhněte telefony a namiřte je na QR kód.\n(počkat, až lidé kód naskenují)\nJe to náš sýrový kvíz. Šest otázek, asi minuta. Zjistíte, jaký sýr jste.\n(nechat publiku chvíli čas, klidně se zeptat: „Už někdo ví?“)');

  // ---------- 5 · A výsledek? ----------
  s = add('OBSAH', 'Co máme');
  head(s, 'A CO VÁM VYŠLO?', 'Leták vyhodí. Výsledek si zapamatují');
  s.addImage({ path: path.join(IMG, 'kviz-r.png'), x: 0.7, y: 2.05, w: 5.5, h: 4.59, objectName: 'Výsledek kvízu', altText: 'Výsledek sýrového kvízu: Jsi Gouda – pohodář, se kterým si rozumí každý' });
  group('Výsledek kvízu');
  const answer = [
    [pi.PiSmileyLight, 'Odcházejí s úsměvem', 'Každý chce vědět, jaký sýr je.'],
    [pi.PiChatCircleDotsLight, 'Mají o čem mluvit', 'S výsledkem přijdou k našemu stánku.'],
    [pi.PiMedalLight, 'Vědí, kdo je La Dobrota', 'Stánek, u kterého se stojí fronta.'],
  ];
  for (let i = 0; i < answer.length; i++) {
    const y = 2.3 + i * 1.4;
    const names = await disc(s, answer[i][0], 6.85, y, 0.86, answer[i][1]);
    row(s, names, answer[i][1], answer[i][2], 8.0, y + 0.04, 4.6);
  }
  s.addNotes('Tak co vám vyšlo? Gouda? Manchego? Karamelový Brunost?\n(nechat pár lidí odpovědět)\nA teď si všimněte, co se stalo. Před minutou jste nás neznali. Teď víte, jaký sýr jste, a pamatujete si nás.\nU stánku na veletrhu máte na člověka pár vteřin. Leták vyhodí. Ale kvíz si zahraje a s výsledkem přijde k nám.\nTo je rozdíl mezi stánkem, kolem kterého se projde, a stánkem, u kterého se stojí fronta.');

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
    const x = 0.7 + i * 4.08;
    s.addShape(pres.ShapeType.roundRect, { x, y: 2.15, w: 3.78, h: 3.7, rectRadius: 0.22, fill: { color: PANEL }, line: { color: C.accent4, width: 0.75 }, objectName: `Karta ${n}` });
    T(s, n, { x: x + 0.4, y: 2.5, w: 3.0, h: 0.95, fontSize: 60, fontFace: THEME.headFontFace, color: GOLD, valign: 'middle', objectName: `Karta ${n} – číslo` });
    T(s, h, { x: x + 0.4, y: 3.7, w: 3.0, h: 0.5, fontSize: 24, bold: true, objectName: `Karta ${n} – nadpis` });
    T(s, t, { x: x + 0.4, y: 4.3, w: 3.0, h: 1.3, fontSize: 16, color: MUTED, objectName: `Karta ${n} – text` });
    group(`Karta ${n}`, `Karta ${n} – číslo`, `Karta ${n} – nadpis`, `Karta ${n} – text`);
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
    const x = 0.7 + i * 4.08;
    const names = await disc(s, cols[i][0], x, 2.45, 1.3, cols[i][1]);
    T(s, cols[i][1], { x, y: 4.05, w: 3.6, h: 0.65, fontSize: 32, fontFace: THEME.headFontFace, objectName: `${cols[i][1]} – nadpis` });
    T(s, cols[i][2], { x, y: 4.78, w: 3.6, h: 1.4, fontSize: 17, color: MUTED, objectName: `${cols[i][1]} – text` });
    group(...names, `${cols[i][1]} – nadpis`, `${cols[i][1]} – text`);
  }
  s.addNotes('Možná si teď říkáte: dobře, ale jak se budete prezentovat?\n(pauza)\nStánek. Černá a zlatá, stejně jako naše vizitky a web. Kdo uvidí jedno, pozná i druhé.\nTým. Všichni celí v černém, na tričku malé logo La Dobrota. Tak, jak nás vidíte teď. A každý z nás bude vědět, co říct: jeden vítá, druhý ukazuje sýry, třetí pouští kvíz.\nWeb. Poběží na tabletu přímo na stánku, takže si 3D sýr i mapu může každý vyzkoušet hned na místě.\nVšechno ladí dohromady. Nevypadáme jako školní projekt, vypadáme jako firma.');

  // ---------- 8 · Co na veletrhu uděláme ----------
  s = add('OBSAH', 'Proč my');
  head(s, 'CO NA VELETRHU UDĚLÁME', 'Nebudeme sedět za stolem');
  s.addImage({ path: path.join(IMG, 'syr-loop.gif'), x: 0.55, y: 2.0, w: 5.9, h: 4.35, objectName: 'Otáčející se 3D sýr', altText: 'Animace: 3D bochník sýra z webu La Dobrota se otáčí a vysouvá se z něj dílek' });
  const plan = [
    [pi.PiQrCodeLight, 'Vizitka s QR kódem', 'Dostane ji každý, kdo půjde kolem.'],
    [pi.PiQuestionLight, '„Jaký sýr jsi ty?“', 'Otázka, na kterou chce znát odpověď každý.'],
    [pi.PiDeviceTabletLight, 'Tablet na stánku', 'Kvíz, mapa i 3D sýr k vyzkoušení na místě.'],
  ];
  for (let i = 0; i < plan.length; i++) {
    const y = 2.3 + i * 1.4;
    const names = await disc(s, plan[i][0], 6.95, y, 0.86, plan[i][1]);
    row(s, names, plan[i][1], plan[i][2], 8.1, y + 0.04, 4.5);
  }
  s.addNotes('A co u toho stánku budeme dělat? Nebudeme sedět za stolem.\nKaždý, kdo půjde kolem, dostane vizitku s QR kódem a otázku: „Jaký sýr jsi ty?“\n[Pokud to půjde: A kdo bude chtít, ochutná.]\nBudeme školu reprezentovat tak, aby si nás pamatovali i příští rok.');

  // ---------- 9 · Závěr ----------
  pres.addSection({ title: 'Závěr' });
  s = add('ZAVER', 'Závěr');
  s.addImage({ path: path.join(IMG, 'mark.png'), x: 5.17, y: 0.95, w: 3.0, h: 2.65, objectName: 'Znak La Dobrota', altText: 'Bochník sýra z loga La Dobrota' });
  group('Znak La Dobrota');
  s.addText([{ text: 'Dobrota, která ' }, { text: 'zraje', options: { italic: true, color: GOLD } }], { placeholder: 'title' });
  T(s, 'ladobrota.pages.dev   ·   Instagram @fif_ladobrota', { x: 1.0, y: 5.55, w: 11.33, h: 0.45, align: 'center', fontSize: 18, color: MUTED, objectName: 'Kontakty' });
  group('Kontakty');
  s.addNotes('Dobrý sýr potřebuje čas, aby uzrál. My jsme ten čas dostali a využili jsme ho.\nTeď potřebujeme jen jedno: místo, kde to ukážeme.\nVezměte nás na veletrh. Dobrotu přivezeme my.\nDěkujeme.');

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  fs.writeFileSync(path.join(path.dirname(OUT), 'anim.json'), JSON.stringify(ANIM, null, 1));
  console.log('written', OUT, 'slides', slideNo);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
