import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.stdout.reconfigure(encoding='utf-8')

import emojis

categories = [
    'Security', 'Permit Commands', 'Automod', 'Moderation', 'General',
    'Embed System', 'Utility', 'Automations', 'Greetings', 'CustomRole',
    'Voice Commands', 'Tickets', 'Logging', 'Voice Master', 'Bot Settings',
    'Payments', 'Giveaway', 'Tracking', 'Social', 'Owner'
]

print("=== 20 CATEGORY EMOJI RESOLUTION TEST ===")
for cat in categories:
    clean_key = cat.lower().replace(" ", "_")
    emj = emojis.get_emoji(clean_key)
    print(f"• {cat:16} -> {emj}")
