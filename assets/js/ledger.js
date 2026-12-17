/* ==========================================================================
   KopKita - Ledger akuntansi double-entry
   - Chart of Accounts (COA) standar koperasi simpan pinjam
   - Posting jurnal berpasangan dari setiap transaksi kas
   - Buku besar, neraca saldo, neraca, laba rugi, dan perhitungan SHU
   Prinsip: total debit === total kredit untuk setiap jurnal.
   ========================================================================== */

export const ACCOUNT_TYPE = { ASSET: 'Aset', LIABILITY: 'Kewajiban', EQUITY: 'Ekuitas', REVENUE: 'Pendapatan', EXPENSE: 'Beban' };

/** normal: 'D' untuk aset/beban, 'K' untuk kewajiban/ekuitas/pendapatan */
export const COA = [
  { code: '101', name: 'Kas & Bank', type: ACCOUNT_TYPE.ASSET, normal: 'D', cash: true },
  { code: '102', name: 'Piutang Pinjaman Anggota', type: ACCOUNT_TYPE.ASSET, normal: 'D' },
  { code: '103', name: 'Piutang Bunga Pinjaman', type: ACCOUNT_TYPE.ASSET, normal: 'D' },
  { code: '104', name: 'Piutang Denda', type: ACCOUNT_TYPE.ASSET, normal: 'D' },
  { code: '105', name: 'Cadangan Kerugian Piutang (PPAP)', type: ACCOUNT_TYPE.ASSET, normal: 'K', contra: true },
  { code: '106', name: 'Simpanan di Bank / Deposito', type: ACCOUNT_TYPE.ASSET, normal: 'D' },
  { code: '201', name: 'Simpanan Anggota', type: ACCOUNT_TYPE.LIABILITY, normal: 'K' },
  { code: '202', name: 'Deposito Berjangka', type: ACCOUNT_TYPE.LIABILITY, normal: 'K' },
  { code: '203', name: 'Bunga Deposito Diakui', type: ACCOUNT_TYPE.LIABILITY, normal: 'K' },
  { code: '204', name: 'Utang Pajak', type: ACCOUNT_TYPE.LIABILITY, normal: 'K' },
  { code: '301', name: 'Modal Sendiri / Simpanan Pokok', type: ACCOUNT_TYPE.EQUITY, normal: 'K' },
  { code: '302', name: 'Cadangan Umum', type: ACCOUNT_TYPE.EQUITY, normal: 'K' },
  { code: '303', name: 'SHU Tahun Lalu', type: ACCOUNT_TYPE.EQUITY, normal: 'K' },
  { code: '401', name: 'Pendapatan Bunga Pinjaman', type: ACCOUNT_TYPE.REVENUE, normal: 'K' },
  { code: '402', name: 'Pendapatan Denda', type: ACCOUNT_TYPE.REVENUE, normal: 'K' },
  { code: '403', name: 'Pendapatan Administrasi', type: ACCOUNT_TYPE.REVENUE, normal: 'K' },
  { code: '404', name: 'Pendapatan Lain-lain', type: ACCOUNT_TYPE.REVENUE, normal: 'K' },
  { code: '501', name: 'Beban Bunga Simpanan', type: ACCOUNT_TYPE.EXPENSE, normal: 'D' },
  { code: '502', name: 'Beban Bunga Deposito', type: ACCOUNT_TYPE.EXPENSE, normal: 'D' },
  { code: '503', name: 'Beban Operasional', type: ACCOUNT_TYPE.EXPENSE, normal: 'D' },
  { code: '504', name: 'Beban Penyisihan PPAP', type: ACCOUNT_TYPE.EXPENSE, normal: 'D' },
  { code: '505', name: 'Beban Lain-lain', type: ACCOUNT_TYPE.EXPENSE, normal: 'D' },
];

export const CASH_CODE = '101';

export function accountByCode(code) {
  return COA.find((a) => a.code === code) || null;
}

/**
 * Peta akun debit/kredit untuk setiap kategori transaksi kas.
 * Kas masuk: debit Kas. Kas keluar: kredit Kas.
 * Angsuran dipecah: pokok (102), bunga (401), denda (402).
 */
