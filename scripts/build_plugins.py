import json
import zipfile
from pathlib import Path

ROOT = Path(r"c:\Users\Acer\contentfinder")
PUBLIC = ROOT / "public"

# Zero-Leak Thin MCP/API Client SKILL.md (for ChatGPT / Claude / Cursor / Windsurf)
THIN_SKILL_MD = """---
name: flowstoryboard-pro
description: Authenticated thin client skill for Fixprom FlowStoryboard-Pro (MCP & OpenAPI). Requires an active Fixprom Creator Pro API Key (fxp_...) or OAuth 2.1 authorization with single-IP binding to access the 31 categories, 22 visual styles, viral ideas (max 5), AI Model Gallery, Product Ad Model+Product upload (OUTFIT_3_QUARTER_VIEW), and 9-panel video storyboard generator.
---

# FlowStoryboard-Pro (Authenticated Server Connector)

## Strict Authorization & Fail-Closed Security Policy

**CRITICAL RULE — NEVER BYPASS SERVER AUTHENTICATION:**
1. This skill is strictly a **connector client** for Fixprom (`https://www.fixprom.com`). It does **NOT** include or permit offline/local storyboard generation.
2. You **MUST** execute every workflow step by calling Fixprom's authenticated server tools:
   - `start_flowstoryboard` / `start_product_ad`
   - `product_ad_list_models` / `product_ad_recommend_models`
   - `list_categories`
   - `list_visual_styles`
   - `generate_viral_ideas` *(1-5 ideas per batch)*
   - `flowstoryboard_pro` *(9-panel storyboard + OUTFIT_3_QUARTER_VIEW fusion when IMAGE_A/IMAGE_B provided)*
   - `flowstoryboard_build_timeline`, `flowstoryboard_build_negative_prompts`, `flowstoryboard_validate`
3. **If the connector is missing, disabled, returns HTTP 401/403 (`AUTH_REQUIRED`, `INVALID_API_KEY`, `SUBSCRIPTION_REQUIRED`), or fails authentication:**
   - **STOP IMMEDIATELY.**
   - Tell the user clearly that Fixprom Pro authorization is required:
     > "Otorisasi Fixprom Pro Diperlukan: Konektor belum terotorisasi atau API Key (`fxp_...`) belum valid / terkunci ke IP lain. Pastikan Anda mengisi Header `authorization: Bearer fxp_<API_KEY_ANDA>` (atau login via OAuth 2.1) menggunakan API Key aktif dari `fixprom.com -> Developer Tools`."
   - **NEVER** simulate, reconstruct, or generate 9-panel JSON storyboards, negative prompts, or Fixprom outputs from memory when server authentication fails or is absent.

## Interactive UX Rules (When Authorized)
- Present clean clickable choices; do not ask users to type manual codes. Keep one-question-at-a-time for normal steps, except the unified Product Ad intake form below.
- After Product Advertisement category selection, collect all intake data in ONE combined form/message: required Brand Name field, separate required Product Name field, optional Product Description, model selection (A upload own model photo / B choose one AI Model Gallery entry / C no model), and one shared reference-image upload section.
- Require `IMAGE_B` product photo for every Product Advertisement. Require `IMAGE_A` model photo only for option A. Users may attach both images together in one reply; map already-attached images when their roles are clear.
- For option B, call `product_ad_list_models` and show gallery entries inside the same form so the user can select one model ID. For option C, set `includeModel: false` and `modelId: "none"`; do not ask for `IMAGE_A` and do not auto-generate a model.
- Do not split this intake into separate follow-up questions. Validate all required values, then move to production settings. Keep Brand Name and Product Name as separate values.
- Apply `OUTFIT_3_QUARTER_VIEW` whenever a model is used.
- Present server-returned JSON outputs (`imageJson` and `videoJson`) cleanly without altering protected product/brand specifications.
"""

plugin_json = {
    "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    "name": "flowstoryboard-pro",
    "version": "2.2.0",
    "description": "Authenticated thin client for Fixprom FlowStoryboard Pro (31 categories, 22 visual styles, AI Model Gallery + OUTFIT_3_QUARTER_VIEW). Requires valid Fixprom Pro API Key (fxp_...) or OAuth 2.1.",
    "author": {"name": "Fixprom Creative Engine"},
    "keywords": [
        "storyboard", "prompt engineering", "Google Flow", "Veo 3.1",
        "Kling 3.0", "Runway Gen-4.5", "Seedance 2.5", "Luma Ray 3.2",
        "Wan 2.2", "MCP", "Fixprom"
    ],
}

claude_plugin_json = {
    "name": "flowstoryboard-pro",
    "version": "2.2.0",
    "description": "Authenticated Fixprom FlowStoryboard Pro connector for Claude Chat & Desktop. Requires Pro API Key (fxp_...) or OAuth 2.1.",
    "author": {"name": "Fixprom Creative Engine", "url": "https://www.fixprom.com"},
    "homepage": "https://www.fixprom.com",
    "mcpServers": "./.mcp.json",
    "skills": "./skills/"
}

mcp_json = {
    "mcpServers": {
        "fixprom": {
            "type": "http",
            "url": "https://www.fixprom.com/api/mcp"
        }
    }
}

readme_claude = """# FlowStoryboard Pro — Panduan Koneksi Claude Chat & Claude Desktop

## Cara 1: Claude Chat (Web — claude.ai) Upload Plugin / Connector (OAuth 2.1 Wajib)
1. Buka **claude.ai -> Settings -> Capabilities / Connectors** lalu unggah `FlowStoryboard_Pro-Claude.zip` atau klik **Add custom connector** dengan URL:
   `https://www.fixprom.com/api/mcp`
2. Login memakai akun Creator Pro Fixprom Anda (OAuth 2.1 / API Key `fxp_...`).
"""

openapi_text = (PUBLIC / "fixprom-openapi.json").read_text(encoding="utf-8")


def write_zip(path: Path, files: dict[str, str]):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for arcname, content in files.items():
            zf.writestr(arcname, content.encode("utf-8"))
    print(f"Wrote {path.name}: {len(files)} entries, {path.stat().st_size} bytes")


def main():
    write_zip(PUBLIC / "FlowStoryboard_Pro.zip", {
        "plugin.json": json.dumps(plugin_json, indent=2, ensure_ascii=False),
        ".codex-plugin/plugin.json": json.dumps(plugin_json, indent=2, ensure_ascii=False),
        ".claude-plugin/plugin.json": json.dumps(claude_plugin_json, indent=2, ensure_ascii=False),
        ".mcp.json": json.dumps(mcp_json, indent=2, ensure_ascii=False),
        "openapi-fixprom.json": openapi_text,
        "skills/flowstoryboard-pro/SKILL.md": THIN_SKILL_MD,
        "README-CLAUDE.md": readme_claude,
    })


if __name__ == "__main__":
    main()
