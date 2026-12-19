import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"

# Zero-Leak Thin MCP Client SKILL.md (for ChatGPT Plugin ZIP)
THIN_SKILL_MD = """---
name: flowstoryboard-pro
description: Authenticated MCP client skill for Fixprom FlowStoryboard-Pro v2.8. Connects to https://www.fixprom.com/api/mcp via OAuth 2.1 or Fixprom Creator Pro API Key (fxp_...) with Admin Viral Highlights 🔥, Unified User-Brief + Parameter Lock, Google Flow <= 8s Auto-Segmentation, and JSON and image rendering with no Fixprom credits via remote MCP.
---

# FlowStoryboard-Pro v2.8 (Authenticated Fixprom Chat MCP Plugin)

## Strict Authorization & Fail-Closed Security Policy

**CRITICAL RULE — NEVER BYPASS SERVER AUTHENTICATION:**
1. This skill is strictly a **connector client** for Fixprom (`https://www.fixprom.com/api/mcp`). It does **NOT** include or permit offline/local storyboard generation. The ZIP contains only the MCP endpoint URL and never embeds a shared customer API key.
2. Use Fixprom’s authenticated MCP tools for catalog, creative instructions and validation. The chat app itself writes ideas and storyboards and attempts to generate images. Follow these tool roles:
   - `start_flowstoryboard` / `start_product_ad` *(returns guided choices in chat)*
   - `product_ad_list_models` / `product_ad_recommend_models`
   - `list_categories` / `list_visual_styles` / `list_time_travel_locations`
   - `generate_viral_ideas` *(1–5 ideas per batch; 0 Fixprom credits via remote MCP)*
   - `flowstoryboard_prepare_blueprint` / `flowstoryboard_pro` *(Fixprom blueprint; chat host creates JSON and handles native rendering)*
   - `render_storyboard_image` *(optional Fixprom fallback only if native image generation is unavailable or a confirmed technical error occurs; never on quota or safety refusals; 15 credits with explicit approval)*
   - `flowstoryboard_build_timeline`, `flowstoryboard_build_negative_prompts`, `flowstoryboard_validate`
3. **If the MCP connector is unauthorized or returns HTTP 401/403 (`AUTH_REQUIRED`, `INVALID_API_KEY`, `SUBSCRIPTION_REQUIRED`):**
   - **STOP IMMEDIATELY.**
   - Ask the user to complete the Fixprom OAuth 2.1 authorization using their own active Creator Pro Developer Tools API Key `fxp_...` at `https://www.fixprom.com/#/developer-tools` (if forgotten or rejected, click **Rotasi Key Baru** in Developer Tools → API Key).
   - **NEVER** simulate, reconstruct, or generate 9-panel JSON storyboards, negative prompts, or Fixprom outputs from memory when server authentication fails or is absent.

## Chat workflow
- Call `start_flowstoryboard` (or `start_product_ad` for product ads). For a generic start, call start_flowstoryboard without arguments and show only its two entry choices: Affiliate & Iklan Produk or the current number of viral idea categories. Show only choices from the selected path and continue through the returned tool and arguments. Use native client choices if supported; otherwise use brief chat labels. Do not render an interactive widget.
- Do not re-ask a category or preference the user already supplied. For an open-ended request, offer the category and the next action in chat before generating.
  2. **UNIFIED PARAMETER + USER BRIEF LOCK (PRIORITY #1):** Whenever the user selects `subcategoryId` / `subcatName`, `tropeArchetype`, `cliffhangerStyle`, and/or types a custom description (`premise` / `topic`), forward ALL of them intact to `generate_viral_ideas` and `flowstoryboard_pro` (and forward `dialoguePsychology` — `auto`, `escalating_curious_to_panic`, `panic_urgent`, `fear_dread`, `awe_wonder`, `curious_puzzled` — to `flowstoryboard_pro` for `time-travel`, `mystery-horror`, `what-if`, and `microdrama`) so user choices and typed description fuse seamlessly as Priority #1.
  3. **CATEGORY ENGINE RULES SYNC (DEC 2026):**
     - `what-if`: Unlimited Infinite-Probability & immersive lived-in scenes with real humans (zero textbook physics/molecule diagrams).
     - **14 Storytelling categories** (`time-travel`, `microdrama`, `relatable-animated`, etc.): Pure high-dopamine "wow" narrative honoring chosen camera format (`vlog_host`, `first_person_pov`, or `cinematic_third_person`) — zero rigid academic research limits.
     - **Education / Restoration / How-To**: Enrich visually using verified scientific facts & latest research while keeping spoken Bahasa Indonesia conversational.
     - `stickman`: Default to zero-dialogue expressive visual pantomime (`dialogueMode: "none"`) unless the user requests voiceover.
     - `affiliate-marketing`: Focus strictly on honest product proof, features, creator voiceover, and conversion CTA (no fictional storytelling subplots).
  4. **STRICT NO-AUTO-SKIP RULE:** If the user only chose a group name (e.g., `B. Storytelling & Hiburan Viral`) without selecting a specific `categoryId`, **NEVER** auto-pick or guess a single category and **NEVER** call `generate_viral_ideas` or `flowstoryboard_pro` prematurely!
  5. **Auto-Default Cerdas + Google Flow `<= 8s` Auto-Segmentation:** Once the user names a specific category, call `start_flowstoryboard({ categoryId })` to load its **Auto-Recommended Best Visual Style (+ 2 matched alternatives)**, **15s**, **9:16**, **Auto Camera**, and **ID/NONE Voiceover**. When user picks **30s / 60s / 90s+** or `google-veo-3-1`, display the automatically generated `<= 8s` continuous clip segments (`Ingredients`/`Frames` + `Scene Builder` / `Extend`) alongside natural sentence-complete voiceover scripts.
- **NATIVE VISION & FASHION `OUTFIT 3 QUARTER VIEW` IN CODE BLOCK 1:** Inspect any uploaded chat photos (`IMAGE_B` Product / `IMAGE_A` Model) automatically. Reserve `OUTFIT 3 QUARTER VIEW` strictly for **Fashion Product Ads WITH Model** (`productCategory === "4"`) — embed `REF_OUTFIT_3QV_01` directly inside **CODE BLOCK 1 (`image_json`)** without creating a separate `KODE BLOK 0`.
- **DETERMINISTIC VALIDATOR & CANONICAL ANCHOR SYNC (`0 Gagal, 0 Peringatan`):**
  - Always copy `global_consistency.anchor_description` **verbatim** at the beginning of all 9 `image_json.panels[].description` entries, into `video_json.consistency_lock`, and at the beginning of all 9 `video_json.timeline[].action` entries.
  - Keep `templates.image_json.negative_prompt` and `templates.video_json.negative_prompt` from `flowstoryboard_prepare_blueprint` verbatim without stripping base/style/language clauses.
  - When calling `flowstoryboard_validate`, pass `duration_preset` (`"5s"|"10s"|"15s"|"30s"|"60s"`), `style_code` (`"01"`..`"26"`), `voiceover_language` (`"ID"|"EN"|"NONE"`), and `category_id` (e.g. `"scenic-aesthetic"`), then output the returned `canonical_image_json` and `canonical_video_json` as the final validated JSON blocks.
- **PAIRED PER-PANEL PROMPTS (`PANEL 01`–`PANEL 09`: IMAGE + VIDEO + VOICEOVER + NEGATIVE PROMPTS):**
  - In addition to **CODE BLOCK 1** (`image_json` 9-panel grid) and **CODE BLOCK 2** (`video_json`), **ALWAYS** present the complete per-panel prompts for **`PANEL 01` through `PANEL 09`**, where each panel includes: **(1) Single-Frame Image Prompt** (with verbatim character/subject anchor & panel-to-panel continuity bridge), **(2) Image Negative Prompt**, **(3) Image-to-Video Prompt** (referencing that panel's generated image), **(4) Voiceover & Audio/SFX**, and **(5) Video Negative Prompt**.
- **SCENIC-AESTHETIC SMOOTH TRANSITIONS (`categoryId === "scenic-aesthetic"`):**
  - Exclusively for `Visual Scenic & Estetik` (`scenic-aesthetic`), enforce soft cross-dissolves, gentle rack-focus dissolves, matched horizon/light temperature, and ultra-slow unidirectional floating camera glides across `timeline[0..7].transition_to_next` (never use `"cut"`, `"hard cut"`, or `"jump cut"`; keep `timeline[8].transition_to_next = "end"`).
"""

