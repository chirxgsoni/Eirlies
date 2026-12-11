import os
import collections
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops

def clean_emoji_robust(img_path, output_path):
    img = Image.open(img_path).convert('RGBA')
    w, h = img.size

    # Collect border pixels around perimeter (inset 2px to avoid corner artifacts)
    border_pixels = []
    for x in range(2, w - 2):
        border_pixels.append(img.getpixel((x, 2))[:3])
        border_pixels.append(img.getpixel((x, h - 3))[:3])
    for y in range(2, h - 2):
        border_pixels.append(img.getpixel((2, y))[:3])
        border_pixels.append(img.getpixel((w - 3, y))[:3])

    # Find dominant background color
    counts = collections.Counter(border_pixels)
    bg_color, _ = counts.most_common(1)[0]
    
    is_white_bg = (bg_color[0] > 200 and bg_color[1] > 200 and bg_color[2] > 200)

    # If dark Discord theme, standard bg is around (48, 49, 53)
    if not is_white_bg:
        target_r, target_g, target_b = 49, 50, 53
    else:
        target_r, target_g, target_b = bg_color

    r, g, b, a = img.split()

    diff_r = ImageChops.difference(r, Image.new('L', (w, h), target_r))
    diff_g = ImageChops.difference(g, Image.new('L', (w, h), target_g))
    diff_b = ImageChops.difference(b, Image.new('L', (w, h), target_b))

    diff = ImageChops.add(ImageChops.add(diff_r, diff_g), diff_b)

    # For white/light bg images: also catch pure white / light gray
    if is_white_bg:
        # High brightness pixels should also be treated as bg
        # diff from white
        diff_white = ImageChops.add(ImageChops.add(
            ImageChops.difference(r, Image.new('L', (w, h), 255)),
            ImageChops.difference(g, Image.new('L', (w, h), 255))),
            ImageChops.difference(b, Image.new('L', (w, h), 255))
        )
        diff = ImageChops.lighter(diff, diff_white)

    # Threshold
    thresh = 28 if not is_white_bg else 35
    fg_mask = diff.point(lambda p: 255 if p > thresh else 0, mode='L')

    # Seed floodfill on inverted mask from all 4 borders to remove external background
    bg_connected = Image.new('L', (w + 4, h + 4), 0)
    inv_fg = ImageOps.invert(fg_mask)
    bg_connected.paste(inv_fg, (2, 2))

    # Flood fill outside
    ImageDraw.floodfill(bg_connected, (0, 0), 255)
    ImageDraw.floodfill(bg_connected, (w + 3, 0), 255)
    ImageDraw.floodfill(bg_connected, (0, h + 3), 255)
    ImageDraw.floodfill(bg_connected, (w + 3, h + 3), 255)

    external_bg = bg_connected.crop((2, 2, w + 2, h + 2))
    alpha_mask = ImageOps.invert(external_bg)

    # Antialiasing feather
    alpha_mask = alpha_mask.filter(ImageFilter.GaussianBlur(radius=0.6))
    alpha_mask = alpha_mask.point(lambda p: int(min(255, max(0, (p - 30) * (255 / (220 - 30))))))

    final_img = Image.merge('RGBA', (r, g, b, alpha_mask))

    # Autocrop transparent borders
    bbox = final_img.getbbox()
    if bbox:
        pad = 6
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(w, bbox[2] + pad)
        y1 = min(h, bbox[3] + pad)
        final_img = final_img.crop((x0, y0, x1, y1))

    final_img.save(output_path, 'PNG')
    print(f"Processed: {os.path.basename(img_path):22s} -> {output_path} (Final Size: {final_img.size})")

os.makedirs('custom_emojis/processed', exist_ok=True)
for f in sorted(os.listdir('custom_emojis')):
    if f.endswith(('.png', '.jpg', '.jpeg', '.webp')) and not os.path.isdir(os.path.join('custom_emojis', f)):
        clean_emoji_robust(os.path.join('custom_emojis', f), os.path.join('custom_emojis/processed', os.path.splitext(f)[0] + '.png'))
