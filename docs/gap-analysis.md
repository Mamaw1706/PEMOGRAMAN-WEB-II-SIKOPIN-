# Gap Analysis & Rencana Redesign - KopKita (SI Koperasi Simpan Pinjam)

Dokumen ini adalah hasil audit menyeluruh atas repo `PEMOGRAMAN-WEB-II-SIKOPIN-`
(commit `dfc5775`) sebelum redesign. Mencakup: temuan bug, matriks fitur yang
wajib ada di admin panel SI KSP, dan keputusan prioritas.

---

## 1. Ringkasan Audit Kode Sebelumnya

### 1.1 Arsitektur

| Aspek | Temuan |
|---|---|
| Halaman admin | 5 halaman HTML multi-page (`index.html` + `pages/*.html`) |
| Data | `localStorage` (`kopkita_ksp_state_v2`), seed dari `assets/js/data.js` |
| Kode mati | Folder `src/` berisi 20 file React/TSX yang **tidak pernah di-mount** (tidak ada `<div id="root">` di `index.html`) |
| Dependensi | React, Tailwind, lucide, express, dotenv, motion, @google/genai - semuanya tidak dipakai alur halaman utama |
| Build | `npm ci` gagal karena `package-lock.json` tidak di-commit |
| Grafik | Canvas custom (`charts.js`) dengan data arus kas hardcoded, tidak terhubung state |

### 1.2 Bug Fungsional (terverifikasi dari kode)

| # | Bug | Lokasi | Dampak |
|---|---|---|---|
| 1 | Password login tidak diverifikasi; kredensial admin di-prefill di HTML | `index.html:142,155`, `app.js:368-426` | Siapa pun bisa masuk admin dengan password apa saja (min 4 karakter) |
| 2 | Tidak ada session/route guard | semua halaman | Halaman dashboard/portal dapat dibuka langsung via URL tanpa login |
| 3 | NIK, email, dan nomor telepon tidak dicek duplikatnya saat registrasi | `data.js:347` | Data ganda masuk ke daftar anggota |
| 4 | Nomor anggota dibuat random 4 digit | `data.js:349` | Peluang tabrakan tinggi, tidak berurutan |
| 5 | Angsuran dapat melebihi sisa pinjaman; sisa diklem ke 0 | `data.js:435` | Kelebihan bayar hilang tanpa peringatan |
| 6 | Tidak ada penarikan simpanan sama sekali | `data.js` | Hanya setoran; saldo tidak pernah berkurang |
| 7 | Tidak ada guard saldo saat pencairan pinjaman | `data.js:437-439` | Kas bisa minus secara diam-diam |
| 8 | Jadwal angsuran tidak pernah dibuat; tidak ada pembayaran per cicilan | `data.js` | Pinjaman hanya berstatus; tidak ada ledger cicilan |
| 9 | Tanggal disimpan sebagai string terformat (`15 Sep 2025`) | `data.js:139` | Tidak bisa diurutkan/difilter per periode |
| 10 | Listener menumpuk saat halaman di-render ulang | `app.js:501-706` | Pencarian/tab dipasang berulang setiap transaksi baru |
| 11 | Modal tanpa focus trap & tanpa kembalikan fokus | `app.js:47-88` | A11y rusak; Tab bisa keluar dialog |
| 12 | Jika user tidak ditemukan, portal diam-diam menampilkan anggota aktif pertama | `app.js:1174-1177` | Kebocoran data: pengguna melihat data milik orang lain |
| 13 | Pengingat WA hanya toast palsu ("berhasil dikirim") | `app.js:1158-1161` | Tidak ada pesan terkirim; menyesatkan |
| 14 | Tombol "Masuk Dashboard Pengurus" tanpa autentikasi | `index.html:31` | Bypass login |
| 15 | Angka statistik login hardcoded di HTML (`6/4/2`) | `index.html:72-82` | Flash angka salah sebelum JS berjalan |
| 16 | Form registrasi tanpa field password | `index.html:165-201` | Akun hasil registrasi tidak punya kredensial |
| 17 | Tab tanpa `role="tabpanel"`, `aria-selected`, relasi `aria-controls` | semua tab | Tidak terbaca screen reader |
| 18 | Error form tidak terhubung ke input (`aria-describedby`, `aria-invalid`) | semua form | Error tidak diumumkan ke AT |
| 19 | Tidak ada konfirmasi untuk aksi destruktif (Tolak anggota, hapus) | `app.js:571-580` | Salah klik = data hilang |
| 20 | Tidak ada tombol logout yang benar-benar menghapus session | sidebar | Session tetap ada |
| 21 | Simpanan pokok tidak konsisten: seed Rp500.000, anggota baru Rp250.000 | `data.js:32,364` | Aturan bisnis kontradiktif |
| 22 | Tidak ada halaman 404 / fallback |
| 23 | Tidak ada dark mode, tidak ada `prefers-reduced-motion`, tidak ada skip link |
| 24 | Grafik tidak redraw saat sidebar terbuka/resize selain `window.onresize` yang ditimpa | `app.js:700` |
| 25 | Antrean pinjaman "Cairkan" mencari anggota berdasarkan `memberNo` | `data.js:480` | Gagal jika nomor anggota berubah/duplikat |

