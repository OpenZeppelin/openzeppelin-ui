# Network switcher

The header's network menu picks the active network for the whole gallery, across ecosystems: Ethereum Mainnet, Base Mainnet, Ethereum Sepolia and Stellar Testnet. Switching to a network in another ecosystem swaps the runtime, so address, network and wallet demos follow it. `Network Management` repeats the same menu next to a count of that ecosystem's networks.

## Sub-features

- `net-menu` opens the menu and lists the four networks.
- `net-switch-same` switches within EVM (Sepolia to Base Mainnet).
- `net-switch-cross` switches ecosystems (EVM to Stellar Testnet).
- `net-reflect` shows the active network on the trigger and on `Network Management`.

## How to get to it (user POV)

- Header: the button left of `Dark mode`, labelled with the active network.
- `Network Management` page: the same menu under `Active Network`.

## Driving it with gallery.mjs

Preconditions:

- Baseline state from the README: the active network is `Ethereum - Sepolia`.
- Network access, because loading an ecosystem's runtime may contact public endpoints.

- **Open the menu.** Click `page.getByRole('banner').getByRole('button', { name: 'Ethereum - Sepolia' })`. A menu with items `Ethereum - Mainnet`, `Base - Mainnet`, `Ethereum - Sepolia` and `Stellar - Testnet` appears.
- **Switch ecosystem.** Click `page.getByRole('menuitem', { name: 'Stellar - Testnet' })`. The header button's name becomes `Stellar - Testnet`.
- **Reflected state.** Call `gallery.goTo('Network Management')`. `<main>` mentions Stellar networks, and the `Active Network` block shows `N networks available` for the Stellar ecosystem.
- **Switch back.** Open the menu again and choose `Ethereum - Sepolia`. The header returns to `Ethereum - Sepolia`.
- **Proof.** Capture `page.getByRole('banner')` before and after each switch, plus `gallery.section('Network Components')` after the cross-ecosystem switch.

## Gotchas

- The trigger is disabled while a network loads. Wait for `toBeEnabled()` before opening the menu again.
- Below the `sm` breakpoint the trigger hides its text label, so its accessible name changes. Use the desktop viewport.
- `Network Management` has a second identical menu. Scope to `banner` or to the section to avoid strict-mode errors.
- Switching to Stellar logs two baseline console warnings in dev mode: `Module "buffer" has been externalized for browser compatibility` and `Lit is in dev mode`. They are not findings. Anything else new in `console.log` is.
- Without network access, ecosystem loading can fail. Report the switch as unverified with the console error, never as passed.
