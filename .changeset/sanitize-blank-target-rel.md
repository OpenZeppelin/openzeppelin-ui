---
'@openzeppelin/ui-utils': patch
---

`sanitizeHtml` adds `rel="noopener noreferrer"` to links it keeps with `target="_blank"`, merged with any `rel` already given (an `opener` token is dropped).
