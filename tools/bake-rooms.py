"""Blender Cycles, five existing rooms in one process. Use -- --check to
validate the exported UVs, materials and lights without rendering."""
from pathlib import Path
import sys
import json
import math
import time
import struct
import zlib
import bpy
import numpy as np
from mathutils import Vector

here = Path(__file__).resolve().parent
check = '--check' in sys.argv
walk = '--walk' in sys.argv
size = 4096
warm = (1., .43, .135)
cool = (.65, .813, 1.)
started = time.monotonic()


def select_gpu(scene):
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for backend in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            for dev in prefs.devices:
                dev.use = dev.type == backend
            names = [dev.name for dev in prefs.devices if dev.use]
            if names:
                scene.cycles.device = 'GPU'
                return backend, names
        except (TypeError, RuntimeError):
            continue
    raise RuntimeError('NVIDIA GPU required for the bake')


def lights(scene, key):
    # Area emitters just inside the leaded glass, with a slight downward tilt.
    # Maps from Y-up game coordinates to Blender X,-Z,Y. The office turns 90°.
    def local(x, y, z):
        if key == 'office':
            x, z = z, -x
        return Vector((x, -z, y))

    def source(x, y, z, watts, radius, colour=warm, window=None):
        light = bpy.data.lights.new('Window' if window else 'Lamp', 'AREA' if window else 'POINT')
        obj = bpy.data.objects.new(light.name, light)
        scene.collection.objects.link(obj)
        obj.location = local(x, y, z)
        light.energy, light.color = watts, colour
        if window:
            height, dx, dz = window
            light.shape = 'RECTANGLE'
            light.size, light.size_y = radius, height
            obj.rotation_euler = local(dx, -.27, dz).to_track_quat('-Z', 'Y').to_euler()
        else:
            light.shadow_soft_size = radius

    def ring(x, y, z, r, energy, count):
        for j in range(count):
            theta = 2*math.pi*j/count
            source(x-r*math.sin(theta), y, z+r*math.cos(theta), energy, .24)

    if walk:
        for lamp in json.loads((here / (key+'.json')).read_text()):
            direction = lamp.get('normal')
            window = (lamp['height'], *direction) if direction else None
            source(*lamp['xyz'], lamp['power'], lamp['width'], cool if window else warm, window)
        return

    sides = (-1, 1)
    if key == 'library':
        for s in sides:
            for x in (-26, 0, 26):
                source(x, 6.5, s*10.95, 382, 4.35, cool, (6.98, 0, -s))
                source(x, 4.56, s*7.4, 26, .31)
            for x in range(-39, 40, 13):
                source(x, 15.1, s*11, 105, 2.46, cool, (6.4, 0, -s))
            for x in range(-7, 8, 2):
                source(x*6.5, 6.78, s*4.64, 84, .48)
            source(-47.66, 4.3, 1.67*s, 34, .24)
        source(-49.57, 10.82, 0, 1570, 7.7, cool, (12, 1, 0))
        for x in (-26, 0, 26):
            ring(x, 15.96, 0, 2.22, 32, 9)
    elif key == 'classroom':
        for s in sides:
            for z in (-12, -4, 4, 12):
                source(s*16.13, 9.92, z, 885 if s < 0 else 350, 3.82, cool, (9.8, -s, 0))
            source(s*11.337, 11.29, -15.09, 686, 4.72, cool, (10.5, 0, 1))
            for z in (-7.94, 0, 7.94):
                source(s*14.87, 9.38, z, 105, .52)
            for j in range(3):
                source(s*(9.8+1.487*j), 6.55, -15, 22, .23)
        source(0, 15.75, -15.18, 516, 5.7, cool, (5.7, 0, 1))
        source(0, 19.85, 15.04, 437, 4.1, cool, (4.1, 0, -1))
        source(0, 4.65, -10.46, 60, .48)
    elif key == 'common':
        for i in (2, 8, 6):
            a = i*math.tau/10-math.pi/2
            x, z = math.sin(a), -math.cos(a)
            source(12.9*x, 10.4 if i == 2 else 9.28, 12.9*z, 474, 3.79, cool, (8.29, -x, -z))
        ring(0, 14.69, 0, 3.51, 29, 15)
        for z in (-1.32, 0, 1.32):
            source(-11.23, 2.1, z, 187, .86, (1., .305, .055))
        source(-11, 9.57, 0, 79, .69)
        source(8.53, 4.15, 6.11, 23, .3)
    elif key == 'office':
        gap = math.asin(3.5/8.95)
        for i in (2, 6, 10):
            a = gap+(math.tau-2*gap)*(i+.5)/13
            x, z = -math.sin(a), math.cos(a)
            source(8.26*x, 6.76, 8.26*z, 477, 2.08, cool, (10.3, -x, -z))
        ring(0, 16.26, 0, 3.73, 22, 16)
        for s in sides:
            source(s*2.46, 4.28, -2.5, 29, .21)
    else:
        for s in sides:
            for i in range(5):
                source(30.48*s, 7.8+i*34.54, 0, 6580, 5.2, cool, (28.45, -s, 0))
            for x in range(-27, 28, 9):
                source(x, 170.47, 12.66*s, 962, 4.76, cool, (6.8, 0, -s))
        landings = [(-27,9),(-27,-9),(-9,-9),(9,-9),(27,-9),(27,9),(9,9),(9,-9),
                    (27,-9),(27,9),(9,9),(9,-9),(27,-9),(27,9),(9,9),(-9,9),
                    (-27,9),(-27,-9),(-9,-9)]
        for i,(x,z) in enumerate(landings):
            for s in sides:
                source(x*s, i*8.635-(5.11 if i else 3.83), z*s, 376, .77)
        for x in range(-27,28,9):
            source(x, 169.7, 0, 230, .68)


