---
'@openzeppelin/ui-utils': patch
---

`validateSnapshot` (and so `serializeSnapshot` and `deserializeSnapshot`) checks the new `admin` field the same way as `ownership`: when present, its `admin` must be an address or `null`.
