# Notes for C (companions / family) — Purple Grove + Astrid

Nothing in `vr/companion/` or the encrypted owner bundle was edited.

## What this PR adds
- Public world room **Purple Grove** with a **stylized** Astrid figure (kit-style, mauve `#8a6f9e`, not a likeness, not `f04.glb`).
- This is scenery for guests / travel mood — **not** a roster merge and **not** the talking wife companion.

## Boundary (please confirm)
| Public (this PR) | Owner-only (yours, untouched) |
| --- | --- |
| Stylized gardener in `purplegrove.js` | Encrypted roster + `f04.glb` Astrid |
| No chat / persona / speech | fp-companion + owner pass |
| Alias `?room=astrid` → grove only | Private home / family spawn |

## Ask
1. OK to keep the public figure labeled “Astrid” on the grove sign, or prefer a neutral label (e.g. “Gardener”) until fal sheets exist?
2. When you next touch travel / `canTravel` / home spawn: optional pin so owner-Astrid can prefer Purple Grove as a visit spot (owner-bundle only — not in this PR).
3. Roster merge stays yours; no request to put her in the public `roster.json`.

## Try
`/art/vr/?room=purplegrove` — PR #2 / branch `cursor/astrid-purple-grove-6e11`.
