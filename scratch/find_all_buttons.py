import os
import sys

sys.stdout.reconfigure(encoding='utf-8')

files = ['main.py'] + [os.path.join('cogs', f) for f in os.listdir('cogs') if f.endswith('.py')]

total_buttons = 0
for file in files:
    with open(file, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    file_buttons = []
    for i, line in enumerate(lines, 1):
        if 'ButtonStyle.' in line or '@discord.ui.button' in line or 'discord.ui.Button(' in line:
            file_buttons.append((i, line.strip()))
    if file_buttons:
        print(f"\n=== {file} ({len(file_buttons)} button references) ===")
        for ln, txt in file_buttons:
            print(f"   L{ln}: {txt}")
        total_buttons += len(file_buttons)

print(f"\nTotal button references found: {total_buttons}")
