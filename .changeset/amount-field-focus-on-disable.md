---
'@openzeppelin/ui-components': patch
---

`AmountField`: a field that turns read-only while focused keeps the text as typed. With `formatOnBlur`, the browser's blur, which newer Chromium sends a frame after the field is disabled, no longer reformats it. With `groupedDisplay`, a field disabled and re-enabled before that blur still has focus and shows its plain text again.