### 1.3 Catatan Keamanan

Seluruh aplikasi adalah demo front-end murni. Data, kredensial, dan saldo hidup di
`localStorage` browser sehingga **tidak layak produksi**. Perbaikan autentikasi di
redesign ini memakai PBKDF2 (`crypto.subtle`) hanya untuk mendemonstrasikan pola
yang benar, bukan untuk menjamin keamanan nyata. Untuk produksi, pindahkan
autentikasi dan ledger ke backend.

---

## 2. Matriks Fitur - Admin Panel SI Koperasi Simpan Pinjam

Legenda status: `ADA` = sudah ada dan berfungsi, `PARSIAL` = ada tapi tidak lengkap,
`TIDAK` = belum ada. Prioritas: `W` = wajib, `P` = penting, `N` = nice-to-have.

### 2.1 Master Data

| # | Modul | Fitur | Prio | Sebelum | Keputusan |
|---|---|---|---|---|---|
| 1 | Anggota | CRUD anggota (tambah, lihat, edit, nonaktifkan) | W | PARSIAL | IMPLEMENTASI (edit + nonaktif) |
| 2 | Anggota | Verifikasi pendaftaran (terima/tolak + alasan) | W | ADA | Perbaiki + konfirmasi |
| 3 | Anggota | Validasi unik NIK/email/telepon | W | TIDAK | IMPLEMENTASI |
| 4 | Anggota | Kartu anggota digital + nomor anggota berurutan | P | PARSIAL | IMPLEMENTASI |
| 5 | Anggota | Riwayat simpanan & pinjaman per anggota | W | TIDAK | IMPLEMENTASI (modal detail) |
| 6 | Produk | Master produk simpanan (pokok, wajib, sukarela) | W | TIDAK (hardcoded) | IMPLEMENTASI (pengaturan) |
| 7 | Produk | Master produk pinjaman (plafon, bunga, tenor, denda) | W | TIDAK (hardcoded) | IMPLEMENTASI (pengaturan) |
| 8 | Pengguna | Manajemen user & role (admin/kasir/pengurus/anggota) | W | TIDAK | PARSIAL: role admin & anggota; kredensial tersimpan |
| 9 | Cabang | Multi-cabang/unit | N | TIDAK | DITUNDA (tidak diperlukan tugas) |

### 2.2 Transaksi Inti

| # | Modul | Fitur | Prio | Sebelum | Keputusan |
|---|---|---|---|---|---|
| 10 | Simpanan | Setoran pokok/wajib/sukarela | W | ADA | Perbaiki |
| 11 | Simpanan | Penarikan (dengan guard saldo) | W | TIDAK | IMPLEMENTASI |
| 12 | Simpanan | Rekap saldo per anggota & total | W | ADA | Perbaiki |
| 13 | Pinjaman | Pengajuan + simulasi angsuran | W | ADA | Perbaiki (bunga dari pengaturan) |
| 14 | Pinjaman | Alur persetujuan (diajukan → survey → disetujui → cair) | W | PARSIAL | IMPLEMENTASI |
| 15 | Pinjaman | Jadwal angsuran otomatis (pokok + bunga flat) | W | TIDAK | IMPLEMENTASI |
| 16 | Pinjaman | Bayar angsuran per jadwal | W | TIDAK | IMPLEMENTASI |
| 17 | Pinjaman | Denda keterlambatan | P | TIDAK | IMPLEMENTASI |
| 18 | Pinjaman | Pelunasan dipercepat | P | TIDAK | IMPLEMENTASI |
| 19 | Kas | Buku kas masuk/keluar dengan saldo berjalan | W | PARSIAL | IMPLEMENTASI |
| 20 | Kas | Saldo awal sebagai transaksi tercatat | W | TIDAK | IMPLEMENTASI |
| 21 | Kas | Guard saldo kas (tidak boleh minus) | W | TIDAK | IMPLEMENTASI |
| 22 | Akuntansi | Jurnal umum / buku besar double-entry | W | TIDAK | DITUNDA: aplikasi memakai buku kas + rekap, bukan akuntansi penuh |
| 23 | Akuntansi | Neraca & Laba Rugi & SHU | P | TIDAK | DITUNDA (butuh jurnal double-entry) |

