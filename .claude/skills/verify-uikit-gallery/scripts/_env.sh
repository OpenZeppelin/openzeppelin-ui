# Shared paths for the verify-uikit-gallery scripts. Sourced, never run directly.
# One instance per port: state lives under .verify/state/<port>, evidence under
# .verify/evidence/<run-id>. Cleanup removes state only; evidence is kept.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
APP_DIR="$REPO_ROOT/examples/basic-react-app"
VERIFY_PORT="${VERIFY_PORT:-3200}"
STATE_DIR="$REPO_ROOT/.verify/state/$VERIFY_PORT"
EVIDENCE_ROOT="$REPO_ROOT/.verify/evidence"
PID_FILE="$STATE_DIR/vite.pid"
LOG_FILE="$STATE_DIR/vite.log"
URL_FILE="$STATE_DIR/url"
APP_URL="http://127.0.0.1:$VERIFY_PORT"

# Prints the PID listening on $VERIFY_PORT, or nothing.
port_owner() {
  lsof -nP -iTCP:"$VERIFY_PORT" -sTCP:LISTEN -t 2>/dev/null | head -n 1
}

# True when the PID in $PID_FILE is alive.
instance_alive() {
  [[ -f "$PID_FILE" ]] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null
}

# Prints the working directory of a PID, or nothing.
process_cwd() {
  lsof -a -p "$1" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p'
}
