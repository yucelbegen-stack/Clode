#!/bin/bash
# Quick preview: render specific time points as PNG frames
# Usage: ./tools/preview.sh [scene_file] [time1] [time2] ...
# Example: ./tools/preview.sh index.html 0 2.5 5 10 15
set -e
cd "$(dirname "$0")/.."

PAGE="${1:-index.html}"
shift || true
TIMES="${@:-0 5 10 15 20 25 30 35 40 45 50 55}"

OUT="out/preview_$(date +%s)"
mkdir -p "$OUT"

echo "Starting HTTP server..."
python3 -m http.server 8765 &
SERVER_PID=$!
sleep 1

echo "Rendering preview frames for $PAGE at t=$TIMES..."
cd render
PAGE="$PAGE" node drive.js preview "../$OUT" $TIMES
cd ..

kill $SERVER_PID 2>/dev/null || true
echo "Preview frames saved to: $OUT/"
ls -la "$OUT/"
