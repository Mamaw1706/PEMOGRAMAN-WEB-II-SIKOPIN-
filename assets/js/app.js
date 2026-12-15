/* ==========================================================================
   KopKita (KSP Sejahtera Utama) - Interactive Application Controller
   Menangani Sidebar Toggle, Modal, Validasi Form, Verifikasi Anggota & Grafik
   ========================================================================== */

import {
  ADMIN_PROFILE,
  getState,
  getCurrentUser,
  setCurrentUser,
  registerNewMember,
  approveMemberById,
  rejectMemberById,
  addTransactionRecord,
  addLoanApplicationRecord,
  processLoanRecord,
  formatRupiah,
  escapeHtml,
} from './data.js';
import {
  renderCashflowChart,
  renderPortfolioDonut,
  renderGrowthLineChart,
} from './charts.js';

/* --------------------------------------------------------------------------
   Global Helpers: Toast Notification, Modal & Sidebar Toggle
   -------------------------------------------------------------------------- */
export function showToast(message, isError = false) {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${isError ? 'toast--error' : ''}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3800);
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('modal--open');
    modal.setAttribute('aria-hidden', 'false');
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('modal--open');
    modal.setAttribute('aria-hidden', 'true');
  }
}

function setupGlobalModals() {
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-close-modal');
      if (targetId) closeModal(targetId);
    });
  });

  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('modal--open');
        modal.setAttribute('aria-hidden', 'true');
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal.modal--open').forEach((m) => {
        m.classList.remove('modal--open');
        m.setAttribute('aria-hidden', 'true');
      });
    }
  });
}

function setupSidebarAndShell() {
  const sidebar = document.getElementById('appSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const openBtn = document.getElementById('sidebarToggleBtn');
  const closeBtn = document.getElementById('sidebarCloseBtn');

  const toggleSidebar = (open) => {
    if (!sidebar || !backdrop) return;
    if (open) {
      sidebar.classList.add('sidebar--open');
      backdrop.classList.add('sidebar-backdrop--open');
      openBtn?.setAttribute('aria-expanded', 'true');
    } else {
      sidebar.classList.remove('sidebar--open');
      backdrop.classList.remove('sidebar-backdrop--open');
      openBtn?.setAttribute('aria-expanded', 'false');
    }
  };

  openBtn?.addEventListener('click', () => toggleSidebar(true));
  closeBtn?.addEventListener('click', () => toggleSidebar(false));
  backdrop?.addEventListener('click', () => toggleSidebar(false));

  // Update dynamic member counters in Sidebar
  updateSidebarCounters();

  // Populate active user info
  const user = getCurrentUser();
  const userNameEl = document.getElementById('sidebarUserName');
  const userRoleEl = document.getElementById('sidebarUserRole');
  const userAvatarEl = document.getElementById('sidebarUserAvatar');
  if (userNameEl) userNameEl.textContent = user.name;
  if (userRoleEl) userRoleEl.textContent = user.roleTitle || 'Kepala Operasional';
  if (userAvatarEl) userAvatarEl.textContent = user.initials || 'LF';

  // Quick New Transaction modal button in Topbar
  const topbarNewTxBtn = document.getElementById('openQuickTxBtn');
  topbarNewTxBtn?.addEventListener('click', () => {
    populateMemberSelect('quickTxMember');
    openModal('quickTxModal');
  });

  const quickTxForm = document.getElementById('quickTxForm');
  quickTxForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const memberSelect = document.getElementById('quickTxMember');
    const catSelect = document.getElementById('quickTxCategory');
    const amountInput = document.getElementById('quickTxAmount');
    const channelSelect = document.getElementById('quickTxChannel');
    const notesInput = document.getElementById('quickTxNotes');

    const amountVal = Number(amountInput?.value || 0);
    if (!amountVal || amountVal < 10000) {
      setFieldError('quickTxAmountError', 'Nominal transaksi minimal Rp10.000.');
      amountInput?.classList.add('form-control--error');
      return;
    }
    setFieldError('quickTxAmountError', '');
    amountInput?.classList.remove('form-control--error');

    const tx = addTransactionRecord({
      memberId: memberSelect?.value,
      category: catSelect?.value,
      amount: amountVal,
      channel: channelSelect?.value,
      notes: notesInput?.value || '',
    });

    closeModal('quickTxModal');
    quickTxForm.reset();
    showToast(`Transaksi ${tx.txNo} (${formatRupiah(tx.amount)}) berhasil dicatat.`);

    // Re-render current page
    const page = document.body.dataset.page;
    if (page === 'dashboard') initDashboardPage();
    if (page === 'data-master') initDataMasterPage();
    if (page === 'laporan') initLaporanPage();
  });
}

function updateSidebarCounters() {
  const state = getState();
  const totalCount = state.members.length;
  const pendingCount = state.members.filter((m) => m.status === 'Menunggu Verifikasi').length;

  const badgeTotal = document.getElementById('sidebarTotalMembers');
  if (badgeTotal) badgeTotal.textContent = String(totalCount);

  const badgePending = document.getElementById('sidebarPendingMembers');
  if (badgePending) {
    if (pendingCount > 0) {
      badgePending.textContent = `${pendingCount} Baru`;
      badgePending.style.display = 'inline-block';
    } else {
      badgePending.style.display = 'none';
    }
  }

  const topbarNotif = document.getElementById('topbarDueCount');
  if (topbarNotif) {
    topbarNotif.textContent = String(state.dueInstallments.length + pendingCount);
  }
}

function populateMemberSelect(selectId, onlyActive = true) {
  const select = document.getElementById(selectId);
  if (!select) return;
  const state = getState();
  const list = onlyActive ? state.members.filter((m) => m.status === 'Aktif') : state.members;
  select.innerHTML = list
    .map(
      (m) =>
        `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.memberNo)})</option>`
    )
    .join('');
}

