#!/bin/bash
# Usage: finish.sh raw.mp4 out.mp4  -> limited-range yuv420p H.264, loudness-normalised AAC, faststart
set -e
in=$1; out=$2
/usr/bin/ffmpeg -v error -y -i "$in" -vf "scale=in_range=full:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 19 -profile:v high -pix_fmt yuv420p -color_range tv \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$out"
