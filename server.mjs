#!/usr/bin/env node
/*
 * KopKita — API server lokal + database SQLite + penyaji berkas statis.
 * Murni modul bawaan Node 22.5+/24 (node:http, node:crypto, node:sqlite) — nol dependensi.
 *
 *   npm run server                 →  http://localhost:5174
 *   PORT=3000 npm run server
 *
 * API:
 *   GET  /api/health                 status server + jumlah baris tiap tabel
 *   GET  /api/state                  snapshot state lengkap (dipakai klien saat boot)
 *   PUT  /api/state                  simpan snapshot + cermin ke tabel relasional
 *   POST /api/auth/login             verifikasi kredensial (PBKDF2, format sama dengan klien)
 *   POST /api/auth/logout            hapus sesi token
 *   GET  /api/auth/me                info akun dari header Authorization: Bearer <token>
 *   GET  /api/members?q=&limit=      daftar anggota (dari tabel DB, tanpa raw JSON)
 *   GET  /api/transactions?limit=    mutasi terbaru (dari tabel DB)
 *   GET  /api/summary                ringkasan operasional (dihitung via SQL dari DB)
 *
 * Static: menayangkan proyek (index.html, pages/, assets/) sehingga PWA service
 * worker dan sinkronisasi API berjalan dari origin yang sama.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const PORT = Number(process.env.PORT || 5174);
const ROOT = path.resolve(import.meta.dirname);
const DB_PATH = path.join(ROOT, 'data', 'kopkita.db');
const MAX_BODY = 10 * 1024 * 1024;

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);

/* ---------------------------------------------------------------------------
   Skema database
   --------------------------------------------------------------------------- */
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS snapshot (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  state_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY, member_no TEXT, name TEXT, nik TEXT, email TEXT, phone TEXT,
  join_date TEXT, status TEXT, category TEXT,
  simpanan_pokok REAL, simpanan_wajib REAL, simpanan_sukarela REAL, plafon_maksimal REAL,
  raw TEXT
);
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY, role TEXT, name TEXT, email TEXT UNIQUE, phone TEXT,
  member_id TEXT, title TEXT, initials TEXT, active INTEGER, created_at TEXT,
  password_hash TEXT, raw TEXT
);
CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY, tx_no TEXT, date TEXT, time TEXT, member_id TEXT,
  category TEXT, type TEXT, amount REAL, direction TEXT, channel TEXT,
  notes TEXT, status TEXT, cashier_id TEXT, non_cash INTEGER DEFAULT 0, raw TEXT
);
CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions (date);
CREATE INDEX IF NOT EXISTS idx_tx_member ON transactions (member_id);
CREATE TABLE IF NOT EXISTS loans (
  id TEXT PRIMARY KEY, loan_no TEXT, member_id TEXT, amount REAL, tenor INTEGER,
  interest_monthly REAL, loan_type TEXT, purpose TEXT, status TEXT,
  created_at TEXT, approved_at TEXT, disbursed_at TEXT, closed_at TEXT,
  product_id TEXT, raw TEXT
);
CREATE TABLE IF NOT EXISTS installments (
  id TEXT PRIMARY KEY, loan_id TEXT, member_id TEXT, seq INTEGER, due_date TEXT,
  principal REAL, interest REAL, penalty REAL, amount_due REAL, paid_amount REAL,
  paid_date TEXT, status TEXT, tx_id TEXT, raw TEXT
);
CREATE TABLE IF NOT EXISTS deposits (
  id TEXT PRIMARY KEY, deposit_no TEXT, member_id TEXT, product_id TEXT, amount REAL,
  interest_monthly REAL, tenor INTEGER, start_date TEXT, maturity_date TEXT,
  status TEXT, created_at TEXT, raw TEXT
);
CREATE TABLE IF NOT EXISTS audit (
  id TEXT PRIMARY KEY, at TEXT, actor TEXT, role TEXT, action TEXT, detail TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, account_id TEXT NOT NULL, created_at TEXT NOT NULL
);
`);

/* ---------------------------------------------------------------------------
   Baca/tulis state + cermin relasional
   --------------------------------------------------------------------------- */
function readSnapshot() {
  const row = db.prepare('SELECT state_json, updated_at FROM snapshot WHERE id = 1').get();
  if (!row) return null;
  try {
    return { state: JSON.parse(row.state_json), updatedAt: row.updated_at };
  } catch {
    return null;
  }
}

function validState(state) {
  return !!state && Array.isArray(state.members) && state.settings && state.version === 4;
}

const MIRROR_TABLES = ['members', 'accounts', 'transactions', 'loans', 'installments', 'deposits', 'audit'];

function mirrorState(state) {
  db.exec('BEGIN');
  try {
    for (const t of MIRROR_TABLES) db.exec(`DELETE FROM ${t}`);
    const now = new Date().toISOString();

    const insMember = db.prepare(
      'INSERT INTO members VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
    );
    for (const m of state.members) {
      insMember.run(
        m.id, m.memberNo, m.name, m.nik, m.email, m.phone, m.joinDate, m.status, m.category,
        m.simpananPokok ?? 0, m.simpananWajib ?? 0, m.simpananSukarela ?? 0, m.plafonMaksimal ?? 0,
        JSON.stringify(m)
      );
    }

    const insAccount = db.prepare('INSERT INTO accounts VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
    for (const a of state.accounts) {
      insAccount.run(
        a.id, a.role, a.name, a.email, a.phone, a.memberId, a.title, a.initials,
        a.active === false ? 0 : 1, a.createdAt, a.passwordHash, JSON.stringify(a)
      );
    }

    const insTx = db.prepare('INSERT INTO transactions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    for (const t of state.transactions) {
      insTx.run(
        t.id, t.txNo, t.date, t.time, t.memberId, t.category, t.type, t.amount, t.direction,
        t.channel, t.notes, t.status, t.cashierId, t.nonCash ? 1 : 0, JSON.stringify(t)
      );
    }

    const insLoan = db.prepare('INSERT INTO loans VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    for (const l of state.loans) {
      insLoan.run(
        l.id, l.loanNo, l.memberId, l.amount, l.tenor, l.interestMonthly, l.loanType, l.purpose,
        l.status, l.createdAt, l.approvedAt ?? null, l.disbursedAt ?? null, l.closedAt ?? null,
        l.productId ?? null, JSON.stringify(l)
      );
    }

    const insInst = db.prepare('INSERT INTO installments VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    for (const i of state.installments) {
      insInst.run(
        i.id, i.loanId, i.memberId, i.seq, i.dueDate, i.principal, i.interest, i.penalty,
        i.amountDue, i.paidAmount ?? 0, i.paidDate ?? null, i.status, i.txId ?? null, JSON.stringify(i)
      );
    }

    const insDep = db.prepare('INSERT INTO deposits VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
    for (const d of state.deposits) {
      insDep.run(
        d.id, d.depositNo, d.memberId, d.productId, d.amount, d.interestMonthly, d.tenor,
        d.startDate, d.maturityDate, d.status, d.createdAt, JSON.stringify(d)
      );
    }

    const insAud = db.prepare('INSERT INTO audit VALUES (?,?,?,?,?,?)');
    for (const a of state.audit) {
      insAud.run(a.id, a.at, a.actor, a.role, a.action, a.detail);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function putState(state) {
  if (!validState(state)) {
    const e = new Error('Struktur state tidak valid (butuh members[], settings, version 4)');
    e.status = 400;
    throw e;
  }
  const hasAdmin = state.accounts.some((account) => account.role === 'admin' && account.active !== false);
  if (!hasAdmin) {
    const email = String(process.env.BOOTSTRAP_ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || '';
    if (!email.includes('@') || password.length < 12) {
      const e = new Error('Set BOOTSTRAP_ADMIN_EMAIL and a BOOTSTRAP_ADMIN_PASSWORD of at least 12 characters.');
      e.status = 503;
      throw e;
    }
    const name = String(process.env.BOOTSTRAP_ADMIN_NAME || 'Administrator').trim() || 'Administrator';
    const salt = crypto.randomBytes(16);
    const passwordHash = crypto.pbkdf2Sync(password, salt, 150000, 32, 'sha256');
    state = {
      ...state,
      accounts: [{
        id: 'acc-bootstrap-admin',
        role: 'admin',
        name,
        email,
        phone: '',
        memberId: null,
        title: 'Administrator',
        initials: name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
        active: true,
        createdAt: new Date().toISOString().slice(0, 10),
        passwordHash: `150000:${salt.toString('hex')}:${passwordHash.toString('hex')}`,
      }],
    };
  }
  const now = new Date().toISOString();
  mirrorState(state);
  db.prepare(
    'INSERT INTO snapshot (id, state_json, updated_at) VALUES (1, ?, ?) ' +
    'ON CONFLICT (id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at'
  ).run(JSON.stringify(state), now);
  return { updatedAt: now };
}

function tableCounts() {
  const counts = {};
  for (const t of MIRROR_TABLES) {
    counts[t] = db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
  }
  counts.sessions = db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n;
  return counts;
}

/* ---------------------------------------------------------------------------
   Autentikasi (PBKDF2 — format identik dengan klien: iter:saltHex:hashHex)
   --------------------------------------------------------------------------- */
const PBKDF2_ITERATIONS = 150000;

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const [iterStr, saltHex, expected] = stored.split(':');
  if (!saltHex || !expected) return false;
  const actual = crypto
    .pbkdf2Sync(String(password), Buffer.from(saltHex, 'hex'), Number(iterStr) || PBKDF2_ITERATIONS, 32, 'sha256')
    .toString('hex');
  const a = Buffer.from(actual, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function publicAccount(acc) {
  const { passwordHash, raw, ...rest } = acc;
  return rest;
}

function handleLogin(body) {
  const snap = readSnapshot();
  if (!snap) {
    const e = new Error('Database masih kosong — buka aplikasi via http://localhost:' + PORT + ' agar klien mengirim state awal.');
    e.status = 503;
    throw e;
  }
  const state = snap.state;
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  const role = body?.role || null;
  const acc = state.accounts.find((a) => a.email.toLowerCase() === email);
  if (!acc) return { status: 401, body: { ok: false, field: 'email', message: 'Email belum terdaftar pada sistem koperasi.' } };
  if (acc.active === false) return { status: 401, body: { ok: false, field: 'email', message: 'Akun ini dinonaktifkan. Hubungi pengurus.' } };
  const isStaff = acc.role !== 'anggota';
  if (role && ((role === 'admin' && !isStaff) || (role === 'anggota' && isStaff))) {
    return {
      status: 403,
      body: {
        ok: false,
        field: 'role',
        message: role === 'admin' ? 'Akun ini bukan akun pengurus/staf.' : 'Akun ini bukan akun anggota.',
      },
    };
  }
  if (!verifyPassword(password, acc.passwordHash)) {
    return { status: 401, body: { ok: false, field: 'password', message: 'Kata sandi salah. Periksa kembali.' } };
  }
  if (acc.role === 'anggota' && acc.memberId) {
    const member = state.members.find((m) => m.id === acc.memberId);
    if (member && member.status === 'pending') {
      return { status: 403, body: { ok: false, field: 'pending', message: 'Akun masih menunggu verifikasi pengurus.' } };
    }
    if (member && member.status === 'nonaktif') {
      return { status: 403, body: { ok: false, field: 'inactive', message: 'Akun anggota sudah dinonaktifkan.' } };
    }
  }
  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO sessions (token, account_id, created_at) VALUES (?,?,?)').run(token, acc.id, new Date().toISOString());
  return { status: 200, body: { ok: true, account: publicAccount(acc), token } };
}

function bearerToken(req) {
  const h = req.headers['authorization'] || '';
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1] : null;
}

/* ---------------------------------------------------------------------------
   HTTP helpers
   --------------------------------------------------------------------------- */
function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('Body terlalu besar'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

function serveStatic(req, res, urlPath) {
  let safe = path.normalize(decodeURIComponent(urlPath)).replace(/\\/g, '/');
  if (safe === '/' || safe === '') safe = '/index.html';
  if (safe.startsWith('..')) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  let filePath = path.join(ROOT, safe);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    filePath = path.join(ROOT, '404.html');
    if (!fs.existsSync(filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    fs.createReadStream(filePath).pipe(res);
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': ext === '.html' || ext === '.webmanifest' ? 'no-store' : 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(filePath).pipe(res);
}

/* ---------------------------------------------------------------------------
   Ringkasan operasional via SQL
   --------------------------------------------------------------------------- */
function apiSummary() {
  const snap = readSnapshot();
  const kasRow = db
    .prepare(
      "SELECT COALESCE(SUM(CASE WHEN direction = 'out' THEN -amount ELSE amount END), 0) AS kas " +
        'FROM transactions WHERE non_cash = 0'
    )
    .get();
  const simpanan = db
    .prepare('SELECT COALESCE(SUM(simpanan_pokok + simpanan_wajib + simpanan_sukarela), 0) AS total FROM members')
    .get();
  const byStatus = {};
  for (const row of db.prepare('SELECT status, COUNT(*) AS n FROM loans GROUP BY status').all()) {
    byStatus[row.status] = row.n;
  }
  const npl = db
    .prepare(
      "SELECT COUNT(*) AS n FROM installments WHERE paid_date IS NULL AND due_date < date('now')"
    )
    .get().n;
  return {
    ok: true,
    kas: kasRow.kas,
    totalSimpananAnggota: simpanan.total,
    pinjamanByStatus: byStatus,
    angsuranTerlambat: npl,
    counts: tableCounts(),
    snapshotUpdatedAt: snap ? snap.updatedAt : null,
  };
}

/* ---------------------------------------------------------------------------
   Router
   --------------------------------------------------------------------------- */
async function handleApi(req, res) {
  const u = new URL(req.url, 'http://localhost');
  const p = u.pathname.replace(/\/+$/, '') || '/';
  const q = u.searchParams;

  if (p === '/api/health') {
    return sendJSON(res, 200, {
      ok: true,
      service: 'kopkita-api',
      version: 4,
      port: PORT,
      db: path.relative(ROOT, DB_PATH),
      counts: tableCounts(),
      snapshotUpdatedAt: readSnapshot()?.updatedAt ?? null,
    });
  }

  if (p === '/api/state' && req.method === 'GET') {
    const snap = readSnapshot();
    if (!snap) return sendJSON(res, 404, { ok: false, message: 'Snapshot belum ada.' });
    return sendJSON(res, 200, { ok: true, state: snap.state, updatedAt: snap.updatedAt });
  }

  if (p === '/api/state' && (req.method === 'PUT' || req.method === 'POST')) {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw);
      const state = body && body.state ? body.state : body;
      const { updatedAt } = putState(state);
      return sendJSON(res, 200, { ok: true, updatedAt, counts: tableCounts() });
    } catch (err) {
      if (err.status) return sendJSON(res, err.status, { ok: false, message: err.message });
      return sendJSON(res, 400, { ok: false, message: 'JSON tidak valid: ' + err.message });
    }
  }

  if (p === '/api/auth/login' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const r = handleLogin(body);
      return sendJSON(res, r.status, r.body);
    } catch (err) {
      if (err.status) return sendJSON(res, err.status, { ok: false, message: err.message });
      return sendJSON(res, 500, { ok: false, message: err.message });
    }
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    const token = bearerToken(req);
    if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return sendJSON(res, 200, { ok: true });
  }

  if (p === '/api/auth/me' && req.method === 'GET') {
    const token = bearerToken(req);
    if (!token) return sendJSON(res, 401, { ok: false, message: 'Token tidak ada.' });
    const sess = db.prepare('SELECT account_id FROM sessions WHERE token = ?').get(token);
    if (!sess) return sendJSON(res, 401, { ok: false, message: 'Sesi tidak dikenal.' });
    const acc = db.prepare('SELECT * FROM accounts WHERE id = ?').get(sess.account_id);
    if (!acc) return sendJSON(res, 401, { ok: false, message: 'Akun sudah dihapus.' });
    return sendJSON(res, 200, { ok: true, account: publicAccount(acc) });
  }

  if (p === '/api/members' && req.method === 'GET') {
    const limit = Math.min(Number(q.get('limit') || 100), 500);
    const term = (q.get('q') || '').trim().toLowerCase();
    let rows;
    if (term) {
      rows = db
        .prepare(
          'SELECT * FROM members WHERE lower(name) LIKE ? OR lower(email) LIKE ? OR nik LIKE ? OR member_no LIKE ? ORDER BY name LIMIT ?'
        )
        .all(`%${term}%`, `%${term}%`, `%${term}%`, `%${term}%`, limit);
    } else {
      rows = db.prepare('SELECT * FROM members ORDER BY member_no LIMIT ?').all(limit);
    }
    rows.forEach((r) => delete r.raw);
    return sendJSON(res, 200, { ok: true, count: rows.length, members: rows });
  }

  if (p === '/api/transactions' && req.method === 'GET') {
    const limit = Math.min(Number(q.get('limit') || 50), 500);
    const rows = db.prepare('SELECT * FROM transactions ORDER BY date DESC, time DESC LIMIT ?').all(limit);
    rows.forEach((r) => delete r.raw);
    return sendJSON(res, 200, { ok: true, count: rows.length, transactions: rows });
  }

  if (p === '/api/summary' && req.method === 'GET') {
    return sendJSON(res, 200, apiSummary());
  }

  sendJSON(res, 404, { ok: false, message: 'Endpoint tidak dikenal: ' + req.method + ' ' + p });
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    if (u.pathname.startsWith('/api/')) {
      await handleApi(req, res);
    } else {
      serveStatic(req, res, u.pathname);
    }
  } catch (err) {
    try {
      sendJSON(res, 500, { ok: false, message: err.message });
    } catch {
      /* response sudah terkirim */
    }
    console.error('[kopkita-api]', err);
  }
});

server.listen(PORT, () => {
  const snap = readSnapshot();
  console.log('');
  console.log('  KopKita API + SQLite siap');
  console.log('  Lokal    :  http://localhost:' + PORT);
  console.log('  Database :  ' + DB_PATH);
  console.log('  Snapshot :  ' + (snap ? 'ada (tersimpan ' + snap.updatedAt + ')' : 'belum ada — akan terisi saat klien pertama tersinkron'));
  console.log('');
});