function setFieldError(errorElId, msg) {
  const el = document.getElementById(errorElId);
  if (el) el.textContent = msg;
}

/* --------------------------------------------------------------------------
   Shared Modals: Digital Receipt & WhatsApp Reminder
   -------------------------------------------------------------------------- */
function showReceiptModal(txId) {
  const state = getState();
  const tx = state.transactions.find((t) => t.id === txId);
  if (!tx) return;

  const body = document.getElementById('receiptModalBody');
  if (body) {
    body.innerHTML = `
      <div class="receipt-box">
        <div style="text-align:center; margin-bottom:14px;">
          <strong style="font-size:15px; color:#004287;">KSP SEJAHTERA UTAMA (KopKita)</strong>
          <div style="font-size:11px; color:#737782;">Bukti Transaksi Keuangan Resmi</div>
        </div>
        <div class="receipt-row"><span>No. Kuitansi</span><strong class="tabular-nums">${escapeHtml(tx.txNo)}</strong></div>
        <div class="receipt-row"><span>Tanggal & Waktu</span><span>${escapeHtml(tx.date)}, ${escapeHtml(tx.time)}</span></div>
        <div class="receipt-row"><span>Nama Anggota</span><strong>${escapeHtml(tx.memberName)} (${escapeHtml(tx.memberNo)})</strong></div>
        <div class="receipt-row"><span>Jenis Transaksi</span><span>${escapeHtml(tx.type)}</span></div>
        <div class="receipt-row"><span>Saluran Bayar</span><span>${escapeHtml(tx.channel)}</span></div>
        <div class="receipt-row"><span>Status</span><strong style="color:#006e2b;">${escapeHtml(tx.status)}</strong></div>
        <div class="receipt-row" style="font-size:15px; padding-top:12px;">
          <strong>Total Nominal</strong>
          <strong class="tabular-nums" style="color:${tx.isNegative ? '#ba1a1a' : '#004287'};">
            ${tx.isNegative ? '-' : ''}${formatRupiah(tx.amount)}
          </strong>
        </div>
        <div style="margin-top:16px; font-size:11px; color:#737782; text-align:right;">
          Diverifikasi oleh: <strong>${escapeHtml(ADMIN_PROFILE.name)}</strong>
        </div>
      </div>
    `;
  }
  openModal('receiptModal');
}

function showWhatsAppModal(dueId) {
  const state = getState();
  const due = state.dueInstallments.find((d) => d.id === dueId);
  if (!due) return;

  const targetEl = document.getElementById('waTargetInfo');
  const msgEl = document.getElementById('waMessageText');
  if (targetEl) {
    targetEl.textContent = `${due.memberName} (${due.phone}) • ${due.installmentPeriod}`;
  }
  if (msgEl) {
    msgEl.value = `Yth. Bapak/Ibu ${due.memberName} (${due.memberNo}),\n\nMengingatkan tagihan ${due.loanType} (${due.installmentPeriod}) sebesar ${formatRupiah(due.amount)} dengan jatuh tempo ${due.dueDate} (${due.statusNotice}).\n\nPembayaran dapat dilakukan melalui Transfer Bank BCA/Mandiri atau Teller KSP Sejahtera Utama.\n\nHormat kami,\n${ADMIN_PROFILE.name}\nKopKita - KSP Sejahtera Utama`;
  }
  openModal('waModal');
}

/* --------------------------------------------------------------------------
   PAGE 1: LOGIN & REGISTRASI CALON ANGGOTA (index.html)
   -------------------------------------------------------------------------- */
