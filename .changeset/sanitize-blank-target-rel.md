---
'@openzeppelin/ui-utils': patch
---

`sanitizeHtml`: a link that keeps `target="_blank"` now always has `rel="noopener noreferrer"`. The two tokens are added to any `rel` already there, without duplicating tokens that differ only in case, and an `opener` token is removed because it would undo `noopener`. Links without `target="_blank"` come out as before. Fixes #284. Thanks to @Slayerp1, who proposed a fix for this first in #302.
