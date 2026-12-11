import aiosqlite
import os
import datetime

DB_PATH = 'bot.db'
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def get_file_path(filename: str) -> str:
    return os.path.join(BASE_DIR, filename)

async def export_servers_data():
    txt_path = get_file_path('servers_data.txt')
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT guild_id, prefix FROM guild_prefixes') as c1:
            prefixes = {r[0]: r[1] for r in await c1.fetchall()}
        async with db.execute('SELECT guild_id, enabled, punishment FROM antinuke_config') as c2:
            antinuke = {r[0]: {'enabled': bool(r[1]), 'punishment': r[2]} for r in await c2.fetchall()}
        async with db.execute('SELECT guild_id, antispam_enabled, antilink_enabled, antiword_enabled FROM automod_config') as c3:
            automod = {r[0]: {'antispam': bool(r[1]), 'antilink': bool(r[2]), 'antiword': bool(r[3])} for r in await c3.fetchall()}

    guild_ids = set(prefixes.keys()) | set(antinuke.keys()) | set(automod.keys())

    lines = []
    lines.append("================================================================================")
    lines.append("                      ANISTROPIC BOT - SERVER CONFIGURATIONS                    ")
    lines.append(f"                      Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}                     ")
    lines.append("================================================================================")
    lines.append("")

    if not guild_ids:
        lines.append("No server configuration records found in database.")
    else:
        for g_id in sorted(guild_ids):
            prefix = prefixes.get(g_id, '!')
            an = antinuke.get(g_id, {'enabled': False, 'punishment': 'ban'})
            am = automod.get(g_id, {'antispam': False, 'antilink': False, 'antiword': False})
            
            lines.append(f"Guild ID          : {g_id}")
            lines.append(f"Custom Prefix     : {prefix}")
            lines.append(f"Antinuke Status   : {'ENABLED' if an['enabled'] else 'DISABLED'} (Punishment: {an['punishment']})")
            lines.append(f"AutoMod Filters   : AntiSpam [{'x' if am['antispam'] else ' '}] | AntiLink [{'x' if am['antilink'] else ' '}] | AntiWord [{'x' if am['antiword'] else ' '}]")
            lines.append("--------------------------------------------------------------------------------")

    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(lines))

async def export_branding_data():
    txt_path = get_file_path('branding_data.txt')
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT guild_id, avatar_url, banner_url, description, nickname FROM custom_branding') as c:
            rows = await c.fetchall()

    lines = []
    lines.append("================================================================================")
    lines.append("                  SERVER SPECIFIC CUSTOM BOT BRANDING DATA                      ")
    lines.append(f"                      Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}                     ")
    lines.append("================================================================================")
    lines.append("")

    if not rows:
        lines.append("No custom branding records found in database.")
    else:
        for r in rows:
            lines.append(f"Guild ID     : {r[0]}")
            lines.append(f"Nickname     : {r[4] or 'Default'}")
            lines.append(f"Avatar URL   : {r[1] or 'Default'}")
            lines.append(f"Banner URL   : {r[2] or 'Default'}")
            lines.append(f"Description  : {r[3] or 'Default'}")
            lines.append("--------------------------------------------------------------------------------")

    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(lines))

async def export_social_data():
    txt_path = get_file_path('social_data.txt')
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT user_id, platform, username FROM social_profiles ORDER BY user_id') as c:
            rows = await c.fetchall()

    lines = []
    lines.append("================================================================================")
    lines.append("                        USER SOCIAL PROFILES DATA                               ")
    lines.append(f"                      Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}                     ")
    lines.append("================================================================================")
    lines.append("")

    if not rows:
        lines.append("No social profile records found in database.")
    else:
        users = {}
        for r in rows:
            users.setdefault(r[0], []).append((r[1], r[2]))
        
        for u_id, profiles in users.items():
            lines.append(f"User ID: {u_id}")
            for plat, uname in profiles:
                lines.append(f"  - {plat.capitalize():<12} : {uname}")
            lines.append("--------------------------------------------------------------------------------")

    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(lines))

async def export_games_data():
    txt_path = get_file_path('games_data.txt')
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT user_id, game, game_tag FROM games_profiles ORDER BY user_id') as c:
            rows = await c.fetchall()

    lines = []
    lines.append("================================================================================")
    lines.append("                        USER GAMING PROFILES DATA                               ")
    lines.append(f"                      Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}                     ")
    lines.append("================================================================================")
    lines.append("")

    if not rows:
        lines.append("No gaming profile records found in database.")
    else:
        users = {}
        for r in rows:
            users.setdefault(r[0], []).append((r[1], r[2]))
        
        for u_id, games in users.items():
            lines.append(f"User ID: {u_id}")
            for g_name, tag in games:
                lines.append(f"  - {g_name.capitalize():<12} : {tag}")
            lines.append("--------------------------------------------------------------------------------")

    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(lines))

async def export_noprefix_data():
    txt_path = get_file_path('noprefix_data.txt')
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT user_id, added_by, added_at FROM no_prefix') as c:
            rows = await c.fetchall()

    lines = []
    lines.append("================================================================================")
    lines.append("                         NO-PREFIX USERS DATA                                   ")
    lines.append(f"                      Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}                     ")
    lines.append("================================================================================")
    lines.append("")

    if not rows:
        lines.append("No no-prefix user records found in database.")
    else:
        for r in rows:
            added_date = datetime.datetime.fromtimestamp(r[2]).strftime('%Y-%m-%d %H:%M:%S') if r[2] else 'Unknown'
            lines.append(f"User ID   : {r[0]}")
            lines.append(f"Added By  : {r[1]}")
            lines.append(f"Added At  : {added_date}")
            lines.append("--------------------------------------------------------------------------------")

    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(lines))

