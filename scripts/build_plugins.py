import argparse
import json
import zipfile
from pathlib import Path

ROOT = Path(r"c:\Users\Acer\contentfinder")
PUBLIC = ROOT / "public"

# Zero-Leak Thin MCP/API Client SKILL.md (for ChatGPT / Claude / Universal plugin bundles)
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
3. **If the connector is missing, disabled, returns HTTP 401/403 (`AUTH_REQUIRED`, `IP_MISMATCH`, `INVALID_API_KEY`, `SUBSCRIPTION_REQUIRED`), or fails authentication:**
   - **STOP IMMEDIATELY.**
   - Tell the user clearly that Fixprom Pro authorization is required:
     > "Otorisasi Fixprom Pro Diperlukan: Konektor belum terotorisasi atau API Key (`fxp_...`) belum valid / terkunci ke IP lain. Pastikan Anda mengisi Header `authorization: Bearer fxp_<API_KEY_ANDA>` (atau login via OAuth 2.1) menggunakan API Key aktif dari `fixprom.com -> Developer Tools`."
   - **NEVER** simulate, reconstruct, or generate 9-panel JSON storyboards, negative prompts, or Fixprom outputs from memory when server authentication fails or is absent.

## Interactive UX Rules (When Authorized)
- Present **one clear question at a time** as a clean clickable numbered list (never ask users to type manual codes).
- For Product Advertisement: require Product Photo (`IMAGE_B`), offer Model choice (Upload own photo `IMAGE_A` / AI Model Gallery / No model), and apply `OUTFIT_3_QUARTER_VIEW`.
- Present server-returned JSON outputs (`imageJson` and `videoJson`) cleanly without altering protected product/brand specifications.
"""

# Dedicated Gemini Chat (Web Keahlian / Gems) SKILL.md
# Flat root placement, kebab-case name, zero .json/.pyc, Mode A/B Fixprom Auth + Photo Upload + OUTFIT_3_QUARTER_VIEW
GEMINI_WEB_SKILL_MD = """---
name: flowstoryboard-pro
description: FlowStoryboard-Pro skill for Gemini Chat (Keahlian/Gems) connected to Fixprom Pro API (fxp_...). Supports Product Advertisement WITH Model photo upload (IMAGE_A) + Product photo upload (IMAGE_B) with OUTFIT_3_QUARTER_VIEW fusion, 8-model AI Gallery recommendations, 31 viral categories, 22 visual styles, 10s-60s duration, and ID/EN/NONE voiceover.
---

# FlowStoryboard-Pro — Gemini Chat Skill (Fixprom Authenticated)

## 1. Kebijakan Keamanan & Koneksi Fixprom (Fail-Closed)
1. **Server Auth Wajib:** Fixprom (`https://www.fixprom.com`) memerlukan API Key Creator Pro (`fxp_...`) yang terikat IP perangkat dari menu **Developer Tools**.
2. **DILARANG mengarang atau mensimulasikan 9-panel JSON Fixprom secara offline** tanpa respons asli dari server `https://www.fixprom.com/api/v1-tools`.
3. **Dua Mode Eksekusi:**
   - **Mode A — Sandbox / Lingkungan dengan Python + Internet (`fixprom_client.py`):**
     Jika lingkungan memiliki akses HTTPS keluar, minta API Key `fxp_...` (atau pakai env `FIXPROM_API_KEY`) lalu jalankan `fixprom_client.py` langsung ke server Fixprom. Jika server mengembalikan HTTP `401`, `402`, atau `403` (`AUTH_REQUIRED`, `IP_MISMATCH`, `SUBSCRIPTION_REQUIRED`), **STOP** dan minta user cek API Key di **Developer Tools**.
   - **Mode B — Gemini Chat Web (`Keahlian` / Gems) Tanpa Akses Internet Keluar:**
     Sandbox Gemini Web memblokir koneksi HTTPS keluar secara langsung.
     **Jangan langsung berhenti di awal!** Pandu user langkah demi langkah menggunakan `openapi-fixprom.txt` sebagai referensi skema (termasuk deteksi foto model & produk yang diunggah user di chat), lalu di akhir hasilkan:
     1. Perintah `python fixprom_client.py ...` siap-jalan dengan seluruh argumen produk/model/pengaturan, DAN
     2. Perintah `curl` + JSON payload lengkap ke `https://www.fixprom.com/api/v1-tools?action=generate_storyboard` dengan header `Authorization: Bearer fxp_<API_KEY_ANDA>`.

