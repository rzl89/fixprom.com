# FlowStoryboard-Pro — AI Skill & Local MCP Kit

**One-time purchase. Zero subscription. Zero API keys. Zero authorization needed.**

Turn any product idea, short-film concept, or reference photo into two production-ready JSON prompts:
1. **9-Panel Storyboard Image JSON** (3×3 grid with strict character/product consistency lock)
2. **Synchronized Video JSON** (`10s`, `15s`, `30s`, or `60s`) for **Google Flow (Omni Flash / Veo)**, **Kling**, **Runway**, and **Midjourney / Flux**.

---

## What's Inside This Package

- `SKILL.md` — Complete standalone AI Director skill (works in **ChatGPT**, **Claude**, **Cursor**, **Antigravity**, and any AI agent).
- `mcp-server/server.mjs` — Zero-dependency local MCP server (Node.js ≥ 18, no `npm install`, no login, no external API calls).
- `mcp.json` & `configs/` — Ready-to-paste MCP configs for Windows, macOS, and Linux.
- `README.md` — This setup guide.

---

## Quick Setup (60 Seconds)

### Option 1: ChatGPT (Free or Plus — No MCP Required)
1. Open **ChatGPT** → **Explore GPTs → Create** (or **ChatGPT Projects → Instructions**).
2. Open `SKILL.md` in any text editor, copy everything, and paste it into **Instructions**.
3. Save and type: `Start FlowStoryboard` (or upload a product/character photo directly in chat).

### Option 2: Claude (Claude Projects or Claude Desktop MCP)
- **Claude Web / Projects:** Upload `SKILL.md` to your Project Knowledge or paste it into Project Instructions.
- **Claude Desktop (with Local MCP Tools):**
  1. Ensure [Node.js 18+](https://nodejs.org/) is installed.
  2. Open your Claude Desktop config:
     - **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
     - **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
  3. Add the `mcpServers` block from `configs/windows-mcp.json` or `configs/macos-linux-mcp.json`, replacing the path with where you unzipped `server.mjs`.
  4. Restart Claude Desktop. Your 7 local FlowStoryboard-Pro tools will appear automatically.

### Option 3: Cursor
1. Copy `SKILL.md` into your project's `.cursor/skills/flowstoryboard-pro/SKILL.md` (or `.cursorrules`).
2. *(Optional MCP Tools)* Copy `mcp.json` to `.cursor/mcp.json` and update the absolute path to `mcp-server/server.mjs`.
3. Ask Cursor Agent: `"Run start_flowstoryboard and build a 9-panel ad storyboard for..."`.

### Option 4: Antigravity
1. Copy `SKILL.md` to your skills directory:
   - Global: `~/.gemini/config/skills/flowstoryboard-pro/SKILL.md`
   - Or workspace: `.agent/skills/flowstoryboard-pro/SKILL.md`
2. *(Optional MCP Tools)* Merge `mcp.json` into your Antigravity `mcp_config.json` with the absolute path to `mcp-server/server.mjs`.

---

## Local MCP Tools Included (Zero Auth)

1. `start_flowstoryboard` — Launches the 2-path interactive workflow (Product Ads vs. Cinematic Storyboard).
2. `list_categories` — Lists all **31 human-behavior viral & commercial categories**.
3. `list_visual_styles` — Lists all **22 cinematic visual styles** (`01`–`22`) + negative prompts.
4. `flowstoryboard_get_templates` — Returns official 9-panel Image JSON & Video JSON schemas.
5. `flowstoryboard_build_timeline` — Computes exact 9-panel slots & voiceover windows (`10s`, `15s`, `30s`, `60s`, or custom).
6. `flowstoryboard_build_negative_prompts` — Generates strict base + style + language/silent negative prompts.
7. `flowstoryboard_validate` — Audits your generated JSON for verbatim anchor locks, 9 panels, timing sums, and negative prompts.

---

## Prompt Workflow in Google Flow / Veo / Kling

1. Run the skill in your AI tool and answer the 2 quick steps.
2. Copy **Code Block 1 (Image JSON)** into your image generator (Midjourney / Flux / Gemini / Flow) to generate the 3×3 storyboard sheet.
3. Open **Google Flow** (enable **OMNI FLASH**) or **Kling / Runway**, upload your reference photos + the 9-panel storyboard sheet, paste **Code Block 2 (Video JSON)**, and render.
