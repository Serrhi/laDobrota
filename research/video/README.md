# Promo video La Dobrota

- `la-dobrota-promo.mp4` — hotové video (1920×1080, 30 fps, asi 63 s, český komentář).
- `nahled.jpg` — dvanáct snímků z videa.
- `zdroj/` — zdroj videa v Remotionu (`src/Promo.jsx`, časování v `src/timeline.js`), komentář v `public/vo/`, fotky v `public/img/`.
- `zdroj/cheese-seq/` — skript, který z 3D bochníku z webu (`tools/src/cheese-scene.js`) vykreslí průhlednou sekvenci 360 snímků pro video.

Komentář namluvil hlas z ElevenLabs. Klíč k API v repozitáři není; `vo.mjs` ho čte ze souboru mimo repozitář (cestu k němu je potřeba ve skriptu upravit) a je potřeba jen při novém namlouvání.

Nové vykreslení: `npm install`, vykreslit sekvenci sýra, pak `./build-v2.sh`. Cesty ve skriptech počítají se složkou `cheese3d/seq` o dvě úrovně výš, podle potřeby je upravte.