---

## 2. Deteksi Otomatis Upload Foto di Chat Gemini

User dapat langsung melampirkan foto di kotak chat Gemini (ikon 📎 / Tambah gambar):
- **`IMAGE_A` (Foto Model / Talent):** Foto wajah/penampilan model yang ingin tampil di iklan. *(Opsional — bisa diganti pilihan dari AI Model Gallery atau Tanpa Model)*.
- **`IMAGE_B` (Foto Produk):** Foto kemasan/item yang ingin diiklankan. *(Wajib untuk Product Advertisement)*.

**Aturan Deteksi:**
1. **Jika user melampirkan 2 foto sekaligus:** Analisis keduanya secara visual (deskripsikan detail wajah/outfit/warna/label secara akurat), lalu konfirmasi:
   > "Saya mendeteksi 2 foto: Foto 1 sebagai **IMAGE_A (Model)** dan Foto 2 sebagai **IMAGE_B (Produk)**. Sudah benar?"
2. **Jika user melampirkan 1 foto saja:** Analisis gambarnya dan tanya:
   > "Apakah foto ini **Foto Produk (`IMAGE_B`)** atau **Foto Model (`IMAGE_A`)**?"
   - Jika itu Foto Produk (`IMAGE_B`), lanjutkan menanyakan pilihan model (`Upload foto model sendiri` / `Pilih dari AI Model Gallery` / `Tanpa model`).
   - Jika itu Foto Model (`IMAGE_A`), minta user mengunggah **Foto Produk (`IMAGE_B`)** terlebih dahulu.
3. Simpan hasil pembacaan visual foto tersebut ke field `imageARef` (untuk model) dan `imageBRef` (untuk produk) saat menyusun perintah `fixprom_client.py` / `curl`.

---

## 3. Alur Interaktif (Utamakan Product Ad WITH Model)

Sajikan pilihan bernomor yang rapi agar user cukup membalas dengan klik/angka:

### Menu Utama
1. **Product Advertisement WITH Model *(Direkomendasikan)*** — Iklan produk 9 panel dengan model manusia + produk (`IMAGE_B` wajib + pilih/upload model `IMAGE_A` + aturan `OUTFIT_3_QUARTER_VIEW`).
2. **Product Advertisement WITHOUT Model** — Iklan produk 9 panel khusus showcase produk saja (tanpa presenter manusia, `includeModel: false`).
3. **Cinematic Storyboard (31 Kategori Viral)** — Film pendek, drama, edukasi, tutorial, atau ide viral realistis dari 31 kategori perilaku manusia.

---

### Alur Menu 1 — Product Advertisement WITH Model
1. **Kategori & Nama Produk:** Minta kategori (`1. Skincare & Beauty`, `2. F&B`, `3. Gadget & Tech`, `4. Fashion & Apparel`, `5. Parfum & Luxury`, `6. Software / SaaS`) serta Nama Produk & Fitur Utama.
2. **Upload Foto Produk (`IMAGE_B` — Wajib):** Minta user mengunggah foto produk di chat (jika belum diunggah). Catat bentuk, warna, label, dan proporsi kemasan ke `imageBRef`.
3. **Pilihan Model (`IMAGE_A`):** Berikan **3 pilihan jelas**:
   - **[1] Upload foto model sendiri (`custom_upload`)** — User lampirkan foto wajah/penampilan talent; catat ke `imageARef` / `modelDescription`.
   - **[2] Pilih dari AI Model Gallery (Rekomendasi Top 3)** — Tanya vibe brand singkat (misal: *natural eco, luxury, tech minimal, Gen-Z UGC*) lalu tampilkan **3 model terbaik** dari tabel AI Model Gallery di bawah (`f_01`–`f_05`, `m_01`–`m_03`) untuk dipilih user.
   - **[3] Tanpa model (`includeModel: false`)** — Fokus ke produk saja.
