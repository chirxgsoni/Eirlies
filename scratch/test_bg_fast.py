import os
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops

def clean_emoji_background(img_path, output_path):
    img = Image.open(img_path).convert('RGBA')
    w, h = img.size

    # Check corners to get background seed color
    corners = [
        img.getpixel((0, 0)),
        img.getpixel((w - 1, 0)),
        img.getpixel((0, h - 1)),
        img.getpixel((w - 1, h - 1)),
        img.getpixel((w // 2, 0)),
        img.getpixel((w // 2, h - 1)),
        img.getpixel((0, h // 2)),
        img.getpixel((w - 1, h // 2)),
    ]
    avg_r = sum(c[0] for c in corners) / len(corners)
    avg_g = sum(c[1] for c in corners) / len(corners)
    avg_b = sum(c[2] for c in corners) / len(corners)
    is_white_bg = (avg_r > 200 and avg_g > 200 and avg_b > 200)

    # Convert RGB to grayscale distance to background color
    r, g, b, a = img.split()
    
    # Target background color
    target_r = int(avg_r)
    target_g = int(avg_g)
    target_b = int(avg_b)

    # Create difference mask from background seed color
    diff_r = ImageChops.difference(r, Image.new('L', (w, h), target_r))
    diff_g = ImageChops.difference(g, Image.new('L', (w, h), target_g))
    diff_b = ImageChops.difference(b, Image.new('L', (w, h), target_b))

    # Add differences together
    diff = ImageChops.add(ImageChops.add(diff_r, diff_g), diff_b)

    # Threshold: values close to 0 are background
    thresh = 35 if not is_white_bg else 40
    # Map diff to binary: 0 if <= thresh else 255
    fg_mask = diff.point(lambda p: 255 if p > thresh else 0, mode='L')

    # Seed floodfill on inverted mask from all 4 borders to remove external background
    bg_connected = Image.new('L', (w + 2, h + 2), 0)
    # Paste inverted fg_mask in center
    inv_fg = ImageOps.invert(fg_mask)
    bg_connected.paste(inv_fg, (1, 1))

    # Flood fill from outside border (0, 0)
    ImageDraw.floodfill(bg_connected, (0, 0), 255)

    # Crop back to original size
    external_bg = bg_connected.crop((1, 1, w + 1, h + 1))
    
    # Foreground mask is the inversion of external background
    alpha_mask = ImageOps.invert(external_bg)

    # Feather edge slightly with mild blur and thresholding for clean crisp transparency
    # Slight morphological cleanup
    alpha_mask = alpha_mask.filter(ImageFilter.GaussianBlur(radius=0.7))
    alpha_mask = alpha_mask.point(lambda p: int(min(255, max(0, (p - 40) * (255 / (215 - 40))))))

    # Combine original RGB with clean alpha
    final_img = Image.merge('RGBA', (r, g, b, alpha_mask))

    # Autocrop transparent borders
    bbox = final_img.getbbox()
    if bbox:
        # Add 4px padding
        x0 = max(0, bbox[0] - 4)
        y0 = max(0, bbox[1] - 4)
        x1 = min(w, bbox[2] + 4)
        y1 = min(h, bbox[3] + 4)
        final_img = final_img.crop((x0, y0, x1, y1))

    final_img.save(output_path, 'PNG')
    print(f"Processed: {os.path.basename(img_path)} -> {output_path} ({final_img.size})")

os.makedirs('custom_emojis/processed', exist_ok=True)
for f in sorted(os.listdir('custom_emojis')):
    if f.endswith(('.png', '.jpg', '.jpeg', '.webp')) and not os.path.isdir(os.path.join('custom_emojis', f)):
        clean_emoji_background(os.path.join('custom_emojis', f), os.path.join('custom_emojis/processed', os.path.splitext(f)[0] + '.png'))