### 2.3 Laporan & Operasional

| # | Modul | Fitur | Prio | Sebelum | Keputusan |
|---|---|---|---|---|---|
| 24 | Laporan | Filter periode | W | TIDAK | IMPLEMENTASI |
| 25 | Laporan | Rekap simpanan, pinjaman, kas | W | PARSIAL | IMPLEMENTASI |
| 26 | Laporan | Daftar tunggakan + aging | W | PARSIAL | IMPLEMENTASI |
| 27 | Laporan | Export CSV | P | TIDAK | IMPLEMENTASI |
| 28 | Laporan | Cetak / print-friendly | P | PARSIAL | Perbaiki |
| 29 | Penagihan | Pengingat WA | P | PALSUTOKEN (toast palsu) | IMPLEMENTASI: template + buka `wa.me` |
| 30 | Audit | Audit log aksi admin | W | TIDAK | IMPLEMENTASI |
| 31 | Backup | Export/import data JSON | W | TIDAK | IMPLEMENTASI |
| 32 | Backup | Reset data demo | P | TIDAK | IMPLEMENTASI |
| 33 | Pengaturan | Identitas koperasi | W | TIDAK | IMPLEMENTASI |
| 34 | Pengaturan | Suku bunga, denda, simpanan wajib | W | TIDAK | IMPLEMENTASI |
| 35 | Notifikasi | Badge antrean & jatuh tempo | P | PARSIAL | Perbaiki |
| 36 | Global | Pencarian global fungsional | P | PARSIAL | Perbaiki |
| 37 | Global | Dark mode | N | TIDAK | IMPLEMENTASI |
| 38 | Global | 404 fallback | N | TIDAK | IMPLEMENTASI |

### 2.4 Portal Anggota

| # | Fitur | Prio | Sebelum | Keputusan |
|---|---|---|---|---|
| 39 | Login anggota dengan kredensial | W | PARSIAL | IMPLEMENTASI |
| 40 | Ringkasan simpanan & plafon milik sendiri | W | ADA | Perbaiki guard identitas |
| 41 | Riwayat transaksi pribadi | W | ADA | Perbaiki |
| 42 | Riwayat pinjaman & jadwal angsuran sendiri | P | TIDAK | IMPLEMENTASI |
| 43 | Ajukan pinjaman dari portal | P | PARSIAL (link ke form admin) | IMPLEMENTASI (prefill) |

---

## 3. Keputusan Desain (Redesign)

**Design read:** Admin panel sistem keuangan koperasi untuk pengurus/kasir dan
anggota, dengan bahasa "trust-first, padat data, tenang", mengarah ke design system
institusional bergaya Fluent/Carbon dengan aksen navy merek.

- **Dials:** DESIGN_VARIANCE 3 (dashboard, bukan landing), MOTION_INTENSITY 3
  (micro-feedback saja), VISUAL_DENSITY 7 (cockpit data).
- **Palet:** navy `#004287` sebagai satu-satunya aksen; hijau/amber/merah hanya
  semantik status. Netral slate dingin.
- **Tipografi:** Plus Jakarta Sans (UI) + tabular-nums untuk seluruh nominal.
- **Bentuk:** satu skala radius (6/10/14), satu sistem shadow bertinta.
- **Prinsip:** tanpa emoji dekoratif, tanpa gradient AI-slop, kontras AA,
  `prefers-reduced-motion` dihormati, tema terang & gelap.

---

## 4. Struktur Halaman Setelah Redesign

```
index.html                 Login Admin/Anggota + pendaftaran calon anggota (dengan password)
pages/dashboard.html       KPI riil, grafik dari state, antrean verifikasi, pinjaman, mutasi
pages/data-master.html     Direktori anggota, detail, edit, verifikasi, nonaktifkan
pages/simpanan.html        Setor/tarik simpanan, rekap per anggota
pages/pinjaman.html        Pengajuan, persetujuan, pencairan, jadwal, bayar angsuran, lunas
pages/laporan.html         Buku kas, rekap, tunggakan, filter periode, CSV, cetak, WA
pages/pengaturan.html      Identitas koperasi, produk, backup/restore, audit log, reset
pages/portal-anggota.html  Portal anggota (guard: hanya milik sendiri)
pages/form.html            Redirect kompatibilitas → pinjaman.html
```

`src/` React yang mati, `tsconfig.json`, `metadata.json`, `.env.example` dihapus.
