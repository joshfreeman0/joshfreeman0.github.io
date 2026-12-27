# Notes for B (main Fowling Pond world / privacy / rooms) — Koselig

Nothing in your owned live modules was edited beyond the shared world-rooms wiring already used for NZ / Australia / Samoa / Hawaii / Royal.

## What this PR adds
- New public FP_ROOMS guest room: `vr/rooms/koselig.js` (Koselig).
- Menu + aliases in `w3d/worldrooms.js` (`?room=koselig` / legacy `purplegrove` / `purple-grove` / `purple`), cache bump `worldrooms.js?v=6` / `menutabs.js?v=18` in `vr/index.html`.
- Doc row in `vr/rooms/WORLDROOMS.md`.
- Listed in `menutabs.js` Go to > Rooms (2D + VR).

## Why this is your lane
- Guest rooms mount through `FP_ROOMS` / worldrooms picker — same contract as the other world rooms.
- Public scenic place only. No owner passphrase path, no `FP_PRIVATE`, no owner-bundle touch.
- Place aliases only (no character-name deep links).

## Ask
1. Confirm the room register + mount/unmount pattern matches your other world rooms (no own `a-scene`, uses `FPX` / THREE kit).
2. Confirm privacy: nothing in this room should trip owner-only hooks or leak companion IDs.

## Try
`/art/vr/?room=koselig` (PR branch `cursor/astrid-purple-grove-6e11`, GitHub PR #2).
