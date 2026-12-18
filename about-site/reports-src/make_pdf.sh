#!/bin/sh
# Друкує about-site/public/reports/2026/ у PDF через headless Chrome (потрібен google-chrome).
set -e
cd "$(dirname "$0")/../public"
python3 -m http.server 8765 >/dev/null 2>&1 & PID=$!
sleep 1
google-chrome --headless=new --no-sandbox --disable-gpu --no-pdf-header-footer --virtual-time-budget=8000 \
  --print-to-pdf=reports/2026/promedia-review-2026.pdf http://localhost:8765/reports/2026/
kill $PID
