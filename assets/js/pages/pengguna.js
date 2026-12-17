/* ==========================================================================
   Halaman: Pengguna & Role
   Daftar akun, ubah peran, aktif/nonaktif, reset kata sandi, tambah akun staf.
   ========================================================================== */

import {
  getState,
  getSession,
  saveState,
  hashPassword,
  adminResetPassword,
  logAudit,
  formatDateID,
  escapeHtml,
  getInitials,
  ROLE_LABEL,
  ACCOUNT_ROLE,
} from '../data.js';

import { icon, toast, confirmAction, openModal, closeModal, emptyRow, statusBadge } from '../ui.js';
import { mountPage } from '../runner.js';

const ROLE_OPTIONS = [ACCOUNT_ROLE.ADMIN, ACCOUNT_ROLE.KASIR, ACCOUNT_ROLE.AUDITOR, ACCOUNT_ROLE.MEMBER];

function roleBadge(role) {
  const variant = { admin: 'info', kasir: 'success', auditor: 'warning', anggota: 'neutral' }[role] || 'neutral';
  return `<span class="badge badge--${variant}">${escapeHtml(ROLE_LABEL[role] || role)}</span>`;
}

function render({ main, session, rerender }) {
  const state = getState();
  const accounts = [...state.accounts].sort((a, b) => (a.role === 'admin' ? -1 : b.role === 'admin' ? 1 : a.name.localeCompare(b.name)));

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h2 class="page-head__title">Pengguna &amp; peran akses</h2>
        <p class="page-head__desc">Kelola akun staf pengurus, kasir, auditor, dan akun anggota.</p>
      </div>
      <button type="button" class="btn btn--primary" id="btnAddUser">${icon('plus', 'btn__icon')} Tambah akun staf</button>
    </div>

    <section class="card" aria-labelledby="rolesTitle">
      <header class="card__header"><div><h2 id="rolesTitle" class="card__title">Matriks hak akses</h2><p class="card__subtitle">Ringkasan izin tiap peran.</p></div></header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Peran</th><th>Transaksi</th><th>Anggota</th><th>Laporan</th><th>Audit</th><th>Pengguna</th><th>Portal pribadi</th></tr></thead>
          <tbody>
            <tr><td>${roleBadge('admin')}</td><td>Ya</td><td>Ya</td><td>Ya</td><td>Ya</td><td>Ya</td><td>Ya</td></tr>
            <tr><td>${roleBadge('kasir')}</td><td>Ya</td><td>Lihat</td><td>Lihat</td><td>Tidak</td><td>Tidak</td><td>Ya</td></tr>
            <tr><td>${roleBadge('auditor')}</td><td>Tidak</td><td>Lihat</td><td>Lihat</td><td>Ya</td><td>Tidak</td><td>Ya</td></tr>
            <tr><td>${roleBadge('anggota')}</td><td>Tidak</td><td>Milik sendiri</td><td>Tidak</td><td>Tidak</td><td>Tidak</td><td>Ya</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="card" aria-labelledby="usersTitle">
      <header class="card__header">
        <div><h2 id="usersTitle" class="card__title">Daftar akun (${accounts.length})</h2><p class="card__subtitle">Kata sandi tidak pernah ditampilkan; gunakan reset bila lupa.</p></div>
      </header>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Pengguna</th><th>Email</th><th>Peran</th><th>Status</th><th>Dibuat</th><th>Aksi</th></tr></thead>
          <tbody id="usersBody"></tbody>
        </table>
      </div>
    </section>

    <!-- Modal tambah staf -->
    <div id="addUserModal" class="modal" role="dialog" aria-modal="true" aria-labelledby="addUserTitle" aria-hidden="true">
      <div class="modal__dialog">
        <div class="modal__header">
          <h3 id="addUserTitle" class="modal__title">Tambah akun staf</h3>
          <button type="button" class="modal__close" data-close-modal="addUserModal" aria-label="Tutup">${icon('close')}</button>
        </div>
        <form id="addUserForm" novalidate>
          <div class="modal__body">
            <div class="field"><label class="label" for="auName">Nama lengkap <span class="req">*</span></label><input id="auName" class="input" maxlength="80" /><span class="error-text" id="auNameErr" role="alert"></span></div>
            <div class="field"><label class="label" for="auEmail">Email <span class="req">*</span></label><input id="auEmail" type="email" class="input" /><span class="error-text" id="auEmailErr" role="alert"></span></div>
            <div class="form-grid">
              <div class="field"><label class="label" for="auRole">Peran <span class="req">*</span></label>
                <select id="auRole" class="select">
                  <option value="kasir">Kasir / Teller</option>
                  <option value="auditor">Internal Audit</option>
                  <option value="admin">Administrator / Pengurus</option>
                </select>
              </div>
              <div class="field"><label class="label" for="auPhone">Telepon</label><input id="auPhone" class="input" /></div>
            </div>
            <div class="field"><label class="label" for="auPassword">Kata sandi awal <span class="req">*</span></label><input id="auPassword" type="password" class="input" autocomplete="new-password" /><span class="hint">Minimal 8 karakter.</span><span class="error-text" id="auPasswordErr" role="alert"></span></div>
          </div>
          <div class="modal__footer">
            <button type="button" class="btn btn--secondary" data-close-modal="addUserModal">Batal</button>
            <button type="submit" class="btn btn--primary">Simpan akun</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal reset kata sandi -->
    <div id="resetModal" class="modal" role="dialog" aria-modal="true" aria-labelledby="resetTitle" aria-hidden="true">
      <div class="modal__dialog modal__dialog--sm">
        <div class="modal__header">
          <h3 id="resetTitle" class="modal__title">Reset kata sandi</h3>
          <button type="button" class="modal__close" data-close-modal="resetModal" aria-label="Tutup">${icon('close')}</button>
        </div>
        <form id="resetForm" novalidate>
          <div class="modal__body">
            <p class="small muted" id="resetTarget" style="margin-bottom:10px"></p>
            <div class="field"><label class="label" for="rsPassword">Kata sandi baru <span class="req">*</span></label><input id="rsPassword" type="password" class="input" autocomplete="new-password" /><span class="error-text" id="rsPasswordErr" role="alert"></span></div>
            <div class="field"><label class="label" for="rsPassword2">Ulangi <span class="req">*</span></label><input id="rsPassword2" type="password" class="input" autocomplete="new-password" /><span class="error-text" id="rsPassword2Err" role="alert"></span></div>
          </div>
          <div class="modal__footer">
            <button type="button" class="btn btn--secondary" data-close-modal="resetModal">Batal</button>
            <button type="submit" class="btn btn--danger">Reset kata sandi</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const body = document.getElementById('usersBody');
  body.innerHTML = accounts.length
    ? accounts
        .map((a) => {
          const isSelf = a.id === session.id;
          const member = a.memberId ? state.members.find((m) => m.id === a.memberId) : null;
          return `<tr>
            <td>
              <div class="cell-user">
                <span class="avatar">${escapeHtml(a.initials || getInitials(a.name))}</span>
                <div>
                  <div class="cell-main">${escapeHtml(a.name)}${isSelf ? ' <span class="badge badge--info">Anda</span>' : ''}</div>
                  <div class="cell-sub">${escapeHtml(a.title || '')}${member ? ' · ' + escapeHtml(member.memberNo) : ''}</div>
                </div>
              </div>
            </td>
            <td>${escapeHtml(a.email)}<div class="cell-sub">${escapeHtml(a.phone || '')}</div></td>
            <td>${roleBadge(a.role)}</td>
            <td>${a.active === false ? '<span class="badge badge--danger">Nonaktif</span>' : '<span class="badge badge--success">Aktif</span>'}</td>
            <td class="nowrap">${formatDateID(a.createdAt || '')}</td>
            <td>
              <div class="cell-actions">
                <button class="btn btn--secondary btn--sm" data-reset="${a.id}">${icon('key', 'btn__icon')} Reset sandi</button>
                ${
                  isSelf
                    ? ''
                    : `<select class="select" data-role="${a.id}" aria-label="Ubah peran ${escapeHtml(a.name)}" style="height:30px;font-size:12px;width:auto">
                         ${ROLE_OPTIONS.map((r) => `<option value="${r}" ${a.role === r ? 'selected' : ''}>${escapeHtml(ROLE_LABEL[r])}</option>`).join('')}
                       </select>
                       <button class="btn btn--sm ${a.active === false ? 'btn--success' : 'btn--danger-outline'}" data-toggle="${a.id}">${a.active === false ? 'Aktifkan' : 'Nonaktifkan'}</button>`
                }
              </div>
            </td>
          </tr>`;
        })
        .join('')
    : emptyRow(6, 'Belum ada akun', 'Tambahkan akun staf.', 'users');

  /* --- Reset kata sandi --- */
  let resetId = null;
  document.querySelectorAll('[data-reset]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const acc = state.accounts.find((a) => a.id === btn.dataset.reset);
      resetId = acc.id;
      document.getElementById('resetTarget').textContent = `Akun: ${acc.name} (${acc.email})`;
      document.getElementById('resetForm').reset();
      openModal('resetModal');
    })
  );

  document.getElementById('resetForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = document.getElementById('rsPassword').value;
    const pw2 = document.getElementById('rsPassword2').value;
    let ok = true;
    const set = (id, msg) => {
      document.getElementById(id + 'Err').textContent = msg;
      document.getElementById(id).setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) ok = false;
    };
    set('rsPassword', pw.length < 8 ? 'Minimal 8 karakter.' : '');
    set('rsPassword2', pw === pw2 ? '' : 'Konfirmasi tidak sama.');
    if (!ok) return;
    const res = await adminResetPassword(resetId, pw);
    toast(res.ok ? 'Kata sandi berhasil direset.' : res.message, res.ok ? 'success' : 'error');
    if (res.ok) {
      closeModal('resetModal');
      rerender();
    }
  });

  /* --- Ubah peran & status --- */
  document.querySelectorAll('[data-role]').forEach((sel) =>
    sel.addEventListener('change', async () => {
      const acc = state.accounts.find((a) => a.id === sel.dataset.role);
      const nextRole = sel.value;
      const yes = await confirmAction({
        title: 'Ubah peran pengguna',
        message: `Ubah peran ${acc.name} dari "${ROLE_LABEL[acc.role]}" menjadi "${ROLE_LABEL[nextRole]}"? Hak akses langsung berubah.`,
        confirmLabel: 'Ubah peran',
      });
      if (!yes) {
        sel.value = acc.role;
        return;
      }
      acc.role = nextRole;
      acc.title = ROLE_LABEL[nextRole];
      saveState(state);
      logAudit('ubah-peran', `${acc.email} -> ${nextRole}`);
      toast(`Peran ${acc.name} diubah menjadi ${ROLE_LABEL[nextRole]}.`);
      rerender();
    })
  );

  document.querySelectorAll('[data-toggle]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const acc = state.accounts.find((a) => a.id === btn.dataset.toggle);
      if (acc.id === session.id) {
        toast('Anda tidak dapat menonaktifkan akun sendiri.', 'error');
        return;
      }
      const activating = acc.active === false;
      const yes = await confirmAction({
        title: activating ? 'Aktifkan akun' : 'Nonaktifkan akun',
        message: activating ? `${acc.name} dapat masuk kembali.` : `${acc.name} tidak akan bisa masuk sampai diaktifkan.`,
        confirmLabel: activating ? 'Aktifkan' : 'Nonaktifkan',
        danger: !activating,
      });
      if (!yes) return;
      acc.active = activating;
      saveState(state);
      logAudit('status-akun', `${acc.email} -> ${activating ? 'aktif' : 'nonaktif'}`);
      toast(`Akun ${acc.name} ${activating ? 'diaktifkan' : 'dinonaktifkan'}.`);
      rerender();
    })
  );

  /* --- Tambah staf --- */
  document.getElementById('btnAddUser').addEventListener('click', () => {
    document.getElementById('addUserForm').reset();
    openModal('addUserModal');
  });

  document.getElementById('addUserForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('auName').value.trim();
    const email = document.getElementById('auEmail').value.trim().toLowerCase();
    const role = document.getElementById('auRole').value;
    const phone = document.getElementById('auPhone').value.trim();
    const pw = document.getElementById('auPassword').value;
    let ok = true;
    const set = (id, msg) => {
      document.getElementById(id + 'Err').textContent = msg;
      document.getElementById(id).setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) ok = false;
    };
    set('auName', name.length < 3 ? 'Nama minimal 3 karakter.' : '');
    set('auEmail', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Format email tidak valid.' : state.accounts.some((a) => a.email.toLowerCase() === email) ? 'Email sudah terdaftar.' : '');
    set('auPassword', pw.length < 8 ? 'Minimal 8 karakter.' : '');
    if (!ok) return;
    state.accounts.push({
      id: 'acc-staff-' + Date.now(),
      role,
      name,
      email,
      phone,
      memberId: null,
      title: ROLE_LABEL[role],
      initials: getInitials(name),
      active: true,
      createdAt: new Date().toISOString().slice(0, 10),
      passwordHash: await hashPassword(pw),
    });
    saveState(state);
    logAudit('tambah-akun', `Akun staf ${email} (${role}) dibuat`);
    toast(`Akun ${name} berhasil dibuat.`);
    closeModal('addUserModal');
    rerender();
  });
}

mountPage({
  active: 'pengguna',
  title: 'Pengguna & Role',
  subtitle: 'Manajemen akun, peran akses, dan kata sandi',
  searchPlaceholder: 'Cari pengguna...',
  adminOnly: true,
  render,
});
