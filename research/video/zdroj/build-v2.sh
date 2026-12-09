#!/bin/bash
# One-shot build of v2: picks up the three.js cheese sequence (if present), renders with Remotion, post-processes.
# Usage: ./build-v2.sh [output.mp4]   (default: ../out/la-dobrota-promo-v2.mp4)
set -e
cd "$(dirname "$0")"
OUT=${1:-../out/la-dobrota-promo-v2.mp4}
node link-cheese.mjs
node render.mjs video ../out/v2-raw.mp4 2>&1 | grep -E "duration|done|rror"
./finish.sh ../out/v2-raw.mp4 "$OUT"
ffprobe -v error -show_entries stream=codec_name,pix_fmt,width,height,r_frame_rate,sample_rate,channels -show_entries format=duration,size -of compact "$OUT"
