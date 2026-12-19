---
'@openzeppelin/ui-components': patch
---

`DescriptionList` with `layout="inline"` no longer lets a narrow value run into its label or out of its pair. From `sm` up, the label and the value share a wrapping row: the label wraps first, a value keeps its longest word (such as "ONCHAINID" or a `Badge`) beside the label, and a value with no room beside the wrapped label moves under it, as `inline` already does below `sm`. Pairs that fit look as before. Fixes #273.
