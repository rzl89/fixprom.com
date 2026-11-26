import json
import zipfile
from pathlib import Path

ROOT = Path(r"c:\Users\Acer\contentfinder")
PUBLIC = ROOT / "public"

# Zero-Leak Thin MCP/API Client SKILL.md (No internal JSON templates or prompt recipes embedded)
# All generation MUST be executed by authenticated Fixprom server endpoints (/api/mcp or /api/v1-tools).
THIN_SKILL_MD = """---
name: flowstoryboard-pro
description: Authenticated thin client skill for Fixprom FlowStoryboard-Pro (MCP & OpenAPI). Requires an active Fixprom Creator Pro API Key (fxp_...) or OAuth 2.1 authorization with single-IP binding to access the 31 categories, 22 visual styles, viral ideas (max 3), and 9-panel Nov 2026 video storyboard generator.
---

# FlowStoryboard-Pro (Authenticated Server Connector)

## Strict Authorization & Fail-Closed Security Policy

**CRITICAL RULE — NEVER BYPASS SERVER AUTHENTICATION:**
1. This skill is strictly a **connector client** for Fixprom (`https://www.fixprom.com`). It does **NOT** include or permit offline/local storyboard generation.
2. You **MUST** execute every workflow step by calling Fixprom's authenticated server tools:
   - `start_flowstoryboard` / `start_product_ad`
   - `list_categories`
   - `list_visual_styles`
   - `generate_viral_ideas` *(maximum 3 ideas per batch)*
   - `flowstoryboard_pro` *(9-panel storyboard + Nov 2026 video model prompt compilation)*
   - `flowstoryboard_build_timeline`, `flowstoryboard_build_negative_prompts`, `flowstoryboard_validate`
3. **If the connector is missing, disabled, returns HTTP 401/403 (`AUTH_REQUIRED`, `IP_MISMATCH`, `INVALID_API_KEY`, `SUBSCRIPTION_REQUIRED`), or fails authentication:**
   - **STOP IMMEDIATELY.**
   - Tell the user clearly that Fixprom Pro authorization is required:
     > "🔒 **Otorisasi Fixprom Pro Diperlukan:** Konektor belum terotorisasi atau API Key (`fxp_...`) belum valid / terkunci ke IP lain. Pastikan Anda mengisi Header `authorization: Bearer fxp_<API_KEY_ANDA>` (atau login via OAuth 2.1) menggunakan API Key aktif dari `fixprom.com → Developer Tools`."
   - **NEVER** simulate, reconstruct, or generate 9-panel JSON storyboards, negative prompts, or Fixprom outputs from memory when server authentication fails or is absent.

## Interactive UX Rules (When Authorized)
- Present **one clear question at a time** as a clean clickable numbered list (never ask users to type manual codes).
- Limit viral idea generation strictly to **1–3 ideas max** (`count <= 3`).
- Present server-returned JSON outputs (`imageJson` and `videoJson`) cleanly without altering protected product/brand specifications.
"""

