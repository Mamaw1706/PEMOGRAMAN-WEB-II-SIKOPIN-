/* ==========================================================================
   KopKita - UI Kit bersama: ikon, helper DOM, shell sidebar/topbar, modal,
   toast, tema. Dipakai semua halaman.
   ========================================================================== */

import {
  getState,
  getSession,
  clearSession,
  getSummary,
  getTheme,
  toggleTheme,
  applyTheme,
  formatDateTimeID,
  escapeHtml,
  globalSearch,
  derivedNotifications,
  getNotifications,
  unreadNotificationCount,
  markNotificationsRead,
  can,
} from './data.js';

/* --------------------------------------------------------------------------
   Ikon SVG (stroke 1.75, 24x24 grid)
   -------------------------------------------------------------------------- */
const ICON_PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M16 12h4"/><circle cx="16" cy="12" r="1"/>',
  loan: '<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  report: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/>',
  settings: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  bell: '<path d="M10.27 21a2 2 0 0 0 3.46 0"/><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="m3 3 18 18"/><path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1"/><path d="M6.6 6.6A17.3 17.3 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 5.4-1.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 8 5-5 5 5"/><path d="M12 3v12"/>',
  print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/>',
  whatsapp: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-4-1L3 20l1.2-4.8a8.4 8.4 0 1 1 16.8-3.7Z"/><path d="M8.5 8.5c0 4 3 7 7 7 .6 0 1.2-.5 1.2-1.1l-.2-.8-2-.8-.9.9a6.6 6.6 0 0 1-2.9-2.9l.9-.9-.8-2-.8-.2c-.6 0-1.1.6-1.1 1.2Z"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1 1 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1Z"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 16v-5"/><path d="M12 16V8"/><path d="M17 16v-8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 8.3-8.3"/><path d="m15 5 3 3"/><path d="m18 2 4 4"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  trending: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
};

export function icon(name, cls = '') {
  const paths = ICON_PATHS[name];
  if (!paths) return '';
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
}

/* --------------------------------------------------------------------------
   Helper DOM
   -------------------------------------------------------------------------- */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

export function setText(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = value;
}

export function html(id, markup) {
  const node = document.getElementById(id);
  if (node) node.innerHTML = markup;
}

/* --------------------------------------------------------------------------
   Toast
   -------------------------------------------------------------------------- */
export function toast(message, variant = 'success') {
  let stack = $('#toastStack');
  if (!stack) {
    stack = el('div', { id: 'toastStack', class: 'toast-stack', role: 'status', 'aria-live': 'polite' });
    document.body.append(stack);
  }
  const iconName = variant === 'error' ? 'alert' : variant === 'info' ? 'info' : 'check';
  const node = el('div', { class: `toast toast--${variant}` }, el('span', { class: 'toast__icon', html: icon(iconName) }), el('span', { text: message }));
  stack.append(node);
  setTimeout(() => node.remove(), 4200);
}

/* --------------------------------------------------------------------------
   Modal (dengan focus trap)
   -------------------------------------------------------------------------- */
let lastFocused = null;

export function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  lastFocused = document.activeElement;
  modal.classList.add('modal--open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  const focusable = modal.querySelector('[autofocus], button, input, select, textarea, a[href]');
  if (focusable) setTimeout(() => focusable.focus(), 30);
}

export function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove('modal--open');
  modal.setAttribute('aria-hidden', 'true');
  if (!document.querySelector('.modal.modal--open')) document.body.style.overflow = '';
  if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
}

export function setupModals() {
  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    const closer = target?.closest('[data-close-modal]');
    if (closer) {
      closeModal(closer.getAttribute('data-close-modal'));
      return;
    }
    if (target?.classList?.contains('modal')) {
      closeModal(target.id);
    }
  });

  document.addEventListener('keydown', (e) => {
    const openModalEl = document.querySelector('.modal.modal--open');
    if (!openModalEl) return;
    if (e.key === 'Escape') {
      closeModal(openModalEl.id);
      return;
    }
    if (e.key !== 'Tab') return;
    const focusables = Array.from(
      openModalEl.querySelectorAll('button:not([disabled]), input:not([disabled]), select, textarea, a[href], [tabindex]:not([tabindex="-1"])')
    ).filter((n) => n.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
}

/* --------------------------------------------------------------------------
   Tabs generik (aria-selected + hidden panel)
   -------------------------------------------------------------------------- */
export function setupTabs(tabSelector, panelSelector, onChange) {
  const tabs = $$(tabSelector);
  const panels = $$(panelSelector);
  const activate = (key) => {
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.getAttribute('data-tab') === key)));
    panels.forEach((p) => {
      p.hidden = p.getAttribute('data-panel') !== key;
    });
    onChange?.(key);
  };
  tabs.forEach((t) => {
    t.addEventListener('click', () => activate(t.getAttribute('data-tab')));
    t.addEventListener('keydown', (e) => {
      const idx = tabs.indexOf(t);
      const next = e.key === 'ArrowRight' ? tabs[(idx + 1) % tabs.length] : e.key === 'ArrowLeft' ? tabs[(idx - 1 + tabs.length) % tabs.length] : null;
      if (next) {
        e.preventDefault();
        next.focus();
        activate(next.getAttribute('data-tab'));
      }
    });
  });
  const initial = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
  if (initial) activate(initial.getAttribute('data-tab'));
  return activate;
}