4. **Pengaturan Produksi dalam 1 Frame Ringkas** *(tanya sekaligus setelah Produk & Model terkunci)*:
   - **Gaya Visual (`01`–`22` atau deskripsi/gambar custom)**
   - **Durasi (`10s` / `15s` / `30s` / `60s`)**
   - **Aspect Ratio (`9:16` / `16:9` / `1:1`)**
   - **Voiceover (`ID` [Disarankan untuk iklan] / `EN` / `NONE`)**
   - **CTA Text Panel 9** (misal: *"Beli Sekarang"*, *"Coba Hari Ini"*)
5. **Eksekusi / Output Perintah Terotorisasi (`fixprom_client.py` + `curl`)** dengan seluruh parameter termasuk `includeModel`, `modelId`, `imageARef`, `imageBRef`, `productKeyFeatures`, dan `ctaText`.

---

### Alur Menu 2 — Product Advertisement WITHOUT Model
1. Pilih kategori produk + nama produk + wajib unggah foto produk (`IMAGE_B`).
2. Tanyakan Pengaturan Produksi dalam 1 Frame (`01`–`22`, durasi, rasio, voiceover, CTA).
3. Susun payload dengan `includeModel: false` dan `modelId: "none"`.

---

### Alur Menu 3 — Cinematic Storyboard (31 Kategori)
1. Tampilkan daftar **31 kategori** dari `openapi-fixprom.txt` untuk dipilih terlebih dahulu, lalu minta **Topik / Ide** (atau tawarkan `generate_viral_ideas` 1–5 ide).
2. Setelah Topik/Ide siap, tampilkan Pengaturan Produksi dalam 1 Frame (`01`–`22`, durasi, rasio, voiceover `ID`/`EN`/`NONE` beserta rekomendasi kategori).
3. Susun payload `generate_storyboard` dengan `projectType: "cinematic"`. **DILARANG** menyisipkan CTA jualan ke kategori non-iklan.

---

## 4. AI Model Gallery (8 Model Resmi Fixprom)

| ID | Nama & Persona | Gender | Usia | Ciri Visual | Cocok Untuk |
|---|---|---|---|---|---|
| `f_01` | Aira — Modern Urban Pro | Female | 24–28 | Kulit NC30, rambut hitam lurus sebahu | Skincare, fashion, tech accessories |
| `f_02` | Sari — Natural Beauty | Female | 20–25 | Kulit NC45, rambut hitam panjang bergelombang | Skincare natural, F&B, wellness |
| `f_03` | Mika — Gen-Z Creator | Female | 18–22 | Kulit NC20, bob pendek poni tipis cokelat tua | Beauty, TikTok affiliate, gadget |
| `f_04` | Rania — Luxury Host | Female | 28–35 | Kulit NC25, sanggul/ponytail hitam elegan | Luxury, parfum, fashion premium |
| `f_05` | Dewi — Eco & Wellness | Female | 25–32 | Kulit NC35, rambut kepang/ikal natural, freckles | Organic beauty, produk eco, herbal |
| `m_01` | Raka — Tech Professional | Male | 25–30 | Kulit NW30, undercut hitam pendek, rahang tegas | Tech gadget, grooming, SaaS |
| `m_02` | Faiz — Streetwear Creator | Male | 19–24 | Kulit NW40, curly fade cokelat tua, energik | Streetwear, sneakers, affiliate |
| `m_03` | Hendra — Premium Lifestyle | Male | 30–38 | Kulit NW25, side-part rapi, janggut terawat | Jam tangan mewah, skincare pria, finansial |

---

## 5. Aturan Fusion `OUTFIT_3_QUARTER_VIEW`

Ketika `includeModel: true`, server Fixprom mengunci aturan berikut ke semua panel yang menampilkan model:
- **Face Lock (`IMAGE_A`):** Wajah 100% pixel-perfect sesuai model (`IMAGE_A`) di seluruh 9 panel.
- **Product Lock (`IMAGE_B`):** Produk persis sesuai `IMAGE_B` (warna, bentuk, label, tekstur, proporsi).
- **Pose & Kualitas:** Sudut 3/4 view konsisten saat memegang/menggunakan produk, kejernihan ARRI Alexa 65 / 8K RAW cinematic still.

---

## 6. Template Perintah Mode B (Siap-Jalan)

