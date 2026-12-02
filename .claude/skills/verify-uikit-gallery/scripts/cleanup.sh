#!/usr/bin/env bash
# Stops the gallery instance this skill started on $VERIFY_PORT and removes its state
# directory. Evidence under .verify/evidence/ is never touched.
#
# Usage: cleanup.sh
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_env.sh"

if [[ -f "$PID_FILE" ]]; then
  pid="$(cat "$PID_FILE")"
  if kill -0 "$pid" 2>/dev/null && [[ "$(ps -o command= -p "$pid")" == *vite.js* ]]; then
    children="$(pgrep -P "$pid" || true)"
    kill "$pid" 2>/dev/null
    for _ in $(seq 1 10); do kill -0 "$pid" 2>/dev/null || break; sleep 0.5; done
    kill -0 "$pid" 2>/dev/null && kill -9 "$pid" 2>/dev/null
    # Vite's esbuild workers are our children; stop any that outlived the parent.
    for child in $children; do kill "$child" 2>/dev/null; done
    echo "cleanup: stopped vite pid $pid"
  else
    echo "cleanup: pid $pid is gone or no longer vite; nothing to stop"
  fi
else
  echo "cleanup: no instance recorded for port $VERIFY_PORT"
fi

rm -rf "$STATE_DIR"
rmdir "$REPO_ROOT/.verify/state" 2>/dev/null || true

owner="$(port_owner)"
if [[ -n "$owner" ]]; then
  echo "cleanup: WARNING port $VERIFY_PORT is still held by pid $owner (not stopped: this skill did not record it)" >&2
fi
echo "cleanup: evidence kept under $EVIDENCE_ROOT"
