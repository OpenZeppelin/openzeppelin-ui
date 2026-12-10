---
'@openzeppelin/ui-components': patch
---

`NetworkSelector`: the popover grows to fit its rows again, so a row with two chips (network type and a label such as "Self-host required") no longer cuts the network name down to a single letter in a narrow trigger. The popover stays at least as wide as the trigger (and 240px) and grows up to the wider of the trigger and 28rem, never past the viewport. Names use the full width and get an ellipsis only once the popover is at that cap. Chips stay whole on one line. Fixes #291.
