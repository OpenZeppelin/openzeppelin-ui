# Gallery navigation

The gallery is one page with a left sidebar. Choosing a sidebar item swaps the demo shown in `<main>` and marks that item as the current page. Component Gallery items live in collapsible groups, and the group holding the current page stays open. Below 1280 px the same sidebar moves into a drawer opened from the header.

## Sub-features

- `nav-integration` opens Integration pages (`Overview`, `Architecture`, `Type Mapping`, `Wallet Connect`, `Form Renderer`, `Network Management`, `Contract Interactions`, `Name Resolution`).
- `nav-storage` opens `Account Alias` under Storage > Plugins.
- `nav-gallery-group` expands and collapses the `Inputs`, `Feedback`, `Layout`, `Data Display` and `Forms` groups.
- `nav-current` marks exactly one sidebar item `aria-current="page"`.
- `nav-mobile` opens the `Navigation menu` drawer and closes it after a choice.

## How to get to it (user POV)

- Desktop: click items in the left sidebar.
- Narrow window: click the header's `Open menu` button, then an item in the drawer.

## Driving it with gallery.mjs

Preconditions:

- Baseline state from the README.

- **Default page.** Call `gallery.open()`. The `Overview` sidebar button has `aria-current="page"` and `<main>` shows the heading `What you can build`.
- **Integration page.** Call `gallery.goTo('Network Management')`. `Network Management` becomes the current page and `<main>` shows the level-2 heading `Network Components`.
- **Gallery group.** Click the `Data Display` button. Its `aria-expanded` becomes `true` and its items (`AddressDisplay` to `LoadingButton`) become visible. `gallery.goTo('LoadingButton', { category: 'Data Display' })` does both steps and leaves `gallery.section('LoadingButton')` visible.
- **Group stays open.** Click the `Data Display` button again while `LoadingButton` is current. The group stays expanded because it holds the current page.
- **Mobile drawer.** Run with `--width 390 --height 844`. The desktop sidebar is hidden and the header shows `Open menu`. `gallery.goTo('Badge', { category: 'Data Display' })` clicks `Open menu`, waits for the dialog `Navigation menu`, then picks the item. The drawer closes and `gallery.section('Badge')` is visible. One-off look: `node $S/scripts/gallery.mjs snap --demo Badge --category "Data Display" --width 390 --height 844`.
- **Proof.** Capture before and after each switch with `capture('<page>')`. The ARIA snapshot of `<main>` shows the new page's headings.

## Gotchas

- The drawer always exists in the DOM, so its items duplicate the desktop sidebar. While closed it is `aria-hidden`, so role queries ignore it. Text queries (`getByText`) do not, and may match a hidden copy.
- Several labels are prefixes of others (`Form` and `FormFields`, `Select` and `SearchableMultiSelect`). Always pass `exact: true`, as `goTo` does.
- Not every page's `<h2>` equals its sidebar label (`Network Management` shows `Network Components`, `Overview` has several `<h2>`s). Check the page before scoping with `gallery.section`.
- There are no URLs per page. A reload returns to `Overview`.
