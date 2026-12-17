# KopKita - Sistem Informasi Koperasi Simpan Pinjam

Aplikasi web untuk operasional KSP Sejahtera Utama: panel pengurus dan portal anggota untuk mengelola keanggotaan, simpanan, pinjaman, angsuran, kas, dan laporan.

> Prototipe pembelajaran (tugas Pemrograman Web II), bukan sistem keuangan siap produksi. Data demo berjalan lokal di `localStorage`; mode server menyimpan state di SQLite/Turso.

## Fitur

### Panel Pengurus (Admin)

- **Dashboard** - KPI kas/simpanan/pinjaman/anggota dari data riil, grafik arus kas dan portofolio, banner verifikasi anggota, antrean pinjaman, mutasi terakhir.
- **Data Master Anggota** - direktori, filter status, pencarian nama/NIK/email, verifikasi Terima/Tolak dengan alasan, modal detail + edit, aktif/nonaktifkan.
- **Simpanan** - setoran pokok/wajib/sukarela, penarikan dengan guard saldo, rekap saldo per anggota, riwayat.
- **Pinjaman** - pengajuan + simulasi angsuran, alur Diajukan -> Disurvei -> Disetujui -> Dicairkan, jadwal angsuran otomatis, denda keterlambatan, pembayaran per cicilan, pelunasan dipercepat.
- **Laporan & Kas** - buku kas dengan filter periode/jenis/pencarian, rekap masuk/keluar, tunggakan + aging, pengingat WhatsApp (`wa.me`), ekspor CSV, cetak.
- **Pengaturan** - identitas koperasi, parameter produk simpan pinjam, ubah kata sandi, backup/restore JSON, reset data, audit log.

### Portal Anggota

- Kartu anggota digital, saldo simpanan, sisa plafon, pinjaman berjalan, jadwal angsuran, riwayat transaksi, pengajuan pinjaman.

### Umum

- Login peran (pengurus/anggota) dengan kata sandi ter-hash (PBKDF2-SHA256) dan registrasi anggota dengan verifikasi pengurus.
- Validasi formulir inline (`aria-invalid`, `aria-describedby`, `role="alert"`), wajib-isi ditandai.
- Aksesibilitas: skip link, focus trap modal, navigasi keyboard tab, label eksplisit, kontras AA.
- Tema terang/gelap, responsif desktop/tablet/mobile, mode cetak, `prefers-reduced-motion`.
- Guard sesi: halaman admin menolak anggota, portal tidak menampilkan data anggota lain.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Antarmuka | HTML5 semantik, CSS3 design system, JavaScript ES modules |
| Grafik | SVG native (`assets/js/charts.js`), tanpa library |
| Build/dev | Vite 8 |
| Data demo lokal | `localStorage` |
| Database server | SQLite (`node:sqlite`) atau Turso/libSQL |
| Uji | Node.js + jsdom (`tests/`) |

## Menjalankan lokal

```bash
npm install
npm run server   # http://localhost:5174, membutuhkan .env
npm run build    # hasil di dist/
npm test         # uji logika domain + render halaman
```

Salin `.env.example` menjadi `.env`, lalu isi `BOOTSTRAP_ADMIN_EMAIL` dan
`BOOTSTRAP_ADMIN_PASSWORD` dengan akun pribadi (minimal 12 karakter). Untuk
SQLite lokal, variabel `TURSO_*` tidak diperlukan. Jangan commit `.env`. Server
membuat akun admin awal saat database belum mempunyai admin. Akun admin tidak
mempunyai kredensial bawaan di source code.

`npm run dev` menjalankan Vite untuk pengembangan antarmuka. Untuk login dan
persistensi SQLite lokal, buka server di `http://localhost:5174`.

## Struktur Proyek

