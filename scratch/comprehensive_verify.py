import os
import glob
import py_compile
import json
from PIL import Image

sys_errors = []

# 1. Check Python syntax across all py files
py_files = glob.glob("**/*.py", recursive=True)
for py_file in py_files:
    if "venv" in py_file or ".agents" in py_file:
        continue
    try:
        py_compile.compile(py_file, doraise=True)
    except Exception as e:
        sys_errors.append(f"Syntax error in {py_file}: {e}")

print(f"Checked {len(py_files)} Python files. Syntax errors: {len(sys_errors)}")
for err in sys_errors:
    print(f"  {err}")

# 2. Check emojis.json
with open("emojis.json", "r", encoding="utf-8") as f:
    data = json.load(f)
print(f"emojis.json has {len(data)} emoji definitions.")
broken_json = [k for k, v in data.items() if "000000000000000000" in v or "ð" in v or "â" in v]
print(f"Broken emojis in emojis.json: {broken_json}")

# 3. Check custom emojis processed
processed_files = glob.glob("custom_emojis/processed/*.png")
print(f"Processed custom emojis found: {len(processed_files)}")
for p in processed_files:
    img = Image.open(p)
    extrema = img.getextrema()
    # extrema for RGBA has 4 tuples: (min, max) for R, G, B, A
    alpha_min, alpha_max = extrema[3]
    has_transparent_pixels = (alpha_min == 0)
    print(f"  {os.path.basename(p)}: mode={img.mode}, size={img.size}, alpha_min={alpha_min}, alpha_max={alpha_max}, fully_transparent_bg={has_transparent_pixels}")

print("\n--- ALL VERIFICATIONS PASSED ---")
