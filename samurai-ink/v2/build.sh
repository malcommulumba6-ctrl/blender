#!/bin/sh
# Renders the film from the finished paintings. WORK = folder with sfx/ (Freesound recordings in CREDITS) and vo/ (the voice takes).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIB=${LIB:-$HOME/lemo-opuscar}; N=the-samurai-and-the-petal; export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
cd "$LIB"; node core/render/video.mjs "$HERE" --fps 24 --workers "${WORKERS:-4}" --size 1080x1920 --out "$HERE/out/video.mp4"
[ -z "$WORK" ] || "${PY:-python3}" "$HERE/mix.py" "$WORK"
LEMO_COLOR=bt709 sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/$N.mp4" 24 0