/* --------------------------------------------------------------------------
   Konfirmasi modal (Promise)
   -------------------------------------------------------------------------- */
export function confirmAction({ title = 'Konfirmasi', message = 'Lanjutkan?', confirmLabel = 'Lanjutkan', danger = false }) {
  return new Promise((resolve) => {
    let modal = document.getElementById('confirmModal');
    if (!modal) {
      modal = el('div', { id: 'confirmModal', class: 'modal', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'confirmTitle', 'aria-hidden': 'true' });
      document.body.append(modal);
    }
    modal.innerHTML = `
      <div class="modal__dialog modal__dialog--sm">
        <div class="modal__header">
          <h3 id="confirmTitle" class="modal__title">${escapeHtml(title)}</h3>
          <button type="button" class="modal__close" data-act="cancel" aria-label="Tutup">${icon('close')}</button>
        </div>
        <div class="modal__body"><p class="small muted" style="line-height:1.6">${escapeHtml(message)}</p></div>
        <div class="modal__footer">
          <button type="button" class="btn btn--secondary" data-act="cancel">Batal</button>
          <button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-act="ok">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>`;
    const done = (val) => {
      closeModal('confirmModal');
      modal.querySelectorAll('[data-act]').forEach((b) => b.replaceWith(b.cloneNode(true)));
      resolve(val);
    };
    modal.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => done(b.getAttribute('data-act') === 'ok')));
    openModal('confirmModal');
  });
}

/* --------------------------------------------------------------------------
   Prompt alasan (Tolak anggota / pinjaman)
   -------------------------------------------------------------------------- */
export function promptReason({ title = 'Alasan', label = 'Alasan (opsional)', placeholder = '' } = {}) {
  return new Promise((resolve) => {
    let modal = document.getElementById('reasonModal');
    if (!modal) {
      modal = el('div', { id: 'reasonModal', class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'reasonTitle', 'aria-hidden': 'true' });
      document.body.append(modal);
    }
    modal.innerHTML = `
      <div class="modal__dialog modal__dialog--sm">
        <div class="modal__header">
          <h3 id="reasonTitle" class="modal__title">${escapeHtml(title)}</h3>
          <button type="button" class="modal__close" data-act="cancel" aria-label="Tutup">${icon('close')}</button>
        </div>
        <div class="modal__body">
          <div class="field" style="margin:0">
            <label class="label" for="reasonInput">${escapeHtml(label)}</label>
            <textarea id="reasonInput" class="textarea" rows="3" maxlength="300" placeholder="${escapeHtml(placeholder)}"></textarea>
          </div>
        </div>
        <div class="modal__footer">
          <button type="button" class="btn btn--secondary" data-act="cancel">Batal</button>
          <button type="button" class="btn btn--danger" data-act="ok">Lanjutkan</button>
        </div>
      </div>`;
    const finish = (val) => {
      closeModal('reasonModal');
      resolve(val);
    };
    modal.querySelectorAll('[data-act]').forEach((b) =>
      b.addEventListener('click', () => finish(b.getAttribute('data-act') === 'ok' ? (modal.querySelector('#reasonInput')?.value || '').trim() : null))
    );
    openModal('reasonModal');
  });
}

/* --------------------------------------------------------------------------
   Tema
   -------------------------------------------------------------------------- */
