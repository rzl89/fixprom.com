import json
import zipfile
from pathlib import Path

ROOT = Path(r"c:\Users\Acer\contentfinder")
PUBLIC = ROOT / "public"

# Zero-Leak Thin MCP Client SKILL.md (for ChatGPT Plugin ZIP)
THIN_SKILL_MD = """---
name: flowstoryboard-pro
description: Authenticated MCP client skill for Fixprom FlowStoryboard-Pro. Connects to https://www.fixprom.com/api/mcp via OAuth 2.1 or Fixprom Creator Pro API Key (fxp_...) to render the Product Ad Upload & Ratio Widget (9:16, 4:5, 16:9, 1:1), 8-model AI Gallery, OUTFIT_3_QUARTER_VIEW fusion, 31 viral categories, and 9-panel storyboards.
---

# FlowStoryboard-Pro (Authenticated Fixprom MCP Plugin)

## Strict Authorization & Fail-Closed Security Policy

**CRITICAL RULE — NEVER BYPASS SERVER AUTHENTICATION:**
1. This skill is strictly a **connector client** for Fixprom (`https://www.fixprom.com/api/mcp`). It does **NOT** include or permit offline/local storyboard generation. The ZIP contains only the MCP endpoint URL and never embeds a shared customer API key. The ZIP contains only the MCP endpoint URL; it never embeds a shared customer API key.
2. You **MUST** execute every workflow step by calling Fixprom's authenticated MCP server tools:
   - `start_flowstoryboard` / `start_product_ad` *(opens the clickable Workflow Studio; Product Ad opens its dedicated upload widget)*
   - `product_ad_list_models` / `product_ad_recommend_models`
   - `list_categories`
   - `list_visual_styles`
   - `generate_viral_ideas` *(1-5 ideas per batch)*
   - `flowstoryboard_pro` *(9-panel storyboard + OUTFIT_3_QUARTER_VIEW fusion when IMAGE_A/IMAGE_B provided)*
   - `flowstoryboard_build_timeline`, `flowstoryboard_build_negative_prompts`, `flowstoryboard_validate`
3. **If the MCP connector is unauthorized or returns HTTP 401/403 (`AUTH_REQUIRED`, `INVALID_API_KEY`, `SUBSCRIPTION_REQUIRED`):**
   - **STOP IMMEDIATELY.**
   - Ask the user to complete the Fixprom OAuth 2.1 authorization using their own active Creator Pro Developer Tools API Key `fxp_...` at `https://www.fixprom.com/#/developer-tools`. Do not claim that an existing connection is newly authorized; cached OAuth tokens may be reused until revoked or expired.
   - **NEVER** simulate, reconstruct, or generate 9-panel JSON storyboards, negative prompts, or Fixprom outputs from memory when server authentication fails or is absent.

## Interactive UX Rules (When Authorized)
- Always call `start_flowstoryboard` first for a new workflow. Its Workflow Studio widget provides clickable project selection, categories, topic, style, duration, aspect ratio, voiceover, CTA, and production notes. Never ask the user to type numeric style/category codes when the widget is available.
- For Cinematic Storyboard, use widget values as authoritative. If the premise is empty, call `generate_viral_ideas`; the ideas widget must let the user select an idea by clicking.
- For Product Advertisement: prefer calling `start_product_ad` so ChatGPT renders the interactive upload & ratio widget (`ui://widget/product-ad-form.html`). If the user submitted `fileId` references for `IMAGE_B` (Product) and `IMAGE_A` (Model), inspect the images and pass `imageBRef`, `imageARef`, `modelId`, `includeModel`, `aspectRatio` (`9:16`, `4:5`, `16:9`, `1:1`), `visualStyleId`, `duration`, `voiceoverLanguage`, and `ctaText` directly to `flowstoryboard_pro`.
- Apply `OUTFIT_3_QUARTER_VIEW` whenever a human model is used.
- Present server-returned JSON outputs (`imageJson`, `videoJson`, and per-clip prompts) completely and verbatim without altering protected brand/product specs.
"""

plugin_manifest = {
    "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    "name": "flowstoryboard-pro",
    "version": "2.3.0",
    "description": "Authenticated Fixprom FlowStoryboard Pro MCP Plugin (31 viral categories, 22 visual styles, AI Model Gallery, Product Ad Upload Widget + OUTFIT_3_QUARTER_VIEW). Requires Fixprom Creator Pro OAuth 2.1 login or API Key (fxp_...).",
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
        "shortDescription": "Clickable workflow studio + Product Ad upload widget + 9-panel storyboard",
        "longDescription": "Authenticated Fixprom MCP plugin for ChatGPT with clickable project menu, category and production settings widgets, product/model photo upload, AI Model Gallery, and 9-panel image & video JSON prompts.",
        "developerName": "Fixprom Creative Engine",
        "category": "Productivity",
        "capabilities": ["Interactive", "Read", "Write"],
        "websiteURL": "https://www.fixprom.com",
        "privacyPolicyURL": "https://www.fixprom.com/#/privacy",
        "defaultPrompt": [
            "Buka FlowStoryboard Pro Studio — pilih menu dan semua parameter melalui widget interaktif",
            "Buatkan iklan produk dengan upload foto produk dan model",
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
