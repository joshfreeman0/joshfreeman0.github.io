// Optional: lines the Fowling Pond world up with Cesium for Unity (Google/Cesium 3D tiles).
// Put on the same GameObject as CesiumGeoreference; make the FowlingPondWorld object its child and tick useCesium.
// Status: written against Cesium for Unity 1.x (namespace CesiumForUnity), NOT compiled yet.
using UnityEngine;
using CesiumForUnity;

namespace FowlingPond
{
    [RequireComponent(typeof(CesiumGeoreference))]
    public class FowlingPondCesium : MonoBehaviour
    {
        // Public anchor from world.json geo.anchor (Bridgewater). Height in metres above the ellipsoid.
        public double anchorLatitude = 41.9904, anchorLongitude = -70.9751, anchorHeight = 0;

        void Awake()
        {
            GetComponent<CesiumGeoreference>().SetOriginLongitudeLatitudeHeight(anchorLongitude, anchorLatitude, anchorHeight);
        }
    }
}
