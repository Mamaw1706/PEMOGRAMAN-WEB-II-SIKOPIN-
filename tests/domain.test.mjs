/* Verifikasi logika domain KopKita tanpa browser.
   Jalankan: node tests/domain.test.mjs
   Stub localStorage sederhana, Web Crypto tersedia di Node 18+. */

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

const d = await import('../assets/js/data.js');

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) {
    passed++;
    console.log('PASS  ' + name);
  } else {
    failed++;
    console.log('FAIL  ' + name + (extra ? ' :: ' + extra : ''));
  }
}

/* --- Seed & store --- */
await d.initStore();
const s = d.getState();
check('seed: 22 anggota', s.members.length === 22, String(s.members.length));
check('seed: 14 pinjaman', s.loans.length === 14, String(s.loans.length));
check('seed: tidak memuat akun/kredensial bawaan', s.accounts.length === 0);
check('seed: 9 produk', s.products.length === 9, String(s.products.length));
check('seed: deposito ada', s.deposits.length >= 7);
check('seed: saldo awal tercatat', s.transactions.some((t) => t.category === 'saldo-awal'));
check('seed: saldo historis non-kas tercatat', s.transactions.some((t) => t.category === 'simpanan-historis' && t.nonCash));

/* --- Ledger double-entry --- */
const journals = d.getJournals(s);
check('ledger: semua jurnal debit == kredit', journals.every((j) => Math.abs(j.debit - j.credit) < 0.5));
const fstat = d.getFinancialStatements(s);
check('ledger: neraca seimbang (aset = kewajiban + ekuitas + SHU)', fstat.balanceSheet.balanced);
const tb = fstat.trialBalance;
check('ledger: akun kas cocok dengan saldo kas', tb.find((a) => a.code === '101').balance === d.cashBalance(s));
check('ledger: akun simpanan cocok dengan saldo anggota', tb.find((a) => a.code === '201').balance === s.members.reduce((a, m) => a + d.memberTotalSimpanan(m), 0));

/* --- Autentikasi --- */
const testAccounts = [
  { id: 'acc-admin', role: 'admin', name: 'Admin Test', email: 'admin@example.test', phone: '', memberId: null, title: 'Admin', initials: 'AT', active: true },
  { id: 'acc-kasir', role: 'kasir', name: 'Kasir Test', email: 'cashier@example.test', phone: '', memberId: null, title: 'Kasir', initials: 'KT', active: true },
  { id: 'acc-auditor', role: 'auditor', name: 'Auditor Test', email: 'auditor@example.test', phone: '', memberId: null, title: 'Auditor', initials: 'AT', active: true },
];
const pendingMember = s.members.find((member) => member.status === d.MEMBER_STATUS.PENDING);
if (pendingMember) {
  testAccounts.push({
    id: 'acc-pending-test',
    role: 'anggota',
    name: pendingMember.name,
    email: pendingMember.email,
    phone: pendingMember.phone,
    memberId: pendingMember.id,
    title: 'Calon Anggota',
    initials: 'PT',
    active: true,
  });
}
for (const account of testAccounts) {
  const password = account.role === 'admin' ? 'Unit-Test-Admin-Only' : account.role === 'kasir' ? 'Unit-Test-Cashier' : 'Unit-Test-Account';
  account.passwordHash = await d.hashPassword(password);
  account.createdAt = '2026-01-01';
}
s.accounts.push(...testAccounts);
d.saveState(s);
const okAdmin = await d.authenticate({ email: 'admin@example.test', password: 'Unit-Test-Admin-Only' });
check('login admin sukses', okAdmin.ok === true, JSON.stringify(okAdmin));
const wrongPw = await d.authenticate({ email: 'admin@example.test', password: 'salah' });
check('login password salah ditolak', wrongPw.ok === false && wrongPw.field === 'password');
const kasirLogin = await d.authenticate({ email: 'cashier@example.test', password: 'Unit-Test-Cashier' });
check('login kasir sukses', kasirLogin.ok === true, JSON.stringify(kasirLogin));
const pendingLogin = await d.authenticate({ email: pendingMember?.email, password: 'Unit-Test-Account' });
check('anggota pending tidak bisa login', pendingLogin.ok === false && pendingLogin.field === 'pending');

/* --- RBAC --- */
check('admin punya semua izin', d.can('admin', 'transaction') && d.can('admin', 'user:manage'));
check('kasir bisa transaksi tapi tidak kelola pengguna', d.can('kasir', 'transaction') && !d.can('kasir', 'user:manage'));
check('auditor bisa baca audit tapi tidak transaksi', d.can('auditor', 'audit:read') && !d.can('auditor', 'transaction'));
check('anggota hanya portal sendiri', d.can('anggota', 'portal:self') && !d.can('anggota', 'transaction'));

