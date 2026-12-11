import os
import json
import re
import discord

# Canonical Aliases for Category and Module Names
EMOJI_ALIASES = {
    "customrole": "custom_roles",
    "custom_role": "custom_roles",
    "roles": "custom_roles",
    "customroles": "custom_roles",
    "voicemaster": "voice_master",
    "j2c": "voice_master",
    "join2create": "voice_master",
    "botsettings": "bot_settings",
    "branding": "bot_settings",
    "custom_branding": "bot_settings",
    "settings": "bot_settings",
    "embedsystem": "embed_system",
    "voicecommands": "voice_commands",
    "permitcommands": "permit_commands",
    "permit": "permit_commands",
    "automation": "automations",
    "helpdesk": "tickets",
    "leaderboard": "tracking",
    "noprefix": "owner",
}

# Default Custom Discord Emojis
DEFAULT_EMOJIS = {
    # 20 Main UI Help Categories & Modules
    "security": "<:ani_security:1543165411711782962>",
    "antinuke": "<:ani_security:1543165411711782962>",
    "antiraid": "<:ani_security:1543165411711782962>",
    "permit_commands": "<:ani_permit_commands:1543165398130884652>",
    "permit": "<:ani_permit_commands:1543165398130884652>",
    "permitcommands": "<:ani_permit_commands:1543165398130884652>",
    "automod": "<:ani_automod:1543170606328053792>",
    "moderation": "<:ani_moderation:1543170616507768832>",
    "general": "<:ani_general:1543165316140638249>",
    "info": "<:ani_general:1543165316140638249>",
    "games": "🎮",
    "embed_system": "<:ani_embed_system:1543165305830772769>",
    "embed": "<:ani_embed_system:1543165305830772769>",
    "embedsystem": "<:ani_embed_system:1543165305830772769>",
    "utility": "<:ani_utility:1543165452581216337>",
    "automations": "<:ani_automations:1543165242358374501>",
    "automation": "<:ani_automations:1543165242358374501>",
    "autoresponders": "💖",
    "greetings": "<:ani_greetings:1543165337170878525>",
    "welcome": "<:ani_greetings:1543165337170878525>",
    "custom_roles": "<:ani_custom_roles:1543165288541978668>",
    "customrole": "<:ani_custom_roles:1543165288541978668>",
    "customroles": "<:ani_custom_roles:1543165288541978668>",
    "roles": "<:ani_custom_roles:1543165288541978668>",
    "voice_commands": "<:ani_voice_commands:1543165478401478716>",
    "voicecommands": "<:ani_voice_commands:1543165478401478716>",
    "voice": "<:ani_voice_commands:1543165478401478716>",
    "tickets": "<:ani_tickets:1543170636199895052>",
    "helpdesk": "<:ani_tickets:1543170636199895052>",
    "logging": "<:ani_logging:1543170646404767824>",
    "voice_master": "<:ani_voice_master:1543170656848445533>",
    "voicemaster": "<:ani_voice_master:1543170656848445533>",
    "join2create": "<:ani_voice_master:1543170656848445533>",
    "j2c": "<:ani_voice_master:1543170656848445533>",
    "bot_settings": "<:ani_bot_settings:1543165270162546749>",
    "botsettings": "<:ani_bot_settings:1543165270162546749>",
    "settings": "<:ani_bot_settings:1543165270162546749>",
    "branding": "<:ani_bot_settings:1543165270162546749>",
    "custom_branding": "<:ani_bot_settings:1543165270162546749>",
    "payments": "<:ani_payments:1543165383077396580>",
    "success": "<:ani_success:1532352109473824819>",
    "fail": "<:ani_error:1532351580282556428>",
    "tick": "<:ani_success:1532352109473824819>",
    "cross": "<:ani_error:1532351580282556428>",
    "error": "<:ani_error:1532351580282556428>",
    "failed": "<:ani_error:1532351580282556428>",
    "upi": "💳",
    "ltc": "💳",
    "giveaway": "<:ani_giveaway:1543165325527220320>",
    "tracking": "<:ani_tracking:1543170667262779472>",
    "leaderboard": "<:ani_tracking:1543170667262779472>",
    "social": "<:ani_social:1543170677257801868>",
    "noprefix": "<:ani_owner:1543165374466367528>",
    "owner": "<:ani_owner:1543165374466367528>",
    "premium": "💎",
    "premium_avon": "💎",
    
    # UI Elements & Statuses
    "ticket_open": "🎫",
    "lock": "🔒",
    "unlock": "🔓",
    "warn": "⚠️",
    "warning": "⚠️",
    "mute": "🔇",
    "kick": "👢",
    "gwkick": "👢",
    "ban": "🔨",
    "global": "🌐",
    "server": "🏠",
    "delete": "🗑️",
    "unhide": "👁️",
    "hide": "👻",

    # Actions & Logging
    "rename": "📝",
    "profiles": "👤",
    "channel_create": "➕",
    "channel_delete": "🗑️",
    "channel_update": "📝",
    "emergency": "🚨",
    "emoji_create": "✨",
    "emoji_delete": "🗑️",
    "event_sub": "📅",
    "goodbye": "👋",
    "member_ban": "🔨",
    "member_unban": "🔓",
    "nuke": "💣",
    "sticker": "🏷️",
    "thread_delete": "🗑️",
    "timeout": "⏳",
    "timeout_remove": "⌛",
    "upload": "📤",
    "automod_rule": "🛡️",

    # Navigation & Indicators
    "star": "⭐",
    "link": "🔗",
    "ping": "🏓",
    "tip": "💡",
    "arrow": "❯",
    "bullet": "•",
    "point": "👉"
}