plugin_json = {
    "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    "name": "flowstoryboard-pro",
    "version": "2.1.0",
    "description": "Authenticated thin client for Fixprom FlowStoryboard Pro (31 categories, 22 visual styles, max 3 ideas, Nov 2026 video models). Requires valid Fixprom Pro API Key (fxp_...) with IP binding or OAuth 2.1.",
    "author": {"name": "Fixprom Creative Engine"},
    "keywords": [
        "storyboard", "prompt engineering", "Google Flow", "Veo 3.1",
        "Kling 3.0", "Runway Gen-4.5", "Seedance 2.5", "Luma Ray 3.2",
        "Wan 2.2", "MCP", "Fixprom"
    ],
    "extensions": {
        "com.openai": {
            "interface": {
                "displayName": "FlowStoryboard Pro",
                "shortDescription": "Authenticated 9-panel storyboard & Nov 2026 video prompts",
                "longDescription": "Authenticated Fixprom connector for ChatGPT, Claude, and Gemini (31 categories, 22 visual styles, max 3 ideas, Nov 2026 video models). Requires active Fixprom Creator Pro API Key (fxp_...) or OAuth 2.1.",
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
    "version": "2.1.0",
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
            "url": "https://www.fixprom.com/api/mcp",
            "headers": {
                "Authorization": "Bearer fxp_<API_KEY_ANDA>"
            }
        }
    }
}

gemini_extension_json = {
    "name": "flowstoryboard-pro",
    "version": "2.1.0",
    "description": "Authenticated Fixprom FlowStoryboard Pro MCP & OpenAPI Connector for Gemini. Requires Pro API Key (fxp_...) with IP binding.",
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

gemini_md = """# FlowStoryboard Pro — Fixprom Authenticated Connector (Gemini Instructions)

You are connected as a **thin client** to **Fixprom FlowStoryboard Pro** (`https://www.fixprom.com`).

## Mandatory Server Authorization (Fail-Closed)
- Always call Fixprom's authenticated API/MCP endpoints (`https://www.fixprom.com/api/v1-tools` or `https://www.fixprom.com/api/mcp`) using the schema in `openapi-fixprom.json` with a valid Creator Pro `Authorization: Bearer fxp_<API_KEY>` header.
- Idea generation limit is strictly **1 to 3 ideas max** (`count` <= 3).
- **STRICT RULE:** Do NOT generate, simulate, or fabricate Fixprom 9-panel storyboards, JSON schemas, or negative prompts locally without an authenticated server response.
- If the Fixprom tool returns HTTP `401` (`AUTH_REQUIRED` / `INVALID_API_KEY`) or `403` (`IP_MISMATCH`), **STOP immediately** and instruct the user to verify their Fixprom Pro API Key (`fxp_...`) and IP binding in **Developer Tools** (`https://www.fixprom.com`).

Follow `skills/flowstoryboard-pro/SKILL.md` for interaction flow.
"""

readme_claude = """# FlowStoryboard Pro — Panduan Koneksi Claude Chat & Claude Desktop

## Cara 1: Claude Chat (Web — claude.ai) Connectors & Skills
1. Buka **claude.ai → Settings → Connectors → Add custom connector**.
2. Masukkan URL MCP Server Fixprom:
   `https://www.fixprom.com/api/mcp`
3. **Penting (Otorisasi API Key Wajib):**
   - Semua tool Fixprom MCP kini mewajibkan otorisasi server (tidak ada tool tanpa autentikasi).
   - Jika Anda memilih **"Tanpa masuk"** (tanpa OAuth), Anda **WAJIB** mengisi **Header permintaan**:
     - Nama header: `authorization`
     - Nilai: `Bearer fxp_<API_KEY_ANDA>` (ambil dari Fixprom → Developer Tools, khusus Creator Pro)
     - Centang **Wajib** → klik **Tambahkan**.
   - Atau pilih **OAuth 2.1** (Masuk sekarang) dan masukkan API Key `fxp_...` pada halaman otorisasi Fixprom.
   - **Kunci IP / Perangkat:** API Key mencatat & mengunci IP terdaftar agar tidak dibagikan ke perangkat/jaringan lain (dapat di-reset oleh pemilik akun di halaman Developer Tools Fixprom).
4. Untuk mengunggah Skill/Plugin: buka **Settings → Capabilities → Skills** dan unggah `FlowStoryboard_Pro-Claude.zip` atau `skills/flowstoryboard-pro/SKILL.md`.

## Cara 2: Claude Desktop (`claude_desktop_config.json`)
Tambahkan isi `.mcp.json` / konfigurasi `mcp-remote` dengan API Key Pro Anda (`fxp_...`):
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\\Claude\\claude_desktop_config.json`
"""

readme_gemini = """# FlowStoryboard Pro — Panduan Koneksi Gemini (AI Studio, CLI & Gems)

> **Penting:** Server Fixprom memblokir semua permintaan generate tanpa **API Key Creator Pro (`fxp_...`)** dan mengunci IP perangkat terdaftar (`IP_MISMATCH` jika dipakai di perangkat/jaringan lain).

## Cara 1: Google AI Studio / Gemini OpenAPI Tools
1. Buka `https://aistudio.google.com` → Create Prompt.
2. Tempel isi `GEMINI.md` ke **System Instructions**.
3. Gunakan skema `openapi-fixprom.json` (endpoint `https://www.fixprom.com/api/v1-tools`) dan **wajib** sertakan header `Authorization: Bearer fxp_<API_KEY_ANDA>`.

## Cara 2: Gemini Chat (Custom Gem)
1. Buka `https://gemini.google.com` → **Explore Gems** → **+ New Gem**.
2. Salin isi `GEMINI.md` ke **Instructions**, lalu unggah `skills/flowstoryboard-pro/SKILL.md` dan `openapi-fixprom.json` ke **Knowledge**.
3. Tanpa koneksi API terotorisasi, Gem akan menolak generate storyboard lokal sesuai kebijakan fail-closed.

## Cara 3: Gemini CLI / Antigravity Extension
Ekstrak folder ini sehingga `gemini-extension.json` dan `GEMINI.md` berada di root extension, lalu ganti `fxp_<API_KEY_ANDA>` pada `gemini-extension.json` dengan API Key Pro Anda.
"""

openapi_text = (PUBLIC / "fixprom-openapi.json").read_text(encoding="utf-8")

def write_zip(path: Path, files: dict[str, str]):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for arcname, content in files.items():
            zf.writestr(arcname, content.encode("utf-8"))
    print(f"Wrote {path.name}: {len(files)} entries, {path.stat().st_size} bytes")

write_zip(PUBLIC / "FlowStoryboard_Pro-Claude.zip", {
    ".claude-plugin/plugin.json": json.dumps(claude_plugin_json, indent=2, ensure_ascii=False),
    ".mcp.json": json.dumps(mcp_json, indent=2, ensure_ascii=False),
    "skills/flowstoryboard-pro/SKILL.md": THIN_SKILL_MD,
    "README-CLAUDE.md": readme_claude,
})

write_zip(PUBLIC / "FlowStoryboard_Pro-Gemini.zip", {
    "gemini-extension.json": json.dumps(gemini_extension_json, indent=2, ensure_ascii=False),
    "GEMINI.md": gemini_md,
    "openapi-fixprom.json": openapi_text,
    "skills/flowstoryboard-pro/SKILL.md": THIN_SKILL_MD,
    "README-GEMINI.md": readme_gemini,
})

write_zip(PUBLIC / "FlowStoryboard_Pro.zip", {
    "plugin.json": json.dumps(plugin_json, indent=2, ensure_ascii=False),
    ".codex-plugin/plugin.json": json.dumps(plugin_json, indent=2, ensure_ascii=False),
    ".claude-plugin/plugin.json": json.dumps(claude_plugin_json, indent=2, ensure_ascii=False),
    ".mcp.json": json.dumps(mcp_json, indent=2, ensure_ascii=False),
    "gemini-extension.json": json.dumps(gemini_extension_json, indent=2, ensure_ascii=False),
    "GEMINI.md": gemini_md,
    "openapi-fixprom.json": openapi_text,
    "skills/flowstoryboard-pro/SKILL.md": THIN_SKILL_MD,
    "README-CLAUDE.md": readme_claude,
    "README-GEMINI.md": readme_gemini,
})
