# @openzeppelin/ui-renderer

## 3.5.0

### Minor Changes

- [#307](https://github.com/OpenZeppelin/openzeppelin-ui/pull/307) [`920dbee`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/920dbee96a02201231d9d843c0d10c44a128ee5a) Thanks [@pasevin](https://github.com/pasevin)! - `rendererConfig` now gives exported apps `react` and `react-dom` `^19.3.1`, the renderer's own floor, instead of `^19.0.0`. It also raises `react-hook-form` to `^7.79.0`, `class-variance-authority` to `^0.7.1`, `clsx` to `^2.1.1`, and the `@radix-ui/react-label`, `react-slot`, `react-checkbox`, `react-radio-group` and `react-progress` ranges to the releases the kit installs.

- [#301](https://github.com/OpenZeppelin/openzeppelin-ui/pull/301) [`ea4ba49`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/ea4ba49047e687102156522ac39da855803bbb7c) Thanks [@pasevin](https://github.com/pasevin)! - Raise the `react` and `react-dom` dependency floor to `^19.3.1`, so both install at the same version. Apps that use `@openzeppelin/ui-renderer` must install `react` and `react-dom` 19.3.1 or later.

### Patch Changes

- [#301](https://github.com/OpenZeppelin/openzeppelin-ui/pull/301) [`ea4ba49`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/ea4ba49047e687102156522ac39da855803bbb7c) Thanks [@pasevin](https://github.com/pasevin)! - Update the Radix UI primitives to their latest in-range releases. All of them still share one copy of the layering internals, which now include `@radix-ui/utils` (it replaces the `aria-hidden` package).
- Updated dependencies [[`ea4ba49`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/ea4ba49047e687102156522ac39da855803bbb7c), [`ea4ba49`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/ea4ba49047e687102156522ac39da855803bbb7c)]:
  - @openzeppelin/ui-components@3.15.1

## 3.4.3

### Patch Changes

- [#263](https://github.com/OpenZeppelin/openzeppelin-ui/pull/263) [`f8662f8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f8662f811696a3060252304b9e0af29a459b3774) Thanks [@pasevin](https://github.com/pasevin)! - `AddAliasDialog`: the network selector is now named by its "Network" label, so screen readers announce it, and adding an alias with name resolution on no longer logs React's "Cannot update a component while rendering a different component" warning.

  Behaviour change: the selector's trigger gains that accessible name.

- Updated dependencies [[`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`f8662f8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f8662f811696a3060252304b9e0af29a459b3774), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`5416c2a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/5416c2af8712f11d6de468d5b9e546f5821c43fe), [`f8662f8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f8662f811696a3060252304b9e0af29a459b3774), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`5416c2a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/5416c2af8712f11d6de468d5b9e546f5821c43fe), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`f8662f8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f8662f811696a3060252304b9e0af29a459b3774), [`5416c2a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/5416c2af8712f11d6de468d5b9e546f5821c43fe), [`f8662f8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f8662f811696a3060252304b9e0af29a459b3774), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`f8662f8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f8662f811696a3060252304b9e0af29a459b3774), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`5416c2a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/5416c2af8712f11d6de468d5b9e546f5821c43fe), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`5416c2a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/5416c2af8712f11d6de468d5b9e546f5821c43fe), [`f8662f8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f8662f811696a3060252304b9e0af29a459b3774), [`f8662f8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f8662f811696a3060252304b9e0af29a459b3774), [`f8662f8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f8662f811696a3060252304b9e0af29a459b3774), [`f8662f8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f8662f811696a3060252304b9e0af29a459b3774), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`5416c2a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/5416c2af8712f11d6de468d5b9e546f5821c43fe), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`5416c2a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/5416c2af8712f11d6de468d5b9e546f5821c43fe), [`5416c2a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/5416c2af8712f11d6de468d5b9e546f5821c43fe), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832), [`fbb883f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/fbb883f175f6867e4ef745d956e3eaa1ef0d4832)]:
  - @openzeppelin/ui-components@3.14.0
  - @openzeppelin/ui-types@3.6.0

## 3.4.2

### Patch Changes

- [#214](https://github.com/OpenZeppelin/openzeppelin-ui/pull/214) [`ddd681e`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/ddd681eaaeef9fc1e30645e84f1b0e471626979a) Thanks [@pasevin](https://github.com/pasevin)! - Ship the AGPL-3.0 licence text inside each published package.

  The repository has a root `LICENSE`, but npm does not walk up to the repository root
  when packing, and these packages declare narrow `files` arrays (`dist`,
  `README.md`). So every published tarball carried an AGPL-3.0 declaration in its
  `package.json` with no accompanying licence text — confirmed with
  `npm pack --dry-run`, which listed no `LICENSE` entry.

  Each published package now has its own copy, which npm includes automatically.

- Updated dependencies [[`ddd681e`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/ddd681eaaeef9fc1e30645e84f1b0e471626979a)]:
  - @openzeppelin/ui-components@3.8.3
  - @openzeppelin/ui-react@3.3.2
  - @openzeppelin/ui-types@3.5.2
  - @openzeppelin/ui-utils@4.0.1

## 3.4.1

### Patch Changes

- Updated dependencies [[`f7498bc`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f7498bce0eb6952dd08c516b16147b08a28c05d8)]:
  - @openzeppelin/ui-utils@4.0.0
  - @openzeppelin/ui-types@3.5.1
  - @openzeppelin/ui-components@3.8.2
  - @openzeppelin/ui-react@3.3.1

## 3.4.0

### Minor Changes

- [#195](https://github.com/OpenZeppelin/openzeppelin-ui/pull/195) [`b56165d`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/b56165d7c3145faaf4b875df6d01339df544241d) Thanks [@pasevin](https://github.com/pasevin)! - Add optional network-scoped ENS resolution so forward and reverse lookups can follow a selected network (e.g. Address Book Add Alias dropdown) without switching the wallet-global active network.

  `useRuntimeNameResolver(scopedNetwork?)` and `useResolveAddress(..., { network })` load the target runtime via `RuntimeProvider.getRuntimeForNetwork`, sharing the same SF-2 cache keys (INV-119). `AddressNameResolutionProvider`, `ResolvedAddressFieldPreviewWithNameResolution`, and `AddAliasDialog` accept an optional `network` prop. Deprecated aliases: `useNetworkNameResolver`, `useNetworkResolveAddress`.

### Patch Changes

- [#195](https://github.com/OpenZeppelin/openzeppelin-ui/pull/195) [`b56165d`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/b56165d7c3145faaf4b875df6d01339df544241d) Thanks [@pasevin](https://github.com/pasevin)! - Use `AddressFieldWithResolvedPreview` from `@openzeppelin/ui-components` and `ResolvedAddressFieldPreviewWithNameResolution` from `@openzeppelin/ui-renderer` for the Address Book add-alias ENS preview. Removes the duplicated renderer-local preview component.

- Updated dependencies [[`b56165d`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/b56165d7c3145faaf4b875df6d01339df544241d), [`b56165d`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/b56165d7c3145faaf4b875df6d01339df544241d)]:
  - @openzeppelin/ui-components@3.8.0
  - @openzeppelin/ui-react@3.3.0

## 3.3.1

### Patch Changes

- [#193](https://github.com/OpenZeppelin/openzeppelin-ui/pull/193) [`3696502`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/36965021895ea1520e4e8c5845660ff203ee6adb) Thanks [@pasevin](https://github.com/pasevin)! - Use `AddressFieldWithResolvedPreview` from `@openzeppelin/ui-components` and `ResolvedAddressFieldPreviewWithNameResolution` from `@openzeppelin/ui-renderer` for the Address Book add-alias ENS preview. Removes the duplicated renderer-local preview component.

- Updated dependencies [[`3696502`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/36965021895ea1520e4e8c5845660ff203ee6adb)]:
  - @openzeppelin/ui-components@3.7.0

## 3.3.0

### Minor Changes

- [#188](https://github.com/OpenZeppelin/openzeppelin-ui/pull/188) [`b4eab15`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/b4eab1593a31035a54368ae9a845c359377613dc) Thanks [@pasevin](https://github.com/pasevin)! - Add cross-network fallback disclaimer display (initiative 003, SF-2 + SF-3).

  `@openzeppelin/ui-utils` adds pure classifiers `isCrossNetworkFallback` and `getFallbackNetworks` reading only base `ResolutionProvenance` fallback fields (Principle II — no ENS adapter imports), plus copy helpers `networkDisplayName`, `nameResolutionCrossNetworkFallbackMessage`, and `crossNetworkFallbackMessageNames` for mechanism-neutral disclaimer text.

  `@openzeppelin/ui-components` surfaces the disclaimer when the complete fallback triplet is present. **Reverse (`AddressDisplay`):** a small amber `TriangleAlert` icon inline immediately after the verified name; the locked copy appears in a tooltip on hover and keyboard focus via a focusable button whose `aria-label` is the full message. **Forward (`AddressField`):** a muted `role="note"` line under the resolved success template. Both components expose `showCrossNetworkFallbackDisclaimer?: boolean` (default `true`) to suppress presentation entirely. Classification uses SF-2 helpers only; `002` scope-gate behavior (`isChainScopeMismatch` / `scopedToNetworkId`) is unchanged — the disclaimer is additive copy, not a suppression gate. Optional `resolveNetworkLabel` threads through `AddressNameProvider`, `NameResolverProvider`, and related context types.

  `@openzeppelin/ui-renderer` forwards `resolveNetworkLabel` from `AddressNameResolutionProvider`; `TransactionForm` wires a reference resolver via `activeRuntime.networkCatalog`.

### Patch Changes

- Updated dependencies [[`b4eab15`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/b4eab1593a31035a54368ae9a845c359377613dc), [`b4eab15`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/b4eab1593a31035a54368ae9a845c359377613dc), [`b4eab15`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/b4eab1593a31035a54368ae9a845c359377613dc)]:
  - @openzeppelin/ui-utils@3.3.0
  - @openzeppelin/ui-components@3.5.0
  - @openzeppelin/ui-types@3.3.0
  - @openzeppelin/ui-react@3.2.0

## 3.2.0

### Minor Changes

- [#185](https://github.com/OpenZeppelin/openzeppelin-ui/pull/185) [`564235a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/564235ae4408b046ed581b8d5bd0a59af9661dc0) Thanks [@pasevin](https://github.com/pasevin)! - Reverse-resolution display gate in `AddressNameResolutionProvider` now keys on the chain-agnostic base `ResolutionProvenance.scopedToNetworkId` (absent = global/mainnet identity, shows on any network-bound row; present and not equal to the row network = network-local, withheld), replacing the prior wallet-active-network vs row-network suppression. Display-only; no public API change. Complements openzeppelin-adapters 002, which emits `scopedToNetworkId`.

## 3.1.0

### Minor Changes

- [#180](https://github.com/OpenZeppelin/openzeppelin-ui/pull/180) [`290dc8f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/290dc8f751247e3634e0ab9a6e580c2ef60a5d12) Thanks [@pasevin](https://github.com/pasevin)! - Add ENS-aware address input validation and inline resolution (SF-3, Rev-2/3).

  `@openzeppelin/ui-components` gains a headless name-resolution seam: `NameResolverProvider`, `useNameResolver`, and `useInjectedNameResolution` let `AddressField` resolve typed names inline when a forward resolver is injected — submitting the **resolved hex**, never the name, never a silently-coerced hex. The correctness spine is a shadow-state model: the React Hook Form value is the resolved hex, the typed name lives only in local display state, and `field.onChange(hex)` fires at exactly one site, only when resolution succeeds _and_ the resolved name still matches what the user typed. In every other state the value is `''`, so submit is gated by `formState.isValid` with no async validator. Pasted hex addresses pass through and validate exactly as before. Each resolution failure surfaces a distinct, per-code message in a dedicated `aria-live` region, with a retry affordance for transient errors only. The headless `useAddressSuggestionField` hook and presentational `AddressSuggestionList` component are extracted from `AddressField`'s inline dropdown logic so suggestion behavior is shared with zero regression.

  `@openzeppelin/ui-utils` gains two pure, framework-free helpers: `classifyAddressInput` (a dependency-injected, chain-neutral classifier — `empty` / `hex` / `name-candidate` / `malformed`) and `nameResolutionMessageForCode` (a per-code message mapper covering all seven resolution error codes with no generic catch-all — the single i18n seam).

  `@openzeppelin/ui-renderer` keeps the `blockchain-address` field registry mapped to the base `AddressField` (the Rev-1 `ResolvingAddressField` fork is retired). `TransactionForm` mounts `NameResolverProvider` ambiently via `useRuntimeNameResolver` from `@openzeppelin/ui-react`, so dynamic-form address fields gain inline ENS resolution with no integrator registry swap and no `WalletStateProvider` requirement at the field layer.

- [#180](https://github.com/OpenZeppelin/openzeppelin-ui/pull/180) [`290dc8f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/290dc8f751247e3634e0ab9a6e580c2ef60a5d12) Thanks [@pasevin](https://github.com/pasevin)! - Add opt-in ENS name resolution to the AddressBookWidget. A new optional `enableNameResolution` flag (default `false`) gates both the Add-alias dialog's ENS-aware address field (auto-suggest alias from the resolved name) and per-row reverse-ENS display. When the flag is off, neither the dialog seam nor any row reverse-resolution provider mounts — no resolution calls and no `WalletStateProvider` required (backward-compatible default). When the flag is on without a wallet provider, resolution degrades gracefully (unsupported-network / hex fallback) rather than throwing. Existing manual-alias flows, search, and export/import (no auto re-resolution on import) are unchanged.

- [#180](https://github.com/OpenZeppelin/openzeppelin-ui/pull/180) [`290dc8f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/290dc8f751247e3634e0ab9a6e580c2ef60a5d12) Thanks [@pasevin](https://github.com/pasevin)! - Add reverse-ENS address display (SF-4, Rev-2/3).

  `@openzeppelin/ui-components` `<AddressDisplay>` gains an optional, purely presentational `avatar?: React.ReactNode` leading slot (rendered before the label/address block, vertically centered) and now exports its `AddressDisplayProps` type. The synchronous value seam `AddressNameProvider` / `useAddressName` lets descendants read a pre-resolved `ResolvedName` without importing capabilities — progressive enhancement: the correct hex renders immediately, and the name + avatar swap in only when the supplied record is forward-verified; every other state degrades to truncated hex. Both changes are additive: when `avatar` is omitted — its default, and the value at every existing call-site — the rendered DOM and layout are byte-for-byte identical to before, in both the labeled and unlabeled branches. The component stays chain-agnostic (the slot is a `ReactNode`, not a capability).

  `@openzeppelin/ui-renderer` gains `AddressNameResolutionProvider` — an async→sync bridge that owns `useResolveAddress` (SF-2) and feeds descendant `<AddressDisplay>` instances through `AddressNameProvider`. Label precedence is explicit `label` > address-book alias > forward-verified ENS name > hex. `EoaConfigDetails` always wraps the base `<AddressDisplay>` in this provider; `AliasRow` mounts it only when `enableNameResolution` is on (flag off = byte-identical, no provider). The Rev-1 `ResolvedAddressDisplay` component is retired.

### Patch Changes

- Updated dependencies [[`290dc8f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/290dc8f751247e3634e0ab9a6e580c2ef60a5d12), [`290dc8f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/290dc8f751247e3634e0ab9a6e580c2ef60a5d12), [`290dc8f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/290dc8f751247e3634e0ab9a6e580c2ef60a5d12), [`290dc8f`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/290dc8f751247e3634e0ab9a6e580c2ef60a5d12)]:
  - @openzeppelin/ui-utils@3.2.0
  - @openzeppelin/ui-components@3.4.0
  - @openzeppelin/ui-types@3.2.0
  - @openzeppelin/ui-react@3.1.0

## 3.0.1

### Patch Changes

- [#171](https://github.com/OpenZeppelin/openzeppelin-ui/pull/171) [`0abe1fb`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/0abe1fb233d4f3ab1793fae873f79a9d4ec8a861) Thanks [@pasevin](https://github.com/pasevin)! - chore(deps): resolve Dependabot security alerts for transitive dependencies

  Update the workspace `pnpm` overrides so vulnerable transitive dependencies resolve to patched versions:
  - `protobufjs` &rarr; `^7.6.3` (was pinned to `^7.5.5`, still allowed `7.6.x` advisories)
  - `ws` &rarr; `^8.21.0` for the v8 line and `^7.5.11` for the v7 line (was `^8.20.1`)
  - `hono` &rarr; `^4.12.25`
  - `form-data` &rarr; `^4.0.6` (CRLF injection)
  - `ua-parser-js` &rarr; `^2.0.10` (ReDoS)
  - `js-yaml` (v4) &rarr; `^4.2.0` (quadratic-complexity DoS)
  - `uuid` &rarr; `^11.1.1` (missing buffer bounds check)
  - `esbuild` &rarr; `^0.28.1` (dev-server arbitrary file read)
  - `@babel/core` &rarr; `^7.29.6` (arbitrary file read via `sourceMappingURL`)

  `elliptic` (`<= 6.6.1`) has no published fix and remains; it is a low-severity advisory with no upstream patch available.

  These overrides only affect dependency resolution within this monorepo's lockfile and do not change the published packages' declared dependency ranges.

- Updated dependencies [[`0abe1fb`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/0abe1fb233d4f3ab1793fae873f79a9d4ec8a861)]:
  - @openzeppelin/ui-components@3.3.1
  - @openzeppelin/ui-react@3.0.1
  - @openzeppelin/ui-utils@3.1.1

## 3.0.0

### Major Changes

- [#113](https://github.com/OpenZeppelin/openzeppelin-ui/pull/113) [`6f09f66`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/6f09f66fe3e647ae234bb507795e0caa362b29aa) Thanks [@pasevin](https://github.com/pasevin)! - Migrate shared UI packages from monolithic adapter APIs to capability-based runtime APIs.

  BREAKING CHANGE: shared component props, helper types, and React context exports now use
  narrow capability interfaces and runtime-oriented names instead of `ContractAdapter` and
  `FullContractAdapter` surfaces.

### Patch Changes

- Updated dependencies [[`5fc43ce`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/5fc43cead09bff7a54951c2cd9911641158017b9), [`6f09f66`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/6f09f66fe3e647ae234bb507795e0caa362b29aa), [`f88f86b`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/f88f86bb9be61fdb42c58143164df7267671a027)]:
  - @openzeppelin/ui-types@3.0.0
  - @openzeppelin/ui-components@3.0.0
  - @openzeppelin/ui-react@3.0.0
  - @openzeppelin/ui-utils@3.0.0

## 2.0.1

### Patch Changes

- [#132](https://github.com/OpenZeppelin/openzeppelin-ui/pull/132) [`536d982`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/536d9827002b21336fa51de161e55d7503bcac12) Thanks [@pasevin](https://github.com/pasevin)! - fix(renderer): resolve initial addressing in `AddAliasDialog` for the preselected network

  `AddAliasDialog` previously seeded `activeAddressing` from the explicit
  `addressing` prop only. When opened with a preselected network (via
  `currentNetworkId` + `resolveNetwork`) and a `resolveAddressing` resolver, the
  network-specific `AddressingCapability` was never applied until the user
  manually changed the network selector. As a result, `AddressField` had no
  network validator on first render and silently treated any non-empty input as
  valid (e.g., accepting `"adad"` as a valid Stellar Testnet address).

  The open-effect now also calls `resolveAddressing(initialNetwork)` and
  `resolveAddressPlaceholder(initialNetwork)` when the matching resolvers are
  provided, then re-triggers validation on the address field once the validator
  is in place. Behavior with no `initialNetwork`, no resolvers, or an explicit
  `addressing` default is preserved.

## 2.0.0

### Major Changes

- [#113](https://github.com/OpenZeppelin/openzeppelin-ui/pull/113) [`52f2823`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/52f2823734d1a123b607f1ce8804b0f6d57cf728) Thanks [@pasevin](https://github.com/pasevin)! - Migrate shared UI packages from monolithic adapter APIs to capability-based runtime APIs.

  BREAKING CHANGE: shared component props, helper types, and React context exports now use
  narrow capability interfaces and runtime-oriented names instead of `ContractAdapter` and
  `FullContractAdapter` surfaces.

### Patch Changes

- Updated dependencies [[`52f2823`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/52f2823734d1a123b607f1ce8804b0f6d57cf728), [`52f2823`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/52f2823734d1a123b607f1ce8804b0f6d57cf728), [`52f2823`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/52f2823734d1a123b607f1ce8804b0f6d57cf728)]:
  - @openzeppelin/ui-types@2.0.0
  - @openzeppelin/ui-components@2.0.0
  - @openzeppelin/ui-react@2.0.0
  - @openzeppelin/ui-utils@2.0.0

## 1.2.0

### Minor Changes

- [#100](https://github.com/OpenZeppelin/openzeppelin-ui/pull/100) [`4ef354a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/4ef354a1c7da7c31e9ff0e18e617904c5029dc4c) Thanks [@pasevin](https://github.com/pasevin)! - Add optional `onTransactionSuccess` callback to `TransactionForm` so host apps can run side effects (for example analytics) when a transaction completes successfully. The callback receives `network_id`, `ecosystem`, `execution_method`, and optionally `transaction_hash` when the adapter provides one.

### Patch Changes

- Updated dependencies [[`4ef354a`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/4ef354a1c7da7c31e9ff0e18e617904c5029dc4c)]:
  - @openzeppelin/ui-types@1.13.0

## 1.1.1

### Patch Changes

- [#78](https://github.com/OpenZeppelin/openzeppelin-ui/pull/78) [`8c646a8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/8c646a8859ffa8d37cb59499fb5695abd6cb2cb2) Thanks [@pasevin](https://github.com/pasevin)! - Add optional `title` prop to AddressBookWidget for customizable card header

- Updated dependencies [[`8c646a8`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/8c646a8859ffa8d37cb59499fb5695abd6cb2cb2)]:
  - @openzeppelin/ui-types@1.11.1

## 1.1.0

### Minor Changes

- [#76](https://github.com/OpenZeppelin/openzeppelin-ui/pull/76) [`a25f306`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/a25f306ac50c5dfb9dffb23aea6a023b9eaa9e06) Thanks [@pasevin](https://github.com/pasevin)! - Add AddressBookWidget component for managing address aliases with search, inline edit, import/export, and clear-all support

### Patch Changes

- Updated dependencies [[`c3cc7d1`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/c3cc7d1f5fa2a2c1663f0c54449f51f321d78919), [`0c32886`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/0c328867950dc15282e31ed59c9fb0e1ad886ff9), [`0c32886`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/0c328867950dc15282e31ed59c9fb0e1ad886ff9), [`c3cc7d1`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/c3cc7d1f5fa2a2c1663f0c54449f51f321d78919), [`4a2ba22`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/4a2ba22b7df523c6ef7de52786ae0c1656da4746), [`c3cc7d1`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/c3cc7d1f5fa2a2c1663f0c54449f51f321d78919), [`58a7136`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/58a7136dfee6f7b0a3d201a4b4c216ef08c2d7f0), [`58a7136`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/58a7136dfee6f7b0a3d201a4b4c216ef08c2d7f0)]:
  - @openzeppelin/ui-types@1.11.0
  - @openzeppelin/ui-components@1.4.0

## 1.0.4

### Patch Changes

- [#72](https://github.com/OpenZeppelin/openzeppelin-ui/pull/72) [`78c3ae9`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/78c3ae9247b743a6a6fa0805e5a6db2d99de411e) Thanks [@pasevin](https://github.com/pasevin)! - Add network service feature gate mechanism
  - Add optional `requiredFeature` property to `NetworkServiceForm` interface
  - Add `filterEnabledServiceForms()` utility that gates forms behind `AppConfigService` feature flags
  - Apply filtering in `NetworkSettingsDialog` to hide service tabs when the feature flag is not enabled

- Updated dependencies [[`78c3ae9`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/78c3ae9247b743a6a6fa0805e5a6db2d99de411e)]:
  - @openzeppelin/ui-types@1.10.0
  - @openzeppelin/ui-utils@1.3.0

## 1.0.3

### Patch Changes

- [#57](https://github.com/OpenZeppelin/openzeppelin-ui/pull/57) [`b62aab7`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/b62aab793843d25797717feba6b9a0630df9ebac) Thanks [@pasevin](https://github.com/pasevin)! - Add exactBytes validation for fixed-size bytes types (bytes32, bytes4, etc.) to properly validate exact byte length requirements

- Updated dependencies [[`b62aab7`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/b62aab793843d25797717feba6b9a0630df9ebac)]:
  - @openzeppelin/ui-utils@1.2.1
  - @openzeppelin/ui-components@1.2.1

## 1.0.2

### Patch Changes

- [#6](https://github.com/OpenZeppelin/openzeppelin-ui/pull/6) [`3a24b04`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/3a24b04b48967d9eede253fc81ca163b45b6f97b) Thanks [@pasevin](https://github.com/pasevin)! - Export `rendererConfig` from the renderer package

  The `rendererConfig` object defines core and field-specific dependencies used by the export system to determine which packages to include in exported forms. This was previously only available internally but is now exported for use by consuming applications with form export functionality.

## 1.0.1

### Patch Changes

- [#1](https://github.com/OpenZeppelin/openzeppelin-ui/pull/1) [`8b96075`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/8b9607524611e5cf3b1b0a968460ece8c2aa5bd1) Thanks [@pasevin](https://github.com/pasevin)! - Separate CodeEditorField into dedicated entry point to prevent CSS import issues in test environments.

  **Breaking Change for CodeEditorField users:**

  The `CodeEditorField` component is no longer exported from the main package entry point. Import it from the new dedicated entry point:

  ```typescript
  // Before
  import { CodeEditorField } from '@openzeppelin/ui-components';

  // After
  import { CodeEditorField } from '@openzeppelin/ui-components/code-editor';
  ```

  This change prevents the `@uiw/react-textarea-code-editor` CSS import from causing "Unknown file extension .css" errors in Node.js test environments.

- Updated dependencies [[`8b96075`](https://github.com/OpenZeppelin/openzeppelin-ui/commit/8b9607524611e5cf3b1b0a968460ece8c2aa5bd1)]:
  - @openzeppelin/ui-components@1.0.1