function initLoginPage() {
  const tabs = document.querySelectorAll('[data-auth-tab]');
  const panels = document.querySelectorAll('[data-auth-panel]');

  const switchAuthTab = (tabName) => {
    tabs.forEach((t) => {
      t.classList.toggle('auth-tab--active', t.getAttribute('data-auth-tab') === tabName);
    });
    panels.forEach((p) => {
      p.style.display = p.getAttribute('data-auth-panel') === tabName ? 'block' : 'none';
    });
  };

  tabs.forEach((t) => {
    t.addEventListener('click', () => {
      const target = t.getAttribute('data-auth-tab');
      if (target) switchAuthTab(target);
    });
  });

  const renderQuickAccounts = () => {
    const state = getState();
    const activeCount = state.members.filter((m) => m.status === 'Aktif').length;
    const pendingCount = state.members.filter((m) => m.status === 'Menunggu Verifikasi').length;

    const statTotal = document.getElementById('loginStatTotal');
    const statActive = document.getElementById('loginStatActive');
    const statPending = document.getElementById('loginStatPending');
    const listTitle = document.getElementById('loginMemberCountLabel');

    if (statTotal) statTotal.textContent = String(state.members.length);
    if (statActive) statActive.textContent = String(activeCount);
    if (statPending) statPending.textContent = String(pendingCount);
    if (listTitle) listTitle.textContent = `Anggota Koperasi Terdaftar (${state.members.length})`;

    const picker = document.getElementById('quickMemberList');
    if (picker) {
      picker.innerHTML = state.members
        .map((m) => {
          const isPending = m.status === 'Menunggu Verifikasi';
          return `
            <button type="button" class="account-picker-btn" data-login-member="${escapeHtml(m.id)}">
              <div class="member-cell">
                <span class="avatar-circle ${escapeHtml(m.avatarClass)}">${escapeHtml(m.initials)}</span>
                <div>
                  <div class="member-cell__name">${escapeHtml(m.name)}</div>
                  <div class="member-cell__sub">${escapeHtml(m.memberNo)} • ${escapeHtml(m.email)}</div>
                </div>
              </div>
              <span class="badge ${isPending ? 'badge--warning' : 'badge--success'}">
                ${escapeHtml(m.status)}
              </span>
            </button>
          `;
        })
        .join('');

      picker.querySelectorAll('[data-login-member]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-login-member');
          const freshState = getState();
          const member = freshState.members.find((m) => m.id === id);
          if (!member) return;

          if (member.status === 'Menunggu Verifikasi') {
            const nameSlot = document.getElementById('pendingMemberNameModal');
            if (nameSlot) nameSlot.textContent = `${member.name} (${member.memberNo})`;
            openModal('pendingNoticeModal');
            return;
          }

          setCurrentUser({
            id: member.id,
            name: member.name,
            email: member.email,
            role: 'anggota',
            roleTitle: `Anggota (${member.memberNo})`,
            initials: member.initials,
          });
          window.location.href = 'pages/portal-anggota.html';
        });
      });
    }
  };

  renderQuickAccounts();

  // Admin quick login button
  document.getElementById('btnLoginAdminQuick')?.addEventListener('click', () => {
    setCurrentUser(ADMIN_PROFILE);
    window.location.href = 'pages/dashboard.html';
  });

  document.getElementById('btnAdminVerifyFromModal')?.addEventListener('click', () => {
    setCurrentUser(ADMIN_PROFILE);
    window.location.href = 'pages/data-master.html';
  });

  // Manual Login Form Validation
  const manualForm = document.getElementById('manualLoginForm');
  manualForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const emailInput = document.getElementById('loginEmail');
    const passInput = document.getElementById('loginPassword');
    const roleSelect = document.getElementById('loginRole');

    const emailVal = (emailInput?.value || '').trim();
    const passVal = passInput?.value || '';

    let valid = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setFieldError('loginEmailError', 'Masukkan format email yang valid.');
      emailInput?.classList.add('form-control--error');
      valid = false;
    } else {
      setFieldError('loginEmailError', '');
      emailInput?.classList.remove('form-control--error');
    }

    if (passVal.length < 4) {
      setFieldError('loginPasswordError', 'Kata sandi minimal 4 karakter.');
      passInput?.classList.add('form-control--error');
      valid = false;
    } else {
      setFieldError('loginPasswordError', '');
      passInput?.classList.remove('form-control--error');
    }

    if (!valid) return;

    if (roleSelect?.value === 'pengurus') {
      setCurrentUser(ADMIN_PROFILE);
      window.location.href = 'pages/dashboard.html';
      return;
    }

    const state = getState();
    const matched = state.members.find((m) => m.email.toLowerCase() === emailVal.toLowerCase());
    if (!matched) {
      setFieldError('loginEmailError', 'Email tidak ditemukan pada daftar anggota koperasi.');
      return;
    }
    if (matched.status === 'Menunggu Verifikasi') {
      const nameSlot = document.getElementById('pendingMemberNameModal');
      if (nameSlot) nameSlot.textContent = `${matched.name} (${matched.memberNo})`;
      openModal('pendingNoticeModal');
      return;
    }

    setCurrentUser({
      id: matched.id,
      name: matched.name,
      email: matched.email,
      role: 'anggota',
      roleTitle: `Anggota (${matched.memberNo})`,
      initials: matched.initials,
    });
    window.location.href = 'pages/portal-anggota.html';
  });

  // Self-Registration Form Validation
  const regForm = document.getElementById('registerMemberForm');
  regForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameEl = document.getElementById('regName');
    const nikEl = document.getElementById('regNik');
    const phoneEl = document.getElementById('regPhone');
    const emailEl = document.getElementById('regEmail');
    const catEl = document.getElementById('regCategory');

    const name = (nameEl?.value || '').trim();
    const nik = (nikEl?.value || '').trim();
    const phone = (phoneEl?.value || '').trim();
    const email = (emailEl?.value || '').trim();

    let isValid = true;
    if (name.length < 3) {
      setFieldError('regNameError', 'Nama lengkap minimal 3 huruf.');
      nameEl?.classList.add('form-control--error');
      isValid = false;
    } else {
      setFieldError('regNameError', '');
      nameEl?.classList.remove('form-control--error');
    }

    if (!/^\d{16}$/.test(nik)) {
      setFieldError('regNikError', 'NIK wajib terdiri dari tepat 16 digit angka.');
      nikEl?.classList.add('form-control--error');
      isValid = false;
    } else {
      setFieldError('regNikError', '');
      nikEl?.classList.remove('form-control--error');
    }

    if (!/^08\d{8,12}$/.test(phone.replace(/[-\s]/g, ''))) {
      setFieldError('regPhoneError', 'Nomor WhatsApp harus diawali 08 (10-14 digit).');
      phoneEl?.classList.add('form-control--error');
      isValid = false;
    } else {
      setFieldError('regPhoneError', '');
      phoneEl?.classList.remove('form-control--error');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError('regEmailError', 'Format alamat email tidak valid.');
      emailEl?.classList.add('form-control--error');
      isValid = false;
    } else {
      setFieldError('regEmailError', '');
      emailEl?.classList.remove('form-control--error');
    }

    if (!isValid) return;

    const created = registerNewMember({
      name,
      nik,
      phone,
      email,
      category: catEl?.value || 'biasa',
      status: 'Menunggu Verifikasi',
    });

    regForm.reset();
    renderQuickAccounts();
    switchAuthTab('quick');
    showToast(`Pendaftaran ${created.name} berhasil dikirim. Menunggu verifikasi Admin.`);
  });
}

/* --------------------------------------------------------------------------
   PAGE 2: DASHBOARD FINANCE & OPERASIONAL (pages/dashboard.html)
   -------------------------------------------------------------------------- */
