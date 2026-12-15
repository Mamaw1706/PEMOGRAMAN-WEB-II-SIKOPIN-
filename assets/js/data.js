/* ==========================================================================
   KopKita (KSP Sejahtera Utama) - Data Store & State Management
   Menyimpan seed data koperasi dan sinkronisasi lintas halaman via localStorage
   ========================================================================== */

const STORAGE_KEY = 'kopkita_ksp_state_v2';
const SESSION_KEY = 'kopkita_ksp_session_v2';

export const ADMIN_PROFILE = {
  id: 'pengurus-1',
  name: 'Muhammad Luqmanul Fikri, S.E.',
  email: 'muhammad.luqmanulfikri@kopkita.id',
  role: 'pengurus',
  roleTitle: 'Kepala Operasional',
  initials: 'LF',
};

export const SEED_MEMBERS = [
  {
    id: 'm-1',
    name: 'Natan',
    memberNo: 'AG-2021-0842',
    email: 'natan@email.com',
    phone: '0812-4456-7890',
    joinDate: '14 Mar 2021',
    status: 'Aktif',
    category: 'biasa',
    skor: 'A+ (850)',
    initials: 'NT',
    avatarClass: 'avatar-circle',
    nik: '3201128392810002',
    simpananPokok: 500000,
    simpananWajib: 4350000,
    simpananSukarela: 10000000,
    totalPinjamanAktif: 0,
    plafonMaksimal: 50000000,
  },
  {
    id: 'm-2',
    name: 'Bimo',
    memberNo: 'AG-2022-1105',
    email: 'bimo@koperasi.id',
    phone: '0857-1234-5678',
    joinDate: '22 Jan 2022',
    status: 'Aktif',
    category: 'biasa',
    skor: 'A+ (810)',
    initials: 'BM',
    avatarClass: 'avatar-circle--green',
    nik: '3201149201990001',
    simpananPokok: 500000,
    simpananWajib: 3200000,
    simpananSukarela: 5500000,
    totalPinjamanAktif: 10000000,
    plafonMaksimal: 40000000,
  },
  {
    id: 'm-3',
    name: 'Salman',
    memberNo: 'AG-2019-0312',
    email: 'salman@gmail.com',
    phone: '0813-9876-5432',
    joinDate: '10 Nov 2019',
    status: 'Aktif',
    category: 'biasa',
    skor: 'B (720)',
    initials: 'SL',
    avatarClass: 'avatar-circle--amber',
    nik: '3201198302880004',
    simpananPokok: 500000,
    simpananWajib: 6800000,
    simpananSukarela: 2500000,
    totalPinjamanAktif: 32000000,
    plafonMaksimal: 60000000,
  },
  {
    id: 'm-4',
    name: 'Ardiyansah',
    memberNo: 'AG-2020-0589',
    email: 'ardiyansah@perusahaan.co.id',
    phone: '0821-3344-5566',
    joinDate: '05 Jun 2020',
    status: 'Aktif',
    category: 'pengurus',
    skor: 'A (795)',
    initials: 'AR',
    avatarClass: 'avatar-circle',
    nik: '3201188301770005',
    simpananPokok: 500000,
    simpananWajib: 5100000,
    simpananSukarela: 18000000,
    totalPinjamanAktif: 0,
    plafonMaksimal: 75000000,
  },
  {
    id: 'm-5',
    name: 'Bagus',
    memberNo: 'AG-2025-1490',
    email: 'bagus@outlook.com',
    phone: '0878-2211-9988',
    joinDate: '18 Feb 2025',
    status: 'Menunggu Verifikasi',
    category: 'biasa',
    skor: 'Baru',
    initials: 'BG',
    avatarClass: 'avatar-circle--amber',
    nik: '3201209304910002',
    simpananPokok: 500000,
    simpananWajib: 150000,
    simpananSukarela: 0,
    totalPinjamanAktif: 0,
    plafonMaksimal: 25000000,
  },
  {
    id: 'm-6',
    name: 'Mamat',
    memberNo: 'AG-2025-0112',
    email: 'mamat@mitra.net',
    phone: '0819-0123-4567',
    joinDate: '04 Sep 2025',
    status: 'Menunggu Verifikasi',
    category: 'biasa',
    skor: 'Baru',
    initials: 'MM',
    avatarClass: 'avatar-circle--amber',
    nik: '3201219307990008',
    simpananPokok: 500000,
    simpananWajib: 150000,
    simpananSukarela: 0,
    totalPinjamanAktif: 0,
    plafonMaksimal: 25000000,
  },
];