async def export_antinuke_data():
    txt_path = get_file_path('antinuke_data.txt')
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT guild_id, enabled, punishment, strict_mode, antiraid_enabled, antiraid_threshold FROM antinuke_config') as c1:
            configs = await c1.fetchall()
        async with db.execute('SELECT guild_id, user_id FROM antinuke_whitelist') as c2:
            whitelists = await c2.fetchall()
        async with db.execute('SELECT guild_id, user_id FROM antinuke_owners') as c3:
            owners = await c3.fetchall()

    lines = []
    lines.append("================================================================================")
    lines.append("                      ANTINUKE & PROTECTION CONFIG DATA                         ")
    lines.append(f"                      Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}                     ")
    lines.append("================================================================================")
    lines.append("")

    if not configs:
        lines.append("No antinuke configuration records found in database.")
    else:
        wl_dict = {}
        for g_id, u_id in whitelists:
            wl_dict.setdefault(g_id, []).append(u_id)
        
        own_dict = {}
        for g_id, u_id in owners:
            own_dict.setdefault(g_id, []).append(u_id)

        for cfg in configs:
            g_id = cfg[0]
            lines.append(f"Guild ID           : {g_id}")
            lines.append(f"Antinuke Status    : {'ENABLED' if cfg[1] else 'DISABLED'}")
            lines.append(f"Strict Mode        : {'ENABLED' if cfg[3] else 'DISABLED'}")
            lines.append(f"Punishment Action  : {cfg[2]}")
            lines.append(f"Antiraid Status    : {'ENABLED' if cfg[4] else 'DISABLED'} (Threshold: {cfg[5]})")
            lines.append(f"Antinuke Owners    : {', '.join(str(x) for x in own_dict.get(g_id, [])) or 'None'}")
            lines.append(f"Whitelisted Users  : {', '.join(str(x) for x in wl_dict.get(g_id, [])) or 'None'}")
            lines.append("--------------------------------------------------------------------------------")

    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(lines))

async def export_automod_data():
    txt_path = get_file_path('automod_data.txt')
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT guild_id, antispam_enabled, antilink_enabled, antiword_enabled, spam_max_messages, spam_interval FROM automod_config') as c1:
            configs = await c1.fetchall()
        async with db.execute('SELECT guild_id, word FROM automod_badwords') as c2:
            badwords = await c2.fetchall()

    lines = []
    lines.append("================================================================================")
    lines.append("                           AUTOMOD CONFIG DATA                                  ")
    lines.append(f"                      Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}                     ")
    lines.append("================================================================================")
    lines.append("")

    if not configs:
        lines.append("No automod configuration records found in database.")
    else:
        bw_dict = {}
        for g_id, word in badwords:
            bw_dict.setdefault(g_id, []).append(word)

        for cfg in configs:
            g_id = cfg[0]
            lines.append(f"Guild ID           : {g_id}")
            lines.append(f"AntiSpam Filter    : {'ENABLED' if cfg[1] else 'DISABLED'} ({cfg[4]} msgs per {cfg[5]}s)")
            lines.append(f"AntiLink Filter    : {'ENABLED' if cfg[2] else 'DISABLED'}")
            lines.append(f"AntiWord Filter    : {'ENABLED' if cfg[3] else 'DISABLED'}")
            lines.append(f"Banned Bad Words   : {', '.join(bw_dict.get(g_id, [])) or 'None'}")
            lines.append("--------------------------------------------------------------------------------")

    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(lines))

async def export_tickets_data():
    txt_path = get_file_path('tickets_data.txt')
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT id, guild_id, panel_name, destination_channel_id FROM ticket_panels') as c1:
            panels = await c1.fetchall()

    lines = []
    lines.append("================================================================================")
    lines.append("                            TICKET PANELS DATA                                  ")
    lines.append(f"                      Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}                     ")
    lines.append("================================================================================")
    lines.append("")

    if not panels:
        lines.append("No ticket panel records found in database.")
    else:
        for p in panels:
            lines.append(f"Panel ID    : {p[0]}")
            lines.append(f"Guild ID    : {p[1]}")
            lines.append(f"Panel Name  : {p[2]}")
            lines.append(f"Channel ID  : {p[3]}")
            lines.append("--------------------------------------------------------------------------------")

    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(lines))

async def export_upi_data():
    txt_path = get_file_path('payments_data.txt')
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT user_id, upi_id, payee_name FROM user_upi') as c1:
            u_upi = await c1.fetchall()
        async with db.execute('SELECT user_id, ltc_address, label FROM user_ltc') as c2:
            u_ltc = await c2.fetchall()

    lines = []
    lines.append("================================================================================")
    lines.append("                        PAYMENTS CONFIGURATION DATA                             ")
    lines.append(f"                      Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}                     ")
    lines.append("================================================================================")
    lines.append("")

    if not u_upi and not u_ltc:
        lines.append("No saved payment profile records found in database.")
    else:
        for u_id, upi, name in u_upi:
            lines.append(f"User ID    : {u_id}")
            lines.append(f"UPI ID     : {upi} (Payee Name: {name})")
            lines.append("--------------------------------------------------------------------------------")
        for u_id, addr, lbl in u_ltc:
            lines.append(f"User ID    : {u_id}")
            lines.append(f"LTC Addr   : {addr} (Label: {lbl})")
            lines.append("--------------------------------------------------------------------------------")

    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(lines))

async def export_all_txt_data():
    """Export readable .txt database files for all modules."""
    try:
        await export_servers_data()
        await export_branding_data()
        await export_social_data()
        await export_games_data()
        await export_noprefix_data()
        await export_antinuke_data()
        await export_automod_data()
        await export_tickets_data()
        await export_upi_data()
    except Exception:
        pass
