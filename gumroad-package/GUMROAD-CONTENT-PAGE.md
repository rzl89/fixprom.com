# FlowStoryboard-Pro – Download & Installation

## 1. Welcome to FlowStoryboard-Pro
Thank you for purchasing **FlowStoryboard-Pro**!
You now own the complete standalone **AI Director Skill (`SKILL.md`)** and **Zero-Auth Local MCP Server (`server.mjs`)** — one-time purchase, zero subscription, and zero external API keys required.

With this kit, your AI assistant turns any idea or reference photo into two production-ready JSON prompts:
- **Code Block 1 (Image JSON):** A synchronized **3×3 (9-panel) storyboard grid** with an exact verbatim `anchor_description` locked across all 9 panels.
- **Code Block 2 (Video JSON):** A frame-accurate **10s, 15s, 30s, or 60s** image-to-video prompt with camera movement, transitions, SFX/music, and optional light voiceover.

---

## 2. Download Package
Download all 4 files attached below into one dedicated folder on your computer (for example: `C:/FlowStoryboard/` on Windows or `~/FlowStoryboard/` on macOS/Linux):

1. `SKILL.md` — Standalone AI Director skill (2 workflows, 31 categories, 22 visual styles, JSON schemas).
2. `README.md` — Quickstart & workflow documentation.
3. `mcp.json` — Ready-to-use Local MCP configuration template.
4. `server.mjs.txt` — Zero-auth Local MCP Server source code (`v2.1.0`).

> **IMPORTANT:** After downloading `server.mjs.txt`, **rename it to `server.mjs`** (remove the `.txt` extension) before running it with Node.js.

---

## 3. Installation Guide (No-Code / `SKILL.md` Only)
If you use **ChatGPT** or **Claude Web** and don't want to set up Node.js or MCP tools, you only need `SKILL.md`:

- **ChatGPT (Free or Plus — No `mcp.json` or Node.js needed):**
  > *(Updated for Nov 2026: Since OpenAI replaced Explore GPTs / Custom GPTs with **ChatGPT Projects** and **Plugins (Skills + Apps)**, use Projects or Plugins below.)*
  - **Option A — ChatGPT Projects (Recommended, Free & Plus):**
    1. In the ChatGPT sidebar, click **Projects → `+` (New project)**.
    2. Open the project settings, copy the full contents of `SKILL.md`, and paste it into **Project Instructions** (or upload `SKILL.md` to **Project Files**).
    3. Start any chat inside that project and type: `Start FlowStoryboard` (or upload a product/character photo directly).
  - **Option B — ChatGPT Plugins (Skills) / Global Custom Instructions:**
    Add `SKILL.md` as a **Skill** in a **ChatGPT Plugin** (callable via `@` mention), or paste it into **Settings → Personalization → Custom Instructions**.

- **Claude Web / Projects:**
  Open **Projects**, upload `SKILL.md` to **Project Knowledge** or paste it into **Project Instructions**, then start a chat inside the project and type `Start FlowStoryboard`.

---

## 4. Setup Local MCP Server (Optional — For Claude Desktop, Cursor & Antigravity)
To unlock the **7 deterministic local MCP tools** (`start_flowstoryboard`, `list_categories`, `list_visual_styles`, `flowstoryboard_get_templates`, `flowstoryboard_build_timeline`, `flowstoryboard_build_negative_prompts`, `flowstoryboard_validate`):

1. Install **Node.js 18 or newer** from [nodejs.org](https://nodejs.org/) (verify with `node -v`).
2. Make sure `server.mjs.txt` is renamed to **`server.mjs`** inside your dedicated folder (e.g., `C:/FlowStoryboard/server.mjs` or `/Users/yourname/FlowStoryboard/server.mjs`).
3. No `npm install` is required — `server.mjs` has zero external dependencies and runs 100% offline.

---

## 5. Connect to Claude Desktop, Cursor & Antigravity

- **Claude Desktop:**
  Open your config directly via **Settings → Developer → Edit Config** (file locations: Windows `%APPDATA%\Claude\claude_desktop_config.json`, macOS `~/Library/Application Support/Claude/claude_desktop_config.json`, Linux `~/.config/Claude/claude_desktop_config.json`).

  Add the block below (replace the path with your actual `server.mjs` location; use forward slashes `/` on Windows), then **fully quit and restart Claude Desktop**:
  ```json
  {
    "mcpServers": {
      "flowstoryboard-pro": {
        "command": "node",
        "args": ["C:/FlowStoryboard/server.mjs"]
      }
    }
  }
  ```
  *(macOS/Linux example: `"/Users/yourname/FlowStoryboard/server.mjs"`)*

- **Cursor:**
  1. Copy `SKILL.md` to `.cursor/skills/flowstoryboard-pro/SKILL.md` (project) or `~/.cursor/skills/flowstoryboard-pro/SKILL.md` (global).
  2. Copy `mcp.json` to `.cursor/mcp.json` (or `~/.cursor/mcp.json`) and replace `"args"` with the absolute path to your `server.mjs`.
  3. Open **Cursor Settings → Tools & MCP** to verify `flowstoryboard-pro` is active and shows all 7 tools.

- **Antigravity:**
  1. Copy `SKILL.md` to `~/.gemini/config/skills/flowstoryboard-pro/SKILL.md` (global) or `.agent/skills/flowstoryboard-pro/SKILL.md` (workspace).
  2. Merge the `"flowstoryboard-pro"` entry from `mcp.json` into your `mcp_config.json` (e.g., `~/.gemini/config/mcp_config.json`) with the absolute path to `server.mjs`.

---

## 6. How to Generate Your First 9-Panel Video (Step-by-Step)
1. **Start in Your AI Chat:** Type `Start FlowStoryboard` and choose either **1. Product Advertisement** or **2. Cinematic Storyboard (31 Viral Categories)**. Optionally upload product/character/style reference photos.
2. **Complete the 2 Quick Steps:** Confirm your Category & Idea (Step 1), then reply with your Visual Style (`01–22`), Duration (`10s`, `15s`, `30s`, `60s`), Aspect Ratio (`9:16`, `16:9`, `1:1`), and Voiceover (`EN`, `ID`, or `NONE`) (Step 2).
3. **Render the 3×3 Grid (Image JSON):** Paste **Code Block 1 (Image JSON)** into Midjourney, Flux, Gemini, or Google Flow Image to generate your 9-panel storyboard sheet.
4. **Animate the Video (Video JSON):** Open **Google Flow** (enable **OMNI FLASH**) or **Kling / Runway**, upload your reference photos + the 9-panel storyboard image, paste **Code Block 2 (Video JSON)**, and render.

---

## 7. Troubleshooting & Support
- **MCP server won't connect?**
  - Confirm `server.mjs.txt` was renamed to **`server.mjs`** (not `server.mjs.txt` — enable file extensions in Windows File Explorer to double-check).
  - Run `node -v` in your terminal to confirm Node.js is **v18+**, verify the absolute path in your JSON config uses `/` or escaped `\\`, and restart your AI app completely.
- **Character drifts across panels?**
  - Always generate the 3×3 storyboard image using **Code Block 1** first, then upload that 9-panel image into Google Flow / Kling / Runway together with **Code Block 2**.
- **Need help?** Reply directly to your Gumroad purchase receipt email and I'll assist you!
