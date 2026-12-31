"""Blender 5.2. Bake static diffuse direct and indirect illumination only.
Run with -- --check for a no-render geometry and UV check on the local machine.
"""
import bpy, sys, json, time
from pathlib import Path
from mathutils import Vector
import numpy as np
here = Path(__file__).resolve().parent
args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
check = "--check" in args
start = time.monotonic()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 64
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 3
scene.cycles.use_denoising = False
scene.cycles.seed = 164
if not check:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    gpu = []
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            for device in prefs.devices:
                device.use = device.type == backend
                if device.use:
                    gpu.append(device.name)
            if gpu:
                break
        except (TypeError, RuntimeError):
            continue
    if not gpu:
        raise RuntimeError("No NVIDIA GPU detected. Aborting before bake.")
    print("Selected GPU", backend, gpu, flush=True)
    scene.cycles.device = 'GPU'
bpy.ops.import_scene.gltf(filepath=str(here/'hall.glb'))
target = bpy.data.objects['Light receivers']
assert len(target.data.uv_layers) == 2
assert len(target.data.polygons) >= 700
target.data.uv_layers.active_index = 1
target.data.uv_layers[1].active_render = True
coords = np.empty(len(target.data.loops)*2, np.float32)
target.data.uv_layers[1].data.foreach_get("uv",coords)
assert np.isfinite(coords).all() and coords.min() > 0 and coords.max() < 1
n = 2048
baked = bpy.data.images.new('Hall radiance', n, n, alpha=False, float_buffer=True)
baked.colorspace_settings.name = 'Non-Color'
for obj in (target,bpy.data.objects['Shadow casters']):
    mesh = obj.data
    print(obj.name, len(mesh.polygons), 'triangles',len(mesh.uv_layers),'UV sets', flush=True)
    assert mesh.color_attributes
    mat = bpy.data.materials.new(obj.name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    shader = nodes.new('ShaderNodeBsdfDiffuse')
    vertex = nodes.new('ShaderNodeVertexColor')
    vertex.layer_name = mesh.color_attributes[0].name
    links.new(vertex.outputs['Color'],shader.inputs['Color'])
    links.new(shader.outputs[0],nodes.new('ShaderNodeOutputMaterial').inputs[0])
    mesh.materials.clear()
    mesh.materials.append(mat)
    if obj == target:
        image = nodes.new('ShaderNodeTexImage')
        image.image = baked
        nodes.active = image

# The glTF importer maps game X,Y,Z to Blender X,-Z,Y. Windows are shaded
# glass on a stone backing in-game, so place soft sources on the inner face.
def lamp(x, y, z, power, size, color, height=None):
    lamp = bpy.data.lights.new('Window' if height else 'Sconce','AREA' if height else 'POINT')
    lamp.energy, lamp.color = power, color
    obj = bpy.data.objects.new(lamp.name, lamp)
    scene.collection.objects.link(obj)
    obj.location = (x,-z,y)
    if height:
        lamp.shape = 'RECTANGLE'
        lamp.size, lamp.size_y = size, height
        obj.rotation_euler = Vector((0,z,-2)).to_track_quat('-Z','Y').to_euler()
    else:
        lamp.shadow_soft_size = size
for sign in [-1,1]:
    for bay in range(11):
        x = -66.16+(bay+.5)*12.9525
        lamp(x,15.2,sign*16.25,420 if sign>0 else 260,4.9,(.79,.855,1.),18)
        lamp(x,38.3,sign*16.25,245,4.8,(.84,.91,1.),10)
    for bay in range(10):
        lamp(-66.16+(bay+1)*12.9525,9.28,sign*13.69,165,.96,(1.,.43,.135))
scene.world = bpy.data.worlds.new('Ambient sky')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .22
bpy.ops.object.select_all(action='DESELECT')
target.select_set(True)
bpy.context.view_layer.objects.active = target
scene.render.bake.use_selected_to_active = False
scene.render.bake.margin_type = 'EXTEND'
scene.render.bake.margin = 4
scene.render.bake.use_clear = True
if check:
    print('Validated scene without rendering:',len(scene.objects),'objects', n, 'px')
else:
    result = bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},
        uv_layer=target.data.uv_layers[1].name)
    if 'FINISHED' not in result:
        raise RuntimeError('Bake failed')
    pixels = np.empty(n*n*4, np.float32)
    baked.pixels.foreach_get(pixels)
    rgb = pixels.reshape(-1,4)[:,:3]
    if not np.isfinite(rgb).all() or np.count_nonzero(rgb[:,0])<n*n*.36:
        raise ValueError("Missing illumination in the atlas")
    # Per-channel rational compression, stored as untagged linear data.
    quantiles = np.percentile(rgb.mean(axis=1),[10,25,50,75,90,99]).tolist()
    print('Radiance quantiles',quantiles,flush=True)
    rgb[:] = np.maximum(rgb,0)/(np.maximum(rgb,0)+.8)
    baked.pixels.foreach_set(pixels)
    out = here/'out'
    out.mkdir(exist_ok=True)
    baked.filepath_raw = str(out/'great-hall.png')
    baked.file_format = 'PNG'
    baked.save()
    (out/'bake.json').write_text(json.dumps(dict(gpu=gpu,backend=backend,seconds=time.monotonic()-start,
        samples=scene.cycles.samples,size=n,quantiles=quantiles),indent=2))
