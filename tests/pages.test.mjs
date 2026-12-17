/* Uji render semua halaman di DOM nyata (jsdom).
   Jalankan: node tests/pages.test.mjs
   Setiap modul halaman dimuat dan dirender seperti di browser; error apa pun
   menggagalkan test. Ini memeriksa markup, selector, dan alur init. */

import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

let passed = 0;
let failed = 0;
const check = (name, cond, extra = '') => {
  if (cond) {
    passed++;
    console.log('PASS  ' + name);
  } else {
    failed++;
    console.log('FAIL  ' + name + (extra ? ' :: ' + extra : ''));
  }
};

const dom = new JSDOM('<!doctype html><html data-theme="light"><body><div id="shellRoot"></div></body></html>', {
  url: 'http://localhost:3000/pages/dashboard.html',
  pretendToBeVisual: true,
});
const { window } = dom;

globalThis.window = window;
globalThis.document = window.document;
globalThis.location = window.location;
try {
  Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true });
} catch {
  /* Node 24 punya navigator read-only; abaikan */
}
globalThis.localStorage = {
  _s: new Map(),
  getItem(k) { return this._s.has(k) ? this._s.get(k) : null; },
  setItem(k, v) { this._s.set(k, String(v)); },
  removeItem(k) { this._s.delete(k); },
};
globalThis.HTMLElement = window.HTMLElement;
globalThis.Element = window.Element;
globalThis.Node = window.Node;
globalThis.Event = window.Event;
globalThis.CustomEvent = window.CustomEvent;
globalThis.HTMLCanvasElement = window.HTMLCanvasElement;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
globalThis.ResizeObserver = window.ResizeObserver;
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
window.scrollTo = () => {};
window.print = () => {};
window.prompt = () => '12';
window.open = () => null;
window.confirm = () => true;

const capturedErrors = [];
window.addEventListener('error', (e) => capturedErrors.push(String(e.message)));

const data = await import('../assets/js/data.js');
await data.initStore();
data.getState().accounts.push({
  id: 'acc-admin',
  role: 'admin',
  name: 'Admin Test',
  email: 'login-test@example.test',
  phone: '',
  memberId: null,
  title: 'Admin',
  initials: 'AT',
  active: true,
  passwordHash: await data.hashPassword('Test-only-password'),
});
data.saveState(data.getState());
data.setSession({ id: 'acc-admin', role: 'admin', name: 'Admin Test', email: 'login-test@example.test', memberId: null, initials: 'AT', title: 'Admin' });

const pages = [
  ['dashboard', 'Dashboard'],
  ['data-master', 'Data Master Anggota'],
  ['simpanan', 'Simpanan'],
  ['pinjaman', 'Pinjaman'],
  ['laporan', 'Laporan & Kas'],
  ['pengaturan', 'Pengaturan Sistem'],
  ['portal-anggota', 'Portal Anggota'],
  ['akuntansi', 'Akuntansi'],
  ['deposito', 'Deposito'],
  ['pengguna', 'Pengguna & Role'],
];

for (const [page, label] of pages) {
  const before = capturedErrors.length;
  try {
    const main = document.getElementById('mainContent');
    await import(`../assets/js/pages/${page}.js?render=1`);
    await new Promise((r) => setTimeout(r, 120));
    const content = document.getElementById('mainContent')?.innerHTML || '';
    check(`${label}: render tanpa error`, capturedErrors.length === before, capturedErrors.slice(before).join(' | '));
    check(`${label}: konten ter-render`, content.length > 400, `len=${content.length}`);
  } catch (e) {
    check(`${label}: render tanpa exception`, false, e.message);
  }
}

/* Uji interaksi kunci di Data Master: modal detail terbuka */
document.getElementById('shellRoot').innerHTML = '';
await import('../assets/js/pages/data-master.js?render=2');
await new Promise((r) => setTimeout(r, 120));
const detailBtn = document.querySelector('[data-detail]');
check('data-master: tombol detail ada', !!detailBtn);
detailBtn?.click();
await new Promise((r) => setTimeout(r, 60));
check('data-master: modal detail terbuka', document.getElementById('memberModal')?.classList.contains('modal--open'));
check('data-master: form edit ter-render', !!document.getElementById('editMemberForm'));

/* Uji interaksi Pinjaman: buka jadwal angsuran */
document.getElementById('shellRoot').innerHTML = '';
data.advanceLoan(data.getState().loans.find((l) => l.status === data.LOAN_STATUS.APPROVED)?.id || 'loan-1');
await import('../assets/js/pages/pinjaman.js?render=2');
await new Promise((r) => setTimeout(r, 120));
const schedBtn = document.querySelector('[data-schedule]');
check('pinjaman: tombol kelola angsuran ada', !!schedBtn);
schedBtn?.click();
await new Promise((r) => setTimeout(r, 60));
check('pinjaman: modal jadwal terbuka', document.getElementById('scheduleModal')?.classList.contains('modal--open'));
check('pinjaman: baris angsuran tampil', (document.querySelectorAll('#scheduleBody tbody tr').length || 0) > 0);

/* Uji validasi login (form index.html)
   index.html dimuat sebagai dokumen jsdom terpisah lalu app.js dijalankan. */
const loginHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const loginDom = new JSDOM(loginHtml, { url: 'http://localhost:3000/', pretendToBeVisual: true });
const L = loginDom.window;
globalThis.window = L;
globalThis.document = L.document;
globalThis.location = L.location;
globalThis.HTMLElement = L.HTMLElement;
globalThis.Element = L.Element;
globalThis.Node = L.Node;
globalThis.Event = L.Event;
L.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
L.ResizeObserver = window.ResizeObserver;
globalThis.ResizeObserver = L.ResizeObserver;

await import('../assets/js/app.js?login=1');
await new Promise((r) => setTimeout(r, 150));

const submitLogin = (email, password) => {
  L.document.getElementById('loginEmail').value = email;
  L.document.getElementById('loginPassword').value = password;
  const ev = new L.Event('submit', { bubbles: true, cancelable: true });
  L.document.getElementById('loginForm').dispatchEvent(ev);
};

submitLogin('', '');
await new Promise((r) => setTimeout(r, 30));
check('login: email kosong menampilkan error', (L.document.getElementById('loginEmailError').textContent || '').length > 0);
check('login: password kosong menampilkan error', (L.document.getElementById('loginPasswordError').textContent || '').length > 0);
check('login: aria-invalid dipasang', L.document.getElementById('loginEmail').getAttribute('aria-invalid') === 'true');

submitLogin('bukan-email', 'x');
await new Promise((r) => setTimeout(r, 30));
check('login: format email salah ditolak', /Format email/.test(L.document.getElementById('loginEmailError').textContent));

submitLogin('login-test@example.test', 'password-salah');
await new Promise((r) => setTimeout(r, 300));
check('login: kata sandi salah ditolak', /salah/i.test(L.document.getElementById('loginPasswordError').textContent), L.document.getElementById('loginPasswordError').textContent);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
