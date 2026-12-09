# Shared .glb drop folder (staging)

Models made in Blender for Fowling Pond go here, so the web world and the Godot, Unity and
Unreal builds all load the same files.

- Export with `tools/blender/export_glb.py`. It writes `<name>.glb` here.
- Optional placement sidecar `<name>.json` next to the model, in world metres
  (x east, y up, z south, yaw in degrees, 0 = facing north):
  `{"x": 653, "y": 0, "z": -285, "yawDeg": 90, "scale": 1, "label": "Gallery bench"}`
- Then run `cd tools && npm run export-world` so `../world.json` lists it.
- Quest budget: under ~100k triangles and ~10 MB per model, textures 2048 px max.
- Draco is OFF by default. The web world's model loader has no Draco decoder set up,
  so only use `--draco` for models loaded by the engines.
- Never put private content here: Josh's home or road, the compound or family areas,
  any `*-PRIVATE` file, or real people without their consent.
- This folder is staging only. Nothing here goes live until Josh says so.
