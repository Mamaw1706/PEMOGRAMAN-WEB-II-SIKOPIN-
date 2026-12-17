/* ==========================================================================
   Halaman: Data Master Anggota
   Direktori, filter, verifikasi pendaftar, detail, edit, dan nonaktifkan.
   ========================================================================== */

import {
  getState,
  getSummary,
  findMember,
  memberTotalSimpanan,
  memberOutstanding,
  approveMember,
  rejectMember,
  updateMember,
  setMemberStatus,
  addMember,
  formatRupiah,
  formatDateID,
  escapeHtml,
  MEMBER_STATUS,
} from '../data.js';

import { icon, toast, confirmAction, promptReason, openModal, closeModal, emptyRow, statusBadge } from '../ui.js';
import { mountPage } from '../runner.js';

const state = () => getState();

let filter = 'semua';
let query = '';

function memberRows() {
  const s = state();
  const q = query.trim().toLowerCase();
  return s.members.filter((m) => {
    const matchStatus =
      filter === 'semua' ? true : filter === 'aktif' ? m.status === MEMBER_STATUS.ACTIVE : filter === 'pending' ? m.status === MEMBER_STATUS.PENDING : m.status === MEMBER_STATUS.INACTIVE;
    const matchQuery = !q || [m.name, m.memberNo, m.nik, m.email, m.phone].join(' ').toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });
}

function tableHtml() {
  const rows = memberRows();
  if (!rows.length) return emptyRow(7, 'Tidak ada anggota', 'Ubah filter atau kata pencarian.', 'users');
  const s = state();
  return rows
    .map((m) => {
      const isPending = m.status === MEMBER_STATUS.PENDING;
      return `<tr>
        <td>
          <div class="cell-user">
            <span class="avatar ${isPending ? 'avatar--amber' : m.status === 'Nonaktif' ? 'avatar--red' : 'avatar--green'}">${escapeHtml(m.name.slice(0, 2).toUpperCase())}</span>
            <div>
              <div class="cell-main">${escapeHtml(m.name)}</div>
              <div class="cell-sub">${escapeHtml(m.memberNo)} &middot; NIK ${escapeHtml(m.nik)}</div>
            </div>
          </div>
        </td>
        <td><div>${escapeHtml(m.phone)}</div><div class="cell-sub">${escapeHtml(m.email)}</div></td>
        <td class="num"><strong>${formatRupiah(memberTotalSimpanan(m))}</strong><div class="cell-sub">Pokok+Wajib+Sukarela</div></td>
        <td class="num">${formatRupiah(memberOutstanding(s, m.id))}</td>
        <td>${statusBadge(m.status)}</td>
        <td class="num">${formatRupiah(m.plafonMaksimal)}</td>
        <td>
          <div class="cell-actions">
            ${isPending ? `<button class="btn btn--success btn--sm" data-approve="${m.id}">Terima</button><button class="btn btn--danger-outline btn--sm" data-reject="${m.id}">Tolak</button>` : ''}
            <button class="btn btn--secondary btn--sm" data-detail="${m.id}">Detail</button>
          </div>
        </td>
      </tr>`;
    })
    .join('');
}

