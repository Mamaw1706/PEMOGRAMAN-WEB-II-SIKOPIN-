# DOKUMEN PERANCANGAN SISTEM INFORMASI (MILESTONE 1)
## KopKita — Sistem Manajemen Koperasi Simpan Pinjam (KSP Sejahtera Utama)

---

### Identitas Dokumen & Proyek
| Atribut | Keterangan |
|---|---|
| **Nama Aplikasi** | **KopKita** — Sistem Informasi Manajemen Koperasi Simpan Pinjam |
| **Entitas / Topik** | Keuangan & Koperasi Simpan Pinjam (**KSP Sejahtera Utama**) |
| **Pengurus / Admin Utama** | Muhammad Luqmanul Fikri, S.E. (Kepala Operasional) |
| **Jenis Aplikasi** | Web Application (HTML5 Semantik, CSS3 Design System, Modular JavaScript) |
| **Versi Dokumen** | 2.0.0 (Milestone 1 & Implementasi Struktur Proyek Terstandar) |
| **Referensi Prototype** | Wireframe Google Stitch & Design System Figma *(lihat bagian 3 & 4)* |

---

## 1. Deskripsi Sistem & Kesesuaian Topik (Dashboard Finance & Koperasi)

### 1.1 Latar Belakang Masalah
Koperasi Simpan Pinjam (**KSP Sejahtera Utama**) memerlukan sistem digital terpusat yang mampu menangani dua kebutuhan kritikal di bidang keuangan:
1. **Kecepatan & Akurasi Operasional Pengurus (Admin/Kasir):** Pencatatan transaksi kas masuk/keluar, pemantauan likuiditas melalui grafik arus kas, pengecekan tunggakan angsuran, penerbitan kuitansi digital, serta verifikasi penerimaan/penolakan calon anggota baru.
2. **Transparansi Bagi Anggota:** Anggota dapat login untuk melihat kartu anggota digital, rincian simpanan (Pokok, Wajib, Sukarela), sisa plafon pinjaman, serta simulasi angsuran sebelum mengajukan pembiayaan.

### 1.2 Tujuan Utama
- Menyediakan **Dashboard Finance** yang kaya akan visualisasi grafik (arus kas 6 bulan, komposisi portofolio simpanan/pinjaman, tren kolektibilitas).
- Mengelola **Data Master Anggota** secara dinamis (menampilkan daftar anggota aktual beserta mekanisme **Terima / Tolak** pendaftar baru berstatus *Menunggu Verifikasi*).
- Menyediakan **Halaman Formulir Terpadu** dengan validasi input ketat dan kalkulator simulasi bunga/angsuran secara *real-time*.

---

## 2. Struktur Folder Proyek & Peta Struktur Menu

### 2.1 Struktur Direktori Proyek
Sesuai standar pengorganisasian kode repository Git untuk pengumpulan tugas:

```text
kopkita-koperasi/
├── docs/
│   └── perancangan.md          # Dokumentasi Milestone 1 (Struktur Menu, User Flow, Wireframe, Design System)
├── assets/
│   ├── css/
│   │   └── style.css           # Design System CSS Variables, Layout Responsif, Komponen Semantik
│   ├── js/
│   │   ├── data.js             # Seed Data Anggota (6 anggota aktual), Transaksi, Pinjaman & State Manager
│   │   ├── charts.js           # Modul Grafik Interaktif Canvas/SVG (Arus Kas, Donut Portofolio, Tren)
│   │   └── app.js              # Logika Interaktivitas UI (Sidebar Toggle, Modal, Validasi, CRUD & Verifikasi)
│   └── img/
│       └── logo-kopkita.svg    # Logo resmi vektor KopKita (KSP Sejahtera Utama)
├── pages/
│   ├── dashboard.html          # Dashboard Finance & Operasional Pengurus (Grafik, KPI, Antrean Verifikasi)
│   ├── data-master.html        # Manajemen Data Master Anggota, Simpanan & Verifikasi Calon Anggota
│   ├── form.html               # Formulir Pengajuan Pinjaman (+ Simulasi), Pendaftaran Anggota & Transaksi Kas
│   ├── laporan.html            # Laporan Keuangan, Buku Kas Umum, Angsuran Jatuh Tempo & Pengingat WhatsApp
│   └── portal-anggota.html     # Portal Mandiri Anggota Aktif (Kartu Digital, Simpanan & Riwayat Kuitansi)
└── index.html                  # Halaman Utama / Login Admin & Anggota + Tab Pendaftaran Calon Anggota Baru
```

