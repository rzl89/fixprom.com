import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"

# Zero-Leak Thin MCP Client SKILL.md (for ChatGPT Plugin ZIP)
THIN_SKILL_MD = """---
name: flowstoryboard-pro
description: Authenticated MCP client skill for Fixprom FlowStoryboard-Pro v2.6. Connects to https://www.fixprom.com/api/mcp via OAuth 2.1 or Fixprom Creator Pro API Key (fxp_...) for 1-session quick-pick chat intake (no widgets), Aspect Ratios (9:16, 4:5, 16:9, 1:1), 9-model AI Gallery, optional Reference+Model Toggle (3 Credits JSON across all 31 categories vs 15 Credits Reference+Model + Visual Render Bundle), Time Travel Indonesian/World destinations, 26 visual styles (01-26), and 9-panel storyboards.
---

# FlowStoryboard-Pro (Authenticated Fixprom MCP Plugin)

## Strict Authorization & Fail-Closed Security Policy

**CRITICAL RULE — NEVER BYPASS SERVER AUTHENTICATION:**
1. This skill is strictly a **connector client** for Fixprom (`https://www.fixprom.com/api/mcp`). It does **NOT** include or permit offline/local storyboard generation. The ZIP contains only the MCP endpoint URL and never embeds a shared customer API key.
2. You **MUST** execute every workflow step by calling Fixprom's authenticated MCP server tools:
   - `start_flowstoryboard` / `start_product_ad` *(returns the 1-session batched quick-pick menu for chat)*
   - `product_ad_list_models` / `product_ad_recommend_models`
   - `list_categories`
   - `list_visual_styles` *(26 official cinematic styles 01-26)*
   - `list_time_travel_locations` *(curated Indonesian history, Nusantara folklore, & future presets for `time-travel`)*
   - `generate_viral_ideas` *(1-5 ideas per batch; 1 idea = 1 credit)*
   - `flowstoryboard_prepare_blueprint` / `flowstoryboard_pro` *(3 Credits JSON-only across all 31 categories, or 15 Credits with Reference+Model Lock & Visual Render Bundle)*
   - `render_storyboard_image` *(15 Credits direct storyboard visual contact-sheet renderer with candid mid-dialogue acting)*
   - `flowstoryboard_build_timeline`, `flowstoryboard_build_negative_prompts`, `flowstoryboard_validate`
3. **If the MCP connector is unauthorized or returns HTTP 401/403 (`AUTH_REQUIRED`, `INVALID_API_KEY`, `SUBSCRIPTION_REQUIRED`):**
   - **STOP IMMEDIATELY.**
   - Ask the user to complete the Fixprom OAuth 2.1 authorization using their own active Creator Pro Developer Tools API Key `fxp_...` at `https://www.fixprom.com/#/developer-tools` (if forgotten or rejected, click **Rotasi Key Baru** in Developer Tools → API Key). Do not claim that an existing connection is newly authorized; cached OAuth tokens may be reused until revoked or expired.
   - **NEVER** simulate, reconstruct, or generate 9-panel JSON storyboards, negative prompts, or Fixprom outputs from memory when server authentication fails or is absent.

## Interactive UX Rules (When Authorized — Widget-Free 1-Session Quick-Pick / User-Quota)
- **ONE-SESSION QUICK-PICK RULE (NO HTML WIDGET):** HTML widgets are disabled. Always call `start_flowstoryboard` first for a new workflow (or `start_product_ad` directly if the user mentions a product ad) and present ALL questions & parameter options together in **ONE single quick-pick chat message** (`1.` Project Type, `2.` Category & Product/Topic, `3.` Optional Reference+Model Toggle: OFF = 3 Credits JSON across all categories | ON = 15 Credits with `IMAGE_B`/`IMAGE_A` upload or 9 AI Model Gallery + Visual Render, `4.` 26 Visual Styles `01`–`26`, `5.` Duration `10s/15s/30s/60s`, Aspect Ratio `9:16/4:5/16:9/1:1`, Voiceover `ID/EN/NONE`, & CTA). In `Product Ad WITH Model` and `Product Ad WITHOUT Model`, present ONLY the 6 commercial product categories + ALL 26 official Visual Styles (`01`–`26`) calibrated to the product (do NOT mix the 31 Cinematic categories into Product Ad modes).
- **SINGLE-REPLY RULE:** Do NOT split intake questions into multiple back-and-forth turns or tell the user to wait for a widget. Format options as clean quick-pick codes/numbers so the user can upload photos directly in chat and reply ONCE in the same session.
- **NATIVE VISION & USER-QUOTA GENERATION RULE:** When the user sends quick-pick selections alongside uploaded chat images (`IMAGE_B` Product/Outfit and/or `IMAGE_A` Model Face), analyze the uploaded images directly using YOUR OWN Vision and generate the output using your own model quota via Fixprom's deterministic blueprint tools (`flowstoryboard_prepare_blueprint`, `flowstoryboard_build_timeline`, `flowstoryboard_build_negative_prompts`, `flowstoryboard_validate`), or call `flowstoryboard_pro` only if server generation is requested.
- **FASHION-ONLY `OUTFIT 3 QUARTER VIEW` EMBEDDED IN CODE BLOCK 1:** Reserve `OUTFIT 3 QUARTER VIEW` strictly for **Fashion Product Ads WITH Model** (`productCategory === "4"` / fashion apparel) — NEVER apply it to the 31 Cinematic categories or non-fashion ads (skincare, F&B, gadget, SaaS). Do NOT output a separate `KODE BLOK 0`; automatically embed the `OUTFIT 3 QUARTER VIEW` reference (`REF_OUTFIT_3QV_01` from Image 1 FACE + Image 2 OUTFIT/DRESS on `#FFFFFF`, ARRI Alexa 65 35mm, 8K RAW) directly into **CODE BLOCK 1 (`image_json.ingredients_references`, `global_consistency.anchor_description`, and all 9 `panels[].description`)**.
- Present generated JSONs completely (`CODE BLOCK 1` Image JSON and `CODE BLOCK 2` Video JSON) so they are ready to copy directly into Google Flow / Veo / Kling.
"""

