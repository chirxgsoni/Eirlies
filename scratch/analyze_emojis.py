import os
from PIL import Image

sys_dir = 'custom_emojis'
print('=== CUSTOM EMOJIS ANALYSIS ===')
for f in sorted(os.listdir(sys_dir)):
    if f.endswith(('.png', '.jpg', '.jpeg', '.webp')):
        p = os.path.join(sys_dir, f)
        img = Image.open(p)
        print(f"File: {f} | Size: {img.size} | Mode: {img.mode} | Format: {img.format}")
