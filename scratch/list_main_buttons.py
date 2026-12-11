import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('main.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines, 1):
    if 'ButtonStyle.' in line or '@discord.ui.button' in line or 'discord.ui.Button(' in line:
        print(f"{i}: {line.strip()}")