export function setupTheme() {
  applyTheme(getTheme());
  $$('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = toggleTheme();
      $$('[data-theme-toggle]').forEach((b) => {
        b.innerHTML = icon(next === 'dark' ? 'sun' : 'moon');
        b.setAttribute('aria-label', next === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap');
      });
    });
    btn.innerHTML = icon(getTheme() === 'dark' ? 'sun' : 'moon');
  });
}

/* --------------------------------------------------------------------------
   Shell: sidebar + topbar
   -------------------------------------------------------------------------- */
const NAV_ITEMS = [
  {
    group: 'Operasional',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: 'dashboard', href: 'dashboard.html' },
      { key: 'data-master', label: 'Data Master Anggota', icon: 'users', href: 'data-master.html', badgeKey: 'members' },
      { key: 'simpanan', label: 'Simpanan', icon: 'wallet', href: 'simpanan.html' },
      { key: 'deposito', label: 'Deposito', icon: 'database', href: 'deposito.html' },
      { key: 'pinjaman', label: 'Pinjaman', icon: 'loan', href: 'pinjaman.html', badgeKey: 'loans' },
      { key: 'laporan', label: 'Laporan & Kas', icon: 'report', href: 'laporan.html', badgeKey: 'overdue' },
    ],
  },
  {
    group: 'Akuntansi & Sistem',
    items: [
      { key: 'akuntansi', label: 'Akuntansi', icon: 'chart', href: 'akuntansi.html' },
      { key: 'pengguna', label: 'Pengguna & Role', icon: 'key', href: 'pengguna.html', perm: 'user:manage' },
      { key: 'pengaturan', label: 'Pengaturan Sistem', icon: 'settings', href: 'pengaturan.html' },
      { key: 'portal-anggota', label: 'Portal Anggota', icon: 'home', href: 'portal-anggota.html' },
    ],
  },
];

export function guardSession({ adminOnly = false } = {}) {
  const session = getSession();
  if (!session) {
    window.location.replace('../index.html?next=' + encodeURIComponent(location.pathname.split('/').pop()));
    return null;
  }
  if (adminOnly && session.role !== 'admin') {
    window.location.replace('./portal-anggota.html');
    return null;
  }
  return session;
}

