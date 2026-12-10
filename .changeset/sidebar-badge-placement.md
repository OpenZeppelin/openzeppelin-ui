---
'@openzeppelin/ui-components': minor
---

`SidebarButton`: new optional `badgePlacement` prop, `'inline'` (default) or `'below'`. With `'below'` the badge sits on its own line under the label, aligned with the label text, and the label keeps the full row width. A label such as "Open Accounts" next to a "Coming Soon" badge then shows in full in a 289px sidebar instead of truncating. This is close to how badges looked before 3.14.0. A `trailing` element stays at the right edge of the row, and a row without a badge looks the same in both placements. The accessible name and `aria-current` are unchanged. Also exports the `SidebarBadgePlacement` type. Resolves #282: by decision the default stays inline, so existing sidebars look the same, and the mobile drawer keeps the `bg-sidebar` token. `badgePlacement="below"` is the opt-in for the earlier badge layout.
