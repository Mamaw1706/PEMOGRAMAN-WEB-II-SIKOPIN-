/* ==========================================================================
   Halaman: Laporan Keuangan & Kas
   Buku kas (saldo berjalan), rekap kasir, tunggakan, otorisasi, tutup buku,
   ekspor CSV, cetak, dan pengingat WhatsApp.
   ========================================================================== */

import {
  getState,
  getSettings,
  getSummary,
  filterTransactions,
  installmentPenalty,
  findMember,
  formatRupiah,
  formatDateID,
  formatDateTimeID,
  escapeHtml,
  todayISO,
  cashBalance,
  cashBalanceAt,
  cashierRecap,
  monthlyCashflow,
  listPendingApprovals,
  decideApproval,
  closeBook,
  getLastClosing,
  importMembersCsv,
} from '../data.js';
import { runningBalance } from '../ledger.js';
import { icon, toast, emptyRow, statusBadge, downloadCsv, openModal, closeModal, openReceipt, confirmAction } from '../ui.js';
import { renderCashflowChart } from '../charts.js';
import { mountPage } from '../runner.js';

let filters = { from: '', to: '', category: '', q: '', cashierId: '' };

const CATEGORY_OPTIONS = [
  ['', 'Semua jenis'],
  ['simpanan-pokok', 'Simpanan pokok'],
  ['simpanan-wajib', 'Simpanan wajib'],
  ['simpanan-sukarela', 'Simpanan sukarela'],
  ['penarikan', 'Penarikan'],
  ['angsuran', 'Angsuran'],
  ['denda', 'Denda'],
  ['pencairan', 'Pencairan'],
  ['deposito-setor', 'Setoran deposito'],
  ['deposito-cair', 'Pencairan deposito'],
  ['operasional', 'Operasional'],
  ['administrasi', 'Administrasi'],
  ['lain', 'Lain-lain'],
  ['saldo-awal', 'Saldo awal'],
];

