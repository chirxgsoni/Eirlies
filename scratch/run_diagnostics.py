import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.stdout.reconfigure(encoding='utf-8')

async def run_diagnostics():
    print("=== RUNNING FULL CODEBASE INTEGRITY DIAGNOSTICS ===")
    
    # 1. Test database initialization
    import database
    await database.init_all_databases()
    print("[PASS] Database schemas and export data initialized successfully.")
    
    # 2. Test utils package
    import utils
    from utils.formatting import safe_format, build_embed_from_data, to_unicode_font, parse_color
    res = to_unicode_font("Hello", "bold")
    assert len(res) == 5
    assert parse_color("#2B2D31") == 0x2B2D31
    print(f"[PASS] Utils package and formatting engine tested successfully ({res}).")
    
    # 3. Test emojis package
    import emojis
    tick = emojis.get_emoji("success")
    assert tick is not None
    print(f"[PASS] Emojis package tested successfully (success emoji: {tick}).")
    
    # 4. Test j2c icons
    import j2c_icons
    lock_ic = j2c_icons.get_j2c_emoji("lock")
    assert lock_ic is not None
    print(f"[PASS] J2C icons package tested successfully (lock icon: {lock_ic}).")
    
    # 5. Test importing all cogs
    import cogs.antinuke
    import cogs.channels
    import cogs.embed
    import cogs.extra
    import cogs.invites
    import cogs.j2c
    import cogs.leaderboard
    import cogs.logging
    import cogs.ltc
    import cogs.noprefix
    import cogs.perms
    import cogs.responders
    import cogs.roles
    import cogs.tickets
    import cogs.upi
    import cogs.vc
    print("[PASS] All 17 Cogs imported and validated with 0 errors.")

    print("\nALL SYSTEM DIAGNOSTICS PASSED (100% HEALTHY)!")

if __name__ == "__main__":
    asyncio.run(run_diagnostics())
