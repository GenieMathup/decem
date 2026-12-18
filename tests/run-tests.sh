#!/usr/bin/env bash
# 사용법: bash decem/tests/run-tests.sh  (Edge 헤드리스로 test.html을 열어 결과를 출력)
here="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"
edge="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
tmp="$(mktemp -d)"
out="$("$edge" --headless=new --disable-gpu --no-first-run --user-data-dir="$(cd "$tmp" && pwd -W)" \
  --virtual-time-budget=5000 --dump-dom "file:///${here}/test.html" 2>/dev/null)"
rm -rf "$tmp"
text="$(printf '%s' "$out" | tr '\n' '\001' | sed -e 's/.*<pre id="out">//' -e 's#</pre>.*##' | tr '\001' '\n')"
printf '%s\n' "$text" | grep -v '^PASS '
printf '%s\n' "$text" | tail -n 1 | grep -q '실패 0$'
