import os
import math
from PIL import Image, ImageFilter

def remove_background(img_path, output_path):
    img = Image.open(img_path).convert('RGBA')
    w, h = img.size
    pixels = img.load()

    # Determine background type: white-ish or dark discord background
    # Sample corners
    corners = [img.getpixel((0,0)), img.getpixel((w-1,0)), img.getpixel((0,h-1)), img.getpixel((w-1,h-1))]
    avg_r = sum(c[0] for c in corners) / 4
    avg_g = sum(c[1] for c in corners) / 4
    avg_b = sum(c[2] for c in corners) / 4

    is_white_bg = (avg_r > 200 and avg_g > 200 and avg_b > 200)

    # Flood fill mask from borders
    # 0 = not visited, 1 = background, 2 = foreground
    mask = [[0 for _ in range(h)] for _ in range(w)]
    queue = []

    # Add all border pixels to queue
    for x in range(w):
        queue.append((x, 0))
        queue.append((x, h-1))
    for y in range(h):
        queue.append((0, y))
        queue.append((w-1, y))

    def color_dist(c1, c2):
        return math.sqrt((c1[0]-c2[0])**2 + (c1[1]-c2[1])**2 + (c1[2]-c2[2])**2)

    bg_seed = (avg_r, avg_g, avg_b)
    threshold = 45 if is_white_bg else 35

    # BFS flood fill for background
    for (x, y) in queue:
        mask[x][y] = 1

    head = 0
    while head < len(queue):
        cx, cy = queue[head]
        head += 1

        c_color = pixels[cx, cy]
        for nx, ny in [(cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)]:
            if 0 <= nx < w and 0 <= ny < h and mask[nx][ny] == 0:
                n_color = pixels[nx, ny]
                # Distance to bg seed or immediate neighbor
                d_seed = color_dist(n_color[:3], bg_seed)
                d_curr = color_dist(n_color[:3], c_color[:3])
                
                # Check if it matches background
                if is_white_bg:
                    is_bg = (n_color[0] > 215 and n_color[1] > 215 and n_color[2] > 215) or (d_seed < threshold and d_curr < 25)
                else:
                    is_bg = (d_seed < threshold and d_curr < 20) or (abs(n_color[0]-49) < 18 and abs(n_color[1]-50) < 18 and abs(n_color[2]-54) < 18)

                if is_bg:
                    mask[nx][ny] = 1
                    queue.append((nx, ny))
                else:
                    mask[nx][ny] = 2

    # Create new transparent image
    out_img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    out_pixels = out_img.load()

    # Build alpha channel with smooth antialiasing
    for x in range(w):
        for y in range(h):
            if mask[x][y] == 1:
                out_pixels[x, y] = (0, 0, 0, 0)
            else:
                r, g, b, a = pixels[x, y]
                # Edge feathering: if near background, calculate alpha proportionally
                min_bg_dist = 999
                for dx in range(-2, 3):
                    for dy in range(-2, 3):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h and mask[nx][ny] == 1:
                            dist = math.sqrt(dx*dx + dy*dy)
                            if dist < min_bg_dist:
                                min_bg_dist = dist
                if min_bg_dist < 1.5:
                    alpha_factor = min_bg_dist / 1.5
                    alpha = int(255 * alpha_factor)
                else:
                    alpha = 255
                out_pixels[x, y] = (r, g, b, min(a, alpha))

    # Auto-crop to bounding box
    bbox = out_img.getbbox()
    if bbox:
        out_img = out_img.crop(bbox)

    out_img.save(output_path, 'PNG')
    print(f"Processed: {os.path.basename(img_path)} -> {output_path} (Cropped size: {out_img.size})")

os.makedirs('custom_emojis/processed', exist_ok=True)
for f in sorted(os.listdir('custom_emojis')):
    if f.endswith(('.png', '.jpg', '.jpeg', '.webp')) and not os.path.isdir(os.path.join('custom_emojis', f)):
        remove_background(os.path.join('custom_emojis', f), os.path.join('custom_emojis/processed', os.path.splitext(f)[0] + '.png'))
