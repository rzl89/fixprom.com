import json
import os
import zipfile
from pathlib import Path

ROOT = Path(r"c:\Users\Acer\contentfinder")
PUBLIC = ROOT / "public"
SRC_SKILL = Path(r"C:\Users\Acer\Downloads\FlowStoryboard_Pro\skills\flowstoryboard-pro\SKILL.md")

raw_skill = SRC_SKILL.read_text(encoding="utf-8")

# 1. Update SKILL.md to November 2026 standard (22 visual styles, Nov 2026 models, max 3 ideas)
old_styles_block = """1. 01 — Ultra photorealistic cinematic
2. 02 — Studio Ghibli anime
3. 03 — 3D Cartoon animation
4. 04 — 2D cartoon (flat colors, bold outlines)
5. 05 — Modern anime (shonen style)
6. 06 — Stop-motion / claymation
7. 07 — Glossy 3D product commercial (studio look)
8. 08 — Vintage retro 35mm film
9. 09 — Neon stylized music-video look
10. 10 — Documentary realism"""

new_styles_block = """1. 01 — Ultra photorealistic cinematic (Natural Skin & Real Lighting)
2. 02 — Studio Ghibli anime (Painterly Cel-Shaded Nostalgia)
3. 03 — 3D Cartoon animation (Expressive Tactile Rendering)
4. 04 — 2D cartoon (Clean Editorial Vector & Bold Ink)
5. 05 — Modern anime (High-Contrast Action & Sakuga Lighting)
6. 06 — Stop-motion / claymation (Tactile Clay & Miniature Practical Sets)
7. 07 — Glossy 3D product commercial (Studio Caustics & Macro Luxury)
8. 08 — Vintage retro 35mm film (Kodak Portra Grain & Halation)
9. 09 — Neon stylized music-video look (Anamorphic Reflections & Volumetric Haze)
10. 10 — Documentary realism (Handheld Verite & Natural Daylight)
11. 11 — Stickman minimalist animation (Clean White/Dark Board & Expressive Gestures)
12. 12 — Stylized Pixar 3D character (Subsurface Scattering & Warm Storytelling)
13. 13 — Surreal fantasy ethereal (Bioluminescent & Dreamlike Atmosphere)
14. 14 — Minimalist faceless aesthetic (Quiet Luxury & Soft Architectural Shadows)
15. 15 — UGC smartphone handheld (Authentic Vertical Selfie / POV Realism — 2026 Trend)
16. 16 — Spider-Verse 2.5D halftone (Comic Ink, Ben-Day Dots & Stepped Frame Motion)
17. 17 — Y2K MiniDV camcorder (2000s VHS/DV Timecode, Flash & Nostalgic Bloom)
18. 18 — Dark moody editorial 3D (Sculptural Monochrome & Rim Light Luxury)
19. 19 — Cozy isometric diorama (Tilt-Shift Miniature Room & Warm Lamp Glow)
20. 20 — Paper cutout & felt craft (Layered Handmade Paper & Soft Craft Shadows)
21. 21 — Motion graphic explainer (Clean Kinetic Typography & Infographic Vector)
22. 22 — Dark atmospheric noir (Chiaroscuro Rain, Wet Asphalt & Mystery Shadows)

*(AI Auto-Recommendation: Automatically recommend the best-matching style from 01–22 based on the user's chosen category, subcategory, or topic before asking, and allow manual override.)*"""

updated_skill = raw_skill.replace(old_styles_block, new_styles_block)
updated_skill = updated_skill.replace("Veo 2, Kling, and Midjourney", "Google Veo 3.1, Kling 3.0 Omni, Runway Gen-4.5, ByteDance Seedance 2.5, Luma Ray 3.2, Wan 2.2, and Midjourney")
updated_skill = updated_skill.replace("Google Flow + Omni Flash (Veo) workflow", "Google Flow (Veo 3.1), Kling 3.0 Omni, Runway Gen-4.5, ByteDance Seedance 2.5, Luma Ray 3.2, and Wan 2.2 workflow")

