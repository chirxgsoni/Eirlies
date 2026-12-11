import os
from PIL import Image

print("=== VERIFYING PROCESSED CUSTOM EMOJIS ===")
for f in sorted(os.listdir('custom_emojis/processed')):
    if f.endswith('.png'):
        p = os.path.join('custom_emojis/processed', f)
        img = Image.open(p)
        w, h = img.size
        # Check alpha channel statistics
        r, g, b, a = img.split()
        extrema_a = a.getextrema()
        corner_alphas = [img.getpixel((0,0))[3], img.getpixel((w-1,0))[3], img.getpixel((0,h-1))[3], img.getpixel((w-1,h-1))[3]]
        # Count non-transparent pixels
        non_zero_a = sum(1 for p in a.getdata() if p > 0)
        total_pixels = w * h
        fg_pct = (non_zero_a / total_pixels) * 100
        print(f"{f:22s} | Size: {w:4d}x{h:4d} | Alpha Range: {extrema_a} | Corners Alpha: {corner_alphas} | FG %: {fg_pct:.1f}%")
