# Fixprom — Editorial Split-Mode Design System (`DESIGN.md`)

## 1. Visual World Thesis
Fixprom menolak klise template AI gelap-neon (*AI slop*: latar hitam pekat dengan kabut *blur* bercahaya, teks gradien pelangi/emas, *eyebrow pill* berkedip, kotak-di-dalam-kotak berlapis, serta emoji sebagai pengganti ikon).

Sebagai gantinya, Fixprom mengadopsi bahasa desain **Editorial Production House & Cinema Darkroom (Split-Mode)**:
- **Wajah Publik (`Persuade` & `Read` — Landing Page, Pricing, Auth, Help)**: Tampil terang, tegas, dan berwibawa layaknya **Lembar Naskah Produksi & Majalah Film Modern** di atas kertas studio hangat (`#F6F4EE`), tinta karbon pekat (`#141413`), garis rambut arsitektural `1px` (`#DDD6C9`), dan aksen terakota sinema (`#B85D14`).
- **Ruang Kerja Kreator (`Operate` — App Shell, Sidebar, Idea Studio, Production Desk, AI Tools, Trend Radar)**: Tampil dalam **Matte Cinema Darkroom** (`#0C0C0E` permukaan karbon redup, `#131316` panel elevasi tunggal tanpa *glow* dekoratif, `#09090B` kolom input) agar mata kreator fokus penuh mengevaluasi warna foto referensi, gambar *contact sheet*, dan detail naskah berjam-jam tanpa silau.

---

## 2. Typography & Hierarchy
- **Display Voice (`--font-display`)**: `"Bricolage Grotesque Variable"` — karakter editorial humanis-grotesk yang tegas untuk judul utama (`H1`–`H3`), `letter-spacing: -0.025em` s/d `-0.032em`, `text-wrap: balance`, **tanpa teks gradien**.
- **UI & Editorial Body (`--font-sans`)**: `"Geist Variable"` — keterbacaan tinggi pada kontrol antarmuka padat maupun paragraf penjelas (`60–72ch`), `font-variant-numeric: tabular-nums` wajib pada harga, saldo kredit, skor, dan durasi.
- **Technical & Timecode (`--font-mono`)**: `"JetBrains Mono Variable"` — **eksklusif** untuk blok JSON (`CODE BLOCK 1/2`), cap waktu (`00:00.0s`), ID referensi (`REF_CHARACTER_01`), dan kunci API. Dilarang digunakan sebagai hiasan label pemasaran.
- **Mobile Input Floor**: Seluruh `<input>`, `<textarea>`, dan `<select>` menggunakan minimal `16px` (`text-base`) pada layar `< 640px` (`sm:text-sm` pada desktop) untuk mencegah *auto-zoom* paksa di iOS Safari.

---

## 3. Color & Surface Tokens

### A. Editorial Light (`Persuade` / `Read`)
| Token | Hex | Peran |
|---|---|---|
| `--paper-bg` | `#F6F4EE` | Kanvas utama kertas produksi hangat |
| `--paper-surface` | `#FFFFFF` | Lembar kartu / panggung storyboard utama |
| `--paper-subtle` | `#ECE8DE` | Permukaan sekunder / tab grup |
| `--paper-border` | `#DDD6C9` | Garis pemisah presisi `1px` |
| `--ink-primary` | `#141413` | Teks utama & tombol aksi utama (kontras >15:1) |
| `--ink-secondary` | `#57534E` | Teks deskripsi sekunder (kontras ≥7.1:1) |
| `--ink-muted` | `#78716C` | Metadata pendukung (kontras ≥4.6:1) |
| `--accent-cinema` | `#B85D14` | Aksen terakota-emas sinema (tautan aktif & sorotan fungsional) |

### B. Matte Cinema Darkroom (`Operate`)
| Token | Hex | Peran |
|---|---|---|
| `--color-obsidian` | `#0C0C0E` | Latar ruang kerja utama |
| `--color-card` | `#131316` | Panel tunggal (elevasi dideklarasikan sekali via `1px` border `rgba(255,255,255,0.08)`) |
| `--color-card-alt` | `#18181C` | Baris/elemen interaktif di atas panel |
| `--color-field` | `#09090B` | Kolom input & editor kode |
| `--studio-amber` | `#E59A23` | Tombol aksi utama ruang kerja (teks `#111110`) |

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
