import os
import re
import json
import sys

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

with open('emojis.json', 'r', encoding='utf-8') as f:
    emojis_json = json.load(f)

import emojis
all_keys = set(emojis.DEFAULT_EMOJIS.keys()) | set(emojis.UNICODE_FALLBACKS.keys()) | set(emojis_json.keys())

files = ['main.py', 'emojis.py', 'j2c_icons.py'] + [os.path.join('cogs', f) for f in os.listdir('cogs') if f.endswith('.py')]

all_calls = set()
for file in files:
    if not os.path.exists(file):
        continue
    with open(file, 'r', encoding='utf-8') as f:
        content = f.read()
    for m in re.finditer(r'get_(?:ui_)?emoji\([\'"]([^\'"]+)[\'"]\)', content):
        all_calls.add(m.group(1))

print('Total distinct emoji keys called in codebase:', len(all_calls))
missing = [k for k in sorted(list(all_calls)) if k.lower().replace(' ', '_') not in all_keys and (k.lower().replace(' ', '_')[4:] if k.lower().startswith('ani_') else k) not in all_keys]
print('Missing keys that need fallbacks/definitions:', missing)
