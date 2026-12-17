/* ==========================================================================
   Halaman: Dashboard Finance & Operasional
   ========================================================================== */

import {
  getSummary,
  getState,
  monthlyCashflow,
  formatRupiah,
  formatDateID,
  escapeHtml,
  approveMember,
  rejectMember,
  advanceLoan,
  LOAN_STATUS,
  MEMBER_STATUS,
  findMember,
} from '../data.js';

import { icon, toast, confirmAction, promptReason, emptyRow, statusBadge } from '../ui.js';
import { renderCashflowChart, renderPortfolioDonut } from '../charts.js';
import { mountPage } from '../runner.js';

async function render({ main, rerender }) {
  const s = getSummary();
  const state = getState();

  main.innerHTML = `
    ${
      s.pendingCount > 0
        ? `<section class="banner" aria-labelledby="pendingTitle">
            <div class="banner__head">
              <div>
                <h2 id="pendingTitle" class="banner__title">${s.pendingCount} calon anggota menunggu verifikasi</h2>
                <p class="banner__desc">Tinjau identitas pendaftar lalu terima atau tolak langsung dari sini.</p>
              </div>
              <a href="./data-master.html" class="btn btn--secondary btn--sm">Kelola di Data Master</a>
            </div>
            <div class="pending-list" id="pendingList"></div>
          </section>`
        : ''
    }

    <section class="kpi-grid" aria-label="Ringkasan keuangan">
      <article class="kpi kpi--featured">
        <div class="kpi__top"><span class="kpi__label">Likuiditas kas</span><span class="kpi__icon">${icon('wallet')}</span></div>
        <div class="kpi__value">${formatRupiah(s.cash)}</div>
        <div class="kpi__meta">Kas tercatat dari seluruh transaksi</div>
      </article>
      <article class="kpi">
        <div class="kpi__top"><span class="kpi__label">Total simpanan anggota</span><span class="kpi__icon">${icon('database')}</span></div>
        <div class="kpi__value">${formatRupiah(s.totalSimpanan)}</div>
        <div class="kpi__meta">Pokok, wajib, dan sukarela</div>
      </article>
      <article class="kpi">
        <div class="kpi__top"><span class="kpi__label">Outstanding pinjaman</span><span class="kpi__icon">${icon('loan')}</span></div>
        <div class="kpi__value">${formatRupiah(s.totalPinjaman)}</div>
        <div class="kpi__meta">${s.pendingLoans} pengajuan di antrean</div>
      </article>
      <article class="kpi">
        <div class="kpi__top"><span class="kpi__label">Anggota</span><span class="kpi__icon">${icon('users')}</span></div>
        <div class="kpi__value">${s.totalMembers}</div>
        <div class="kpi__meta">${s.activeCount} aktif &middot; ${s.pendingCount} menunggu</div>
      </article>
    </section>

    ${
      s.overdueCount > 0 || s.dueSoonCount > 0
        ? `<section class="alert alert--warning" role="status">
            ${icon('alert', 'alert__icon')}
            <div class="alert__body">
              <div class="alert__title">Penagihan perlu perhatian</div>
              <div>${s.overdueCount} angsuran menunggak (${formatRupiah(s.overdueAmount)}) &middot; ${s.dueSoonCount} jatuh tempo 7 hari ke depan.
              <a href="./laporan.html">Buka penagihan</a></div>
            </div>
          </section>`
        : ''
    }

    <section class="grid grid--split" aria-label="Visualisasi keuangan">
      <article class="card">
        <header class="card__header">
          <div>
            <h2 class="card__title">Arus kas bulanan</h2>
            <p class="card__subtitle">Kas masuk vs kas keluar dari transaksi tercatat</p>
          </div>
          <div class="seg" role="group" aria-label="Rentang grafik">
            <button type="button" class="seg__btn seg__btn--active" data-range="3">3 bln</button>
            <button type="button" class="seg__btn" data-range="6">6 bln</button>
            <button type="button" class="seg__btn" data-range="12">12 bln</button>
          </div>
        </header>
        <div class="chart-box">
          <div id="cashflowChart" class="chart-canvas"></div>
          <div id="cashflowTip" class="chart-tooltip"></div>
        </div>
        <div class="chart-legend">
          <span class="chart-legend__item"><span class="chart-legend__dot" style="background: var(--primary)"></span>Kas masuk</span>
          <span class="chart-legend__item"><span class="chart-legend__dot" style="background: var(--success)"></span>Kas keluar</span>
        </div>
      </article>

      <article class="card">
        <header class="card__header">
          <div>
            <h2 class="card__title">Komposisi portofolio</h2>
            <p class="card__subtitle">Proporsi simpanan dan pinjaman berjalan</p>
          </div>
        </header>
        <div class="chart-box">
          <div id="portfolioChart" class="chart-canvas"></div>
          <div id="portfolioTip" class="chart-tooltip"></div>
        </div>
        <div class="chart-legend">
          <span class="chart-legend__item"><span class="chart-legend__dot" style="background: #1e5aa8"></span>Pokok</span>
          <span class="chart-legend__item"><span class="chart-legend__dot" style="background: #004287"></span>Wajib</span>
          <span class="chart-legend__item"><span class="chart-legend__dot" style="background: #0f6b3a"></span>Sukarela</span>
          <span class="chart-legend__item"><span class="chart-legend__dot" style="background: #b45309"></span>Pinjaman</span>
        </div>
      </article>
    </section>

    <section class="grid grid--2" aria-label="Operasional harian">
      <article class="card">
        <header class="card__header">
          <div>
            <h2 class="card__title">Antrean pengajuan pinjaman</h2>
            <p class="card__subtitle">Verifikasi dan pencairan dana</p>
          </div>
          <a href="./pinjaman.html" class="btn btn--secondary btn--sm">${icon('plus', 'btn__icon')} Ajukan baru</a>
        </header>
        <div class="table-wrap table-wrap--plain">
          <table class="data-table" style="min-width: 480px">
            <thead><tr><th>Anggota</th><th>Nominal</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody id="loanQueueBody"></tbody>
          </table>
        </div>
      </article>

      <article class="card">
        <header class="card__header">
          <div>
            <h2 class="card__title">Mutasi kas terakhir</h2>
            <p class="card__subtitle">5 transaksi terbaru</p>
          </div>
          <a href="./laporan.html" class="btn btn--secondary btn--sm">Lihat semua</a>
        </header>
        <div class="table-wrap table-wrap--plain">
          <table class="data-table" style="min-width: 480px">
            <thead><tr><th>Transaksi</th><th>Nominal</th><th>Status</th><th></th></tr></thead>
            <tbody id="recentTxBody"></tbody>
          </table>
        </div>
      </article>
    </section>
  `;

  /* --- Banner verifikasi --- */
  const pendingList = document.getElementById('pendingList');
  if (pendingList) {
    const pending = state.members.filter((m) => m.status === MEMBER_STATUS.PENDING);
    pendingList.innerHTML = pending
      .map(
        (m) => `
        <div class="pending-item">
          <div class="pending-item__main">
            <span class="avatar avatar--amber">${escapeHtml(m.name.slice(0, 2).toUpperCase())}</span>
            <div>
              <div class="pending-item__name">${escapeHtml(m.name)} (${escapeHtml(m.memberNo)})</div>
              <div class="pending-item__meta">NIK ${escapeHtml(m.nik)} &middot; ${escapeHtml(m.phone)}</div>
            </div>
          </div>
          <div class="pending-item__actions">
            <button type="button" class="btn btn--success btn--sm" data-approve="${escapeHtml(m.id)}">Terima</button>
            <button type="button" class="btn btn--danger-outline btn--sm" data-reject="${escapeHtml(m.id)}">Tolak</button>
          </div>
        </div>`
      )
      .join('');

    pendingList.querySelectorAll('[data-approve]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const res = approveMember(btn.dataset.approve);
        toast(res.ok ? `${res.member.name} kini anggota aktif.` : res.message, res.ok ? 'success' : 'error');
        if (res.ok) rerender();
      })
    );
    pendingList.querySelectorAll('[data-reject]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const m = findMember(state, btn.dataset.reject);
        const reason = await promptReason({ title: 'Tolak pendaftaran', label: `Alasan menolak ${m?.name || 'anggota'} (opsional)` });
        if (reason === null) return;
        const res = rejectMember(btn.dataset.reject, reason);
        toast(res.ok ? `Pendaftaran ${res.member.name} ditolak.` : res.message, res.ok ? 'success' : 'error');
        if (res.ok) rerender();
      })
    );
  }

  /* --- Grafik --- */
  const drawCash = (months) => renderCashflowChart('cashflowChart', 'cashflowTip', monthlyCashflow(months));
  drawCash(3);
  document.querySelectorAll('[data-range]').forEach((btn) =>
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-range]').forEach((b) => b.classList.remove('seg__btn--active'));
      btn.classList.add('seg__btn--active');
      drawCash(Number(btn.dataset.range));
    })
  );

  const pokok = state.members.reduce((a, m) => a + m.simpananPokok, 0);
  const wajib = state.members.reduce((a, m) => a + m.simpananWajib, 0);
  const sukarela = state.members.reduce((a, m) => a + m.simpananSukarela, 0);
  renderPortfolioDonut('portfolioChart', 'portfolioTip', [
    { label: 'Simpanan Pokok', value: pokok, color: '#1e5aa8' },
    { label: 'Simpanan Wajib', value: wajib, color: '#004287' },
    { label: 'Simpanan Sukarela', value: sukarela, color: '#0f6b3a' },
    { label: 'Pinjaman Berjalan', value: s.totalPinjaman, color: '#b45309' },
  ]);

  /* --- Antrean pinjaman --- */
  const queue = state.loans.filter((l) => [LOAN_STATUS.SUBMITTED, LOAN_STATUS.SURVEY, LOAN_STATUS.APPROVED].includes(l.status)).slice(0, 5);
  const loanBody = document.getElementById('loanQueueBody');
  loanBody.innerHTML = queue.length
    ? queue
        .map((l) => {
          const m = findMember(state, l.memberId);
          const action = l.status === LOAN_STATUS.APPROVED ? 'Cairkan' : l.status === LOAN_STATUS.SURVEY ? 'Setujui' : 'Survei';
          const btnCls = l.status === LOAN_STATUS.APPROVED ? 'btn--success' : 'btn--primary';
          return `<tr>
          <td><div class="cell-main">${escapeHtml(m?.name || '-')}</div><div class="cell-sub">${escapeHtml(l.loanNo)} &middot; ${l.tenor} bln</div></td>
          <td class="num">${formatRupiah(l.amount)}</td>
          <td>${statusBadge(l.status)}</td>
          <td><button type="button" class="btn ${btnCls} btn--sm" data-loan="${escapeHtml(l.id)}">${action}</button></td>
        </tr>`;
        })
        .join('')
    : emptyRow(4, 'Tidak ada pengajuan', 'Semua pengajuan sudah diproses.', 'check');

  loanBody.querySelectorAll('[data-loan]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const loan = state.loans.find((l) => l.id === btn.dataset.loan);
      const isCash = loan?.status === LOAN_STATUS.APPROVED;
      if (isCash) {
        const yes = await confirmAction({
          title: 'Cairkan pinjaman',
          message: `Cairkan ${formatRupiah(loan.amount)} untuk ${findMember(state, loan.memberId)?.name}? Kas koperasi akan berkurang dan jadwal angsuran dibuat otomatis.`,
          confirmLabel: 'Cairkan dana',
        });
        if (!yes) return;
      }
      const res = advanceLoan(btn.dataset.loan);
      toast(res.ok ? `${res.loan.loanNo} -> ${res.loan.status}.` : res.message, res.ok ? 'success' : 'error');
      if (res.ok) rerender();
    })
  );

  /* --- Mutasi terakhir --- */
  const recent = state.transactions.slice(0, 5);
  const recentBody = document.getElementById('recentTxBody');
  recentBody.innerHTML = recent.length
    ? recent
        .map((t) => {
          const m = t.memberId ? findMember(state, t.memberId) : null;
          return `<tr>
            <td><div class="cell-main">${escapeHtml(t.type)}</div><div class="cell-sub">${escapeHtml(t.txNo)} &middot; ${formatDateID(t.date)} &middot; ${escapeHtml(m?.name || 'Kas')}</div></td>
            <td class="num ${t.direction === 'out' ? 'text-danger' : 'text-success'}">${t.direction === 'out' ? '-' : '+'}${formatRupiah(t.amount)}</td>
            <td><span class="badge badge--${t.status === 'Lunas' || t.status === 'Terverifikasi' ? 'success' : 'neutral'}">${escapeHtml(t.status)}</span></td>
            <td><a class="btn btn--secondary btn--sm" href="./laporan.html?q=${encodeURIComponent(t.txNo)}">Detail</a></td>
          </tr>`;
        })
        .join('')
    : emptyRow(4, 'Belum ada transaksi', 'Catat transaksi pertama dari menu Simpanan.', 'receipt');
}

mountPage({
  active: 'dashboard',
  title: 'Dashboard',
  subtitle: 'Ringkasan operasional koperasi',
  searchPlaceholder: 'Cari transaksi, anggota...',
  render,
});
