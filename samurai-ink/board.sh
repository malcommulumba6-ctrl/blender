#!/bin/sh
# Renders the storyboard key frames and contact sheet.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); export LIB=${LIB:-$HOME/lemo-opuscar}; sh "$HERE/tools/fonts.sh"; cd "$LIB"
LEMO_ANGLE=swiftshader node core/render/still.mjs "$HERE" ${*:-2.4 6 11 17 23 27 31 38} --size 1080x1920 --out "$HERE/stills"
