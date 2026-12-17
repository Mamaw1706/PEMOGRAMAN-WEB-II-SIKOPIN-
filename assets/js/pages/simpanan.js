/* ==========================================================================
   Halaman: Simpanan
   Setoran / penarikan, rekap per anggota, dan riwayat transaksi simpanan.
   ========================================================================== */

import {
  getState,
  getSettings,
  recordTransaction,
  memberTotalSimpanan,
  formatRupiah,
  formatDateID,
  escapeHtml,
  formatNumberInput,
  parseRupiahInput,
  MEMBER_STATUS,
  findMember,
} from '../data.js';

import { icon, toast, emptyRow } from '../ui.js';
import { mountPage } from '../runner.js';

function render({ main, rerender }) {
  const state = getState();
  const settings = getSettings();
  const activeMembers = state.members.filter((m) => m.status === MEMBER_STATUS.ACTIVE);

  const totals = state.members.reduce(
    (acc, m) => {
      acc.pokok += m.simpananPokok;
      acc.wajib += m.simpananWajib;
      acc.sukarela += m.simpananSukarela;
      return acc;
    },
    { pokok: 0, wajib: 0, sukarela: 0 }
  );

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h2 class="page-head__title">Simpanan anggota</h2>
        <p class="page-head__desc">Catat setoran atau penarikan, lalu tinjau saldo tiap anggota.</p>
      </div>
    </div>

    <section class="kpi-grid" aria-label="Rekap simpanan">
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Simpanan pokok</span><span class="kpi__icon">${icon('wallet')}</span></div><div class="kpi__value">${formatRupiah(totals.pokok)}</div><div class="kpi__meta">Setoran awal keanggotaan</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Simpanan wajib</span><span class="kpi__icon">${icon('calendar')}</span></div><div class="kpi__value">${formatRupiah(totals.wajib)}</div><div class="kpi__meta">Iuran rutin anggota</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Simpanan sukarela</span><span class="kpi__icon">${icon('trending')}</span></div><div class="kpi__value">${formatRupiah(totals.sukarela)}</div><div class="kpi__meta">Dapat ditarik sesuai aturan</div></article>
      <article class="kpi kpi--featured"><div class="kpi__top"><span class="kpi__label">Total simpanan</span><span class="kpi__icon">${icon('database')}</span></div><div class="kpi__value">${formatRupiah(totals.pokok + totals.wajib + totals.sukarela)}</div><div class="kpi__meta">${state.members.length} anggota terdaftar</div></article>
    </section>

    <section class="grid grid--split" aria-label="Form transaksi dan rekap anggota">
      <article class="card">
        <header class="card__header">
          <div>
            <h2 class="card__title">Catat transaksi simpanan</h2>
            <p class="card__subtitle">Setoran menambah saldo, penarikan mengurangi simpanan sukarela.</p>
          </div>
        </header>

        <form id="savingsForm" novalidate>
          <div class="field">
            <label class="label" for="svMember">Anggota <span class="req">*</span></label>
            <select id="svMember" class="select" aria-describedby="svMemberErr">
              <option value="">Pilih anggota aktif...</option>
              ${activeMembers.map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.memberNo)})</option>`).join('')}
            </select>
            <span class="error-text" id="svMemberErr" role="alert"></span>
          </div>

          <div class="form-grid">
            <div class="field">
              <label class="label" for="svCategory">Jenis transaksi <span class="req">*</span></label>
              <select id="svCategory" class="select">
                <option value="simpanan-wajib">Setoran simpanan wajib (${formatRupiah(settings.simpananWajib)})</option>
                <option value="simpanan-sukarela">Setoran simpanan sukarela</option>
                <option value="simpanan-pokok">Setoran simpanan pokok (${formatRupiah(settings.simpananPokok)})</option>
                <option value="penarikan">Penarikan simpanan sukarela</option>
              </select>
            </div>
            <div class="field">
              <label class="label" for="svChannel">Metode <span class="req">*</span></label>
              <select id="svChannel" class="select">
                <option>Tunai Teller Pusat</option>
                <option>Transfer Bank BCA</option>
                <option>Transfer Bank Mandiri</option>
                <option>QRIS KopKita Mobile</option>
              </select>
            </div>
          </div>

          <div class="form-grid">
            <div class="field">
              <label class="label" for="svAmount">Nominal (Rp) <span class="req">*</span></label>
              <input id="svAmount" class="input" inputmode="numeric" placeholder="0" autocomplete="off" aria-describedby="svAmountHint svAmountErr" />
              <span class="hint" id="svAmountHint">Minimal Rp1.000. Ketik angka saja.</span>
              <span class="error-text" id="svAmountErr" role="alert"></span>
            </div>
            <div class="field">
              <label class="label" for="svDate">Tanggal <span class="req">*</span></label>
              <input id="svDate" type="date" class="input" />
              <span class="error-text" id="svDateErr" role="alert"></span>
            </div>
          </div>

          <div class="field">
            <label class="label" for="svNotes">Keterangan</label>
            <input id="svNotes" class="input" maxlength="120" placeholder="Opsional: periode atau catatan" />
          </div>

          <div class="alert alert--info" id="svBalanceHint" hidden>
            ${icon('info', 'alert__icon')}
            <span class="alert__body" data-balance-text></span>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn--primary">${icon('check', 'btn__icon')} Simpan transaksi</button>
            <button type="reset" class="btn btn--secondary">Bersihkan</button>
          </div>
        </form>
      </article>

      <article class="card">
        <header class="card__header">
          <div>
            <h2 class="card__title">Saldo per anggota</h2>
            <p class="card__subtitle">Pokok, wajib, sukarela, dan total</p>
          </div>
        </header>
        <div class="table-wrap table-wrap--plain" style="max-height:420px">
          <table class="data-table" style="min-width:420px">
            <thead><tr><th>Anggota</th><th class="num">Pokok</th><th class="num">Wajib</th><th class="num">Sukarela</th><th class="num">Total</th></tr></thead>
            <tbody id="balancesBody"></tbody>
          </table>
        </div>
      </article>
    </section>

    <section class="card" aria-labelledby="savingsHistoryTitle">
      <header class="card__header">
        <div>
          <h2 id="savingsHistoryTitle" class="card__title">Riwayat transaksi simpanan</h2>
          <p class="card__subtitle">Setoran, penarikan, dan pencairan terbaru</p>
        </div>
      </header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>No. Transaksi</th><th>Tanggal</th><th>Anggota</th><th>Jenis</th><th>Metode</th><th class="num">Nominal</th></tr></thead>
          <tbody id="savingsHistoryBody"></tbody>
        </table>
      </div>
    </section>
  `;

  const amountInput = document.getElementById('svAmount');
  const memberSelect = document.getElementById('svMember');
  const categorySelect = document.getElementById('svCategory');
  const dateInput = document.getElementById('svDate');
  dateInput.value = new Date().toISOString().slice(0, 10);

  amountInput.addEventListener('input', () => {
    const raw = parseRupiahInput(amountInput.value);
    amountInput.value = formatNumberInput(raw);
    updateBalanceHint();
  });

  const updateBalanceHint = () => {
    const m = findMember(state, memberSelect.value);
    const box = document.getElementById('svBalanceHint');
    const slot = box?.querySelector('[data-balance-text]');
    if (!m || !slot) {
      if (box) box.hidden = true;
      return;
    }
    box.hidden = false;
    slot.textContent = `Saldo ${m.name}: pokok ${formatRupiah(m.simpananPokok)}, wajib ${formatRupiah(m.simpananWajib)}, sukarela ${formatRupiah(m.simpananSukarela)}. Total ${formatRupiah(memberTotalSimpanan(m))}.`;
  };
  memberSelect.addEventListener('change', updateBalanceHint);

  document.getElementById('savingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const okMember = document.getElementById('svMemberErr');
    okMember.textContent = memberSelect.value ? '' : 'Pilih anggota terlebih dahulu.';
    memberSelect.toggleAttribute('aria-invalid', !memberSelect.value);
    if (!memberSelect.value) return;

    const amount = parseRupiahInput(amountInput.value);
    const amountErr = document.getElementById('svAmountErr');
    if (amount < 1000) {
      amountErr.textContent = 'Nominal minimal Rp1.000.';
      amountInput.setAttribute('aria-invalid', 'true');
      return;
    }
    amountErr.textContent = '';
    amountInput.removeAttribute('aria-invalid');

    const category = categorySelect.value;
    const res = recordTransaction({
      memberId: memberSelect.value,
      category,
      amount,
      channel: document.getElementById('svChannel').value,
      notes: document.getElementById('svNotes').value,
      date: dateInput.value,
    });

    if (!res.ok) {
      amountErr.textContent = res.message;
      amountInput.setAttribute('aria-invalid', 'true');
      toast(res.message, 'error');
      return;
    }
    toast(`${res.tx.type} ${formatRupiah(amount)} tersimpan (${res.tx.txNo}).`);
    rerender();
  });

  const balancesBody = document.getElementById('balancesBody');
  balancesBody.innerHTML = state.members.length
    ? state.members
        .map(
          (m) => `<tr>
            <td><div class="cell-main">${escapeHtml(m.name)}</div><div class="cell-sub">${escapeHtml(m.memberNo)}</div></td>
            <td class="num">${formatRupiah(m.simpananPokok)}</td>
            <td class="num">${formatRupiah(m.simpananWajib)}</td>
            <td class="num">${formatRupiah(m.simpananSukarela)}</td>
            <td class="num"><strong>${formatRupiah(memberTotalSimpanan(m))}</strong></td>
          </tr>`
        )
        .join('')
    : emptyRow(5, 'Belum ada anggota', 'Tambahkan anggota dari Data Master.', 'users');

  const history = state.transactions.filter((t) => ['simpanan-pokok', 'simpanan-wajib', 'simpanan-sukarela', 'penarikan'].includes(t.category));
  const historyBody = document.getElementById('savingsHistoryBody');
  historyBody.innerHTML = history.length
    ? history
        .map((t) => {
          const m = t.memberId ? findMember(state, t.memberId) : null;
          return `<tr>
            <td class="mono">${escapeHtml(t.txNo)}</td>
            <td>${formatDateID(t.date)}</td>
            <td>${escapeHtml(m?.name || '-')}</td>
            <td>${escapeHtml(t.type)}</td>
            <td>${escapeHtml(t.channel)}</td>
            <td class="num ${t.direction === 'out' ? 'text-danger' : 'text-success'}">${t.direction === 'out' ? '-' : '+'}${formatRupiah(t.amount)}</td>
          </tr>`;
        })
        .join('')
    : emptyRow(6, 'Belum ada transaksi simpanan', 'Transaksi yang Anda catat akan muncul di sini.', 'wallet');
}

mountPage({
  active: 'simpanan',
  title: 'Simpanan',
  subtitle: 'Setoran, penarikan, dan saldo anggota',
  searchPlaceholder: 'Cari anggota...',
  adminOnly: true,
  render,
});
