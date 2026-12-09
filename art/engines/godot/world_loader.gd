extends Node3D
## Fowling Pond starter: reads the shared world.json from the web world, spawns a marker
## for every public spot, loads the shared .glb models, and starts OpenXR on Quest
## (falls back to a desktop camera on a PC). The web world is the single source.

@export var base_url := "https://joshfreeman.org"   # or http://localhost:8080 with "Run Fowling Pond.bat"
@export var world_path := "/art/vr-staging/shared/world.json"
@export var start_spot := "gallery"
@export var marker_radius_m := 3000.0   # only spawn markers within this distance of the start spot

var _start := Vector3.ZERO

func _ready() -> void:
	var origin := XROrigin3D.new()
	add_child(origin)
	var cam := XRCamera3D.new()
	cam.far = 20000.0
	origin.add_child(cam)
	var xr := XRServer.find_interface("OpenXR")
	if xr and xr.is_initialized():
		get_viewport().use_xr = true
		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	else:
		cam.position = Vector3(0, 1.7, 0)   # desktop preview
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, -30, 0)
	add_child(sun)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_SKY
	env.environment.sky = Sky.new()
	env.environment.sky.sky_material = ProceduralSkyMaterial.new()
	add_child(env)
	_fetch(base_url + world_path, _on_world.bind(origin))

func _fetch(url: String, done: Callable) -> void:
	var req := HTTPRequest.new()
	add_child(req)
	req.request_completed.connect(func(result, code, _h, body):
		req.queue_free()
		if result == HTTPRequest.RESULT_SUCCESS and code == 200:
			done.call(body)
		else:
			push_warning("Fowling Pond: could not load %s (code %s)" % [url, code]))
	req.request(url)

# world.json axes are x east, y up, z south, metres, yaw degrees: the same as Godot.
static func spot_pos(s: Dictionary) -> Vector3:
	var y = s.get("y")
	return Vector3(float(s.x), 0.0 if y == null else float(y), float(s.z))

func _on_world(body: PackedByteArray, origin: XROrigin3D) -> void:
	var data = JSON.parse_string(body.get_string_from_utf8())
	if typeof(data) != TYPE_DICTIONARY:
		push_warning("Fowling Pond: world.json did not parse")
		return
	for s in data.get("spots", []):
		if s.id == start_spot:
			_start = spot_pos(s)
			origin.position = _start
			origin.rotation_degrees.y = float(s.get("yawDeg", 0))
	# Keep coordinates small around the start spot (floats lose precision far from 0).
	for s in data.get("spots", []):
		var p := spot_pos(s)
		if p.distance_to(_start) <= marker_radius_m:
			_marker(s.id, p)
	var i := 0
	for a in data.get("assets", []):
		_load_glb(a, i)
		i += 1

func _marker(label: String, p: Vector3) -> void:
	var m := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = 0.3
	c.bottom_radius = 0.3
	c.height = 3.0
	m.mesh = c
	m.position = p + Vector3(0, 1.5, 0)
	add_child(m)
	var t := Label3D.new()
	t.text = label
	t.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	t.pixel_size = 0.02
	t.position = p + Vector3(0, 3.6, 0)
	add_child(t)

func _load_glb(a: Dictionary, i: int) -> void:
	_fetch(base_url + str(a.path), func(body: PackedByteArray):
		var doc := GLTFDocument.new()
		var st := GLTFState.new()
		if doc.append_from_buffer(body, "", st) != OK:
			push_warning("Fowling Pond: bad glb " + str(a.path))
			return
		var n: Node3D = doc.generate_scene(st)
		if a.has("place"):
			var pl: Dictionary = a.place
			n.position = Vector3(float(pl.x), float(pl.get("y", 0)), float(pl.z))
			n.rotation_degrees.y = float(pl.get("yawDeg", 0))
			n.scale = Vector3.ONE * float(pl.get("scale", 1))
		else:
			n.position = _start + Vector3(4.0 * i, 0, -6)   # unplaced models line up in front of the start spot
		add_child(n))