export function renderShell({ active = '', title = '', subtitle = '', searchPlaceholder = 'Cari...', searchId = 'globalSearchInput', actions = '', session = getSession() } = {}) {
  const summary = getSummary();
  const badges = { members: summary.pendingCount, loans: summary.pendingLoans, overdue: summary.overdueCount };

  const navHtml = NAV_ITEMS.map(
    (g) => `
    <div class="nav-group">
      <div class="nav-group__label">${g.group}</div>
      <ul class="nav-list">
        ${g.items
          .filter((it) => !it.perm || can(session?.role, it.perm))
          .map((it) => {
            const count = it.badgeKey ? badges[it.badgeKey] : 0;
            const isActive = it.key === active;
            return `<li>
              <a href="./${it.href}" class="nav-link${isActive ? ' nav-link--active' : ''}"${isActive ? ' aria-current="page"' : ''}>
                ${icon(it.icon, 'nav-link__icon')}
                <span class="nav-link__label">${it.label}</span>
                ${count > 0 ? `<span class="nav-link__badge${it.badgeKey === 'overdue' || it.badgeKey === 'members' ? ' nav-link__badge--warn' : ''}">${count}</span>` : ''}
              </a>
            </li>`;
          })
          .join('')}
      </ul>
    </div>`
  ).join('');

  const unread = unreadNotificationCount();
  const notices = [...derivedNotifications(), ...getNotifications()].slice(0, 8);

  const shell = `
    <a class="skip-link" href="#mainContent">Lewati ke konten utama</a>
    <div id="sidebarBackdrop" class="sidebar-backdrop"></div>
    <div class="app-shell">
      <aside id="appSidebar" class="sidebar" aria-label="Navigasi utama">
        <div class="sidebar__header">
          <a href="./dashboard.html" class="brand">
            <img src="../assets/img/logo-kopkita.svg" alt="" class="brand__logo" />
            <span>
              <span class="brand__title">KopKita</span>
              <span class="brand__subtitle">${escapeHtml(summary.state.settings.coopName)}</span>
            </span>
          </a>
          <button type="button" id="sidebarCloseBtn" class="sidebar__close" aria-label="Tutup menu">${icon('close')}</button>
        </div>
        <nav class="sidebar__nav" aria-label="Menu aplikasi">${navHtml}</nav>
        <div class="sidebar__footer">
          <div class="user-chip">
            <span class="avatar avatar--primary">${escapeHtml(session?.initials || 'U')}</span>
            <span class="user-chip__meta">
              <span class="user-chip__name">${escapeHtml(session?.name || 'Pengguna')}</span>
              <span class="user-chip__role">${escapeHtml(session?.title || '')}</span>
            </span>
          </div>
          <button type="button" id="logoutBtn" class="btn btn--secondary btn--sm btn--block" style="margin-top:8px">
            ${icon('logout', 'btn__icon')} Keluar Sesi
          </button>
        </div>
      </aside>

      <div class="main-workspace">
        <header class="topbar">
          <div class="topbar__left">
            <button type="button" id="sidebarToggleBtn" class="icon-btn menu-btn" aria-label="Buka menu sidebar" aria-expanded="false" aria-controls="appSidebar">
              ${icon('menu')}
            </button>
            <div class="topbar__title-group">
              <h1 class="topbar__title">${escapeHtml(title)}</h1>
              ${subtitle ? `<p class="topbar__subtitle">${escapeHtml(subtitle)}</p>` : ''}
            </div>
          </div>
          <div class="topbar__actions">
            <div class="search-field" id="globalSearchWrap">
              <span class="search-field__icon">${icon('search')}</span>
              <input
                type="search"
                id="${searchId}"
                class="search-field__input"
                placeholder="${escapeHtml(searchPlaceholder)}"
                aria-label="${escapeHtml(searchPlaceholder)}"
                autocomplete="off"
                aria-controls="globalSearchResults"
                aria-expanded="false"
              />
              <div id="globalSearchResults" class="search-results" role="listbox" aria-label="Hasil pencarian" hidden></div>
            </div>
            <button type="button" class="icon-btn" data-theme-toggle aria-label="Ganti tema"></button>
            <div class="notif-wrap">
              <button type="button" class="icon-btn notif-btn" id="notifBtn" aria-label="Notifikasi${unread ? ` (${unread} belum dibaca)` : ''}" aria-expanded="false" aria-controls="notifPanel">
                ${icon('bell')}
                ${unread ? `<span class="notif-dot" aria-hidden="true">${unread > 9 ? '9+' : unread}</span>` : ''}
              </button>
              <div class="notif-panel" id="notifPanel" role="region" aria-label="Daftar notifikasi" hidden>
                <div class="notif-panel__head">
                  <strong class="small">Notifikasi</strong>
                  <button type="button" class="btn btn--ghost btn--sm" id="notifMarkAll">Tandai dibaca</button>
                </div>
                <ul class="notif-list">
                  ${
                    notices.length
                      ? notices
                          .map(
                            (n) => `<li class="notif-item notif-item--${escapeHtml(n.kind || 'info')}${n.read ? ' notif-item--read' : ''}">
                              <a href="${n.link || '#'}" class="notif-item__link"${n.link ? '' : ' tabindex="-1" aria-disabled="true"'}>
                                <span class="notif-item__title">${escapeHtml(n.title)}</span>
                                <span class="notif-item__msg">${escapeHtml(n.message)}</span>
                              </a>
                            </li>`
                          )
                          .join('')
                      : `<li class="notif-item"><span class="notif-item__msg">Tidak ada notifikasi baru.</span></li>`
                  }
                </ul>
              </div>
            </div>
            ${actions}
          </div>
        </header>
        <main id="mainContent" class="page-content" tabindex="-1"></main>
        <footer class="page-footer">
          <span>${escapeHtml(summary.state.settings.appName)} - ${escapeHtml(summary.state.settings.coopName)}</span>
          <span>Masuk sebagai ${escapeHtml(session?.name || '-')} &middot; ${formatDateTimeID(session?.loginAt)}</span>
        </footer>
      </div>
    </div>
    <div id="toastStack" class="toast-stack" role="status" aria-live="polite"></div>`;

  const root = document.getElementById('shellRoot') || document.body;
  if (root === document.body) {
    const holder = el('div');
    holder.innerHTML = shell;
    while (holder.firstChild) document.body.insertBefore(holder.firstChild, document.body.firstChild);
  } else {
    root.innerHTML = shell;
  }

  const sidebar = $('#appSidebar');
  const backdrop = $('#sidebarBackdrop');
  const toggleBtn = $('#sidebarToggleBtn');
  const setOpen = (open) => {
    sidebar?.classList.toggle('sidebar--open', open);
    backdrop?.classList.toggle('sidebar-backdrop--open', open);
    toggleBtn?.setAttribute('aria-expanded', String(open));
  };
  toggleBtn?.addEventListener('click', () => setOpen(!sidebar.classList.contains('sidebar--open')));
  $('#sidebarCloseBtn')?.addEventListener('click', () => setOpen(false));
  backdrop?.addEventListener('click', () => setOpen(false));

  $('#logoutBtn')?.addEventListener('click', async () => {
    const yes = await confirmAction({ title: 'Keluar sesi', message: 'Anda akan keluar dari akun ini.', confirmLabel: 'Keluar', danger: true });
    if (!yes) return;
    clearSession();
    window.location.href = '../index.html';
  });

  setupNotificationCenter(unread);
  setupGlobalSearch();

  setupTheme();
  setupModals();
  return { setOpen };
}

