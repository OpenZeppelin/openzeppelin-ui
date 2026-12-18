---
'@openzeppelin/ui-components': minor
---

`SidebarGroup`: new optional `collapseIndicator` prop, `'chevron'` (default) or `'icon-swap'`. With `'icon-swap'` a group shows only its `icon` at rest, and while the trigger is hovered or has keyboard focus the chevron takes the icon's place in the same slot, rotated when the group is open, so the row no longer draws two icons side by side. A group without an `icon` keeps the chevron. Icon and chevron are decorative (`aria-hidden`) and the trigger's `aria-expanded` is unchanged. Under `prefers-reduced-motion: reduce` the swap and rotation happen without a transition. The default renders the same markup as before, so existing sidebars look the same. Also exports the `SidebarGroupCollapseIndicator` type. Addresses #274.
