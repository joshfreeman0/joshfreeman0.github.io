# Fowling Pond in Unreal Engine 5 (Quest 3S)

Outline only, no project files yet. Unreal is the heaviest option (about 60 GB or more with Android,
and it wants a strong graphics card). Nothing here has been built or tested yet.

## Install
1. Epic Games Launcher: `winget install --id EpicGames.EpicGamesLauncher -e`, sign in with a free Epic account.
2. Unreal Engine tab > install 5.x (latest), Options: tick **Android** target platform.
3. Android SDK/NDK: follow Epic's "Set up Android SDK and NDK" page for your 5.x version
   (Android Studio + the SetupAndroid.bat script that ships with the engine).

## Project
1. New project: Games > **Virtual Reality** template (C++ or Blueprint), Mobile / Scalable quality.
2. Plugins (Edit > Plugins), enable: **OpenXR**, **Interchange glTF** importer (built in; drag .glb files in
   from `vr-staging/shared/glb/`), **Json Blueprint Utilities**, **HTTP** (built in).
   Optional runtime .glb loading: the free **glTFRuntime** plugin from Fab (unverified on Quest).
   Meta's **Meta XR** plugin (from Fab / developer.meta.com) adds Quest-specific settings.
3. **Cesium for Unreal** (free, from Fab). Add a Cesium World Terrain / Google Photorealistic 3D Tiles actor,
   sign in to Cesium ion. On **CesiumGeoreference** set Origin Latitude/Longitude to `world.json` geo.anchor
   (Bridgewater 41.9904, -70.9751).

## Reading world.json
Coordinates: world.json is x east, y up, z south, metres, yaw degrees (0 = north).
Unreal is X forward(north), Y right(east), Z up, centimetres:
`Location = (-(z - z0) * 100, (x - x0) * 100, y * 100)`, `Yaw = -yawDeg`, where (x0, z0) is the start spot
(or geo.anchor.x / geo.anchor.z when lined up with Cesium).

Blueprint outline (BP_FowlingPondWorld actor, BeginPlay):
1. HTTP request (or "Load File to String" for a local copy) for `https://joshfreeman.org/art/vr-staging/shared/world.json`.
2. Json Blueprint Utilities: Load Json from String > Get Field "spots" > for each: read id, x, y, z, yawDeg.
3. Convert with the formula above, Spawn Actor (a marker BP with a Text Render showing the id).
4. For each "assets" entry: either use the imported static mesh of the same name, or glTFRuntime
   "Load Asset from URL" and spawn it at "place" when hasPlace is true.

C++ outline (module needs "HTTP", "Json", "JsonUtilities" in Build.cs):
```cpp
auto Req = FHttpModule::Get().CreateRequest();
Req->SetURL(TEXT("https://joshfreeman.org/art/vr-staging/shared/world.json"));
Req->OnProcessRequestComplete().BindLambda([this](FHttpRequestPtr, FHttpResponsePtr Res, bool bOk) {
  TSharedPtr<FJsonObject> Root;
  if (!bOk || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Res->GetContentAsString()), Root)) return;
  for (const auto& V : Root->GetArrayField(TEXT("spots"))) {
    const auto S = V->AsObject();
    const double X = S->GetNumberField(TEXT("x")), Y = S->GetNumberField(TEXT("y")), Z = S->GetNumberField(TEXT("z"));
    const FVector L(-(Z - Z0) * 100.0, (X - X0) * 100.0, Y * 100.0);
    const FRotator R(0.0, -S->GetNumberField(TEXT("yawDeg")), 0.0);
    GetWorld()->SpawnActor<AActor>(MarkerClass, L, R);   // MarkerClass: a UPROPERTY TSubclassOf<AActor>
  }
});
Req->ProcessRequest();
```

## Package for the Quest 3S
Project Settings > Platforms > Android: package name, Min SDK per Meta's current requirement, ARM64,
"Package for Meta Quest devices" (setting name varies by version), texture format ASTC, Mobile HDR off,
forward shading on, Mobile MSAA 4x. Quest in developer mode on USB > Platforms > Android > Package / Launch.
These setting names change between 5.x versions; follow Epic's current "Developing for Meta Quest" page.