def save_png(path, rgb):
    # Non-colour linear data with rational encoding. No display transform,
    # ICC tags or alpha. A PNG Sub filter keeps the transfer small.
    def chunk(tag, data):
        return struct.pack('>I', len(data))+tag+data+struct.pack('>I', zlib.crc32(tag+data))
    a = np.rint(255*rgb/(rgb+.8)).astype(np.uint8).reshape(size,size,3)[::-1]
    rows = np.ones((size, size*3+1), dtype=np.uint8)
    rows[:,1:4] = a[:,0]
    rows[:,4:] = (a[:,1:]-a[:,:-1]).reshape(size,-1)
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',size,size,8,2,0,0,0))
                     +chunk(b'IDAT',zlib.compress(rows.tobytes(),2))+chunk(b'IEND',b''))


def bake(key):
    start = time.monotonic()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = (512 if walk else 256) if start-started<330 else 128
    scene.cycles.seed = 164
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 4
    scene.cycles.use_denoising = False
    if not check:
        backend, gpu = select_gpu(scene)
        print(key, backend, gpu, scene.cycles.samples, 'samples', flush=True)
    bpy.ops.import_scene.gltf(filepath=str(here/(key+'.glb')))
    target = bpy.data.objects['Light receivers']
    assert len(target.data.uv_layers)==2
    target.data.uv_layers.active_index = 1
    target.data.uv_layers[1].active_render = True
    uv = np.empty(len(target.data.loops)*2,np.float32)
    target.data.uv_layers[1].data.foreach_get('uv',uv)
    assert np.isfinite(uv).all() and uv.min()>0 and uv.max()<1
    image = bpy.data.images.new(key, size, size, alpha=False, float_buffer=True)
    image.colorspace_settings.name = 'Non-Color'
    for obj in (target,bpy.data.objects['Shadow casters']):
        mesh = obj.data
        assert mesh.color_attributes
        mat = bpy.data.materials.new(obj.name)
        mat.use_nodes = True
        nodes,links = mat.node_tree.nodes,mat.node_tree.links
        nodes.clear()
        shader = nodes.new('ShaderNodeBsdfDiffuse')
        vertex = nodes.new('ShaderNodeVertexColor')
        vertex.layer_name = mesh.color_attributes[0].name
        links.new(vertex.outputs['Color'],shader.inputs['Color'])
        links.new(shader.outputs[0],nodes.new('ShaderNodeOutputMaterial').inputs[0])
        mesh.materials.clear()
        mesh.materials.append(mat)
        if obj == target:
            node = nodes.new('ShaderNodeTexImage')
            node.image = image
            nodes.active = node
    lights(scene,key)
    scene.world = bpy.data.worlds.new('Sky')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .13
    bpy.ops.object.select_all(action='DESELECT')
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    scene.render.bake.margin_type = 'EXTEND'
    scene.render.bake.margin = 6
    scene.render.bake.use_clear = True
    if check:
        print('Validated',key,len(target.data.polygons),'receivers',len(scene.objects)-2,'lights')
        return
    status = bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},uv_layer=target.data.uv_layers[1].name)
    if 'FINISHED' not in status:
        raise RuntimeError('Bake failed')
    pixels = np.empty(size*size*4,np.float32)
    image.pixels.foreach_get(pixels)
    rgb = np.maximum(pixels.reshape(-1,4)[:,:3],0)
    assert np.isfinite(rgb).all()
    radiance = rgb.mean(axis=1)
    lit = radiance[radiance>.0001]
    if len(lit)<size*size*.02:
        raise RuntimeError('Empty lightmap')
    quantiles = np.percentile(lit,[10,25,50,75,90,99]).tolist()
    out = here/'out'
    out.mkdir(exist_ok=True)
    save_png(out/(key+'.png'),rgb)
    stats = dict(gpu=gpu,backend=backend,seconds=time.monotonic()-start,quantiles=quantiles,
                 samples=scene.cycles.samples,resolution=size,lights=len(scene.objects)-2)
    (out/(key+'.json')).write_text(json.dumps(stats,indent=2))
    print('Saved',key,stats,flush=True)


paths = ('hut','cloister','passage','entrance','lantern','reading','landing')
for room in paths if walk else ('classroom','common','library','office','stairs'):
    bake(room)
