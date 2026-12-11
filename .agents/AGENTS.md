# Workspace Rules & Guidelines

## AI Model & Prompting Standards
* **The ART Framework Default**: Whenever creating, updating, or executing AI model prompts or integrations in this codebase, ALWAYS structure prompts using the **ART Framework**:
  1. **Act as**: Define the identity, role, and context.
  2. **Request**: Define the explicit task or objective.
  3. **Terms**: Specify constraints, guardrails, and exact output formatting.

## Sentinel Monitoring & MCP Integration
* **Dashboard Logger MCP Tool**: Use `log_sentinel_event` to push audit events, discovered bugs, and betterment ideas to the Sentinel dashboard.
* **Cadence**: 24x7 scheduled sweeps record telemetry to `http://localhost:3000` (or the configured Vercel production URL).