### 2.2 Kelengkapan Struktur Menu & Hak Akses
Berikut pemetaan lengkap menu navigasi aplikasi berdasarkan peran pengguna (*Role-Based Access Control*):

```text
[1] HALAMAN UTAMA / LOGIN (index.html)
 ├── Tab A: Login Cepat (1-Klik Admin & Anggota Terdaftar)
 ├── Tab B: Login Manual (Email & Kata Sandi + Validasi)
 └── Tab C: Daftar Calon Anggota Baru (Public Self-Registration)

[2] MENU PENGURUS / ADMIN (Muhammad Luqmanul Fikri, S.E.)
 ├── 2.1 Dashboard Keuangan & Operasional (pages/dashboard.html)
 │    ├── Kartu Metrik KPI (Total Kas, Simpanan, Pinjaman Aktif, Jumlah Anggota Aktual)
 │    ├── Banner Verifikasi Calon Anggota (Terima / Tolak 1-Klik)
 │    ├── Grafik Interaktif Arus Kas Bulanan (Kas Masuk vs Kas Keluar)
 │    ├── Grafik Donut Komposisi Dana & Portofolio Pinjaman
 │    ├── Antrean Persetujuan Pinjaman & Pencairan
 │    └── Mutasi Transaksi Terkini + Aksi Cetak Kuitansi
 │
 ├── 2.2 Data Master Anggota & Simpanan (pages/data-master.html)
 │    ├── Ringkasan Total Anggota Aktif & Menunggu Verifikasi
 │    ├── Filter Status (Semua / Aktif / Menunggu Verifikasi) & Pencarian Nama/NIK
 │    ├── Tabel Master Anggota (Natan, Bimo, Salman, Ardiyansah, Bagus, Mamat, dst.)
 │    ├── Modal Rincian Profil & Verifikasi KYC (Tombol Terima / Tolak)
 │    └── Modal Tambah Anggota Baru oleh Admin
 │
 ├── 2.3 Pusat Formulir & Simulasi (pages/form.html)
 │    ├── Tab 1: Form Pengajuan Pinjaman + Kalkulator Simulasi Angsuran Real-Time
 │    ├── Tab 2: Form Pendaftaran Anggota Baru (Validasi NIK 16 Digit & Kontak)
 │    └── Tab 3: Form Input Transaksi Kas Cepat (Setoran Simpanan / Bayar Angsuran)
 │
 └── 2.4 Laporan Keuangan & Penagihan (pages/laporan.html)
      ├── Grafik Tren Kolektibilitas & Pertumbuhan Simpanan
      ├── Buku Kas Umum & Neraca Ringkas KSP
      ├── Daftar Tagihan Angsuran Jatuh Tempo + Modal Pengingat WhatsApp Otomatis
      └── Arsip Kuitansi Resmi (Siap Cetak / Print PDF)

[3] MENU PORTAL ANGGOTA AKTIF (pages/portal-anggota.html)
 ├── Kartu Anggota Digital (No. Anggota, Kategori, Skor Kredit)
 ├── Ringkasan Pribadi (Simpanan Pokok, Wajib, Sukarela, Sisa Plafon)
 ├── Riwayat Transaksi Pribadi & Unduh Kuitansi
 └── Pintasan Ajukan Pinjaman Baru
```

---

## 3. User Flow & Wireframe (Konsep Google Stitch)

> **Catatan Referensi Google Stitch:** Wireframe di bawah merupakan dokumentasi struktur tata letak antarmuka yang dirancang mengikuti pola grid *Google Stitch* (12-column responsive layout, desktop sidebar + topbar, mobile off-canvas drawer).

