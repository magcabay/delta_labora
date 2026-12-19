# Renders models from several sides: blender -b -P turntable.py -- out.png "<clip>:<frame>" a.glb b.glb ...
import math
import sys
import bpy
from mathutils import Vector
import os
HEAD = bool(os.environ.get('HEAD'))  # only the heads
out, when, *files = sys.argv[sys.argv.index('--') + 1:]
clip, frame = when.split(':')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
ANGLES = (0, 40, 90, 140, 180)
for row, file in enumerate(files):
    for column, angle in enumerate(ANGLES):
        before = set(bpy.data.objects); acts = set(bpy.data.actions)
        bpy.ops.import_scene.gltf(filepath=file)
        new = [o for o in bpy.data.objects if o not in before]
        for o in [o for o in new if o.name.startswith('Icosphere')]: new.remove(o); bpy.data.objects.remove(o)
        pivot = bpy.data.objects.new('pivot', None); scene.collection.objects.link(pivot)
        for o in new:
            if o.parent is None: o.parent = pivot
            if o.type == 'ARMATURE':
                action = next((a for a in bpy.data.actions if a not in acts and a.name.startswith(clip)), None)
                for track in list(o.animation_data.nla_tracks) if o.animation_data else []: o.animation_data.nla_tracks.remove(track)
                if action:
                    o.animation_data.action = action
                    if o.animation_data.action_slot is None: o.animation_data.action_slot = action.slots[0]
                else:
                    if o.animation_data: o.animation_data.action = None
                    for pb in o.pose.bones: pb.matrix_basis.identity()
        pivot.rotation_euler.z = math.radians(-angle)
        pivot.location = (column * (.75 if HEAD else 1.2), 0, -row * (2.4 if HEAD else 1.8))
w, h = len(ANGLES) * (.75 if HEAD else 1.2), .85 if HEAD else len(files) * 1.8
camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera')); scene.collection.objects.link(camera); scene.camera = camera
camera.data.type = 'ORTHO'; camera.data.ortho_scale = max(w, h); camera.location = ((len(ANGLES) - 1) * (.375 if HEAD else .6), -12, 1.27 if HEAD else .86 - (len(files) - 1) * .9); camera.rotation_euler = (math.pi / 2, 0, 0)
for power, turn in ((2.6, (.9, 0, .6)), (1.2, (1.1, 0, -.9))):
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = power; sun.data.angle = .3; sun.rotation_euler = turn; scene.collection.objects.link(sun)
scene.world = bpy.data.worlds.new('w'); scene.world.use_nodes = True; scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.62, .68, .76, 1); scene.world.node_tree.nodes['Background'].inputs[1].default_value = .7
scene.render.engine = 'BLENDER_EEVEE'; scene.view_settings.view_transform = 'Standard'
scale = 1500 / max(w, h); scene.render.resolution_x, scene.render.resolution_y = round(w * scale), round(h * scale)
scene.frame_set(int(frame)); scene.render.filepath = out
bpy.ops.render.render(write_still=True)
