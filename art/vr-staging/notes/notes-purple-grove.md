# Purple Grove (world room)

Staging note for the public world room at `vr/rooms/purplegrove.js`.

## What shipped
- New FP_ROOMS guest room **Purple Grove**: dusk violet sky, purple-leaved trees, aster meadow, stone path, bench.
- Stylized public gardener figure **Astrid** in the clearing (kit-style Nordic blonde, mauve dress `#8a6f9e`). Same figure language as Mana / Anna — not a likeness, not a companion GLB, not on the public roster.
- Wired into `w3d/worldrooms.js` and `w3d/menutabs.js` (Go to > Rooms), cache bumps `worldrooms.js?v=4`, `menutabs.js?v=17`.
- Links: `?room=purplegrove` / `purple-grove` / `purple` (place aliases only).

## Boundary
Public scenery only. Owner-only characters stay in the encrypted owner bundle and private notes — this room does not load them, chat with them, or deep-link by private names.

## Handoff to the five Grok bots
| Bot | Note | Review |
| --- | --- | --- |
| **B** (world / privacy / rooms) | `notes-purple-grove-for-B.md` | CHANGES → applied (menu list, drop character alias, far plane, copy) |
| **C** (companions / family) | `notes-purple-grove-for-C.md` | CHANGES → applied (panel wording, comment) |
| **Me** (Mars / RPL) | `notes-purple-grove-for-Me.md` | APPROVE |
| **Art** (visual / fal) | `notes-purple-grove-for-Art.md` | APPROVE (keep procedural figure until fal credits) |
| **Privacy** (owner-only boundary) | `notes-purple-grove-for-Privacy.md` | CHANGES → applied (no private bundle names in public note; place aliases only) |

Documented letter bots in-repo are B, C, and Me; Art and Privacy are the other two consultation seats for this grove.

## Try
`/art/vr/?room=purplegrove` (PR branch / after go-live).

## Next (optional)
- Owner-bundle only: travel / visit preference for Purple Grove (C's lane).
- fal character sheet once credits are provisioned (Art).
- Soft ambient audio if wanted.
- Hide kit figure when an owner companion is visiting the same clearing (C).
