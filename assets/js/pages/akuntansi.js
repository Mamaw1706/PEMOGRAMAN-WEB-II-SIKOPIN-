/* ==========================================================================
   Halaman: Akuntansi
   Jurnal umum, buku besar per akun, neraca saldo, neraca, laba rugi, SHU.
   ========================================================================== */

import {
  getState,
  getJournals,
  getFinancialStatements,
  formatRupiah,
  formatDateID,
  escapeHtml,
  todayISO,
} from '../data.js';
import { computeShu, ACCOUNT_TYPE } from '../ledger.js';
import { icon, toast, setupTabs, downloadCsv } from '../ui.js';
import { mountPage } from '../runner.js';

let state = null;
let period = { from: '', to: '' };
let selectedAccount = '101';
let journalQuery = '';

function journalsInPeriod() {
  return getJournals(state).filter((j) => (!period.from || j.date >= period.from) && (!period.to || j.date <= period.to));
}

function trialBalanceInPeriod() {
  const filtered = journalsInPeriod();
  return getFinancialStatements(state).trialBalance.map((acc) => {
    const debit = filtered.reduce((a, j) => a + j.lines.filter((l) => l.code === acc.code).reduce((x, l) => x + l.debit, 0), 0);
    const credit = filtered.reduce((a, j) => a + j.lines.filter((l) => l.code === acc.code).reduce((x, l) => x + l.credit, 0), 0);
    const raw = debit - credit;
    const balance = acc.contra ? credit - debit : acc.normal === 'D' ? raw : -raw;
    return { ...acc, debit, credit, balance };
  });
}

