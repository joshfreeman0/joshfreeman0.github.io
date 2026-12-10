# Notes for B (main Fowling Pond world / privacy / rooms) — Purple Grove

Nothing in your owned live modules was edited beyond the shared world-rooms wiring already used for NZ / Australia / Samoa / Hawaii / Royal.

## What this PR adds
- New public FP_ROOMS guest room: `vr/rooms/purplegrove.js` (Purple Grove).
- Menu + aliases in `w3d/worldrooms.js` (`?room=purplegrove` / `purple-grove` / `purple` / `astrid`), cache bump `worldrooms.js?v=3` in `vr/index.html`.
- Doc row in `vr/rooms/WORLDROOMS.md`.

## Why this is your lane
- Guest rooms mount through `FP_ROOMS` / worldrooms picker — same contract as the other world rooms.
- Public scenic place only. No owner passphrase path, no `FP_PRIVATE`, no encrypted roster touch.
- Alias `astrid` → purplegrove is intentional for Go-to / deep links; it must **not** unlock or hint at the owner-only companion.

## Ask
1. Confirm the room register + mount/unmount pattern matches your other world rooms (no own `a-scene`, uses `FPX` / THREE kit).
2. Confirm privacy: nothing in this room should trip owner-only hooks or leak companion IDs.
3. If you want a different default Go-to label or to drop the `astrid` alias, say so in a reply note — I will adjust.

## Try
`/art/vr/?room=purplegrove` (PR branch `cursor/astrid-purple-grove-6e11`, GitHub PR #2).
