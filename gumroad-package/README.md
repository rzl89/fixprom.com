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

### Option 1: ChatGPT (Free or Plus — No Node.js / No MCP Required)
> **Note (Nov 2026):** OpenAI phased out *Explore GPTs / Custom GPTs* in favor of **ChatGPT Projects** and the **Plugin Directory (Skills + Apps)**.

- **Method A — ChatGPT Projects (Recommended, works on Free & Plus):**
  1. Open **ChatGPT** → in the left sidebar, click **Projects → `+` (New project)**.
  2. Open the project settings and paste the full contents of `SKILL.md` into **Project Instructions** (or upload `SKILL.md` to **Project Files**).
  3. Start any chat inside that project and type: `Start FlowStoryboard` (or upload a product/character photo directly).
- **Method B — ChatGPT Plugins (Skills) or Global Custom Instructions:**
  1. Add `SKILL.md` as a **Skill** inside a **ChatGPT Plugin** (invoked anywhere with `@`), **or** paste it into **Settings → Personalization → Custom Instructions** for global access.

### Option 2: Claude (Claude Projects or Claude Desktop MCP)
- **Claude Web / Projects (No MCP):** Upload `SKILL.md` to your Project Knowledge or paste it into **Project Instructions**.
- **Claude Desktop (with 7 Local MCP Tools):**
  1. Ensure [Node.js 18+](https://nodejs.org/) is installed (`node -v`).
  2. Open your Claude Desktop config via the menu bar: **Settings → Developer → Edit Config** (or edit manually):
     - **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
     - **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
     - **Linux:** `~/.config/Claude/claude_desktop_config.json`
  3. Add the `mcpServers` block from `configs/windows-mcp.json` or `configs/macos-linux-mcp.json`, replacing the path with the exact absolute path to your `server.mjs` file (use forward slashes `/` on Windows).
  4. Fully quit and restart Claude Desktop (`Cmd+Q` on macOS, or Quit from system tray on Windows). Your 7 local FlowStoryboard-Pro tools will load automatically.

### Option 3: Cursor
1. Copy `SKILL.md` into `.cursor/skills/flowstoryboard-pro/SKILL.md` (project-level) or `~/.cursor/skills/flowstoryboard-pro/SKILL.md` (global).
2. *(Optional MCP Tools)* Copy `mcp.json` to `.cursor/mcp.json` (or `~/.cursor/mcp.json`) and update the absolute path to `server.mjs`.
3. Open **Cursor Settings → Tools & MCP** to verify `flowstoryboard-pro` shows its 7 tools, then ask Cursor Agent: `"Run start_flowstoryboard and build a 9-panel ad storyboard for..."`.

### Option 4: Antigravity
1. Copy `SKILL.md` to your skills directory:
   - **Global:** `~/.gemini/config/skills/flowstoryboard-pro/SKILL.md`
   - **Workspace:** `.agent/skills/flowstoryboard-pro/SKILL.md`
2. *(Optional MCP Tools)* Merge the `flowstoryboard-pro` entry from `mcp.json` into your `mcp_config.json` (e.g., `~/.gemini/config/mcp_config.json`) with the absolute path to `server.mjs`.

---

## Local MCP Tools Included (Zero Auth)

1. `start_flowstoryboard` — Launches the 2-path interactive workflow (Product Ads vs. Cinematic Storyboard).
2. `list_categories` — Lists all **24 human-behavior viral & commercial categories**.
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