export const SEED_TRANSACTIONS = [
  {
    id: 'tx-1',
    txNo: 'TX-20250915-0104',
    date: '15 Sep 2025',
    time: '11:20 WIB',
    memberName: 'Natan',
    memberNo: 'AG-2021-0842',
    type: 'Angsuran Ke-4 Pinjaman',
    category: 'angsuran',
    amount: 2500000,
    isNegative: false,
    channel: 'Transfer Bank BCA',
    status: 'Lancar',
  },
  {
    id: 'tx-2',
    txNo: 'TX-20250915-0098',
    date: '15 Sep 2025',
    time: '10:55 WIB',
    memberName: 'Bimo',
    memberNo: 'AG-2022-1105',
    type: 'Setoran Simpanan Wajib',
    category: 'simpanan-wajib',
    amount: 150000,
    isNegative: false,
    channel: 'Tunai Teller Pusat',
    status: 'Lunas',
  },
  {
    id: 'tx-3',
    txNo: 'TX-20250915-0082',
    date: '15 Sep 2025',
    time: '09:30 WIB',
    memberName: 'Salman',
    memberNo: 'AG-2019-0312',
    type: 'Angsuran Ke-7 Pinjaman',
    category: 'angsuran',
    amount: 3200000,
    isNegative: false,
    channel: 'Auto-Debit Gagal',
    status: 'Menunggak',
  },
  {
    id: 'tx-4',
    txNo: 'TX-20250915-0065',
    date: '15 Sep 2025',
    time: '08:45 WIB',
    memberName: 'Ardiyansah',
    memberNo: 'AG-2020-0589',
    type: 'Simpanan Sukarela (Deposit)',
    category: 'simpanan-sukarela',
    amount: 5000000,
    isNegative: false,
    channel: 'QRIS KopKita Mobile',
    status: 'Lunas',
  },
  {
    id: 'tx-5',
    txNo: 'TX-20250914-0041',
    date: '14 Sep 2025',
    time: '15:10 WIB',
    memberName: 'Bimo',
    memberNo: 'AG-2022-1105',
    type: 'Pencairan Pinjaman Modal Usaha',
    category: 'pencairan',
    amount: 10000000,
    isNegative: true,
    channel: 'Transfer Bank Mandiri',
    status: 'Kas Terverifikasi',
  },
];

export const SEED_LOANS = [
  {
    id: 'loan-1',
    memberName: 'Bimo',
    memberNo: 'AG-2022-1105',
    score: 'A+ (810)',
    tenor: '12 Bulan',
    loanType: 'Modal Kerja Mikro',
    amount: 15000000,
    status: 'Disetujui Surveyor',
    actionLabel: 'Cairkan',
  },
  {
    id: 'loan-2',
    memberName: 'Salman',
    memberNo: 'AG-2019-0312',
    score: 'B (720)',
    tenor: '24 Bulan',
    loanType: 'Renovasi Rumah',
    amount: 20000000,
    status: 'Menunggu Verifikasi Pengurus',
    actionLabel: 'Review',
  },
];

export const SEED_DUE_INSTALLMENTS = [
  {
    id: 'due-1',
    memberName: 'Salman',
    memberNo: 'AG-2019-0312',
    phone: '0813-9876-5432',
    loanType: 'Pinjaman Multiguna',
    installmentPeriod: 'Angsuran ke-7 dari 12',
    amount: 3200000,
    dueDate: '01 Sep 2025',
    statusNotice: 'Terlambat 14 Hari',
    isUrgent: true,
  },
  {
    id: 'due-2',
    memberName: 'Bimo',
    memberNo: 'AG-2022-1105',
    phone: '0857-1234-5678',
    loanType: 'Modal Kerja Mikro',
    installmentPeriod: 'Angsuran ke-2 dari 12',
    amount: 950000,
    dueDate: '20 Sep 2025',
    statusNotice: 'Jatuh Tempo 5 Hari Lagi',
    isUrgent: false,
  },
];

/**
 * Format angka menjadi Rupiah Indonesia standar (contoh: Rp2.500.000)
 */
export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return 'Rp' + num.toLocaleString('id-ID');
}

