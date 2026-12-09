# Fowling Pond in Unity 6 (Quest 3S)

Two small scripts that load the same world as joshfreeman.org/art/vr from `world.json`
(public spots + shared `.glb` models). Status: written, NOT compiled or tested yet
(Unity is not installed anywhere yet). Expect small fixes on first open.

## One-time setup
1. Install Unity Hub (`winget install --id Unity.UnityHub -e`), sign in with a free Unity ID,
   choose the Personal license, then Installs > Install Editor > Unity 6 LTS with
   **Android Build Support** (tick OpenJDK and Android SDK & NDK Tools). About 15 GB or more.
2. New project: template "Universal 3D" (URP). Copy `Assets/FowlingPond/` into its `Assets/`.
3. Window > Package Manager:
   - Add package by name: `com.unity.cloud.gltfast` (glTFast, loads .glb at runtime).
   - Unity Registry: **XR Plug-in Management**, **OpenXR Plugin**, **XR Interaction Toolkit**
     (import its "Starter Assets" sample).
4. Cesium (optional, free Cesium ion account): Edit > Project Settings > Package Manager >
   add a scoped registry, Name `Cesium`, URL `https://unity.pkg.cesium.com`, Scope `com.cesium.unity`.
   Then install "Cesium for Unity" from My Registries. Sign in to Cesium ion from its panel.
   Without Cesium, delete `FowlingPondCesium.cs`.
5. Edit > Project Settings > XR Plug-in Management > Android tab: tick **OpenXR**, then under OpenXR
   add the **Meta Quest Support** feature (and the Oculus Touch / Meta Quest Touch Plus controller profiles).

## Scene
- Drag in "XR Origin (XR Rig)" from the XR Interaction Toolkit starter assets.
- Empty GameObject "FowlingPond" with **FowlingPondWorld**; drag the XR Origin into `xrOrigin`.
- Cesium: Cesium > Add "Cesium World Terrain + Bing" (or Google Photorealistic 3D Tiles),
  add **FowlingPondCesium** to the CesiumGeoreference object, make FowlingPond its child, tick `useCesium`.

## Build to the Quest 3S
File > Build Profiles > Android > Switch Platform. Player settings: IL2CPP, ARM64, texture compression ASTC,
minimum API level as the Meta feature asks. Quest in developer mode on USB > Build And Run.

Coordinates: world.json is x east, y up, z south (metres). Unity: (x, y, -z), yaw = -yawDeg.
glTFast converts the .glb meshes itself. Positions are placed relative to the start spot to keep floats small.