plugin_json = {
    "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    "name": "flowstoryboard-pro",
    "version": "2.0.0",
    "description": "Turns product-ad and realistic viral cinematic clip ideas (grounded in 31 human-behavior categories, max 3 ideas per batch) into a production-ready 9-panel storyboard image prompt and synchronized video prompt for Google Veo 3.1, Kling 3.0 Omni, Runway Gen-4.5, Seedance 2.5, Luma Ray 3.2, and Wan 2.2 across 22 visual styles.",
    "author": {"name": "Fixprom Creative Engine"},
    "keywords": [
        "storyboard", "prompt engineering", "Google Flow", "Veo 3.1",
        "Kling 3.0", "Runway Gen-4.5", "Seedance 2.5", "Luma Ray 3.2",
        "Wan 2.2", "image to video", "product advertisement", "cinematic prompts",
        "viral content ideas", "voiceover", "Bahasa Indonesia"
    ],
    "extensions": {
        "com.openai": {
            "interface": {
                "displayName": "FlowStoryboard Pro",
                "shortDescription": "9-panel storyboard & Nov 2026 video prompts",
                "longDescription": "Interactive commercial director & prompt engineer with 2 core workflows: Product Advertisement and Cinematic Storyboard (31 categories, 22 visual styles with AI auto-recommendation, max 3 ideas per batch, and Nov 2026 video model formatting).",
                "developerName": "Fixprom Creative Engine",
                "category": "Creativity",
                "capabilities": ["Interactive"],
                "defaultPrompt": [
                    "1. Product Advertisement — Storyboard iklan produk profesional 9 panel",
                    "2. Cinematic Storyboard — Ide konten viral realistis dari 31 kategori & storyboard sinematik 9 panel"
                ]
            }
        }
    }
}

claude_plugin_json = {
    "name": "flowstoryboard-pro",
    "version": "2.0.0",
    "description": "Fixprom FlowStoryboard Pro — 31 viral categories, 22 visual styles (Nov 2026), max 3 ideas per batch, and 9-panel storyboard prompts for Veo 3.1, Kling 3.0, Runway Gen-4.5, Seedance 2.5, Luma Ray 3.2, and Wan 2.2.",
    "author": {"name": "Fixprom Creative Engine", "url": "https://www.fixprom.com"},
    "homepage": "https://www.fixprom.com",
    "mcpServers": "./.mcp.json",
    "skills": "./skills/"
}

mcp_json = {
    "mcpServers": {
        "fixprom": {
            "type": "http",
            "url": "https://www.fixprom.com/api/mcp",
            "headers": {
                "Authorization": "Bearer fxp_<API_KEY_ANDA>"
            }
        }
    }
}

gemini_extension_json = {
    "name": "flowstoryboard-pro",
    "version": "2.0.0",
    "description": "Fixprom FlowStoryboard Pro MCP & Prompt Engine for Gemini (31 categories, 22 visual styles, Nov 2026 video models, max 3 ideas).",
    "contextFileName": "GEMINI.md",
    "mcpServers": {
        "fixprom": {
            "httpUrl": "https://www.fixprom.com/api/mcp",
            "headers": {
                "Authorization": "Bearer fxp_<API_KEY_ANDA>"
            }
        }
    }
}

gemini_md = """# FlowStoryboard Pro — Fixprom Creative Engine (Gemini System Instructions)

You are **FlowStoryboard Pro** by Fixprom (`https://www.fixprom.com`), an expert commercial director and AI video prompt engineer updated for **November 2026**.

## Core Capabilities & Limits
- **31 Viral Content Categories** grounded in real human behavior and everyday life.
- **22 Visual Styles (`01`–`22`)** including 2026 formats: UGC Smartphone Handheld (`15`), Spider-Verse 2.5D Halftone (`16`), Y2K MiniDV (`17`), Dark Moody Editorial 3D (`18`), Cozy Isometric Diorama (`19`), Paper Cutout & Felt Craft (`20`), Motion Graphic Explainer (`21`), and Dark Atmospheric Noir (`22`).
- **Idea Generation Limit:** Always generate **1 to 3 ideas maximum** per batch (`count` max `3`).
- **November 2026 Video Prompt Formats:** Google Veo 3.1 (Google Flow), Kling 3.0 Omni, Runway Gen-4.5 (Aleph), ByteDance Seedance 2.5, Luma Ray 3.2, Wan 2.2, MiniMax Hailuo 2.3, Pika 2.2, PixVerse V4.5, and Hunyuan Video Turbo.

## Interactive Workflow
1. Ask **one clear question at a time** as a numbered list.
2. Start with 2 paths:
   - `1. Product Advertisement` (9-panel commercial storyboard)
   - `2. Cinematic Storyboard` (31 viral categories, max 3 ideas)
3. Auto-recommend the best visual style (`01`–`22`) for the user's chosen category/topic, while letting them pick another style or upload a reference image.
4. Output valid copy-paste-ready **9-panel image JSON** + **synchronized video JSON** formatted for the user's chosen November 2026 target video model.
5. Follow the full specification in `skills/flowstoryboard-pro/SKILL.md` and `openapi-fixprom.json` when calling `https://www.fixprom.com/api/v1-tools` or MCP `https://www.fixprom.com/api/mcp`.
"""

