import os
from PIL import Image

for name in ['bot settings.png', 'voice master.png', 'social.png']:
    img = Image.open(os.path.join('custom_emojis', name)).convert('RGB')
    w, h = img.size
    print(f"=== ORIGINAL {name} ({w}x{h}) ===")
    # Find min and max pixel RGB values
    extrema = img.getextrema()
    print(f"   Extrema: {extrema}")
    # Sample 10 random non-white pixels
    pixels = img.load()
    dark_pixels = []
    for x in range(0, w, 10):
        for y in range(0, h, 10):
            p = pixels[x, y]
            if p[0] < 200 or p[1] < 200 or p[2] < 200:
                dark_pixels.append((x, y, p))
    print(f"   Total sampled non-light pixels: {len(dark_pixels)}")
    if dark_pixels:
        print(f"   Sample non-light pixels: {dark_pixels[:10]}")
