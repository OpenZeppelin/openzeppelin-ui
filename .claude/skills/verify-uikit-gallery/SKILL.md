---
name: verify-uikit-gallery
description: Prove a UIKit (@openzeppelin/ui-*) change works by driving the real example gallery app (examples/basic-react-app, deployed at openzeppelin-ui.netlify.app) in headless Chromium and capturing screenshots, ARIA snapshots, video and a step journal. Use after changing a component, field, style or provider, when asked to "verify", "prove", "check in the app" or "screenshot" a UIKit behaviour, or when unit tests alone can't show what a user sees.
---

# Verify UIKit in the gallery app

UIKit is a library. Its user-facing surface is the gallery app in `examples/basic-react-app`: a sidebar of demo pages, one per component or integration. This skill launches that app from this checkout, drives it through visible controls with Playwright, and leaves evidence on disk.

All paths below are relative to the repo root. `S=.claude/skills/verify-uikit-gallery` in the commands.

Other surfaces, not driven here:

- The deployed gallery at `https://openzeppelin-ui.netlify.app` serves the last `main` build. Pass `--url https://openzeppelin-ui.netlify.app` to `gallery.mjs` for a before/after baseline. It cannot show your change.
- Consumer apps (UI Builder, Role Manager): see [Verify in a consumer app](#verify-in-a-consumer-app).
- `examples/basic-react-app/e2e/*.spec.ts` are the committed Playwright regression tests (`pnpm --filter @openzeppelin/ui-example-basic-react-app test:browser`, port 3100 or `E2E_PORT`). Use this skill to prove behaviour; add an e2e spec when the behaviour needs a permanent guard.

## Launch

```bash
S=.claude/skills/verify-uikit-gallery
$S/scripts/launch.sh            # builds the consumed packages, then starts Vite
$S/scripts/launch.sh --no-build # only when doctor says every dist/ is fresh
```

- Starts Vite on `http://127.0.0.1:3200`. Set `VERIFY_PORT=<port>` on every script call to use another port; each port is a separate instance, so two checkouts can run side by side.
- Ready means the script printed `launch: READY at <url>`. It waits up to 120 s for HTTP 200 (and fails with the log tail if Vite never answers), then loads the page in headless Chromium and requires the `OpenZeppelin UI` heading and the `Overview` page to render with no page errors. A cold start takes 10-60 s while Vite pre-bundles dependencies.
- The build step runs `pnpm --filter "@openzeppelin/ui-example-basic-react-app^..." build`: every workspace package the gallery imports, not the app itself. The gallery imports `@openzeppelin/ui-*` from each package's `dist/`, never `src/`.
- After editing package source while the instance runs, rebuild only that package (`pnpm --filter @openzeppelin/ui-components build`). Vite reloads the page. Run doctor again before the next drive.
- Needs installed dependencies (`pnpm install` at the root) and Playwright's Chromium (`pnpm --filter @openzeppelin/ui-example-basic-react-app exec playwright install chromium` if a drive reports a missing browser).
- The scripts call `git`, `node`, `pnpm`, `curl`, `lsof`, `ps` and `pgrep`. They are standard on macOS. On a slim Linux image, install `curl`, `lsof` and `procps` first.
- No data dir, seed or auth: the gallery keeps state in memory and in the browser profile, and every drive gets a fresh browser context.
- The build plus a live dev server and a browser is a heavy job. On a shared machine, start it through whatever queue the machine uses for heavy runs, keep the session short, and run cleanup as soon as the proof is captured.

Launch refuses to start when this checkout already has an instance on the port, or when anything else holds the port. Never drive an instance this skill did not start.

## Doctor

```bash
$S/scripts/doctor.sh
```

Read-only. Run it before the first drive, after any failed drive, and after a rebuild. It checks:

- the recorded Vite PID is alive, is Vite, serves this checkout's `examples/basic-react-app`, and owns the port;
- `GET /` returns the gallery HTML;
- every consumed package that ships from `dist/` has a `dist/` newer than its `src/`, test files excluded. A `stale build` line prints the rebuild command. Driving a stale build proves nothing about your change. `@openzeppelin/ui-styles` ships its CSS from source, so Vite picks up style edits without a rebuild.
- a headless browser renders the shell without page errors.

It also prints `HEAD` and the number of uncommitted paths, so you know which code the instance runs.

## Drive

`scripts/gallery.mjs` uses the example app's own Playwright install. It has three commands.

```bash
node $S/scripts/gallery.mjs check
node $S/scripts/gallery.mjs snap --demo "LoadingButton" --category "Data Display" [--theme dark] [--width 390 --height 844]
node $S/scripts/gallery.mjs run $S/journeys/form-submit.mjs [--name my-proof] [--no-video]
```

- `check`: loads the shell and fails on page errors.
- `snap`: opens one demo page and captures the viewport and the full page, each as a screenshot plus an ARIA snapshot of `<main>`. Use it to look at a page, not as proof that an interaction works.
- `--name` (and the `--demo` default for `snap`) becomes the evidence folder suffix, reduced to lowercase letters, digits and dashes.
- `run`: runs a journey file, which is how you prove a behaviour. Records video, a numbered step journal, captures, console errors and git state. Exits `1` on the first failed assertion and captures a `failure` screenshot.

A journey is an ES module whose default export receives `{ page, expect, gallery, step, capture }`:

```js
export default async function ({ page, expect, gallery, step, capture }) {
  await gallery.open(); // loads the URL, waits for the shell
  step('Open Component Gallery > Data Display > Badge'); // one journal line per user action
  await gallery.goTo('Badge', { category: 'Data Display' });
  const demo = gallery.section('Badge'); // <section> with that exact <h2>
  await expect(demo).toBeVisible();
  await capture('badges', { locator: demo }); // NN-badges.png + NN-badges.aria.yml
}
```

- `gallery.goTo(label, { category })` clicks the sidebar button with that exact label, first opening the mobile drawer when the window is narrow and expanding the collapsible group when `category` is given. It then waits for the button's `aria-current="page"`. Integration pages (`Overview`, `Network Management`, `Name Resolution`, ...) and `Account Alias` need no category.
- `gallery.section(heading)` scopes queries to one demo page. Most pages use the sidebar label as the `<h2>`. Exceptions are in each feature file.
- `gallery.setTheme('dark' | 'light')` clicks the header `Dark mode` toggle until `aria-pressed` matches.
- `expect` is Playwright's. Use web-first assertions (`toBeVisible`, `toHaveAttribute`, `toContainText`), not sleeps.
- Prefer `getByRole` with accessible names. Sidebar items are `button`s with exact labels. The header has `heading` level 1 `OpenZeppelin UI`, the `Dark mode` toggle (`data-testid="theme-toggle"`) and the network switcher (a `button` whose name is the active network label).
- There are no URL routes. The active page is in-memory state, so every drive starts at `Overview` and navigates through the sidebar.

Write task-specific journeys in a scratch directory. Commit a journey under `$S/journeys/` only when it covers a mapped feature.

The feature map in `features/` lists what to drive for each user-facing area. Read `features/README.md` first.

## Evidence

Each `snap` or `run` writes `.verify/evidence/<UTC timestamp>-<name>/` (gitignored; a second run in the same second gets a `-2` suffix) and prints the path:

- `journal.md`: numbered user actions, the captures taken after each, and the verdict;
- `NN-<name>.png` and `NN-<name>.aria.yml`: screenshot and ARIA snapshot per capture;
- `video/*.webm`: the whole drive (`run` only, unless `--no-video`);
- `console.log`: page errors and console errors and warnings during the drive;
- `meta.json`: URL, `HEAD`, branch, uncommitted paths, timestamps, verdict.

Proof standards:

- Drive the real user path: sidebar, buttons, keyboard, typing. Never call store setters, `page.evaluate` state changes or test-only hooks to reach a state.
- Capture the state before and after the action, not only the final screen. One `capture` per meaningful state change.
- Assert the observable result in the journey (text, ARIA state, enabled/disabled, focus). A screenshot with no assertion is an illustration, not a proof.
- Check side effects the user can observe: rendered submitted data, `aria-pressed` and the `<html>` class after a theme change, values that survive a reload in the same context.
- Read `console.log`. A new page error or React warning during the drive is a finding even when the journey passes.
- Name the feature ID and the entry point in the `step` text, so the journal maps back to `features/`.
- The gallery's wallet, RPC and name-resolution demos call real public endpoints. Treat a network failure as unverified, never as a pass, and never mock it to get a green run.

## Cleanup

```bash
$S/scripts/cleanup.sh   # same VERIFY_PORT as launch
```

Stops the Vite PID that launch recorded, along with its child processes, but only while that PID is still Vite serving this checkout's `examples/basic-react-app`. It always removes `.verify/state/<port>/`. It never kills by process name and never touches `.verify/evidence/`. If it warns that the port is still held, something else owns it: leave it alone. Run cleanup after every failed iteration too, then launch again.

## Helpers

| Script                | Invocation                                           | Does                                                           |
| --------------------- | ---------------------------------------------------- | -------------------------------------------------------------- |
| `scripts/launch.sh`   | `$S/scripts/launch.sh [--no-build]`                  | Build consumed packages, start Vite, wait for a rendered shell |
| `scripts/doctor.sh`   | `$S/scripts/doctor.sh`                               | Read-only health and freshness checks                          |
| `scripts/gallery.mjs` | `node $S/scripts/gallery.mjs check \| snap \| run`   | Drive Chromium and write evidence                              |
| `scripts/cleanup.sh`  | `$S/scripts/cleanup.sh`                              | Stop what launch started, keep evidence                        |
| `journeys/*.mjs`      | `node $S/scripts/gallery.mjs run $S/journeys/<file>` | Proven journeys for mapped features                            |

All honour `VERIFY_PORT` (default `3200`). `gallery.mjs` also accepts `--url` or `VERIFY_URL`.

## Verify in a consumer app

To see a UIKit change inside a real consumer (UI Builder, Role Manager), link this checkout into that repo with the `oz-ui-dev` CLI shipped here (`packages/dev-cli`). The consumer must already be set up for it: `@openzeppelin/ui-dev-cli` installed, a `.openzeppelin-dev.json`, the `.pnpmfile.cjs` hook and the `dev:local` / `dev:npm` scripts. A consumer without them needs `pnpm add -D @openzeppelin/ui-dev-cli` and then `pnpm exec oz-ui-dev init --project "$PWD" --family ui`, which writes those files and scripts (see `packages/dev-cli/README.md`). That setup is a change to the consumer repo; make it there, not as part of a verification run. In a set-up consumer checkout:

```bash
LOCAL_UI_PATH=/abs/path/to/this/checkout pnpm dev:local   # builds UIKit here, packs tarballs, reinstalls there
pnpm exec oz-ui-dev status --project "$PWD" --json        # expect the ui family to report local
# ... run and drive the consumer with its own verification skill or dev command ...
pnpm dev:npm                                               # restore published packages
```

- `dev:local` defaults `LOCAL_UI_PATH` to `../openzeppelin-ui`. From a worktree, always pass the absolute path or you link a different checkout.
- Some consumers' `dev:local` scripts also link adapters (`--family adapters`) and expect `LOCAL_ADAPTERS_PATH`. Read that repo's `package.json`.
- The reinstall can fail on pnpm's `minimumReleaseAge` gate when registry metadata lacks a publish time. `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm dev:local` bypasses it for that run.
- Always run `pnpm dev:npm` afterwards. It rewrites the consumer's install, so never leave it linked.

This flow has not been exercised by this skill's proof run. Treat it as documented, not proven.

## Gotchas

- `examples/basic-react-app/vite.config.js` may exist as a gitignored, stale compile output. Vite would load it instead of `vite.config.ts`, which is why launch passes `--config vite.config.ts`. Do the same if you start Vite by hand.
- The Vite config sets `server.open: true`. Launch sets `BROWSER=none` so no desktop browser opens. Do the same if you start Vite by hand.
- Ports: `3000` is Vite's configured default, `3100` the e2e suite's. This skill uses `3200` to avoid both.
- The first load after launch can trigger Vite's dependency re-optimisation and a full reload. `gallery.open()` waits for the shell, so don't add sleeps.
- Below 1280 px (Tailwind's `xl` breakpoint), the sidebar moves into the `Navigation menu` drawer, opened by the header's `Open menu` button. `goTo` opens the drawer itself when that button is visible, so `--width 390 --height 844` works with the same calls.
- The theme is persisted by `next-themes` in `localStorage` (`theme`), which lasts only for that browser context.
