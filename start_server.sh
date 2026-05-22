#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-8000}"

if ! command -v python3 >/dev/null 2>&1; then
  echo "python3 command not found."
  exit 1
fi

echo "Serving: $(pwd)"
echo "URL: http://${HOST}:${PORT}"
echo "Stop: Ctrl+C"

python3 -m http.server "${PORT}" --bind "${HOST}"
