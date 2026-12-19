# Puts pictures next to each other: blender -b -P sheet.py -- out.png height columns a.jpg b.jpg ...
import sys
import bpy
import numpy as np
out, height, columns, *files = sys.argv[sys.argv.index('--') + 1:]
height, columns, cells = int(height), int(columns), []
for file in files:
    image = bpy.data.images.load(file)
    w = round(image.size[0] * height / image.size[1])
    image.scale(w, height)
    cells.append(np.array(image.pixels[:], np.float32).reshape(height, w, 4))
wide = max(cell.shape[1] for cell in cells)
rows = -(-len(cells) // columns)
sheet = np.ones((rows * height, columns * wide, 4), np.float32)
for i, cell in enumerate(cells):
    y, x = (rows - 1 - i // columns) * height, i % columns * wide
    sheet[y:y + height, x:x + cell.shape[1]] = cell
result = bpy.data.images.new('sheet', sheet.shape[1], sheet.shape[0])
result.pixels = sheet.ravel()
result.filepath_raw, result.file_format = out, 'PNG'
result.save()
