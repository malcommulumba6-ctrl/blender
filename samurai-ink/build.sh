#!/bin/sh
# Builds the finished film. Needs the Lemo-Opuscar library (LIB, default ~/lemo-opuscar) with its core, voice and music packages, and ffmpeg 7+.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); export LIB=${LIB:-$HOME/lemo-opuscar}; export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
PY="$LIB/.venv/bin/python"; N=greatest-samurai-in-china
sh "$HERE/tools/fonts.sh"; cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
[ -f "$HERE/voices/v8.wav" ] || "$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/voices"
node core/render/video.mjs "$HERE" --fps 24 --workers "${WORKERS:-4}" --size 1080x1920 --out "$HERE/out/video.mp4"
"$PY" "$HERE/mix.py"
LEMO_COLOR=bt709 sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$N.mp4" 24 0
"$PY" -c "
import json; V=json.load(open('$HERE/events.json'))['ev'][0]['VO']
json.dump([dict(t0=v['t'],t1=v['end'],text=v['text']) for v in V if v.get('text')],open('$HERE/out/cues.json','w'))"
"$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt"
