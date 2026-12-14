#!/bin/sh
# 本地预览：在任意目录运行 ./serve.sh [端口]，默认 8765
cd "$(dirname "$0")/site" || exit 1
PORT="${1:-8765}"
echo "打开 http://localhost:$PORT  （Ctrl+C 停止）"
(sleep 1 && open "http://localhost:$PORT") >/dev/null 2>&1 &
exec python3 -m http.server "$PORT" --bind 127.0.0.1