### 3.1 User Flow Utama Sistem

#### A. Alur Autentikasi & Pendaftaran Calon Anggota
```text
[Buka index.html]
   │
   ├──(Pilih Tab Login Admin)──► [Validasi Kredensial] ──► [Masuk ke pages/dashboard.html]
   │
   ├──(Pilih Tab Login Anggota)
   │     ├── Jika Status == "Aktif" ──────────────────────► [Masuk ke pages/portal-anggota.html]
   │     └── Jika Status == "Menunggu Verifikasi" ────────► [Tampil Modal Status Menunggu Persetujuan Admin]
   │
   └──(Pilih Tab Daftar Calon Anggota)
         ├── [Isi Nama, NIK 16 Digit, WA, Email, Kategori]
         ├── [Validasi JS: Cek Format & Kelengkapan]
         └── [Submit] ──► [Tersimpan di localStorage dengan Status "Menunggu Verifikasi"]
                              │
                              ▼
                  [Muncul Notifikasi di Dashboard Admin & Data Master]
                              │
                   ┌──────────┴──────────┐
                   ▼                     ▼
          [Admin Klik "Terima"]   [Admin Klik "Tolak"]
                   │                     │
                   ▼                     ▼
       [Status jadi "Aktif" +       [Dihapus dari daftar /
        Bisa Login Portal]           Ditolak dengan konfirmasi]
```

#### B. Alur Operasional Keuangan & Transaksi
```text
[Admin di pages/dashboard.html atau pages/form.html]
   │
   ├──► [Klik "+ Transaksi Baru"] ──► [Modal Form Transaksi] ──► [Validasi Nominal > 0]
   │                                                                   │
   │                                                                   ▼
   │                                           [Update Saldo Kas, Grafik & Riwayat]
   │                                                                   │
   │                                                                   ▼
   │                                                 [Terbit Kuitansi Digital Siap Cetak]
   │
   └──► [Cek Tagihan Menunggak di pages/laporan.html] ──► [Klik "Kirim WA"] ──► [Modal Pesan Terformat]
```

### 3.2 Wireframe Tata Letak (Low-Fidelity Layout Blueprint)

#### Wireframe 1: Halaman Utama / Login (`index.html`)
```text
+-------------------------------------------------------------------------+
| [Logo KopKita] KSP Sejahtera Utama            [Portal Keuangan Digital] |
+------------------------------------+------------------------------------+
|  PANEL KIRI (Branding & Ringkasan) |  PANEL KANAN (Kartu Autentikasi)   |
|                                    |  +------------------------------+  |
|  "Kelola Koperasi Lebih Modern,    |  | [Login Cepat][Manual][Daftar]|  |
|   Transparan & Akuntabel"          |  +------------------------------+  |
|                                    |  |                              |  |
|  +------------------------------+  |  |  Akun Pengurus (Admin):      |  |
|  | [✓] Verifikasi Anggota KYC   |  |  |  [Muhammad Luqmanul Fikri]   |  |
|  | [✓] Grafik Arus Kas Real-Time|  |  |                              |  |
|  | [✓] Kuitansi Digital & WA    |  |  |  Anggota Terdaftar (6):      |  |
|  +------------------------------+  |  |  [Natan - Aktif]             |  |
|                                    |  |  [Bimo - Aktif]              |  |
|  Statistik Aktual Koperasi:        |  |  [Salman - Aktif]            |  |
|  [ 6 Total ] [ 4 Aktif ] [ 2 Antre]|  |  [Ardiyansah - Aktif]        |  |
|                                    |  |  [Bagus - Menunggu Verif]    |  |
|                                    |  |  [Mamat - Menunggu Verif]    |  |
|                                    |  +------------------------------+  |
+------------------------------------+------------------------------------+
```

