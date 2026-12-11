import discord
import re
from emojis import get_emoji

def is_valid_url(url: str) -> bool:
    if not url:
        return False
    url = str(url).strip()
    return url.startswith(("http://", "https://"))

def truncate_str(val: str, max_len: int) -> str:
    if not val:
        return val
    val = str(val)
    return val[:max_len] if len(val) > max_len else val

def to_unicode_font(text: str, style: str) -> str:
    result = []
    for char in text:
        code = ord(char)
        if 65 <= code <= 90:  # A-Z
            if style == "bold":
                result.append(chr(code + 120211))
            elif style == "italic":
                result.append(chr(code + 119795))
            elif style == "bolditalic":
                result.append(chr(code + 120263))
            elif style == "mono":
                result.append(chr(code + 120367))
            elif style == "script":
                result.append(chr(code + 119899))
            elif style == "fraktur":
                result.append(chr(code + 120003))
            elif style == "double":
                result.append(chr(code + 120055))
            else:
                result.append(char)
        elif 97 <= code <= 122:  # a-z
            if style == "bold":
                result.append(chr(code + 120205))
            elif style == "italic":
                if char == 'h':
                    result.append(chr(0x210E))
                else:
                    result.append(chr(code + 119789))
            elif style == "bolditalic":
                result.append(chr(code + 120257))
            elif style == "mono":
                result.append(chr(code + 120361))
            elif style == "script":
                result.append(chr(code + 119893))
            elif style == "fraktur":
                result.append(chr(code + 119997))
            elif style == "double":
                result.append(chr(code + 120049))
            else:
                result.append(char)
        elif 48 <= code <= 57:  # 0-9
            if style == "bold":
                result.append(chr(code + 120764))
            elif style == "mono":
                result.append(chr(code + 120774))
            elif style == "double":
                result.append(chr(code + 120744))
            else:
                result.append(char)
        else:
            result.append(char)
    return "".join(result)

def resolve_media_url(url: str) -> str:
    if not url:
        return ""
    url = str(url).strip()
    if not is_valid_url(url):
        return ""

    # Convert Tenor view link to direct gif media link
    tenor_match = re.match(r"https?://tenor\.com/view/[a-zA-Z0-9_-]+-(\d+)", url)
    if tenor_match:
        gif_id = tenor_match.group(1)
        return f"https://media.tenor.com/images/{gif_id}/tenor.gif"

    # Convert Giphy view link to direct gif link
    giphy_match = re.match(r"https?://giphy\.com/gifs/(?:[a-zA-Z0-9_-]+-)?([a-zA-Z0-9]+)", url)
    if giphy_match:
        gif_id = giphy_match.group(1)
        return f"https://media.giphy.com/media/{gif_id}/giphy.gif"

    return url