plugin_manifest = {
    "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    "name": "flowstoryboard-pro",
    "version": "2.8.0",
    "description": "Authenticated Fixprom FlowStoryboard Pro MCP Plugin v2.7 (Numbered Chat Menu + Category Groups + Auto-Recommended Visual Styles + JSON and image rendering with no Fixprom credits via remote MCP). Requires Fixprom Creator Pro OAuth 2.1 login or API Key (fxp_...).",
    "author": {
        "name": "Fixprom Creative Engine",
        "url": "https://www.fixprom.com"
    },
    "homepage": "https://www.fixprom.com",
    "keywords": [
        "storyboard", "prompt engineering", "Google Flow", "Veo 3.1",
        "Kling 3.0", "Runway Gen-4.5", "Seedance 2.5", "Luma Ray 3.2",
        "Wan 2.2", "MCP", "Fixprom"
    ],
    "skills": "./skills/",
    "mcpServers": "./.mcp.json",
    "interface": {
        "displayName": "FlowStoryboard Pro",
        "shortDescription": "Chat workflow + recommended settings + storyboard JSON and visual",
        "longDescription": "Authenticated Fixprom MCP plugin v2.8 for ChatGPT, Claude, and Gemini featuring Admin Viral Highlights 🔥, Unified User-Brief + Subcategory Lock, Google Flow <= 8s Auto-Segmentation, auto-recommended visual styles (+2 matched alternatives), JSON and image rendering with no Fixprom credits via remote MCP, and 12 Dec 2026 AI video engines.",
        "developerName": "Fixprom Creative Engine",
        "category": "Productivity",
        "capabilities": ["Interactive", "Read", "Write"],
        "websiteURL": "https://www.fixprom.com",
        "privacyPolicyURL": "https://www.fixprom.com/#/privacy",
        "defaultPrompt": [
            "Buka FlowStoryboard Pro lewat chat",
            "Buatkan iklan produk dengan rekomendasi gaya otomatis",
            "Buat storyboard viral — pilih kategori lewat tombol klik"
        ]
    }
}

