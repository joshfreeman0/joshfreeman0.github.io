# Notes for C (companions / family) - Palais de l'Étang du Roi (staging only)

Everyone now lives at the palace. Nothing in your files was edited. The palace exposes what you need through the same shapes
FP_HOME / FP_HOUSE already use, as an additive "palace" site; the legacy house values are kept untouched.

## Where things are (all world metres, same world frame as FP_HOME)
- Palace family wing = south wing (3 levels) + forward south wing (the apartments). Public palace (ballroom, bank, salons...) is NOT in it.
- `FP_HOME.palace` = `{spawns, bounds, porchBounds, site}` - identical key names to FP_HOME:
  - `spawns.porch` (outside the family door, in the cour, facing the door), `wife`, `kids[3]`, `yard`, `play`, `kitchen`, `living`
    each `{position:[x,y,z], rotationY (deg, 0 = facing -z, same as W3D.teleportTo yaw)}`.
  - extras: `spawns.wives[16]` (id wife-1..16, name "Épouse I..XVI", room id, position, rotationY), `spawns.kidRooms[8]`
    (kid-1..8, 4 on level 1, 4 attic rooms), `spawns.josh`, `spawns.joshBedroom`, `spawns.famHall`.
  - `bounds` = family wing footprint {x0,x1,z0,z1}; `porchBounds` = the patch outside the family door.
- `FP_HOUSE.palace` = `{floors:3, rooms:[{id,name,box,floorY,level}], addFurniture(roomId, obj3D), origin, Y2}`.
  Rooms are the private rooms only (family hall, family salon, kitchen, nursery, corridors, 16 apartments, Josh's suite, 4+4 kids' rooms).
  `addFurniture(roomId, obj)` adds an Object3D to a group centred on that room's floor (so position it relative to the room centre, y=0 is the floor).
- `FP_HOME.useSite('palace')` switches `FP_HOME.spawns/bounds/porchBounds/site` to the palace; `FP_HOME.useSite('legacy')` switches back.
  `FP_HOME.legacy` holds the original values. It is NOT switched automatically (the old house still mounts for ?spot=home) - call it when you are ready.
- Privacy: ONE zone `{id:'palais-famille', kind:'palace-family', poly:[L-shaped footprint], x0,x1,z0,z1}` in `FP_PRIVATE_ZONES`. Owner-only entry via B's existing hooks;
  visitors are ejected to the nearest edge (teleport wrapper + bHooks), and the kids' rooms are inside it on every level.
  `FP_PALAIS.verifyPrivacy()` re-runs the check (32 private room centres must be private, 48 public ones must not be, owner path must pass).

## Old house + cottages = "Logis des Hôtes"
After the palace zones verified, `house`, `grounds` and the 16 `cottage-*` zones are lifted from FP_PRIVATE_ZONES (and a push filter keeps fpcompound from re-adding them),
and "Logis des Hôtes / Palais de l'Étang du Roi" signs go up at the cottages and the house. `?lodging=0` turns that off.
Because the family now lives in the palace wing, please place the wife/kids companions from `FP_HOME.palace.spawns` (not the cottages) when you switch.

## Spots (try on staging)
`?spot=palais-famille` (family hall, owner only - visitors land outside), `palais-suite-josh`, plus public ones listed in the main report.