try:
    base_dir = os.path.dirname(os.path.abspath(__file__))
except NameError:
    base_dir = "dist" if os.path.exists("dist/emojis.json") else "."
EMOJIS_FILE = os.path.join(base_dir, "emojis.json")

# Load customized emojis if exists, otherwise create it with defaults
def load_emojis():
    emojis = DEFAULT_EMOJIS.copy()
    if os.path.exists(EMOJIS_FILE):
        try:
            with open(EMOJIS_FILE, "r", encoding="utf-8") as f:
                user_configs = json.load(f)
                for k, v in user_configs.items():
                    if v and "000000000000000000" not in str(v):
                        # Filter out broken owner tag
                        if k == "owner" and "<:owner:1515055094171832563>" in str(v):
                            continue
                        emojis[k] = v
        except Exception as e:
            print(f"Error loading emojis.json: {e}")
    else:
        try:
            with open(EMOJIS_FILE, "w", encoding="utf-8") as f:
                json.dump(DEFAULT_EMOJIS, f, indent=4, ensure_ascii=False)
        except Exception as e:
            print(f"Error writing default emojis.json: {e}")
    return emojis

# Load on module import
EMOJI_MAPPING = load_emojis()

def reload_emojis():
    global EMOJI_MAPPING
    EMOJI_MAPPING = load_emojis()

def save_emojis(new_emojis):
    try:
        current = {}
        if os.path.exists(EMOJIS_FILE):
            with open(EMOJIS_FILE, "r", encoding="utf-8") as f:
                current = json.load(f)
        for k, v in new_emojis.items():
            current[k] = v
        with open(EMOJIS_FILE, "w", encoding="utf-8") as f:
            json.dump(current, f, indent=4, ensure_ascii=False)
        reload_emojis()
    except Exception as e:
        print(f"Error saving emojis: {e}")


bot_instance = None

UNICODE_FALLBACKS = {
    "security": "🛡️",
    "antinuke": "🛡️",
    "antiraid": "🛡️",
    "permit_commands": "👑",
    "permit": "👑",
    "automod": "🛡️",
    "moderation": "⚒️",
    "general": "👻",
    "embed_system": "❇️",
    "embed": "❇️",
    "utility": "⚙️",
    "automations": "🔗",
    "automation": "🔗",
    "autoresponders": "💖",
    "greetings": "🚪",
    "welcome": "🚪",
    "custom_roles": "🤌",
    "customrole": "🤌",
    "roles": "🤌",
    "voice_commands": "🔊",
    "voice": "🔊",
    "tickets": "🐍",
    "logging": "🦇",
    "voice_master": "📢",
    "join2create": "📢",
    "j2c": "📢",
    "bot_settings": "⚙️",
    "settings": "⚙️",
    "branding": "⚙️",
    "custom_branding": "⚙️",
    "payments": "💳",
    "upi": "💳",
    "ltc": "💳",
    "giveaway": "🎉",
    "success": "✅",
    "fail": "❌",
    "tick": "✅",
    "cross": "❌",
    "error": "❌",
    "failed": "❌",
    "tracking": "📊",
    "social": "💬",
    "owner": "👑",
    "hide": "👻",
    "unhide": "👁️",
    "lock": "🔒",
    "unlock": "🔓",
    "warn": "⚠️",
    "warning": "⚠️",
    "mute": "🔇",
    "kick": "👢",
    "gwkick": "👢",
    "ban": "🔨",
    "global": "🌐",
    "server": "🏠",
    "delete": "🗑️",
    "rename": "📝",
    "profiles": "👤",
    "channel_create": "➕",
    "channel_delete": "🗑️",
    "channel_update": "📝",
    "emergency": "🚨",
    "emoji_create": "✨",
    "emoji_delete": "🗑️",
    "event_sub": "📅",
    "goodbye": "👋",
    "member_ban": "🔨",
    "member_unban": "🔓",
    "nuke": "💣",
    "sticker": "🏷️",
    "thread_delete": "🗑️",
    "timeout": "⏳",
    "timeout_remove": "⌛",
    "upload": "📤",
    "automod_rule": "🛡️",
    "star": "⭐",
    "link": "🔗",
    "ping": "🏓",
    "tip": "💡",
    "arrow": "❯",
    "bullet": "•",
    "point": "👉"
}