function initDashboardPage() {
  const state = getState();
  updateSidebarCounters();

  // Compute KPI figures dynamically
  const activeMembers = state.members.filter((m) => m.status === 'Aktif');
  const pendingMembers = state.members.filter((m) => m.status === 'Menunggu Verifikasi');
  const totalSimpanan = state.members.reduce(
    (acc, m) => acc + m.simpananPokok + m.simpananWajib + m.simpananSukarela,
    0
  );
  const totalPinjaman = state.members.reduce((acc, m) => acc + m.totalPinjamanAktif, 0);
  const netTxCash = state.transactions.reduce(
    (acc, t) => acc + (t.isNegative ? -t.amount : t.amount),
    1020000000
  );

  const kpiKas = document.getElementById('kpiTotalKas');
  const kpiSimpanan = document.getElementById('kpiTotalSimpanan');
  const kpiPinjaman = document.getElementById('kpiTotalPinjaman');
  const kpiAnggota = document.getElementById('kpiTotalAnggota');
  const kpiAnggotaMeta = document.getElementById('kpiAnggotaMeta');

  if (kpiKas) kpiKas.textContent = formatRupiah(netTxCash);
  if (kpiSimpanan) kpiSimpanan.textContent = formatRupiah(totalSimpanan);
  if (kpiPinjaman) kpiPinjaman.textContent = formatRupiah(totalPinjaman);
  if (kpiAnggota) kpiAnggota.textContent = `${state.members.length} Anggota`;
  if (kpiAnggotaMeta) {
    kpiAnggotaMeta.textContent = `${activeMembers.length} Aktif • ${pendingMembers.length} Menunggu Verifikasi`;
  }

  // Pending Verification Banner
  const banner = document.getElementById('pendingVerificationBanner');
  const pendingListEl = document.getElementById('dashboardPendingList');
  if (banner && pendingListEl) {
    if (pendingMembers.length === 0) {
      banner.style.display = 'none';
    } else {
      banner.style.display = 'flex';
      pendingListEl.innerHTML = pendingMembers
        .map(
          (m) => `
          <div class="pending-item">
            <div class="pending-item__info">
              <span class="avatar-circle ${escapeHtml(m.avatarClass)}">${escapeHtml(m.initials)}</span>
              <div>
                <div class="pending-item__name">${escapeHtml(m.name)} (${escapeHtml(m.memberNo)})</div>
                <div class="pending-item__meta">NIK: ${escapeHtml(m.nik)} • WA: ${escapeHtml(m.phone)}</div>
              </div>
            </div>
            <div class="pending-item__actions">
              <button type="button" class="btn btn--success btn--sm" data-approve-member="${escapeHtml(m.id)}">Terima</button>
              <button type="button" class="btn btn--danger-outline btn--sm" data-reject-member="${escapeHtml(m.id)}">Tolak</button>
            </div>
          </div>
        `
        )
        .join('');

      pendingListEl.querySelectorAll('[data-approve-member]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-approve-member');
          const approved = approveMemberById(id);
          if (approved) {
            showToast(`${approved.name} resmi diterima sebagai Anggota Aktif.`);
            initDashboardPage();
          }
        });
      });

      pendingListEl.querySelectorAll('[data-reject-member]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-reject-member');
          const rejected = rejectMemberById(id);
          if (rejected) {
            showToast(`Pendaftaran ${rejected.name} ditolak dan dihapus dari antrean.`, true);
            initDashboardPage();
          }
        });
      });
    }
  }

  // Render Interactive Charts
  renderCashflowChart('cashflowChart', 'cashflowTooltip', '6m');
  renderPortfolioDonut('portfolioChart', 'portfolioTooltip', state.members);

  document.querySelectorAll('[data-chart-range]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-chart-range]').forEach((b) => b.classList.remove('tab-pill--active'));
      btn.classList.add('tab-pill--active');
      const range = btn.getAttribute('data-chart-range') || '6m';
      renderCashflowChart('cashflowChart', 'cashflowTooltip', range);
    });
  });

  // Render Loan Queue
  const loanBody = document.getElementById('dashboardLoanQueueBody');
  if (loanBody) {
    if (state.loans.length === 0) {
      loanBody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#737782;">Semua pengajuan pinjaman telah diproses.</td></tr>';
    } else {
      loanBody.innerHTML = state.loans
        .map(
          (l) => `
          <tr>
            <td>
              <div class="member-cell__name">${escapeHtml(l.memberName)}</div>
              <div class="member-cell__sub">${escapeHtml(l.memberNo)} • Skor ${escapeHtml(l.score)}</div>
            </td>
            <td>${escapeHtml(l.loanType)} (${escapeHtml(l.tenor)})</td>
            <td class="tabular-nums"><strong>${formatRupiah(l.amount)}</strong></td>
            <td><span class="badge ${l.actionLabel === 'Cairkan' ? 'badge--success' : 'badge--warning'}">${escapeHtml(l.status)}</span></td>
            <td>
              <button type="button" class="btn ${l.actionLabel === 'Cairkan' ? 'btn--success' : 'btn--primary'} btn--sm" data-process-loan="${escapeHtml(l.id)}">
                ${escapeHtml(l.actionLabel)}
              </button>
            </td>
          </tr>
        `
        )
        .join('');

      loanBody.querySelectorAll('[data-process-loan]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const loanId = btn.getAttribute('data-process-loan');
          const res = processLoanRecord(loanId);
          if (res?.action === 'reviewed') {
            showToast(`Pengajuan ${res.loan.memberName} disetujui surveyor & siap dicairkan.`);
          } else if (res?.action === 'disbursed') {
            showToast(`Dana ${formatRupiah(res.loan.amount)} untuk ${res.loan.memberName} berhasil dicairkan.`);
          }
          initDashboardPage();
        });
      });
    }
  }

  // Render Recent Transactions with Search Filter
  const renderTxTable = (keyword = '') => {
    const txBody = document.getElementById('dashboardTxBody');
    if (!txBody) return;
    const q = keyword.trim().toLowerCase();
    const filtered = state.transactions.filter(
      (t) =>
        !q ||
        t.memberName.toLowerCase().includes(q) ||
        t.txNo.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q)
    );

    txBody.innerHTML = filtered
      .slice(0, 8)
      .map((t) => {
        const badgeCls =
          t.status === 'Menunggak'
            ? 'badge--danger'
            : t.status === 'Lunas' || t.status === 'Lancar'
              ? 'badge--success'
              : 'badge--info';
        return `
          <tr>
            <td>
              <div class="member-cell__name tabular-nums">${escapeHtml(t.txNo)}</div>
              <div class="member-cell__sub">${escapeHtml(t.date)}, ${escapeHtml(t.time)}</div>
            </td>
            <td>
              <div class="member-cell__name">${escapeHtml(t.memberName)}</div>
              <div class="member-cell__sub">${escapeHtml(t.type)}</div>
            </td>
            <td class="tabular-nums" style="font-weight:700; color:${t.isNegative ? '#ba1a1a' : '#006e2b'};">
              ${t.isNegative ? '-' : '+'}${formatRupiah(t.amount)}
            </td>
            <td><span class="badge ${badgeCls}">${escapeHtml(t.status)}</span></td>
            <td>
              <button type="button" class="btn btn--secondary btn--sm" data-open-receipt="${escapeHtml(t.id)}">
                Kuitansi
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    txBody.querySelectorAll('[data-open-receipt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showReceiptModal(btn.getAttribute('data-open-receipt'));
      });
    });
  };

  renderTxTable();

  const searchInput = document.getElementById('globalSearchInput');
  searchInput?.addEventListener('input', (e) => {
    renderTxTable(e.target.value);
  });

  // Resize listener for responsive charts
  window.onresize = () => {
    const activeRange =
      document.querySelector('[data-chart-range].tab-pill--active')?.getAttribute('data-chart-range') || '6m';
    renderCashflowChart('cashflowChart', 'cashflowTooltip', activeRange);
    renderPortfolioDonut('portfolioChart', 'portfolioTooltip', getState().members);
  };
}

/* --------------------------------------------------------------------------
   PAGE 3: DATA MASTER ANGGOTA & VERIFIKASI (pages/data-master.html)
   -------------------------------------------------------------------------- */
let activeMasterFilter = 'semua';

function initDataMasterPage() {
  const renderMasterTable = () => {
    const state = getState();
    updateSidebarCounters();

    const activeMembers = state.members.filter((m) => m.status === 'Aktif');
    const pendingMembers = state.members.filter((m) => m.status === 'Menunggu Verifikasi');

    const statTotal = document.getElementById('masterTotalCount');
    const statActive = document.getElementById('masterActiveCount');
    const statPending = document.getElementById('masterPendingCount');
    if (statTotal) statTotal.textContent = String(state.members.length);
    if (statActive) statActive.textContent = String(activeMembers.length);
    if (statPending) statPending.textContent = String(pendingMembers.length);

    const searchKeyword = (document.getElementById('masterSearchInput')?.value || '').trim().toLowerCase();
    const globalSearch = (document.getElementById('globalSearchInput')?.value || '').trim().toLowerCase();
    const q = searchKeyword || globalSearch;

    const filtered = state.members.filter((m) => {
      const matchStatus =
        activeMasterFilter === 'semua'
          ? true
          : activeMasterFilter === 'aktif'
            ? m.status === 'Aktif'
            : m.status === 'Menunggu Verifikasi';
      const matchQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.memberNo.toLowerCase().includes(q) ||
        m.nik.includes(q);
      return matchStatus && matchQuery;
    });

    const tbody = document.getElementById('masterMembersBody');
    if (!tbody) return;

    if (filtered.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="6" style="text-align:center; color:#737782; padding:24px;">Tidak ada data anggota yang sesuai filter.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map((m) => {
        const totalSimpanan = m.simpananPokok + m.simpananWajib + m.simpananSukarela;
        const isPending = m.status === 'Menunggu Verifikasi';
        return `
          <tr>
            <td>
              <div class="member-cell">
                <span class="avatar-circle ${escapeHtml(m.avatarClass)}">${escapeHtml(m.initials)}</span>
                <div>
                  <div class="member-cell__name">${escapeHtml(m.name)}</div>
                  <div class="member-cell__sub">${escapeHtml(m.memberNo)} • NIK ${escapeHtml(m.nik)}</div>
                </div>
              </div>
            </td>
            <td>
              <div>${escapeHtml(m.phone)}</div>
              <div class="member-cell__sub">${escapeHtml(m.email)}</div>
            </td>
            <td class="tabular-nums">
              <strong>${formatRupiah(totalSimpanan)}</strong>
              <div class="member-cell__sub">Pokok + Wajib + Sukarela</div>
            </td>
            <td class="tabular-nums">${formatRupiah(m.totalPinjamanAktif)}</td>
            <td>
              <span class="badge ${isPending ? 'badge--warning' : 'badge--success'}">
                ${escapeHtml(m.status)}
              </span>
            </td>
            <td>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${
                  isPending
                    ? `<button type="button" class="btn btn--success btn--sm" data-master-approve="${escapeHtml(m.id)}">Terima</button>
                       <button type="button" class="btn btn--danger-outline btn--sm" data-master-reject="${escapeHtml(m.id)}">Tolak</button>`
                    : ''
                }
                <button type="button" class="btn btn--secondary btn--sm" data-master-detail="${escapeHtml(m.id)}">Detail</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-master-approve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = approveMemberById(btn.getAttribute('data-master-approve'));
        if (m) {
          showToast(`${m.name} telah disetujui dan resmi berstatus Aktif.`);
          renderMasterTable();
        }
      });
    });

    tbody.querySelectorAll('[data-master-reject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = rejectMemberById(btn.getAttribute('data-master-reject'));
        if (m) {
          showToast(`Pendaftaran ${m.name} ditolak.`, true);
          renderMasterTable();
        }
      });
    });

    tbody.querySelectorAll('[data-master-detail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-master-detail');
        const member = getState().members.find((item) => item.id === id);
        if (!member) return;
        const body = document.getElementById('memberDetailBody');
        const isPending = member.status === 'Menunggu Verifikasi';
        if (body) {
          body.innerHTML = `
            <div style="display:flex; align-items:center; gap:14px; margin-bottom:16px;">
              <span class="avatar-circle ${escapeHtml(member.avatarClass)}" style="width:48px; height:48px; font-size:16px;">${escapeHtml(member.initials)}</span>
              <div>
                <h3 style="font-size:17px; font-weight:700;">${escapeHtml(member.name)}</h3>
                <p style="font-size:12px; color:#737782;">${escapeHtml(member.memberNo)} • Bergabung ${escapeHtml(member.joinDate)}</p>
              </div>
            </div>
            <div class="receipt-box">
              <div class="receipt-row"><span>Status Keanggotaan</span><strong>${escapeHtml(member.status)}</strong></div>
              <div class="receipt-row"><span>NIK KTP</span><span class="tabular-nums">${escapeHtml(member.nik)}</span></div>
              <div class="receipt-row"><span>WhatsApp / Email</span><span>${escapeHtml(member.phone)} / ${escapeHtml(member.email)}</span></div>
              <div class="receipt-row"><span>Skor Kredit</span><strong>${escapeHtml(member.skor)}</strong></div>
              <div class="receipt-row"><span>Simpanan Pokok</span><span class="tabular-nums">${formatRupiah(member.simpananPokok)}</span></div>
              <div class="receipt-row"><span>Simpanan Wajib</span><span class="tabular-nums">${formatRupiah(member.simpananWajib)}</span></div>
              <div class="receipt-row"><span>Simpanan Sukarela</span><span class="tabular-nums">${formatRupiah(member.simpananSukarela)}</span></div>
              <div class="receipt-row"><span>Pinjaman Aktif / Plafon</span><span class="tabular-nums">${formatRupiah(member.totalPinjamanAktif)} / ${formatRupiah(member.plafonMaksimal)}</span></div>
            </div>
            ${
              isPending
                ? `<div style="margin-top:16px; display:flex; gap:10px; justify-content:flex-end;">
                    <button type="button" class="btn btn--danger-outline" id="modalRejectBtn">Tolak Pendaftaran</button>
                    <button type="button" class="btn btn--success" id="modalApproveBtn">Terima Sebagai Anggota</button>
                  </div>`
                : ''
            }
          `;
          document.getElementById('modalApproveBtn')?.addEventListener('click', () => {
            approveMemberById(member.id);
            closeModal('memberDetailModal');
            showToast(`${member.name} berhasil diverifikasi.`);
            renderMasterTable();
          });
          document.getElementById('modalRejectBtn')?.addEventListener('click', () => {
            rejectMemberById(member.id);
            closeModal('memberDetailModal');
            showToast(`Pendaftaran ${member.name} ditolak.`, true);
            renderMasterTable();
          });
        }
        openModal('memberDetailModal');
      });
    });
  };

  // Filter Tabs
  document.querySelectorAll('[data-master-filter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('[data-master-filter]').forEach((t) => t.classList.remove('tab-pill--active'));
      tab.classList.add('tab-pill--active');
      activeMasterFilter = tab.getAttribute('data-master-filter') || 'semua';
      renderMasterTable();
    });
  });

  document.getElementById('masterSearchInput')?.addEventListener('input', renderMasterTable);
  document.getElementById('globalSearchInput')?.addEventListener('input', renderMasterTable);

  // Add Member Modal
  document.getElementById('btnOpenAddMember')?.addEventListener('click', () => {
    openModal('addMemberModal');
  });

  const addMemberForm = document.getElementById('addMemberForm');
  addMemberForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameEl = document.getElementById('addMemberName');
    const nikEl = document.getElementById('addMemberNik');
    const phoneEl = document.getElementById('addMemberPhone');
    const emailEl = document.getElementById('addMemberEmail');
    const statusEl = document.getElementById('addMemberStatus');

    const name = (nameEl?.value || '').trim();
    const nik = (nikEl?.value || '').trim();
    const phone = (phoneEl?.value || '').trim();
    const email = (emailEl?.value || '').trim();

    if (name.length < 3 || !/^\d{16}$/.test(nik)) {
      setFieldError('addMemberFormError', 'Pastikan nama minimal 3 huruf dan NIK tepat 16 digit angka.');
      return;
    }
    setFieldError('addMemberFormError', '');

    const created = registerNewMember({
      name,
      nik,
      phone,
      email,
      category: 'biasa',
      status: statusEl?.value || 'Aktif',
    });

    addMemberForm.reset();
    closeModal('addMemberModal');
    showToast(`Anggota ${created.name} (${created.memberNo}) berhasil ditambahkan.`);
    renderMasterTable();
  });

  renderMasterTable();
}

