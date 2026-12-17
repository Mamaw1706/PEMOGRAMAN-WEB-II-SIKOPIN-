/* ==========================================================================
   Halaman: Pengaturan Sistem
   Identitas koperasi, parameter produk, keamanan akun, backup/restore, audit.
   ========================================================================== */

import {
  getState,
  getSettings,
  updateSettings,
  changePassword,
  exportAllData,
  importAllData,
  resetState,
  formatRupiah,
  formatDateTimeID,
  formatDateID,
  escapeHtml,
  formatNumberInput,
  parseRupiahInput,
  listProducts,
  saveProduct,
  toggleProduct,
  filterAudit,
} from '../data.js';

import { icon, toast, confirmAction, downloadJson, emptyRow, setupTabs } from '../ui.js';
import { mountPage } from '../runner.js';

function render({ main, session, rerender }) {
  const state = getState();
  const settings = getSettings();

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h2 class="page-head__title">Pengaturan sistem</h2>
        <p class="page-head__desc">Identitas koperasi, parameter simpan pinjam, keamanan, dan data.</p>
      </div>
    </div>

    <div class="tabs" role="tablist" aria-label="Bagian pengaturan">
      <button type="button" class="tab" role="tab" id="tabUmum" aria-selected="true" aria-controls="panelUmum" data-tab="umum">Identitas &amp; Produk</button>
      <button type="button" class="tab" role="tab" id="tabProduk" aria-selected="false" aria-controls="panelProduk" data-tab="produk" tabindex="-1">Master Produk</button>
      <button type="button" class="tab" role="tab" id="tabAkun" aria-selected="false" aria-controls="panelAkun" data-tab="akun" tabindex="-1">Akun &amp; Keamanan</button>
      <button type="button" class="tab" role="tab" id="tabData" aria-selected="false" aria-controls="panelData" data-tab="data" tabindex="-1">Data &amp; Audit</button>
    </div>

    <!-- Panel 1 -->
    <section class="card" role="tabpanel" id="panelUmum" aria-labelledby="tabUmum" data-panel="umum">
      <header class="card__header"><div><h2 class="card__title">Identitas koperasi</h2><p class="card__subtitle">Tampil di sidebar, footer, dan dokumen kuitansi.</p></div></header>
      <form id="settingsForm" novalidate>
        <div class="form-grid">
          <div class="field"><label class="label" for="stAppName">Nama aplikasi <span class="req">*</span></label><input id="stAppName" class="input" value="${escapeHtml(settings.appName)}" maxlength="40" /><span class="error-text" id="stAppNameErr" role="alert"></span></div>
          <div class="field"><label class="label" for="stCoopName">Nama koperasi <span class="req">*</span></label><input id="stCoopName" class="input" value="${escapeHtml(settings.coopName)}" maxlength="80" /><span class="error-text" id="stCoopNameErr" role="alert"></span></div>
          <div class="field"><label class="label" for="stOfficer">Nama pengurus</label><input id="stOfficer" class="input" value="${escapeHtml(settings.officerName)}" maxlength="80" /></div>
          <div class="field"><label class="label" for="stTitle">Jabatan</label><input id="stTitle" class="input" value="${escapeHtml(settings.officerTitle)}" maxlength="60" /></div>
          <div class="field span-2"><label class="label" for="stAddress">Alamat kantor</label><input id="stAddress" class="input" value="${escapeHtml(settings.address)}" maxlength="160" /></div>
          <div class="field"><label class="label" for="stPhone">Telepon</label><input id="stPhone" class="input" value="${escapeHtml(settings.phone)}" maxlength="24" /></div>
          <div class="field"><label class="label" for="stEmail">Email koperasi</label><input id="stEmail" type="email" class="input" value="${escapeHtml(settings.email)}" maxlength="80" /></div>
        </div>

        <hr class="divider" style="margin:8px 0 16px" />

        <header class="card__header"><div><h2 class="card__title">Parameter produk simpan pinjam</h2><p class="card__subtitle">Berlaku untuk anggota baru dan pengajuan berikutnya.</p></div></header>
        <div class="form-grid">
          <div class="field"><label class="label" for="stSimpananPokok">Simpanan pokok (Rp) <span class="req">*</span></label><input id="stSimpananPokok" class="input num" inputmode="numeric" value="${formatNumberInput(settings.simpananPokok)}" /><span class="error-text" id="stSimpananPokokErr" role="alert"></span></div>
          <div class="field"><label class="label" for="stSimpananWajib">Simpanan wajib / bulan (Rp) <span class="req">*</span></label><input id="stSimpananWajib" class="input num" inputmode="numeric" value="${formatNumberInput(settings.simpananWajib)}" /><span class="error-text" id="stSimpananWajibErr" role="alert"></span></div>
          <div class="field"><label class="label" for="stBunga">Bunga pinjaman (% / bulan) <span class="req">*</span></label><input id="stBunga" type="number" min="0" max="5" step="0.1" class="input" value="${settings.loanInterestMonthly}" /><span class="hint">Maksimal 5%.</span><span class="error-text" id="stBungaErr" role="alert"></span></div>
          <div class="field"><label class="label" for="stDenda">Denda keterlambatan (% / bulan) <span class="req">*</span></label><input id="stDenda" type="number" min="0" max="10" step="0.1" class="input" value="${settings.loanLatePenaltyMonthly}" /><span class="hint">Maksimal 10%.</span><span class="error-text" id="stDendaErr" role="alert"></span></div>
          <div class="field"><label class="label" for="stPlafon">Plafon standar anggota (Rp) <span class="req">*</span></label><input id="stPlafon" class="input num" inputmode="numeric" value="${formatNumberInput(settings.loanPlafonMax)}" /><span class="error-text" id="stPlafonErr" role="alert"></span></div>
          <div class="field"><label class="label" for="stTenor">Tenor maksimum (bulan) <span class="req">*</span></label><input id="stTenor" type="number" min="1" max="120" class="input" value="${settings.loanTenorMax}" /><span class="error-text" id="stTenorErr" role="alert"></span></div>
        </div>

        <div class="form-actions">
          <button type="submit" class="btn btn--primary">${icon('check', 'btn__icon')} Simpan pengaturan</button>
          <button type="button" class="btn btn--secondary" id="btnResetSettingsForm">Batalkan perubahan</button>
        </div>
      </form>
    </section>

    <!-- Panel 2: Master Produk -->
    <section class="card" role="tabpanel" id="panelProduk" aria-labelledby="tabProduk" data-panel="produk" hidden>
      <header class="card__header">
        <div><h2 class="card__title">Master produk simpanan, deposito &amp; pinjaman</h2><p class="card__subtitle">Suku bunga, plafon, dan tenor per produk.</p></div>
        <button type="button" class="btn btn--primary btn--sm" id="btnAddProduct">${icon('plus', 'btn__icon')} Tambah produk</button>
      </header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Kode</th><th>Nama produk</th><th>Jenis</th><th class="num">Minimal</th><th class="num">Bunga/bln</th><th>Tenor</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody id="productsBody"></tbody>
        </table>
      </div>
      <div class="alert alert--info" style="margin-top:14px">${icon('info', 'alert__icon')}<span class="alert__body">Produk pinjaman menentukan tenor maksimal dan bunga saat pengajuan baru. Deposito memakai tenor produknya.</span></div>
    </section>

    <!-- Panel 3: Akun -->
    <section class="card" role="tabpanel" id="panelAkun" aria-labelledby="tabAkun" data-panel="akun" hidden>
      <header class="card__header"><div><h2 class="card__title">Akun yang sedang masuk</h2><p class="card__subtitle">Ubah kata sandi akun Anda sendiri.</p></div></header>
      <div class="detail-grid" style="margin-bottom:16px">
        <div class="detail-item"><div class="detail-item__label">Nama</div><div class="detail-item__value">${escapeHtml(session.name)}</div></div>
        <div class="detail-item"><div class="detail-item__label">Email</div><div class="detail-item__value">${escapeHtml(session.email)}</div></div>
        <div class="detail-item"><div class="detail-item__label">Peran</div><div class="detail-item__value">${session.role === 'admin' ? 'Pengurus / Admin' : 'Anggota'}</div></div>
        <div class="detail-item"><div class="detail-item__label">Masuk sejak</div><div class="detail-item__value">${formatDateTimeID(session.loginAt)}</div></div>
      </div>

      <form id="passwordForm" novalidate style="max-width:520px">
        <div class="field"><label class="label" for="pwOld">Kata sandi lama <span class="req">*</span></label><input id="pwOld" type="password" class="input" autocomplete="current-password" /><span class="error-text" id="pwOldErr" role="alert"></span></div>
        <div class="form-grid">
          <div class="field"><label class="label" for="pwNew">Kata sandi baru <span class="req">*</span></label><input id="pwNew" type="password" class="input" autocomplete="new-password" /><span class="hint">Minimal 8 karakter, kombinasi huruf &amp; angka.</span><span class="error-text" id="pwNewErr" role="alert"></span></div>
          <div class="field"><label class="label" for="pwNew2">Ulangi <span class="req">*</span></label><input id="pwNew2" type="password" class="input" autocomplete="new-password" /><span class="error-text" id="pwNew2Err" role="alert"></span></div>
        </div>
        <div class="form-actions"><button type="submit" class="btn btn--primary">${icon('key', 'btn__icon')} Ubah kata sandi</button></div>
      </form>
    </section>

    <!-- Panel 3 -->
    <section class="card" role="tabpanel" id="panelData" aria-labelledby="tabData" data-panel="data" hidden>
      <header class="card__header"><div><h2 class="card__title">Backup, pemulihan &amp; reset</h2><p class="card__subtitle">Data disimpan di localStorage browser ini saja.</p></div></header>
      <div class="row row--wrap" style="gap:8px;margin-bottom:18px">
        <button type="button" class="btn btn--secondary" id="btnExport">${icon('download', 'btn__icon')} Ekspor JSON</button>
        <label class="btn btn--secondary" for="importFile">${icon('upload', 'btn__icon')} Impor JSON</label>
        <input type="file" id="importFile" accept="application/json,.json" hidden />
        <button type="button" class="btn btn--danger-outline" id="btnReset">${icon('refresh', 'btn__icon')} Reset ke data demo</button>
      </div>
      <div class="alert alert--warning">${icon('alert', 'alert__icon')}<span class="alert__body">Reset menghapus seluruh perubahan lokal dan mengembalikan data contoh. Ekspor dulu jika perlu.</span></div>

      <hr class="divider" style="margin:18px 0" />

      <header class="card__header"><div><h2 class="card__title">Audit log</h2><p class="card__subtitle">400 aksi terakhir di perangkat ini.</p></div>
        <div class="toolbar__group">
          <input type="search" id="auditQ" class="input" style="width:200px" placeholder="Cari aksi / pelaku" aria-label="Cari audit log" />
          <select id="auditRole" class="select" style="width:auto" aria-label="Filter peran">
            <option value="">Semua peran</option>
            <option value="admin">Admin</option>
            <option value="kasir">Kasir</option>
            <option value="auditor">Auditor</option>
            <option value="anggota">Anggota</option>
            <option value="sistem">Sistem</option>
          </select>
          <button type="button" class="btn btn--secondary btn--sm" id="btnExportAudit">${icon('download', 'btn__icon')} Ekspor</button>
        </div>
      </header>
      <div class="table-wrap" style="max-height:420px">
        <table class="data-table">
          <thead><tr><th>Waktu</th><th>Pelaku</th><th>Aksi</th><th>Detail</th></tr></thead>
          <tbody id="auditBody"></tbody>
        </table>
      </div>
    </section>
  `;

  setupTabs('[data-tab]', '[data-panel]');

  /* --- Format nominal input --- */
  ['stSimpananPokok', 'stSimpananWajib', 'stPlafon'].forEach((id) => {
    const input = document.getElementById(id);
    input.addEventListener('input', () => {
      const raw = parseRupiahInput(input.value);
      input.value = formatNumberInput(raw);
    });
  });

  /* --- Simpan pengaturan --- */
  document.getElementById('settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    const err = (id, msg) => {
      const node = document.getElementById(id + 'Err');
      if (node) node.textContent = msg;
      document.getElementById(id)?.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) ok = false;
    };

    const appName = document.getElementById('stAppName').value.trim();
    const coopName = document.getElementById('stCoopName').value.trim();
    err('stAppName', appName.length < 2 ? 'Nama aplikasi minimal 2 karakter.' : '');
    err('stCoopName', coopName.length < 3 ? 'Nama koperasi minimal 3 karakter.' : '');

    const pokok = parseRupiahInput(document.getElementById('stSimpananPokok').value);
    const wajib = parseRupiahInput(document.getElementById('stSimpananWajib').value);
    const plafon = parseRupiahInput(document.getElementById('stPlafon').value);
    const bunga = Number(document.getElementById('stBunga').value);
    const denda = Number(document.getElementById('stDenda').value);
    const tenor = Number(document.getElementById('stTenor').value);

    err('stSimpananPokok', pokok < 1000 ? 'Simpanan pokok minimal Rp1.000.' : '');
    err('stSimpananWajib', wajib < 0 ? 'Tidak boleh negatif.' : '');
    err('stBunga', !(bunga >= 0 && bunga <= 5) ? 'Bunga harus 0-5%.' : '');
    err('stDenda', !(denda >= 0 && denda <= 10) ? 'Denda harus 0-10%.' : '');
    err('stPlafon', plafon < 100000 ? 'Plafon minimal Rp100.000.' : '');
    err('stTenor', !(tenor >= 1 && tenor <= 120) ? 'Tenor 1-120 bulan.' : '');

    if (!ok) return;

    const res = updateSettings({
      appName,
      coopName,
      officerName: document.getElementById('stOfficer').value.trim(),
      officerTitle: document.getElementById('stTitle').value.trim(),
      address: document.getElementById('stAddress').value.trim(),
      phone: document.getElementById('stPhone').value.trim(),
      email: document.getElementById('stEmail').value.trim(),
      simpananPokok: pokok,
      simpananWajib: wajib,
      loanInterestMonthly: bunga,
      loanLatePenaltyMonthly: denda,
      loanPlafonMax: plafon,
      loanTenorMax: tenor,
    });
    toast(res.ok ? 'Pengaturan tersimpan.' : res.message, res.ok ? 'success' : 'error');
    if (res.ok) rerender();
  });

  document.getElementById('btnResetSettingsForm').addEventListener('click', () => rerender());

  /* --- Ubah kata sandi --- */
  document.getElementById('passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const oldPw = document.getElementById('pwOld').value;
    const newPw = document.getElementById('pwNew').value;
    const newPw2 = document.getElementById('pwNew2').value;
    let ok = true;
    const set = (id, msg) => {
      document.getElementById(id + 'Err').textContent = msg;
      document.getElementById(id).setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) ok = false;
    };
    set('pwOld', oldPw ? '' : 'Kata sandi lama wajib diisi.');
    set('pwNew', newPw.length < 8 ? 'Minimal 8 karakter.' : '');
    set('pwNew2', newPw === newPw2 ? '' : 'Konfirmasi tidak sama.');
    if (!ok) return;

    const res = await changePassword(session.id, oldPw, newPw);
    if (!res.ok) {
      set('pwOld', res.message);
      return;
    }
    document.getElementById('passwordForm').reset();
    toast('Kata sandi berhasil diubah.');
  });

  /* --- Data --- */
  document.getElementById('btnExport').addEventListener('click', () => {
    downloadJson(`kopkita-backup-${new Date().toISOString().slice(0, 10)}.json`, exportAllData());
    toast('Backup JSON diunduh.');
  });

  document.getElementById('importFile').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const yes = await confirmAction({ title: 'Impor data', message: 'Data saat ini akan diganti dengan isi file backup. Lanjutkan?', confirmLabel: 'Impor', danger: true });
    if (!yes) {
      e.target.value = '';
      return;
    }
    const text = await file.text();
    const res = importAllData(text);
    toast(res.ok ? 'Data berhasil dipulihkan dari backup.' : res.message, res.ok ? 'success' : 'error');
    e.target.value = '';
    if (res.ok) rerender();
  });

  document.getElementById('btnReset').addEventListener('click', async () => {
    const yes = await confirmAction({ title: 'Reset data', message: 'Semua perubahan lokal akan dihapus dan diganti data demo. Yakin?', confirmLabel: 'Ya, reset', danger: true });
    if (!yes) return;
    await resetState();
    toast('Data dikembalikan ke contoh awal. Silakan masuk kembali.', 'info');
    setTimeout(() => {
      window.location.href = '../index.html';
    }, 900);
  });

  /* --- Audit log --- */
  const auditQuery = { q: '', role: '' };
  const renderAudit = () => {
    const list = filterAudit(auditQuery);
    const auditBody = document.getElementById('auditBody');
    if (!auditBody) return;
    auditBody.innerHTML = list.length
      ? list
          .slice(0, 150)
          .map(
            (a) => `<tr>
              <td class="nowrap">${formatDateTimeID(a.at)}</td>
              <td><div class="cell-main">${escapeHtml(a.actor)}</div><div class="cell-sub">${escapeHtml(a.role)}</div></td>
              <td><span class="badge badge--neutral">${escapeHtml(a.action)}</span></td>
              <td>${escapeHtml(a.detail)}</td>
            </tr>`
          )
          .join('')
      : emptyRow(4, 'Tidak ada aktivitas', 'Aksi admin akan tercatat di sini.', 'file');
  };
  renderAudit();

  document.getElementById('auditQ')?.addEventListener('input', (e) => {
    auditQuery.q = e.target.value;
    renderAudit();
  });
  document.getElementById('auditRole')?.addEventListener('change', (e) => {
    auditQuery.role = e.target.value;
    renderAudit();
  });
  document.getElementById('btnExportAudit')?.addEventListener('click', () => {
    const list = filterAudit(auditQuery);
    const rows = [['Waktu', 'Pelaku', 'Peran', 'Aksi', 'Detail']];
    for (const a of list) rows.push([a.at, a.actor, a.role, a.action, a.detail]);
    downloadCsv(`audit-log-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    toast(`Audit log diekspor (${list.length} baris).`);
  });

  /* --- Master produk --- */
  const productsBody = document.getElementById('productsBody');
  const renderProducts = () => {
    productsBody.innerHTML = listProducts()
      .map(
        (p) => `<tr>
          <td class="mono">${escapeHtml(p.code)}</td>
          <td class="cell-main">${escapeHtml(p.name)}</td>
          <td><span class="badge badge--neutral">${escapeHtml(p.kind)}</span></td>
          <td class="num">${formatRupiah(p.minAmount)}</td>
          <td class="num">${p.interestMonthly ?? 0}%</td>
          <td>${p.tenor ? p.tenor + ' bln' : p.tenorMax ? 'maks ' + p.tenorMax + ' bln' : '-'}</td>
          <td>${p.active ? '<span class="badge badge--success">Aktif</span>' : '<span class="badge badge--neutral">Nonaktif</span>'}</td>
          <td><div class="cell-actions">
            <button class="btn btn--secondary btn--sm" data-prod-toggle="${p.id}">${p.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
          </div></td>
        </tr>`
      )
      .join('');

    productsBody.querySelectorAll('[data-prod-toggle]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const res = toggleProduct(btn.dataset.prodToggle);
        toast(res.ok ? `Produk ${res.product.name} ${res.product.active ? 'diaktifkan' : 'dinonaktifkan'}.` : res.message, res.ok ? 'success' : 'error');
        if (res.ok) renderProducts();
      })
    );
  };
  renderProducts();

  document.getElementById('btnAddProduct')?.addEventListener('click', () => {
    const name = window.prompt('Nama produk baru:');
    if (!name) return;
    const kind = window.prompt('Jenis (simpanan / deposito / pinjaman):', 'pinjaman');
    if (!['simpanan', 'deposito', 'pinjaman'].includes(kind)) {
      toast('Jenis produk tidak valid.', 'error');
      return;
    }
    const code = window.prompt('Kode produk (mis. PXX):', 'PXX');
    const minRaw = window.prompt('Nominal minimal (Rp):', '1000000');
    const rate = Number(window.prompt('Suku bunga per bulan (%):', '1.2')) || 0;
    const res = saveProduct({ name, kind, code: code || 'PXX', minAmount: parseRupiahInput(minRaw || '0'), interestMonthly: rate, tenor: kind === 'deposito' ? 6 : undefined, tenorMax: kind === 'pinjaman' ? 36 : undefined, active: true });
    if (!res.ok) {
      toast(res.message, 'error');
      return;
    }
    toast(`Produk ${name} ditambahkan.`);
    renderProducts();
  });
}

mountPage({
  active: 'pengaturan',
  title: 'Pengaturan Sistem',
  subtitle: 'Identitas koperasi, parameter produk, keamanan, dan data',
  searchPlaceholder: 'Cari pengaturan...',
  adminOnly: true,
  render,
});