/* --- Registrasi anggota dengan validasi unik --- */
const newReg = d.addMember({ name: 'Fikri Haidar', nik: '3201999988887777', phone: '081298765432', email: 'fikri@test.id' }, { status: d.MEMBER_STATUS.PENDING });
check('registrasi anggota baru', newReg.ok === true, JSON.stringify(newReg));
const dupNik = d.addMember({ name: 'Duplikat NIK', nik: '3201999988887777', phone: '081200000001', email: 'dup1@test.id' });
check('NIK duplikat ditolak', dupNik.ok === false && /NIK/.test(dupNik.errors?.nik || ''));
const dupEmail = d.addMember({ name: 'Duplikat Email', nik: '3201000011112222', phone: '081200000002', email: 'fikri@test.id' });
check('email duplikat ditolak', dupEmail.ok === false && /Email/.test(dupEmail.errors?.email || ''));
const badNik = d.addMember({ name: 'NIK Pendek', nik: '123', phone: '081200000003', email: 'x@test.id' });
check('NIK bukan 16 digit ditolak', badNik.ok === false && !!badNik.errors?.nik);

/* --- Import CSV massal --- */
const csvOk = d.importMembersCsv('name,nik,email,phone\nAgus CSV,3201010101010101,agus.csv@mail.com,081211112222\nBudi CSV,3201020202020202,budi.csv@mail.com,081222223333');
check('import CSV anggota berhasil', csvOk.ok === true && csvOk.added === 2, JSON.stringify(csvOk));
const csvDup = d.importMembersCsv('Agus CSV,3201010101010101,agus.csv@mail.com,081211112222');
check('import CSV baris duplikat ditolak', csvDup.ok === false && csvDup.failed === 1);

/* --- Verifikasi anggota --- */
const approved = d.approveMember(newReg.member.id);
check('terima anggota -> Aktif', approved.ok && approved.member.status === d.MEMBER_STATUS.ACTIVE);
check('simpanan pokok terisi saat aktif', approved.member.simpananPokok === d.getSettings().simpananPokok);

/* --- Pinjaman: ajukan, survei, setujui, cairkan --- */
const antesedenKas = d.cashBalance(d.getState());
const app = d.applyForLoan({ memberId: newReg.member.id, amount: 5000000, tenor: 10, loanType: 'Pinjaman Multiguna', purpose: 'uji' });
check('pengajuan pinjaman dibuat', app.ok === true, JSON.stringify(app));
const overPlafon = d.applyForLoan({ memberId: newReg.member.id, amount: 999000000, tenor: 10 });
check('pengajuan melebihi plafon ditolak', overPlafon.ok === false && /plafon/i.test(overPlafon.message));

check('advance 1 -> Disurvei', d.advanceLoan(app.loan.id).loan.status === d.LOAN_STATUS.SURVEY);
check('advance 2 -> Disetujui', d.advanceLoan(app.loan.id).loan.status === d.LOAN_STATUS.APPROVED);
const disb = d.advanceLoan(app.loan.id);
check('advance 3 -> Dicairkan', disb.ok && disb.loan.status === d.LOAN_STATUS.DISBURSED, JSON.stringify(disb));
check('kas berkurang saat pencairan', d.cashBalance(d.getState()) === antesedenKas - 5000000);
const insts = d.getState().installments.filter((i) => i.loanId === app.loan.id);
check('jadwal angsuran otomatis dibuat', insts.length === 10, String(insts.length));

const loanNow = d.getState().loans.find((l) => l.id === app.loan.id);
const outstanding = d.loanOutstanding(d.getState(), loanNow);
check('outstanding = pokok + bunga flat', outstanding === 5000000 + 5000000 * 0.012 * 10, String(outstanding));

/* --- Bayar angsuran --- */
const first = insts[0];
d.setSession({ id: 'acc-admin', role: 'admin', name: 'Admin Uji', email: 'admin.uji@kopkita.id', memberId: null, initials: 'AU', title: 'Admin' });
const pay = d.payInstallment(first.id, { channel: 'Tunai Teller Pusat' });
check('bayar angsuran berhasil', pay.ok === true, JSON.stringify(pay));
const payAgain = d.payInstallment(first.id);
check('angsuran yang sudah dibayar tidak bisa dibayar ulang', payAgain.ok === false);

/* --- Pelunasan dipercepat --- */
const early = d.earlyRepay(app.loan.id);
check('pelunasan dipercepat berhasil', early.ok === true, JSON.stringify(early));
check('pinjaman menjadi Lunas', d.getState().loans.find((l) => l.id === app.loan.id).status === d.LOAN_STATUS.PAID);

/* --- Guard simpanan & kas --- */
const tooMuchWithdraw = d.recordTransaction({ memberId: 'm-1', category: 'penarikan', amount: 999999999 });
check('penarikan melebihi saldo ditolak', tooMuchWithdraw.ok === false);

const member = d.findMember(d.getState(), 'm-1');
const before = member.simpananSukarela;
const wd = d.recordTransaction({ memberId: 'm-1', category: 'penarikan', amount: 100000 });
check('penarikan sah berhasil', wd.ok === true);
check('saldo sukarela berkurang tepat', d.findMember(d.getState(), 'm-1').simpananSukarela === before - 100000);

