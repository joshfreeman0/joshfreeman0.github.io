# Shared AI companion module (Earth + Mars)

A-Frame module that mounts a talking 3D guide. Host pages call `mount(sceneEl, rootEl, options)` from `companion.js`
(see `fx/fphost.js` for the Fowling Pond host and `demo.html` for a minimal page). Public guides are listed in `roster.json`.

Owner-only characters, their avatars and their documentation are not in this public folder: they ship only inside the
encrypted owner bundle (`fx/private.enc`, opened by the owner pass) and in the owner's private notes.

Chat and speech go through the fp-companion Worker, which holds the API key and applies per-guest limits.

## Guest safeguards (v1, Nov 28 2026, Josh OK)
Visitors (no passphrase) talk only to the guys. On the first visitor message the Worker answers 401 `guest-session`; the client runs Cloudflare Turnstile once (usually invisible), gets a 6-hour session from `POST /guest/session` and sends it as `X-FP-Guest` on /chat and /tts. Free visitors: 10 messages/day, 2/min. An invite code from Josh (panel "..." > Invite code) gives 60/day by default; codes can be turned off any time on the owner page `/art/vr/companion/invites.html`. All visitors together are capped at $1/day (then the guide "rests" until midnight UTC). Visitors use a cheaper model (mistral-small-3.2, fallback gemma-3-27b, 160 tokens). The owner passphrase skips all of this.