def parse_emoji_str(val: str) -> str:
    if not val:
        return ""
    val = str(val).strip()
    gif_match = re.match(r"https?://cdn\.discordapp\.com/emojis/(\d+)\.gif(?:\?\S*)?", val)
    if gif_match:
        return f"<a:custom:{gif_match.group(1)}>"
    png_match = re.match(r"https?://cdn\.discordapp\.com/emojis/(\d+)\.(?:png|webp)(?:\?\S*)?", val)
    if png_match:
        return f"<:custom:{png_match.group(1)}>"
    return val

def get_emoji(name: str) -> str:
    """Get the string representation of a custom emoji (<:name:id> or <a:name:id>) or unicode fallback."""
    if not name:
        return ""
    name_str = str(name).strip()

    parsed_cdn = parse_emoji_str(name_str)
    if parsed_cdn != name_str:
        return parsed_cdn

    if name_str.startswith("<:") or name_str.startswith("<a:"):
        return name_str

    clean_name = name_str.lower().replace(" ", "_")
    if clean_name.startswith("ani_"):
        clean_name = clean_name[4:]

    # Check canonical aliases
    clean_name = EMOJI_ALIASES.get(clean_name, clean_name)

    # 1. Live Bot Guild Emoji Check (Dynamic resolution from connected servers)
    if bot_instance and hasattr(bot_instance, 'emojis') and bot_instance.emojis:
        bot_emj = (
            discord.utils.get(bot_instance.emojis, name=f"ani_{clean_name}") or
            discord.utils.get(bot_instance.emojis, name=clean_name) or
            discord.utils.get(bot_instance.emojis, name=f"ani_{name_str.lower().replace(' ', '_')}") or
            discord.utils.get(bot_instance.emojis, name=name_str.lower().replace(' ', '_'))
        )
        if bot_emj:
            return str(bot_emj)

    # 2. Configured emojis mapping & defaults
    emoji_str = EMOJI_MAPPING.get(clean_name, "") or DEFAULT_EMOJIS.get(clean_name, "")
    if emoji_str and "000000000000000000" not in emoji_str:
        return emoji_str

    # 3. Unicode fallback
    return UNICODE_FALLBACKS.get(clean_name, UNICODE_FALLBACKS.get(name_str, "🌐"))

def get_ui_emoji(name: str):
    """Get the emoji object for Discord UI components (Buttons, SelectOptions)."""
    if not name:
        return None
    name_str = str(name).strip()
    clean_name = name_str.lower().replace(" ", "_")
    if clean_name.startswith("ani_"):
        clean_name = clean_name[4:]
    clean_name = EMOJI_ALIASES.get(clean_name, clean_name)

    # Check live bot instance first for direct PartialEmoji
    if bot_instance and hasattr(bot_instance, 'emojis') and bot_instance.emojis:
        bot_emj = (
            discord.utils.get(bot_instance.emojis, name=f"ani_{clean_name}") or
            discord.utils.get(bot_instance.emojis, name=clean_name) or
            discord.utils.get(bot_instance.emojis, name=f"ani_{name_str.lower().replace(' ', '_')}") or
            discord.utils.get(bot_instance.emojis, name=name_str.lower().replace(' ', '_'))
        )
        if bot_emj:
            return bot_emj

    emoji_str = get_emoji(clean_name) or name_str

    if emoji_str and (emoji_str.startswith("<:") or emoji_str.startswith("<a:")):
        try:
            return discord.PartialEmoji.from_str(emoji_str)
        except Exception:
            return UNICODE_FALLBACKS.get(clean_name, "🌐")

    return emoji_str
