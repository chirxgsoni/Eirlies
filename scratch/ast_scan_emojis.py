import os
import sys
import re
import ast
import json

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

files_to_check = ['main.py', 'emojis.py', 'j2c_icons.py'] + [os.path.join('cogs', f) for f in os.listdir('cogs') if f.endswith('.py')]

print('=== ADVANCED AST & STATIC ANALYSIS SCAN ===')

with open('emojis.json', 'r', encoding='utf-8') as f:
    emojis_json = json.load(f)

import emojis
valid_emoji_keys = set(emojis.DEFAULT_EMOJIS.keys()).union(set(emojis.UNICODE_FALLBACKS.keys())).union(set(emojis_json.keys()))

unmapped_calls = []
raw_strings_with_interpolation = []
raw_custom_emoji_buttons = []

for filepath in files_to_check:
    if not os.path.exists(filepath):
        continue
    with open(filepath, 'r', encoding='utf-8') as f:
        src = f.read()

    try:
        tree = ast.parse(src, filename=filepath)
    except SyntaxError as e:
        print(f"[SYNTAX ERROR] in {filepath}: {e}")
        continue

    class EmojiVisitor(ast.NodeVisitor):
        def __init__(self, filename):
            self.filename = filename

        def visit_Constant(self, node):
            if isinstance(node.value, str):
                if '{get_emoji(' in node.value or '{get_ui_emoji(' in node.value:
                    raw_strings_with_interpolation.append((self.filename, node.lineno, node.value.strip()[:120]))
            self.generic_visit(node)

        def visit_Call(self, node):
            if isinstance(node.func, ast.Name) and node.func.id in ['get_emoji', 'get_ui_emoji']:
                if node.args and isinstance(node.args[0], ast.Constant) and isinstance(node.args[0].value, str):
                    key = node.args[0].value.lower().replace(' ', '_')
                    if key.startswith('ani_'):
                        key = key[4:]
                    if key not in valid_emoji_keys:
                        unmapped_calls.append((self.filename, node.lineno, node.func.id, key))
            
            for kw in node.keywords:
                if kw.arg == 'emoji':
                    if isinstance(kw.value, ast.Constant) and isinstance(kw.value.value, str):
                        val = kw.value.value
                        if val.startswith('<:') or val.startswith('<a:'):
                            raw_custom_emoji_buttons.append((self.filename, node.lineno, f"Button call: {val}"))

            self.generic_visit(node)

        def visit_FunctionDef(self, node):
            for dec in node.decorator_list:
                if isinstance(dec, ast.Call):
                    for kw in dec.keywords:
                        if kw.arg == 'emoji':
                            if isinstance(kw.value, ast.Constant) and isinstance(kw.value.value, str):
                                val = kw.value.value
                                if val.startswith('<:') or val.startswith('<a:'):
                                    raw_custom_emoji_buttons.append((self.filename, dec.lineno, f"@button decorator: {val}"))
            self.generic_visit(node)

    visitor = EmojiVisitor(filepath)
    visitor.visit(tree)

print('\n--- 1. Raw strings with un-interpolated {get_emoji...} expressions ---')
for fn, ln, txt in raw_strings_with_interpolation:
    print(f"{fn}:{ln} -> {txt}")

print('\n--- 2. Raw custom emoji strings in Buttons / Decorators ---')
for fn, ln, txt in raw_custom_emoji_buttons:
    print(f"{fn}:{ln} -> {txt}")

print('\n--- 3. Unmapped emoji keys requested in get_emoji / get_ui_emoji ---')
for fn, ln, func, key in unmapped_calls:
    print(f"{fn}:{ln} -> {func}('{key}')")

