import os
import json
import asyncio
import discord
from dotenv import load_dotenv

load_dotenv()
TOKEN = os.getenv("DISCORD_TOKEN")

intents = discord.Intents.default()
client = discord.Client(intents=intents)

# Mapping from processed emoji filenames (without extension) to emojis.json keys
PROCESSED_EMOJI_KEY_MAP = {
    "security": ["security", "antinuke", "antiraid"],
    "permit commands": ["permit_commands", "permit", "permitcommands"],
    "automod": ["automod"],
    "moderation": ["moderation"],
    "general": ["general", "info"],
    "embed system": ["embed_system", "embed", "embedsystem"],
    "utility": ["utility"],
    "automations": ["automations", "automation"],
    "greetings": ["greetings", "welcome"],
    "custom roles": ["custom_roles", "roles", "customrole", "customroles"],
    "voice commands": ["voice_commands", "voice", "voicecommands"],
    "tickets": ["tickets", "helpdesk"],
    "logging": ["logging"],
    "voice master": ["voice_master", "join2create", "j2c", "voicemaster"],
    "bot settings": ["bot_settings", "settings", "branding", "custom_branding", "botsettings"],
    "payments": ["payments", "upi", "ltc"],
    "giveaway": ["giveaway"],
    "tracking": ["tracking", "leaderboard"],
    "social": ["social"],
    "owner": ["owner", "noprefix"],
}

@client.event
async def on_ready():
    print(f"Logged in as {client.user}")
    
    if not client.guilds:
        print("Bot is not in any guilds!")
        await client.close()
        return

    # Find guild with manage_emojis permission and free slots
    guild = None
    for g in client.guilds:
        perms = g.me.guild_permissions
        if getattr(perms, 'manage_expressions', False) or getattr(perms, 'manage_emojis', False) or getattr(perms, 'manage_emojis_and_stickers', False):
            if (g.emoji_limit - len(g.emojis)) >= 10:
                guild = g
                break
    if not guild:
        for g in client.guilds:
            perms = g.me.guild_permissions
            if getattr(perms, 'manage_expressions', False) or getattr(perms, 'manage_emojis', False) or getattr(perms, 'manage_emojis_and_stickers', False):
                guild = g
                break
    if not guild:
        print("Could not find a guild with emoji permissions.")
        await client.close()
        return
    
    print(f"Uploading to guild: {guild.name} ({guild.id})")
    
    # Track existing to avoid dups
    existing_names = {e.name: e for e in guild.emojis}
    
    emojis_dir = os.path.join("custom_emojis", "processed")
    emojis_json_path = "emojis.json"
    
    with open(emojis_json_path, "r", encoding="utf-8") as f:
        emojis_json = json.load(f)
        
    uploaded_count = 0
    files_to_upload = [f for f in os.listdir(emojis_dir) if f.endswith((".webp", ".gif", ".png", ".jpg")) and os.path.isfile(os.path.join(emojis_dir, f))]
    
    for filename in files_to_upload:
        raw_name = os.path.splitext(filename)[0]
        normalized_name = raw_name.lower().replace(" ", "_")
        
        emoji_name = f"ani_{normalized_name}"
        emoji_name = "".join(c for c in emoji_name if c.isalnum() or c == '_')
        if len(emoji_name) < 2:
            emoji_name = emoji_name + "_emoji"
        if len(emoji_name) > 32:
            emoji_name = emoji_name[:32]
            
        filepath = os.path.join(emojis_dir, filename)
        with open(filepath, "rb") as f:
            image_data = f.read()
            
        try:
            emoji = await guild.create_custom_emoji(name=emoji_name, image=image_data)
            emoji_str = str(emoji)
            
            # Map to normalized key
            emojis_json[normalized_name] = emoji_str
            
            # Map to all category keys from the PROCESSED_EMOJI_KEY_MAP
            raw_lower = raw_name.lower()
            if raw_lower in PROCESSED_EMOJI_KEY_MAP:
                for key in PROCESSED_EMOJI_KEY_MAP[raw_lower]:
                    emojis_json[key] = emoji_str
                    print(f"  -> Mapped to key: {key}")
            
            print(f"Uploaded {raw_name} -> {emoji}")
            uploaded_count += 1
            await asyncio.sleep(2)
        except discord.HTTPException as e:
            if e.code == 30008:
                print("Max emojis reached on this guild. Trying to find another guild...")
                switched = False
                for g in client.guilds:
                    if g.id != guild.id:
                        guild = g
                        print(f"Switched to guild: {guild.name} ({guild.id})")
                        switched = True
                        break
                if not switched:
                    print("No other guilds available to upload emojis. Stopping.")
                    break
                try:
                    emoji = await guild.create_custom_emoji(name=emoji_name, image=image_data)
                    emoji_str = str(emoji)
                    emojis_json[normalized_name] = emoji_str
                    raw_lower = raw_name.lower()
                    if raw_lower in PROCESSED_EMOJI_KEY_MAP:
                        for key in PROCESSED_EMOJI_KEY_MAP[raw_lower]:
                            emojis_json[key] = emoji_str
                    print(f"Uploaded {raw_name} -> {emoji} on new guild")
                    uploaded_count += 1
                    await asyncio.sleep(2)
                except Exception as e2:
                    print(f"Failed on new guild: {e2}")
            else:
                print(f"HTTP Failed to upload {raw_name}: {e}")
        except Exception as e:
            print(f"Failed to upload {raw_name}: {e}")
            
    with open(emojis_json_path, "w", encoding="utf-8") as f:
        json.dump(emojis_json, f, indent=4, ensure_ascii=False)
        
    print(f"Done! Uploaded {uploaded_count} emojis.")
    await client.close()

client.run(TOKEN)
