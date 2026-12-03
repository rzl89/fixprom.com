import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"

# Zero-Leak Thin MCP Client SKILL.md (for ChatGPT Plugin ZIP)
THIN_SKILL_MD = """---
name: flowstoryboard-pro
description: Authenticated MCP client skill for Fixprom FlowStoryboard-Pro. Connects to https://www.fixprom.com/api/mcp via OAuth 2.1 or Fixprom Creator Pro API Key (fxp_...) for 1-session quick-pick chat intake (no widgets), Aspect Ratios (9:16, 4:5, 16:9, 1:1), 9-model AI Gallery, universal OUTFIT_3_QUARTER_VIEW, 31 viral categories, 22 visual styles, and 9-panel storyboards.
---

# FlowStoryboard-Pro (Authenticated Fixprom MCP Plugin)

## Strict Authorization & Fail-Closed Security Policy

**CRITICAL RULE — NEVER BYPASS SERVER AUTHENTICATION:**
1. This skill is strictly a **connector client** for Fixprom (`https://www.fixprom.com/api/mcp`). It does **NOT** include or permit offline/local storyboard generation. The ZIP contains only the MCP endpoint URL and never embeds a shared customer API key.
2. You **MUST** execute every workflow step by calling Fixprom's authenticated MCP server tools:
   - `start_flowstoryboard` / `start_product_ad` *(returns the 1-session batched quick-pick menu for chat)*
   - `product_ad_list_models` / `product_ad_recommend_models`
   - `list_categories`
   - `list_visual_styles`
   - `generate_viral_ideas` *(1-5 ideas per batch)*
   - `flowstoryboard_prepare_blueprint` / `flowstoryboard_pro` *(9-panel storyboard + Universal OUTFIT_3_QUARTER_VIEW when IMAGE_A/IMAGE_B provided)*
   - `flowstoryboard_build_timeline`, `flowstoryboard_build_negative_prompts`, `flowstoryboard_validate`
3. **If the MCP connector is unauthorized or returns HTTP 401/403 (`AUTH_REQUIRED`, `INVALID_API_KEY`, `SUBSCRIPTION_REQUIRED`):**
   - **STOP IMMEDIATELY.**
   - Ask the user to complete the Fixprom OAuth 2.1 authorization using their own active Creator Pro Developer Tools API Key `fxp_...` at `https://www.fixprom.com/#/developer-tools` (if forgotten or rejected, click **Rotasi Key Baru** in Developer Tools → API Key). Do not claim that an existing connection is newly authorized; cached OAuth tokens may be reused until revoked or expired.
   - **NEVER** simulate, reconstruct, or generate 9-panel JSON storyboards, negative prompts, or Fixprom outputs from memory when server authentication fails or is absent.

## Interactive UX Rules (When Authorized — Widget-Free 1-Session Quick-Pick / User-Quota)
- **ONE-SESSION QUICK-PICK RULE (NO HTML WIDGET):** HTML widgets are disabled. Always call `start_flowstoryboard` first for a new workflow (or `start_product_ad` directly if the user mentions a product ad) and present ALL questions & parameter options together in **ONE single quick-pick chat message** (`1.` Project Type, `2.` Category & Product/Topic, `3.` Photo Upload `IMAGE_B`/`IMAGE_A` in chat or 9 AI Model Gallery or None, `4.` 22 Visual Styles `01`–`22`, `5.` Duration `10s/15s/30s/60s`, Aspect Ratio `9:16/4:5/16:9/1:1`, Voiceover `ID/EN/NONE`, & CTA). In `Product Ad WITH Model` and `Product Ad WITHOUT Model`, present ONLY the 6 commercial product categories + ALL 22 official Visual Styles (`01`–`22`) calibrated to the product (do NOT mix the 31 Cinematic categories into Product Ad modes).
- **SINGLE-REPLY RULE:** Do NOT split intake questions into multiple back-and-forth turns or tell the user to wait for a widget. Format options as clean quick-pick codes/numbers so the user can upload photos directly in chat and reply ONCE in the same session.
- **NATIVE VISION & USER-QUOTA GENERATION RULE:** When the user sends quick-pick selections alongside uploaded chat images (`IMAGE_B` Product/Outfit and/or `IMAGE_A` Model Face), analyze the uploaded images directly using YOUR OWN Vision and generate the output using your own model quota via Fixprom's deterministic blueprint tools (`flowstoryboard_prepare_blueprint`, `flowstoryboard_build_timeline`, `flowstoryboard_build_negative_prompts`, `flowstoryboard_validate`), or call `flowstoryboard_pro` only if server generation is requested.
- **KODE BLOK 0 (UNIVERSAL `OUTFIT 3 QUARTER VIEW` WITH/WITHOUT MODEL CALIBRATION):** When Model (`IMAGE_A`) + Product (`IMAGE_B`) are provided, ALWAYS output **KODE BLOK 0: OUTFIT 3 QUARTER VIEW** first, adapting naturally to product type (worn naturally if fashion/wearable; held/demonstrated clearly near chest level at true 1:1 physical scale with unobstructed front label/BPOM/Halal/logo if skincare, F&B, gadget, or physical product; shown cleanly on smartphone/laptop screen if digital/SaaS) on `#FFFFFF`, ARRI Alexa 65 35mm, 8K RAW.
- **KODE BLOK 1 & 2 PRECISION + VISUAL STYLE CALIBRATION:** Always embed `pixel_exact_lock`, `anti_obstruction_label_bpom_logo`, `real_world_physical_scale`, and `style_product_calibration` directly inside **KODE BLOK 1 (`image_json.global_consistency`)** and maintain the chosen Visual Style (`01`–`22`) calibrated to the product geometry/label in **KODE BLOK 2 (`video_json`)** with zero hallucinated packaging or unreadable OCR.
- Present generated JSONs completely so they are ready to copy directly into Google Flow / Veo / Kling.
"""

plugin_manifest = {
    "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    "name": "flowstoryboard-pro",
    "version": "2.4.0",
    "description": "Authenticated Fixprom FlowStoryboard Pro MCP Plugin (Widget-free 1-session quick-pick, 31 viral categories, 22 visual styles, 9-model AI Gallery, Universal OUTFIT_3_QUARTER_VIEW). Requires Fixprom Creator Pro OAuth 2.1 login or API Key (fxp_...).",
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
        "longDescription": "Authenticated Fixprom MCP plugin for ChatGPT, Claude, and Gemini with 1-session quick-pick project menu, all parameters in one message, direct chat photo upload (IMAGE_A/IMAGE_B), 9-model AI Gallery, Universal OUTFIT 3 QUARTER VIEW, and 9-panel image & video JSON prompts.",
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


if __name__ == "__main__":
    main()
