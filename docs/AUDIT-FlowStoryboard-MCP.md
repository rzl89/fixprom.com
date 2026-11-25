# Audit: pemrosesan prompt storyboard dan voiceover pada MCP FlowStoryboard-Pro

Standar acuan: `SKILL.md` FlowStoryboard-Pro v0.2 (isi `FlowStoryboard_Pro.zip`) dibandingkan dengan logika runtime Fixprom (`api/generate.js`: `flowStoryboardAdPrompt` + `adJsonSchema`, repo rzl89/contentfinder).
Bukti: review kode, 40 tes validator otomatis (termasuk kasus voiceover salah), dan 12 tes end-to-end OAuth/MCP. Semua lulus (52/52).

## 1. Cakupan yang perlu diketahui
MCP ini tidak membuat storyboard dan tidak memanggil LLM. ChatGPT yang menulis Image JSON dan Video JSON. MCP memberi workflow resmi, template, penyusun negative prompt, penghitung timeline, dan validator deterministik. Audit ini menilai aturan yang ditegakkan MCP terhadap standar, dan selisih standar antara SKILL.md dan runtime Fixprom.

## 2. Selisih SKILL.md vs runtime Fixprom (sudah diverifikasi dari kode)
| # | Aspek | SKILL.md (standar plugin) | Runtime Fixprom (`api/generate.js`) | Dampak |
|---|---|---|---|---|
| 1 | Base negative prompt image dan video | ada | **identik** (dicocokkan string per string) | sesuai |
| 2 | Negatif spesifik gaya (10 gaya Q1) | wajib ditambahkan | **tidak ada** | artefak gaya tidak dicegah |
| 3 | Negatif bahasa voiceover (ID/EN) | wajib di video JSON | **tidak ada** | voiceover campur bahasa, aksen asing, subtitle otomatis tidak dicegah |
| 4 | `voiceover.language` (string literal) | wajib, nilai persis | **tidak ada field** | bahasa voiceover tidak terkunci di JSON |
| 5 | `voice_match_rule` | eksplisit: pria→suara pria, wanita→wanita, anak→anak, tanpa karakter→suara merek, jangan menciptakan suara anak | generik: "voice MUST match the on-screen character" | kecocokan gender/usia tidak operasional |
| 6 | Durasi | tetap 10.0s: 8 x 1.1s + 1.2s | `totalSec` bisa 5/10/15/30/60/90, tetapi slot panel dan jendela voiceover **hard-coded** (0.0-1.1s dst; 1.1-3.3s; 6.6-8.8s) | selain 10 detik, timeline tidak menjumlah ke total |
| 7 | `dialogue_for_cinematic` | ada aturan | **tidak ada** di skema | dialog sinematik pengguna tidak terjaga |
| 8 | Self-validation | 9 butir (termasuk bahasa, negatif, gender/usia) | 6 flag boolean | tidak memeriksa bahasa, negatif, kecocokan suara |
| 9 | Teks layar | 3-6 kata | contoh skema "3-5 words", ringkasan "<= 6 words" | tidak konsisten kecil |
| 10 | `model_target` di video JSON | tidak ada | ada | field tambahan di luar standar (validator MCP tidak melarang) |
| 11 | Lingkup keluaran | Plan Summary + 2 JSON + report | ditambah Character/World Bible dan N scenes | runtime lebih luas; MCP hanya memvalidasi 2 JSON |

Rekomendasi untuk runtime Fixprom: adopsi butir 2-8 dari SKILL.md ke `flowStoryboardAdPrompt`/`adJsonSchema`, dan turunkan slot waktu serta jendela voiceover dari `panel_durations` (logika yang sama dengan `src/flowstoryboard/timing.mjs`).