export function journalLinesFor(tx, loanLookup = null) {
  const amount = Number(tx.amount) || 0;
  const isOut = tx.direction === 'out';
  const cash = { code: CASH_CODE, debit: isOut ? 0 : amount, credit: isOut ? amount : 0 };

  // Transaksi non-tunai (migrasi saldo historis) tidak menyentuh kas.
  if (tx.nonCash) {
    if (tx.category === 'simpanan-historis') {
      return [{ code: '302', debit: amount, credit: 0 }, { code: '201', debit: 0, credit: amount }];
    }
    return [{ code: '302', debit: amount, credit: 0 }, { code: '404', debit: 0, credit: amount }];
  }

  switch (tx.category) {
    case 'simpanan-pokok':
      return [cash, { code: '301', debit: 0, credit: amount }];
    case 'simpanan-wajib':
    case 'simpanan-sukarela':
    case 'simpanan-historis':
      return [cash, { code: '201', debit: 0, credit: amount }];
    case 'penarikan':
      return [{ code: '201', debit: amount, credit: 0 }, cash];
    case 'pencairan':
      return [{ code: '102', debit: amount, credit: 0 }, cash];
    case 'pencairan-pinjaman':
      return [{ code: '102', debit: amount, credit: 0 }, cash];
    case 'angsuran': {
      // Pecahan pokok/bunga disimpan di transaksi; bila data lama belum punya,
      // turunkan dari pinjaman terkait agar jurnal tetap berpasangan.
      const loan = tx.loanId ? loanLookup?.(tx.loanId) : null;
      const interestGuess = loan ? Math.round((loan.amount * loan.interestMonthly) / 100) : 0;
      const principalGuess = loan ? Math.round(loan.amount / loan.tenor) : amount;
      const interest = Number(tx.interestPart) || 0;
      const penalty = Number(tx.penaltyPart) || 0;
      const pokok = Number(tx.principalPart) || Math.max(0, Math.min(amount - interest - penalty, principalGuess || amount));
      const lines = [cash];
      if (pokok > 0) lines.push({ code: '102', debit: 0, credit: pokok });
      if (interest > 0) lines.push({ code: '401', debit: 0, credit: interest });
      else if (interestGuess > 0 && pokok < amount) lines.push({ code: '401', debit: 0, credit: Math.min(interestGuess, amount - pokok) });
      if (penalty > 0) lines.push({ code: '402', debit: 0, credit: penalty });
      // Sisa pembulatan masuk ke pendapatan bunga agar debit = kredit.
      const covered = lines.reduce((a, l) => a + l.credit, 0);
      if (covered < amount) lines.push({ code: '401', debit: 0, credit: amount - covered });
      return lines;
    }
    case 'denda':
      return [cash, { code: '402', debit: 0, credit: amount }];
    case 'operasional':
      return [{ code: '503', debit: amount, credit: 0 }, cash];
    case 'deposito-setor':
      return [{ code: '106', debit: amount, credit: 0 }, cash];
    case 'deposito-cair':
      return [{ code: '202', debit: amount, credit: 0 }, cash];
    case 'bunga-deposito':
      return [{ code: '502', debit: amount, credit: 0 }, cash];
    case 'administrasi':
      return [cash, { code: '403', debit: 0, credit: amount }];
    case 'lain':
      return [cash, { code: '404', debit: 0, credit: amount }];
    case 'saldo-awal':
      return [cash, { code: '301', debit: 0, credit: amount }];
    default:
      return [cash, { code: '404', debit: 0, credit: amount }];
  }
}

/** Bangun seluruh jurnal dari daftar transaksi kas.
 *  `openingTargets` opsional: {kodeAkun: saldoTarget} untuk menyesuaikan saldo
 *  awal historis (data anggota sebelum sistem) agar buku besar cocok dengan
 *  ringkasan aplikasi. Selisih penyeimbang masuk ke `plugCode` (ekuitas). */
export function buildJournals(transactions, { openingTargets = null, plugCode = '302', loanLookup = null } = {}) {
  const journals = [];
  let seq = 0;
  for (const tx of transactions) {
    const lines = journalLinesFor(tx, loanLookup);
    const debit = lines.reduce((a, l) => a + (l.debit || 0), 0);
    const credit = lines.reduce((a, l) => a + (l.credit || 0), 0);
    if (Math.abs(debit - credit) > 0.5) {
      // Jurnal tidak seimbang: hanya mungkin dari data rusak. Jangan hentikan UI.
      console.warn('Jurnal tidak seimbang:', tx.txNo, debit, credit);
    }
    seq++;
    journals.push({
      id: `jv-${tx.id}`,
      journalNo: `JV-${tx.date.replace(/-/g, '')}-${String(seq).padStart(4, '0')}`,
      date: tx.date,
      description: tx.type,
      reference: tx.txNo,
      txId: tx.id,
      lines: lines.filter((l) => (l.debit || 0) !== 0 || (l.credit || 0) !== 0),
      debit,
      credit,
    });
  }

  if (openingTargets && Object.keys(openingTargets).length) {
    const balances = {};
    for (const j of journals) for (const l of j.lines) balances[l.code] = (balances[l.code] || 0) + (l.debit || 0) - (l.credit || 0);
    const lines = [];
    for (const [code, target] of Object.entries(openingTargets)) {
      const acc = accountByCode(code);
      if (!acc) continue;
      const current = balances[code] || 0;
      // Akun kontra menyimpan saldo normal kredit; target dinyatakan positif.
      const targetRaw = acc.normal === 'D' || acc.contra ? (acc.contra ? -target : target) : -target;
      const delta = targetRaw - current;
      if (Math.abs(delta) < 1) continue;
      lines.push(delta > 0 ? { code, debit: delta, credit: 0 } : { code, debit: 0, credit: -delta });
    }
    const totalDebit = lines.reduce((a, l) => a + l.debit, 0);
    const totalCredit = lines.reduce((a, l) => a + l.credit, 0);
    const plug = totalDebit - totalCredit;
    if (Math.abs(plug) >= 1) {
      lines.push(plug > 0 ? { code: plugCode, debit: 0, credit: plug } : { code: plugCode, debit: -plug, credit: 0 });
    }
    if (lines.length) {
      const debit = lines.reduce((a, l) => a + l.debit, 0);
      const credit = lines.reduce((a, l) => a + l.credit, 0);
      journals.unshift({
        id: 'jv-opening-adjustment',
        journalNo: 'JV-OPENING-ADJ',
        date: '2025-01-01',
        description: 'Penyesuaian saldo awal pembukuan (saldo historis anggota)',
        reference: 'OPENING',
        txId: null,
        lines,
        debit,
        credit,
        isOpening: true,
      });
    }
  }

  return journals.sort((a, b) => (a.date === b.date ? b.journalNo.localeCompare(a.journalNo) : a.date < b.date ? 1 : -1));
}

