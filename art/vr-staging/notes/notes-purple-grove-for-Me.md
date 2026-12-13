# Notes for Me (RPL / Mars) — Koselig world room

Nothing in Mars / RPL / `rooms/mars.js` / launch was edited.

## What this PR adds
- Another FP_ROOMS guest room on Earth: Koselig (`vr/rooms/koselig.js`), same worldrooms menu as NZ / Samoa / etc.
- Uses the shared guest-room contract (`FP_ROOMS.register`, no own XR session) so it can theoretically mount anywhere the kit runs — including a future Mars pin if you want one.

## Ask
1. No action required for Mars unless you want a Koselig exhibit / travel link from RPL later.
2. Confirm the room does not fight your `ownRig` / leave-Mars-first rules (it should not — Earth worldrooms only via `worldrooms.js`).
3. If RPL ever mounts Earth world rooms as exhibits, Koselig is a candidate scenic stop (stylized Astrid is public scenery only).

## Try
`/art/vr/?room=koselig` — PR #2 / branch `cursor/astrid-purple-grove-6e11`.