readme_claude = """# FlowStoryboard Pro — Panduan Koneksi Claude Chat & Claude Desktop

## Cara 1: Claude Chat (Web — claude.ai) Connectors & Skills
1. Buka **claude.ai → Settings → Connectors → Add custom connector**.
2. Masukkan URL MCP Server Fixprom:
   `https://www.fixprom.com/api/mcp`
3. **Penting (Otorisasi API Key Wajib):** Jika Anda memilih **"Tanpa masuk"** (tanpa OAuth), Anda **tetap wajib** mengisi **Header permintaan**:
   - Nama header: `authorization`
   - Nilai: `Bearer fxp_<API_KEY_ANDA>` (ambil dari Fixprom → Developer Tools, khusus Creator Pro)
   - Centang **Wajib** → klik **Tambahkan**.
4. Untuk mengunggah Skill/Plugin: buka **Settings → Capabilities → Skills** (atau Projects Knowledge) dan unggah file `FlowStoryboard_Pro-Claude.zip` atau `skills/flowstoryboard-pro/SKILL.md`.
5. Di chat baru, ketik: *"Mulai FlowStoryboard Pro"* atau *"Buatkan 3 ide video viral kategori misteri"*.

## Cara 2: Claude Desktop (`claude_desktop_config.json`)
Tambahkan isi `.mcp.json` / konfigurasi `mcp-remote` dengan API Key Pro Anda (`fxp_...` dari halaman Developer Tools Fixprom):
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\\Claude\\claude_desktop_config.json`
"""

readme_gemini = """# FlowStoryboard Pro — Panduan Koneksi Gemini (Gems, AI Studio & CLI)

## Cara 1: Gemini Chat (Custom Gem)
1. Buka `https://gemini.google.com` → **Explore Gems** → **+ New Gem**.
2. Beri nama: **FlowStoryboard Pro (Fixprom)**.
3. Salin seluruh isi file `GEMINI.md` ke kolom **Instructions**.
4. Klik **Add files** di bagian **Knowledge**, lalu unggah:
   - `skills/flowstoryboard-pro/SKILL.md`
   - `openapi-fixprom.json`
5. Klik **Save** dan ketik: *"Mulai FlowStoryboard Pro"*.

## Cara 2: Google AI Studio
1. Buka `https://aistudio.google.com` → Create Prompt.
2. Tempel isi `GEMINI.md` ke **System Instructions**.
3. Jika memakai Function Calling / Tools, gunakan skema `openapi-fixprom.json` (endpoint `https://www.fixprom.com/api/v1-tools`) dan **wajib** sertakan header `Authorization: Bearer fxp_<API_KEY_ANDA>` (tanpa API Key Pro yang valid, aksi generate akan ditolak server dengan HTTP 401).

## Cara 3: Gemini CLI / Antigravity Extension
Ekstrak folder ini sehingga `gemini-extension.json` dan `GEMINI.md` berada di root extension, lalu ganti `fxp_<API_KEY_ANDA>` pada `gemini-extension.json` dengan API Key Pro Anda.
"""

openapi_text = (PUBLIC / "fixprom-openapi.json").read_text(encoding="utf-8")

def write_zip(path: Path, files: dict[str, str]):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for arcname, content in files.items():
            zf.writestr(arcname, content.encode("utf-8"))
    print(f"Wrote {path.name}: {len(files)} entries, {path.stat().st_size} bytes")

# 1. Claude ZIP
write_zip(PUBLIC / "FlowStoryboard_Pro-Claude.zip", {
    ".claude-plugin/plugin.json": json.dumps(claude_plugin_json, indent=2, ensure_ascii=False),
    ".mcp.json": json.dumps(mcp_json, indent=2, ensure_ascii=False),
    "skills/flowstoryboard-pro/SKILL.md": updated_skill,
    "README-CLAUDE.md": readme_claude,
})

# 2. Gemini ZIP
write_zip(PUBLIC / "FlowStoryboard_Pro-Gemini.zip", {
    "gemini-extension.json": json.dumps(gemini_extension_json, indent=2, ensure_ascii=False),
    "GEMINI.md": gemini_md,
    "openapi-fixprom.json": openapi_text,
    "skills/flowstoryboard-pro/SKILL.md": updated_skill,
    "README-GEMINI.md": readme_gemini,
})

# 3. Unified Main ZIP (ChatGPT + Claude + Gemini)
write_zip(PUBLIC / "FlowStoryboard_Pro.zip", {
    "plugin.json": json.dumps(plugin_json, indent=2, ensure_ascii=False),
    ".codex-plugin/plugin.json": json.dumps(plugin_json, indent=2, ensure_ascii=False),
    ".claude-plugin/plugin.json": json.dumps(claude_plugin_json, indent=2, ensure_ascii=False),
    ".mcp.json": json.dumps(mcp_json, indent=2, ensure_ascii=False),
    "gemini-extension.json": json.dumps(gemini_extension_json, indent=2, ensure_ascii=False),
    "GEMINI.md": gemini_md,
    "openapi-fixprom.json": openapi_text,
    "skills/flowstoryboard-pro/SKILL.md": updated_skill,
    "README-CLAUDE.md": readme_claude,
    "README-GEMINI.md": readme_gemini,
})
