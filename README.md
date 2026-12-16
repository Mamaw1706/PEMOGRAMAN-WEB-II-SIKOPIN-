# KopKita — Sistem Informasi Koperasi Simpan Pinjam

KopKita adalah aplikasi web untuk membantu operasional KSP Sejahtera Utama. Aplikasi ini menyediakan dashboard pengurus dan portal anggota untuk mengelola data keanggotaan, simpanan, pinjaman, angsuran, serta ringkasan keuangan.

![Frontend](https://img.shields.io/badge/Frontend-HTML%20%2F%20CSS%20%2F%20JavaScript-2563EB)
![Build tool](https://img.shields.io/badge/Build-Vite-646CFF)
![Data](https://img.shields.io/badge/Data-localStorage-4B5563)

---

## Fitur

- **Dashboard operasional** — ringkasan kas, aktivitas terbaru, status pinjaman, dan pengingat angsuran.
- **Data anggota** — lihat dan cari anggota, daftarkan anggota baru, serta setujui atau tolak pendaftaran.
- **Manajemen simpanan** — pantau simpanan pokok, wajib, dan sukarela.
- **Pengajuan pinjaman** — buat pengajuan dan lihat simulasi angsuran.
- **Angsuran dan riwayat pinjaman** — pantau tagihan jatuh tempo dan transaksi pembayaran.
- **Laporan keuangan** — lihat ringkasan transaksi dan mutasi kas.
- **Portal anggota** — akses ringkasan profil, simpanan, pinjaman, dan transaksi anggota.
- **Antarmuka responsif** — navigasi dan halaman disesuaikan untuk layar desktop maupun perangkat seluler.

---

## Teknologi

| Bagian | Teknologi |
|---|---|
| Antarmuka utama | HTML5, CSS3, JavaScript ES modules |
| Grafik | Canvas/SVG melalui modul grafik proyek |
| Development server dan build | Vite |
| Penyimpanan data demo | `localStorage` browser |
| Sumber antarmuka tambahan | React, TypeScript, Tailwind CSS |

---

## Menjalankan Secara Lokal

### Prasyarat

- Node.js dan npm
- Browser modern

### Instalasi

```bash
git clone https://github.com/Mamaw1706/PEMOGRAMAN-WEB-II-SIKOPIN-.git
cd PEMOGRAMAN-WEB-II-SIKOPIN-
npm ci
npm run dev
```

Buka alamat lokal yang ditampilkan Vite di terminal (biasanya `http://localhost:5173`).

### Perintah lain

```bash
npm run build    # Membuat hasil build ke folder dist/
npm run preview  # Menjalankan preview hasil build
npm run lint     # Memeriksa TypeScript
```

---

## Struktur Proyek

```text
.
├── index.html                 # Halaman masuk aplikasi
├── pages/                     # Dashboard, data anggota, formulir, laporan, portal
├── assets/
│   ├── css/                   # Gaya antarmuka
│   ├── img/                   # Logo dan aset gambar
│   └── js/                    # Interaksi, data demo, dan grafik
├── src/                       # Implementasi antarmuka React dan TypeScript
├── docs/
│   └── perancangan.md         # Dokumen perancangan dan alur sistem
├── package.json
└── vite.config.ts
```

Perintah `npm run dev` menjalankan aplikasi multi-halaman HTML di `index.html` dan `pages/`. Kode React/TypeScript di `src/` merupakan implementasi tambahan yang belum menjadi bagian dari alur halaman tersebut.

---

## Catatan Data Demo

Proyek ini merupakan prototipe pembelajaran, bukan sistem keuangan siap produksi. Data awal dan perubahan aplikasi disimpan di browser menggunakan `localStorage`; data tidak tersinkron ke server atau antarperangkat. Alur seperti autentikasi, pengingat WhatsApp, dan pelaporan belum terhubung ke layanan backend eksternal. Hindari memasukkan data pribadi atau transaksi nyata.

Detail perancangan tersedia di [docs/perancangan.md](docs/perancangan.md).

---

Dibuat untuk tugas mata kuliah **Pemrograman Web II**.