/** Saldo per akun (debit positif untuk akun normal D, kredit positif untuk K). */
export function trialBalance(journals, { from = null, to = null } = {}) {
  const map = Object.fromEntries(COA.map((a) => [a.code, { ...a, debit: 0, credit: 0 }]));
  for (const j of journals) {
    if (from && j.date < from) continue;
    if (to && j.date > to) continue;
    for (const l of j.lines) {
      const acc = map[l.code];
      if (!acc) continue;
      acc.debit += l.debit || 0;
      acc.credit += l.credit || 0;
    }
  }
  return Object.values(map).map((a) => {
    const raw = a.debit - a.credit; // positif = saldo debit
    const balance = a.contra ? a.credit - a.debit : a.normal === 'D' ? raw : -raw;
    return { ...a, balance, raw };
  });
}

export function balanceSheet(tb) {
  const pick = (codes) => tb.filter((a) => codes.includes(a.code));
  const assets = pick(['101', '102', '103', '104', '105', '106']);
  const liabilities = pick(['201', '202', '203', '204']);
  const equity = pick(['301', '302', '303']);
  const totalAssets = assets.reduce((s, a) => s + (a.contra ? -a.balance : a.balance), 0);
  const totalLiabilities = liabilities.reduce((s, a) => s + a.balance, 0);
  const totalEquity = equity.reduce((s, a) => s + a.balance, 0);
  const revenue = tb.filter((a) => a.type === ACCOUNT_TYPE.REVENUE).reduce((s, a) => s + a.balance, 0);
  const expense = tb.filter((a) => a.type === ACCOUNT_TYPE.EXPENSE).reduce((s, a) => s + a.balance, 0);
  const currentEarnings = revenue - expense;
  return {
    assets,
    liabilities,
    equity,
    totalAssets,
    totalLiabilities,
    totalEquity,
    currentEarnings,
    totalLiabilitiesEquity: totalLiabilities + totalEquity + currentEarnings,
    balanced: Math.abs(totalAssets - (totalLiabilities + totalEquity + currentEarnings)) < 1,
  };
}

export function incomeStatement(tb) {
  const revenue = tb.filter((a) => a.type === ACCOUNT_TYPE.REVENUE);
  const expense = tb.filter((a) => a.type === ACCOUNT_TYPE.EXPENSE);
  const totalRevenue = revenue.reduce((s, a) => s + a.balance, 0);
  const totalExpense = expense.reduce((s, a) => s + a.balance, 0);
  return { revenue, expense, totalRevenue, totalExpense, netIncome: totalRevenue - totalExpense };
}

/** SHU dibagi sesuai AD/ART (persen). */
export const SHU_ALLOCATION = [
  { key: 'cadangan', label: 'Cadangan Koperasi', pct: 30 },
  { key: 'anggota', label: 'Bagian Anggota (jasa modal & usaha)', pct: 45 },
  { key: 'pengurus', label: 'Dana Pengurus', pct: 10 },
  { key: 'pendidikan', label: 'Dana Pendidikan', pct: 8 },
  { key: 'sosial', label: 'Dana Sosial', pct: 5 },
  { key: 'pembangunan', label: 'Dana Pembangunan Daerah', pct: 2 },
];

export function computeShu(netIncome, allocation = SHU_ALLOCATION) {
  return allocation.map((a) => ({ ...a, amount: Math.round((netIncome * a.pct) / 100) }));
}

/** Saldo berjalan kas kronologis (untuk buku kas & rekonsiliasi). */
export function runningBalance(transactions, opening = 0) {
  const sorted = [...transactions].sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
  let balance = opening;
  const rows = [];
  for (const t of sorted) {
    balance += t.direction === 'out' ? -t.amount : t.amount;
    rows.push({ ...t, runningBalance: balance });
  }
  return rows;
}
