# Forms

The `Form` demo shows a react-hook-form form built from kit fields: a username and an email with inline validation messages, a network select, and a `Submit` button that stays disabled until the form is valid. Submitting renders the submitted values as JSON under `Submitted Data`.

## Sub-features

- `form-validate` shows inline messages for a short username and a malformed email while the user types.
- `form-gate` keeps `Submit` disabled until every field is valid.
- `form-select` picks a network from the kit `Select` popup.
- `form-submit` renders the submitted values under `Submitted Data`.

## How to get to it (user POV)

- Sidebar: Component Gallery > `Forms` > `Form`.
- The other `Forms` pages (`FormFields`, `AddressField`, `AddressListField`, `Calendar`, `DateRangePicker`) are separate demos with their own fields, not covered here yet.

## Driving it with gallery.mjs

Preconditions:

- Baseline state from the README. The proven journey is `$S/journeys/form-submit.mjs` and covers every bullet below.

- **Open the demo.** Call `gallery.goTo('Form', { category: 'Forms' })` and scope with `gallery.section('Form')`. The section shows textboxes `Username` and `Email`, a combobox `Network` and a disabled `Submit` button.
- **Invalid input.** Fill `Username` with `ab` and `Email` with `not-an-email`. `Username must be at least 3 characters` and `Invalid email address` appear, and `Submit` stays disabled.
- **Valid input.** Fill `Username` with `alice` and `Email` with `alice@example.com`, click combobox `Network`, then click option `Stellar` (the popup renders outside the section, so query options on `page`). Both messages disappear and `Submit` becomes enabled.
- **Submit.** Click `Submit`. A level-3 heading `Submitted Data` appears with JSON containing `"username": "alice"`, `"email": "alice@example.com"` and `"network": "stellar"`.
- **Proof.** Run `node $S/scripts/gallery.mjs run $S/journeys/form-submit.mjs`. Expect `gallery: PASS` and captures `01-empty-form`, `02-validation-errors`, `03-valid-form` and `04-submitted-data`.

## Gotchas

- The form validates `onChange`, so messages appear as you type, not on blur or submit. Use `fill`, which fires input events. Setting values by script bypasses validation.
- `Submit` is `disabled` until the whole form is valid, so a click on it while invalid does nothing. Assert `toBeDisabled` instead of clicking.
- The select option list is a portal at the end of `<body>`. `section.getByRole('option')` finds nothing.
- The `Usage` code block below the form also contains the word `Submit`. Use `getByRole('button', { name: 'Submit', exact: true })`.
