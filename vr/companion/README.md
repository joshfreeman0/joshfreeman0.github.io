# Shared AI companion module (Earth + Mars)

A-Frame module that mounts a talking 3D guide. Host pages call `mount(sceneEl, rootEl, options)` from `companion.js`
(see `fx/fphost.js` for the Fowling Pond host and `demo.html` for a minimal page). Public guides are listed in `roster.json`.

Owner-only characters, their avatars and their documentation are not in this public folder: they ship only inside the
encrypted owner bundle (`fx/private.enc`, opened by the owner pass) and in the owner's private notes.

Chat and speech go through the fp-companion Worker, which holds the API key and applies per-guest limits.
