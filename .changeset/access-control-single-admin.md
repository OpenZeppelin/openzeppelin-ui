---
'@openzeppelin/ui-types': minor
---

Access control types can describe a contract governed by a single admin, such as a Stellar Asset Contract. All new fields are optional.

- `AccessControlCapabilities` gains `hasSingleAdmin`, `hasOneStepAdminTransfer` (the admin is replaced at once, with no acceptance step or expiration; never set together with `hasTwoStepAdmin`) and `labels`.
- New `AccessControlLabels` carries display text from the adapter: the contract type, feature badges, and the admin's name and description.
- `AdminInfo` gains `adminAddressKind` (new `AdminAddressKind`: `'account' | 'contract'`), so the UI can tell when a connected wallet cannot act as the admin.
- `AccessSnapshot` gains `admin`, next to `ownership`.