function render({ main, rerender }) {
  const s = getSummary();

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h2 class="page-head__title">Direktori anggota</h2>
        <p class="page-head__desc">Verifikasi pendaftar baru, edit identitas, dan tinjau saldo tiap anggota.</p>
      </div>
      <button type="button" class="btn btn--primary" id="btnAddMember">${icon('plus', 'btn__icon')} Tambah anggota</button>
    </div>

    <section class="grid grid--3" aria-label="Statistik keanggotaan">
      <article class="card"><div class="kpi__label">Total terdaftar</div><div class="kpi__value" style="color:var(--primary)">${s.totalMembers}</div><p class="card__subtitle">Seluruh anggota di sistem</p></article>
      <article class="card"><div class="kpi__label">Anggota aktif</div><div class="kpi__value" style="color:var(--success)">${s.activeCount}</div><p class="card__subtitle">Bisa mengakses portal &amp; pinjaman</p></article>
      <article class="card"><div class="kpi__label">Menunggu verifikasi</div><div class="kpi__value" style="color:var(--warning)">${s.pendingCount}</div><p class="card__subtitle">Perlu keputusan pengurus</p></article>
    </section>

    <section class="card" aria-labelledby="tblTitle">
      <div class="toolbar">
        <div>
          <h2 id="tblTitle" class="card__title">Daftar anggota</h2>
          <p class="card__subtitle">Klik Detail untuk melihat riwayat dan mengubah data</p>
        </div>
        <div class="toolbar__group">
          <div class="seg" role="tablist" aria-label="Filter status">
            <button type="button" class="seg__btn seg__btn--active" data-filter="semua" role="tab" aria-selected="true">Semua</button>
            <button type="button" class="seg__btn" data-filter="aktif" role="tab" aria-selected="false">Aktif</button>
            <button type="button" class="seg__btn" data-filter="pending" role="tab" aria-selected="false">Menunggu</button>
            <button type="button" class="seg__btn" data-filter="nonaktif" role="tab" aria-selected="false">Nonaktif</button>
          </div>
          <input type="search" id="memberSearch" class="input" style="width:230px" placeholder="Cari nama / NIK / email" aria-label="Cari anggota" />
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Anggota &amp; NIK</th><th>Kontak</th><th class="num">Total simpanan</th><th class="num">Outstanding</th><th>Status</th><th class="num">Plafon</th><th>Aksi</th></tr></thead>
          <tbody id="membersBody">${tableHtml()}</tbody>
        </table>
      </div>
    </section>

    <!-- Modal detail / edit -->
    <div id="memberModal" class="modal" role="dialog" aria-modal="true" aria-labelledby="memberModalTitle" aria-hidden="true">
      <div class="modal__dialog modal__dialog--wide">
        <div class="modal__header">
          <h3 id="memberModalTitle" class="modal__title">Rincian anggota</h3>
          <button type="button" class="modal__close" data-close-modal="memberModal" aria-label="Tutup">${icon('close')}</button>
        </div>
        <div class="modal__body" id="memberModalBody"></div>
        <div class="modal__footer">
          <button type="button" class="btn btn--secondary" data-close-modal="memberModal">Tutup</button>
        </div>
      </div>
    </div>

    <!-- Modal tambah -->
    <div id="addModal" class="modal" role="dialog" aria-modal="true" aria-labelledby="addModalTitle" aria-hidden="true">
      <div class="modal__dialog">
        <div class="modal__header">
          <h3 id="addModalTitle" class="modal__title">Tambah anggota</h3>
          <button type="button" class="modal__close" data-close-modal="addModal" aria-label="Tutup">${icon('close')}</button>
        </div>
        <form id="addMemberForm" novalidate>
          <div class="modal__body">
            <div class="field">
              <label class="label" for="amName">Nama lengkap <span class="req">*</span></label>
              <input id="amName" class="input" maxlength="80" required />
              <span class="error-text" id="amNameErr" role="alert"></span>
            </div>
            <div class="form-grid">
              <div class="field">
                <label class="label" for="amNik">NIK <span class="req">*</span></label>
                <input id="amNik" class="input" inputmode="numeric" maxlength="16" required />
                <span class="error-text" id="amNikErr" role="alert"></span>
              </div>
              <div class="field">
                <label class="label" for="amPhone">Telepon <span class="req">*</span></label>
                <input id="amPhone" class="input" inputmode="tel" required />
                <span class="error-text" id="amPhoneErr" role="alert"></span>
              </div>
            </div>
            <div class="field">
              <label class="label" for="amEmail">Email <span class="req">*</span></label>
              <input id="amEmail" type="email" class="input" required />
              <span class="error-text" id="amEmailErr" role="alert"></span>
            </div>
            <div class="field">
              <label class="label" for="amStatus">Status awal</label>
              <select id="amStatus" class="select">
                <option value="Aktif">Langsung aktif</option>
                <option value="Menunggu Verifikasi">Menunggu verifikasi</option>
              </select>
            </div>
            <div class="alert alert--danger" id="amFormErr" role="alert" hidden><span data-error-text></span></div>
          </div>
          <div class="modal__footer">
            <button type="button" class="btn btn--secondary" data-close-modal="addModal">Batal</button>
            <button type="submit" class="btn btn--primary">Simpan anggota</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const refresh = () => {
    document.getElementById('membersBody').innerHTML = tableHtml();
    bindRows();
  };

  document.querySelectorAll('[data-filter]').forEach((btn) =>
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach((b) => {
        b.classList.toggle('seg__btn--active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      refresh();
    })
  );

  const searchInput = document.getElementById('memberSearch');
  searchInput?.addEventListener('input', () => {
    query = searchInput.value;
    refresh();
  });

  document.getElementById('btnAddMember')?.addEventListener('click', () => openModal('addModal'));

  function bindRows() {
    const s = state();
    document.querySelectorAll('[data-approve]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const res = approveMember(btn.dataset.approve);
        toast(res.ok ? `${res.member.name} kini anggota aktif.` : res.message, res.ok ? 'success' : 'error');
        if (res.ok) rerender();
      })
    );
    document.querySelectorAll('[data-reject]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const m = findMember(s, btn.dataset.reject);
        const reason = await promptReason({ title: 'Tolak pendaftaran', label: `Alasan menolak ${m?.name || 'anggota'} (opsional)` });
        if (reason === null) return;
        const res = rejectMember(btn.dataset.reject, reason);
        toast(res.ok ? `Pendaftaran ${res.member.name} ditolak.` : res.message, res.ok ? 'success' : 'error');
        if (res.ok) rerender();
      })
    );
    document.querySelectorAll('[data-detail]').forEach((btn) => btn.addEventListener('click', () => openDetail(btn.dataset.detail)));
  }

  function openDetail(memberId) {
    const s = state();
    const m = findMember(s, memberId);
    if (!m) return;
    const loans = s.loans.filter((l) => l.memberId === m.id);
    const txs = s.transactions.filter((t) => t.memberId === m.id).slice(0, 5);
    const isPending = m.status === MEMBER_STATUS.PENDING;

    document.getElementById('memberModalTitle').textContent = `Anggota: ${m.name}`;
    document.getElementById('memberModalBody').innerHTML = `
      <div class="detail-hero">
        <span class="avatar avatar--lg ${isPending ? 'avatar--amber' : 'avatar--green'}">${escapeHtml(m.name.slice(0, 2).toUpperCase())}</span>
        <div>
          <div class="detail-hero__name">${escapeHtml(m.name)}</div>
          <div class="detail-hero__meta">${escapeHtml(m.memberNo)} &middot; bergabung ${formatDateID(m.joinDate)} &middot; ${escapeHtml(m.skor)}</div>
        </div>
        <span style="margin-left:auto">${statusBadge(m.status)}</span>
      </div>

      <form id="editMemberForm" novalidate>
        <div class="form-grid">
          <div class="field"><label class="label" for="emName">Nama <span class="req">*</span></label><input id="emName" class="input" value="${escapeHtml(m.name)}" /><span class="error-text" id="emNameErr" role="alert"></span></div>
          <div class="field"><label class="label" for="emNik">NIK <span class="req">*</span></label><input id="emNik" class="input" maxlength="16" value="${escapeHtml(m.nik)}" /><span class="error-text" id="emNikErr" role="alert"></span></div>
          <div class="field"><label class="label" for="emPhone">Telepon <span class="req">*</span></label><input id="emPhone" class="input" value="${escapeHtml(m.phone)}" /><span class="error-text" id="emPhoneErr" role="alert"></span></div>
          <div class="field"><label class="label" for="emEmail">Email <span class="req">*</span></label><input id="emEmail" type="email" class="input" value="${escapeHtml(m.email)}" /><span class="error-text" id="emEmailErr" role="alert"></span></div>
          <div class="field"><label class="label" for="emPlafon">Plafon maksimal (Rp)</label><input id="emPlafon" type="number" min="0" step="100000" class="input" value="${Number(m.plafonMaksimal) || 0}" /></div>
          <div class="field"><label class="label" for="emCategory">Kategori</label>
            <select id="emCategory" class="select">
              <option value="biasa" ${m.category === 'biasa' ? 'selected' : ''}>Anggota Biasa</option>
              <option value="luar-biasa" ${m.category === 'luar-biasa' ? 'selected' : ''}>Anggota Luar Biasa</option>
            </select>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn--primary btn--sm">Simpan perubahan</button>
          ${
            m.status === MEMBER_STATUS.ACTIVE
              ? `<button type="button" class="btn btn--danger-outline btn--sm" id="btnDeactivate">Nonaktifkan</button>`
              : m.status === MEMBER_STATUS.INACTIVE
                ? `<button type="button" class="btn btn--success btn--sm" id="btnReactivate">Aktifkan kembali</button>`
                : ''
          }
        </div>
      </form>

      <hr class="divider" style="margin:16px 0" />

      <div class="grid grid--2">
        <div>
          <div class="eyebrow" style="margin-bottom:8px">Saldo</div>
          <dl>
            <div class="summary-row"><dt>Simpanan pokok</dt><dd>${formatRupiah(m.simpananPokok)}</dd></div>
            <div class="summary-row"><dt>Simpanan wajib</dt><dd>${formatRupiah(m.simpananWajib)}</dd></div>
            <div class="summary-row"><dt>Simpanan sukarela</dt><dd>${formatRupiah(m.simpananSukarela)}</dd></div>
            <div class="summary-row"><dt>Outstanding pinjaman</dt><dd>${formatRupiah(memberOutstanding(s, m.id))}</dd></div>
          </dl>
        </div>
        <div>
          <div class="eyebrow" style="margin-bottom:8px">Pinjaman (${loans.length})</div>
          ${
            loans.length
              ? loans
                  .map((l) => `<div class="summary-row"><dt>${escapeHtml(l.loanNo)} &middot; ${l.tenor} bln</dt><dd>${formatRupiah(l.amount)} <span class="badge badge--neutral">${escapeHtml(l.status)}</span></dd></div>`)
                  .join('')
              : '<p class="small subtle">Belum ada pinjaman.</p>'
          }
        </div>
      </div>

      <div class="eyebrow" style="margin:16px 0 8px">Transaksi terakhir</div>
      ${
        txs.length
          ? txs
              .map(
                (t) =>
                  `<div class="summary-row"><dt>${escapeHtml(t.type)} &middot; ${formatDateID(t.date)}</dt><dd class="${t.direction === 'out' ? 'text-danger' : 'text-success'}">${t.direction === 'out' ? '-' : '+'}${formatRupiah(t.amount)}</dd></div>`
              )
              .join('')
          : '<p class="small subtle">Belum ada transaksi.</p>'
      }

      ${
        isPending
          ? `<div class="row row--end" style="margin-top:16px;gap:8px">
              <button type="button" class="btn btn--danger-outline" id="modalReject">Tolak pendaftaran</button>
              <button type="button" class="btn btn--success" id="modalApprove">Terima sebagai anggota</button>
            </div>`
          : ''
      }
    `;

    document.getElementById('editMemberForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = updateMember(m.id, {
        name: document.getElementById('emName').value,
        nik: document.getElementById('emNik').value,
        phone: document.getElementById('emPhone').value,
        email: document.getElementById('emEmail').value,
        plafonMaksimal: document.getElementById('emPlafon').value,
        category: document.getElementById('emCategory').value,
      });
      if (!res.ok) {
        const map = { name: 'emNameErr', nik: 'emNikErr', phone: 'emPhoneErr', email: 'emEmailErr' };
        Object.entries(res.errors || {}).forEach(([k, msg]) => {
          const node = document.getElementById(map[k]);
          if (node) node.textContent = msg;
        });
        if (!res.errors) toast(res.message, 'error');
        return;
      }
      toast('Data anggota diperbarui.');
      closeModal('memberModal');
      rerender();
    });

    document.getElementById('btnDeactivate')?.addEventListener('click', async () => {
      const yes = await confirmAction({ title: 'Nonaktifkan anggota', message: `${m.name} tidak akan bisa mengakses portal sampai diaktifkan kembali.`, confirmLabel: 'Nonaktifkan', danger: true });
      if (!yes) return;
      const res = setMemberStatus(m.id, MEMBER_STATUS.INACTIVE);
      toast(res.ok ? `${m.name} dinonaktifkan.` : res.message, res.ok ? 'success' : 'error');
      if (res.ok) {
        closeModal('memberModal');
        rerender();
      }
    });

    document.getElementById('btnReactivate')?.addEventListener('click', () => {
      const res = setMemberStatus(m.id, MEMBER_STATUS.ACTIVE);
      toast(res.ok ? `${m.name} diaktifkan kembali.` : res.message, res.ok ? 'success' : 'error');
      if (res.ok) {
        closeModal('memberModal');
        rerender();
      }
    });

    document.getElementById('modalApprove')?.addEventListener('click', () => {
      const res = approveMember(m.id);
      toast(res.ok ? `${m.name} kini anggota aktif.` : res.message, res.ok ? 'success' : 'error');
      if (res.ok) {
        closeModal('memberModal');
        rerender();
      }
    });

    document.getElementById('modalReject')?.addEventListener('click', async () => {
      const reason = await promptReason({ title: 'Tolak pendaftaran', label: 'Alasan (opsional)' });
      if (reason === null) return;
      const res = rejectMember(m.id, reason);
      toast(res.ok ? `Pendaftaran ${m.name} ditolak.` : res.message, res.ok ? 'success' : 'error');
      if (res.ok) {
        closeModal('memberModal');
        rerender();
      }
    });

    openModal('memberModal');
  }

  document.getElementById('addMemberForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = addMember(
      {
        name: document.getElementById('amName').value,
        nik: document.getElementById('amNik').value,
        phone: document.getElementById('amPhone').value,
        email: document.getElementById('amEmail').value,
      },
      { status: document.getElementById('amStatus').value }
    );
    if (!res.ok) {
      const map = { name: 'amNameErr', nik: 'amNikErr', phone: 'amPhoneErr', email: 'amEmailErr' };
      ['amNameErr', 'amNikErr', 'amPhoneErr', 'amEmailErr'].forEach((id) => (document.getElementById(id).textContent = ''));
      Object.entries(res.errors || {}).forEach(([k, msg]) => {
        const node = document.getElementById(map[k]);
        if (node) node.textContent = msg;
      });
      return;
    }
    toast(`Anggota ${res.member.name} (${res.member.memberNo}) ditambahkan.`);
    document.getElementById('addMemberForm').reset();
    closeModal('addModal');
    rerender();
  });

  bindRows();
}

mountPage({
  active: 'data-master',
  title: 'Data Master Anggota',
  subtitle: 'Direktori, verifikasi, dan pengelolaan keanggotaan',
  searchPlaceholder: 'Cari nama atau NIK...',
  adminOnly: true,
  render,
});
