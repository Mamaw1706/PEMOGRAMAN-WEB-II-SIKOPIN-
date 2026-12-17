/* ==========================================================================
   KopKita - Data Store, Domain Logic & State Management
   Semua mutasi data melalui fungsi di sini agar halaman tetap presentasi saja.
   Penyimpanan: localStorage (prototipe front-end, bukan sistem produksi).
   ========================================================================== */

import {
  SEED_SETTINGS,
  buildSeedMembers,
  buildSeedLoans,
  buildSeedInstallments,
  buildSeedTransactions,
  buildSeedProducts,
  buildSeedDeposits,
} from './seed.js';

import { buildJournals, trialBalance, balanceSheet, incomeStatement } from './ledger.js';

const STORAGE_KEY = 'kopkita_state_v4';
const SESSION_KEY = 'kopkita_session_v4';
const THEME_KEY = 'kopkita_theme';

export const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const MEMBER_STATUS = { ACTIVE: 'Aktif', PENDING: 'Menunggu Verifikasi', INACTIVE: 'Nonaktif' };
export const LOAN_STATUS = {
  SUBMITTED: 'Diajukan',
  SURVEY: 'Disurvei',
  APPROVED: 'Disetujui Pengurus',
  DISBURSED: 'Dicairkan',
  REJECTED: 'Ditolak',
  PAID: 'Lunas',
};
export const ACCOUNT_ROLE = { ADMIN: 'admin', KASIR: 'kasir', AUDITOR: 'auditor', MEMBER: 'anggota' };

export const ROLE_LABEL = { admin: 'Administrator / Pengurus', kasir: 'Kasir / Teller', auditor: 'Internal Audit', anggota: 'Anggota Koperasi' };

/** Matriks izin sederhana. */
const PERMISSIONS = {
  admin: ['*'],
  kasir: ['transaction', 'receipt', 'member:read', 'report:read', 'deposit', 'portal:self'],
  auditor: ['member:read', 'report:read', 'audit:read', 'portal:self'],
  anggota: ['portal:self'],
};

export function can(role, permission) {
  const perms = PERMISSIONS[role] || [];
  return perms.includes('*') || perms.includes(permission);
}

export const DEFAULT_SETTINGS = { ...SEED_SETTINGS, approvalThreshold: 10000000 };

/* --------------------------------------------------------------------------
   Utilitas umum
   -------------------------------------------------------------------------- */
export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return 'Rp' + num.toLocaleString('id-ID');
}