/**
 * Escape HTML untuk mencegah injeksi XSS saat render template
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function getTodayLabel() {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  return `${day} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

export function getState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.members)) {
        return parsed;
      }
    }
  } catch {
    // Abaikan error storage, pakai seed
  }
  const initialState = {
    members: SEED_MEMBERS,
    transactions: SEED_TRANSACTIONS,
    loans: SEED_LOANS,
    dueInstallments: SEED_DUE_INSTALLMENTS,
  };
  saveState(initialState);
  return initialState;
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan jika private browsing penuh
  }
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Abaikan error storage
  }
  return ADMIN_PROFILE;
}

export function setCurrentUser(user) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } catch {
    // Abaikan error storage
  }
}

export function registerNewMember({ name, nik, phone, email, category, status }) {
  const state = getState();
  const nextNumber = String(Math.floor(1000 + Math.random() * 8999));
  const year = new Date().getFullYear();
  const newMember = {
    id: 'm-' + Date.now(),
    name: name.trim(),
    memberNo: `AG-${year}-${nextNumber}`,
    email: email.trim(),
    phone: phone.trim(),
    joinDate: getTodayLabel(),
    status: status || 'Menunggu Verifikasi',
    category: category || 'biasa',
    skor: status === 'Aktif' ? 'A (750)' : 'Baru',
    initials: getInitials(name),
    avatarClass: status === 'Aktif' ? 'avatar-circle--green' : 'avatar-circle--amber',
    nik: nik.trim(),
    simpananPokok: 250000,
    simpananWajib: 50000,
    simpananSukarela: 0,
    totalPinjamanAktif: 0,
    plafonMaksimal: 25000000,
  };
  state.members.unshift(newMember);
  saveState(state);
  return newMember;
}

export function approveMemberById(memberId) {
  const state = getState();
  const idx = state.members.findIndex((m) => m.id === memberId);
  if (idx === -1) return null;
  state.members[idx].status = 'Aktif';
  if (state.members[idx].skor === 'Baru') {
    state.members[idx].skor = 'A (750)';
  }
  state.members[idx].avatarClass = 'avatar-circle--green';
  saveState(state);
  return state.members[idx];
}

export function rejectMemberById(memberId) {
  const state = getState();
  const target = state.members.find((m) => m.id === memberId);
  if (!target) return null;
  state.members = state.members.filter((m) => m.id !== memberId);
  saveState(state);
  return target;
}

export function addTransactionRecord({ memberId, category, amount, channel, notes }) {
  const state = getState();
  const member = state.members.find((m) => m.id === memberId) || state.members[0];
  const numericAmount = Number(amount) || 0;
  const isOut = category === 'pencairan';

  const typeMap = {
    'simpanan-pokok': 'Setoran Simpanan Pokok',
    'simpanan-wajib': 'Setoran Simpanan Wajib',
    'simpanan-sukarela': 'Setoran Simpanan Sukarela',
    angsuran: 'Pembayaran Angsuran Pinjaman',
    pencairan: 'Pencairan Pinjaman Anggota',
  };

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
  const txNo = `TX-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 8999)}`;

  const tx = {
    id: 'tx-' + Date.now(),
    txNo,
    date: getTodayLabel(),
    time: timeStr,
    memberName: member ? member.name : 'Umum',
    memberNo: member ? member.memberNo : '-',
    type: notes && notes.trim() ? `${typeMap[category] || 'Transaksi'} (${notes.trim()})` : typeMap[category] || 'Transaksi Kas',
    category,
    amount: numericAmount,
    isNegative: isOut,
    channel: channel || 'Tunai Teller Pusat',
    status: isOut ? 'Kas Terverifikasi' : 'Lunas',
  };

  if (member) {
    if (category === 'simpanan-pokok') member.simpananPokok += numericAmount;
    if (category === 'simpanan-wajib') member.simpananWajib += numericAmount;
    if (category === 'simpanan-sukarela') member.simpananSukarela += numericAmount;
    if (category === 'angsuran') {
      member.totalPinjamanAktif = Math.max(0, member.totalPinjamanAktif - numericAmount);
    }
    if (category === 'pencairan') {
      member.totalPinjamanAktif += numericAmount;
    }
  }

  state.transactions.unshift(tx);
  saveState(state);
  return tx;
}

export function addLoanApplicationRecord({ memberId, amount, tenor, loanType }) {
  const state = getState();
  const member = state.members.find((m) => m.id === memberId);
  if (!member) return null;
  const loan = {
    id: 'loan-' + Date.now(),
    memberName: member.name,
    memberNo: member.memberNo,
    score: member.skor,
    tenor: `${tenor} Bulan`,
    loanType: loanType || 'Pinjaman Produktif',
    amount: Number(amount) || 0,
    status: 'Menunggu Verifikasi Pengurus',
    actionLabel: 'Review',
  };
  state.loans.unshift(loan);
  saveState(state);
  return loan;
}

export function processLoanRecord(loanId) {
  const state = getState();
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return null;

  if (loan.actionLabel === 'Review') {
    loan.status = 'Disetujui Surveyor';
    loan.actionLabel = 'Cairkan';
    saveState(state);
    return { action: 'reviewed', loan };
  }

  // Pencairan Dana
  const member = state.members.find((m) => m.memberNo === loan.memberNo);
  if (member) {
    member.totalPinjamanAktif += loan.amount;
  }
  const now = new Date();
  const tx = {
    id: 'tx-' + Date.now(),
    txNo: `TX-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 8999)}`,
    date: getTodayLabel(),
    time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`,
    memberName: loan.memberName,
    memberNo: loan.memberNo,
    type: `Pencairan ${loan.loanType}`,
    category: 'pencairan',
    amount: loan.amount,
    isNegative: true,
    channel: 'Transfer Bank BCA',
    status: 'Kas Terverifikasi',
  };
  state.transactions.unshift(tx);
  state.loans = state.loans.filter((l) => l.id !== loanId);
  saveState(state);
  return { action: 'disbursed', loan, tx };
}
