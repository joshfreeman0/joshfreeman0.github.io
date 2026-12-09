# Fowling Pond in Godot 4 (Quest 3S)

Small starter that loads the same world as joshfreeman.org/art/vr: it reads
`/art/vr-staging/shared/world.json`, puts a labelled post at every public spot near
`start_spot`, and loads the shared `.glb` models.

Status: written to the Godot 4.3+ API but NOT run yet (no engine on the build box).
Expect small fixes the first time it is opened.

## Run on the PC
1. Install Godot: `winget install --id GodotEngine.GodotEngine -e` (about 100 MB).
2. Godot > Import > pick `engines/godot/project.godot` > Run (F5). Without a headset it shows a desktop camera.
3. To use the local copy instead of the website, set `base_url` on the Main node to `http://localhost:8080`
   and start "Run Fowling Pond.bat".

## Build for the Quest 3S
1. Project > Install Android Build Template, and Editor > Manage Export Templates > Download.
2. Install Android Studio's SDK command-line tools + OpenJDK 17 and set their paths in Editor Settings > Export > Android.
3. AssetLib: install "Godot OpenXR Vendors" (Meta plugin). Project > Export > Add Android preset:
   XR Mode = OpenXR, enable "Meta Plugin", Architectures = arm64-v8a.
4. Quest in developer mode, USB cable, then the "Remote Debug / one-click deploy" button.

Coordinates: world.json uses x east, y up, z south in metres, which is the same as Godot.
Far spots (Versailles, Walker, Boston) are kilometres away; only nearby markers are spawned.
