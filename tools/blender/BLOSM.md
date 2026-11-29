# Blosm: real Raynham terrain and buildings in Blender

Blosm (free base version) imports OpenStreetMap buildings, roads and terrain, and Google 3D tiles, into Blender.

1. Get it from https://prochitecture.gumroad.com/l/blender-osm (the free base "Blosm" version: type 0 in the price box;
   it asks for an email). Source: https://github.com/vvoovv/blosm
2. Blender > Edit > Preferences > Add-ons > Install from Disk > pick the downloaded zip > enable "blosm".
3. In the add-on settings set a folder for downloaded map files (untick "Relative Path").
   In the Blosm panel (N sidebar), pick an area with "select" on the map, then import:
   - "terrain" first, then "OpenStreetMap" (buildings, roads), or "Google 3D Tiles"
     (needs a Google "3D Tiles" key; Google asks for a card to open a billing account even for the free tier.
     Keep the area small. Optional: OSM + terrain alone need no key).
4. Work in metres. Put what you want to export in its own collection and run
   `tools/blender/export_glb.py` (it lands in `vr-staging/shared/glb/`).

Privacy rules for anything imported:
- Never include, model or label Josh's home, his road or his house. Cut that area out of any import
  (delete those objects before export) and never add road or street-name labels near it.
- No parcel data, no compound coordinates, no family areas.
- Google 3D tiles are for reference/modeling only; check Google's terms before shipping tile geometry in a build.
