import os
import sys
import re
import json

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

print('=== SCANNING CODEBASE FOR EMOJI ERRORS ===')

# Check emojis.py and emojis.json first
import emojis

for k, v in emojis.DEFAULT_EMOJIS.items():
    if '000000000000000000' in str(v):
        print(f"[ERROR] emojis.py: DEFAULT_EMOJIS['{k}'] has invalid dummy ID '{v}'")

for k, v in emojis.UNICODE_FALLBACKS.items():
    if str(v).startswith('<:') or str(v).startswith('<a:'):
        print(f"[ERROR] emojis.py: UNICODE_FALLBACKS['{k}'] is custom emoji instead of Unicode '{v}'")

with open('emojis.json', 'r', encoding='utf-8') as f:
    json_data = json.load(f)

for k, v in json_data.items():
    if any(m in str(v) for m in ['ð', 'â', 'Γ', '≡', '∩']):
        print(f"[ERROR] emojis.json: key '{k}' has Mojibake encoding error: '{v}'")

# Check J2C Icons
from j2c_icons import FALLBACK_UNICODE_EMOJIS
for k, v in FALLBACK_UNICODE_EMOJIS.items():
    if str(v).startswith('<:') or str(v).startswith('<a:'):
        print(f"[ERROR] j2c_icons.py: FALLBACK_UNICODE_EMOJIS['{k}'] contains custom emoji string '{v}' instead of Unicode")

files_to_check = ['main.py', 'emojis.py', 'j2c_icons.py'] + [os.path.join('cogs', f) for f in os.listdir('cogs') if f.endswith('.py')]

# Check all py files
for file in files_to_check:
    if not os.path.exists(file):
        continue
    with open(file, 'r', encoding='utf-8', errors='replace') as f:
        lines = f.readlines()
        
    for idx, line in enumerate(lines, 1):
        # 1. Missing f-string prefix when using {get_emoji
        if '{get_emoji(' in line or '{get_ui_emoji(' in line:
            # Look for non-f strings containing {get_emoji
            # Match any quoted string
            matches = re.finditer(r'([a-zA-Z]*)(["\'])(.*?)\2', line)
            for m in matches:
                pfx = m.group(1).lower()
                content = m.group(3)
                if ('{get_emoji(' in content or '{get_ui_emoji(' in content) and 'f' not in pfx:
                    print(f"[ERROR] {file}:{idx}: Missing f-string prefix on string containing get_emoji: {line.strip()[:120]}")

        # 2. Raw custom emoji string passed to @discord.ui.button(..., emoji="<:...>")
        if '@discord.ui.button(' in line:
            if re.search(r'emoji\s*=\s*["\']<a?:', line):
                print(f"[ERROR] {file}:{idx}: Raw custom emoji string in @discord.ui.button decorator: {line.strip()[:120]}")

        # 3. Mojibake in python files
        for mb in ['ðŸ', 'â€', 'Γ£', 'Γ¥', '≡ƒ', 'ΓÜ', 'â\x80']:
            if mb in line:
                print(f"[ERROR] {file}:{idx}: Mojibake / encoding corruption ({mb}): {line.strip()[:120]}")

        # 4. Dummy 0 ID emoji in code
        dummy_match = re.search(r'<a?:[a-zA-Z0-9_]+:0{10,}>', line)
        if dummy_match and file != 'emojis.py':
            print(f"[ERROR] {file}:{idx}: Dummy ID emoji in code: {dummy_match.group(0)}")

        # 5. Invalid custom emoji syntax
        bad_syntax = re.findall(r'<a?:[^:>]+:[^0-9>]+>', line)
        if bad_syntax:
            print(f"[ERROR] {file}:{idx}: Malformed emoji syntax: {bad_syntax}")
