---
name: art-framework
description: "Applies the ART Framework (Act as, Request, Terms) as the standard structure for prompting AI models and designing AI integrations."
---

# The ART Prompting Framework

The ART Framework is a structured methodology for crafting prompts and system instructions for AI models.

## Core Components

### 1. Act as (A) - Identity & Role
* **Purpose**: Assign a clear identity, persona, or domain expertise to the AI model.
* **Implementation**: Define system prompts, role context, perspective, and tone.
* **Example**: `"Act as a Discord bot assistant specializing in server moderation and user queries."`

### 2. Request (R) - Task & Objective
* **Purpose**: Clearly state what task, objective, or query the AI needs to perform.
* **Implementation**: State the core action, goal, or user query directly.
* **Example**: `"Summarize the key discussion points from the following chat transcript."`

### 3. Terms (T) - Constraints & Format
* **Purpose**: Specify rules, formatting requirements, guardrails, and output structure.
* **Implementation**: List step-by-step instructions, negative constraints (what not to do), tone guidelines, and exact response formats (e.g., JSON schema, Markdown list).
* **Example**: `"Respond in standard JSON format with keys 'summary' and 'action_items'. Do not include conversational intro text."`

## Standard Prompt Structure Template

```
[ACT AS]
Role: <Define identity / domain expertise>

[REQUEST]
Task: <Specify exact task or goal>

[TERMS]
Constraints & Guidelines:
- <Constraint 1>
- <Constraint 2>
Output Format: <Specify exact output format>
```
