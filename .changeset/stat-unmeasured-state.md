---
'@openzeppelin/ui-components': minor
---

Add `Stat`, a single figure with a label, a value and an optional note beside or under it (`notePlacement`). With no value it is unmeasured: it shows a dash and a short reason (`unmeasuredReason`, default "Not measured yet") instead of a made-up number. `0` counts as a measured value. The stat is a group named by its label and described by its note or reason. Part of #272.
