import asyncio
import os
import sys
import discord
from discord.ext import commands

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.stdout.reconfigure(encoding='utf-8')

async def test_extension_loading():
    print("=== TESTING EXTENSION LOADING ===")
    intents = discord.Intents.default()
    intents.message_content = True
    bot = commands.Bot(command_prefix="!", intents=intents)
    
    cogs_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "cogs")
    cog_files = [
        f[:-3] for f in os.listdir(cogs_dir)
        if f.endswith('.py') and not f.startswith('__')
    ]
    
    errors = []
    for cog in sorted(cog_files):
        ext_name = f"cogs.{cog}"
        try:
            await bot.load_extension(ext_name)
            print(f"[OK] Loaded {ext_name} extension successfully")
        except Exception as e:
            print(f"[ERROR] Failed to load {ext_name}: {e}")
            errors.append((ext_name, str(e)))
            
    if errors:
        print(f"\nFAILED: {len(errors)} extensions failed to load!")
        for ext, err in errors:
            print(f"  {ext}: {err}")
        sys.exit(1)
    else:
        print(f"\nSUCCESS: All {len(cog_files)} cogs loaded with 0 errors!")

if __name__ == "__main__":
    asyncio.run(test_extension_loading())
