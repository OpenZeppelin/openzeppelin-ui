---
'@openzeppelin/ui-components': patch
---

`NetworkSelector`: the popover grows to fit its rows again, so a row with two chips (network type and a label such as "Self-host required") no longer cuts the network name down to a single letter in a narrow trigger. The popover stays at least as wide as the trigger (and 240px) and never wider than the viewport. A name shows in full up to 16rem; only a longer one gets an ellipsis. Chips stay whole on one line. Fixes #291.