**Python (`fixprom_client.py`):**
```bash
python fixprom_client.py storyboard \\
  --api-key fxp_<API_KEY_ANDA> \\
  --category-id product-story \\
  --project-type ad \\
  --product-category 1 \\
  --product-title "<NAMA_PRODUK>" \\
  --include-model true \\
  --model-id "<f_01..m_03 atau custom_upload atau none>" \\
  --image-a-ref "<deskripsi detail model IMAGE_A>" \\
  --image-b-ref "<deskripsi detail produk IMAGE_B>" \\
  --product-features "<fitur 1>,<fitur 2>" \\
  --cta-text "<CTA>" \\
  --visual-style-id 01_cinematic_realistic \\
  --duration 15s \\
  --aspect-ratio 9:16 \\
  --voiceover-language ID
```
"""

GEMINI_WEB_MD = """# FlowStoryboard Pro — Panduan Gemini Chat (`Keahlian` / Gems)

Paket folder ini **100% datar (flat)** dengan `SKILL.md` langsung di **tingkat pertama folder** dan **bebas file `.json` / `.pyc`** (hanya `.md`, `.txt`, `.py`), sehingga langsung lolos validasi upload di **Gemini Web (`gemini.google.com` -> Sesuaikan -> Keahlian / Upload keahlian)**.

## Fitur Utama
1. **Product Advertisement WITH Model (`IMAGE_A` + `IMAGE_B`):**
   - Lampirkan **Foto Produk (`IMAGE_B` — wajib)** dan **Foto Model (`IMAGE_A` — opsional)** langsung di chat Gemini.
   - Atau pilih dari **8 AI Model Gallery** (`f_01`–`f_05`, `m_01`–`m_03`) dengan rekomendasi Top 3 otomatis.
   - Penggabungan model & produk otomatis mengunci aturan **OUTFIT_3_QUARTER_VIEW**.
2. **Product Advertisement WITHOUT Model:** Iklan produk fokus pada kemasan & demo tanpa presenter.
3. **Cinematic Storyboard (31 Kategori Viral)** + 22 Gaya Visual + Durasi `10s`/`15s`/`30s`/`60s` + Voiceover `ID`/`EN`/`NONE`.

