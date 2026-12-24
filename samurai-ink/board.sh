#!/bin/sh
# Renders the storyboard key frames and contact sheet.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); export LIB=${LIB:-$HOME/lemo-opuscar}; sh "$HERE/tools/fonts.sh"; cd "$LIB"
LEMO_ANGLE=swiftshader node core/render/still.mjs "$HERE" ${*:-2 8.2 10.3 18.4 22.3 25.5 33.4 42.4} --size 1080x1920 --out "$HERE/stills"
"$LIB/.venv/bin/python" "$HERE/tools/board.py"
