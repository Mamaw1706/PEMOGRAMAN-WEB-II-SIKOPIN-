/* ==========================================================================
   KopKita - Bootstrap halaman login & registrasi (index.html)
   ========================================================================== */

import {
  getSummary,
  getSession,
  authenticate,
  setSession,
  addMember,
  MEMBER_STATUS,
  ACCOUNT_ROLE,
} from './data.js';

import { $, $$, toast, setupTabs } from './ui.js';
import { mountPage } from './runner.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^0[1-9]\d{7,13}$/;

function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const error = document.getElementById(errorId);
  if (error) error.textContent = message || '';
  if (input) {
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
  return !message;
}

function setText(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = value;
}

function showFormError(elId, message) {
  const box = document.getElementById(elId);
  if (!box) return;
  box.hidden = !message;
  if (message) {
    const slot = box.querySelector('[data-error-text]');
    if (slot) slot.textContent = message;
    else box.textContent = message;
  }
}

function showFormSuccess(elId, message) {
  const box = document.getElementById(elId);
  if (!box) return;
  box.hidden = !message;
  if (message) {
    const slot = box.querySelector('[data-success-text]');
    if (slot) slot.textContent = message;
    else box.textContent = message;
  }
}

function setupPasswordToggles() {
  $$('[data-toggle-pw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.getAttribute('data-toggle-pw'));
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      btn.setAttribute('aria-pressed', String(show));
    });
  });
}

function passwordScore(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

function renderPwMeter(meterId, pw) {
  const meter = document.getElementById(meterId);
  if (!meter) return;
  const score = passwordScore(pw);
  const cls = score <= 1 ? 'pw-meter__bar--on-weak' : score <= 3 ? 'pw-meter__bar--on-fair' : 'pw-meter__bar--on-good';
  Array.from(meter.children).forEach((bar, i) => {
    bar.className = 'pw-meter__bar' + (i < score ? ' ' + cls : '');
  });
}

function redirectAfterLogin(session) {
  const next = new URLSearchParams(location.search).get('next');
  if (session.role === ACCOUNT_ROLE.ADMIN) {
    window.location.href = next ? `pages/${next}` : 'pages/dashboard.html';
  } else {
    window.location.href = 'pages/portal-anggota.html';
  }
}

async function renderLogin() {
  setupPasswordToggles();

  const summary = getSummary();
  setText('heroStatTotal', String(summary.totalMembers));
  setText('heroStatActive', String(summary.activeCount));
  setText('heroStatPending', String(summary.pendingCount));
  setText('year', String(new Date().getFullYear()));

  const existing = getSession();
  if (existing && !document.getElementById('continueSessionLink')) {
    const target = existing.role === ACCOUNT_ROLE.ADMIN ? 'pages/dashboard.html' : 'pages/portal-anggota.html';
    const link = document.createElement('a');
    link.id = 'continueSessionLink';
    link.href = target;
    link.className = 'btn btn--secondary btn--sm btn--block';
    link.style.marginBottom = '12px';
    link.textContent = `Lanjutkan sebagai ${existing.name}`;
    document.getElementById('loginForm')?.prepend(link);
  }

  setupTabs('[data-tab]', '[data-panel]');

  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    showFormError('loginFormError', '');

    const email = $('#loginEmail').value.trim();
    const password = $('#loginPassword').value;
    let ok = true;
    ok = setFieldError('loginEmail', 'loginEmailError', !email ? 'Email wajib diisi.' : !EMAIL_RE.test(email) ? 'Format email tidak valid.' : '') && ok;
    ok = setFieldError('loginPassword', 'loginPasswordError', !password ? 'Kata sandi wajib diisi.' : '') && ok;
    if (!ok) {
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const btn = $('#loginSubmitBtn');
    btn.disabled = true;
    btn.textContent = 'Memeriksa...';
    const res = await authenticate({ email, password });
    btn.disabled = false;
    btn.textContent = 'Masuk';

    if (!res.ok) {
      if (res.field === 'email') setFieldError('loginEmail', 'loginEmailError', res.message);
      else if (res.field === 'password') setFieldError('loginPassword', 'loginPasswordError', res.message);
      else showFormError('loginFormError', res.message);
      return;
    }

    setSession(res.account);
    toast(`Selamat datang, ${res.account.name}.`);
    setTimeout(() => redirectAfterLogin(getSession()), 300);
  });

  ['loginEmail', 'loginPassword'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', () => {
      setFieldError(id, id + 'Error', '');
      showFormError('loginFormError', '');
    });
  });

  const regPw = $('#regPassword');
  regPw?.addEventListener('input', () => renderPwMeter('regPwMeter', regPw.value));

  document.getElementById('registerForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    showFormSuccess('registerSuccess', '');

    const name = $('#regName').value.trim();
    const nik = $('#regNik').value.trim();
    const phone = $('#regPhone').value.trim();
    const email = $('#regEmail').value.trim();
    const pw = $('#regPassword').value;
    const pw2 = $('#regPassword2').value;
    const agree = $('#regAgree').checked;

    let ok = true;
    ok = setFieldError('regName', 'regNameError', name.length < 3 ? 'Nama minimal 3 karakter.' : '') && ok;
    ok = setFieldError('regNik', 'regNikError', !/^\d{16}$/.test(nik) ? 'NIK harus tepat 16 digit angka.' : '') && ok;
    ok = setFieldError('regPhone', 'regPhoneError', !PHONE_RE.test(phone.replace(/[-\s]/g, '')) ? 'Nomor harus diawali 0, 9-14 digit.' : '') && ok;
    ok = setFieldError('regEmail', 'regEmailError', !EMAIL_RE.test(email) ? 'Format email tidak valid.' : '') && ok;
    ok = setFieldError('regPassword', 'regPasswordError', pw.length < 8 ? 'Kata sandi minimal 8 karakter.' : '') && ok;
    ok = setFieldError('regPassword2', 'regPassword2Error', pw !== pw2 ? 'Konfirmasi kata sandi tidak sama.' : '') && ok;

    const agreeErr = $('#regAgreeError');
    if (agreeErr) agreeErr.textContent = agree ? '' : 'Anda harus menyetujui ketentuan keanggotaan.';
    if (!agree) ok = false;

    if (!ok) {
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const res = addMember({ name, nik, phone, email, category: $('#regCategory').value }, { status: MEMBER_STATUS.PENDING });
    if (!res.ok) {
      if (res.errors?.nik) setFieldError('regNik', 'regNikError', res.errors.nik);
      if (res.errors?.email) setFieldError('regEmail', 'regEmailError', res.errors.email);
      if (res.errors?.phone) setFieldError('regPhone', 'regPhoneError', res.errors.phone);
      if (res.errors?.name) setFieldError('regName', 'regNameError', res.errors.name);
      return;
    }

    document.getElementById('registerForm').reset();
    renderPwMeter('regPwMeter', '');
    showFormSuccess('registerSuccess', `Pendaftaran ${res.member.name} diterima (${res.member.memberNo}). Tunggu verifikasi pengurus sebelum bisa masuk.`);
    toast('Pendaftaran berhasil dikirim. Menunggu verifikasi pengurus.');
    setText('heroStatTotal', String(getSummary().totalMembers));
    setText('heroStatPending', String(getSummary().pendingCount));
  });
}

mountPage({ noShell: true, render: renderLogin });