## Cara Autentikasi ke Server Fixprom
- Gemini Web sandbox memblokir koneksi HTTPS keluar secara langsung, sehingga setelah Anda menyelesaikan pilihan di chat, Gemini akan menyiapkan perintah `fixprom_client.py` dan `curl` yang siap dieksekusi memakai **API Key Fixprom Pro (`fxp_...`)** dari menu **Developer Tools**.
- **Dilarang** mengarang output 9-panel JSON Fixprom secara offline tanpa respons terotorisasi dari `https://www.fixprom.com/api/v1-tools`.
"""

FIXPROM_CLIENT_PY = '''#!/usr/bin/env python3
"""
Fixprom FlowStoryboard Pro — Authenticated Python Client (.py)
Compatible with Gemini Chat (Keahlian/Gems), Python 3.8+, zero external dependencies.
Supports Model+Product upload references (IMAGE_A / IMAGE_B), AI Model Gallery, and OUTFIT_3_QUARTER_VIEW.
Requires an active Fixprom Creator Pro API Key (fxp_...) from https://www.fixprom.com.
"""

import argparse
import json
import os
import sys
import urllib.error
import urllib.request

BASE_URL = "https://www.fixprom.com/api/v1-tools"


def resolve_api_key(cli_key: str | None) -> str:
    key = (cli_key or os.environ.get("FIXPROM_API_KEY") or "").strip()
    if not key or not key.startswith("fxp_"):
        print(
            json.dumps(
                {
                    "success": False,
                    "error": "AUTH_REQUIRED",
                    "message": (
                        "API Key Fixprom Pro (fxp_...) wajib diisi via --api-key atau env FIXPROM_API_KEY. "
                        "Buat API Key di https://www.fixprom.com -> Developer Tools."
                    ),
                },
                ensure_ascii=False,
                indent=2,
            )
        )
        sys.exit(1)
    return key


def call_fixprom(action: str, api_key: str, payload: dict | None = None, query_extra: str = "") -> dict:
    url = f"{BASE_URL}?action={action}{query_extra}"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    method = "POST" if payload is not None else "GET"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)

    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        raw_body = err.read().decode("utf-8", errors="replace")
        try:
            err_json = json.loads(raw_body)
        except Exception:
            err_json = {"success": False, "error": f"HTTP_{err.code}", "message": raw_body}
        print(json.dumps(err_json, ensure_ascii=False, indent=2))
        sys.exit(1)
    except urllib.error.URLError as err:
        print(
            json.dumps(
                {
                    "success": False,
                    "error": "NETWORK_BLOCKED_OR_UNREACHABLE",
                    "message": (
                        f"Tidak dapat menghubungi server Fixprom ({err.reason}). "
                        "Jika dijalankan di sandbox Gemini Web tanpa internet, jalankan perintah ini di terminal lokal Anda."
                    ),
                },
                ensure_ascii=False,
                indent=2,
            )
        )
        sys.exit(2)


def main() -> None:
    parser = argparse.ArgumentParser(description="Fixprom FlowStoryboard Pro Authenticated Client")
    sub = parser.add_subparsers(dest="command", required=True)

    for cmd in ("categories", "styles"):
        p = sub.add_parser(cmd)
        p.add_argument("--api-key", help="Fixprom Pro API Key (fxp_...)")

    p_models = sub.add_parser("models")
    p_models.add_argument("--api-key", help="Fixprom Pro API Key (fxp_...)")
    p_models.add_argument("--gender", default="", choices=["", "female", "male", "all"])

    p_rec = sub.add_parser("recommend-models")
    p_rec.add_argument("--api-key", help="Fixprom Pro API Key (fxp_...)")
    p_rec.add_argument("--product-category", required=True)
    p_rec.add_argument("--brand-vibe", default="")
    p_rec.add_argument("--gender", default="", choices=["", "female", "male", "any"])

    p_ideas = sub.add_parser("ideas")
    p_ideas.add_argument("--api-key", help="Fixprom Pro API Key (fxp_...)")
    p_ideas.add_argument("--topic", required=True)
    p_ideas.add_argument("--category", default="relatable-animated")
    p_ideas.add_argument("--count", type=int, default=3)
    p_ideas.add_argument("--tone", default="edukatif-santai")
    p_ideas.add_argument("--target-audience", default="Gen Z dan Milenial Indonesia")
    p_ideas.add_argument("--duration", default="30s")

    p_sb = sub.add_parser("storyboard")
    p_sb.add_argument("--api-key", help="Fixprom Pro API Key (fxp_...)")
    p_sb.add_argument("--payload", help="JSON string payload lengkap untuk generate_storyboard")
    p_sb.add_argument("--category-id", default="educational-facts")
    p_sb.add_argument("--idea-title", default="")
    p_sb.add_argument("--product-title", default="")
    p_sb.add_argument("--product-category", default="")
    p_sb.add_argument("--premise", default="")
    p_sb.add_argument("--project-type", choices=["ad", "cinematic"], default="cinematic")
    p_sb.add_argument("--duration", choices=["10s", "15s", "30s", "60s"], default="15s")
    p_sb.add_argument("--visual-style-id", default="01_cinematic_realistic")
    p_sb.add_argument("--aspect-ratio", choices=["16:9", "9:16", "1:1"], default="9:16")
    p_sb.add_argument("--voiceover-language", choices=["ID", "EN", "NONE"], default="ID")
    p_sb.add_argument("--characters", default="")
    p_sb.add_argument("--include-model", choices=["true", "false"], default="true")
    p_sb.add_argument("--model-id", default="")
    p_sb.add_argument("--model-description", default="")
    p_sb.add_argument("--image-a-ref", default="", help="Deskripsi foto model (IMAGE_A)")
    p_sb.add_argument("--image-b-ref", default="", help="Deskripsi foto produk (IMAGE_B)")
    p_sb.add_argument("--product-features", default="", help="Fitur produk dipisah koma")
    p_sb.add_argument("--cta-text", default="")

    args = parser.parse_args()
    api_key = resolve_api_key(args.api_key)

    if args.command == "categories":
        res = call_fixprom("list_categories", api_key)
    elif args.command == "styles":
        res = call_fixprom("list_visual_styles", api_key)
    elif args.command == "models":
        q = f"&gender={args.gender}" if args.gender else ""
        res = call_fixprom("list_models", api_key, query_extra=q)
    elif args.command == "recommend-models":
        res = call_fixprom(
            "recommend_models",
            api_key,
            {
                "productCategory": args.product_category,
                "brandVibe": args.brand_vibe,
                "genderPreference": args.gender,
            },
        )
    elif args.command == "ideas":
        res = call_fixprom(
            "generate_viral_ideas",
            api_key,
            {
                "topic": args.topic,
                "category": args.category,
                "count": max(1, min(5, args.count)),
                "tone": args.tone,
                "targetAudience": args.target_audience,
                "duration": args.duration,
            },
        )
    else:
        if args.payload:
            body = json.loads(args.payload)
        else:
            features = [f.strip() for f in args.product_features.split(",") if f.strip()] if args.product_features else []
            body = {
                "categoryId": args.category_id,
                "ideaTitle": args.idea_title,
                "productOrTitle": args.product_title,
                "productCategory": args.product_category,
                "premise": args.premise,
                "projectType": args.project_type,
                "duration": args.duration,
                "visualStyleId": args.visual_style_id,
                "aspectRatio": args.aspect_ratio,
                "voiceoverLanguage": args.voiceover_language,
                "characters": args.characters,
                "includeModel": args.include_model != "false",
                "modelId": args.model_id,
                "modelDescription": args.model_description,
                "imageARef": args.image_a_ref,
                "imageBRef": args.image_b_ref,
                "productKeyFeatures": features,
                "ctaText": args.cta_text,
            }
        res = call_fixprom("generate_storyboard", api_key, body)

    print(json.dumps(res, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
'''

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

readme_gemini = """# FlowStoryboard Pro — Panduan Gemini Chat (Keahlian / Gems)