#### Wireframe 2: Dashboard Finance & Operasional (`pages/dashboard.html`)
```text
+-----------------+-------------------------------------------------------+
| SIDEBAR (260px) | TOPBAR: [☰] [Cari Anggota/TX...] [🔔2] [Fikri, S.E.]  |
| [KopKita Logo]  +-------------------------------------------------------+
|                 | BANNER VERIFIKASI (Muncul jika ada calon anggota):    |
| > Dashboard     | [!] 2 Calon Anggota Menunggu Verifikasi  [Terima][Tolak]
| > Data Master   +-------------------------------------------------------+
|   (Badge: 6|2!) | KPI CARDS (4 Kolom Responsif):                        |
| > Form & Sim    | [Kas Koperasi] [Total Simpanan] [Pinjaman] [Anggota 6]|
| > Laporan       +-----------------------------+-------------------------+
| > Portal        | GRAFIK ARUS KAS (6 Bulan)   | KOMPOSISI PORTOFOLIO    |
|                 | [Canvas Grouped Bar Chart]  | [Canvas Donut Chart]    |
| [Keluar / Login]| [Masuk vs Keluar + Tooltip] | [Pokok|Wajib|Sukarela]  |
+-----------------+-----------------------------+-------------------------+
| ANTREAN PENGAJUAN PINJAMAN        | MUTASI TRANSAKSI TERKINI            |
| [Tabel + Tombol Review/Cairkan]   | [Tabel + Status Badge + Kuitansi]   |
+-----------------------------------+-------------------------------------+
```

#### Wireframe 3: Data Master Anggota (`pages/data-master.html`)
```text
+-----------------+-------------------------------------------------------+
| SIDEBAR         | TOPBAR: Judul Halaman + [+ Tambah Anggota Baru]       |
+-----------------+-------------------------------------------------------+
|                 | RINGKASAN STATUS: [Total: 6] [Aktif: 4] [Pending: 2]  |
|                 | FILTER BAR: [Semua] [Aktif] [Menunggu]  [Input Cari]  |
|                 +-------------------------------------------------------+
|                 | TABEL DATA MASTER ANGGOTA (Responsive Scroll):        |
|                 | No Anggota | Nama & NIK | Simpanan | Status | Aksi    |
|                 | AG-2021-.. | Natan      | Rp14.8jt | Aktif  | Detail  |
|                 | AG-2023-.. | Bagus      | Rp4.7jt  | Pending| Terima/ |
|                 |            |            |          |        | Tolak   |
+-----------------+-------------------------------------------------------+
```

#### Wireframe 4: Pusat Formulir & Simulasi (`pages/form.html`)
```text
+-----------------+-------------------------------------------------------+
| SIDEBAR         | TOPBAR: Pusat Formulir & Simulasi Koperasi            |
+-----------------+-------------------------------------------------------+
|                 | TAB MODUL: [Pengajuan Pinjaman] [Daftar Anggota] [Kas]|
|                 +----------------------------+--------------------------+
|                 | FORM INPUT (Validasi JS)   | PANEL SIMULASI LIVE      |
|                 | - Pilih Anggota Aktif      | Angsuran / Bulan: Rp...  |
|                 | - Nominal Pinjaman (Rp)    | Total Bunga: Rp...       |
|                 | - Tenor (3/6/12/24 Bln)    | Total Bayar: Rp...       |
|                 | - Tujuan & Keterangan      | [Bar Proporsi Pokok/Bunga|
|                 | [Ajukan Pinjaman]          | Plafon Tersedia: Rp...   |
+-----------------+----------------------------+--------------------------+
```

---

## 4. Design System (Standar Figma KopKita)

Seluruh variabel desain di bawah telah diimplementasikan secara konsisten ke dalam `assets/css/style.css` menggunakan *CSS Custom Properties* (`:root`).