```
.
├── index.html               # Login & registrasi
├── 404.html                 # Fallback
├── pages/
│   ├── dashboard.html
│   ├── data-master.html
│   ├── simpanan.html
│   ├── pinjaman.html
│   ├── laporan.html
│   ├── pengaturan.html
│   ├── portal-anggota.html
│   └── form.html            # Redirect kompatibilitas ke pinjaman.html
├── assets/
│   ├── css/style.css        # Design system + komponen
│   ├── img/logo-kopkita.svg
│   └── js/
│       ├── data.js          # State, domain logic, validasi, kriptografi sandi
│       ├── ui.js            # Ikon, modal, toast, shell, tabel
│       ├── charts.js        # Grafik SVG
│       ├── runner.js        # Bootstrap halaman (store -> guard -> shell -> render)
│       ├── app.js           # Entry login
│       └── pages/           # Modul per halaman
├── tests/
│   ├── domain.test.mjs      # Uji logika bisnis
│   ├── pages.test.mjs       # Uji render halaman di jsdom
│   └── api.test.mjs         # Uji API SQLite dan bootstrap admin
├── docs/
│   ├── perancangan.md       # Dokumen perancangan awal
│   └── gap-analysis.md      # Audit bug & matriks fitur
├── vite.config.ts
└── package.json
```

## Catatan Keamanan

Akun admin awal dibentuk dari environment variables dan kata sandi tidak disimpan
di source code. Namun, API state pada prototipe ini belum menerapkan otorisasi
per-peran; seluruh aplikasi hanya untuk data demonstrasi. Jangan menyimpan data
anggota atau transaksi nyata dan jangan gunakan sebagai sistem keuangan produksi.

Dibuat untuk tugas mata kuliah **Pemrograman Web II**.

---

## Mode Server + Database (Opsional)

Aplikasi mendukung SQLite lokal untuk pengembangan dan Turso/libSQL (SQLite-compatible)
untuk deployment serverless. Jangan masukkan data pribadi/keuangan nyata: aplikasi
ini masih berupa prototipe pembelajaran dan API belum memiliki otorisasi per peran
yang layak untuk produksi.

### SQLite lokal

```bash
npm run server
# → http://localhost:5174
```

Server ini (nol dependensi, murni modul bawaan Node 22.5+):

- menyajikan seluruh aplikasi dari `http://localhost:5174`;
- menyimpan state ke `data/kopkita.db` (SQLite) dan mencerminkannya ke tabel
  relasional `members`, `accounts`, `transactions`, `loans`, `installments`,
  `deposits`, `audit`;
- memverifikasi login lewat `POST /api/auth/login` (PBKDF2, format identik klien);
- menyediakan API baca: `/api/health`, `/api/state`, `/api/members`,
  `/api/transactions`, `/api/summary`, `/api/auth/me`.

Klien mendeteksi server secara otomatis: saat dibuka via `http://localhost:5174`,
state diambil dari SQLite saat boot dan perubahan didorong ke server (debounce
600 ms). SQLite lokal tidak digunakan sebagai penyimpanan Vercel karena filesystem
serverless tidak persisten.

### Deploy ke Vercel + Turso

1. Buat database SQLite-compatible di [Turso](https://turso.tech/) dan buat
   database auth token. Jangan commit token ke Git.
2. Push repository ini ke GitHub, lalu impor repo
   `Mamaw1706/PEMOGRAMAN-WEB-II-SIKOPIN-` di Vercel. Framework preset: **Vite**;
   Build Command `npm run build`; Output Directory `dist`.
3. Di **Project → Settings → Environment Variables**, tambahkan:
   - `TURSO_DATABASE_URL` — URL database dari Turso.
   - `TURSO_AUTH_TOKEN` — token database Turso.
   - `BOOTSTRAP_ADMIN_EMAIL` — email admin awal.
   - `BOOTSTRAP_ADMIN_PASSWORD` — kata sandi admin acak, minimal 12 karakter.
   - `BOOTSTRAP_ADMIN_NAME` — nama admin yang ditampilkan.
   Isi untuk Production (dan Preview jika diperlukan), lalu redeploy.
4. Buka URL deployment. Kunjungan pertama mengisi basis data dengan data seed
   demonstrasi dan membuat akun admin dari environment variables. Login memakai
   email dan kata sandi yang Anda set di Vercel.
5. Untuk domain, buka **Project → Settings → Domains**, tambahkan
   `luqmanulfikri.my.id` dan `www.luqmanulfikri.my.id`, lalu ikuti nilai DNS yang
   ditampilkan Vercel. Atur record di panel registrar domain. Nameserver berbeda
   antar registrar dan tidak perlu diganti bila hanya memakai A/CNAME dari Vercel.

Vercel dan Turso memerlukan akun yang Anda kendalikan. Saya tidak dapat
mendaftarkan domain, membuat token database, atau mengubah DNS tanpa akses ke
akun-akun tersebut. Jangan kirim password atau token melalui chat.
