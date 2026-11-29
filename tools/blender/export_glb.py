"""Fowling Pond: export one Blender collection to a Quest-friendly .glb for the shared world.

Output goes to vr-staging/shared/glb/<name>.glb in this repo (staging only; nothing goes live from here).

In Blender (GUI): click the collection in the Outliner so it is active, open the Scripting tab,
open this file and press Run Script. Or headless:
  blender -b my_model.blend --python tools/blender/export_glb.py -- --collection Chateau --name chateau
Options after "--":
  --collection NAME   collection to export (default: the active collection)
  --name NAME         output file name without .glb (default: collection name, lower-case, dashes)
  --draco             turn on Draco mesh compression (smaller file; the web world must load it with a Draco decoder,
                      so leave it OFF unless the loader for that model is set up for Draco)
  --max-tex N         largest texture side in pixels (default 2048; use 1024 for small props)
  --out DIR           output folder (default: <repo>/vr-staging/shared/glb)

Quest budget (Quest 3S, browser): aim for under ~100k triangles and under ~10 MB per model.
Decimation: before export, add a Decimate modifier (Collapse, ratio 0.3-0.6) to heavy meshes and check the
look; modifiers are applied in the export (export_apply) without changing your .blend.
Privacy: never export Josh's home, road, the compound/family areas or any *-PRIVATE asset.
Axes: Blender is Z-up; the glTF exporter converts to Y-up, matching the web world (x east, y up, z south), metres.
"""
import bpy, os, re, sys

def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    o = {'collection': None, 'name': None, 'draco': False, 'max_tex': 2048, 'out': None}
    i = 0
    while i < len(a):
        k = a[i]
        if k == '--draco': o['draco'] = True
        elif k in ('--collection', '--name', '--out', '--max-tex') and i + 1 < len(a):
            o[k[2:].replace('-', '_')] = a[i + 1]; i += 1
        i += 1
    o['max_tex'] = int(o['max_tex'])
    return o

def repo_root():
    here = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() and os.path.exists(__file__) else os.getcwd()
    d = here
    for _ in range(6):
        if os.path.isdir(os.path.join(d, 'vr-staging')): return d
        d = os.path.dirname(d)
    return os.getcwd()

def find_collection(name):
    if name:
        c = bpy.data.collections.get(name)
        if not c: raise SystemExit('No collection named %r. Collections: %s' % (name, [c.name for c in bpy.data.collections]))
        return c
    return bpy.context.view_layer.active_layer_collection.collection

def set_active(coll):
    def walk(lc):
        if lc.collection == coll: return lc
        for ch in lc.children:
            r = walk(ch)
            if r: return r
    lc = walk(bpy.context.view_layer.layer_collection)
    if lc: bpy.context.view_layer.active_layer_collection = lc

def objects_in(coll):
    return set(coll.all_objects)

def shrink_textures(objs, max_side):
    done = []
    for ob in objs:
        for slot in getattr(ob, 'material_slots', []):
            m = slot.material
            if not m or not m.use_nodes: continue
            for n in m.node_tree.nodes:
                img = getattr(n, 'image', None)
                if img and img.size[0] and max(img.size) > max_side and img not in [d[0] for d in done]:
                    w, h = img.size; s = max_side / max(w, h)
                    done.append((img, w, h)); img.scale(max(1, int(w * s)), max(1, int(h * s)))
    return done

def main():
    o = args()
    coll = find_collection(o['collection'])
    if re.search(r'private|home|compound|famil', coll.name, re.I):
        raise SystemExit('Refusing to export %r: private content never goes in the shared world.' % coll.name)
    name = o['name'] or re.sub(r'[^a-z0-9]+', '-', coll.name.lower()).strip('-') or 'model'
    out_dir = o['out'] or os.path.join(repo_root(), 'vr-staging', 'shared', 'glb')
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, name + '.glb')
    objs = objects_in(coll)
    if not objs: raise SystemExit('Collection %r is empty.' % coll.name)
    shrunk = shrink_textures(objs, o['max_tex'])
    set_active(coll)
    opts = dict(filepath=path, export_format='GLB', use_active_collection=True, use_active_collection_with_nested=True,
                export_apply=True, export_yup=True, export_image_format='AUTO',
                export_draco_mesh_compression_enable=o['draco'], export_draco_mesh_compression_level=6)
    have = {p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties}
    bpy.ops.export_scene.gltf(**{k: v for k, v in opts.items() if k in have})
    for img, w, h in shrunk:   # put file-backed images back to full size in this session
        if img.filepath and not img.packed_file: img.reload()
    dg = bpy.context.evaluated_depsgraph_get(); tris = 0
    for ob in objs:
        if ob.type == 'MESH':
            me = ob.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); tris += len(me.loop_triangles); ob.evaluated_get(dg).to_mesh_clear()
    size = os.path.getsize(path)
    print('FP_EXPORT OK %s objects=%d triangles=%d bytes=%d draco=%s textures_shrunk=%d' % (path, len(objs), tris, size, o['draco'], len(shrunk)))
    if tris > 100000: print('FP_EXPORT WARNING: over 100k triangles; add a Decimate modifier for Quest.')
    if size > 10 * 1024 * 1024: print('FP_EXPORT WARNING: over 10 MB; lower --max-tex or decimate.')

main()
