#!/usr/bin/env bash
# Read-only health check: is the gallery instance on $VERIFY_PORT ours, current and
# worth driving? Exit 0 = drive it; non-zero = fix what the FAIL lines say first.
#
# Usage: doctor.sh
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_env.sh"

failures=0
ok() { echo "  ok    $*"; }
fail() { echo "  FAIL  $*"; failures=$((failures + 1)); }

echo "doctor: $APP_URL (checkout $REPO_ROOT)"
echo "  info  HEAD $(git -C "$REPO_ROOT" rev-parse --short HEAD), $(git -C "$REPO_ROOT" status --porcelain | wc -l | tr -d ' ') uncommitted path(s)"

if instance_alive; then
  pid="$(cat "$PID_FILE")"
  ok "vite pid $pid from $PID_FILE is alive"
  command_line="$(ps -o command= -p "$pid")"
  [[ "$command_line" == *vite.js* ]] && ok "pid $pid is vite" || fail "pid $pid is not vite: $command_line"
  cwd="$(process_cwd "$pid")"
  [[ "$cwd" == "$APP_DIR" ]] && ok "serving this checkout ($cwd)" || fail "pid $pid serves '$cwd', not $APP_DIR"
  owner="$(port_owner)"
  [[ "$owner" == "$pid" ]] && ok "port $VERIFY_PORT is owned by pid $pid" || fail "port $VERIFY_PORT is owned by '${owner:-nobody}', not pid $pid"
else
  fail "no live instance recorded in $PID_FILE; run launch.sh"
fi

if curl -fsS "$APP_URL/" 2>/dev/null | grep -q 'id="root"'; then
  ok "GET / serves the gallery HTML"
else
  fail "GET $APP_URL/ did not return the gallery HTML"
fi

# The gallery imports the UIKit packages from dist/, so a source edit is invisible until
# that package is rebuilt. Driving a stale build proves nothing about the change.
# A crash must fail doctor, not read as "nothing stale"; node's error goes to stderr.
freshness_ran=1
stale="$(node --input-type=module - "$REPO_ROOT" <<'NODE'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const root = process.argv[2];
const app = JSON.parse(readFileSync(join(root, 'examples/basic-react-app/package.json'), 'utf8'));
const wanted = new Set(Object.entries(app.dependencies)
  .filter(([, range]) => String(range).startsWith('workspace:')).map(([name]) => name));
// Test files never reach dist/, so editing one must not mark the build stale.
const isTest = (path) => /__tests__|\.(test|spec)\.[cm]?[jt]sx?$/.test(path);
const newest = (dir) => {
  let max = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true, recursive: true })) {
    const path = join(entry.parentPath, entry.name);
    if (entry.isFile() && !isTest(path)) max = Math.max(max, statSync(path).mtimeMs);
  }
  return max;
};
for (const dir of readdirSync(join(root, 'packages'))) {
  const pkgPath = join(root, 'packages', dir);
  if (!existsSync(join(pkgPath, 'package.json'))) continue;
  const manifest = JSON.parse(readFileSync(join(pkgPath, 'package.json'), 'utf8'));
  const { name } = manifest;
  // Packages whose entry is source (ui-styles ships CSS as-is) need no build: Vite
  // serves their edits directly.
  const entry = JSON.stringify([manifest.main, manifest.module, manifest.exports]);
  if (!wanted.has(name) || !entry.includes('dist/') || !existsSync(join(pkgPath, 'src'))) continue;
  if (!existsSync(join(pkgPath, 'dist'))) { console.log(`${name} (no dist/)`); continue; }
  if (newest(join(pkgPath, 'src')) > newest(join(pkgPath, 'dist'))) console.log(name);
}
NODE
)" || freshness_ran=0
if [[ "$freshness_ran" == 0 ]]; then
  fail "the dist/ freshness check crashed (error above); build freshness is unknown"
elif [[ -z "$stale" ]]; then
  ok "every consumed package's dist/ is newer than its src/"
else
  while IFS= read -r name; do
    fail "stale build: $name. Run: pnpm --filter ${name%% *} build"
  done <<<"$stale"
fi

if node "$SCRIPT_DIR/gallery.mjs" check --url "$APP_URL" >/dev/null 2>&1; then
  ok "a headless browser renders the gallery shell without page errors"
else
  fail "the gallery shell did not render cleanly; run: node $SCRIPT_DIR/gallery.mjs check"
fi

if [[ "$failures" -gt 0 ]]; then
  echo "doctor: $failures check(s) failed; do not drive this instance."
  exit 1
fi
echo "doctor: healthy"
