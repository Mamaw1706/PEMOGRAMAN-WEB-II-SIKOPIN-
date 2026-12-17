/* ==========================================================================
   Halaman: Portal Anggota
   Hanya menampilkan data milik anggota yang sedang masuk (tidak ada fallback
   ke anggota lain). Menyediakan ringkasan, angsuran, riwayat, dan pengajuan.
   ========================================================================== */

import {
  getState,
  getSettings,
  findMember,
  memberTotalSimpanan,
  loanOutstanding,
  loanInstallmentAmount,
  installmentPenalty,
  applyForLoan,
  formatRupiah,
  formatDateID,
  escapeHtml,
  todayISO,
  daysBetween,
  LOAN_STATUS,
  MEMBER_STATUS,
} from '../data.js';

import { icon, toast, emptyRow, statusBadge, qrSvg } from '../ui.js';
import { mountPage } from '../runner.js';

function render({ main, session, rerender }) {
  const state = getState();
  const settings = getSettings();
  const member = session.memberId ? findMember(state, session.memberId) : null;

  if (!member) {
    main.innerHTML = `
      <div class="alert alert--warning">${icon('alert', 'alert__icon')}
        <div class="alert__body">
          <div class="alert__title">Akun ini belum terhubung ke data anggota</div>
          <div>Masuk memakai akun anggota terdaftar, atau hubungi pengurus. Anda saat ini masuk sebagai ${escapeHtml(session.name)}.</div>
        </div>
      </div>
      <div class="card">
        <h2 class="card__title" style="margin-bottom:6px">Ringkasan koperasi</h2>
        <p class="card__subtitle">Portal anggota hanya menampilkan data pribadi pemilik akun.</p>
      </div>`;
    return;
  }

  const loans = state.loans.filter((l) => l.memberId === member.id);
  const runningLoans = loans.filter((l) => l.status === LOAN_STATUS.DISBURSED);
  const outstanding = runningLoans.reduce((a, l) => a + loanOutstanding(state, l), 0);
  const myInstallments = state.installments
    .filter((i) => i.memberId === member.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const unpaid = myInstallments.filter((i) => i.status !== 'Dibayar');
  const myTx = state.transactions.filter((t) => t.memberId === member.id);
  const totalSimpanan = memberTotalSimpanan(member);
  const plafonSisa = Math.max(0, member.plafonMaksimal - outstanding);
  const isActive = member.status === MEMBER_STATUS.ACTIVE;

  main.innerHTML = `
    <section class="id-card" aria-label="Kartu anggota digital">
      <div>
        <div class="id-card__label">Kartu anggota resmi ${escapeHtml(settings.coopName)}</div>
        <h2 class="id-card__name">${escapeHtml(member.name)}</h2>
        <div class="id-card__meta">
          No. anggota <strong>${escapeHtml(member.memberNo)}</strong> &middot; bergabung <strong>${formatDateID(member.joinDate)}</strong> &middot; kategori <strong>${escapeHtml(member.category)}</strong>
        </div>
      </div>
      <div class="id-card__right">
        <div class="id-card__label">Skor kredit</div>
        <div class="id-card__score">${escapeHtml(member.skor)}</div>
        <span class="badge badge--success" style="margin-top:6px">Status: ${escapeHtml(member.status)}</span>
      </div>
      <div class="id-card__qr" aria-label="QR kartu anggota">${qrSvg(`${location.origin}/pages/portal-anggota.html?member=${encodeURIComponent(member.memberNo)}`, { size: 96, dark: '#ffffff', light: 'none', label: `QR ${member.memberNo}` })}</div>
    </section>

    <section class="kpi-grid" aria-label="Ringkasan saldo">
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Simpanan pokok</span><span class="kpi__icon">${icon('wallet')}</span></div><div class="kpi__value">${formatRupiah(member.simpananPokok)}</div><div class="kpi__meta">Setoran awal keanggotaan</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Simpanan wajib</span><span class="kpi__icon">${icon('calendar')}</span></div><div class="kpi__value">${formatRupiah(member.simpananWajib)}</div><div class="kpi__meta">Iuran rutin</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Simpanan sukarela</span><span class="kpi__icon">${icon('trending')}</span></div><div class="kpi__value">${formatRupiah(member.simpananSukarela)}</div><div class="kpi__meta">Dapat ditarik sesuai aturan</div></article>
      <article class="kpi kpi--featured"><div class="kpi__top"><span class="kpi__label">Sisa plafon pinjaman</span><span class="kpi__icon">${icon('shield')}</span></div><div class="kpi__value">${formatRupiah(plafonSisa)}</div><div class="kpi__meta">Outstanding ${formatRupiah(outstanding)} &middot; total simpanan ${formatRupiah(totalSimpanan)}</div></article>
    </section>

    ${
      !isActive
        ? `<div class="alert alert--warning">${icon('alert', 'alert__icon')}<span class="alert__body">Akun Anda berstatus <strong>${escapeHtml(member.status)}</strong>. Beberapa layanan mungkin belum tersedia.</span></div>`
        : ''
    }

    <section class="grid grid--2">
      <article class="card" aria-labelledby="myLoansTitle">
        <header class="card__header">
          <div><h2 id="myLoansTitle" class="card__title">Pinjaman saya</h2><p class="card__subtitle">Status pengajuan dan pinjaman berjalan</p></div>
          ${isActive ? `<button type="button" class="btn btn--primary btn--sm" id="btnApplyLoan">${icon('plus', 'btn__icon')} Ajukan pinjaman</button>` : ''}
        </header>
        <div class="table-wrap table-wrap--plain">
          <table class="data-table" style="min-width:0">
            <thead><tr><th>No.</th><th>Produk</th><th class="num">Nominal</th><th>Status</th></tr></thead>
            <tbody id="myLoansBody"></tbody>
          </table>
        </div>
      </article>

      <article class="card" aria-labelledby="nextDueTitle">
        <header class="card__header"><div><h2 id="nextDueTitle" class="card__title">Angsuran terdekat</h2><p class="card__subtitle">Tagihan yang belum dibayar</p></div></header>
        <div class="table-wrap table-wrap--plain">
          <table class="data-table" style="min-width:0">
            <thead><tr><th>Ke</th><th>Jatuh tempo</th><th class="num">Tagihan</th><th>Status</th></tr></thead>
            <tbody id="myDueBody"></tbody>
          </table>
        </div>
      </article>
    </section>

    <section class="card" aria-labelledby="myTxTitle">
      <header class="card__header"><div><h2 id="myTxTitle" class="card__title">Riwayat transaksi saya</h2><p class="card__subtitle">Setoran, angsuran, dan pencairan atas nama Anda</p></div></header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>No.</th><th>Tanggal</th><th>Jenis</th><th>Metode</th><th class="num">Nominal</th></tr></thead>
          <tbody id="myTxBody"></tbody>
        </table>
      </div>
    </section>
  `;

  document.getElementById('myLoansBody').innerHTML = loans.length
    ? loans
        .map((l) => `<tr>
          <td><div class="cell-main">${escapeHtml(l.loanNo)}</div><div class="cell-sub">${l.tenor} bln &middot; ${l.interestMonthly}%</div></td>
          <td>${escapeHtml(l.loanType)}</td>
          <td class="num">${formatRupiah(l.amount)}</td>
          <td>${statusBadge(l.status)}</td>
        </tr>`)
        .join('')
    : emptyRow(4, 'Belum ada pinjaman', isActive ? 'Ajukan pinjaman dari tombol di atas.' : 'Aktifkan akun untuk mengajukan.', 'loan');

  document.getElementById('myDueBody').innerHTML = unpaid.length
    ? unpaid
        .slice(0, 5)
        .map((i) => {
          const penalty = installmentPenalty(i);
          const late = daysBetween(i.dueDate, todayISO()) > 0;
          return `<tr>
            <td>${i.seq}</td>
            <td>${formatDateID(i.dueDate)}</td>
            <td class="num">${formatRupiah(i.amountDue + penalty)}${penalty ? `<div class="cell-sub text-danger">+denda ${formatRupiah(penalty)}</div>` : ''}</td>
            <td>${late ? '<span class="badge badge--danger">Terlambat</span>' : '<span class="badge badge--neutral">Belum bayar</span>'}</td>
          </tr>`;
        })
        .join('')
    : emptyRow(4, 'Tidak ada tagihan', 'Semua angsuran Anda lunas.', 'check');

  document.getElementById('myTxBody').innerHTML = myTx.length
    ? myTx
        .map(
          (t) => `<tr>
            <td class="mono">${escapeHtml(t.txNo)}</td>
            <td>${formatDateID(t.date)}</td>
            <td>${escapeHtml(t.type)}</td>
            <td>${escapeHtml(t.channel)}</td>
            <td class="num ${t.direction === 'out' ? 'text-danger' : 'text-success'}">${t.direction === 'out' ? '-' : '+'}${formatRupiah(t.amount)}</td>
          </tr>`
        )
        .join('')
    : emptyRow(5, 'Belum ada transaksi', 'Riwayat setoran dan angsuran Anda akan muncul di sini.', 'receipt');

  document.getElementById('btnApplyLoan')?.addEventListener('click', () => {
    const available = Math.max(0, member.plafonMaksimal - outstanding);
    const input = window.prompt(`Nominal pinjaman (Rp). Plafon tersedia ${formatRupiah(available)}:`, String(Math.min(1000000, available)));
    if (input === null) return;
    const amount = Number(String(input).replace(/[^\d]/g, ''));
    const tenorInput = window.prompt('Tenor (bulan), kelipatan 1:', '12');
    if (tenorInput === null) return;
    const res = applyForLoan({ memberId: member.id, amount, tenor: Number(tenorInput), loanType: 'Pinjaman Multiguna', purpose: 'Pengajuan via portal anggota' });
    toast(res.ok ? `Pengajuan ${res.loan.loanNo} dikirim untuk verifikasi.` : res.message, res.ok ? 'success' : 'error');
    if (res.ok) rerender();
  });
}

mountPage({
  active: 'portal-anggota',
  title: 'Portal Anggota',
  subtitle: 'Data pribadi, pinjaman, dan riwayat',
  searchPlaceholder: 'Cari transaksi saya...',
  render,
});
