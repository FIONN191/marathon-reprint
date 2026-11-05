#!/bin/zsh
# usage: ./mux.sh video.mp4 out.mp4
cd "$(dirname "$0")"
FF=$(python3 -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())")
$FF -y -loglevel error -i "$1" -i audio/out/soundtrack.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$2" && echo "muxed $2"
