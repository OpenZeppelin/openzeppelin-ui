---
'@openzeppelin/ui-components': patch
---

`WizardLayout`: below 768px the `vertical` and `scrollable` variants show the horizontal stepper above the step body instead of the 220px side rail, so the step body gets the full width on phones. From 768px up the layout is unchanged. The stepper keeps its step buttons, accessible names, `aria-current` and Tab order, and crossing the breakpoint keeps the step body mounted, with what the user typed. Without `window.matchMedia` (server render, jsdom) the side rail renders as before, unless the test setup mocks `matchMedia`: a mock that returns `matches: false` for every query gets the top stepper, with the same roles and names. Fixes #286.