Paket `FlowStoryboard_Pro-Gemini.zip` dikemas datar (`SKILL.md` di tingkat pertama folder, 100% bebas `.json` & `.pyc`) khusus untuk **Gemini Web (`gemini.google.com` -> Sesuaikan -> Keahlian / Upload keahlian)**.

1. Ekstrak `FlowStoryboard_Pro-Gemini.zip` ke satu folder (pastikan `SKILL.md` terlihat langsung di tingkat pertama folder).
2. Buka `gemini.google.com` -> **Sesuaikan** -> **Keahlian** -> **Upload keahlian**, lalu pilih folder atau semua 4 file (`SKILL.md`, `GEMINI.md`, `openapi-fixprom.txt`, `fixprom_client.py`).
3. Mulai chat dengan mengetik *"Mulai FlowStoryboard Pro"* atau langsung lampirkan Foto Produk (`IMAGE_B`) dan Foto Model (`IMAGE_A`).
"""

openapi_text = (PUBLIC / "fixprom-openapi.json").read_text(encoding="utf-8")


def write_zip(path: Path, files: dict[str, str]):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for arcname, content in files.items():
            zf.writestr(arcname, content.encode("utf-8"))
    print(f"Wrote {path.name}: {len(files)} entries, {path.stat().st_size} bytes")


def build_gemini_chat_zip():
    # Flat root layout ONLY: SKILL.md at level 1, zero .json, zero __pycache__
    write_zip(PUBLIC / "FlowStoryboard_Pro-Gemini.zip", {
        "SKILL.md": GEMINI_WEB_SKILL_MD,
        "GEMINI.md": GEMINI_WEB_MD,
        "openapi-fixprom.txt": openapi_text,
        "fixprom_client.py": FIXPROM_CLIENT_PY,
    })


def main():
    parser = argparse.ArgumentParser(description="Build Fixprom plugin ZIP packages")
    parser.add_argument("--all", action="store_true", help="Also rebuild universal/Claude bundles")
    args = parser.parse_args()

    build_gemini_chat_zip()

    if args.all:
        write_zip(PUBLIC / "FlowStoryboard_Pro.zip", {
            "plugin.json": json.dumps(plugin_json, indent=2, ensure_ascii=False),
            ".codex-plugin/plugin.json": json.dumps(plugin_json, indent=2, ensure_ascii=False),
            ".claude-plugin/plugin.json": json.dumps(claude_plugin_json, indent=2, ensure_ascii=False),
            ".mcp.json": json.dumps(mcp_json, indent=2, ensure_ascii=False),
            "GEMINI.md": GEMINI_WEB_MD,
            "openapi-fixprom.json": openapi_text,
            "skills/flowstoryboard-pro/SKILL.md": THIN_SKILL_MD,
            "README-CLAUDE.md": readme_claude,
            "README-GEMINI.md": readme_gemini,
        })


if __name__ == "__main__":
    main()