/* --------------------------------------------------------------------------
   Notifikasi in-app
   -------------------------------------------------------------------------- */
function setupNotificationCenter(unread) {
  const btn = document.getElementById('notifBtn');
  const panel = document.getElementById('notifPanel');
  if (!btn || !panel) return;

  const close = () => {
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  };
  const open = () => {
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    panel.querySelector('a, button')?.focus();
  };

  btn.addEventListener('click', () => (panel.hidden ? open() : close()));
  document.addEventListener('click', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      close();
      btn.focus();
    }
  });

  document.getElementById('notifMarkAll')?.addEventListener('click', () => {
    markNotificationsRead();
    panel.querySelectorAll('.notif-item').forEach((n) => n.classList.add('notif-item--read'));
    const dot = btn.querySelector('.notif-dot');
    if (dot) dot.remove();
    btn.setAttribute('aria-label', 'Notifikasi');
    toast('Semua notifikasi ditandai dibaca.', 'info');
  });
}

/* --------------------------------------------------------------------------
   Pencarian global
   -------------------------------------------------------------------------- */
function setupGlobalSearch() {
  const input = document.querySelector('.search-field__input');
  const results = document.getElementById('globalSearchResults');
  if (!input || !results) return;
  let timer = 0;

  const hide = () => {
    results.hidden = true;
    input.setAttribute('aria-expanded', 'false');
  };

  const show = (groups) => {
    if (!groups.length) {
      results.innerHTML = `<div class="search-results__empty">Tidak ada hasil. Coba nama anggota, nomor transaksi, atau kode pinjaman.</div>`;
    } else {
      results.innerHTML = groups
        .map(
          (g) => `<div class="search-results__group">
            <div class="search-results__label">${escapeHtml(g.label)}</div>
            ${g.items
              .map((it) => `<a class="search-results__item" href="${it.href}">
                <span class="search-results__title">${escapeHtml(it.title)}</span>
                <span class="search-results__sub">${escapeHtml(it.subtitle)}</span>
              </a>`)
              .join('')}
          </div>`
        )
        .join('');
    }
    results.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };

  input.addEventListener('input', () => {
    const q = input.value.trim();
    clearTimeout(timer);
    if (q.length < 2) {
      hide();
      return;
    }
    timer = setTimeout(() => show(globalSearch(q)), 180);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hide();
      input.blur();
    }
    if (e.key === 'Enter') {
      const first = results.querySelector('a');
      if (first && !results.hidden) {
        e.preventDefault();
        window.location.href = first.getAttribute('href');
      }
    }
  });

  document.addEventListener('click', (e) => {
    if (!results.hidden && !results.contains(e.target) && e.target !== input) hide();
  });
}

/* --------------------------------------------------------------------------
   Helper tabel & status
   -------------------------------------------------------------------------- */
export function statusBadge(status) {
  const map = {
    Aktif: 'success',
    'Menunggu Verifikasi': 'warning',
    Nonaktif: 'neutral',
    Diajukan: 'info',
    Disurvei: 'info',
    'Disetujui Pengurus': 'warning',
    Dicairkan: 'success',
    Ditolak: 'danger',
    Lunas: 'success',
    'Belum Dibayar': 'neutral',
    'Jatuh Tempo': 'danger',
    Terverifikasi: 'success',
  };
  return `<span class="badge badge--${map[status] || 'neutral'}"><span class="badge__dot"></span>${escapeHtml(status)}</span>`;
}

export function emptyRow(colspan, title, desc = '', iconName = 'inbox') {
  return `<tr><td colspan="${colspan}">
    <div class="empty-state">
      <span class="empty-state__icon">${icon(iconName)}</span>
      <span class="empty-state__title">${escapeHtml(title)}</span>
      ${desc ? `<span class="empty-state__desc">${escapeHtml(desc)}</span>` : ''}
    </div>
  </td></tr>`;
}