function render({ main, rerender }) {
  state = getState();
  const journals = journalsInPeriod();
  const tb = trialBalanceInPeriod();
  const totalDebit = tb.reduce((a, x) => a + x.debit, 0);
  const totalCredit = tb.reduce((a, x) => a + x.credit, 0);
  const revenue = tb.filter((a) => a.type === ACCOUNT_TYPE.REVENUE).reduce((a, x) => a + x.balance, 0);
  const expense = tb.filter((a) => a.type === ACCOUNT_TYPE.EXPENSE).reduce((a, x) => a + x.balance, 0);
  const netIncome = revenue - expense;
  const shu = computeShu(netIncome);

  const assets = tb.filter((a) => a.type === ACCOUNT_TYPE.ASSET);
  const liabilities = tb.filter((a) => a.type === ACCOUNT_TYPE.LIABILITY);
  const equity = tb.filter((a) => a.type === ACCOUNT_TYPE.EQUITY);
  const totalAssets = assets.reduce((s, a) => s + (a.contra ? -a.balance : a.balance), 0);
  const totalLiab = liabilities.reduce((s, a) => s + a.balance, 0);
  const totalEquity = equity.reduce((s, a) => s + a.balance, 0);
  const balanced = Math.abs(totalAssets - (totalLiab + totalEquity + netIncome)) < 1;
  const unbalancedCount = journals.filter((j) => Math.abs(j.debit - j.credit) > 0.5).length;

  const filteredJournals = journals.filter((j) => !journalQuery || [j.journalNo, j.reference, j.description].join(' ').toLowerCase().includes(journalQuery.toLowerCase()));

  const acc = tb.find((a) => a.code === selectedAccount) || tb[0];
  const ledgerEntries = journals
    .filter((j) => j.lines.some((l) => l.code === acc.code))
    .map((j) => ({ date: j.date, no: j.journalNo, desc: j.description, ref: j.reference, debit: j.lines.filter((l) => l.code === acc.code).reduce((a, l) => a + l.debit, 0), credit: j.lines.filter((l) => l.code === acc.code).reduce((a, l) => a + l.credit, 0) }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h2 class="page-head__title">Akuntansi koperasi</h2>
        <p class="page-head__desc">Pembukuan double-entry: setiap transaksi kas otomatis dijurnal berpasangan.</p>
      </div>
      <div class="row row--wrap">
        <button type="button" class="btn btn--secondary btn--sm" id="btnExportJournals">${icon('download', 'btn__icon')} Ekspor Jurnal CSV</button>
        <button type="button" class="btn btn--secondary btn--sm" id="btnExportTb">${icon('download', 'btn__icon')} Ekspor Neraca Saldo</button>
      </div>
    </div>

    <section class="kpi-grid" aria-label="Ringkasan akuntansi">
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Total aset</span><span class="kpi__icon">${icon('database')}</span></div><div class="kpi__value">${formatRupiah(totalAssets)}</div><div class="kpi__meta">Kas, piutang, simpanan bank</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Kewajiban + ekuitas</span><span class="kpi__icon">${icon('shield')}</span></div><div class="kpi__value">${formatRupiah(totalLiab + totalEquity + netIncome)}</div><div class="kpi__meta">Termasuk SHU tahun berjalan</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Laba / Rugi berjalan</span><span class="kpi__icon">${icon('trending')}</span></div><div class="kpi__value ${netIncome < 0 ? 'text-danger' : ''}">${formatRupiah(netIncome)}</div><div class="kpi__meta">Pendapatan - beban</div></article>
      <article class="kpi ${balanced ? '' : 'kpi--featured'}"><div class="kpi__top"><span class="kpi__label">Status buku</span><span class="kpi__icon">${icon(balanced ? 'check' : 'alert')}</span></div><div class="kpi__value" style="font-size:17px">${balanced ? 'Neraca seimbang' : 'Neraca TIDAK seimbang'}</div><div class="kpi__meta">${unbalancedCount} jurnal bermasalah dari ${journals.length}</div></article>
    </section>

    <section class="card" aria-labelledby="periodTitle">
      <div class="toolbar" style="margin-bottom:0">
        <div>
          <h2 id="periodTitle" class="card__title">Periode laporan</h2>
          <p class="card__subtitle">Kosongkan untuk seluruh periode.</p>
        </div>
        <div class="toolbar__group">
          <input type="date" id="perFrom" class="input" style="width:auto" value="${period.from}" aria-label="Dari tanggal" />
          <span class="subtle">s/d</span>
          <input type="date" id="perTo" class="input" style="width:auto" value="${period.to}" aria-label="Sampai tanggal" />
          <button type="button" class="btn btn--secondary btn--sm" id="btnResetPeriod">Semua periode</button>
        </div>
      </div>
    </section>

    <div class="tabs" role="tablist" aria-label="Laporan akuntansi">
      <button type="button" class="tab" role="tab" id="tabJournal" aria-selected="true" aria-controls="panelJournal" data-tab="journal">Jurnal Umum</button>
      <button type="button" class="tab" role="tab" id="tabLedger" aria-selected="false" aria-controls="panelLedger" data-tab="ledger" tabindex="-1">Buku Besar</button>
      <button type="button" class="tab" role="tab" id="tabTb" aria-selected="false" aria-controls="panelTb" data-tab="tb" tabindex="-1">Neraca Saldo</button>
      <button type="button" class="tab" role="tab" id="tabBs" aria-selected="false" aria-controls="panelBs" data-tab="bs" tabindex="-1">Neraca</button>
      <button type="button" class="tab" role="tab" id="tabPl" aria-selected="false" aria-controls="panelPl" data-tab="pl" tabindex="-1">Laba Rugi &amp; SHU</button>
    </div>

    <!-- Jurnal Umum -->
    <section class="card" role="tabpanel" id="panelJournal" aria-labelledby="tabJournal" data-panel="journal">
      <div class="toolbar">
        <div><h2 class="card__title">Jurnal umum</h2><p class="card__subtitle">${filteredJournals.length} jurnal pada periode ini</p></div>
        <input type="search" id="jqInput" class="input" style="width:240px" placeholder="Cari nomor / referensi" value="${escapeHtml(journalQuery)}" aria-label="Cari jurnal" />
      </div>
      <div class="table-wrap" style="max-height:560px">
        <table class="data-table">
          <thead><tr><th>No. Jurnal</th><th>Tanggal</th><th>Keterangan</th><th class="num">Debit</th><th class="num">Kredit</th></tr></thead>
          <tbody>
            ${filteredJournals
              .slice(0, 60)
              .map(
                (j) => `<tr>
                  <td class="mono">${escapeHtml(j.journalNo)}</td>
                  <td class="nowrap">${formatDateID(j.date)}</td>
                  <td><div class="cell-main">${escapeHtml(j.description)}</div><div class="cell-sub">${escapeHtml(j.reference || '')}</div></td>
                  <td class="num">${formatRupiah(j.debit)}</td>
                  <td class="num">${formatRupiah(j.credit)}</td>
                </tr>
                <tr><td colspan="5" style="padding:0;border-bottom:1px solid var(--border)">
                  <div class="journal-lines">
                    ${j.lines
                      .map(
                        (l) => `<div class="journal-line">
                          <span><span class="journal-line__code">${l.code}</span>${escapeHtml(tb.find((a) => a.code === l.code)?.name || '')}</span>
                          <span class="journal-line__num">${l.debit ? formatRupiah(l.debit) : ''}</span>
                          <span class="journal-line__num">${l.credit ? formatRupiah(l.credit) : ''}</span>
                        </div>`
                      )
                      .join('')}
                  </div>
                </td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <!-- Buku Besar -->
    <section class="card" role="tabpanel" id="panelLedger" aria-labelledby="tabLedger" data-panel="ledger" hidden>
      <div class="account-ledger-head">
        <div>
          <h2 class="card__title">Buku besar per akun</h2>
          <p class="card__subtitle">Pilih akun untuk melihat mutasi debit/kredit dan saldo berjalan.</p>
        </div>
        <select id="accSelect" class="select" style="width:min(320px,100%)" aria-label="Pilih akun buku besar">
          ${tb.map((a) => `<option value="${a.code}" ${a.code === acc.code ? 'selected' : ''}>${a.code} - ${escapeHtml(a.name)}</option>`).join('')}
        </select>
      </div>
      <div class="detail-grid" style="margin-bottom:12px">
        <div class="detail-item"><div class="detail-item__label">Tipe akun</div><div class="detail-item__value">${acc.type}${acc.contra ? ' (kontra)' : ''}</div></div>
        <div class="detail-item"><div class="detail-item__label">Saldo akhir</div><div class="detail-item__value num">${formatRupiah(acc.balance)}</div></div>
      </div>
      <div class="table-wrap" style="max-height:480px">
        <table class="data-table">
          <thead><tr><th>Tanggal</th><th>No. Jurnal</th><th>Keterangan</th><th class="num">Debit</th><th class="num">Kredit</th><th class="num">Saldo</th></tr></thead>
          <tbody>
            ${(() => {
              let running = 0;
              return ledgerEntries
                .map((e) => {
                  running += (acc.normal === 'D' ? 1 : -1) * (e.debit - e.credit);
                  return `<tr>
                    <td class="nowrap">${formatDateID(e.date)}</td>
                    <td class="mono">${escapeHtml(e.no)}</td>
                    <td>${escapeHtml(e.desc)}<div class="cell-sub">${escapeHtml(e.ref || '')}</div></td>
                    <td class="num">${e.debit ? formatRupiah(e.debit) : '-'}</td>
                    <td class="num">${e.credit ? formatRupiah(e.credit) : '-'}</td>
                    <td class="num">${formatRupiah(Math.abs(running))}</td>
                  </tr>`;
                })
                .join('');
            })()}
          </tbody>
        </table>
      </div>
    </section>

    <!-- Neraca Saldo -->
    <section class="card" role="tabpanel" id="panelTb" aria-labelledby="tabTb" data-panel="tb" hidden>
      <header class="card__header"><div><h2 class="card__title">Neraca saldo</h2><p class="card__subtitle">Total debit harus sama dengan total kredit.</p></div>
        <span class="badge badge--${Math.abs(totalDebit - totalCredit) < 1 ? 'success' : 'danger'}">${Math.abs(totalDebit - totalCredit) < 1 ? 'Seimbang' : 'Tidak seimbang'}</span>
      </header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Kode</th><th>Nama akun</th><th>Tipe</th><th class="num">Debit</th><th class="num">Kredit</th><th class="num">Saldo</th></tr></thead>
          <tbody>
            ${tb
              .map(
                (a) => `<tr>
                  <td class="mono">${a.code}</td>
                  <td class="cell-main">${escapeHtml(a.name)}</td>
                  <td><span class="badge badge--neutral">${a.type}</span></td>
                  <td class="num">${a.debit ? formatRupiah(a.debit) : '-'}</td>
                  <td class="num">${a.credit ? formatRupiah(a.credit) : '-'}</td>
                  <td class="num"><strong>${formatRupiah(a.balance)}</strong></td>
                </tr>`
              )
              .join('')}
          </tbody>
          <tfoot><tr><td colspan="3">Total</td><td class="num">${formatRupiah(totalDebit)}</td><td class="num">${formatRupiah(totalCredit)}</td><td></td></tr></tfoot>
        </table>
      </div>
    </section>

    <!-- Neraca -->
    <section class="card" role="tabpanel" id="panelBs" aria-labelledby="tabBs" data-panel="bs" hidden>
      <header class="card__header">
        <div><h2 class="card__title">Neraca (Laporan Posisi Keuangan)</h2><p class="card__subtitle">Per ${formatDateID(period.to || todayISO())}</p></div>
        <span class="badge badge--${balanced ? 'success' : 'danger'}">${balanced ? 'Aset = Kewajiban + Ekuitas' : 'Tidak berimbang'}</span>
      </header>
      <div class="grid grid--2">
        <div>
          <div class="eyebrow" style="margin-bottom:8px">Aset</div>
          ${assets.map((a) => `<div class="summary-row"><dt>${a.code} ${escapeHtml(a.name)}</dt><dd>${formatRupiah(a.contra ? -a.balance : a.balance)}</dd></div>`).join('')}
          <div class="summary-row" style="border-top:2px solid var(--border);margin-top:6px"><dt class="strong">Total aset</dt><dd class="strong">${formatRupiah(totalAssets)}</dd></div>
        </div>
        <div>
          <div class="eyebrow" style="margin-bottom:8px">Kewajiban</div>
          ${liabilities.map((a) => `<div class="summary-row"><dt>${a.code} ${escapeHtml(a.name)}</dt><dd>${formatRupiah(a.balance)}</dd></div>`).join('')}
          <div class="eyebrow" style="margin:12px 0 8px">Ekuitas</div>
          ${equity.map((a) => `<div class="summary-row"><dt>${a.code} ${escapeHtml(a.name)}</dt><dd>${formatRupiah(a.balance)}</dd></div>`).join('')}
          <div class="summary-row"><dt>SHU tahun berjalan</dt><dd>${formatRupiah(netIncome)}</dd></div>
          <div class="summary-row" style="border-top:2px solid var(--border);margin-top:6px"><dt class="strong">Total kewajiban + ekuitas</dt><dd class="strong">${formatRupiah(totalLiab + totalEquity + netIncome)}</dd></div>
        </div>
      </div>
    </section>

    <!-- Laba Rugi & SHU -->
    <section class="card" role="tabpanel" id="panelPl" aria-labelledby="tabPl" data-panel="pl" hidden>
      <header class="card__header"><div><h2 class="card__title">Laba rugi &amp; pembagian SHU</h2><p class="card__subtitle">Sisa Hasil Usaha dibagi sesuai AD/ART.</p></div></header>
      <div class="grid grid--2">
        <div>
          <div class="eyebrow" style="margin-bottom:8px">Pendapatan</div>
          ${tb.filter((a) => a.type === ACCOUNT_TYPE.REVENUE).map((a) => `<div class="summary-row"><dt>${a.code} ${escapeHtml(a.name)}</dt><dd>${formatRupiah(a.balance)}</dd></div>`).join('')}
          <div class="summary-row"><dt class="strong">Total pendapatan</dt><dd class="strong text-success">${formatRupiah(revenue)}</dd></div>
          <div class="eyebrow" style="margin:14px 0 8px">Beban</div>
          ${tb.filter((a) => a.type === ACCOUNT_TYPE.EXPENSE).map((a) => `<div class="summary-row"><dt>${a.code} ${escapeHtml(a.name)}</dt><dd>${formatRupiah(a.balance)}</dd></div>`).join('')}
          <div class="summary-row"><dt class="strong">Total beban</dt><dd class="strong text-danger">${formatRupiah(expense)}</dd></div>
          <div class="summary-row" style="border-top:2px solid var(--border);margin-top:6px"><dt class="strong">SHU bersih</dt><dd class="strong ${netIncome < 0 ? 'text-danger' : 'text-success'}">${formatRupiah(netIncome)}</dd></div>
        </div>
        <div>
          <div class="eyebrow" style="margin-bottom:8px">Pembagian SHU</div>
          ${shu.map((s) => `<div class="summary-row"><dt>${escapeHtml(s.label)} <span class="subtle">${s.pct}%</span></dt><dd>${formatRupiah(s.amount)}</dd></div>`).join('')}
          <div class="summary-row" style="border-top:2px solid var(--border);margin-top:6px"><dt class="strong">Total dibagi</dt><dd class="strong">${formatRupiah(shu.reduce((a, x) => a + x.amount, 0))}</dd></div>
          <div class="alert alert--info" style="margin-top:14px">${icon('info', 'alert__icon')}<span class="alert__body">SHU negatif berarti koperasi merugi pada periode ini; pembagian hanya dilakukan bila SHU positif.</span></div>
        </div>
      </div>
    </section>
  `;

  setupTabs('[data-tab]', '[data-panel]');

  document.getElementById('accSelect')?.addEventListener('change', (e) => {
    selectedAccount = e.target.value;
    rerender();
    setTimeout(() => {
      document.querySelector('[data-tab="ledger"]')?.click();
    }, 30);
  });

  ['perFrom', 'perTo'].forEach((id) =>
    document.getElementById(id)?.addEventListener('change', (e) => {
      period[id === 'perFrom' ? 'from' : 'to'] = e.target.value;
      rerender();
    })
  );
  document.getElementById('btnResetPeriod')?.addEventListener('click', () => {
    period = { from: '', to: '' };
    rerender();
  });

  let qTimer = 0;
  document.getElementById('jqInput')?.addEventListener('input', (e) => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      journalQuery = e.target.value;
      rerender();
    }, 250);
  });

  document.getElementById('btnExportJournals')?.addEventListener('click', () => {
    const rows = [['No Jurnal', 'Tanggal', 'Akun', 'Nama Akun', 'Debit', 'Kredit']];
    for (const j of journals) {
      for (const l of j.lines) {
        rows.push([j.journalNo, j.date, l.code, tb.find((a) => a.code === l.code)?.name || '', l.debit, l.credit]);
      }
    }
    downloadCsv(`jurnal-umum-${todayISO()}.csv`, rows);
    toast('Jurnal diekspor sebagai CSV.');
  });

  document.getElementById('btnExportTb')?.addEventListener('click', () => {
    const rows = [['Kode', 'Nama Akun', 'Tipe', 'Debit', 'Kredit', 'Saldo']];
    for (const a of tb) rows.push([a.code, a.name, a.type, a.debit, a.credit, a.balance]);
    downloadCsv(`neraca-saldo-${todayISO()}.csv`, rows);
    toast('Neraca saldo diekspor sebagai CSV.');
  });
}

mountPage({
  active: 'akuntansi',
  title: 'Akuntansi',
  subtitle: 'Jurnal, buku besar, neraca, laba rugi, dan SHU',
  searchPlaceholder: 'Cari jurnal atau akun...',
  adminOnly: true,
  render,
});
