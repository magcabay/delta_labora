# Head and shoulders for the name button: blender -b -P portrait.py -- <id> <out.webp>
import os
import sys
import bpy
import numpy as np
ID, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'drawings', ID + '.jpg'))
w, h = image.size
size, left, top = int(w * .42), int(w * .29), int(h * .045)
part = np.array(image.pixels[:], np.float32).reshape(h, w, 4)[h - top - size:h - top, left:left + size]
result = bpy.data.images.new('portrait', size, size); result.pixels = part.ravel(); result.scale(280, 280)
scene = bpy.context.scene; scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'WEBP'; scene.render.image_settings.color_mode = 'RGB'; scene.render.image_settings.quality = 86
result.save_render(OUT, scene=scene)