export function formatCompactRupiah(amount) {
  const n = Number(amount) || 0;
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `Rp${(n / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`;
  if (abs >= 1_000_000) return `Rp${(n / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  if (abs >= 1_000) return `Rp${(n / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`;
  return formatRupiah(n);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'AG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const pad = (n) => String(n).padStart(2, '0');

export function todayISO(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isoToDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDateID(iso) {
  if (!iso) return '-';
  const d = isoToDate(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateShort(iso) {
  if (!iso) return '-';
  const d = isoToDate(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}`;
}

export function formatDateTimeID(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function addMonths(date, n) {
  const d = new Date(date.getTime());
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
}

export function daysBetween(a, b) {
  return Math.round((isoToDate(b).getTime() - isoToDate(a).getTime()) / 86400000);
}

export function parseRupiahInput(v) {
  const digits = String(v ?? '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

export function formatNumberInput(n) {
  const num = Number(n) || 0;
  return num ? num.toLocaleString('id-ID') : '';
}

export function monthKey(iso) {
  return String(iso || '').slice(0, 7);
}

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS_ID[(m || 1) - 1]} ${String(y).slice(2)}`;
}

/* --------------------------------------------------------------------------
   Kriptografi kata sandi (demo: PBKDF2-SHA256 via Web Crypto)
   -------------------------------------------------------------------------- */
const PBKDF2_ITERATIONS = 150000;

function toHex(buf) {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) arr[i] = parseInt(hex.substr(i * 2, 2), 16);
  return arr;
}

async function deriveHash(password, saltHex, iterations = PBKDF2_ITERATIONS) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(saltHex), iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return toHex(bits);
}

export async function hashPassword(password) {
  const saltHex = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const hash = await deriveHash(password, saltHex);
  return `${PBKDF2_ITERATIONS}:${saltHex}:${hash}`;
}

export async function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const [iterStr, saltHex, expected] = stored.split(':');
  const actual = await deriveHash(password, saltHex, Number(iterStr) || PBKDF2_ITERATIONS);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

/* --------------------------------------------------------------------------
   Baca/tulis state
   -------------------------------------------------------------------------- */
let stateCache = null;

function readStoredState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.members) && parsed.settings && parsed.version === 4) return parsed;
  } catch {
    /* storage rusak: mulai ulang dari seed */
  }
  return null;
}

export function getState() {
  return stateCache;
}

/* --------------------------------------------------------------------------
   Sinkronisasi opsional dengan server lokal (server.mjs + SQLite).
   Aktif otomatis hanya jika halaman dibuka via http(s) dan server hidup;
   jika tidak, aplikasi berjalan penuh dengan localStorage (mode offline).
   -------------------------------------------------------------------------- */
let serverOnline = null;
let pushTimer = null;

export async function probeServer() {
  if (typeof fetch !== 'function' || typeof location === 'undefined') return false;
  if (location.protocol !== 'http:' && location.protocol !== 'https:') return false;
  try {
    const r = await fetch('api/health', { signal: AbortSignal.timeout(1500) });
    serverOnline = r.ok;
  } catch {
    serverOnline = false;
  }
  return serverOnline;
}

export function isServerOnline() {
  return serverOnline === true;
}

async function pullRemoteState() {
  if (!(await probeServer())) return null;
  try {
    const r = await fetch('api/state');
    if (!r.ok) return null;
    const body = await r.json();
    if (body && body.state && Array.isArray(body.state.members) && body.state.settings && body.state.version === 4) {
      return body.state;
    }
  } catch {
    /* server mati di tengah jalan: lanjut dengan data lokal */
  }
  return null;
}

function scheduleServerPush(state) {
  if (serverOnline !== true) return;
  if (typeof fetch !== 'function' || typeof location === 'undefined') return;
  if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    fetch('api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state }),
    }).catch(() => {
      serverOnline = false;
    });
  }, 600);
}

export function saveState(state) {
  stateCache = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* kuota penuh / private browsing */
  }
  scheduleServerPush(state);
  return state;
}

async function initSeedState() {
  const members = buildSeedMembers();
  const loans = buildSeedLoans();
  const installments = buildSeedInstallments(loans);
  const transactions = buildSeedTransactions(members, loans, installments);

  const state = {
    version: 4,
    settings: { ...DEFAULT_SETTINGS },
    accounts: [],
    members,
    loans,
    installments,
    transactions,
    products: buildSeedProducts(),
    deposits: buildSeedDeposits(),
    notifications: [],
    pendingApprovals: [],
    closings: [],
    audit: [],
    counters: { member: members.length, loan: loans.length, tx: transactions.length, deposit: 7, approval: 0 },
  };

  state.transactions.push({
    id: 'tx-opening',
    txNo: 'TX-OPENING-0001',
    date: '2025-01-01',
    time: '08:00',
    memberId: null,
    category: 'saldo-awal',
    type: 'Saldo Awal Kas Koperasi',
    amount: state.settings.openingCash,
    direction: 'in',
    channel: 'Sistem',
    notes: 'Saldo awal pembukuan',
    status: 'Terverifikasi',
    cashierId: 'acc-admin',
    cashierName: 'Sistem',
  });

  state.installments = state.installments.map((i) => ({ ...i }));

  // Setoran historis per anggota (sebelum sistem dipakai) dicatat sebagai saldo
  // awal pada buku besar sehingga saldo per anggota cocok dengan jurnal.
  const openingLines = [];
  for (const m of members) {
    const total = m.simpananPokok + m.simpananWajib + m.simpananSukarela;
    if (total <= 0) continue;
    openingLines.push({
      id: `tx-historis-${m.id}`,
      txNo: `TX-HISTORIS-${m.memberNo}`,
      date: '2024-12-31',
      time: '23:59',
      memberId: m.id,
      category: 'simpanan-historis',
      type: 'Saldo Awal Simpanan Anggota (Historis)',
      amount: total,
      direction: 'in',
      channel: 'Sistem',
      notes: 'Migrasi saldo dari pembukuan lama',
      status: 'Terverifikasi',
      cashierId: 'acc-admin',
      cashierName: 'Sistem',
      nonCash: true,
    });
  }
  state.transactions.push(...openingLines);

  return saveState(state);
}

export async function initStore() {
  const remote = await pullRemoteState();
  if (remote) {
    stateCache = remote;
    return stateCache;
  }
  const stored = readStoredState();
  if (stored) {
    stateCache = stored;
    scheduleServerPush(stored);
    return stateCache;
  }
  return initSeedState();
}

export async function resetState() {
  stateCache = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* abaikan */
  }
  return initSeedState();
}

/* --------------------------------------------------------------------------
   Sesi & autentikasi
   -------------------------------------------------------------------------- */
export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.id) return s;
    }
  } catch {
    /* abaikan */
  }
  return null;
}

export function setSession(account) {
  const session = {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    memberId: account.memberId || null,
    initials: account.initials || getInitials(account.name),
    title: account.title || ROLE_LABEL[account.role] || 'Pengguna',
    loginAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* abaikan */
  }
  return session;
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* abaikan */
  }
}

export async function authenticate({ email, password, role }) {
  if (await probeServer()) {
    try {
      const r = await fetch('api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role }),
      });
      const body = await r.json();
      if (body && body.ok !== undefined) return body;
    } catch {
      /* server tidak merespons: lanjut verifikasi lokal */
    }
  }
  const state = getState();
  const acc = state.accounts.find((a) => a.email.toLowerCase() === String(email || '').trim().toLowerCase());
  if (!acc) return { ok: false, field: 'email', message: 'Email belum terdaftar pada sistem koperasi.' };
  if (acc.active === false) return { ok: false, field: 'email', message: 'Akun ini dinonaktifkan. Hubungi pengurus.' };
  const isStaff = acc.role !== 'anggota';
  if (role && ((role === 'admin' && !isStaff) || (role === 'anggota' && isStaff))) {
    return {
      ok: false,
      field: 'role',
      message: role === 'admin' ? 'Akun ini bukan akun pengurus/staf.' : 'Akun ini bukan akun anggota.',
    };
  }
  if (!(await verifyPassword(password || '', acc.passwordHash))) {
    return { ok: false, field: 'password', message: 'Kata sandi salah. Periksa kembali.' };
  }
  if (acc.role === 'anggota' && acc.memberId) {
    const member = state.members.find((m) => m.id === acc.memberId);
    if (member && member.status === MEMBER_STATUS.PENDING) {
      return { ok: false, field: 'pending', message: 'Akun masih menunggu verifikasi pengurus.' };
    }
    if (member && member.status === MEMBER_STATUS.INACTIVE) {
      return { ok: false, field: 'inactive', message: 'Akun anggota sudah dinonaktifkan.' };
    }
  }
  return { ok: true, account: acc };
}

export async function changePassword(accountId, oldPassword, newPassword) {
  const state = getState();
  const acc = state.accounts.find((a) => a.id === accountId);
  if (!acc) return { ok: false, message: 'Akun tidak ditemukan.' };
  if (!(await verifyPassword(oldPassword || '', acc.passwordHash))) {
    return { ok: false, message: 'Kata sandi lama salah.' };
  }
  acc.passwordHash = await hashPassword(newPassword);
  saveState(state);
  logAudit('ubah-kata-sandi', `Kata sandi akun ${acc.email} diubah`);
  return { ok: true };
}

export async function adminResetPassword(accountId, newPassword) {
  const state = getState();
  const acc = state.accounts.find((a) => a.id === accountId);
  if (!acc) return { ok: false, message: 'Akun tidak ditemukan.' };
  acc.passwordHash = await hashPassword(newPassword);
  saveState(state);
  logAudit('reset-kata-sandi', `Kata sandi ${acc.email} direset oleh admin`);
  return { ok: true };
}

/* --------------------------------------------------------------------------
   Notifikasi in-app
   -------------------------------------------------------------------------- */
export function pushNotification(kind, title, message, link = null) {
  const state = getState();
  state.notifications.unshift({
    id: 'ntf-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    kind,
    title,
    message,
    link,
    at: new Date().toISOString(),
    read: false,
  });
  state.notifications = state.notifications.slice(0, 60);
  saveState(state);
}

export function getNotifications() {
  return getState().notifications;
}

export function unreadNotificationCount() {
  return getState().notifications.filter((n) => !n.read).length;
}

export function markNotificationsRead(ids = null) {
  const state = getState();
  for (const n of state.notifications) if (!ids || ids.includes(n.id)) n.read = true;
  saveState(state);
}

/** Notifikasi yang diturunkan dari kondisi data (selalu segar). */
export function derivedNotifications() {
  const state = getState();
  const s = getSummary();
  const out = [];
  if (s.pendingCount) out.push({ id: 'd-pending', kind: 'warning', title: `${s.pendingCount} calon anggota menunggu verifikasi`, message: 'Tinjau di Data Master Anggota.', link: './data-master.html', at: new Date().toISOString(), read: false, derived: true });
  if (s.overdueCount) out.push({ id: 'd-overdue', kind: 'danger', title: `${s.overdueCount} angsuran menunggak`, message: `Total ${formatRupiah(s.overdueAmount)} perlu ditagih.`, link: './laporan.html', at: new Date().toISOString(), read: false, derived: true });
  if (s.pendingApprovals) out.push({ id: 'd-approval', kind: 'info', title: `${s.pendingApprovals} transaksi menunggu otorisasi`, message: 'Setujui di halaman Laporan & Kas.', link: './laporan.html', at: new Date().toISOString(), read: false, derived: true });
  return out;
}

/* --------------------------------------------------------------------------
   Audit log
   -------------------------------------------------------------------------- */
export function logAudit(action, detail) {
  const state = getState();
  const session = getSession();
  state.audit.unshift({
    id: 'aud-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    at: new Date().toISOString(),
    actor: session ? session.name : 'Sistem',
    role: session ? session.role : 'sistem',
    action,
    detail,
  });
  state.audit = state.audit.slice(0, 400);
  saveState(state);
  return state;
}

export function filterAudit({ q = '', actorRole = '' } = {}) {
  const query = q.toLowerCase();
  return getState().audit.filter((a) => {
    if (actorRole && a.role !== actorRole) return false;
    if (query && ![a.actor, a.action, a.detail].join(' ').toLowerCase().includes(query)) return false;
    return true;
  });
}

/* --------------------------------------------------------------------------
   Pengaturan
   -------------------------------------------------------------------------- */
export function getSettings() {
  return getState().settings;
}

export function updateSettings(patchObj) {
  const state = getState();
  const next = { ...state.settings, ...patchObj };
  const numericKeys = ['simpananPokok', 'simpananWajib', 'loanInterestMonthly', 'loanLatePenaltyMonthly', 'loanPlafonMax', 'loanTenorMax', 'openingCash', 'depositInterestMonthly', 'approvalThreshold'];
  for (const k of numericKeys) {
    if (next[k] === undefined) continue;
    const n = Number(next[k]);
    if (!Number.isFinite(n) || n < 0) return { ok: false, message: `Nilai pengaturan "${k}" tidak valid.` };
    next[k] = n;
  }
  if (next.simpananPokok <= 0) return { ok: false, message: 'Simpanan pokok harus lebih dari 0.' };
  if (next.loanInterestMonthly > 5) return { ok: false, message: 'Bunga pinjaman per bulan maksimal 5%.' };
  if (next.loanTenorMax < 1 || next.loanTenorMax > 120) return { ok: false, message: 'Tenor maksimal harus 1-120 bulan.' };
  state.settings = next;
  saveState(state);
  logAudit('ubah-pengaturan', 'Pengaturan koperasi diperbarui');
  return { ok: true, settings: next };
}

/* --------------------------------------------------------------------------
   Helper internal
   -------------------------------------------------------------------------- */
function nextNumber(state, kind, prefix, width = 4) {
  state.counters = state.counters || {};
  state.counters[kind] = (state.counters[kind] || 0) + 1;
  return `${prefix}-${new Date().getFullYear()}-${String(state.counters[kind]).padStart(width, '0')}`;
}

function normalizePhone(p) {
  return String(p || '').replace(/[^\d]/g, '');
}

export function cashBalance(state = getState()) {
  return state.transactions.filter((t) => !t.nonCash).reduce((acc, t) => acc + (t.direction === 'out' ? -t.amount : t.amount), 0);
}

export function cashBalanceAt(state, dateISO) {
  return state.transactions.filter((t) => !t.nonCash && t.date <= dateISO).reduce((acc, t) => acc + (t.direction === 'out' ? -t.amount : t.amount), 0);
}

export function memberTotalSimpanan(m) {
  return (m.simpananPokok || 0) + (m.simpananWajib || 0) + (m.simpananSukarela || 0);
}

export function memberActiveLoan(state, memberId) {
  return state.loans.filter((l) => l.memberId === memberId && [LOAN_STATUS.DISBURSED, LOAN_STATUS.APPROVED].includes(l.status));
}

export function memberOutstanding(state, memberId) {
  return memberActiveLoan(state, memberId).reduce((acc, l) => acc + loanOutstanding(state, l), 0);
}

export function loanTotalDue(loan) {
  return Math.round(loan.amount + loan.amount * (loan.interestMonthly / 100) * loan.tenor);
}

export function loanInstallmentAmount(loan) {
  return Math.round(loanTotalDue(loan) / loan.tenor);
}

export function loanPaid(state, loan) {
  return state.installments.filter((i) => i.loanId === loan.id && i.status === 'Dibayar').reduce((a, i) => a + i.paidAmount, 0);
}

export function loanOutstanding(state, loan) {
  return Math.max(0, loanTotalDue(loan) - loanPaid(state, loan));
}

export function findMember(state, id) {
  return state.members.find((m) => m.id === id) || null;
}

export function memberDeposits(state, memberId) {
  return state.deposits.filter((d) => d.memberId === memberId && d.status === 'Aktif');
}

export function memberDepositTotal(state, memberId) {
  return memberDeposits(state, memberId).reduce((a, d) => a + d.amount, 0);
}

/* --------------------------------------------------------------------------
   Kolektibilitas & PPAP
   -------------------------------------------------------------------------- */
export const COLLECTIBILITY = [
  { key: 'lancar', label: 'Lancar', minDays: -Infinity, maxDays: 0, ppapPct: 0.5, color: 'success' },
  { key: 'dpk', label: 'Dalam Perhatian Khusus', minDays: 1, maxDays: 30, ppapPct: 10, color: 'warning' },
  { key: 'kurang-lancar', label: 'Kurang Lancar', minDays: 31, maxDays: 60, ppapPct: 20, color: 'warning' },
  { key: 'diragukan', label: 'Diragukan', minDays: 61, maxDays: 90, ppapPct: 50, color: 'danger' },
  { key: 'macet', label: 'Macet', minDays: 91, maxDays: Infinity, ppapPct: 100, color: 'danger' },
];

export function collectibilityOf(dpd) {
  return COLLECTIBILITY.find((c) => dpd >= c.minDays && dpd <= c.maxDays) || COLLECTIBILITY[0];
}

/** DPD (days past due) pinjaman = tunggakan tertua yang belum dibayar. */
export function loanDpd(state, loan) {
  const overdue = state.installments
    .filter((i) => i.loanId === loan.id && i.status !== 'Dibayar' && daysBetween(i.dueDate, todayISO()) > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  if (!overdue.length) return 0;
  return daysBetween(overdue[0].dueDate, todayISO());
}

export function ppapReport() {
  const state = getState();
  const rows = state.loans
    .filter((l) => l.status === LOAN_STATUS.DISBURSED)
    .map((l) => {
      const dpd = loanDpd(state, l);
      const col = collectibilityOf(dpd);
      const outstanding = loanOutstanding(state, l);
      const member = findMember(state, l.memberId);
      return { loan: l, member, dpd, col, outstanding, reserve: Math.round((outstanding * col.ppapPct) / 100) };
    });
  const totalOutstanding = rows.reduce((a, r) => a + r.outstanding, 0);
  const totalReserve = rows.reduce((a, r) => a + r.reserve, 0);
  return { rows, totalOutstanding, totalReserve };
}

/* --------------------------------------------------------------------------
   Jurnal akuntansi dari state
   -------------------------------------------------------------------------- */
export function openingAdjustmentTargets(state = getState()) {
  const simpanan = state.members.reduce((a, m) => a + memberTotalSimpanan(m), 0);
  const deposito = state.deposits.filter((d) => d.status === 'Aktif').reduce((a, d) => a + d.amount, 0);
  const piutang = state.loans
    .filter((l) => l.status === LOAN_STATUS.DISBURSED || l.status === LOAN_STATUS.PAID)
    .reduce((a, l) => a + Math.max(0, l.amount - loanPaid(state, l)), 0);
  return { 201: simpanan, 202: deposito, 102: piutang };
}

export function getJournals(state = getState()) {
  const loanLookup = (id) => state.loans.find((l) => l.id === id) || null;
  return buildJournals(state.transactions, { openingTargets: openingAdjustmentTargets(state), loanLookup });
}

export function getTrialBalance(state = getState()) {
  return trialBalance(getJournals(state));
}

export function getFinancialStatements(state = getState()) {
  const tb = getTrialBalance(state);
  return { trialBalance: tb, balanceSheet: balanceSheet(tb), incomeStatement: incomeStatement(tb) };
}

/* --------------------------------------------------------------------------
   Anggota
   -------------------------------------------------------------------------- */
function validateMemberInput(state, data, excludeId = null) {
  const errors = {};
  const name = String(data.name || '').trim();
  if (name.length < 3) errors.name = 'Nama lengkap minimal 3 karakter.';
  if (!/^\d{16}$/.test(String(data.nik || '').trim())) errors.nik = 'NIK harus tepat 16 digit angka.';
  else if (state.members.some((m) => m.nik === data.nik.trim() && m.id !== excludeId)) errors.nik = 'NIK sudah terdaftar pada anggota lain.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || '').trim())) errors.email = 'Format email tidak valid.';
  else if (state.members.some((m) => m.email.toLowerCase() === data.email.trim().toLowerCase() && m.id !== excludeId)) errors.email = 'Email sudah terdaftar pada anggota lain.';
  const phone = normalizePhone(data.phone);
  if (!/^0[1-9]\d{7,13}$/.test(phone)) errors.phone = 'Nomor telepon harus 9-14 digit dan diawali 0.';
  else if (state.members.some((m) => normalizePhone(m.phone) === phone && m.id !== excludeId)) errors.phone = 'Nomor telepon sudah terdaftar pada anggota lain.';
  return { ok: Object.keys(errors).length === 0, errors };
}

export function validateMember(data, excludeId = null) {
  return validateMemberInput(getState(), data, excludeId);
}

export function addMember(data, { status = MEMBER_STATUS.PENDING } = {}) {
  const state = getState();
  const v = validateMemberInput(state, data);
  if (!v.ok) return { ok: false, errors: v.errors, message: Object.values(v.errors)[0] };
  const settings = state.settings;
  state.counters = state.counters || {};
  state.counters.member = (state.counters.member || 0) + 1;
  const member = {
    id: 'm-' + Date.now(),
    memberNo: `AG-${new Date().getFullYear()}-${String(state.counters.member).padStart(4, '0')}`,
    name: data.name.trim(),
    nik: data.nik.trim(),
    email: data.email.trim(),
    phone: data.phone.trim(),
    joinDate: todayISO(),
    status,
    category: data.category || 'biasa',
    skor: status === MEMBER_STATUS.ACTIVE ? 'A (750)' : 'Baru',
    simpananPokok: status === MEMBER_STATUS.ACTIVE ? settings.simpananPokok : 0,
    simpananWajib: status === MEMBER_STATUS.ACTIVE ? settings.simpananWajib : 0,
    simpananSukarela: 0,
    plafonMaksimal: settings.loanPlafonMax,
  };
  state.members.unshift(member);
  saveState(state);
  logAudit('tambah-anggota', `Anggota ${member.name} (${member.memberNo}) ditambahkan sebagai ${member.status}`);
  pushNotification('info', 'Anggota baru terdaftar', `${member.name} (${member.memberNo}) - ${member.status}`, './data-master.html');
  return { ok: true, member };
}

export function addMemberWithAccount(data, password) {
  const res = addMember(data, { status: MEMBER_STATUS.PENDING });
  if (!res.ok) return res;
  // Akun login dibuat saat verifikasi agar tidak ada akun tanpa data.
  res.pendingPassword = password || null;
  return res;
}

export function updateMember(memberId, data) {
  const state = getState();
  const member = findMember(state, memberId);
  if (!member) return { ok: false, message: 'Anggota tidak ditemukan.' };
  const v = validateMemberInput(state, { ...member, ...data }, memberId);
  if (!v.ok) return { ok: false, errors: v.errors, message: Object.values(v.errors)[0] };
  Object.assign(member, {
    name: data.name.trim(),
    nik: data.nik.trim(),
    email: data.email.trim(),
    phone: data.phone.trim(),
    category: data.category || member.category,
    plafonMaksimal: Number(data.plafonMaksimal) >= 0 ? Number(data.plafonMaksimal) : member.plafonMaksimal,
  });
  saveState(state);
  logAudit('ubah-anggota', `Data anggota ${member.name} (${member.memberNo}) diperbarui`);
  return { ok: true, member };
}

export function approveMember(memberId) {
  const state = getState();
  const member = findMember(state, memberId);
  if (!member) return { ok: false, message: 'Anggota tidak ditemukan.' };
  if (member.status !== MEMBER_STATUS.PENDING) return { ok: false, message: 'Anggota tidak dalam status menunggu verifikasi.' };
  const settings = state.settings;
  member.status = MEMBER_STATUS.ACTIVE;
  member.skor = 'A (750)';
  member.simpananPokok = settings.simpananPokok;
  member.simpananWajib = settings.simpananWajib;
  const acc = state.accounts.find((a) => a.memberId === member.id);
  if (acc) {
    acc.active = true;
    acc.title = 'Anggota Koperasi';
  }
  saveState(state);
  logAudit('terima-anggota', `${member.name} (${member.memberNo}) diverifikasi menjadi anggota aktif`);
  pushNotification('success', 'Anggota diverifikasi', `${member.name} kini anggota aktif.`, './data-master.html');
  return { ok: true, member };
}

export function rejectMember(memberId, reason = '') {
  const state = getState();
  const member = findMember(state, memberId);
  if (!member) return { ok: false, message: 'Anggota tidak ditemukan.' };
  state.members = state.members.filter((m) => m.id !== memberId);
  state.accounts = state.accounts.filter((a) => a.memberId !== memberId);
  saveState(state);
  logAudit('tolak-anggota', `Pendaftaran ${member.name} (${member.memberNo}) ditolak${reason ? ': ' + reason : ''}`);
  return { ok: true, member };
}

export function setMemberStatus(memberId, status) {
  const state = getState();
  const member = findMember(state, memberId);
  if (!member) return { ok: false, message: 'Anggota tidak ditemukan.' };
  if (status === MEMBER_STATUS.INACTIVE && memberOutstanding(state, memberId) > 0) {
    return { ok: false, message: 'Anggota masih punya pinjaman berjalan. Lunasi dulu sebelum dinonaktifkan.' };
  }
  member.status = status;
  const acc = state.accounts.find((a) => a.memberId === memberId);
  if (acc) acc.active = status !== MEMBER_STATUS.INACTIVE;
  saveState(state);
  logAudit('status-anggota', `Status ${member.name} diubah menjadi ${status}`);
  return { ok: true, member };
}

/** Import anggota massal dari CSV: name,nik,email,phone[,category] */
export function importMembersCsv(text) {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { ok: false, message: 'File kosong.' };
  const header = lines[0].toLowerCase();
  const hasHeader = header.includes('name') || header.includes('nama');
  const rows = hasHeader ? lines.slice(1) : lines;
  const results = { added: 0, failed: 0, errors: [] };
  for (const [i, row] of rows.entries()) {
    const cols = row.split(/[,;]/).map((c) => c.trim().replace(/^"|"$/g, ''));
    const [name, nik, email, phone, category] = cols;
    const res = addMember({ name, nik, email, phone, category: category || 'biasa' }, { status: MEMBER_STATUS.PENDING });
    if (res.ok) results.added++;
    else {
      results.failed++;
      results.errors.push(`Baris ${i + 1 + (hasHeader ? 1 : 0)}: ${res.message}`);
    }
  }
  logAudit('import-anggota', `Import CSV: ${results.added} berhasil, ${results.failed} gagal`);
  return { ok: results.added > 0, ...results, message: results.failed ? `${results.added} ditambahkan, ${results.failed} gagal.` : `${results.added} anggota ditambahkan.` };
}

/* --------------------------------------------------------------------------
   Transaksi kas & simpanan
   -------------------------------------------------------------------------- */
const TX_TYPE_MAP = {
  'simpanan-pokok': 'Setoran Simpanan Pokok',
  'simpanan-wajib': 'Setoran Simpanan Wajib',
  'simpanan-sukarela': 'Setoran Simpanan Sukarela',
  penarikan: 'Penarikan Simpanan Sukarela',
  angsuran: 'Pembayaran Angsuran Pinjaman',
  pencairan: 'Pencairan Pinjaman Anggota',
  denda: 'Denda Keterlambatan',
  operasional: 'Biaya Operasional Koperasi',
  'deposito-setor': 'Setoran Deposito Berjangka',
  'deposito-cair': 'Pencairan Deposito Berjangka',
  'bunga-deposito': 'Pembayaran Bunga Deposito',
  administrasi: 'Pendapatan Administrasi',
  lain: 'Transaksi Kas Lainnya',
};

const OUT_CATEGORIES = ['pencairan', 'penarikan', 'operasional', 'deposito-cair', 'bunga-deposito'];

function buildTransaction(state, { memberId, category, amount, channel, notes, date, loanId, principalPart, interestPart, penaltyPart }) {
  const now = new Date();
  const session = getSession();
  const member = memberId ? findMember(state, memberId) : null;
  state.counters.tx = (state.counters.tx || 0) + 1;
  const d = isoToDate(date);
  return {
    id: 'tx-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    txNo: `TX-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${String(state.counters.tx).padStart(4, '0')}`,
    date,
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    memberId: member ? member.id : null,
    category,
    type: TX_TYPE_MAP[category] || 'Transaksi Kas',
    amount,
    direction: OUT_CATEGORIES.includes(category) ? 'out' : 'in',
    channel,
    notes: String(notes || '').trim(),
    status: OUT_CATEGORIES.includes(category) ? 'Terverifikasi' : 'Lunas',
    loanId: loanId || null,
    principalPart: principalPart || 0,
    interestPart: interestPart || 0,
    penaltyPart: penaltyPart || 0,
    cashierId: session ? session.id : 'acc-admin',
    cashierName: session ? session.name : 'Sistem',
  };
}

function validateTransaction(state, { memberId, category, amount, date }) {
  const value = Number(amount) || 0;
  if (value < 1000) return 'Nominal transaksi minimal Rp1.000.';
  const member = memberId ? findMember(state, memberId) : null;
  if (memberId && !member) return 'Anggota tidak ditemukan.';

  const closed = state.settings.closedThrough;
  if (closed && date <= closed) return `Periode sampai ${formatDateID(closed)} sudah ditutup buku. Pilih tanggal setelah itu.`;

  if (OUT_CATEGORIES.includes(category) && cashBalance(state) < value) {
    return `Saldo kas tidak cukup (tersedia ${formatRupiah(cashBalance(state))}).`;
  }
  if (category === 'penarikan') {
    if (!member) return 'Penarikan wajib memilih anggota.';
    if (member.simpananSukarela < value) return `Simpanan sukarela ${member.name} hanya ${formatRupiah(member.simpananSukarela)}.`;
  }
  if (category === 'angsuran' && member) {
    const out = memberOutstanding(state, member.id);
    if (out <= 0) return `${member.name} tidak punya pinjaman berjalan.`;
    if (value > out + 0.5) return `Nominal melebihi sisa pinjaman (${formatRupiah(out)}).`;
  }
  return null;
}

/**
 * Catat transaksi kas. Jika `bypassApproval` tidak diset dan nominal melebihi
 * ambang otorisasi sementara pelaku bukan admin, transaksi ditahan dulu.
 */
export function recordTransaction(payload) {
  const state = getState();
  const session = getSession();
  const { memberId, category, amount, channel = 'Tunai Teller Pusat', notes = '', date = todayISO(), loanId = null, principalPart, interestPart, penaltyPart } = payload;
  const value = Number(amount) || 0;

  const err = validateTransaction(state, { memberId, category, amount: value, date });
  if (err) return { ok: false, message: err };

  const threshold = state.settings.approvalThreshold;
  if (session && session.role === 'kasir' && threshold > 0 && value >= threshold) {
    state.counters.approval = (state.counters.approval || 0) + 1;
    const approval = {
      id: 'apr-' + Date.now(),
      no: `APR-${String(state.counters.approval).padStart(4, '0')}`,
      requestedBy: session.name,
      requestedAt: new Date().toISOString(),
      payload: { ...payload, amount: value },
      status: 'Menunggu',
    };
    state.pendingApprovals.unshift(approval);
    saveState(state);
    logAudit('ajukan-otorisasi', `${approval.no}: ${TX_TYPE_MAP[category] || category} ${formatRupiah(value)} oleh ${session.name}`);
    return { ok: true, pending: true, approval };
  }

  const tx = buildTransaction(state, { memberId, category, amount: value, channel, notes, date, loanId, principalPart, interestPart, penaltyPart });
  applyTransactionEffects(state, tx);
  state.transactions.unshift(tx);
  saveState(state);
  logAudit('transaksi', `${tx.type} ${formatRupiah(value)} - ${memberId ? findMember(state, memberId)?.name : 'Kas Koperasi'}`);
  return { ok: true, tx };
}

function applyTransactionEffects(state, tx) {
  const member = tx.memberId ? findMember(state, tx.memberId) : null;
  if (!member) return;
  if (tx.category === 'simpanan-pokok') member.simpananPokok += tx.amount;
  if (tx.category === 'simpanan-wajib') member.simpananWajib += tx.amount;
  if (tx.category === 'simpanan-sukarela') member.simpananSukarela += tx.amount;
  if (tx.category === 'penarikan') member.simpananSukarela = Math.max(0, member.simpananSukarela - tx.amount);
}

export function listPendingApprovals() {
  return getState().pendingApprovals.filter((a) => a.status === 'Menunggu');
}

export function decideApproval(approvalId, approve, note = '') {
  const state = getState();
  const apr = state.pendingApprovals.find((a) => a.id === approvalId);
  if (!apr || apr.status !== 'Menunggu') return { ok: false, message: 'Otorisasi tidak ditemukan atau sudah diputuskan.' };
  if (!approve) {
    apr.status = 'Ditolak';
    apr.decidedAt = new Date().toISOString();
    apr.note = note;
    saveState(state);
    logAudit('tolak-otorisasi', `${apr.no} ditolak${note ? ': ' + note : ''}`);
    return { ok: true, rejected: true };
  }
  const p = apr.payload;
  const err = validateTransaction(state, p);
  if (err) return { ok: false, message: err };
  const tx = buildTransaction(state, p);
  applyTransactionEffects(state, tx);
  state.transactions.unshift(tx);
  apr.status = 'Disetujui';
  apr.decidedAt = new Date().toISOString();
  apr.txId = tx.id;
  saveState(state);
  logAudit('setujui-otorisasi', `${apr.no} disetujui -> ${tx.txNo}`);
  return { ok: true, tx };
}

/* --------------------------------------------------------------------------
   Tutup buku harian
   -------------------------------------------------------------------------- */
export function getLastClosing() {
  return getState().settings.closedThrough;
}

export function closeBook(dateISO, countedCash, note = '') {
  const state = getState();
  const last = state.settings.closedThrough;
  if (last && dateISO <= last) return { ok: false, message: `Sudah ditutup sampai ${formatDateID(last)}.` };
  const expected = cashBalanceAt(state, dateISO);
  const counted = Number(countedCash) || 0;
  const closing = {
    id: 'cls-' + Date.now(),
    date: dateISO,
    closedAt: new Date().toISOString(),
    closedBy: getSession()?.name || 'Sistem',
    expected,
    counted,
    difference: counted - expected,
    note: String(note || '').trim(),
  };
  state.closings.unshift(closing);
  state.settings.closedThrough = dateISO;
  saveState(state);
  logAudit('tutup-buku', `Tutup buku ${formatDateID(dateISO)}: kas sistem ${formatRupiah(expected)}, fisik ${formatRupiah(counted)}, selisih ${formatRupiah(closing.difference)}`);
  return { ok: true, closing };
}

/* --------------------------------------------------------------------------
   Pinjaman
   -------------------------------------------------------------------------- */
export function applyForLoan({ memberId, amount, tenor, loanType, purpose, productId = null }) {
  const state = getState();
  const member = findMember(state, memberId);
  if (!member) return { ok: false, message: 'Anggota tidak ditemukan.' };
  if (member.status !== MEMBER_STATUS.ACTIVE) return { ok: false, message: 'Hanya anggota aktif yang dapat mengajukan pinjaman.' };

  const value = Number(amount) || 0;
  const months = Number(tenor) || 0;
  const settings = state.settings;

  if (value < 100000) return { ok: false, message: 'Nominal pinjaman minimal Rp100.000.' };
  if (!Number.isInteger(months) || months < 1 || months > settings.loanTenorMax) {
    return { ok: false, message: `Tenor harus 1-${settings.loanTenorMax} bulan.` };
  }
  const outstanding = memberOutstanding(state, member.id);
  const pendingApps = state.loans
    .filter((l) => l.memberId === member.id && [LOAN_STATUS.SUBMITTED, LOAN_STATUS.SURVEY, LOAN_STATUS.APPROVED].includes(l.status))
    .reduce((acc, l) => acc + l.amount, 0);
  const available = Math.max(0, member.plafonMaksimal - outstanding - pendingApps);
  if (value > available) return { ok: false, message: `Melebihi plafon tersedia ${formatRupiah(available)}.` };

  const loan = {
    id: 'loan-' + Date.now(),
    loanNo: nextNumber(state, 'loan', 'PJ'),
    memberId: member.id,
    amount: value,
    tenor: months,
    interestMonthly: settings.loanInterestMonthly,
    loanType: loanType || 'Pinjaman Multiguna',
    purpose: String(purpose || '').trim(),
    status: LOAN_STATUS.SUBMITTED,
    createdAt: todayISO(),
    approvedAt: null,
    disbursedAt: null,
    closedAt: null,
    rejectedReason: '',
    productId,
  };
  state.loans.unshift(loan);
  saveState(state);
  logAudit('ajukan-pinjaman', `${member.name} mengajukan ${formatRupiah(value)} (${months} bulan)`);
  pushNotification('info', 'Pengajuan pinjaman baru', `${member.name} mengajukan ${formatRupiah(value)}.`, './pinjaman.html');
  return { ok: true, loan };
}

export function advanceLoan(loanId) {
  const state = getState();
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, message: 'Pinjaman tidak ditemukan.' };
  const member = findMember(state, loan.memberId);

  if (loan.status === LOAN_STATUS.SUBMITTED) loan.status = LOAN_STATUS.SURVEY;
  else if (loan.status === LOAN_STATUS.SURVEY) {
    loan.status = LOAN_STATUS.APPROVED;
    loan.approvedAt = todayISO();
  } else if (loan.status === LOAN_STATUS.APPROVED) {
    if (cashBalance(state) < loan.amount) return { ok: false, message: `Kas tidak cukup untuk pencairan (tersedia ${formatRupiah(cashBalance(state))}).` };
    loan.status = LOAN_STATUS.DISBURSED;
    loan.disbursedAt = todayISO();
    const res = recordTransaction({ memberId: loan.memberId, category: 'pencairan', amount: loan.amount, channel: 'Transfer Bank', notes: `Pencairan ${loan.loanNo}`, loanId: loan.id });
    if (!res.ok) return res;
    generateInstallments(loan);
  } else {
    return { ok: false, message: `Status pinjaman "${loan.status}" tidak bisa dilanjutkan otomatis.` };
  }
  saveState(state);
  logAudit('proses-pinjaman', `${loan.loanNo} (${member ? member.name : '-'}) -> ${loan.status}`);
  return { ok: true, loan };
}

export function rejectLoan(loanId, reason = '') {
  const state = getState();
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, message: 'Pinjaman tidak ditemukan.' };
  if (loan.status === LOAN_STATUS.DISBURSED) return { ok: false, message: 'Pinjaman sudah dicairkan, tidak bisa ditolak.' };
  loan.status = LOAN_STATUS.REJECTED;
  loan.rejectedReason = reason;
  saveState(state);
  logAudit('tolak-pinjaman', `${loan.loanNo} ditolak${reason ? ': ' + reason : ''}`);
  return { ok: true, loan };
}

export function generateInstallments(loan) {
  const state = getState();
  if (state.installments.some((i) => i.loanId === loan.id)) return state.installments.filter((i) => i.loanId === loan.id);
  const monthly = loanInstallmentAmount(loan);
  const interestPerMonth = Math.round(loan.amount * (loan.interestMonthly / 100));
  const principalPerMonth = Math.round(loan.amount / loan.tenor);
  const start = isoToDate(loan.disbursedAt || todayISO());
  const created = [];
  for (let n = 1; n <= loan.tenor; n++) {
    created.push({
      id: `${loan.id}-c${n}`,
      loanId: loan.id,
      memberId: loan.memberId,
      seq: n,
      dueDate: todayISO(addMonths(start, n)),
      principal: principalPerMonth,
      interest: interestPerMonth,
      penalty: 0,
      amountDue: monthly,
      paidAmount: 0,
      paidDate: null,
      status: 'Belum Dibayar',
      txId: null,
    });
  }
  state.installments.push(...created);
  saveState(state);
  return created;
}

export function installmentPenalty(inst, settings = getSettings()) {
  if (inst.status === 'Dibayar') return 0;
  const lateDays = daysBetween(inst.dueDate, todayISO());
  if (lateDays <= 0) return 0;
  const perMonth = (settings.loanLatePenaltyMonthly / 100) * inst.amountDue;
  return Math.round(perMonth * (lateDays / 30));
}

export function payInstallment(installmentId, { channel = 'Tunai Teller Pusat' } = {}) {
  const state = getState();
  const inst = state.installments.find((i) => i.id === installmentId);
  if (!inst) return { ok: false, message: 'Angsuran tidak ditemukan.' };
  if (inst.status === 'Dibayar') return { ok: false, message: 'Angsuran ini sudah dibayar.' };

  const penalty = installmentPenalty(inst);
  const total = inst.amountDue + penalty;

  const res = recordTransaction({
    memberId: inst.memberId,
    category: penalty > 0 ? 'denda' : 'angsuran',
    amount: total,
    channel,
    notes: `Angsuran ke-${inst.seq}`,
    loanId: inst.loanId,
    principalPart: inst.principal,
    interestPart: inst.interest,
    penaltyPart: penalty,
  });
  if (!res.ok) return res;
  if (res.pending) return res;

  inst.paidAmount = total;
  inst.penalty = penalty;
  inst.paidDate = todayISO();
  inst.status = 'Dibayar';
  inst.txId = res.tx.id;

  const loan = state.loans.find((l) => l.id === inst.loanId);
  if (loan && !state.installments.some((i) => i.loanId === loan.id && i.status !== 'Dibayar')) {
    loan.status = LOAN_STATUS.PAID;
    loan.closedAt = todayISO();
  }
  saveState(state);
  logAudit('bayar-angsuran', `Angsuran ke-${inst.seq} dibayar ${formatRupiah(total)}`);
  return { ok: true, installment: inst, tx: res.tx };
}

export function earlyRepay(loanId, { channel = 'Tunai Teller Pusat' } = {}) {
  const state = getState();
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, message: 'Pinjaman tidak ditemukan.' };
  const remaining = state.installments.filter((i) => i.loanId === loan.id && i.status !== 'Dibayar');
  if (!remaining.length) return { ok: false, message: 'Tidak ada sisa angsuran.' };
  const total = remaining.reduce((acc, i) => acc + i.amountDue + installmentPenalty(i), 0);

  const res = recordTransaction({
    memberId: loan.memberId,
    category: 'angsuran',
    amount: total,
    channel,
    notes: `Pelunasan dipercepat ${loan.loanNo}`,
    loanId: loan.id,
    principalPart: remaining.reduce((a, i) => a + i.principal, 0),
    interestPart: remaining.reduce((a, i) => a + i.interest, 0),
  });
  if (!res.ok) return res;
  if (res.pending) return res;

  for (const inst of remaining) {
    inst.penalty = installmentPenalty(inst);
    inst.paidAmount = inst.amountDue + inst.penalty;
    inst.paidDate = todayISO();
    inst.status = 'Dibayar';
    inst.txId = res.tx.id;
  }
  loan.status = LOAN_STATUS.PAID;
  loan.closedAt = todayISO();
  saveState(state);
  logAudit('pelunasan', `${loan.loanNo} dilunasi dipercepat ${formatRupiah(total)}`);
  return { ok: true, total };
}

/* --------------------------------------------------------------------------
   Deposito berjangka
   -------------------------------------------------------------------------- */
export function placeDeposit({ memberId, productId, amount }) {
  const state = getState();
  const member = findMember(state, memberId);
  const product = state.products.find((p) => p.id === productId && p.kind === 'deposito');
  if (!member || !product) return { ok: false, message: 'Anggota atau produk deposito tidak valid.' };
  const value = Number(amount) || 0;
  if (value < product.minAmount) return { ok: false, message: `Minimal deposito ${formatRupiah(product.minAmount)}.` };
  if (member.simpananSukarela < value) return { ok: false, message: `Simpanan sukarela anggota hanya ${formatRupiah(member.simpananSukarela)}.` };
  if (cashBalance(state) < value) return { ok: false, message: 'Saldo kas tidak cukup.' };

  state.counters.deposit = (state.counters.deposit || 0) + 1;
  const start = todayISO();
  const dep = {
    id: 'dep-' + Date.now(),
    depositNo: `DP-${String(state.counters.deposit).padStart(4, '0')}`,
    memberId,
    productId,
    amount: value,
    interestMonthly: product.interestMonthly,
    tenor: product.tenor,
    startDate: start,
    maturityDate: todayISO(addMonths(isoToDate(start), product.tenor)),
    status: 'Aktif',
    createdAt: start,
  };
  state.deposits.unshift(dep);

  const tx = buildTransaction(state, {
    memberId,
    category: 'deposito-setor',
    amount: value,
    channel: 'Tunai Teller Pusat',
    notes: `Setoran deposito ${dep.depositNo}`,
    date: start,
  });
  state.transactions.unshift(tx);
  saveState(state);
  logAudit('setor-deposito', `${member.name} menempatkan deposito ${formatRupiah(value)} (${product.name})`);
  return { ok: true, deposit: dep };
}

export function depositInterest(dep) {
  const months = Math.max(0, Math.floor(daysBetween(dep.startDate, todayISO()) / 30));
  return Math.round(dep.amount * (dep.interestMonthly / 100) * Math.min(months, dep.tenor));
}

export function withdrawDeposit(depositId) {
  const state = getState();
  const dep = state.deposits.find((d) => d.id === depositId);
  if (!dep) return { ok: false, message: 'Deposito tidak ditemukan.' };
  if (dep.status !== 'Aktif') return { ok: false, message: 'Deposito sudah dicairkan.' };
  const interest = depositInterest(dep);
  const total = dep.amount + interest;
  if (cashBalance(state) < total) return { ok: false, message: 'Kas tidak cukup untuk mencairkan deposito + bunga.' };

  const tx = buildTransaction(state, {
    memberId: dep.memberId,
    category: 'deposito-cair',
    amount: total,
    channel: 'Transfer Bank',
    notes: `Pencairan deposito ${dep.depositNo}${interest ? ' + bunga ' + formatRupiah(interest) : ''}`,
    date: todayISO(),
  });
  state.transactions.unshift(tx);
  dep.status = 'Cair';
  dep.closedAt = todayISO();
  dep.interestPaid = interest;
  saveState(state);
  logAudit('cairkan-deposito', `${dep.depositNo} dicairkan ${formatRupiah(total)}`);
  return { ok: true, deposit: dep, interest, total };
}

/* --------------------------------------------------------------------------
   Produk (simpanan / pinjaman / deposito)
   -------------------------------------------------------------------------- */
export function listProducts(kind = null) {
  const state = getState();
  return state.products.filter((p) => (!kind || p.kind === kind));
}

export function saveProduct(product) {
  const state = getState();
  const errors = {};
  if (!String(product.name || '').trim()) errors.name = 'Nama produk wajib diisi.';
  if (!String(product.code || '').trim()) errors.code = 'Kode produk wajib diisi.';
  if (Number(product.minAmount) < 0) errors.minAmount = 'Minimal tidak boleh negatif.';
  if (product.kind === 'pinjaman' && !(Number(product.interestMonthly) >= 0 && Number(product.interestMonthly) <= 5)) errors.interestMonthly = 'Bunga 0-5%.';
  if (product.kind === 'deposito' && !(Number(product.tenor) >= 1 && Number(product.tenor) <= 60)) errors.tenor = 'Tenor deposito 1-60 bulan.';
  if (Object.keys(errors).length) return { ok: false, errors, message: Object.values(errors)[0] };
  if (product.id) {
    const idx = state.products.findIndex((p) => p.id === product.id);
    if (idx >= 0) state.products[idx] = { ...state.products[idx], ...product };
  } else {
    state.products.push({ ...product, id: 'prod-' + Date.now(), active: true });
  }
  saveState(state);
  logAudit('simpan-produk', `Produk ${product.name} disimpan`);
  return { ok: true };
}

export function toggleProduct(productId) {
  const state = getState();
  const p = state.products.find((x) => x.id === productId);
  if (!p) return { ok: false, message: 'Produk tidak ditemukan' };
  p.active = !p.active;
  saveState(state);
  return { ok: true, product: p };
}

/* --------------------------------------------------------------------------
   Rekap & laporan
   -------------------------------------------------------------------------- */
export function getSummary() {
  const state = getState();
  const members = state.members;
  const pending = members.filter((m) => m.status === MEMBER_STATUS.PENDING);
  const totalSimpanan = members.reduce((acc, m) => acc + memberTotalSimpanan(m), 0);
  const totalPinjaman = state.loans.filter((l) => l.status === LOAN_STATUS.DISBURSED).reduce((acc, l) => acc + loanOutstanding(state, l), 0);
  const overdue = state.installments.filter((i) => i.status !== 'Dibayar' && daysBetween(i.dueDate, todayISO()) > 0);
  const overdueAmount = overdue.reduce((acc, i) => acc + i.amountDue + installmentPenalty(i), 0);
  const dueSoon = state.installments.filter((i) => {
    if (i.status === 'Dibayar') return false;
    const d = daysBetween(todayISO(), i.dueDate);
    return d >= 0 && d <= 7;
  });
  return {
    state,
    totalMembers: members.length,
    activeCount: members.filter((m) => m.status === MEMBER_STATUS.ACTIVE).length,
    pendingCount: pending.length,
    inactiveCount: members.filter((m) => m.status === MEMBER_STATUS.INACTIVE).length,
    totalSimpanan,
    totalPinjaman,
    totalDeposits: state.deposits.filter((d) => d.status === 'Aktif').reduce((a, d) => a + d.amount, 0),
    cash: cashBalance(state),
    overdueCount: overdue.length,
    overdueAmount,
    dueSoonCount: dueSoon.length,
    pendingLoans: state.loans.filter((l) => [LOAN_STATUS.SUBMITTED, LOAN_STATUS.SURVEY, LOAN_STATUS.APPROVED].includes(l.status)).length,
    pendingApprovals: state.pendingApprovals.filter((a) => a.status === 'Menunggu').length,
    runningLoans: state.loans.filter((l) => l.status === LOAN_STATUS.DISBURSED).length,
  };
}

export function filterTransactions({ from = null, to = null, memberId = null, category = null, q = '', cashierId = null } = {}) {
  const state = getState();
  const query = String(q || '').trim().toLowerCase();
  return state.transactions.filter((t) => {
    const member = t.memberId ? findMember(state, t.memberId) : null;
    if (from && t.date < from) return false;
    if (to && t.date > to) return false;
    if (memberId && t.memberId !== memberId) return false;
    if (category && t.category !== category) return false;
    if (cashierId && t.cashierId !== cashierId) return false;
    if (query) {
      const hay = [t.txNo, t.type, t.channel, t.notes, member ? member.name : '', member ? member.memberNo : '', t.cashierName || ''].join(' ').toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function cashierRecap() {
  const state = getState();
  const map = new Map();
  for (const t of state.transactions) {
    const key = t.cashierId || 'sistem';
    if (!map.has(key)) map.set(key, { id: key, name: t.cashierName || 'Sistem', count: 0, masuk: 0, keluar: 0 });
    const row = map.get(key);
    row.count++;
    if (t.direction === 'out') row.keluar += t.amount;
    else row.masuk += t.amount;
  }
  return [...map.values()].sort((a, b) => b.masuk + b.keluar - (a.masuk + a.keluar));
}

export function monthlyCashflow(months = 6) {
  const state = getState();
  const now = new Date();
  const buckets = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    buckets.push({ key, label: MONTHS_ID[d.getMonth()], masuk: 0, keluar: 0 });
  }
  const byKey = Object.fromEntries(buckets.map((b) => [b.key, b]));
  for (const t of state.transactions) {
    const bucket = byKey[monthKey(t.date)];
    if (!bucket) continue;
    if (t.direction === 'out') bucket.keluar += t.amount;
    else bucket.masuk += t.amount;
  }
  return buckets;
}

export function savingsGrowth(months = 6) {
  const state = getState();
  const now = new Date();
  const points = [];
  let cumulative = 0;
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    const monthIn = state.transactions
      .filter((t) => monthKey(t.date) === key && ['simpanan-pokok', 'simpanan-wajib', 'simpanan-sukarela'].includes(t.category))
      .reduce((a, t) => a + t.amount, 0);
    cumulative += monthIn;
    points.push({ key, label: MONTHS_ID[d.getMonth()], value: cumulative });
  }
  return points;
}

/* --------------------------------------------------------------------------
   Pencarian global
   -------------------------------------------------------------------------- */
export function globalSearch(query) {
  const q = String(query || '').trim().toLowerCase();
  if (q.length < 2) return [];
  const state = getState();
  const groups = [];

  const members = state.members
    .filter((m) => [m.name, m.memberNo, m.nik, m.email, m.phone].join(' ').toLowerCase().includes(q))
    .slice(0, 5)
    .map((m) => ({ id: m.id, title: m.name, subtitle: `${m.memberNo} · ${m.status}`, href: `./data-master.html?member=${encodeURIComponent(m.id)}` }));
  if (members.length) groups.push({ label: 'Anggota', icon: 'users', items: members });

  const loans = state.loans
    .filter((l) => [l.loanNo, l.loanType, findMember(state, l.memberId)?.name || ''].join(' ').toLowerCase().includes(q))
    .slice(0, 5)
    .map((l) => ({ id: l.id, title: l.loanNo, subtitle: `${findMember(state, l.memberId)?.name || '-'} · ${l.status}`, href: './pinjaman.html' }));
  if (loans.length) groups.push({ label: 'Pinjaman', icon: 'loan', items: loans });

  const txs = state.transactions
    .filter((t) => [t.txNo, t.type, t.notes, findMember(state, t.memberId)?.name || ''].join(' ').toLowerCase().includes(q))
    .slice(0, 6)
    .map((t) => ({ id: t.id, title: `${t.type} ${formatRupiah(t.amount)}`, subtitle: `${t.txNo} · ${formatDateID(t.date)}`, href: `./laporan.html?q=${encodeURIComponent(t.txNo)}` }));
  if (txs.length) groups.push({ label: 'Transaksi', icon: 'receipt', items: txs });

  const deposits = state.deposits
    .filter((d) => [d.depositNo, findMember(state, d.memberId)?.name || ''].join(' ').toLowerCase().includes(q))
    .slice(0, 4)
    .map((d) => ({ id: d.id, title: d.depositNo, subtitle: `${findMember(state, d.memberId)?.name || '-'} · ${formatRupiah(d.amount)}`, href: './deposito.html' }));
  if (deposits.length) groups.push({ label: 'Deposito', icon: 'wallet', items: deposits });

  return groups;
}

/* --------------------------------------------------------------------------
   Backup / restore
   -------------------------------------------------------------------------- */
export function exportAllData() {
  const state = getState();
  const { accounts, ...rest } = state;
  return {
    exportedAt: new Date().toISOString(),
    app: 'KopKita',
    schemaVersion: state.version,
    accounts: accounts.map(({ passwordHash, ...a }) => a),
    ...rest,
  };
}

export function importAllData(json) {
  try {
    const parsed = typeof json === 'string' ? JSON.parse(json) : json;
    if (!parsed || !Array.isArray(parsed.members) || !parsed.settings) {
      return { ok: false, message: 'Format file tidak valid: harus berisi "members" dan "settings".' };
    }
    const accounts = getState().accounts;
    saveState({
      version: 4,
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
      accounts,
      members: parsed.members,
      loans: Array.isArray(parsed.loans) ? parsed.loans : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      installments: Array.isArray(parsed.installments) ? parsed.installments : [],
      products: Array.isArray(parsed.products) ? parsed.products : buildSeedProducts(),
      deposits: Array.isArray(parsed.deposits) ? parsed.deposits : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      pendingApprovals: Array.isArray(parsed.pendingApprovals) ? parsed.pendingApprovals : [],
      closings: Array.isArray(parsed.closings) ? parsed.closings : [],
      audit: Array.isArray(parsed.audit) ? parsed.audit : [],
      counters: parsed.counters || { member: parsed.members.length, loan: 0, tx: 0 },
    });
    logAudit('import-data', 'Data dipulihkan dari file backup');
    return { ok: true };
  } catch {
    return { ok: false, message: 'File bukan JSON yang valid.' };
  }
}

/* --------------------------------------------------------------------------
   Tema
   -------------------------------------------------------------------------- */
export function getTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || 'light';
  } catch {
    return 'light';
  }
}

export function setTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* abaikan */
  }
  applyTheme(theme);
}

export function applyTheme(theme = getTheme()) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
}

export function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next);
  return next;
}
