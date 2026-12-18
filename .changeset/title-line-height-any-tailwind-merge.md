---
'@openzeppelin/ui-components': patch
---

`DialogTitle`, `Label`, `CardTitle`, `AlertTitle` and the `SidebarSection` title have the same line height on every tailwind-merge version that ui-utils allows. Before, a text size passed in `className` gave a different line height depending on the version: `<DialogTitle className="text-xl">` got 28px with tailwind-merge 3.6 and 20px with 3.7. Now the titles and `Label` keep a line height equal to their font size for any text size passed in `className`, including one with a variant prefix such as `md:text-xl`, so that title is 20px on both versions. The `SidebarSection` title keeps its 16px line height. A `leading-*` class in `className` still sets the line height, and nothing changes without a `className`. A size with no theme line height, such as `text-[10px]`, takes the line height from its parent, as it did with tailwind-merge 3.6. Fixes #283.
