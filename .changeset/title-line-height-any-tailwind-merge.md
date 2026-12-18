---
'@openzeppelin/ui-components': patch
---

`DialogTitle`, `Label`, `CardTitle`, `AlertTitle` and the `SidebarSection` title keep the same line height on every tailwind-merge version that ui-utils allows. With tailwind-merge 3.7, a text size passed in `className` no longer brought its own line height: `<DialogTitle className="text-xl">` dropped from 28px to 20px, and `<CardTitle className="text-lg">` from 28px to 18px. A text size passed in `className` brings its own line height again, a `leading-*` class still wins, and the components look as they did without a `className`. A size with a variant prefix, such as `md:text-xl`, now also brings its own line height; before, `leading-none` stayed and won, on every tailwind-merge version. Fixes #283.