## 3. Voiceover: apa yang ditegakkan MCP
| Aturan | Sumber | Level | Cara memeriksa | Batas |
|---|---|---|---|---|
| Tepat 2 baris | SKILL.md | **FAIL** | struktur `lines` | |
| Jendela waktu: 1.1s-3.3s dan 6.6s-8.8s; pada durasi kustom turun dari panel 2-3 dan 7-8, atau jendela kustom dari pengguna | SKILL.md + permintaan Anda | **FAIL** | kecocokan string persis | jendela tidak selaras panel hanya peringatan |
| Bahasa sesuai Q3 (ID/EN), tanpa campuran | SKILL.md + pilihan Anda | **FAIL** | `voiceover.language` literal; kata fungsi ID/EN per baris | heuristik: kalimat tanpa kata fungsi lolos; nama merek lewat `allowed_terms`; aksen/pelafalan tidak terukur |
| Suara cocok dengan karakter (gender dan usia) | SKILL.md + pilihan Anda | **FAIL** | `voice_profile` yang dideklarasikan model dicocokkan dengan petunjuk gender/usia di `anchor_description` | hanya konsistensi teks; anchor tanpa gender/usia hanya peringatan; audio hasil generator tidak terverifikasi |
| Maks 15 kata total | SKILL.md | peringatan (FAIL bila `strict_word_limit=true`) | hitung kata | Anda tidak memilihnya sebagai ketat |
| 6-8 kata per baris | SKILL.md ("normally") | peringatan | hitung kata | |
| Kecepatan bicara > 3.2 kata/detik pada jendela | tambahan | peringatan | kata / lama jendela | |
| Cakupan sekitar 50% runtime | SKILL.md | tidak diperiksa | | tidak terukur dari teks |

## 4. Durasi panel kustom
Tool `flowstoryboard_build_timeline` menghitung slot per panel dan jendela voiceover dari 9 durasi buatan pengguna (0.5-10 detik per panel, 1 desimal, total 5-90 detik). `flowstoryboard_validate` menerima `panel_durations` dan `voiceover_windows` yang sama. Total di atas 15 detik memberi peringatan karena banyak generator membatasi panjang klip. Ini ekstensi MCP, bukan bagian SKILL.md, dan hanya dipakai bila pengguna memintanya.

## 5. Hasil uji
- Pasangan JSON benar lulus untuk 10 gaya x 2 bahasa. 17 mutasi struktur (anchor hilang, 8 panel, slot salah, style/rasio beda, negatif hilang, placeholder, dll.) semuanya terdeteksi.
- Kasus voiceover: satu baris, tiga baris, jendela tertukar, bahasa English saat ID, baris campuran, Indonesia saat EN, `voiceover.language` salah, nama merek lewat `allowed_terms`, gender tidak cocok, usia tidak cocok, usia berdekatan (peringatan), `voice_profile` tidak dikirim, suara merek saat ada karakter, suara karakter saat tanpa karakter, suara anak tanpa anak, produk "women's" tidak dianggap karakter.
- End-to-end: 401 + `WWW-Authenticate`, email/UUID/JWT palsu ditolak, plan tidak aktif 403, Fixprom mati 503, DCR + allowlist redirect, PKCE, kode sekali pakai, kode tidak memuat API key, refresh, pencabutan key memutus akses.

## 6. Keterbatasan
- Cek bahasa dan kecocokan suara bersifat leksikal dan bergantung pada isi `anchor_description`; MCP tidak mendengar audio.
- `voice_profile` dideklarasikan oleh model; MCP memeriksa konsistensinya, bukan kebenarannya.
- Pencabutan API key berlaku paling lama sebesar `VERIFY_CACHE_TTL_MS` (default 60 detik).
- Penolakan pemakaian ulang kode OAuth dan pembatas percobaan bersifat per-instance (serverless); PKCE dan masa berlaku kode 120 detik tetap melindungi.
- Allowlist redirect ChatGPT mengikuti dokumentasi OpenAI saat ini; tambahkan lewat `OAUTH_EXTRA_REDIRECTS` bila berubah.