/* --------------------------------------------------------------------------
   PAGE 4: PUSAT FORMULIR & KALKULATOR SIMULASI (pages/form.html)
   -------------------------------------------------------------------------- */
function initFormPage() {
  populateMemberSelect('loanMemberSelect', true);
  populateMemberSelect('cashMemberSelect', true);

  // Form Tab Switching
  const formTabs = document.querySelectorAll('[data-form-tab]');
  const formPanels = document.querySelectorAll('[data-form-panel]');
  formTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-form-tab');
      formTabs.forEach((t) => t.classList.toggle('tab-pill--active', t === tab));
      formPanels.forEach((p) => {
        p.style.display = p.getAttribute('data-form-panel') === target ? 'block' : 'none';
      });
    });
  });

  // Live Loan Simulation Calculator
  const amountInput = document.getElementById('loanAmountInput');
  const tenorSelect = document.getElementById('loanTenorSelect');
  const memberSelect = document.getElementById('loanMemberSelect');

  const updateLoanSimulation = () => {
    const principal = Number(amountInput?.value || 0);
    const months = Number(tenorSelect?.value || 12);
    const monthlyRate = 0.012; // Bunga flat koperasi 1.2% per bulan
    const totalInterest = principal * monthlyRate * months;
    const totalRepay = principal + totalInterest;
    const monthlyInstallment = months > 0 ? Math.round(totalRepay / months) : 0;

    const pokokPct = totalRepay > 0 ? (principal / totalRepay) * 100 : 85;
    const bungaPct = 100 - pokokPct;

    const simMonthly = document.getElementById('simMonthlyAmount');
    const simPrincipal = document.getElementById('simPrincipalVal');
    const simInterest = document.getElementById('simInterestVal');
    const simTotal = document.getElementById('simTotalVal');
    const barPokok = document.getElementById('simBarPokok');
    const barBunga = document.getElementById('simBarBunga');
    const plafonInfo = document.getElementById('simPlafonInfo');

    if (simMonthly) simMonthly.textContent = formatRupiah(monthlyInstallment);
    if (simPrincipal) simPrincipal.textContent = formatRupiah(principal);
    if (simInterest) simInterest.textContent = formatRupiah(totalInterest);
    if (simTotal) simTotal.textContent = formatRupiah(totalRepay);
    if (barPokok) barPokok.style.width = `${pokokPct.toFixed(1)}%`;
    if (barBunga) barBunga.style.width = `${bungaPct.toFixed(1)}%`;

    const selectedMember = getState().members.find((m) => m.id === memberSelect?.value);
    if (plafonInfo && selectedMember) {
      const sisa = Math.max(0, selectedMember.plafonMaksimal - selectedMember.totalPinjamanAktif);
      plafonInfo.textContent = `Sisa Plafon ${selectedMember.name}: ${formatRupiah(sisa)}`;
    }
  };

  amountInput?.addEventListener('input', updateLoanSimulation);
  tenorSelect?.addEventListener('change', updateLoanSimulation);
  memberSelect?.addEventListener('change', updateLoanSimulation);
  updateLoanSimulation();

  // Submit Loan Form
  const loanForm = document.getElementById('loanSubmitForm');
  loanForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Number(amountInput?.value || 0);
    const selectedMember = getState().members.find((m) => m.id === memberSelect?.value);
    const sisaPlafon = selectedMember
      ? selectedMember.plafonMaksimal - selectedMember.totalPinjamanAktif
      : 50000000;

    if (amount < 1000000) {
      setFieldError('loanAmountError', 'Nominal pengajuan pinjaman minimal Rp1.000.000.');
      amountInput?.classList.add('form-control--error');
      return;
    }
    if (amount > sisaPlafon) {
      setFieldError('loanAmountError', `Melebihi sisa plafon maksimal anggota (${formatRupiah(sisaPlafon)}).`);
      amountInput?.classList.add('form-control--error');
      return;
    }
    setFieldError('loanAmountError', '');
    amountInput?.classList.remove('form-control--error');

    const typeSelect = document.getElementById('loanTypeSelect');
    const loan = addLoanApplicationRecord({
      memberId: memberSelect?.value,
      amount,
      tenor: tenorSelect?.value || '12',
      loanType: typeSelect?.value || 'Modal Kerja Mikro',
    });
    if (loan) {
      showToast(`Pengajuan pinjaman ${loan.memberName} (${formatRupiah(loan.amount)}) masuk antrean verifikasi.`);
    }
  });

  // Submit Member Registration Form (in form.html)
  const formReg = document.getElementById('pageFormRegister');
  formReg?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameEl = document.getElementById('fRegName');
    const nikEl = document.getElementById('fRegNik');
    const phoneEl = document.getElementById('fRegPhone');
    const emailEl = document.getElementById('fRegEmail');
    const catEl = document.getElementById('fRegCategory');

    const name = (nameEl?.value || '').trim();
    const nik = (nikEl?.value || '').trim();
    const phone = (phoneEl?.value || '').trim();
    const email = (emailEl?.value || '').trim();

    if (name.length < 3 || !/^\d{16}$/.test(nik)) {
      setFieldError('fRegError', 'Nama minimal 3 karakter dan NIK wajib 16 digit angka.');
      return;
    }
    setFieldError('fRegError', '');

    const created = registerNewMember({
      name,
      nik,
      phone,
      email,
      category: catEl?.value || 'biasa',
      status: 'Menunggu Verifikasi',
    });
    formReg.reset();
    updateSidebarCounters();
    showToast(`Calon anggota ${created.name} berhasil didaftarkan (Menunggu Verifikasi).`);
  });

  // Submit Cash Transaction Form (in form.html)
  const cashForm = document.getElementById('pageFormCash');
  cashForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const memEl = document.getElementById('cashMemberSelect');
    const catEl = document.getElementById('cashCategorySelect');
    const amtEl = document.getElementById('cashAmountInput');
    const chEl = document.getElementById('cashChannelSelect');
    const noteEl = document.getElementById('cashNoteInput');

    const amt = Number(amtEl?.value || 0);
    if (amt < 10000) {
      setFieldError('cashAmountError', 'Nominal transaksi minimal Rp10.000.');
      amtEl?.classList.add('form-control--error');
      return;
    }
    setFieldError('cashAmountError', '');
    amtEl?.classList.remove('form-control--error');

    const tx = addTransactionRecord({
      memberId: memEl?.value,
      category: catEl?.value,
      amount: amt,
      channel: chEl?.value,
      notes: noteEl?.value || '',
    });
    cashForm.reset();
    showToast(`Transaksi ${tx.txNo} sebesar ${formatRupiah(tx.amount)} tersimpan.`);
  });
}

