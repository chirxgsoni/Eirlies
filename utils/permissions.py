import os
import discord
import aiosqlite
from dotenv import load_dotenv

load_dotenv()

DB_PATH = 'bot.db'

def _parse_id_set(*keys, default=None):
    res = set(default or [])
    for k in keys:
        raw = os.getenv(k)
        if raw:
            for item in str(raw).replace(';', ',').replace(' ', ',').split(','):
                item = item.strip()
                if item.isdigit():
                    res.add(int(item))
    return res

def _parse_single_id(*keys, default=0):
    for k in keys:
        raw = os.getenv(k)
        if raw and str(raw).strip().isdigit():
            return int(str(raw).strip())
    return default

# 1. Main Owner IDs from .env (e.g. OWNER_ID, MAIN_OWNER_ID, OWNER_IDS)
main_owners_set = _parse_id_set(
    'OWNER_ID', 'MAIN_OWNER_ID', 'OWNER_IDS', 'MAIN_OWNERS', 'MAIN_OWNER',
    default={1246746069811990611, 1462997480768667808, 984824807864533002}
)

# 2. 2nd Owner IDs from .env (e.g. SECOND_OWNER_ID, SECOND_OWNERS, CO_OWNER_ID, EXTRA_OWNER_IDS)
second_owners_set = _parse_id_set(
    'SECOND_OWNER_ID', 'SECOND_OWNERS', 'SECOND_OWNER', '2ND_OWNER_ID', 'CO_OWNER_ID', 'CO_OWNERS', 'EXTRA_OWNER_IDS',
    default=set()
)

# 3. Developer IDs from .env (e.g. DEVELOPER_ID, DEVELOPER_IDS, DEV_ID, DEV_IDS)
DEVELOPER_IDS = _parse_id_set(
    'DEVELOPER_IDS', 'DEVELOPER_ID', 'DEV_IDS', 'DEV_ID',
    default=main_owners_set
)

# Primary Developer ID
DEVELOPER_ID = _parse_single_id(
    'DEVELOPER_ID', 'DEV_ID', 'OWNER_ID', 'MAIN_OWNER_ID',
    default=1246746069811990611
)

# Ensure main_owners_set contains developers
main_owners_set.update(DEVELOPER_IDS)

def is_dev_or_main_owner(author_id: int) -> bool:
    return author_id in DEVELOPER_IDS or author_id in main_owners_set or author_id in second_owners_set

async def is_main_owner(user_id: int, guild_id: int = 0) -> bool:
    if user_id in DEVELOPER_IDS or user_id in main_owners_set:
        return True
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute('CREATE TABLE IF NOT EXISTS main_owners (user_id INTEGER, guild_id INTEGER DEFAULT 0, PRIMARY KEY (user_id, guild_id))')
        async with db.execute('SELECT 1 FROM main_owners WHERE user_id = ? AND (guild_id = 0 OR guild_id = ?)', (user_id, guild_id)) as cursor:
            return await cursor.fetchone() is not None

async def is_bot_admin_or_mod(ctx) -> bool:
    if ctx.author.id in DEVELOPER_IDS or ctx.author.id in main_owners_set or ctx.author.id in second_owners_set:
        return True
    if hasattr(ctx.bot, 'is_main_owner'):
        gid = ctx.guild.id if ctx.guild else 0
        if ctx.bot.is_main_owner(ctx.author.id, gid):
            return True
    else:
        if await is_main_owner(ctx.author.id, ctx.guild.id if ctx.guild else 0):
            return True
            
    if not ctx.guild:
        return False
        
    if ctx.author.guild_permissions.administrator or ctx.author.guild_permissions.manage_messages:
        return True
        
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT identity FROM bot_identities WHERE guild_id = ? AND user_id = ?', (ctx.guild.id, ctx.author.id)) as cursor:
            row = await cursor.fetchone()
            if row and row[0] in ('admin', 'mod'):
                return True
    return False
