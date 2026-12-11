import os
from PIL import Image

for f in sorted(os.listdir('custom_emojis')):
    if f.endswith(('.png', '.jpg', '.jpeg', '.webp')) and not os.path.isdir(os.path.join('custom_emojis', f)):
        img = Image.open(os.path.join('custom_emojis', f)).convert('RGBA')
        w, h = img.size
        # Sample center pixel vs border pixels
        center = img.getpixel((w//2, h//2))
        corners = [img.getpixel((0,0)), img.getpixel((w-1, 0)), img.getpixel((0, h-1)), img.getpixel((w-1, h-1))]
        print(f"{f:22s} | Size: {w:4d}x{h:4d} | Center: {center} | Corners: {corners}")
