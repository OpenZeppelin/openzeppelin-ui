# UIKit gallery verification map

This directory is the maintained source for verifying what a user sees in the UIKit example gallery (`examples/basic-react-app`). Read this index before driving the app, then use the matching feature file as the recipe. `S` below is `.claude/skills/verify-uikit-gallery`.

## Baseline preconditions

- `$S/scripts/launch.sh` printed `launch: READY at http://127.0.0.1:3200` (or your `VERIFY_PORT`).
- `$S/scripts/doctor.sh` prints `doctor: healthy`, including the `dist/` freshness check.
- Viewport is 1440 x 900 (the `gallery.mjs` default), so the desktop sidebar is visible.
- Every drive starts in a fresh browser context: light theme, the `Overview` page, network `Ethereum - Sepolia`.
- Never drive an instance this skill did not start.

## Driving conventions

- Drive through `node $S/scripts/gallery.mjs run <journey>` for proofs and `snap` for a look.
- Reach pages with `gallery.goTo(<sidebar label>, { category: <group title> })`. Gallery groups are `Inputs`, `Feedback`, `Layout`, `Data Display` and `Forms`. Integration pages and `Account Alias` take no category.
- Prefer `getByRole` and exact accessible names over CSS classes or DOM position. Scope to `gallery.section(<h2>)` when a page repeats a control.
- Treat every quoted label as literal.
- The gallery has no server-side state: closing the browser context resets everything.

## Proof and skip reporting

- Capture the state before and after each user action, not only the final screen.
- Assert the observable result in the journey. A capture without an assertion is not proof.
- Read `console.log` in the evidence folder. A new page error is a finding even when the journey passes.
- Name the feature ID and entry point in each `step` line.
- Report an unreachable path with the attempted command and the unmet precondition (for example no network access for RPC-backed demos).
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behaviour. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behaviour.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with gallery.mjs` starts with `Preconditions:` and uses labelled bullets that pair each user action with the exact call and the observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, commands and observable proof.

## Features

- [Gallery navigation](./gallery-navigation.md): sidebar pages, collapsible groups, current-page state, the mobile drawer.
- [Theme toggle](./theme-toggle.md): light and dark mode from the header, persisted across reloads.
- [Network switcher](./network-switcher.md): header network menu across EVM and Stellar, reflected on Network Management.
- [Forms](./forms.md): the `Form` demo's validation and submission. Proven journey: `$S/journeys/form-submit.mjs`.
