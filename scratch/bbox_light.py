import os
from PIL import Image

for name in ['bot settings.png', 'voice master.png', 'social.png']:
    img = Image.open(os.path.join('custom_emojis', name)).convert('RGB')
    w, h = img.size
    pixels = img.load()
    min_x, min_y, max_x, max_y = w, h, 0, 0
    count = 0
    for x in range(w):
        for y in range(h):
            p = pixels[x, y]
            # if significantly different from background (which is > 215)
            if p[0] < 210 or p[1] < 210 or p[2] < 210:
                count += 1
                if x < min_x: min_x = x
                if y < min_y: min_y = y
                if x > max_x: max_x = x
                if y > max_y: max_y = y
    print(f"{name}: {count} non-bg pixels. Bounding Box: ({min_x}, {min_y}, {max_x}, {max_y}), size: {max_x-min_x}x{max_y-min_y}")
