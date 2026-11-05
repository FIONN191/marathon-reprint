#!/bin/zsh
# usage: ./sheet.sh "12,30,45" [cols] [scale]  -> out/sheet.jpg
cd "$(dirname "$0")"
rm -rf out/stills; node render.mjs --stills "$1" --outdir out/stills ${4:+--warm $4} ${APP:+--app} ${APP} 2>&1 | grep -v "^still" | grep -v "404" | tail -8
FF=$(python3 -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())")
n=$(ls out/stills | wc -l | tr -d ' '); cols=${2:-2}; rows=$(( (n + cols - 1) / cols ))
$FF -y -loglevel error -pattern_type glob -i 'out/stills/f*.png' -vf "scale=${3:-640}:-1,tile=${cols}x${rows}:padding=4" -frames:v 1 -update 1 out/sheet.jpg && echo sheet ok
