import os
from PIL import Image

for name in ['custom roles.png', 'embed system.png', 'logging.png', 'owner.png', 'tracking.png', 'utility.png', 'voice commands.png', 'bot settings.png', 'voice master.png']:
    p = os.path.join('custom_emojis', name)
    img = Image.open(p).convert('RGBA')
    w, h = img.size
    print(f"=== {name} ({w}x{h}) ===")
    # Print color at various fractions: (0.1, 0.1), (0.25, 0.25), (0.5, 0.5), etc.
    for fy in [0.05, 0.2, 0.5, 0.8, 0.95]:
        row_str = " ".join(f"({img.getpixel((int(w*fx), int(h*fy)))[:3]})" for fx in [0.05, 0.2, 0.5, 0.8, 0.95])
        print(f"   y={fy:.2f}: {row_str}")
