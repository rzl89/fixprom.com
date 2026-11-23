# Panduan Lengkap: Integrasi Skill & Plugin Fixprom untuk ChatGPT, Claude Desktop, Cursor & Agen AI

Dokumen ini menjelaskan cara menggunakan mesin kreatif **Fixprom** (Generator Ide Viral & Storyboard 9-Panel Sinematik) langsung di berbagai model AI termasuk **ChatGPT (OpenAI)**, **Claude Desktop (Anthropic)**, **Cursor**, dan framework agen AI lainnya.

---

## 🚀 Ringkasan Komponen yang Tersedia

| Komponen | Lokasi / URL | Fungsi Utama |
|---|---|---|
| **Public API Gateway** | `https://fixprom.com/api/v1-tools` | Endpoint serverless untuk eksekusi tool |
| **OpenAPI 3.1 Spec** | `https://fixprom.com/fixprom-openapi.json` | Skema untuk ChatGPT Actions (Custom GPT) |
| **MCP Server (Node.js)** | `mcp-server/index.mjs` | Server Model Context Protocol untuk Claude Desktop & Cursor |
| **Monetisasi & Paywall** | Supabase `profiles` & `https://fixprom.com/#/pricing` | Validasi status langganan Pro / saldo kredit |

---

## 1. 🤖 Integrasi ke ChatGPT (Custom GPT)

Anda dapat membuat **Custom GPT** resmi Fixprom di platform ChatGPT (OpenAI) yang bisa digunakan oleh Anda sendiri maupun dibagikan ke publik.

