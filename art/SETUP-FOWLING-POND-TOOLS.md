# Fowling Pond: your build tools, in plain words

The web world at **joshfreeman.org/art/vr** is the one master copy. Everything else (Blender, Godot,
Unity, Unreal) reads from it, so a change made once shows up everywhere.

- `vr-staging/shared/world.json`: the list of public spots (name, position, which way you face), the map
  scale, and the shared 3D models. Private areas are never in it.
- `vr-staging/shared/glb/`: where finished 3D models (.glb files) go.
- `tools/`: the helpers (world export, Blender export script, Blosm notes).
- `engines/godot`, `engines/unity`, `engines/unreal`: small starter projects that load the same world on a Quest.

## Already installed on your desktop (DESKTOP-BINCPII)

| Tool | Version | What it's for |
|---|---|---|
| Git | 2.56.1 | keeps the site files in sync with GitHub |
| Node.js LTS | 26.13.1 | runs the local preview and the world export |
| VS Code | 1.148.0 | editing the world's files |
| GitHub Desktop | 3.7.1 | committing and syncing changes with buttons instead of commands |
| Blender | 5.3.0 | making and fixing 3D models |

Your copy of the site is in `Documents\FowlingPond`. Double-click **Run Fowling Pond.bat** on the Desktop,
then open http://localhost:8080/art/vr/ (or /art/vr-staging/) in your browser.

## Still to install (only when you want them)

| What | How | Size (approx.) |
|---|---|---|
| Blosm add-on for Blender | free from https://prochitecture.gumroad.com/l/blender-osm (type 0 as the price, it asks for an email). Steps in `tools/blender/BLOSM.md` | under 1 MB |
| Godot 4 | `winget install --id GodotEngine.GodotEngine -e` | about 100 MB |
| Unity Hub + Unity 6 LTS | `winget install --id Unity.UnityHub -e`, then in Unity Hub install Unity 6 LTS with **Android Build Support** (OpenJDK + Android SDK & NDK). Free Personal license, free Unity ID | 15 GB or more |
| Epic Games Launcher + Unreal 5 | `winget install --id EpicGames.EpicGamesLauncher -e`, then install Unreal Engine 5.x with the **Android** target. Free Epic account | 60 GB or more |
| Meta Quest Developer Hub | not in winget; download from https://developer.meta.com/meta-quest-developer-hub (Meta account) | a few hundred MB |
| Quest developer mode | Meta Horizon app on your phone > Devices > your Quest 3S > Headset settings > Developer mode ON (needs a free developer organization at developer.meta.com) | none |
| Cesium (real-world map tiles) | free Cesium ion account at https://ion.cesium.com, then "Cesium for Unity" (scoped registry, see `engines/unity/README.md`) or "Cesium for Unreal" (from Fab) | small plugin, tiles stream online |

Recommended order: Blosm and Godot first (small and quick). Unity next if you want a real Quest app.
Unreal last, only if you have the disk space and a strong graphics card.

## Your day-to-day loop

1. **Get the latest**: double-click Run Fowling Pond.bat (it pulls the newest files first), or press
   "Fetch origin" in GitHub Desktop.
2. **Make a branch** in GitHub Desktop (Current branch > New branch, e.g. `josh-gallery-bench`).
   Never work straight on `main`.
3. **Edit** the world's files in VS Code (File > Open Folder > `Documents\FowlingPond`). Only change things
   under `vr-staging/`. The live world in `vr/` changes only after you say "put it live".
4. **Model** in Blender. Put the model in its own collection, click that collection, and run
   `tools/blender/export_glb.py` (Scripting tab > Open > Run Script). The .glb lands in
   `vr-staging/shared/glb/`. Keep it under ~100k triangles and ~10 MB for the Quest.
5. **Refresh the shared list** (optional, after adding spots or models): in a terminal in `Documents\FowlingPond\tools`
   run `npm install` once, then `npm run export-world` while Run Fowling Pond.bat is running.
6. **Check it**: reload http://localhost:8080/art/vr-staging/ in your browser.
7. **Commit** in GitHub Desktop: write a short summary, "Commit to <your branch>", then "Publish branch".
   Then "Create Pull Request" so your bots (or you) can check it on staging.
8. **Go live** only after it looks right on staging, and only with your own OK.

## The Quest headset

- Easiest: open **https://joshfreeman.org/art/vr** in the Quest browser. That's the only way to get full headset
  (Enter VR) mode for the web world, because headsets require https.
- The local preview (http://<your PC's IP>:8080/art/vr/) works in the Quest browser as a flat page once Windows
  Firewall lets it through. Right now old "Node.js JavaScript Runtime" block rules stop it. To fix, run this
  once in PowerShell as administrator (only if you want the Quest to reach your PC):
  `Get-NetFirewallRule -DisplayName 'Node.js JavaScript Runtime' | Where-Object Action -eq 'Block' | Remove-NetFirewallRule; New-NetFirewallRule -DisplayName 'Fowling Pond preview (8080)' -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Private`
- Godot, Unity and Unreal make real Quest apps that you install over a USB cable (developer mode on).
  They read the same `world.json` and .glb files from joshfreeman.org.

## Privacy rules every tool follows
- Your home, your road and your house are never modeled, labeled or exported.
- The family areas, the compound and the palace family wing stay owner-only; they are never in `world.json`.
- No `*-PRIVATE` files, no parcel data, no family tree, and real people only with their consent.

## What's tested and what isn't
- Tested: the world export (176 public spots), the Blender export script (headless, a test cube came out as a
  valid .glb with its 4096 px texture shrunk to 2048), and the local preview on your PC.
- Not tested yet: the Godot, Unity and Unreal starters (none of those engines are installed yet). Expect small
  fixes the first time each one is opened.
