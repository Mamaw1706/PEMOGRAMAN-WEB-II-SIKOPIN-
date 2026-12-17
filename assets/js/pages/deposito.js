/* ==========================================================================
   Halaman: Deposito Berjangka
   Penempatan deposito, bunga berjalan, jatuh tempo, pencairan, dan passbook.
   ========================================================================== */

import {
  getState,
  listProducts,
  placeDeposit,
  withdrawDeposit,
  depositInterest,
  findMember,
  formatRupiah,
  formatDateID,
  escapeHtml,
  todayISO,
  daysBetween,
  MEMBER_STATUS,
} from '../data.js';

import { icon, toast, confirmAction, openModal, closeModal, emptyRow, statusBadge } from '../ui.js';
import { mountPage } from '../runner.js';

let statusFilter = 'Aktif';

function render({ main, rerender }) {
  const state = getState();
  const products = listProducts('deposito').filter((p) => p.active);
  const activeMembers = state.members.filter((m) => m.status === MEMBER_STATUS.ACTIVE);
  const all = state.deposits;
  const filtered = all.filter((d) => (statusFilter === 'semua' ? true : d.status === statusFilter));
  const activeTotal = all.filter((d) => d.status === 'Aktif').reduce((a, d) => a + d.amount, 0);
  const interestAccrued = all.filter((d) => d.status === 'Aktif').reduce((a, d) => a + depositInterest(d), 0);
  const maturingSoon = all.filter((d) => d.status === 'Aktif' && daysBetween(todayISO(), d.maturityDate) <= 30 && daysBetween(todayISO(), d.maturityDate) >= 0);

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h2 class="page-head__title">Deposito berjangka</h2>
        <p class="page-head__desc">Simpanan berjangka anggota dengan bunga tetap per bulan.</p>
      </div>
    </div>

    <section class="kpi-grid" aria-label="Ringkasan deposito">
      <article class="kpi kpi--featured"><div class="kpi__top"><span class="kpi__label">Total deposito aktif</span><span class="kpi__icon">${icon('wallet')}</span></div><div class="kpi__value">${formatRupiah(activeTotal)}</div><div class="kpi__meta">${all.filter((d) => d.status === 'Aktif').length} rekening</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Bunga berjalan</span><span class="kpi__icon">${icon('trending')}</span></div><div class="kpi__value">${formatRupiah(interestAccrued)}</div><div class="kpi__meta">Dihitung sampai hari ini</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Jatuh tempo ≤ 30 hari</span><span class="kpi__icon">${icon('calendar')}</span></div><div class="kpi__value">${maturingSoon.length}</div><div class="kpi__meta">Perlu konfirmasi perpanjangan</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Sudah dicairkan</span><span class="kpi__icon">${icon('check')}</span></div><div class="kpi__value">${all.filter((d) => d.status === 'Cair').length}</div><div class="kpi__meta">Riwayat pencairan</div></article>
    </section>

    <section class="grid grid--split">
      <article class="card">
        <header class="card__header">
          <div><h2 class="card__title">Rekening deposito</h2><p class="card__subtitle">Kelola penempatan dan pencairan.</p></div>
          <div class="seg" role="tablist" aria-label="Filter status deposito">
            ${['Aktif', 'Cair', 'semua'].map((f) => `<button type="button" class="seg__btn ${statusFilter === f ? 'seg__btn--active' : ''}" data-dep-filter="${f}" role="tab" aria-selected="${statusFilter === f}">${f === 'semua' ? 'Semua' : f}</button>`).join('')}
          </div>
        </header>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>No. / Anggota</th><th class="num">Nominal</th><th>Bunga</th><th>Jatuh tempo</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody id="depositsBody"></tbody>
          </table>
        </div>
      </article>

      <article class="card">
        <header class="card__header"><div><h2 class="card__title">Buka deposito baru</h2><p class="card__subtitle">Dana diambil dari simpanan sukarela anggota.</p></div></header>
        <form id="depositForm" novalidate>
          <div class="field">
            <label class="label" for="dpMember">Anggota <span class="req">*</span></label>
            <select id="dpMember" class="select">
              <option value="">Pilih anggota...</option>
              ${activeMembers.map((m) => `<option value="${m.id}">${escapeHtml(m.name)} (${escapeHtml(m.memberNo)}) - sukarela ${formatRupiah(m.simpananSukarela)}</option>`).join('')}
            </select>
            <span class="error-text" id="dpMemberErr" role="alert"></span>
          </div>
          <div class="field">
            <label class="label" for="dpProduct">Produk deposito <span class="req">*</span></label>
            <select id="dpProduct" class="select">
              ${products.map((p) => `<option value="${p.id}">${escapeHtml(p.name)} - ${p.interestMonthly}%/bln, ${p.tenor} bulan</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="label" for="dpAmount">Nominal (Rp) <span class="req">*</span></label>
            <input id="dpAmount" class="input" inputmode="numeric" placeholder="0" />
            <span class="hint" id="dpAmountHint"></span>
            <span class="error-text" id="dpAmountErr" role="alert"></span>
          </div>
          <div class="alert alert--info" id="dpPreview" hidden>${icon('info', 'alert__icon')}<span class="alert__body" data-preview-text></span></div>
          <div class="form-actions">
            <button type="submit" class="btn btn--primary">${icon('check', 'btn__icon')} Buka deposito</button>
          </div>
        </form>
      </article>
    </section>

    <!-- Modal buku simpanan (passbook) -->
    <div id="passbookModal" class="modal" role="dialog" aria-modal="true" aria-labelledby="passbookTitle" aria-hidden="true">
      <div class="modal__dialog">
        <div class="modal__header">
          <h3 id="passbookTitle" class="modal__title">Buku simpanan</h3>
          <button type="button" class="modal__close" data-close-modal="passbookModal" aria-label="Tutup">${icon('close')}</button>
        </div>
        <div class="modal__body" id="passbookBody"></div>
        <div class="modal__footer">
          <button type="button" class="btn btn--secondary" data-close-modal="passbookModal">Tutup</button>
          <button type="button" class="btn btn--primary" id="btnPrintPassbook">${icon('print', 'btn__icon')} Cetak</button>
        </div>
      </div>
    </div>
  `;

  const body = document.getElementById('depositsBody');
  body.innerHTML = filtered.length
    ? filtered
        .map((d) => {
          const m = findMember(state, d.memberId);
          const interest = d.status === 'Aktif' ? depositInterest(d) : d.interestPaid || 0;
          return `<tr>
            <td><div class="cell-main">${escapeHtml(d.depositNo)}</div><div class="cell-sub">${escapeHtml(m?.name || '-')}</div></td>
            <td class="num">${formatRupiah(d.amount)}</td>
            <td>${d.interestMonthly}%/bln<div class="cell-sub">${d.tenor} bulan / ${formatRupiah(interest)}</div></td>
            <td class="nowrap">${formatDateID(d.maturityDate)}</td>
            <td>${statusBadge(d.status === 'Aktif' ? 'Aktif' : 'Lunas').replace('Aktif', d.status === 'Aktif' ? 'Aktif' : 'Dicairkan')}</td>
            <td><div class="cell-actions">
              <button class="btn btn--secondary btn--sm" data-passbook="${d.id}">Buku</button>
              ${d.status === 'Aktif' ? `<button class="btn btn--success btn--sm" data-withdraw="${d.id}">Cairkan</button>` : ''}
            </div></td>
          </tr>`;
        })
        .join('')
    : emptyRow(6, 'Tidak ada deposito', 'Buka deposito baru dari formulir.', 'wallet');

  document.querySelectorAll('[data-dep-filter]').forEach((btn) =>
    btn.addEventListener('click', () => {
      statusFilter = btn.dataset.depFilter;
      rerender();
    })
  );

  document.querySelectorAll('[data-withdraw]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const dep = state.deposits.find((d) => d.id === btn.dataset.withdraw);
      const interest = depositInterest(dep);
      const yes = await confirmAction({
        title: 'Cairkan deposito',
        message: `Cairkan ${formatRupiah(dep.amount)} + bunga ${formatRupiah(interest)} = ${formatRupiah(dep.amount + interest)} untuk ${findMember(state, dep.memberId)?.name}?`,
        confirmLabel: 'Cairkan',
      });
      if (!yes) return;
      const res = withdrawDeposit(dep.id);
      toast(res.ok ? `Deposito dicairkan ${formatRupiah(res.total)}.` : res.message, res.ok ? 'success' : 'error');
      if (res.ok) rerender();
    })
  );

  document.querySelectorAll('[data-passbook]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const dep = state.deposits.find((d) => d.id === btn.dataset.passbook);
      const m = findMember(state, dep.memberId);
      const product = state.products.find((p) => p.id === dep.productId);
      const interest = dep.status === 'Aktif' ? depositInterest(dep) : dep.interestPaid || 0;
      document.getElementById('passbookTitle').textContent = `Buku simpanan ${dep.depositNo}`;
      document.getElementById('passbookBody').innerHTML = `
        <div class="receipt" id="passbookPrint">
          <div class="receipt__head">
            <div class="receipt__brand">${escapeHtml(state.settings.coopName)}</div>
            <div class="receipt__sub">${escapeHtml(state.settings.address)}</div>
          </div>
          <dl style="margin:0">
            <div class="receipt__row"><dt>Pemegang</dt><dd>${escapeHtml(m?.name || '-')} (${escapeHtml(m?.memberNo || '-')})</dd></div>
            <div class="receipt__row"><dt>Nomor deposito</dt><dd>${escapeHtml(dep.depositNo)}</dd></div>
            <div class="receipt__row"><dt>Produk</dt><dd>${escapeHtml(product?.name || '-')}</dd></div>
            <div class="receipt__row"><dt>Tanggal penempatan</dt><dd>${formatDateID(dep.startDate)}</dd></div>
            <div class="receipt__row"><dt>Jatuh tempo</dt><dd>${formatDateID(dep.maturityDate)}</dd></div>
            <div class="receipt__row"><dt>Nominal pokok</dt><dd>${formatRupiah(dep.amount)}</dd></div>
            <div class="receipt__row"><dt>Bunga ${dep.interestMonthly}%/bln</dt><dd>${formatRupiah(interest)}</dd></div>
            <div class="receipt__row receipt__total"><dt>Nilai saat dicairkan</dt><dd>${formatRupiah(dep.amount + interest)}</dd></div>
            <div class="receipt__row"><dt>Status</dt><dd>${escapeHtml(dep.status)}</dd></div>
          </dl>
          <div class="receipt__foot">Dicetak ${formatDateID(todayISO())} · ${escapeHtml(state.settings.appName)}</div>
        </div>
      `;
      openModal('passbookModal');
      document.getElementById('btnPrintPassbook').onclick = () => {
        document.body.classList.add('print-passbook');
        window.print();
        setTimeout(() => document.body.classList.remove('print-passbook'), 500);
      };
    })
  );

  const memberSel = document.getElementById('dpMember');
  const productSel = document.getElementById('dpProduct');
  const amountInput = document.getElementById('dpAmount');

  const updatePreview = () => {
    const m = findMember(state, memberSel.value);
    const product = state.products.find((p) => p.id === productSel.value);
    const amount = Number(String(amountInput.value).replace(/[^\d]/g, '')) || 0;
    const hint = document.getElementById('dpAmountHint');
    if (product) hint.textContent = `Minimal ${formatRupiah(product.minAmount)} · bunga ${product.interestMonthly}%/bulan · ${product.tenor} bulan`;
    const preview = document.getElementById('dpPreview');
    const slot = preview.querySelector('[data-preview-text]');
    if (product && amount > 0) {
      preview.hidden = false;
      const est = Math.round(amount * (product.interestMonthly / 100) * product.tenor);
      slot.textContent = `Estimasi bunga ${product.tenor} bulan: ${formatRupiah(est)}. Nilai saat jatuh tempo ${formatRupiah(amount + est)}.${m ? ` Sisa sukarela ${m.name}: ${formatRupiah(m.simpananSukarela)}.` : ''}`;
    } else {
      preview.hidden = true;
    }
  };
  [memberSel, productSel, amountInput].forEach((el) => el.addEventListener('input', updatePreview));
  memberSel.addEventListener('change', updatePreview);
  productSel.addEventListener('change', updatePreview);
  amountInput.addEventListener('input', () => {
    const raw = Number(String(amountInput.value).replace(/[^\d]/g, '')) || 0;
    amountInput.value = raw ? raw.toLocaleString('id-ID') : '';
  });
  updatePreview();

  document.getElementById('depositForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const memberErr = document.getElementById('dpMemberErr');
    memberErr.textContent = memberSel.value ? '' : 'Pilih anggota terlebih dahulu.';
    if (!memberSel.value) return;
    const amount = Number(String(amountInput.value).replace(/[^\d]/g, '')) || 0;
    const res = placeDeposit({ memberId: memberSel.value, productId: productSel.value, amount });
    if (!res.ok) {
      document.getElementById('dpAmountErr').textContent = res.message;
      return;
    }
    toast(`Deposito ${res.deposit.depositNo} dibuka ${formatRupiah(res.deposit.amount)}.`);
    rerender();
  });
}

mountPage({
  active: 'deposito',
  title: 'Deposito',
  subtitle: 'Simpanan berjangka dan bunga anggota',
  searchPlaceholder: 'Cari deposito...',
  adminOnly: true,
  render,
});