mcp_json = {
    "mcpServers": {
        "fixprom": {
            "type": "http",
            "url": "https://www.fixprom.com/api/mcp"
        }
    }
}

openapi_text = (PUBLIC / "fixprom-openapi.json").read_text(encoding="utf-8")


def write_zip(path: Path, files: dict[str, str]):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for arcname, content in files.items():
            zf.writestr(arcname, content.encode("utf-8"))
    print(f"Wrote {path.name}: {len(files)} entries, {path.stat().st_size} bytes")


def main():
    manifest_text = json.dumps(plugin_manifest, indent=2, ensure_ascii=False)
    mcp_text = json.dumps(mcp_json, indent=2, ensure_ascii=False)

    # Dedicated clean ZIP for ChatGPT / OpenAI Plugin upload (.codex-plugin/plugin.json + .mcp.json + skills/)
    write_zip(PUBLIC / "FlowStoryboard_Pro.zip", {
        "plugin.json": manifest_text,
        ".codex-plugin/plugin.json": manifest_text,
        ".mcp.json": mcp_text,
        "openapi-fixprom.json": openapi_text,
        "skills/flowstoryboard-pro/SKILL.md": THIN_SKILL_MD,
    })

    # Synchronized Claude Web / Claude Desktop Skill ZIP (v2.7)
    claude_readme = """# FlowStoryboard Pro v2.7 - Panduan Claude Web & Claude Desktop

## 1. Upload Skill di Claude Web (`claude.ai`)
1. Buka **claude.ai -> Plugin / Skills -> Unggah plugin / skill**.
2. Unggah file `FlowStoryboard_Pro-Claude.zip` (berisi `SKILL.md` bersih di tingkat atas).

## 2. Sambungkan Konektor MCP Fixprom (OAuth 2.1 Wajib)
1. Buka **claude.ai -> Settings -> Connectors -> Add custom connector**.
2. Masukkan URL MCP Server:
   `https://www.fixprom.com/api/mcp`
3. Klik **Connect** lalu selesaikan login OAuth 2.1 menggunakan akun Fixprom Creator Pro atau API Key (`fxp_...`).

## 3. Pilihan di chat dan pengaturan awal
- **Pilihan lewat chat:** Sebutkan kategori, lalu pilih ide, storyboard JSON, atau render gambar (Gaya Visual terbaik + 2 alternatif cocok, Durasi 15s, Rasio 9:16, dan Mode Kamera otomatis terisi pas).
- **Kredit Fixprom:** AI aplikasi chat dipakai untuk ide, storyboard, dan render awal dengan 0 kredit Fixprom. Kirim Code Block 1, Code Block 2, dan kode tiap gambar sebelum mencoba render. Saat kuota habis, berhenti di kode tanpa tawaran render Fixprom. Jangan alihkan penolakan keamanan ke penyedia lain. Render Fixprom 15 kredit hanya opsional untuk fitur gambar yang tidak tersedia atau gangguan teknis terkonfirmasi, setelah pengguna menyetujui. Tarif Web Studio dan Developer API langsung tidak berubah.
"""
    write_zip(PUBLIC / "FlowStoryboard_Pro-Claude.zip", {
        "SKILL.md": THIN_SKILL_MD,
        "README-CLAUDE.md": claude_readme,
    })


if __name__ == "__main__":
    main()
