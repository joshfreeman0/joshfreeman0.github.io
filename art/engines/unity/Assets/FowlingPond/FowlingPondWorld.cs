// Fowling Pond starter for Unity 6 (Quest 3S). Reads the shared world.json from the web world,
// spawns a marker per public spot and loads the shared .glb models with glTFast.
// Optional: put this object under a CesiumGeoreference and tick useCesium to line it up with Cesium tiles.
// Status: written against glTFast 6.x and Cesium for Unity 1.x, NOT compiled yet (no Unity on the build box).
using System;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Networking;

namespace FowlingPond
{
    [Serializable] public class Spot { public string id; public float x, y, z, yawDeg; public bool onGround; public string url; }
    [Serializable] public class Place { public float x, y, z, yawDeg, scale = 1; }
    [Serializable] public class Asset { public string id, path, label; public long bytes; public bool hasPlace; public Place place; }
    [Serializable] public class Anchor { public string name; public double lat, lon; public float x, z; }
    [Serializable] public class Geo { public double kx, ky; public Anchor anchor; }
    [Serializable] public class World { public string schema, units; public Geo geo; public Spot[] spots; public Asset[] assets; }

    public class FowlingPondWorld : MonoBehaviour
    {
        public string baseUrl = "https://joshfreeman.org";          // or http://<PC-IP>:8080 with "Run Fowling Pond.bat"
        public string worldPath = "/art/vr-staging/shared/world.json";
        public string startSpot = "gallery";
        public float markerRadius = 3000f;
        public Transform xrOrigin;                                  // drag the XR Origin (XR Rig) here
        public bool useCesium = false;                              // see README: georeference at geo.anchor

        Vector3 origin;   // world.json position of the start spot; everything is placed relative to it

        // world.json: x east, y up, z south (right-handed). Unity: x east, y up, z north (left-handed).
        public static Vector3 ToUnity(float x, float y, float z) => new Vector3(x, y, -z);
        public static float YawToUnity(float yawDeg) => -yawDeg;

        async void Start()
        {
            var text = await GetText(baseUrl + worldPath);
            var w = string.IsNullOrEmpty(text) ? null : JsonUtility.FromJson<World>(text);
            if (w == null || w.spots == null) { Debug.LogWarning("Fowling Pond: world.json did not load"); return; }
            var start = Array.Find(w.spots, s => s.id == startSpot) ?? w.spots[0];
            origin = useCesium && w.geo?.anchor != null ? new Vector3(w.geo.anchor.x, 0, w.geo.anchor.z) : new Vector3(start.x, 0, start.z);
            if (xrOrigin)
            {
                xrOrigin.position = Local(start.x, start.y, start.z);
                xrOrigin.rotation = Quaternion.Euler(0, YawToUnity(start.yawDeg), 0);
            }
            foreach (var s in w.spots)
                if (Vector2.Distance(new Vector2(s.x, s.z), new Vector2(start.x, start.z)) <= markerRadius) Marker(s);
            int i = 0;
            if (w.assets != null) foreach (var a in w.assets) await LoadGlb(a, i++, start);
        }

        Vector3 Local(float x, float y, float z) => ToUnity(x - origin.x, y, z - origin.z);

        void Marker(Spot s)
        {
            var post = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            post.name = "spot:" + s.id;
            post.transform.SetParent(transform, false);
            post.transform.localPosition = Local(s.x, s.y + 1.5f, s.z);   // onGround spots: raycast down here if your terrain is not flat
            post.transform.localScale = new Vector3(0.6f, 1.5f, 0.6f);
            var label = new GameObject("label").AddComponent<TextMesh>();
            label.text = s.id; label.characterSize = 0.15f; label.anchor = TextAnchor.MiddleCenter;
            label.transform.SetParent(post.transform, false); label.transform.localPosition = new Vector3(0, 1.4f, 0);
        }

        async Task LoadGlb(Asset a, int i, Spot start)
        {
            var go = new GameObject("glb:" + a.id); go.transform.SetParent(transform, false);
            if (a.hasPlace && a.place != null)
            {
                go.transform.localPosition = Local(a.place.x, a.place.y, a.place.z);
                go.transform.localRotation = Quaternion.Euler(0, YawToUnity(a.place.yawDeg), 0);
                go.transform.localScale = Vector3.one * a.place.scale;
            }
            else go.transform.localPosition = Local(start.x + 4 * i, start.y, start.z - 6);   // unplaced: line up in front of the start
            var gltf = new GLTFast.GltfImport();
            if (await gltf.Load(baseUrl + a.path)) await gltf.InstantiateMainSceneAsync(go.transform);
            else Debug.LogWarning("Fowling Pond: could not load " + a.path);
        }

        static async Task<string> GetText(string url)
        {
            using var req = UnityWebRequest.Get(url);
            var op = req.SendWebRequest();
            while (!op.isDone) await Task.Yield();
            return req.result == UnityWebRequest.Result.Success ? req.downloadHandler.text : null;
        }
    }
}
