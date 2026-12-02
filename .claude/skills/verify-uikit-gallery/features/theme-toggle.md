# Theme toggle

The header's `Dark mode` button switches the whole gallery between the light and dark kit themes. The choice survives a reload in the same browser. Most contrast and dark-variant fixes in UIKit are proven by toggling this and inspecting the changed component.

## Sub-features

- `theme-dark` switches to dark: the button is pressed and the page uses the dark palette.
- `theme-light` switches back to light.
- `theme-persist` keeps the chosen theme after a reload.

## How to get to it (user POV)

- Click the `Dark mode` button in the header (moon icon when light, sun icon when dark).
- `gallery.mjs snap --theme dark` and `gallery.setTheme('dark')` use the same button.

## Driving it with gallery.mjs

Preconditions:

- Baseline state from the README: light theme, toggle not pressed.

- **Initial state.** After `gallery.open()`, `page.getByRole('button', { name: 'Dark mode' })` has `aria-pressed="false"` and `page.locator('html')` lacks the class `dark`.
- **Switch to dark.** Click `Dark mode`, or call `gallery.setTheme('dark')`. The button has `aria-pressed="true"` and `<html>` has the class `dark`.
- **Reload.** Call `page.reload()`, then `gallery.open()`. The button is still pressed and `<html>` still has `dark`.
- **Switch back.** Click `Dark mode` again. `aria-pressed="false"` and `<html>` loses `dark`.
- **Proof.** Capture the component under test in both themes with `capture('<component>-light', { locator })` and `capture('<component>-dark', { locator })`. For a one-off look, run `node $S/scripts/gallery.mjs snap --demo "Badge" --category "Data Display" --theme dark`.

## Gotchas

- The toggle renders unpressed for the first frame, before the stored theme is read. Assert `aria-pressed` with `expect`, which retries, not with a single read.
- Theme is stored in the browser context's `localStorage`. Each `gallery.mjs` invocation starts light again.
- Some dark-mode bugs only show on hover or focus. Hover or focus the element before capturing.
