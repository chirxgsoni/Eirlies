import json

with open('emojis.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

# Fix Mojibake in emojis.json
mojibake_fixes = {
    "lock": "🔒",
    "mute": "🔇",
    "link": "🔗",
    "tip": "💡",
    "bullet": "•",
}

for k, v in mojibake_fixes.items():
    data[k] = v

with open('emojis.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=4, ensure_ascii=False)

print("emojis.json successfully cleaned and saved with valid UTF-8 emojis!")