function render({ main, rerender }) {
  const state = getState();
  const settings = getSettings();
  const s = getSummary();

  const rows = filterTransactions(filters);
  const totalIn = rows.filter((t) => t.direction !== 'out').reduce((a, t) => a + t.amount, 0);
  const totalOut = rows.filter((t) => t.direction === 'out').reduce((a, t) => a + t.amount, 0);

  const overdue = state.installments
    .filter((i) => i.status !== 'Dibayar' && new Date(i.dueDate) < new Date(todayISO()))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const approvals = listPendingApprovals();
  const lastClosing = getLastClosing();
  const cashiers = cashierRecap();

  // Saldo berjalan hanya untuk transaksi tunai (non-tunai tidak mengubah kas).
  const cashRows = rows.filter((t) => !t.nonCash);
  const withBalance = runningBalance(cashRows, cashBalanceAt(state, '0000-01-01')).reverse();
  const balanceById = Object.fromEntries(withBalance.map((r) => [r.id, r.runningBalance]));

  main.innerHTML = `
    <div class="page-head no-print">
      <div>
        <h2 class="page-head__title">Laporan keuangan &amp; kas</h2>
        <p class="page-head__desc">Buku kas bersaldo berjalan, rekap kasir, otorisasi, dan penagihan.</p>
      </div>
      <div class="row row--wrap">
        <button type="button" class="btn btn--secondary btn--sm" id="btnImportCsvOpen">${icon('upload', 'btn__icon')} Import Anggota CSV</button>
        <button type="button" class="btn btn--secondary btn--sm" id="btnExportTx">${icon('download', 'btn__icon')} Ekspor CSV</button>
        <button type="button" class="btn btn--secondary btn--sm" id="btnPrint">${icon('print', 'btn__icon')} Cetak</button>
      </div>
    </div>

    <section class="kpi-grid no-print" aria-label="Rekap keuangan">
      <article class="kpi kpi--featured"><div class="kpi__top"><span class="kpi__label">Saldo kas</span><span class="kpi__icon">${icon('wallet')}</span></div><div class="kpi__value">${formatRupiah(cashBalance(state))}</div><div class="kpi__meta">Buku terakhir ditutup: ${lastClosing ? formatDateID(lastClosing) : 'belum pernah'}</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Total simpanan</span><span class="kpi__icon">${icon('database')}</span></div><div class="kpi__value">${formatRupiah(s.totalSimpanan)}</div><div class="kpi__meta">Pokok + wajib + sukarela</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Outstanding pinjaman</span><span class="kpi__icon">${icon('loan')}</span></div><div class="kpi__value">${formatRupiah(s.totalPinjaman)}</div><div class="kpi__meta">Sisa tagihan anggota</div></article>
      <article class="kpi"><div class="kpi__top"><span class="kpi__label">Tunggakan</span><span class="kpi__icon">${icon('alert')}</span></div><div class="kpi__value">${formatRupiah(s.overdueAmount)}</div><div class="kpi__meta">${s.overdueCount} angsuran terlambat</div></article>
    </section>

    <section class="card no-print" aria-labelledby="cashChartTitle">
      <header class="card__header">
        <div><h2 id="cashChartTitle" class="card__title">Arus kas 6 bulan terakhir</h2><p class="card__subtitle">Dari seluruh transaksi tercatat</p></div>
        <button type="button" class="btn btn--secondary btn--sm" id="btnExportChart" data-chart="cashflowChart" data-filename="arus-kas.png">${icon('download', 'btn__icon')} Ekspor PNG</button>
      </header>
      <div class="chart-box chart-box--sm">
        <div id="cashflowChart" class="chart-canvas"></div>
        <div id="cashflowTip" class="chart-tooltip"></div>
      </div>
    </section>

    <section class="card" aria-labelledby="approvalTitle">
      <header class="card__header">
        <div><h2 id="approvalTitle" class="card__title">Otorisasi transaksi</h2><p class="card__subtitle">Transaksi ≥ ${formatRupiah(settings.approvalThreshold)} oleh kasir menunggu persetujuan admin.</p></div>
        <span class="badge badge--${approvals.length ? 'warning' : 'success'}">${approvals.length} menunggu</span>
      </header>
      ${
        approvals.length
          ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>No. / Waktu</th><th>Pemohon</th><th>Jenis</th><th class="num">Nominal</th><th>Aksi</th></tr></thead>
              <tbody id="approvalBody"></tbody>
            </table></div>`
          : `<div class="empty-state"><span class="empty-state__icon">${icon('check')}</span><span class="empty-state__title">Tidak ada otorisasi tertunda</span><span class="empty-state__desc">Transaksi besar dari kasir akan muncul di sini.</span></div>`
      }
    </section>

    <section class="card no-print" aria-labelledby="closingTitle">
      <header class="card__header">
        <div><h2 id="closingTitle" class="card__title">Tutup buku harian</h2><p class="card__subtitle">Rekonsiliasi kas sistem vs kas fisik teller.</p></div>
        <span class="badge badge--neutral">Terakhir: ${lastClosing ? formatDateID(lastClosing) : 'belum'}</span>
      </header>
      <form id="closingForm" class="grid grid--3" style="align-items:end">
        <div class="field" style="margin:0"><label class="label" for="clsDate">Tanggal tutup buku <span class="req">*</span></label><input type="date" id="clsDate" class="input" value="${todayISO()}" max="${todayISO()}" /></div>
        <div class="field" style="margin:0"><label class="label" for="clsCash">Kas fisik dihitung (Rp) <span class="req">*</span></label><input id="clsCash" class="input" inputmode="numeric" value="${cashBalanceAt(state, todayISO()).toLocaleString('id-ID')}" /><span class="hint" id="clsExpected">Kas sistem hari ini: ${formatRupiah(cashBalanceAt(state, todayISO()))}</span></div>
        <div class="field" style="margin:0"><button type="submit" class="btn btn--primary btn--block">${icon('lock', 'btn__icon')} Tutup buku</button></div>
      </form>
    </section>

    <section class="card" aria-labelledby="dueTitle">
      <header class="card__header">
        <div><h2 id="dueTitle" class="card__title">Angsuran menunggak</h2><p class="card__subtitle">Kirim pengingat WhatsApp berformat kepada anggota.</p></div>
        <span class="badge badge--${overdue.length ? 'danger' : 'success'}">${overdue.length} angsuran</span>
      </header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Anggota</th><th>Pinjaman / angsuran</th><th>Jatuh tempo</th><th class="num">Tagihan + denda</th><th>Keterangan</th><th class="no-print">Aksi</th></tr></thead>
          <tbody id="dueBody"></tbody>
        </table>
      </div>
    </section>

    <section class="card" aria-labelledby="cashierTitle">
      <header class="card__header"><div><h2 id="cashierTitle" class="card__title">Rekap per kasir</h2><p class="card__subtitle">Jumlah transaksi dan total nilai yang ditangani.</p></div></header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Kasir</th><th>Jumlah transaksi</th><th class="num">Kas masuk</th><th class="num">Kas keluar</th><th class="num">Net</th></tr></thead>
          <tbody>
            ${cashiers.map((c) => `<tr><td class="cell-main">${escapeHtml(c.name)}</td><td>${c.count}</td><td class="num text-success">+${formatRupiah(c.masuk)}</td><td class="num text-danger">-${formatRupiah(c.keluar)}</td><td class="num"><strong>${formatRupiah(c.masuk - c.keluar)}</strong></td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </section>

    <section class="card" aria-labelledby="ledgerTitle">
      <header class="card__header"><div><h2 id="ledgerTitle" class="card__title">Buku kas umum</h2><p class="card__subtitle">Riwayat seluruh transaksi dengan saldo berjalan, terbaru di atas.</p></div></header>

      <div class="toolbar no-print">
        <div class="toolbar__group">
          <div class="field" style="margin:0;min-width:145px"><label class="label" for="fltFrom">Dari tanggal</label><input type="date" id="fltFrom" class="input" value="${filters.from}" /></div>
          <div class="field" style="margin:0;min-width:145px"><label class="label" for="fltTo">Sampai</label><input type="date" id="fltTo" class="input" value="${filters.to}" /></div>
          <div class="field" style="margin:0;min-width:150px"><label class="label" for="fltCategory">Jenis</label><select id="fltCategory" class="select">${CATEGORY_OPTIONS.map(([v, l]) => `<option value="${v}" ${filters.category === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="field" style="margin:0;min-width:140px"><label class="label" for="fltCashier">Kasir</label><select id="fltCashier" class="select"><option value="">Semua kasir</option>${cashiers.map((c) => `<option value="${c.id}" ${filters.cashierId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}</select></div>
          <div class="field" style="margin:0;min-width:190px"><label class="label" for="fltQ">Cari</label><input type="search" id="fltQ" class="input" placeholder="No. transaksi / nama / keterangan" value="${escapeHtml(filters.q)}" /></div>
          <button type="button" class="btn btn--secondary btn--sm" id="btnResetFilter" style="margin-top:18px">Reset</button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>No. transaksi</th><th>Tanggal</th><th>Anggota / jenis</th><th>Kasir</th><th class="num">Masuk</th><th class="num">Keluar</th><th class="num">Saldo</th><th class="no-print"></th></tr></thead>
          <tbody id="ledgerBody"></tbody>
          <tfoot><tr><td colspan="4">Total (${rows.length} transaksi)</td><td class="num text-success">+${formatRupiah(totalIn)}</td><td class="num text-danger">-${formatRupiah(totalOut)}</td><td class="num">${formatRupiah(cashBalance(state))}</td><td class="no-print"></td></tr></tfoot>
        </table>
      </div>
    </section>

    <!-- Modal WA -->
    <div id="waModal" class="modal" role="dialog" aria-modal="true" aria-labelledby="waTitle" aria-hidden="true">
      <div class="modal__dialog">
        <div class="modal__header"><h3 id="waTitle" class="modal__title">Pengingat angsuran WhatsApp</h3><button type="button" class="modal__close" data-close-modal="waModal" aria-label="Tutup">${icon('close')}</button></div>
        <div class="modal__body">
          <p class="small muted" id="waTarget" style="margin-bottom:10px"></p>
          <div class="field"><label class="label" for="waText">Pratinjau pesan</label><textarea id="waText" class="textarea" rows="8"></textarea></div>
          <p class="hint">Pesan dibuka di WhatsApp Anda (wa.me). KopKita tidak mengirim pesan otomatis tanpa persetujuan anggota.</p>
        </div>
        <div class="modal__footer">
          <button type="button" class="btn btn--secondary" data-close-modal="waModal">Batal</button>
          <button type="button" class="btn btn--success" id="btnOpenWa">${icon('whatsapp', 'btn__icon')} Buka WhatsApp</button>
        </div>
      </div>
    </div>

    <!-- Modal import CSV anggota -->
    <div id="csvModal" class="modal" role="dialog" aria-modal="true" aria-labelledby="csvTitle" aria-hidden="true">
      <div class="modal__dialog">
        <div class="modal__header"><h3 id="csvTitle" class="modal__title">Import anggota (CSV)</h3><button type="button" class="modal__close" data-close-modal="csvModal" aria-label="Tutup">${icon('close')}</button></div>
        <div class="modal__body">
          <p class="small muted" style="margin-bottom:10px">Format: <code class="mono">name,nik,email,phone[,category]</code> per baris. Baris header opsional. NIK 16 digit, email &amp; telepon unik.</p>
          <div class="field"><label class="label" for="csvText">Isi CSV</label><textarea id="csvText" class="textarea" rows="8" placeholder="Nama,NIK,Email,Telepon&#10;Agus,3201010101010001,agus@mail.com,081211112222"></textarea></div>
          <div class="field"><label class="label" for="csvFile">Atau pilih file .csv</label><input type="file" id="csvFile" class="input" accept=".csv,text/csv" style="padding:7px" /></div>
          <div class="alert alert--info" style="margin-top:6px" id="csvResult" hidden>${icon('info', 'alert__icon')}<span class="alert__body" data-csv-text></span></div>
        </div>
        <div class="modal__footer">
          <button type="button" class="btn btn--secondary" data-close-modal="csvModal">Batal</button>
          <button type="button" class="btn btn--primary" id="btnImportCsv">${icon('upload', 'btn__icon')} Import</button>
        </div>
      </div>
    </div>
  `;

  renderCashflowChart('cashflowChart', 'cashflowTip', monthlyCashflow(6));

  document.getElementById('btnExportChart')?.addEventListener('click', async (e) => {
    const { exportChartPng } = await import('../ui.js');
    exportChartPng(e.currentTarget.dataset.chart, e.currentTarget.dataset.filename);
  });

  /* --- Otorisasi --- */
  const approvalBody = document.getElementById('approvalBody');
  if (approvalBody) {
    approvalBody.innerHTML = approvals
      .map(
        (a) => `<tr>
          <td><div class="cell-main mono">${escapeHtml(a.no)}</div><div class="cell-sub">${formatDateTimeID(a.requestedAt)}</div></td>
          <td>${escapeHtml(a.requestedBy)}</td>
          <td>${escapeHtml(a.payload.category)}</td>
          <td class="num">${formatRupiah(a.payload.amount)}</td>
          <td><div class="cell-actions">
            <button class="btn btn--success btn--sm" data-approve="${a.id}">Setujui</button>
            <button class="btn btn--danger-outline btn--sm" data-reject-approval="${a.id}">Tolak</button>
          </div></td>
        </tr>`
      )
      .join('');

    approvalBody.querySelectorAll('[data-approve]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const res = decideApproval(btn.dataset.approve, true);
        toast(res.ok ? `Otorisasi disetujui, transaksi ${res.tx?.txNo || ''} dicatat.` : res.message, res.ok ? 'success' : 'error');
        if (res.ok) rerender();
      })
    );
    approvalBody.querySelectorAll('[data-reject-approval]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const res = decideApproval(btn.dataset.rejectApproval, false);
        toast(res.ok ? 'Otorisasi ditolak.' : res.message, res.ok ? 'success' : 'error');
        if (res.ok) rerender();
      })
    );
  }

  /* --- Tutup buku --- */
  document.getElementById('clsDate')?.addEventListener('change', (e) => {
    document.getElementById('clsExpected').textContent = `Kas sistem s/d ${formatDateID(e.target.value)}: ${formatRupiah(cashBalanceAt(state, e.target.value))}`;
  });
  document.getElementById('closingForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const date = document.getElementById('clsDate').value;
    const counted = parseRupiahInput(document.getElementById('clsCash').value);
    const expected = cashBalanceAt(state, date);
    const diff = counted - expected;
    const yes = await confirmAction({
      title: 'Tutup buku',
      message: `Tutup buku sampai ${formatDateID(date)}? Kas sistem ${formatRupiah(expected)}, fisik ${formatRupiah(counted)}, selisih ${formatRupiah(diff)}. Transaksi bertanggal ≤ tanggal ini tidak bisa dicatat lagi.`,
      confirmLabel: 'Tutup buku',
      danger: diff !== 0,
    });
    if (!yes) return;
    const res = closeBook(date, counted);
    toast(res.ok ? `Buku ditutup s/d ${formatDateID(date)}.` : res.message, res.ok ? 'success' : 'error');
    if (res.ok) rerender();
  });

  /* --- Tunggakan --- */
  const dueBody = document.getElementById('dueBody');
  dueBody.innerHTML = overdue.length
    ? overdue
        .map((i) => {
          const m = findMember(state, i.memberId);
          const loan = state.loans.find((l) => l.id === i.loanId);
          const late = Math.round((new Date(todayISO()) - new Date(i.dueDate)) / 86400000);
          const total = i.amountDue + installmentPenalty(i);
          return `<tr>
            <td><div class="cell-main">${escapeHtml(m?.name || '-')}</div><div class="cell-sub">${escapeHtml(m?.phone || '')}</div></td>
            <td><div>${escapeHtml(loan?.loanNo || '-')}</div><div class="cell-sub">Angsuran ke-${i.seq} dari ${loan?.tenor ?? '-'}</div></td>
            <td>${formatDateID(i.dueDate)}</td>
            <td class="num">${formatRupiah(total)}</td>
            <td><span class="badge badge--danger">Terlambat ${late} hari</span></td>
            <td class="no-print"><button class="btn btn--success btn--sm" data-wa="${i.id}">${icon('whatsapp', 'btn__icon')} Kirim WA</button></td>
          </tr>`;
        })
        .join('')
    : emptyRow(6, 'Tidak ada tunggakan', 'Semua angsuran berjalan tepat waktu.', 'check');

  dueBody.querySelectorAll('[data-wa]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const inst = state.installments.find((i) => i.id === btn.dataset.wa);
      const m = findMember(state, inst.memberId);
      const loan = state.loans.find((l) => l.id === inst.loanId);
      const total = inst.amountDue + installmentPenalty(inst);
      document.getElementById('waTarget').textContent = `${m?.name || ''} (${m?.phone || ''}) - angsuran ke-${inst.seq}`;
      document.getElementById('waText').value = [
        `Yth. Bapak/Ibu ${m?.name || 'Anggota'} (${m?.memberNo || ''}),`,
        '',
        `Kami mengingatkan angsuran pinjaman ${loan?.loanNo || ''} (ke-${inst.seq} dari ${loan?.tenor ?? '-'}) sebesar ${formatRupiah(total)} yang jatuh tempo ${formatDateID(inst.dueDate)}.`,
        '',
        `Pembayaran dapat dilakukan di teller ${settings.coopName} atau transfer ke rekening koperasi.`,
        '',
        'Hormat kami,',
        `${settings.officerName}`,
        `${settings.appName} - ${settings.coopName}`,
      ].join('\n');
      const phone = String(m?.phone || '').replace(/[^\d]/g, '').replace(/^0/, '62');
      document.getElementById('btnOpenWa').onclick = () => {
        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(document.getElementById('waText').value)}`, '_blank', 'noopener');
        closeModal('waModal');
        toast('Draf pesan dibuka di WhatsApp.', 'info');
      };
      openModal('waModal');
    })
  );

  /* --- Buku kas --- */
  const ledgerBody = document.getElementById('ledgerBody');
  ledgerBody.innerHTML = rows.length
    ? rows
        .map((t) => {
          const m = t.memberId ? findMember(state, t.memberId) : null;
          return `<tr>
            <td class="mono">${escapeHtml(t.txNo)}</td>
            <td>${formatDateID(t.date)}<div class="cell-sub">${escapeHtml(t.time || '')}</div></td>
            <td><div class="cell-main">${escapeHtml(t.type)}</div><div class="cell-sub">${escapeHtml(m?.name || 'Kas koperasi')}${t.notes ? ' · ' + escapeHtml(t.notes) : ''}</div></td>
            <td>${escapeHtml(t.cashierName || '-')}</td>
            <td class="num text-success">${t.direction !== 'out' ? '+' + formatRupiah(t.amount) : '-'}</td>
            <td class="num text-danger">${t.direction === 'out' ? '-' + formatRupiah(t.amount) : '-'}</td>
            <td class="num">${t.nonCash ? 'non-kas' : formatRupiah(balanceById[t.id] ?? 0)}</td>
            <td class="no-print"><button class="btn btn--secondary btn--sm" data-receipt="${t.id}">Kuitansi</button></td>
          </tr>`;
        })
        .join('')
    : emptyRow(8, 'Tidak ada transaksi', 'Ubah filter periode atau jenis transaksi.', 'inbox');

  ledgerBody.querySelectorAll('[data-receipt]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const tx = state.transactions.find((t) => t.id === btn.dataset.receipt);
      openReceipt(tx);
    })
  );

  /* --- Filter --- */
  const applyFilter = () => {
    filters = {
      from: document.getElementById('fltFrom').value,
      to: document.getElementById('fltTo').value,
      category: document.getElementById('fltCategory').value,
      cashierId: document.getElementById('fltCashier').value,
      q: document.getElementById('fltQ').value,
    };
    rerender();
  };
  ['fltFrom', 'fltTo', 'fltCategory', 'fltCashier'].forEach((id) => document.getElementById(id).addEventListener('change', applyFilter));
  let debounce = 0;
  document.getElementById('fltQ').addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(applyFilter, 260);
  });
  document.getElementById('btnResetFilter').addEventListener('click', () => {
    filters = { from: '', to: '', category: '', q: '', cashierId: '' };
    rerender();
  });

  /* --- Ekspor & cetak --- */
  document.getElementById('btnExportTx').addEventListener('click', () => {
    const header = ['No Transaksi', 'Tanggal', 'Jam', 'Anggota', 'Jenis', 'Kategori', 'Kasir', 'Metode', 'Status', 'Masuk', 'Keluar'];
    const data = rows.map((t) => {
      const m = t.memberId ? findMember(state, t.memberId) : null;
      return [t.txNo, t.date, t.time, m?.name || 'Kas koperasi', t.type, t.category, t.cashierName || '', t.channel, t.status, t.direction === 'out' ? 0 : t.amount, t.direction === 'out' ? t.amount : 0];
    });
    downloadCsv(`buku-kas-${todayISO()}.csv`, [header, ...data]);
    toast(`CSV diunduh (${rows.length} transaksi).`);
  });

  document.getElementById('btnPrint').addEventListener('click', () => window.print());

  /* --- Import anggota CSV --- */
  document.getElementById('btnImportCsvOpen')?.addEventListener('click', () => {
    document.getElementById('csvText').value = '';
    document.getElementById('csvFile').value = '';
    document.getElementById('csvResult').hidden = true;
    openModal('csvModal');
  });

  document.getElementById('csvFile')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    document.getElementById('csvText').value = await file.text();
  });

  document.getElementById('btnImportCsv')?.addEventListener('click', () => {
    const text = document.getElementById('csvText').value.trim();
    if (!text) {
      toast('Isi CSV atau pilih file terlebih dahulu.', 'error');
      return;
    }
    const res = importMembersCsv(text);
    const box = document.getElementById('csvResult');
    box.hidden = false;
    box.className = `alert alert--${res.ok ? 'success' : 'danger'}`;
    box.querySelector('[data-csv-text]').innerHTML =
      escapeHtml(res.message) + (res.errors?.length ? `<br/><span class="small">${res.errors.slice(0, 5).map(escapeHtml).join('<br/>')}</span>` : '');
    if (res.ok) {
      toast(res.message);
      document.getElementById('csvText').value = '';
    }
  });
}

mountPage({
  active: 'laporan',
  title: 'Laporan & Kas',
  subtitle: 'Buku kas, rekap kasir, otorisasi, dan penagihan',
  searchPlaceholder: 'Cari transaksi...',
  adminOnly: true,
  render,
});