### 4.1 Palet Warna (Color Tokens)
| Token CSS | Nilai HEX | Peran & Penggunaan |
|---|---|---|
| `--color-primary` | `#004287` | Warna utama merek KSP, tombol primer, aksen header & kartu identitas |
| `--color-primary-hover` | `#00336b` | State hover pada tombol dan tautan aksi utama |
| `--color-primary-soft` | `#d6e3ff` | Latar badge informasi, avatar anggota, dan menu navigasi aktif |
| `--color-secondary` | `#006e2b` | Indikator kas masuk, status Lunas/Aktif, dan tombol persetujuan (`Terima`) |
| `--color-secondary-soft` | `#dcfce7` | Latar belakang badge status sukses/aktif |
| `--color-warning` | `#b45309` | Indikator status `Menunggu Verifikasi` dan peringatan jatuh tempo |
| `--color-warning-soft` | `#fef3c7` | Latar banner notifikasi verifikasi calon anggota |
| `--color-danger` | `#ba1a1a` | Indikator tunggakan, kas keluar, validasi error, dan tombol `Tolak` |
| `--color-danger-soft` | `#ffdad6` | Latar badge status menunggak/error |
| `--color-surface` | `#f9f9ff` | Warna latar kanvas utama aplikasi |
| `--color-surface-card` | `#ffffff` | Latar kartu KPI, tabel, formulir, dan modal |
| `--color-border` | `#dce2f3` | Garis pemisah kartu, tabel, dan outline input |
| `--color-text-main` | `#151c27` | Warna teks utama judul dan isi data |
| `--color-text-muted` | `#424751` | Warna teks label, keterangan sekunder, dan subjudul |

### 4.2 Tipografi (Typography Scale)
- **Font Utama:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Tabular Numerals:** `font-variant-numeric: tabular-nums` diaktifkan pada seluruh kolom nominal Rupiah agar angka sejajar vertikal rapi.

| Kelas / Level | Ukuran | Ketebalan | Line-Height | Penggunaan |
|---|---|---|---|---|
| **Headline Large** | `28px` (1.75rem) | `700` (Bold) | `1.25` | Judul halaman utama & nominal saldo hero |
| **Headline Medium** | `22px` (1.375rem) | `700` (Bold) | `1.3` | Nilai KPI Card & judul panel login |
| **Title Section** | `16px` (1rem) | `600` (SemiBold) | `1.4` | Judul kartu grafik, judul modal, header tabel |
| **Body Default** | `14px` (0.875rem) | `400` / `500` | `1.5` | Isi tabel, paragraf, label formulir |
| **Caption / Badge** | `12px` (0.75rem) | `600` (SemiBold) | `1.3` | Status pill, keterangan timestamp, error input |

### 4.3 Spesifikasi Komponen UI (Figma Component Matrix)
| Komponen | Varian / State | Kelas CSS (`assets/css/style.css`) | Aturan Penggunaan |
|---|---|---|---|
| **Button** | Primary, Secondary, Success, Danger, Danger-Outline | `.btn`, `.btn--primary`, `.btn--success`, `.btn--danger-outline` | Aksi utama halaman, tombol Terima/Tolak, dan submit form |
| **Status Badge** | Success, Warning, Danger, Info, Neutral | `.badge`, `.badge--success`, `.badge--warning`, `.badge--danger` | Menandai status `Aktif`, `Menunggu Verifikasi`, dan `Menunggak` |
| **KPI Card** | Featured Gradient & Standard Card | `.kpi-card`, `.kpi-card--featured` | Menampilkan ringkasan nominal keuangan di Dashboard |
| **Form Field** | Default, Focus Ring, Error Validation | `.form-control`, `.form-control--error`, `.form-error` | Input data NIK, nominal Rupiah, dan umpan balik validasi JS |
| **Modal Dialog** | Standard, Print Receipt, Confirmation | `.modal`, `.modal--open`, `.modal__dialog` | Form transaksi cepat, detail KYC, kuitansi cetak, & template WA |

- **Radius Sudut:** `--radius-md: 10px` (tombol/input), `--radius-lg: 14px` (kartu), `--radius-xl: 18px` (modal dialog).
- **Elevasi & Bayangan:** Bayangan halus `--shadow-card: 0 1px 3px rgba(21,28,39,0.06), 0 4px 14px rgba(0,66,135,0.04)`.
- **Grid Breakpoint Responsif:**
  - Desktop (`> 1024px`): Sidebar tetap 260px di kiri + Grid 4 kolom KPI + Grid grafik 7:5.
  - Tablet (`768px – 1024px`): Sidebar menjadi drawer toggle + Grid 2 kolom KPI.
  - Mobile (`< 768px`): Single column layout, tabel memiliki *horizontal scroll wrapper*, form penuh lebar layar.

