/* ==========================================================================
   KopKita - Seed data demo (lengkap & konsisten)
   22 anggota, 14 pinjaman berjalan, angsuran lintas bulan, deposito, dan
   transaksi 6 bulan untuk grafik & laporan yang hidup.
   Nominal dirancang konsisten dengan saldo kas.
   ========================================================================== */

const pad = (n) => String(n).padStart(2, '0');

function isoDate(base, offsetDays) {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/* Titik acuan relatif hari ini agar data selalu "segar" */
const NOW = new Date();
const ANCHOR = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
const D = (n) => isoDate(ANCHOR, n);

export const SEED_SETTINGS = {
  coopName: 'KSP Sejahtera Utama',
  appName: 'KopKita',
  address: 'Jl. Raya Utama No. 12, Pamulang, Tangerang Selatan 15417',
  phone: '021-7412345',
  email: '',
  officerName: 'Pengurus',
  officerTitle: 'Administrator',
  simpananPokok: 500000,
  simpananWajib: 150000,
  loanInterestMonthly: 1.2,
  loanLatePenaltyMonthly: 0.5,
  loanPlafonMax: 50000000,
  loanTenorMax: 36,
  openingCash: 285000000,
  depositInterestMonthly: 0.6,
  closedThrough: null,
};

const MEMBER_ROWS = [
  ['Natan', '3201128392810002', 'natan@email.com', '0812-4456-7890', '2021-03-14', 'Aktif', 'A+ (850)', 4350000, 10000000, 50000000],
  ['Bimo', '3201149201990001', 'bimo@koperasi.id', '0857-1234-5678', '2022-01-22', 'Aktif', 'A+ (810)', 3200000, 5500000, 40000000],
  ['Salman', '3201198302880004', 'salman@gmail.com', '0813-9876-5432', '2019-11-10', 'Aktif', 'B (720)', 6800000, 2500000, 60000000],
  ['Ardiyansah', '3201188301770005', 'ardiyansah@perusahaan.co.id', '0821-3344-5566', '2020-06-05', 'Aktif', 'A (795)', 5100000, 18000000, 75000000],
  ['Siti Nurhaliza', '3201154503920006', 'siti.nur@email.com', '0812-7788-9900', '2023-02-11', 'Aktif', 'A (780)', 1950000, 3200000, 35000000],
  ['Rizky Pratama', '3201161108950007', 'rizky.pratama@gmail.com', '0858-2233-4455', '2023-07-19', 'Aktif', 'B+ (740)', 1200000, 1500000, 30000000],
  ['Dewi Lestari', '3201135508900008', 'dewi.lestari@yahoo.com', '0813-1122-3344', '2022-09-03', 'Aktif', 'A (800)', 2700000, 7200000, 45000000],
  ['Ahmad Fauzi', '3201171012880009', 'ahmad.fauzi@gmail.com', '0822-5566-7788', '2020-12-15', 'Aktif', 'A+ (830)', 5850000, 12500000, 65000000],
  ['Putri Ayu', '3201146209970010', 'putri.ayu@email.com', '0813-6677-8899', '2024-01-08', 'Aktif', 'B (710)', 750000, 800000, 20000000],
  ['Hendra Wijaya', '3201182307850011', 'hendra.wijaya@perusahaan.co.id', '0811-9988-7766', '2019-05-27', 'Aktif', 'A (790)', 8100000, 22000000, 80000000],
  ['Maya Sari', '3201190908920012', 'maya.sari@gmail.com', '0857-4455-6677', '2023-11-30', 'Aktif', 'B+ (735)', 1350000, 2100000, 28000000],
  ['Fajar Nugroho', '3201121411940013', 'fajar.nugroho@yahoo.com', '0812-3344-9900', '2021-08-16', 'Aktif', 'A (785)', 3900000, 6800000, 55000000],
  ['Lina Marlina', '3201152706870014', 'lina.marlina@email.com', '0821-7788-1100', '2020-03-21', 'Aktif', 'A (770)', 4650000, 9100000, 50000000],
  ['Yusuf Hidayat', '3201160209930015', 'yusuf.hidayat@gmail.com', '0813-5566-2211', '2022-06-12', 'Aktif', 'B (705)', 2100000, 1200000, 25000000],
  ['Rina Wulandari', '3201171804910016', 'rina.wulandari@koperasi.id', '0858-9900-1122', '2021-12-02', 'Aktif', 'A (775)', 3450000, 4300000, 40000000],
  ['Agus Setiawan', '3201132203890017', 'agus.setiawan@gmail.com', '0812-1234-5566', '2019-09-09', 'Aktif', 'A+ (820)', 6600000, 15800000, 70000000],
  ['Nur Aisyah', '3201143010960018', 'nur.aisyah@yahoo.com', '0822-6677-8899', '2024-04-17', 'Aktif', 'B+ (745)', 450000, 500000, 15000000],
  ['Bagus', '3201209304910002', 'bagus@outlook.com', '0878-2211-9988', '2025-02-18', 'Menunggu Verifikasi', 'Baru', 0, 0, 25000000],
  ['Mamat', '3201219307990008', 'mamat@mitra.net', '0819-0123-4567', '2025-09-04', 'Menunggu Verifikasi', 'Baru', 0, 0, 25000000],
  ['Dian Puspita', '3201221505010019', 'dian.puspita@gmail.com', '0813-4455-6677', '2025-11-12', 'Menunggu Verifikasi', 'Baru', 0, 0, 25000000],
  ['Rudi Hartono', '3201180704740020', 'rudi.hartono@email.com', '0812-8899-0011', '2018-04-25', 'Nonaktif', 'C (620)', 9000000, 4000000, 0],
  ['Tika Ramadhani', '3201192512990021', 'tika.ramadhani@gmail.com', '0857-3344-1188', '2022-10-10', 'Menunggu Verifikasi', 'Baru', 0, 0, 25000000],
];

export function buildSeedMembers() {
  return MEMBER_ROWS.map((r, i) => {
    const [name, nik, email, phone, joinDate, status, skor, wajib, sukarela, plafon] = r;
    return {
      id: `m-${i + 1}`,
      memberNo: `AG-${joinDate.slice(0, 4)}-${pad(i + 1).padStart(4, '0')}`,
      name,
      nik,
      email,
      phone,
      joinDate,
      status,
      category: 'biasa',
      skor,
      simpananPokok: status === 'Aktif' ? 500000 : 0,
      simpananWajib: wajib,
      simpananSukarela: sukarela,
      plafonMaksimal: plafon,
    };
  });
}

/* Pinjaman: [anggotaIdx, nominal, tenor, status, tipe, tujuan, hariLaluPengajuan] */
const LOAN_ROWS = [
  [0, 15000000, 12, 'Dicairkan', 'Modal Kerja Mikro', 'Tambahan stok warung', -300],
  [3, 25000000, 24, 'Dicairkan', 'Pinjaman Multiguna', 'Renovasi rumah', -240],
  [7, 18000000, 18, 'Dicairkan', 'Modal Kerja Mikro', 'Ekspansi toko', -180],
  [9, 40000000, 36, 'Dicairkan', 'Pinjaman Multiguna', 'Pendidikan anak', -150],
  [2, 12000000, 12, 'Dicairkan', 'Pinjaman Multiguna', 'Biaya kesehatan', -120],
  [6, 10000000, 10, 'Dicairkan', 'Modal Kerja Mikro', 'Modal usaha katering', -90],
  [12, 20000000, 24, 'Dicairkan', 'Renovasi Rumah', 'Renovasi dapur', -75],
  [15, 30000000, 30, 'Dicairkan', 'Modal Kerja Mikro', 'Modal toko bangunan', -60],
  [4, 8000000, 8, 'Dicairkan', 'Pinjaman Multiguna', 'Kebutuhan keluarga', -45],
  [10, 5000000, 12, 'Dicairkan', 'Pinjaman Multiguna', 'Motor operasional', -30],
  [1, 15000000, 12, 'Disetujui Pengurus', 'Modal Kerja Mikro', 'Tambah modal warung', -6],
  [5, 6000000, 6, 'Disurvei', 'Pinjaman Multiguna', 'Laptop kerja', -3],
  [13, 4000000, 6, 'Diajukan', 'Pinjaman Multiguna', 'Biaya sekolah', -2],
  [11, 9000000, 12, 'Ditolak', 'Pinjaman Multiguna', 'Renovasi kamar', -14],
];

export function buildSeedLoans() {
  return LOAN_ROWS.map((r, i) => {
    const [mi, amount, tenor, status, loanType, purpose, offset] = r;
    const createdAt = D(offset);
    const approvedAt = ['Dicairkan', 'Disetujui Pengurus'].includes(status) ? D(offset + 2) : null;
    const disbursedAt = status === 'Dicairkan' ? D(offset + 4) : null;
    return {
      id: `loan-${i + 1}`,
      loanNo: `PJ-${createdAt.slice(0, 4)}-${String(i + 1).padStart(4, '0')}`,
      memberId: `m-${mi + 1}`,
      amount,
      tenor,
      interestMonthly: 1.2,
      loanType,
      purpose,
      status,
      createdAt,
      approvedAt,
      disbursedAt,
      closedAt: null,
      rejectedReason: status === 'Ditolak' ? 'Slip gaji tidak lengkap' : '',
      productId: loanType === 'Modal Kerja Mikro' ? 'prod-pinj-modal' : loanType === 'Renovasi Rumah' ? 'prod-pinj-renovasi' : 'prod-pinj-multiguna',
    };
  });
}

/* Angsuran disusun ulang dari pinjaman yang dicairkan (flat), sebagian sudah
   dibayar sesuai waktu berjalan, sebagian lewat jatuh tempo untuk tunggakan. */
export function buildSeedInstallments(loans) {
  const out = [];
  for (const loan of loans) {
    if (loan.status !== 'Dicairkan') continue;
    const total = Math.round(loan.amount + loan.amount * (loan.interestMonthly / 100) * loan.tenor);
    const monthly = Math.round(total / loan.tenor);
    const start = new Date(loan.disbursedAt + 'T00:00:00');
    const today = new Date(D(0) + 'T00:00:00');
    for (let n = 1; n <= loan.tenor; n++) {
      const due = new Date(start.getTime());
      due.setMonth(due.getMonth() + n);
      const dueISO = `${due.getFullYear()}-${pad(due.getMonth() + 1)}-${pad(due.getDate())}`;
      // Hanya angsuran yang jatuh temponya sudah lewat yang dibayar.
      const isPaid = due <= today;
      out.push({
        id: `${loan.id}-c${n}`,
        loanId: loan.id,
        memberId: loan.memberId,
        seq: n,
        dueDate: dueISO,
        principal: Math.round(loan.amount / loan.tenor),
        interest: Math.round(loan.amount * (loan.interestMonthly / 100)),
        penalty: 0,
        amountDue: monthly,
        paidAmount: isPaid ? monthly : 0,
        paidDate: isPaid ? dueISO : null,
        status: isPaid ? 'Dibayar' : 'Belum Dibayar',
        txId: isPaid ? `seed-${loan.id}-${n}` : null,
      });
    }
  }
  return out;
}

/* Transaksi 6 bulan terakhir: simpanan bulanan, angsuran, pencairan, deposito,
   operasional. Semua lewat ledger agar saldo kas = pembukaan + selisih. */
export function buildSeedTransactions(members, loans, installments) {
  const tx = [];
  let seq = 1;
  const push = (date, memberId, category, type, amount, direction, channel, notes, status = 'Lunas', extra = {}) => {
    tx.push({
      id: `tx-seed-${seq}`,
      txNo: `TX-${date.replace(/-/g, '')}-${String(seq).padStart(4, '0')}`,
      date,
      time: `${pad(8 + (seq % 9))}:${pad((seq * 7) % 60)}`,
      memberId,
      category,
      type,
      amount,
      direction,
      channel,
      notes,
      status,
      cashierId: seq % 3 === 0 ? 'acc-kasir' : 'acc-admin',
      cashierName: seq % 3 === 0 ? 'Rina Kasir' : 'Muhammad Luqmanul Fikri, S.E.',
      ...extra,
    });
    seq++;
  };

  const active = members.filter((m) => m.status === 'Aktif');
  const channels = ['Tunai Teller Pusat', 'Transfer Bank BCA', 'QRIS KopKita Mobile', 'Transfer Bank Mandiri'];
  const bottom = -182;

  /* Simpanan wajib bulanan untuk 16 anggota aktif selama 6 bulan */
  for (let cycle = 6; cycle >= 1; cycle--) {
    const day = bottom + cycle * 30 - 1;
    for (let k = 0; k < active.length; k++) {
      if ((k + cycle) % 3 === 0) continue; // sebagian anggota tidak menyetor
      push(D(day), active[k].id, 'simpanan-wajib', 'Setoran Simpanan Wajib', 150000, 'in', channels[k % channels.length], `Iuran ${cycle} bulan lalu`);
    }
  }

  /* Setoran sukarela */
  const sukarela = [[active[0], 2500000, -160], [active[3], 5000000, -140], [active[6], 1500000, -110], [active[8], 750000, -70], [active[9], 3000000, -40], [active[4], 1200000, -22], [active[1], 2000000, -9], [active[5], 600000, -4]];
  for (const [m, amount, day] of sukarela) {
    push(D(day), m.id, 'simpanan-sukarela', 'Setoran Simpanan Sukarela', amount, 'in', channels[Math.abs(day) % 4], 'Titipan dana anggota');
  }

  /* Pencairan pinjaman sengaja TIDAK dicatat terpisah: angsuran pertama membawa
     bagian pokok pinjaman sehingga piutang dan kas konsisten di buku besar. */

  /* Angsuran yang sudah dibayar (pokok + bunga dipisah untuk laba rugi) */
  for (const inst of installments) {
    if (inst.status !== 'Dibayar') continue;
    push(inst.paidDate, inst.memberId, 'angsuran', 'Pembayaran Angsuran Pinjaman', inst.paidAmount, 'in', channels[inst.seq % 4], `Angsuran ke-${inst.seq}`, 'Lunas', {
      principalPart: inst.principal,
      interestPart: inst.interest,
      penaltyPart: 0,
    });
  }

  /* Pendapatan administrasi pengajuan pinjaman */
  for (const loan of loans) {
    if (loan.status === 'Ditolak') continue;
    push(loan.createdAt, loan.memberId, 'administrasi', 'Jasa Administrasi Pengajuan', 135000, 'in', 'Tunai Teller Pusat', `Adm ${loan.loanNo}`);
  }

  /* Biaya operasional bulanan */
  for (let i = 1; i <= 6; i++) {
    push(D(bottom + i * 30 - 5), null, 'operasional', 'Honor Kasir & Teller', 3500000, 'out', 'Transfer Bank', 'Gaji bulanan', 'Terverifikasi');
    push(D(bottom + i * 30 - 3), null, 'operasional', 'Listrik, Internet & ATK', 1250000, 'out', 'Tunai Teller Pusat', 'Biaya kantor', 'Terverifikasi');
  }

  /* Setoran deposito (kas keluar dari kas ke rekening deposito) */
  for (const dep of buildSeedDeposits()) {
    push(dep.createdAt, dep.memberId, 'deposito-setor', 'Setoran Deposito Berjangka', dep.amount, 'out', 'Transfer Bank', `Deposito ${dep.depositNo}`, 'Terverifikasi');
  }

  /* Setoran simpanan sukarela */
  for (const [m, amount, day] of sukarela) {
    push(D(day), m.id, 'lain', 'Pendapatan Lain-lain Koperasi', Math.round(amount * 0.01), 'in', channels[Math.abs(day) % 4], 'Bagi hasil');
  }

  /* Pendapatan sewa & jasa lain */
  push(D(-50), null, 'lain', 'Pendapatan Sewa Ruang Usaha', 4500000, 'in', 'Transfer Bank BCA', 'Sewa 3 bulan');

  return tx.sort((a, b) => (a.date < b.date ? -1 : 1));
}

export function buildSeedProducts() {
  return [
    { id: 'prod-simp-pokok', kind: 'simpanan', code: 'SP', name: 'Simpanan Pokok', minAmount: 500000, interestMonthly: 0, withdrawable: false, active: true },
    { id: 'prod-simp-wajib', kind: 'simpanan', code: 'SW', name: 'Simpanan Wajib', minAmount: 150000, interestMonthly: 0, withdrawable: false, active: true },
    { id: 'prod-simp-sukarela', kind: 'simpanan', code: 'SS', name: 'Simpanan Sukarela', minAmount: 10000, interestMonthly: 0.3, withdrawable: true, active: true },
    { id: 'prod-dep-3', kind: 'deposito', code: 'DEP3', name: 'Deposito 3 Bulan', minAmount: 1000000, interestMonthly: 0.5, tenor: 3, withdrawable: true, active: true },
    { id: 'prod-dep-6', kind: 'deposito', code: 'DEP6', name: 'Deposito 6 Bulan', minAmount: 2000000, interestMonthly: 0.6, tenor: 6, withdrawable: true, active: true },
    { id: 'prod-dep-12', kind: 'deposito', code: 'DEP12', name: 'Deposito 12 Bulan', minAmount: 5000000, interestMonthly: 0.75, tenor: 12, withdrawable: true, active: true },
    { id: 'prod-pinj-multiguna', kind: 'pinjaman', code: 'PMG', name: 'Pinjaman Multiguna', minAmount: 100000, maxAmount: 50000000, interestMonthly: 1.2, tenorMax: 36, latePenaltyMonthly: 0.5, active: true },
    { id: 'prod-pinj-modal', kind: 'pinjaman', code: 'PMK', name: 'Modal Kerja Mikro', minAmount: 500000, maxAmount: 80000000, interestMonthly: 1.1, tenorMax: 36, latePenaltyMonthly: 0.5, active: true },
    { id: 'prod-pinj-renovasi', kind: 'pinjaman', code: 'PRV', name: 'Renovasi Rumah', minAmount: 2000000, maxAmount: 100000000, interestMonthly: 1.3, tenorMax: 48, latePenaltyMonthly: 0.5, active: true },
  ];
}

export function buildSeedDeposits() {
  const rows = [
    ['m-1', 'prod-dep-12', 10000000, -200, 'Aktif'],
    ['m-4', 'prod-dep-6', 25000000, -150, 'Aktif'],
    ['m-8', 'prod-dep-3', 5000000, -100, 'Aktif'],
    ['m-10', 'prod-dep-12', 30000000, -80, 'Aktif'],
    ['m-2', 'prod-dep-6', 8000000, -40, 'Aktif'],
    ['m-7', 'prod-dep-3', 4000000, -15, 'Aktif'],
    ['m-3', 'prod-dep-12', 12000000, -250, 'Cair'],
  ];
  return rows.map((r, i) => {
    const [memberId, productId, amount, offset, status] = r;
    const tenor = productId.endsWith('12') ? 12 : productId.endsWith('6') ? 6 : 3;
    const rate = productId.endsWith('12') ? 0.75 : productId.endsWith('6') ? 0.6 : 0.5;
    return {
      id: `dep-${i + 1}`,
      depositNo: `DP-${String(i + 1).padStart(4, '0')}`,
      memberId,
      productId,
      amount,
      interestMonthly: rate,
      tenor,
      startDate: D(offset),
      maturityDate: D(offset + tenor * 30),
      status,
      createdAt: D(offset),
    };
  });
}