def safe_format(template_str: str, member: discord.Member = None) -> str:
    if not template_str:
        return ""
    res = str(template_str)
    
    guild = member.guild if member else None
    
    user_avatar = ""
    if member:
        try:
            user_avatar = member.display_avatar.url
        except Exception:
            pass
            
    guild_name = ""
    guild_id = ""
    guild_icon = ""
    guild_banner = ""
    guild_member_count = ""
    if guild:
        try:
            guild_icon = guild.icon.url if guild.icon else ""
            guild_banner = guild.banner.url if guild.banner else ""
            guild_name = guild.name
            guild_id = str(guild.id)
            guild_member_count = str(guild.member_count)
        except Exception:
            pass
    
    replacements = {
        "{user.mention}": member.mention if member else "",
        "{user}": member.mention if member else "",
        "{user.name}": member.name if member else "",
        "{user.id}": str(member.id) if member else "",
        "{user.display_avatar.url}": user_avatar,
        "{user.avatar.url}": user_avatar,
        "{user.avatar}": user_avatar,
        
        "{member.mention}": member.mention if member else "",
        "{member}": member.mention if member else "",
        "{member.name}": member.name if member else "",
        "{member.id}": str(member.id) if member else "",
        "{member.display_avatar.url}": user_avatar,
        "{member.avatar.url}": user_avatar,
        "{member.avatar}": user_avatar,

        "{guild.name}": guild_name,
        "{guild}": guild_name,
        "{guild.id}": guild_id,
        "{guild.member_count}": guild_member_count,
        "{guild.icon.url}": guild_icon,
        "{guild.icon}": guild_icon,
        "{guild.banner.url}": guild_banner,
        "{guild.banner}": guild_banner,

        "{server.name}": guild_name,
        "{server}": guild_name,
        "{server.id}": guild_id,
        "{server.member_count}": guild_member_count,
        "{server.icon.url}": guild_icon,
        "{server.icon}": guild_icon,
        "{server.banner.url}": guild_banner,
        "{server.banner}": guild_banner,
    }
    
    for placeholder, val in replacements.items():
        res = res.replace(placeholder, str(val) if val is not None else "")

    # Convert Discord Emoji CDN links (animated/static GIFs/PNGs) into Discord custom/animated emoji syntax
    res = re.sub(r"https?://cdn\.discordapp\.com/emojis/(\d+)\.gif(?:\?\S*)?", r"<a:e:\1>", res)
    res = re.sub(r"https?://cdn\.discordapp\.com/emojis/(\d+)\.(?:png|webp)(?:\?\S*)?", r"<:e:\1>", res)
        
    # Resolve custom and animated emojis by name
    emoji_pattern = r"(?<!<)(?<!<a):([a-zA-Z0-9_]{2,32}):(?!\d+>)"
    
    bot = None
    if guild and hasattr(guild, "_state") and hasattr(guild._state, "client"):
        bot = guild._state.client
    
    emojis_list = []
    if bot:
        emojis_list = bot.emojis
    elif guild:
        emojis_list = guild.emojis
        
    def replace_emoji(match):
        emoji_name = match.group(1)
        try:
            mapped_emoji = get_emoji(emoji_name.lower())
            if mapped_emoji and mapped_emoji != emoji_name.lower():
                return mapped_emoji
        except Exception:
            pass
            
        if emojis_list:
            for e in emojis_list:
                if e.name == emoji_name:
                    return str(e)
            for e in emojis_list:
                if e.name.lower() == emoji_name.lower():
                    return str(e)
        return match.group(0)
        
    res = re.sub(emoji_pattern, replace_emoji, res)
    
    # Parse font tags: {style:content}
    font_pattern = r"\{(bold|italic|bolditalic|mono|script|fraktur|double):([^{}]+)\}"
    
    def replace_font(match):
        style = match.group(1)
        content = match.group(2)
        return to_unicode_font(content, style)
        
    for _ in range(3):
        new_res = re.sub(font_pattern, replace_font, res)
        if new_res == res:
            break
        res = new_res
        
    return res

def parse_color(color_str) -> int:
    if not color_str:
        return 0x2B2D31
    if isinstance(color_str, int):
        return color_str
    color_str = str(color_str).strip().lstrip('#')
    try:
        if color_str.lower().startswith('0x'):
            return int(color_str, 16)
        return int(color_str, 16)
    except ValueError:
        return 0x2B2D31

def build_embed_from_data(data: dict, member: discord.Member = None) -> discord.Embed:
    """Centralized helper to build a discord.Embed from saved embed data dict."""
    title_fmt = truncate_str(safe_format(data.get("title"), member), 256) or None
    title_url_fmt = safe_format(data.get("title_url"), member) or None
    desc_fmt = truncate_str(safe_format(data.get("description"), member), 4000) or None

    embed = discord.Embed(
        title=title_fmt,
        url=title_url_fmt if is_valid_url(title_url_fmt) else None,
        description=desc_fmt,
        color=parse_color(data.get("color"))
    )

    img_url = resolve_media_url(safe_format(data.get("image"), member))
    thumb_url = resolve_media_url(safe_format(data.get("thumbnail"), member))
    a_name = safe_format(data.get("author_name"), member)
    a_url = safe_format(data.get("author_url"), member)
    a_icon = resolve_media_url(safe_format(data.get("author_icon"), member))
    f_text = safe_format(data.get("footer_text"), member)
    f_icon = resolve_media_url(safe_format(data.get("footer_icon"), member))

    if img_url:
        embed.set_image(url=img_url)
    if thumb_url:
        embed.set_thumbnail(url=thumb_url)
    if a_name:
        embed.set_author(
            name=truncate_str(a_name, 256),
            url=a_url if is_valid_url(a_url) else None,
            icon_url=a_icon if is_valid_url(a_icon) else None
        )
    if f_text:
        embed.set_footer(text=truncate_str(f_text, 2048), icon_url=f_icon if is_valid_url(f_icon) else None)
    if data.get("timestamp"):
        embed.timestamp = discord.utils.utcnow()

    return embed
