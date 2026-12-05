# Fixprom — Unified Warm Editorial Studio Design System (`DESIGN.md`)

## 1. Visual World Thesis
Fixprom menolak klise template AI gelap-neon (*AI slop*: latar hitam pekat dengan kabut *blur* bercahaya, teks gradien pelangi/emas, *eyebrow pill* berkedip, kotak-di-dalam-kotak berlapis, serta emoji sebagai pengganti ikon).

Sebagai gantinya, Fixprom mengadopsi bahasa desain terpadu **Warm Editorial Production House** dari halaman publik hingga seluruh 8 menu ruang kerja Studio:
- **Kanvas Kertas Studio Terpadu (`#F6F4EE` Paper & `#FFFFFF` Sheet)**: Seluruh halaman publik (`Landing`, `Pricing`, `Login`, `Signup`, `Help`, `Privacy`) maupun ruang kerja kreator (`Content Idea Studio`, `Prompt Production Desk`, `AI Creative Tools`, `Trend Radar`, `Proyek Saya`, `BYOK Video Connect`, `Developer Tools`, `Gemini Runner`, `Pengaturan Model AI`) berdiri di atas kertas studio hangat (`#F6F4EE`), kartu lembaran putih bersih (`#FFFFFF`), garis rambut arsitektural `1px` (`#DDD6C9`), tinta karbon pekat (`#141413`), dan aksen terakota sinema (`#B85D14`).
- **Light Editorial Sidebar (`#EFECE3`)**: Navigasi samping terintegrasi mulus ala meja redaksi modern (Notion / Linear Light / Anthropic Console), dengan item aktif berlapis putih bersih (`#FFFFFF`) di atas bingkai `1px` (`#DDD6C9`).
- **Identitas Vektor Storyboard Frame `F` (`<FixpromLogo />`)**: Seluruh tampilan logo di aplikasi menggunakan komponen SVG vektor murni (`src/components/ui/fixprom-logo.tsx`) sehingga tajam di semua kepadatan piksel dan bebas dari *stale image cache* browser/CDN.

---

## 2. Typography & Hierarchy
- **Display Voice (`--font-display`)**: `"Bricolage Grotesque Variable"` — karakter editorial humanis-grotesk yang tegas untuk judul utama (`H1`–`H3`), `letter-spacing: -0.025em` s/d `-0.032em`, `text-wrap: balance`, **tanpa teks gradien**.
- **UI & Editorial Body (`--font-sans`)**: `"Geist Variable"` — keterbacaan tinggi pada kontrol antarmuka padat maupun paragraf penjelas (`60–72ch`), `font-variant-numeric: tabular-nums` wajib pada harga, saldo kredit, skor, dan durasi.
- **Technical & Timecode (`--font-mono`)**: `"JetBrains Mono Variable"` — **eksklusif** untuk blok JSON (`CODE BLOCK 1/2`), cap waktu (`00:00.0s`), ID referensi (`REF_CHARACTER_01`), dan kunci API. Dilarang digunakan sebagai hiasan label pemasaran.
- **Mobile Input Floor**: Seluruh `<input>`, `<textarea>`, dan `<select>` menggunakan minimal `16px` (`text-base`) pada layar `< 640px` (`sm:text-sm` pada desktop) untuk mencegah *auto-zoom* paksa di iOS Safari.

---

## 3. Color & Surface Tokens

| Token | Hex | Peran |
|---|---|---|
| `--paper-bg` | `#F6F4EE` | Kanvas utama kertas produksi hangat (Publik & Studio) |
| `--sidebar-bg` | `#EFECE3` | Permukaan Light Editorial Sidebar |
| `--paper-surface` | `#FFFFFF` | Lembar kartu / panggung storyboard & item navigasi aktif |
| `--paper-subtle` | `#ECE8DE` | Permukaan sekunder / tab grup / blok kode |
| `--paper-border` | `#DDD6C9` | Garis pemisah presisi `1px` (elevasi tunggal tanpa *glow*) |
| `--ink-primary` | `#141413` | Teks utama & tombol aksi utama Carbon Ink (kontras >15:1) |
| `--ink-secondary` | `#57534E` | Teks deskripsi sekunder (kontras ≥7.1:1) |
| `--ink-muted` | `#78716C` | Metadata pendukung (kontras ≥4.6:1) |
| `--accent-cinema` | `#B85D14` | Aksen terakota sinema (indikator aktif, sorotan fungsional, CTA sekunder) |

---

## 4. Motion & Interaction Grammar (Emil Kowalski)
- **Kurva Kustom**:
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (semua interaksi masuk/keluar & umpan balik tombol, `140ms–200ms`).
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` (perpindahan tab/elemen di layar).
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` (laci navigasi mobile).
- **Aturan Ketat**:
  - **Dilarang `transition-all`**: Selalu sebutkan properti spesifik (`transform`, `background-color`, `border-color`, `color`, `opacity`).
  - **Respons Tekan (`:active`)**: Setiap tombol wajib memiliki `active:scale-[0.97]`.
  - **Tanpa `scale(0)`**: Modal dan popover masuk dari `scale(0.96)` + `opacity: 0`.
  - **Ikon Konsisten**: Seluruh ikon UI menggunakan `lucide-react` dengan ketebalan garis seragam (`strokeWidth={1.75}`–`2`), menggantikan emoji dekoratif di tombol dan judul.
