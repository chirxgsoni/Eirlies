---
name: sentinel-audit
description: "Executes an autonomous SRE & code betterment audit on the Anistropic Discord bot codebase using the ART Framework and syncs findings to the Sentinel Dashboard via MCP."
---

# Anistropic Bot Sentinel Audit Procedure

Use this skill when performing scheduled or manual 24x7 audits on the Anistropic Discord Bot.

## Workflow

1. **Static Analysis & Syntax Audit**:
   - Check `main.py`, `cogs/`, `database/`, and utilities for unhandled exceptions, circular imports, or syntax warnings.
   - Inspect SQLite database transactions for unclosed cursors or lock contention.

2. **Web Betterment Research**:
   - Query web search for modern `discord.py` patterns, CVE security advisories affecting dependencies in `requirements.txt`, or performance improvements.

3. **Auto-Fix or Review Logging**:
   - For verified bug fixes: Branch and prepare pull request.
   - Call the `log_sentinel_event` MCP tool with the audit summary.

## Telemetry Call Structure

```json
{
  "type": "bug" | "idea" | "fix" | "heartbeat" | "search",
  "title": "<Terse summary under 10 words>",
  "detail": "<Technical explanation under 40 words>",
  "status": "open" | "pr_opened" | "needs_review" | "resolved",
  "project": "anistropic-discord-bot"
}
```