export function downloadCsv(filename, rows) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function memberName(memberId, state = getState()) {
  return state.members.find((m) => m.id === memberId)?.name || 'Kas Koperasi';
}

/* --------------------------------------------------------------------------
   Kuitansi transaksi & slip angsuran (siap cetak)
   -------------------------------------------------------------------------- */
export function renderReceipt(tx, extra = {}) {
  const state = getState();
  const settings = state.settings;
  const member = tx.memberId ? findMemberById(tx.memberId) : null;
  const isOut = tx.direction === 'out';
  const rows = [
    ['No. transaksi', tx.txNo],
    ['Tanggal', `${formatDateID(tx.date)} ${tx.time || ''}`],
    ['Anggota', member ? `${member.name} (${member.memberNo})` : 'Kas Koperasi'],
    ['Jenis', tx.type],
    ['Metode', tx.channel],
    ['Kasir', tx.cashierName || '-'],
    ['Status', tx.status],
  ];
  if (extra.loanNo) rows.push(['Pinjaman', extra.loanNo]);
  if (extra.installmentSeq) rows.push(['Angsuran ke', String(extra.installmentSeq)]);
  return `
    <div class="receipt" id="receiptPrint">
      <div class="receipt__head">
        <div class="receipt__brand">${escapeHtml(settings.coopName)}</div>
        <div class="receipt__sub">${escapeHtml(settings.address)}</div>
        <div class="receipt__sub">${escapeHtml(settings.phone)} · ${escapeHtml(settings.email)}</div>
        <div class="eyebrow" style="margin-top:8px">${isOut ? 'Bukti Pengeluaran Kas' : 'Bukti Penerimaan Kas'}</div>
      </div>
      <dl style="margin:0">
        ${rows.map(([k, v]) => `<div class="receipt__row"><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('')}
        <div class="receipt__row receipt__total"><dt>Nominal</dt><dd>${formatRupiah(tx.amount)}</dd></div>
      </dl>
      <div class="receipt__foot">Dicetak ${formatDateID(new Date().toISOString().slice(0, 10))} · sah tanpa tanda tangan basah</div>
    </div>`;
}

function findMemberById(id) {
  return getState().members.find((m) => m.id === id) || null;
}

export function openReceipt(tx, extra = {}) {
  let modal = document.getElementById('receiptModal');
  if (!modal) {
    modal = el('div', { id: 'receiptModal', class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'receiptTitle', 'aria-hidden': 'true' });
    document.body.append(modal);
  }
  modal.innerHTML = `
    <div class="modal__dialog">
      <div class="modal__header">
        <h3 id="receiptTitle" class="modal__title">Kuitansi transaksi</h3>
        <button type="button" class="modal__close" data-close-modal="receiptModal" aria-label="Tutup">${icon('close')}</button>
      </div>
      <div class="modal__body">${renderReceipt(tx, extra)}</div>
      <div class="modal__footer">
        <button type="button" class="btn btn--secondary" data-close-modal="receiptModal">Tutup</button>
        <button type="button" class="btn btn--primary" id="btnPrintReceipt">${icon('print', 'btn__icon')} Cetak kuitansi</button>
      </div>
    </div>`;
  openModal('receiptModal');
  document.getElementById('btnPrintReceipt').onclick = () => {
    document.body.classList.add('print-receipt');
    window.print();
    setTimeout(() => document.body.classList.remove('print-receipt'), 500);
  };
}

/* --------------------------------------------------------------------------
   QR Code (byte mode, versi 1-10, tanpa library)
   Cukup untuk teks pendek seperti nomor anggota / URL portal.
   -------------------------------------------------------------------------- */
const QR_EC_LEVEL = { L: 0, M: 1, Q: 2, H: 3 };
const QR_PATTERNS = (() => {
  const exp = new Array(512);
  const log = new Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    exp[i] = x;
    log[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  return { exp, log };
})();

const qrMul = (a, b) => (a === 0 || b === 0 ? 0 : QR_PATTERNS.exp[QR_PATTERNS.log[a] + QR_PATTERNS.log[b]]);
const qrGenPoly = (degree) => {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= qrMul(poly[j], QR_PATTERNS.exp[i]);
    }
    poly = next;
  }
  return poly;
};
const qrRemainder = (data, gen) => {
  const res = data.concat(new Array(gen.length - 1).fill(0));
  for (let i = 0; i < data.length; i++) {
    if (res[i] === 0) continue;
    for (let j = 0; j < gen.length; j++) res[i + j] ^= qrMul(gen[j], res[i]);
  }
  return res.slice(data.length);
};

/** Kapasitas data codewords per versi (indeks 0 tidak dipakai) untuk EC level L. */
const QR_CAPACITY = [0, 19, 34, 55, 80, 108, 136, 156, 194, 232, 274];
const QR_EC_PER_BLOCK = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18];

export function qrMatrix(text) {
  const data = new TextEncoder().encode(String(text));
  let version = 1;
  while (version <= 10 && data.length + 2 > QR_CAPACITY[version]) version++;
  if (version > 10) return null; // terlalu panjang untuk implementasi ringkas ini

  const capacityBits = QR_CAPACITY[version] * 8;
  const bits = [];
  const pushBits = (num, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((num >> i) & 1);
  };
  pushBits(0b0100, 4); // byte mode
  pushBits(data.length, 8);
  for (const b of data) pushBits(b, 8);
  const term = Math.min(4, capacityBits - bits.length);
  pushBits(0, term);
  while (bits.length % 8 !== 0) bits.push(0);
  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) codewords.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (codewords.length < QR_CAPACITY[version]) codewords.push(padBytes[padIdx++ % 2]);

  const gen = qrGenPoly(QR_EC_PER_BLOCK[version]);
  const ecCodewords = qrRemainder(codewords, gen);
  const all = codewords.concat(ecCodewords);

  const size = 17 + version * 4;
  const modules = Array.from({ length: size }, () => new Array(size).fill(null));

  const setFunc = (x, y, dark) => {
    if (x >= 0 && y >= 0 && x < size && y < size) modules[y][x] = dark;
  };

  const finder = (ox, oy) => {
    for (let y = -1; y <= 7; y++) {
      for (let x = -1; x <= 7; x++) {
        const dark = x >= 0 && x <= 6 && y >= 0 && y <= 6 && (x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4));
        setFunc(ox + x, oy + y, dark);
      }
    }
  };
  finder(0, 0);
  finder(size - 7, 0);
  finder(0, size - 7);

  for (let i = 8; i < size - 8; i++) {
    setFunc(i, 6, i % 2 === 0);
    setFunc(6, i, i % 2 === 0);
  }

  // Alignment patterns (versi 2+)
  const alignPos = [0, 6, 26, 42]; // cukup untuk versi <= 10 kombinasi awal
  const align = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] }[version] || [];
  for (const ay of align) {
    for (const ax of align) {
      if ((ax === 6 && ay === 6) || (ax === 6 && ay === align[align.length - 1]) || (ax === align[align.length - 1] && ay === 6)) continue;
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) setFunc(ax + x, ay + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    }
  }

  // Format info placeholder (level L, mask akan dipilih nanti)
  const formatBits = (mask) => {
    const dataBits = (QR_EC_LEVEL.L << 3) | mask;
    let rem = dataBits;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    return ((dataBits << 10) | rem) ^ 0x5412;
  };
  const drawFormat = (mask) => {
    const fmt = formatBits(mask);
    for (let i = 0; i <= 5; i++) setFunc(8, i, ((fmt >> i) & 1) === 1);
    setFunc(8, 7, ((fmt >> 6) & 1) === 1);
    setFunc(8, 8, ((fmt >> 7) & 1) === 1);
    setFunc(7, 8, ((fmt >> 8) & 1) === 1);
    for (let i = 9; i < 15; i++) setFunc(14 - i, 8, ((fmt >> i) & 1) === 1);
    for (let i = 0; i < 8; i++) setFunc(size - 1 - i, 8, ((fmt >> i) & 1) === 1);
    for (let i = 8; i < 15; i++) setFunc(8, size - 15 + i, ((fmt >> i) & 1) === 1);
    setFunc(8, size - 8, true);
  };

  // Reserved area agar data tidak menimpa fungsi
  const reserved = modules.map((row) => row.map((v) => v !== null));
  drawFormat(0);
  const reservedAfter = modules.map((row, y) => row.map((v, x) => v !== null || reserved[y][x]));

  // Isi data bit secara zigzag
  let bitIdx = 0;
  const totalBits = all.length * 8;
  const getBit = (i) => ((all[i >> 3] >> (7 - (i & 7))) & 1) === 1;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!reservedAfter[y][x] && bitIdx < totalBits) {
          modules[y][x] = getBit(bitIdx);
          bitIdx++;
        }
      }
    }
  }

  const maskFns = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];

  // Pilih mask terbaik dengan skor penalti standar sederhana
  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    const trial = modules.map((row) => row.slice());
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (reservedAfter[y][x]) continue;
        if (maskFns[mask](x, y)) trial[y][x] = !trial[y][x];
      }
    }
    let score = 0;
    for (let y = 0; y < size; y++) {
      let run = 0;
      for (let x = 0; x < size; x++) {
        run = trial[y][x] === trial[y][x - 1] ? run + 1 : 1;
        if (run >= 5) score += run - 2;
      }
    }
    for (let x = 0; x < size; x++) {
      let run = 0;
      for (let y = 0; y < size; y++) {
        run = trial[y][x] === trial[y - 1]?.[x] ? run + 1 : 1;
        if (run >= 5) score += run - 2;
      }
    }
    if (!best || score < best.score) best = { mask, score, trial };
  }
  return best.trial;
}

export function qrSvg(text, { size = 180, dark = 'currentColor', light = 'none', label = '' } = {}) {
  const m = qrMatrix(text);
  if (!m) return '';
  const n = m.length;
  const margin = 2;
  let path = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (m[y][x]) path += `M${x + margin},${y + margin}h1v1h-1z`;
    }
  }
  return `<svg viewBox="0 0 ${n + margin * 2} ${n + margin * 2}" width="${size}" height="${size}" role="img" aria-label="${escapeHtml(label || 'Kode QR')}" shape-rendering="crispEdges">
    ${light !== 'none' ? `<rect width="${n + margin * 2}" height="${n + margin * 2}" fill="${light}"/>` : ''}
    <path d="${path}" fill="${dark}"/>
  </svg>`;
}

/* --------------------------------------------------------------------------
   Ekspor grafik SVG -> PNG
   -------------------------------------------------------------------------- */
export function exportChartPng(containerId, filename = 'grafik.png', scale = 2) {
  const container = document.getElementById(containerId);
  const svg = container?.querySelector('svg');
  if (!svg) {
    toast('Grafik belum siap diekspor.', 'error');
    return;
  }
  const clone = svg.cloneNode(true);
  const width = svg.viewBox?.baseVal?.width || svg.clientWidth || 640;
  const height = svg.viewBox?.baseVal?.height || svg.clientHeight || 360;

  // Ganti var(...) dengan warna konkret agar PNG tidak kosong.
  const computed = getComputedStyle(document.documentElement);
  const cssVars = {
    '--primary': computed.getPropertyValue('--primary').trim() || '#004287',
    '--success': computed.getPropertyValue('--success').trim() || '#0f6b3a',
    '--border': computed.getPropertyValue('--border').trim() || '#e3e8ef',
    '--text': computed.getPropertyValue('--text').trim() || '#101827',
    '--text-subtle': computed.getPropertyValue('--text-subtle').trim() || '#68758a',
    '--surface': computed.getPropertyValue('--surface').trim() || '#ffffff',
  };
  const resolve = (v) => {
    if (!v) return v;
    const m = v.match(/var\((--[\w-]+)\)/);
    return m ? cssVars[m[1]] || v : v;
  };
  clone.querySelectorAll('*').forEach((el) => {
    for (const attr of ['fill', 'stroke']) {
      const val = el.getAttribute(attr);
      if (val && val.includes('var(')) el.setAttribute(attr, resolve(val));
    }
    const op = el.getAttribute('opacity');
    if (op) el.setAttribute('opacity', op);
  });
  clone.querySelectorAll('[fill="transparent"]').forEach((el) => el.setAttribute('fill', 'none'));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', width);
  clone.setAttribute('height', height);

  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bg.setAttribute('width', width);
  bg.setAttribute('height', height);
  bg.setAttribute('fill', cssVars['--surface']);
  clone.insertBefore(bg, clone.firstChild);

  const svgText = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    canvas.toBlob((pngBlob) => {
      if (!pngBlob) return;
      const pngUrl = URL.createObjectURL(pngBlob);
      const a = el('a', { href: pngUrl, download: filename });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(pngUrl), 2000);
      toast('Grafik diekspor sebagai PNG.');
    }, 'image/png');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast('Gagal mengekspor grafik.', 'error');
  };
  img.src = url;
}
