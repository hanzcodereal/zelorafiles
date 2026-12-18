<div align="center">

<img src="public/logo.svg" alt="Logo ZeloraFiles" width="112" height="112">

# ZeloraFiles

**Hosting file sementara yang rapi dan cepat.**
Unggah file, bagikan tautannya, dan biarkan terhapus sendiri saat waktunya habis.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Framework](https://img.shields.io/badge/Framework-Hono-e36002)](https://hono.dev)
[![Storage](https://img.shields.io/badge/Storage-Supabase-3ecf8e?logo=supabase&logoColor=white)](https://supabase.com)
[![Deploy](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com)

Dibuat oleh **Hanz Dev Official** · [Telegram](https://t.me/hanzdevoffc) · [Dukung via Saweria](https://saweria.co/hanzreally)

</div>

---

## Daftar isi

- [Fitur](#fitur)
- [Tampilan dan halaman](#tampilan-dan-halaman)
- [Struktur proyek](#struktur-proyek)
- [Menyambungkan Supabase](#menyambungkan-supabase)
- [Menjalankan lokal](#menjalankan-lokal)
- [Deploy ke Vercel](#deploy-ke-vercel)
- [Endpoint](#endpoint)
- [Panel admin](#panel-admin)
- [Keamanan](#keamanan)
- [Lisensi](#lisensi)

---

## Fitur

- Unggah dengan drag and drop atau pilih file, maksimal **50 MB**
- Progres unggah asli dari byte yang terkirim, bukan animasi palsu
- Tahap jelas: Preparing, Uploading, Processing, Completed
- Masa aktif 1 jam, 2 jam, 3 jam, 24 jam, atau permanen
- Tidak ada tombol hapus untuk publik, file hanya hilang karena kedaluwarsa
- Pembersihan otomatis lewat Vercel Cron, ditambah pengecekan saat file diakses
- Tautan unduhan `/f/:id.ext` disajikan dari domain sendiri, URL Supabase tidak terlihat
- Desain bergaya iOS dengan font iOS Semibold dan mode terang dan gelap otomatis
- Halaman 404 dan halaman developer
- Panel `/admin` dengan login untuk melihat dan menghapus file lebih awal

## Tampilan dan halaman

| Alamat | Isi |
|--------|-----|
| `/` | Unggah file, cara kerja, FAQ |
| `/developer` | Profil developer, Telegram, dan tombol dukungan |
| `/f/:id` | Unduh file, atau halaman 404 dan 410 |
| `/admin` | Login dan dashboard admin |
| alamat lain | Halaman 404 |

## Struktur proyek

```
.
├── api/index.js              Entry serverless Vercel
├── src/
│   ├── app.js                Routing Hono dan file statis
│   ├── lib/
│   │   ├── supabase.js       Klien Supabase dan helper
│   │   ├── admin.js          Login admin dan cookie sesi
│   │   ├── icons.js          Ikon SVG untuk halaman server
│   │   └── page.js           Kerangka HTML bersama
│   └── routes/
│       ├── upload.js         POST /upload
│       ├── file.js           GET /f/:id dan /f/:id/info
│       ├── cron.js           GET /cron/cleanup
│       ├── admin.js          Login, dashboard, hapus
│       └── pages.js          Halaman developer dan 404
├── public/                   HTML, CSS, JS, font, logo, foto developer
├── supabase/setup.sql        Tabel, bucket, dan policy sekali jalan
├── admin.json                Username dan password admin
└── vercel.json
```

---

## Menyambungkan Supabase

### 1. Buat tabel dan bucket

1. Buka [dashboard Supabase](https://supabase.com/dashboard) dan pilih project kamu.
2. Buka **SQL Editor** lalu **New query**.
3. Salin seluruh isi `supabase/setup.sql`, tempel, lalu klik **Run**.

Script ini membuat tabel `files` dengan RLS aktif tanpa policy publik, dan bucket **privat** `zelorafiles` (batas 50 MB). Semua akses lewat server memakai secret key. Jika sebelumnya kamu menjalankan versi lama, script ini juga menghapus policy anon lama.

### 2. Variabel lingkungan

| Variabel | Wajib | Fungsi |
|----------|:-----:|--------|
| `SUPABASE_URL` | Ya | URL project, contoh `https://xxxx.supabase.co` |
| `SUPABASE_SECRET_KEY` | Ya | Secret key dari **Project Settings → API Keys** |
| `CRON_SECRET` | Ya | Token untuk `/cron/cleanup` |

Jangan menaruh secret key di kode atau repo. Isi hanya lewat Vercel atau file `.env` lokal (sudah masuk `.gitignore`).

Membuat `CRON_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Menjalankan lokal

```bash
npm install
```

Buat file `.env` berisi tiga variabel di atas, lalu:

```bash
npm i -g vercel
vercel dev
```

Buka **http://localhost:3000**.

## Deploy ke Vercel

```bash
npm i -g vercel
vercel link
vercel env add SUPABASE_URL
vercel env add SUPABASE_SECRET_KEY
vercel env add CRON_SECRET
vercel --prod
```

Bila memakai GitHub, impor repo di Vercel lalu isi variabel di **Settings → Environment Variables**.

`vercel.json` sudah menjadwalkan pembersihan harian pukul 00:00 UTC ke `/cron/cleanup`.

Catatan: fungsi serverless Vercel membatasi ukuran request sekitar 4,5 MB, jadi unggahan di atas itu ditolak dengan pesan ukuran terlalu besar meskipun batas aplikasi 50 MB.

---

## Endpoint

| Method | Alamat | Fungsi |
|--------|--------|--------|
| `POST` | `/upload` | Unggah file, `multipart/form-data` dengan field `file` dan `hours` |
| `GET` | `/f/:id` atau `/f/:id.ext` | Unduh file, atau halaman 404 dan 410 |
| `GET` | `/f/:id/info` | Metadata file dalam JSON |
| `GET` | `/cron/cleanup` | Hapus file kedaluwarsa, butuh `Authorization: Bearer <CRON_SECRET>` |
| `GET` | `/developer` | Halaman developer |
| `GET` | `/admin` | Login atau dashboard |
| `POST` | `/admin/login` | Masuk admin |
| `POST` | `/admin/logout` | Keluar admin |
| `POST` | `/admin/delete/:id` | Hapus file, butuh sesi admin |

Nilai `hours` yang diterima: `1`, `2`, `3`, `24`, atau `0` untuk permanen.

Contoh respons `POST /upload`:

```json
{
  "ok": true,
  "id": "aB3xQ9zL2k",
  "filename": "contoh.pdf",
  "size": 123456,
  "expiresAt": 1893456000000,
  "permanent": false,
  "url": "/f/aB3xQ9zL2k.pdf"
}
```

## Panel admin

1. Ubah `username` dan `password` di `admin.json` sebelum deploy. Nilai bawaan hanya contoh.
2. Masuk lewat `/admin`. Sesi disimpan di cookie bertanda tangan selama 12 jam.
3. Dashboard menampilkan semua file dan tombol hapus per baris.

`admin.json` berisi password teks biasa. Jika repo kamu publik, jangan commit password asli.

## Keamanan

- Tidak ada penghapusan publik, hanya kedaluwarsa atau admin
- Nama file dibersihkan dan path traversal ditolak
- Ekstensi eksekusi diblokir: `.exe`, `.bat`, `.cmd`, `.sh`, `.ps1`, `.vbs`, `.com`, `.scr`, `.msi`
- ID file divalidasi dengan `^[a-zA-Z0-9]{6,20}$`
- `/cron/cleanup` ditolak tanpa token yang benar
- Batas 50 MB dicek di browser dan di server
- Secret key Supabase hanya dibaca dari variabel lingkungan server, bucket privat dan tanpa policy anon
- File HTML, SVG, XML, dan JS selalu diunduh (bukan dibuka inline) dengan header `nosniff`

## Lisensi

MIT, lihat [LICENSE](./LICENSE). Panduan desain mengikuti skill unslop oleh Damir Sokolovsky (CC BY 4.0).