/* --------------------------------------------------------------------------
   PAGE 5: LAPORAN KEUANGAN & PENAGIHAN WA (pages/laporan.html)
   -------------------------------------------------------------------------- */
function initLaporanPage() {
  const state = getState();
  renderGrowthLineChart('growthLineChart', 'growthLineTooltip');

  const dueBody = document.getElementById('dueInstallmentsBody');
  if (dueBody) {
    dueBody.innerHTML = state.dueInstallments
      .map(
        (d) => `
        <tr>
          <td>
            <div class="member-cell__name">${escapeHtml(d.memberName)}</div>
            <div class="member-cell__sub">${escapeHtml(d.memberNo)} • ${escapeHtml(d.phone)}</div>
          </td>
          <td>${escapeHtml(d.loanType)}<div class="member-cell__sub">${escapeHtml(d.installmentPeriod)}</div></td>
          <td>${escapeHtml(d.dueDate)}</td>
          <td class="tabular-nums"><strong>${formatRupiah(d.amount)}</strong></td>
          <td><span class="badge ${d.isUrgent ? 'badge--danger' : 'badge--warning'}">${escapeHtml(d.statusNotice)}</span></td>
          <td>
            <button type="button" class="btn btn--success btn--sm" data-wa-remind="${escapeHtml(d.id)}">Kirim WA</button>
          </td>
        </tr>
      `
      )
      .join('');

    dueBody.querySelectorAll('[data-wa-remind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showWhatsAppModal(btn.getAttribute('data-wa-remind'));
      });
    });
  }

  const ledgerBody = document.getElementById('ledgerTxBody');
  if (ledgerBody) {
    ledgerBody.innerHTML = state.transactions
      .map(
        (t) => `
        <tr>
          <td class="tabular-nums">${escapeHtml(t.txNo)}</td>
          <td>${escapeHtml(t.date)}</td>
          <td>${escapeHtml(t.memberName)}</td>
          <td>${escapeHtml(t.type)}</td>
          <td>${escapeHtml(t.channel)}</td>
          <td class="tabular-nums" style="font-weight:700; color:${t.isNegative ? '#ba1a1a' : '#006e2b'};">
            ${t.isNegative ? '-' : '+'}${formatRupiah(t.amount)}
          </td>
          <td>
            <button type="button" class="btn btn--secondary btn--sm" data-ledger-receipt="${escapeHtml(t.id)}">Cetak</button>
          </td>
        </tr>
      `
      )
      .join('');

    ledgerBody.querySelectorAll('[data-ledger-receipt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showReceiptModal(btn.getAttribute('data-ledger-receipt'));
      });
    });
  }

  document.getElementById('btnSendWaConfirm')?.addEventListener('click', () => {
    closeModal('waModal');
    showToast('Pesan pengingat angsuran WhatsApp berhasil dikirim ke anggota.');
  });

  window.onresize = () => {
    renderGrowthLineChart('growthLineChart', 'growthLineTooltip');
  };
}

