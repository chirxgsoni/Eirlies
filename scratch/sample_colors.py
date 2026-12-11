import os
from PIL import Image
import collections

sys_dir = 'custom_emojis'
for f in sorted(os.listdir(sys_dir)):
    if f.endswith(('.png', '.jpg', '.jpeg', '.webp')):
        p = os.path.join(sys_dir, f)
        img = Image.open(p).convert('RGBA')
        w, h = img.size
        # sample border pixels
        border_pixels = []
        for x in range(w):
            border_pixels.append(img.getpixel((x, 0))[:3])
            border_pixels.append(img.getpixel((x, h-1))[:3])
        for y in range(h):
            border_pixels.append(img.getpixel((0, y))[:3])
            border_pixels.append(img.getpixel((w-1, y))[:3])
        
        counts = collections.Counter(border_pixels)
        most_common = counts.most_common(5)
        print(f"=== {f} ({w}x{h}) ===")
        print(f"   Top border colors: {most_common}")
