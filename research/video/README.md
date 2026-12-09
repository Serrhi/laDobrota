# Videa La Dobrota

## Smyčka na pozadí (aktuální)

- `la-dobrota-pozadi.mp4` — němá smyčka 1920×1080, 30 fps, 20 s; poslední snímek navazuje na první, takže ji lze pustit dokola (např. po prezentaci). Bez QR kódu.
- `pozadi-nahled.jpg` — šest snímků ze smyčky.
- `pozadi-zdroj/` — zdroj v Remotionu (`src/Loop.jsx`) a skripty, které vykreslí 600 snímků 3D bochníku (`bg-entry.js`, `bgseq.js`).

## Starší promo video s komentářem

Tým ho nepoužívá (09. 12. 2026): mluví ještě o osmi zemích a o „brunostu“.

- `la-dobrota-promo.mp4` — hotové video (1920×1080, 30 fps, asi 63 s, český komentář).
- `nahled.jpg` — dvanáct snímků z videa.
- `zdroj/` — zdroj videa v Remotionu (`src/Promo.jsx`, časování v `src/timeline.js`), komentář v `public/vo/`, fotky v `public/img/`.
- `zdroj/cheese-seq/` — skript, který z 3D bochníku z webu (`tools/src/cheese-scene.js`) vykreslí průhlednou sekvenci 360 snímků pro video.

Komentář namluvil hlas z ElevenLabs. Klíč k API v repozitáři není; `vo.mjs` ho čte ze souboru mimo repozitář (cestu k němu je potřeba ve skriptu upravit) a je potřeba jen při novém namlouvání.

Nové vykreslení: `npm install`, vykreslit sekvenci sýra, pak `./build-v2.sh`. Cesty ve skriptech počítají se složkou `cheese3d/seq` o dvě úrovně výš, podle potřeby je upravte.