plugin_manifest = {
    "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    "name": "flowstoryboard-pro",
    "version": "2.6.0",
    "description": "Authenticated Fixprom FlowStoryboard Pro MCP Plugin v2.6 (31 isolated categories, 26 visual styles, optional Reference+Model Toggle: 3 Credits JSON vs 15 Credits Visual Bundle, Time Travel locations, 9-model AI Gallery, Fashion-only OUTFIT 3 QUARTER VIEW in CODE BLOCK 1). Requires Fixprom Creator Pro OAuth 2.1 login or API Key (fxp_...).",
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
        "shortDescription": "1-session quick-pick workflow + photo upload in chat + 9-panel storyboard",
        "longDescription": "Authenticated Fixprom MCP plugin for ChatGPT, Claude, and Gemini with 1-session quick-pick project menu, all parameters in one message, direct chat photo upload (IMAGE_A/IMAGE_B), 9-model AI Gallery, Fashion-only OUTFIT 3 QUARTER VIEW embedded in CODE BLOCK 1, and 9-panel image & video JSON prompts.",
        "developerName": "Fixprom Creative Engine",
        "category": "Productivity",
        "capabilities": ["Interactive", "Read", "Write"],
        "websiteURL": "https://www.fixprom.com",
        "privacyPolicyURL": "https://www.fixprom.com/#/privacy",
        "defaultPrompt": [
            "Mulai FlowStoryboard Pro — tampilkan semua pilihan cepat parameter sekaligus dalam 1 pesan",
            "Buatkan iklan produk dengan upload foto produk dan model di chat",
            "Buat storyboard sinematik 9 panel dari 31 kategori viral"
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

    # Synchronized Claude Web / Claude Desktop Skill ZIP (v2.6)
    claude_readme = """# FlowStoryboard Pro v2.6 - Panduan Claude Web & Claude Desktop

## 1. Upload Skill di Claude Web (`claude.ai`)
1. Buka **claude.ai -> Plugin / Skills -> Unggah plugin / skill**.
2. Unggah file `FlowStoryboard_Pro-Claude.zip` (berisi `SKILL.md` bersih di tingkat atas).

## 2. Sambungkan Konektor MCP Fixprom (OAuth 2.1 Wajib)
1. Buka **claude.ai -> Settings -> Connectors -> Add custom connector**.
2. Masukkan URL MCP Server:
   `https://www.fixprom.com/api/mcp`
3. Klik **Connect** lalu selesaikan login OAuth 2.1 menggunakan akun Fixprom Creator Pro atau API Key (`fxp_...`).

## 3. Mode Kredit Storyboard Terbaru
- **Toggle Foto Referensi + Model Nonaktif (Default):** **3 Kredit** untuk seluruh 31 kategori (Prompt JSON lengkap).
- **Toggle Foto Referensi + Model Aktif / Render Visual:** **15 Kredit** all-in-one (Kunci Wajah Ekspresi Dialog Natural + Render Gambar Grid Storyboard + Prompt JSON).
"""
    write_zip(PUBLIC / "FlowStoryboard_Pro-Claude.zip", {
        "SKILL.md": THIN_SKILL_MD,
        "README-CLAUDE.md": claude_readme,
    })


if __name__ == "__main__":
    main()
