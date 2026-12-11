import os
import collections
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops

def clean_emoji_perfect(img_path, output_path):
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

    counts = collections.Counter(border_pixels)
    bg_color, _ = counts.most_common(1)[0]
    
    is_white_bg = (bg_color[0] > 190 and bg_color[1] > 190 and bg_color[2] > 190)

    # For dark Discord theme images, background is around (48, 49, 53)
    if not is_white_bg:
        target_r, target_g, target_b = 49, 50, 53
        thresh = 26
    else:
        target_r, target_g, target_b = bg_color
        thresh = 30

    r, g, b, a = img.split()

    diff_r = ImageChops.difference(r, Image.new('L', (w, h), target_r))
    diff_g = ImageChops.difference(g, Image.new('L', (w, h), target_g))
    diff_b = ImageChops.difference(b, Image.new('L', (w, h), target_b))

    diff = ImageChops.add(ImageChops.add(diff_r, diff_g), diff_b)

    if is_white_bg:
        # Also check if pixel is near pure white or light grey (>210 in all channels)
        # Any pixel where r > 210, g > 210, b > 210 with low color variance is background
        pixels = img.load()
        mask_im = Image.new('L', (w, h), 0)
        mask_draw = mask_im.load()
        for x in range(w):
            for y in range(h):
                pr, pg, pb, _ = pixels[x, y]
                # If pixel is light grey or white
                if pr > 210 and pg > 210 and pb > 210 and abs(pr - pg) < 15 and abs(pg - pb) < 15:
                    mask_draw[x, y] = 255 # bg
                elif abs(pr - target_r) + abs(pg - target_g) + abs(pb - target_b) <= thresh:
                    mask_draw[x, y] = 255 # bg
                else:
                    mask_draw[x, y] = 0 # fg
        inv_fg = mask_im
    else:
        # 255 = fg, 0 = bg
        fg_mask = diff.point(lambda p: 255 if p > thresh else 0, mode='L')
        inv_fg = ImageOps.invert(fg_mask)

    # Seed floodfill on inverted mask from all 4 borders to remove external background
    bg_connected = Image.new('L', (w + 4, h + 4), 0)
    bg_connected.paste(inv_fg, (2, 2))

    # Flood fill outside
    ImageDraw.floodfill(bg_connected, (0, 0), 255)
    ImageDraw.floodfill(bg_connected, (w + 3, 0), 255)
    ImageDraw.floodfill(bg_connected, (0, h + 3), 255)
    ImageDraw.floodfill(bg_connected, (w + 3, h + 3), 255)

    external_bg = bg_connected.crop((2, 2, w + 2, h + 2))
    alpha_mask = ImageOps.invert(external_bg)

    # Soft feather
    alpha_mask = alpha_mask.filter(ImageFilter.GaussianBlur(radius=0.5))
    alpha_mask = alpha_mask.point(lambda p: int(min(255, max(0, (p - 25) * (255 / (220 - 25))))))

    final_img = Image.merge('RGBA', (r, g, b, alpha_mask))

    # Autocrop transparent borders
    bbox = final_img.getbbox()
    if bbox:
        pad = 4
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(w, bbox[2] + pad)
        y1 = min(h, bbox[3] + pad)
        final_img = final_img.crop((x0, y0, x1, y1))

    final_img.save(output_path, 'PNG')
    
    # Calculate stats
    r_f, g_f, b_f, a_f = final_img.split()
    total_px = final_img.width * final_img.height
    fg_px = sum(1 for p in a_f.getdata() if p > 20)
    fg_pct = (fg_px / total_px) * 100
    print(f"Processed: {os.path.basename(img_path):22s} -> {output_path} | Size: {final_img.size} | FG: {fg_pct:.1f}%")

os.makedirs('custom_emojis/processed', exist_ok=True)
for f in sorted(os.listdir('custom_emojis')):
    if f.endswith(('.png', '.jpg', '.jpeg', '.webp')) and not os.path.isdir(os.path.join('custom_emojis', f)):
        clean_emoji_perfect(os.path.join('custom_emojis', f), os.path.join('custom_emojis/processed', os.path.splitext(f)[0] + '.png'))