---

## 5. Rancangan Skema Data & Status Database

### 5.1 Status Penyimpanan Saat Ini (`localStorage` Browser)
- Aplikasi **belum terhubung ke database server eksternal** (seperti PostgreSQL, MySQL, atau Firebase Firestore).
- Seluruh data disimpan secara lokal di browser menggunakan **`localStorage`** (`kopkita_ksp_state_v2` dan `kopkita_ksp_session_v2`) dengan inisialisasi *seed data* otomatis dari `assets/js/data.js`.
- Perubahan data (pendaftaran anggota baru, verifikasi Terima/Tolak, transaksi kas, dan pengajuan pinjaman) langsung tersimpan persisten di browser dan sinkron di semua halaman (`index.html` maupun `pages/*.html`) meskipun halaman di-*refresh*.
- Untuk penggunaan multi-perangkat secara online, struktur skema di bawah siap dimigrasikan ke **Firebase Firestore** atau **PostgreSQL**.

### 5.2 Entitas Data Utama (Siap Migrasi Database)
1. **`members`**: `id`, `memberNo`, `name`, `nik` (16 digit), `email`, `phone`, `joinDate`, `status` (`Aktif` | `Menunggu Verifikasi`), `category`, `skor`, `simpananPokok`, `simpananWajib`, `simpananSukarela`, `totalPinjamanAktif`, `plafonMaksimal`.
2. **`transactions`**: `id`, `txNo`, `date`, `time`, `memberName`, `memberNo`, `type`, `category`, `amount`, `isNegative`, `channel`, `status`.
3. **`loanApplications`**: `id`, `memberName`, `memberNo`, `score`, `tenor`, `loanType`, `amount`, `status`.
4. **`dueInstallments`**: `id`, `memberName`, `memberNo`, `phone`, `loanType`, `installmentPeriod`, `amount`, `dueDate`, `statusNotice`, `isUrgent`.

---

## 6. Panduan Demo & Presentasi (Kriteria Penilaian 10%)

Berikut alur demo terstruktur untuk mempresentasikan aplikasi secara efektif:
1. **Mulai dari `index.html`:** Tunjukkan halaman Login Admin & Anggota, lalu demonstrasikan tab **Daftar Calon Anggota Baru** (termasuk uji validasi NIK yang bukan 16 digit agar pesan error tampil).
2. **Submit Calon Anggota Baru:** Daftarkan 1 anggota baru, tunjukkan bahwa statusnya otomatis *Menunggu Verifikasi* dan belum bisa masuk ke Portal Anggota sebelum disetujui admin.
3. **Login sebagai Admin (Muhammad Luqmanul Fikri, S.E.):** Masuk ke `pages/dashboard.html`, tunjukkan **Banner Verifikasi Calon Anggota**, **Grafik Arus Kas Interaktif**, dan **Grafik Portofolio Dana**.
4. **Verifikasi di `pages/data-master.html`:** Filter status *Menunggu Verifikasi*, klik **Terima** pada calon anggota (atau **Tolak** pada pendaftar uji coba), dan tunjukkan counter anggota di sidebar & KPI langsung berubah otomatis.
5. **Simulasi Pinjaman & Transaksi di `pages/form.html`:** Demo kalkulator angsuran real-time dan catat 1 transaksi kas masuk baru.
6. **Cetak Kuitansi & Pengingat WA di `pages/laporan.html`:** Tampilkan modal kuitansi digital siap cetak dan modal template pesan WhatsApp untuk anggota yang jatuh tempo.
7. **Uji Responsivitas Mobile:** Kecilkan layar browser (DevTools Mobile View) untuk memperlihatkan fungsi **Sidebar Toggle** dan tata letak kartu responsif.
