/* ==========================================================================
   Halaman: Pinjaman
   Pengajuan + simulasi, antrean persetujuan, daftar pinjaman, jadwal angsuran.
   ========================================================================== */

import {
  getState,
  getSettings,
  applyForLoan,
  advanceLoan,
  rejectLoan,
  payInstallment,
  earlyRepay,
  loanOutstanding,
  loanInstallmentAmount,
  installmentPenalty,
  memberOutstanding,
  findMember,
  formatRupiah,
  formatDateID,
  formatNumberInput,
  parseRupiahInput,
  escapeHtml,
  todayISO,
  daysBetween,
  ppapReport,
  loanDpd,
  collectibilityOf,
  LOAN_STATUS,
  MEMBER_STATUS,
} from '../data.js';

import { icon, toast, confirmAction, promptReason, openModal, closeModal, emptyRow, statusBadge } from '../ui.js';
import { mountPage } from '../runner.js';

let selectedLoanId = null;

function render({ main, rerender }) {
  const state = getState();
  const settings = getSettings();
  const activeMembers = state.members.filter((m) => m.status === MEMBER_STATUS.ACTIVE);
  const queue = state.loans.filter((l) => [LOAN_STATUS.SUBMITTED, LOAN_STATUS.SURVEY, LOAN_STATUS.APPROVED].includes(l.status));
  const running = state.loans.filter((l) => l.status === LOAN_STATUS.DISBURSED);
  const totalOutstanding = running.reduce((a, l) => a + loanOutstanding(state, l), 0);
  const ppap = ppapReport();

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h2 class="page-head__title">Pinjaman anggota</h2>
        <p class="page-head__desc">Ajukan, verifikasi, cairkan, dan pantau angsuran pinjaman.</p>
      </div>
    </div>

    <section class="kpi-grid" aria-label="Ringkasan pinjaman">
      <article class="kpi kpi--featured"><div class="kpi__top"><span class="kpi__label">Outstanding pinjaman</span><span class="kpi__icon">${icon('loan')}</span></div><div class="kpi__value">${formatRupiah(totalOutstanding)}</div><div class="kpi__meta">${running.length} pinjaman berjalan</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Antrean verifikasi</span><span class="kpi__icon">${icon('clock')}</span></div><div class="kpi__value">${queue.length}</div><div class="kpi__meta">Diajukan / disurvei / disetujui</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Bunga berjalan</span><span class="kpi__icon">${icon('trending')}</span></div><div class="kpi__value">${settings.loanInterestMonthly.toLocaleString('id-ID')}%</div><div class="kpi__meta">Per bulan, flat</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Plafon standar</span><span class="kpi__icon">${icon('shield')}</span></div><div class="kpi__value">${formatRupiah(settings.loanPlafonMax)}</div><div class="kpi__meta">Tenor maks ${settings.loanTenorMax} bulan</div></article>
    </section>

    <section class="grid grid--split" aria-label="Pengajuan pinjaman">
      <article class="card">
        <header class="card__header">
          <div>
            <h2 class="card__title">Pengajuan pinjaman baru</h2>
            <p class="card__subtitle">Simulasi angsuran diperbarui otomatis.</p>
          </div>
        </header>

        ${
          activeMembers.length === 0
            ? `<div class="alert alert--warning">${icon('alert', 'alert__icon')}<span class="alert__body">Belum ada anggota aktif. Verifikasi anggota terlebih dahulu di Data Master.</span></div>`
            : `<form id="loanForm" novalidate>
          <div class="field">
            <label class="label" for="lnMember">Anggota <span class="req">*</span></label>
            <select id="lnMember" class="select" aria-describedby="lnMemberErr">
              ${activeMembers.map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.memberNo)})</option>`).join('')}
            </select>
            <span class="hint" id="lnPlafonHint"></span>
            <span class="error-text" id="lnMemberErr" role="alert"></span>
          </div>
          <div class="form-grid">
            <div class="field">
              <label class="label" for="lnAmount">Nominal pinjaman (Rp) <span class="req">*</span></label>
              <input id="lnAmount" class="input" inputmode="numeric" value="10.000.000" aria-describedby="lnAmountErr" />
              <span class="error-text" id="lnAmountErr" role="alert"></span>
            </div>
            <div class="field">
              <label class="label" for="lnTenor">Tenor (bulan) <span class="req">*</span></label>
              <select id="lnTenor" class="select">
                ${[3, 6, 12, 24, 36].filter((t) => t <= settings.loanTenorMax).map((t) => `<option value="${t}" ${t === 12 ? 'selected' : ''}>${t} bulan</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-grid">
            <div class="field">
              <label class="label" for="lnType">Jenis pinjaman</label>
              <select id="lnType" class="select">
                <option>Modal Kerja Mikro</option>
                <option>Pinjaman Multiguna</option>
                <option>Pendidikan &amp; Kesehatan</option>
                <option>Renovasi Rumah</option>
              </select>
            </div>
            <div class="field">
              <label class="label" for="lnPurpose">Tujuan pemakaian</label>
              <input id="lnPurpose" class="input" maxlength="120" placeholder="Contoh: tambahan modal warung" />
            </div>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn--primary">${icon('check', 'btn__icon')} Ajukan ke antrean</button>
          </div>
        </form>`
        }
      </article>

      <aside class="sim" aria-label="Simulasi angsuran">
        <div>
          <div class="sim__eyebrow">Estimasi angsuran per bulan</div>
          <div class="sim__amount" id="simAmount">Rp0</div>
          <div class="sim__note" id="simNote"></div>
        </div>
        <div>
          <div class="sim__legend" style="justify-content:space-between; margin-bottom:6px">
            <span><i style="background:#9ef0b4"></i>Pokok</span>
            <span><i style="background:#f6cf6f"></i>Bunga</span>
          </div>
          <div class="sim__bar">
            <div class="sim__bar-seg sim__bar-seg--principal" id="simBarPokok" style="width: 80%"></div>
            <div class="sim__bar-seg sim__bar-seg--interest" id="simBarBunga" style="width: 20%"></div>
          </div>
        </div>
        <div class="sim__rows">
          <div class="sim__row"><span>Pokok pinjaman</span><strong id="simPokok">Rp0</strong></div>
          <div class="sim__row"><span>Total bunga</span><strong id="simBunga">Rp0</strong></div>
          <div class="sim__row" style="border-top:1px solid rgba(255,255,255,.18); padding-top:8px"><span>Total pengembalian</span><strong id="simTotal">Rp0</strong></div>
        </div>
      </aside>
    </section>

    <section class="card" aria-labelledby="queueTitle">
      <header class="card__header">
        <div>
          <h2 id="queueTitle" class="card__title">Antrean pengajuan</h2>
          <p class="card__subtitle">Alur: diajukan &rarr; disurvei &rarr; disetujui &rarr; dicairkan</p>
        </div>
      </header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>No. / Anggota</th><th>Produk</th><th class="num">Nominal</th><th>Tenor</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody id="queueBody"></tbody>
        </table>
      </div>
    </section>

    <section class="card" aria-labelledby="runningTitle">
      <header class="card__header">
        <div>
          <h2 id="runningTitle" class="card__title">Pinjaman berjalan</h2>
          <p class="card__subtitle">Klik kelola untuk melihat jadwal angsuran dan melakukan pembayaran.</p>
        </div>
      </header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>No. / Anggota</th><th class="num">Pokok</th><th class="num">Outstanding</th><th>Angsuran/bln</th><th>Progress</th><th>Aksi</th></tr></thead>
          <tbody id="runningBody"></tbody>
        </table>
      </div>
    </section>

    <!-- Modal jadwal angsuran -->
    <div id="scheduleModal" class="modal" role="dialog" aria-modal="true" aria-labelledby="scheduleTitle" aria-hidden="true">
      <div class="modal__dialog modal__dialog--wide">
        <div class="modal__header">
          <h3 id="scheduleTitle" class="modal__title">Jadwal angsuran</h3>
          <button type="button" class="modal__close" data-close-modal="scheduleModal" aria-label="Tutup">${icon('close')}</button>
        </div>
        <div class="modal__body" id="scheduleBody"></div>
        <div class="modal__footer">
          <button type="button" class="btn btn--secondary" data-close-modal="scheduleModal">Tutup</button>
          <button type="button" class="btn btn--success" id="btnEarlyRepay" hidden>${icon('loan', 'btn__icon')} Pelunasan dipercepat</button>
        </div>
      </div>
    </div>

    <section class="card" aria-labelledby="ppapTitle">
      <header class="card__header">
        <div>
          <h2 id="ppapTitle" class="card__title">Kolektibilitas &amp; PPAP</h2>
          <p class="card__subtitle">Penyisihan penyusutan aktiva produktif berdasarkan hari tunggakan (DPD).</p>
        </div>
        <div class="row row--wrap">
          <span class="badge badge--neutral">Outstanding ${formatRupiah(ppap.totalOutstanding)}</span>
          <span class="badge badge--warning">Cadangan ${formatRupiah(ppap.totalReserve)}</span>
        </div>
      </header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Anggota / Pinjaman</th><th class="num">Outstanding</th><th class="num">DPD</th><th>Kolektibilitas</th><th class="num">% PPAP</th><th class="num">Cadangan</th></tr></thead>
          <tbody>
            ${ppap.rows
              .sort((a, b) => b.dpd - a.dpd)
              .map(
                (r) => `<tr class="pps-row--${r.col.color}">
                  <td><div class="cell-main">${escapeHtml(r.member?.name || '-')}</div><div class="cell-sub">${escapeHtml(r.loan.loanNo)}</div></td>
                  <td class="num">${formatRupiah(r.outstanding)}</td>
                  <td class="num">${r.dpd}</td>
                  <td><span class="badge badge--${r.col.color}">${r.col.label}</span></td>
                  <td class="num">${r.col.ppapPct}%</td>
                  <td class="num">${formatRupiah(r.reserve)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
          <tfoot>
            <tr><td>Total</td><td class="num">${formatRupiah(ppap.totalOutstanding)}</td><td></td><td></td><td></td><td class="num">${formatRupiah(ppap.totalReserve)}</td></tr>
          </tfoot>
        </table>
      </div>
      <div class="alert alert--info" style="margin-top:14px">${icon('info', 'alert__icon')}<span class="alert__body">Standar kolektibilitas: Lancar (0 hari) 0,5% · DPK (1-30) 10% · Kurang Lancar (31-60) 20% · Diragukan (61-90) 50% · Macet (&gt;90) 100%.</span></div>
    </section>
  `;

  /* --- Simulasi --- */
  const amountInput = document.getElementById('lnAmount');
  const tenorSelect = document.getElementById('lnTenor');
  const memberSelect = document.getElementById('lnMember');

  const updateSim = () => {
    const amount = parseRupiahInput(amountInput.value);
    const tenor = Number(tenorSelect.value) || 12;
    const interest = amount * (settings.loanInterestMonthly / 100) * tenor;
    const total = amount + interest;
    const monthly = Math.round(total / tenor);
    document.getElementById('simAmount').textContent = formatRupiah(monthly);
    document.getElementById('simPokok').textContent = formatRupiah(amount);
    document.getElementById('simBunga').textContent = formatRupiah(interest);
    document.getElementById('simTotal').textContent = formatRupiah(total);
    const pokokPct = total > 0 ? (amount / total) * 100 : 80;
    document.getElementById('simBarPokok').style.width = `${pokokPct.toFixed(1)}%`;
    document.getElementById('simBarBunga').style.width = `${(100 - pokokPct).toFixed(1)}%`;
    document.getElementById('simNote').textContent = `Bunga ${settings.loanInterestMonthly.toLocaleString('id-ID')}% flat per bulan x ${tenor} bulan`;

    if (memberSelect) {
      const m = findMember(state, memberSelect.value);
      if (m) {
        const avail = Math.max(0, m.plafonMaksimal - memberOutstanding(state, m.id));
        document.getElementById('lnPlafonHint').textContent = `Sisa plafon ${m.name}: ${formatRupiah(avail)}.`;
      }
    }
  };

  if (amountInput) {
    amountInput.addEventListener('input', () => {
      const raw = parseRupiahInput(amountInput.value);
      amountInput.value = formatNumberInput(raw);
      updateSim();
    });
    tenorSelect.addEventListener('change', updateSim);
    memberSelect.addEventListener('change', updateSim);
    updateSim();

    document.getElementById('loanForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = parseRupiahInput(amountInput.value);
      const res = applyForLoan({
        memberId: memberSelect.value,
        amount,
        tenor: Number(tenorSelect.value),
        loanType: document.getElementById('lnType').value,
        purpose: document.getElementById('lnPurpose').value,
      });
      if (!res.ok) {
        document.getElementById('lnAmountErr').textContent = res.message;
        toast(res.message, 'error');
        return;
      }
      toast(`Pengajuan ${res.loan.loanNo} (${formatRupiah(res.loan.amount)}) masuk antrean.`);
      rerender();
    });
  }

  /* --- Antrean --- */
  const queueBody = document.getElementById('queueBody');
  queueBody.innerHTML = queue.length
    ? queue
        .map((l) => {
          const m = findMember(state, l.memberId);
          const action = l.status === LOAN_STATUS.APPROVED ? 'Cairkan' : l.status === LOAN_STATUS.SURVEY ? 'Setujui' : 'Survei';
          return `<tr>
            <td><div class="cell-main">${escapeHtml(m?.name || '-')}</div><div class="cell-sub">${escapeHtml(l.loanNo)}</div></td>
            <td>${escapeHtml(l.loanType)}</td>
            <td class="num">${formatRupiah(l.amount)}</td>
            <td>${l.tenor} bln</td>
            <td>${statusBadge(l.status)}</td>
            <td><div class="cell-actions">
              <button class="btn btn--primary btn--sm" data-advance="${l.id}">${action}</button>
              <button class="btn btn--danger-outline btn--sm" data-reject-loan="${l.id}">Tolak</button>
            </div></td>
          </tr>`;
        })
        .join('')
    : emptyRow(6, 'Antrean kosong', 'Belum ada pengajuan yang menunggu.', 'check');

  queueBody.querySelectorAll('[data-advance]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const loan = state.loans.find((l) => l.id === btn.dataset.advance);
      if (loan?.status === LOAN_STATUS.APPROVED) {
        const yes = await confirmAction({
          title: 'Cairkan pinjaman',
          message: `Cairkan ${formatRupiah(loan.amount)} untuk ${findMember(state, loan.memberId)?.name}? Kas berkurang dan jadwal angsuran akan dibuat.`,
          confirmLabel: 'Cairkan dana',
        });
        if (!yes) return;
      }
      const res = advanceLoan(btn.dataset.advance);
      toast(res.ok ? `${res.loan.loanNo} -> ${res.loan.status}.` : res.message, res.ok ? 'success' : 'error');
      if (res.ok) rerender();
    })
  );

  queueBody.querySelectorAll('[data-reject-loan]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const reason = await promptReason({ title: 'Tolak pengajuan', label: 'Alasan penolakan (opsional)' });
      if (reason === null) return;
      const res = rejectLoan(btn.dataset.rejectLoan, reason);
      toast(res.ok ? 'Pengajuan ditolak.' : res.message, res.ok ? 'success' : 'error');
      if (res.ok) rerender();
    })
  );

  /* --- Berjalan --- */
  const runningBody = document.getElementById('runningBody');
  runningBody.innerHTML = running.length
    ? running
        .map((l) => {
          const m = findMember(state, l.memberId);
          const paid = state.installments.filter((i) => i.loanId === l.id && i.status === 'Dibayar').length;
          const pct = Math.round((paid / l.tenor) * 100);
          return `<tr>
            <td><div class="cell-main">${escapeHtml(m?.name || '-')}</div><div class="cell-sub">${escapeHtml(l.loanNo)}</div></td>
            <td class="num">${formatRupiah(l.amount)}</td>
            <td class="num">${formatRupiah(loanOutstanding(state, l))}</td>
            <td class="num">${formatRupiah(loanInstallmentAmount(l))}</td>
            <td style="min-width:130px"><div class="progress"><div class="progress__bar" style="width:${pct}%"></div></div><div class="cell-sub">${paid}/${l.tenor} angsuran</div></td>
            <td><button class="btn btn--secondary btn--sm" data-schedule="${l.id}">Kelola</button></td>
          </tr>`;
        })
        .join('')
    : emptyRow(6, 'Belum ada pinjaman berjalan', 'Cairkan pengajuan untuk memulai.', 'loan');

  runningBody.querySelectorAll('[data-schedule]').forEach((btn) =>
    btn.addEventListener('click', () => openSchedule(btn.dataset.schedule))
  );

  function openSchedule(loanId) {
    selectedLoanId = loanId;
    const loan = state.loans.find((l) => l.id === loanId);
    if (!loan) return;
    const m = findMember(state, loan.memberId);
    const insts = state.installments.filter((i) => i.loanId === loanId).sort((a, b) => a.seq - b.seq);

    document.getElementById('scheduleTitle').textContent = `Angsuran ${loan.loanNo} - ${m?.name || ''}`;
    document.getElementById('scheduleBody').innerHTML = `
      <div class="detail-hero">
        <span class="avatar avatar--lg avatar--primary">${escapeHtml((m?.name || 'A').slice(0, 2).toUpperCase())}</span>
        <div>
          <div class="detail-hero__name">${escapeHtml(m?.name || '-')}</div>
          <div class="detail-hero__meta">Pokok ${formatRupiah(loan.amount)} &middot; ${loan.tenor} bln &middot; bunga ${loan.interestMonthly}%/bln</div>
        </div>
        <div style="margin-left:auto;text-align:right">
          <div class="eyebrow">Outstanding</div>
          <div class="strong num" style="font-size:16px">${formatRupiah(loanOutstanding(state, loan))}</div>
        </div>
      </div>
      <div class="table-wrap table-wrap--plain" style="max-height:380px">
        <table class="data-table" style="min-width:560px">
          <thead><tr><th>Ke</th><th>Jatuh tempo</th><th class="num">Tagihan</th><th class="num">Denda</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${insts
              .map((i) => {
                const penalty = installmentPenalty(i);
                const late = i.status !== 'Dibayar' && daysBetween(i.dueDate, todayISO()) > 0;
                return `<tr>
                  <td>${i.seq}</td>
                  <td>${formatDateID(i.dueDate)}${late ? ' <span class="badge badge--danger">Telat</span>' : ''}</td>
                  <td class="num">${formatRupiah(i.amountDue)}</td>
                  <td class="num ${penalty > 0 ? 'text-danger' : ''}">${penalty > 0 ? formatRupiah(penalty) : '-'}</td>
                  <td>${i.status === 'Dibayar' ? '<span class="badge badge--success">Dibayar</span>' : '<span class="badge badge--neutral">Belum</span>'}</td>
                  <td>${i.status === 'Dibayar' ? '' : `<button class="btn btn--success btn--sm" data-pay="${i.id}">Bayar</button>`}</td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    const earlyBtn = document.getElementById('btnEarlyRepay');
    const remaining = insts.filter((i) => i.status !== 'Dibayar');
    earlyBtn.hidden = remaining.length === 0;
    earlyBtn.onclick = async () => {
      const total = remaining.reduce((a, i) => a + i.amountDue + installmentPenalty(i), 0);
      const yes = await confirmAction({ title: 'Pelunasan dipercepat', message: `Bayar sisa ${remaining.length} angsuran sebesar ${formatRupiah(total)} sekarang?`, confirmLabel: 'Lunasi' });
      if (!yes) return;
      const res = earlyRepay(loanId);
      toast(res.ok ? `Pinjaman dilunasi ${formatRupiah(res.total)}.` : res.message, res.ok ? 'success' : 'error');
      if (res.ok) {
        closeModal('scheduleModal');
        rerender();
      }
    };

    document.querySelectorAll('[data-pay]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const res = payInstallment(btn.dataset.pay);
        toast(res.ok ? `Angsuran dibayar ${formatRupiah(res.tx.amount)}.` : res.message, res.ok ? 'success' : 'error');
        if (res.ok) {
          closeModal('scheduleModal');
          rerender();
        }
      })
    );

    openModal('scheduleModal');
  }
}

mountPage({
  active: 'pinjaman',
  title: 'Pinjaman',
  subtitle: 'Pengajuan, pencairan, dan angsuran',
  searchPlaceholder: 'Cari pinjaman...',
  adminOnly: true,
  render,
});