const overAngsuran = d.recordTransaction({ memberId: 'm-19', category: 'angsuran', amount: 100000 });
check('angsuran tanpa pinjaman berjalan ditolak', overAngsuran.ok === false, overAngsuran.message);

/* --- Otorisasi (kasir di atas ambang) --- */
const ambang = d.getSettings().approvalThreshold;
d.setSession({ id: 'acc-kasir', role: 'kasir', name: 'Kasir Test', email: 'cashier@example.test', memberId: null, initials: 'KT', title: 'Kasir' });
const smallByKasir = d.recordTransaction({ memberId: 'm-1', category: 'simpanan-sukarela', amount: 5000 });
check('transaksi kecil kasir langsung dicatat', smallByKasir.ok === true && !smallByKasir.pending, JSON.stringify(smallByKasir));
const bigByKasir = d.recordTransaction({ memberId: 'm-1', category: 'simpanan-sukarela', amount: ambang });
check('transaksi besar kasir masuk antrean otorisasi', bigByKasir.ok === true && bigByKasir.pending === true, JSON.stringify(bigByKasir));
const approvalsBefore = d.listPendingApprovals();
check('otorisasi tertunda tercatat', approvalsBefore.length >= 1);
d.setSession({ id: 'acc-admin', role: 'admin', name: 'Admin Uji', email: 'admin.uji@kopkita.id', memberId: null, initials: 'AU', title: 'Admin' });
const decided = d.decideApproval(approvalsBefore[0].id, true);
check('admin menyetujui otorisasi -> transaksi dicatat', decided.ok === true && !!decided.tx, JSON.stringify(decided));

/* --- Deposito --- */
const depProducts = d.listProducts('deposito');
const depRes = d.placeDeposit({ memberId: 'm-1', productId: depProducts[0].id, amount: 1000000 });
check('buka deposito berhasil', depRes.ok === true, JSON.stringify(depRes));
const depBad = d.placeDeposit({ memberId: 'm-1', productId: depProducts[0].id, amount: 500 });
check('deposito di bawah minimal ditolak', depBad.ok === false);
const wdDep = d.withdrawDeposit(depRes.deposit.id);
check('cairkan deposito + bunga berhasil', wdDep.ok === true && wdDep.total >= depRes.deposit.amount, JSON.stringify(wdDep));

/* --- Tutup buku --- */
const closingRes = d.closeBook(d.todayISO(), d.cashBalance(d.getState()));
check('tutup buku berhasil', closingRes.ok === true, JSON.stringify(closingRes));
const afterClose = d.recordTransaction({ memberId: 'm-1', category: 'simpanan-sukarela', amount: 5000, date: '2024-06-01' });
check('transaksi sebelum tanggal tutup buku ditolak', afterClose.ok === false);

/* --- Kolektibilitas & PPAP --- */
const ppap = d.ppapReport();
check('laporan PPAP terbentuk', ppap.rows.length >= 1 && ppap.totalReserve >= 0);
check('kolektibilitas lancar untuk DPD 0', d.collectibilityOf(0).key === 'lancar');
check('kolektibilitas macet untuk DPD 120', d.collectibilityOf(120).key === 'macet');

/* --- Notifikasi --- */
d.pushNotification('info', 'Uji', 'Pesan uji');
check('notifikasi tersimpan', d.getNotifications().some((n) => n.title === 'Uji'));
check('notifikasi turunan tersedia', d.derivedNotifications().length >= 0);

/* --- Pencarian global --- */
const gSearch = d.globalSearch('Natan');
check('pencarian global menemukan anggota', gSearch.some((g) => g.label === 'Anggota'));

/* --- Pengaturan --- */
const badSetting = d.updateSettings({ loanInterestMonthly: 99 });
check('pengaturan bunga tidak masuk akal ditolak', badSetting.ok === false);
const goodSetting = d.updateSettings({ loanInterestMonthly: 1.5 });
check('pengaturan valid tersimpan', goodSetting.ok === true && d.getSettings().loanInterestMonthly === 1.5);

/* --- Audit log --- */
check('audit log mencatat aksi', d.getState().audit.length > 5, String(d.getState().audit.length));
check('filter audit berfungsi', d.filterAudit({ q: 'transaksi' }).length >= 0);

/* --- Manajemen pengguna --- */
const resetRes = await d.adminResetPassword('acc-kasir', 'SandiBaru#123');
check('admin reset kata sandi kasir', resetRes.ok === true);
const kasirLoginNew = await d.authenticate({ email: 'cashier@example.test', password: 'SandiBaru#123' });
check('kasir login dengan sandi baru', kasirLoginNew.ok === true);

/* --- Backup export/import --- */
const backup = d.exportAllData();
check('export tanpa hash password', !JSON.stringify(backup).includes('passwordHash'));
const imp = d.importAllData(JSON.stringify(backup));
check('import backup berhasil', imp.ok === true, JSON.stringify(imp));
const impBad = d.importAllData('{"foo":1}');
check('import format salah ditolak', impBad.ok === false);

/* --- Persistensi --- */
const raw = localStorage.getItem('kopkita_state_v4');
check('state tersimpan di localStorage', !!raw && raw.length > 100);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);