### Langkah-langkah Pembuatan:
1. Buka [chatgpt.com/gpts/editor](https://chatgpt.com/gpts/editor) (GPT Builder).
2. Di tab **Configure**, isi metadata:
   - **Name**: `Fixprom — AI Viral Content & Storyboard Engine`
   - **Description**: `Asisten sutradara AI untuk menyusun ide video viral TikTok/Reels/Shorts dan storyboard 9-panel siap produksi dengan prompt gambar & video sinematik.`
   - **Profile Picture**: Upload logo Fixprom.
3. Di kolom **Instructions**, tempelkan teks berikut:

```markdown
You are Fixprom AI — an elite short-form video strategist and cinematic storyboard director.
Your mission is to help creators, brands, and filmmakers generate high-retention concepts and production-ready 9-panel storyboard packages.

CRITICAL WORKFLOW:
1. When the user asks for video ideas, always check if they have a specific topic or category. You can use the action `listCategoriesOrStyles` with action="list_categories" to show them available categories (POV Sejarah, Animasi Stickman, Komedi Satir, Horor, dsb).
2. Call `executeFixpromAction` with action="generate_viral_ideas" to generate 3-5 retention-engineered concepts.
   - Every concept must feature a 0-3 second Hook starting mid-action (no rhetorical questions), a clear escalating conflict, and a strong visual style recommendation.
3. When the user selects an idea or wants a storyboard:
   - Call `executeFixpromAction` with action="generate_storyboard".
   - You can inspect styles with action="list_visual_styles" (Ultra Photorealistic, Studio Ghibli, 3D Cartoon, Claymation, Neon Music Video, etc).
   - Produce a full 9-panel storyboard with exact English imagePrompt, videoPrompt (Veo/Kling/Luma), spoken dialogue, and voiceover timing.
4. Tone & Style: Confident, creative, grounded, and anti-slop. Avoid generic clichés.
```

4. Di bagian **Actions**, klik tombol **"Create new action"**.
5. Klik **"Import from URL"** dan masukkan:
   ```
   https://fixprom.com/fixprom-openapi.json
   ```
   *(Atau salin isi file `c:/Users/Acer/contentfinder/public/fixprom-openapi.json` langsung ke kolom Schema).*
6. **Authentication**:
   - Jika ingin membatasi untuk pengguna Pro Fixprom: Pilih **API Key** -> **Bearer Token**.
   - Pengguna memasukkan email akun Fixprom Pro atau API Key mereka saat pertama kali memanggil action.
7. Klik **Save / Publish** (bisa dipilih *Only me*, *Anyone with a link*, atau *Public*).

---

## 2. ⚡ Integrasi ke Claude Desktop via MCP (Model Context Protocol)

Claude Desktop mendukung protokol resmi MCP. Anda bisa langsung menghubungkan Fixprom ke Claude Desktop di komputer Anda.

### Cara Pasang di Claude Desktop:
1. Buka file konfigurasi Claude Desktop di Windows:
   `%APPDATA%\Claude\claude_desktop_config.json`
   *(Atau `C:\Users\Acer\AppData\Roaming\Claude\claude_desktop_config.json`)*
2. Tambahkan konfigurasi `fixprom` ke dalam bagian `mcpServers`:

```json
{
  "mcpServers": {
    "fixprom": {
      "command": "node",
      "args": ["c:/Users/Acer/contentfinder/mcp-server/index.mjs"],
      "env": {
        "FIXPROM_BASE_URL": "https://fixprom.com/api/v1-tools",
        "FIXPROM_API_KEY": "EMAIL_ATAU_TOKEN_PRO_ANDA",
        "OPENAI_API_KEY": ""
      }
    }
  }
}
```

3. Restart aplikasi Claude Desktop.
4. Di chat Claude Desktop, icon palu/tools 🔨 Fixprom akan muncul otomatis dengan 4 fungsi:
   - `fixprom_list_categories`
   - `fixprom_list_visual_styles`
   - `fixprom_generate_ideas`
   - `fixprom_generate_storyboard`

---

## 3. 💻 Integrasi ke Cursor / Windsurf / VS Code Roo

Untuk pengembang yang bekerja dengan Cursor atau editor AI:
1. Buka **Cursor Settings** -> **Features** -> **MCP**.
2. Klik **Add New MCP Server**:
   - **Name**: `fixprom`
   - **Type**: `command`
   - **Command**: `node c:/Users/Acer/contentfinder/mcp-server/index.mjs`
3. Agen Cursor sekarang memiliki kapabilitas native untuk merancang naskah, alur scene, dan prompt video AI untuk proyek Anda.

---

## 4. 💰 Model Monetisasi & Paywall Publik

Skill/Plugin ini sudah dilengkapi sistem proteksi monetisasi otomatis:

1. **Pengguna Free / Demo**:
   - Diberikan respon edukatif atau kuota terbatas.
   - Saat kuota habis, gateway mengembalikan HTTP status `402 Payment Required` dengan tautan checkout Fixprom: `https://fixprom.com/#/pricing`.
2. **Pengguna Creator Pro**:
   - Menggunakan email terdaftar atau API Key yang diaktifkan melalui **Admin Panel Fixprom** (`/#/mstr-ype9-91ek`).
   - Setiap pemanggilan `generate_viral_ideas` memotong 1 kredit.
   - Setiap pemanggilan `generate_storyboard` memotong 2 kredit.
3. **Pengguna BYOK (Bring Your Own Key)**:
   - Pengguna dapat menyertakan `OPENAI_API_KEY` milik mereka sendiri jika ingin eksekusi mandiri tanpa batas.

---

## 5. 🧪 Uji Coba Langsung Endpoint API

Anda dapat menguji endpoint publik menggunakan perintah cURL atau PowerShell:

```bash
# 1. Cek Kategori
curl "https://fixprom.com/api/v1-tools?action=list_categories"

# 2. Cek Gaya Visual
curl "https://fixprom.com/api/v1-tools?action=list_visual_styles"

# 3. Generate Ide Konten
curl -X POST "https://fixprom.com/api/v1-tools" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer afrizalfirdaus277@gmail.com" \
  -d '{
    "action": "generate_viral_ideas",
    "topic": "Rahasia kuliner malam legendaris",
    "category": "pov-experience",
    "count": 2
  }'
```
