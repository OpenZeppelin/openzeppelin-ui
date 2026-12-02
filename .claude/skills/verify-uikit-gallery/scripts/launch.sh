#!/usr/bin/env bash
# Builds the UIKit packages the gallery consumes, then starts the gallery's Vite dev
# server in the background on 127.0.0.1:$VERIFY_PORT (default 3200) and waits until a
# real browser renders it.
#
# Usage: launch.sh [--no-build]
#   --no-build  skip the package build (only when doctor reports dist/ fresh)
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_env.sh"

build=1
for arg in "$@"; do
  case "$arg" in
    --no-build) build=0 ;;
    *) echo "launch: unknown argument '$arg'" >&2; exit 2 ;;
  esac
done

if instance_alive; then
  echo "launch: an instance from this checkout is already running (pid $(cat "$PID_FILE"))." >&2
  echo "launch: run doctor.sh to check it, or cleanup.sh to stop it." >&2
  exit 1
fi
if [[ -n "$(port_owner)" ]]; then
  echo "launch: port $VERIFY_PORT is held by pid $(port_owner), which this skill did not start." >&2
  echo "launch: pick another port with VERIFY_PORT=<port>; never drive someone else's instance." >&2
  exit 1
fi
if [[ ! -x "$APP_DIR/node_modules/.bin/vite" ]]; then
  echo "launch: dependencies are missing. Run 'pnpm install' at $REPO_ROOT first." >&2
  exit 1
fi

if [[ "$build" == 1 ]]; then
  # The gallery imports every @openzeppelin/ui-* package from its dist/, not src/.
  # '^...' selects the app's workspace dependencies without building the app itself.
  echo "launch: building the packages the gallery consumes..."
  (cd "$REPO_ROOT" && pnpm --filter "@openzeppelin/ui-example-basic-react-app^..." build)
fi

mkdir -p "$STATE_DIR"
rm -f "$PID_FILE" "$LOG_FILE" "$URL_FILE"

# Run Vite's own entry with node so the recorded PID is the server itself, not a pnpm
# wrapper. --config is explicit because a stale, gitignored vite.config.js would
# otherwise win over vite.config.ts. BROWSER=none stops the config's `open: true`.
(
  cd "$APP_DIR"
  BROWSER=none nohup node ./node_modules/vite/bin/vite.js \
    --config vite.config.ts --host 127.0.0.1 --port "$VERIFY_PORT" --strictPort \
    >"$LOG_FILE" 2>&1 &
  echo $! >"$PID_FILE"
)
echo "$APP_URL" >"$URL_FILE"
echo "launch: started vite (pid $(cat "$PID_FILE")), log at $LOG_FILE"

startup_seconds=120
answered=0
for _ in $(seq 1 "$startup_seconds"); do
  if ! instance_alive; then
    echo "launch: vite exited during startup. Last log lines:" >&2
    tail -n 30 "$LOG_FILE" >&2
    exit 1
  fi
  # -s without -S: connection refused is expected while Vite starts.
  if curl -fs -o /dev/null "$APP_URL/"; then answered=1; break; fi
  sleep 1
done
if [[ "$answered" == 0 ]]; then
  echo "launch: vite did not answer $APP_URL within ${startup_seconds}s. Last log lines:" >&2
  tail -n 30 "$LOG_FILE" >&2
  echo "launch: the server is still running; run cleanup.sh before trying again." >&2
  exit 1
fi

# HTTP 200 only means Vite answers. Ready means the gallery shell renders in a browser.
if node "$SCRIPT_DIR/gallery.mjs" check --url "$APP_URL"; then
  echo "launch: READY at $APP_URL"
else
  echo "launch: Vite answers but the gallery did not render. See $LOG_FILE and run doctor.sh." >&2
  exit 1
fi