/* --------------------------------------------------------------------------
   PAGE 6: PORTAL ANGGOTA AKTIF (pages/portal-anggota.html)
   -------------------------------------------------------------------------- */
function initPortalAnggotaPage() {
  const user = getCurrentUser();
  const state = getState();
  const member =
    state.members.find((m) => m.id === user.id) ||
    state.members.find((m) => m.status === 'Aktif') ||
    state.members[0];

  if (!member) return;

  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };

  setTxt('portalMemberName', member.name);
  setTxt('portalMemberNo', member.memberNo);
  setTxt('portalMemberScore', member.skor);
  setTxt('portalJoinDate', member.joinDate);
  setTxt('portalSimpananPokok', formatRupiah(member.simpananPokok));
  setTxt('portalSimpananWajib', formatRupiah(member.simpananWajib));
  setTxt('portalSimpananSukarela', formatRupiah(member.simpananSukarela));
  setTxt('portalPinjamanAktif', formatRupiah(member.totalPinjamanAktif));
  setTxt('portalSisaPlafon', formatRupiah(Math.max(0, member.plafonMaksimal - member.totalPinjamanAktif)));

  const myTx = state.transactions.filter((t) => t.memberNo === member.memberNo);
  const tbody = document.getElementById('portalTxBody');
  if (tbody) {
    if (myTx.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#737782;">Belum ada riwayat transaksi pribadi.</td></tr>';
    } else {
      tbody.innerHTML = myTx
        .map(
          (t) => `
          <tr>
            <td class="tabular-nums">${escapeHtml(t.txNo)}</td>
            <td>${escapeHtml(t.date)}</td>
            <td>${escapeHtml(t.type)}</td>
            <td class="tabular-nums"><strong>${formatRupiah(t.amount)}</strong></td>
            <td><button type="button" class="btn btn--secondary btn--sm" data-portal-receipt="${escapeHtml(t.id)}">Unduh Kuitansi</button></td>
          </tr>
        `
        )
        .join('');
      tbody.querySelectorAll('[data-portal-receipt]').forEach((btn) => {
        btn.addEventListener('click', () => showReceiptModal(btn.getAttribute('data-portal-receipt')));
      });
    }
  }
}

/* --------------------------------------------------------------------------
   Bootstrap Application Based on Active HTML Page
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  setupGlobalModals();
  const page = document.body.dataset.page;

  if (page === 'login') {
    initLoginPage();
    return;
  }

  setupSidebarAndShell();

  if (page === 'dashboard') initDashboardPage();
  else if (page === 'data-master') initDataMasterPage();
  else if (page === 'form') initFormPage();
  else if (page === 'laporan') initLaporanPage();
  else if (page === 'portal-anggota') initPortalAnggotaPage();
});
