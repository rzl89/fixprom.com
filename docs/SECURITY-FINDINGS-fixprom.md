# Temuan keamanan di MCP dan OAuth Fixprom yang ada (rzl89/contentfinder)

Berdasarkan pembacaan `api/mcp.js`, `api/oauth.js`, dan `api/manage-apikey.js`. Belum diperbaiki di repo; MCP FlowStoryboard-Pro sengaja tidak mewarisi semua celah ini.

| # | Temuan | Lokasi | Risiko | Perbaikan |
|---|---|---|---|---|
| 1 | Bearer menerima **email akun** atau **UUID profil** tanpa rahasia | `api/mcp.js` `authenticateMcpRequest` | siapa pun yang tahu email pengguna Pro bisa memakai akses dan kreditnya | hapus jalur email/UUID; hanya `fxp_` |
| 2 | Bearer menerima `SUPABASE_SERVICE_ROLE_KEY` | `api/mcp.js` baris 207 | kunci admin beredar di konfigurasi klien/log | hapus jalur ini |
| 3 | Kode OAuth = base64url dari kredensial, dan `access_token` = kredensial itu sendiri | `api/oauth.js` | kredensial (key/email) tampil di URL, riwayat browser, log | terbitkan kode dan token acak/ditandatangani, bukan kredensial |
| 4 | `redirect_uri` tidak divalidasi; pendaftaran klien menerima redirect apa pun | `api/oauth.js` | pihak ketiga yang membuat tautan otorisasi menerima kode berisi kredensial korban | allowlist redirect + pencocokan persis |
| 5 | Metadata menyatakan PKCE S256, tetapi `code_verifier` tidak pernah diperiksa | `api/oauth.js` | kode yang dicuri bisa dipakai | wajibkan dan verifikasi PKCE |
| 6 | Form otorisasi menerima email/UUID sebagai "login" | `api/oauth.js` | pengambilalihan akun tanpa password | hanya API key |
| 7 | Fallback ke anon key bila service-role key tidak ada | `mcp.js`, `oauth.js`, `manage-apikey.js` | kegagalan konfigurasi diam-diam berjalan dengan hak berbeda | gagal tertutup |
| 8 | CORS `Access-Control-Allow-Origin: *` pada endpoint berkredensial | ketiga file | permukaan serangan dari origin tak terpercaya | batasi origin |
| 9 | Enum `category` di tool `generate_viral_ideas` memakai id yang berbeda dari `categories.ts` (mis. `stickman-animation` vs `stickman`) | `api/mcp.js` | belum diverifikasi apakah ada pemetaan di `v1-tools.js` | sinkronkan atau petakan |

Positif: API key dihasilkan di `manage-apikey.js` khusus Pro, disimpan sebagai hash SHA-256, dan hanya ditampilkan sekali.
Implementasi referensi yang aman ada di `src/oauth.mjs` dan `src/auth.mjs`, dan endpoint verifikasi di `fixprom-patch/api/verify-apikey.js`.
