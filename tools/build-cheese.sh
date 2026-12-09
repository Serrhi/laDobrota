#!/bin/sh
# Sestaví 3D bochník (tools/src/*.js + three.js) do jednoho souboru assets/js/cheese3d.js.
# Potřebuje: npm install three esbuild  (kdekoli; cestu k node_modules předejte v NODE_PATH)
set -e
cd "$(dirname "$0")/.."
esbuild tools/src/cheese3d.js --bundle --format=esm --minify --target=es2020 --legal-comments=none \
  --banner:js="/* La Dobrota 3D bochnik. Obsahuje three.js (MIT License, Copyright 2010-2026 three.js authors). Zdroj: tools/src/ */" \
  --outfile=assets/js/cheese3d.js
