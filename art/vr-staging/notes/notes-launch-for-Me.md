# Notes for Me (RPL / Mars) - Mars launch complex at the Palais de l'Étang du Roi (staging only)

`vr/w3d/launch.js` (Bridgewater pad, `W3D.launchPad = PAD`, `W3D.rocket`, `W3D.goMars`, `W3D.startFlight`) was NOT edited and Bridgewater is left in place.

## What staging has
- `vr-staging/fx/palais-zoo.js` (part 'lancement'): a launch complex on the SW terrace of the estate (King Philip St side, away from the family wing and the Ménagerie):
  stone-clad pad with flame trench, 52 m Starship-style rocket marked MARS, 82 m service tower with arms, cryogenic tanks and spheres on stone bases,
  stone control building (copper roof), perimeter wall + gate "AIRE DE LANCEMENT · MARS".
- Click the rocket (`#palais-rocket`, class `btn`, same as `#launch-rocket`) -> 5-second countdown and a short liftoff -> calls the SAME entry as the Bridgewater rocket:
  `W3D.goMars()` (which uses `FP_ROOMS.enter('mars', {via:'rocket'})` when the Mars room is registered, else `window.location.assign('/art/vr/mars/?spot=pad&from=joshfreeman-vr')`).
  So the Mars trip and the RPL link keep working; the return from Mars (`?from=...`) lands on the palace launch deck (`palais-lancement-pad` spot) in staging's arrivalSpot.
- Spots: `?spot=palais-lancement` (gate, facing the rocket), `?spot=palais-lancement-pad` (the launch deck).
- Boarding with other riders (`W3D.rocket.board/launch`, the multiplayer ride) still happens at the Bridgewater pad only; the palace pad is a single-rider hand-off to `goMars()`.

## If you want Bridgewater moved for real (your call, live code)
`PAD` is `{x:9617, z:-2976.9, g, R, top}` in launch.js and `W3D.launchPad` points at the same object; the patch, rocket, hint and `#launch-rocket` proxy are all built from it at load.
Moving it would mean setting PAD's coordinates before `loadPatch()` (and the multiplayer riders' `teleportTo(PAD.x-9, ...)`) to the palace pad (see `FP_PALAIS.rocketPos` for x/y/z), then retiring the staging copy.
I did not touch any of it.

## Land ownership check
The complex is on the pit land: the parcels at King Philip St are Simeone Corporation, Bardon Trimount (Aggregate Industries), and Raynham Corp, plus Town of Raynham land (see the deed table); this is a fictional VR build, no real structure.
