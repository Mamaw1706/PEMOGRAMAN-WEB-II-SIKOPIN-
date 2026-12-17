import { createClient } from '@libsql/client';
import { pbkdf2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const pbkdf2Async = promisify(pbkdf2);
const MAX_BODY_BYTES = 10 * 1024 * 1024;
const TABLES = ['members', 'accounts', 'transactions', 'loans', 'installments', 'deposits', 'audit'];

function json(res, status, body) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(status).end(JSON.stringify(body));
}

function database() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken) {
    const error = new Error('TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must be configured.');
    error.status = 503;
    throw error;
  }
  return createClient({ url, authToken });
}

async function initialize(db) {
  await db.batch(
    [
      'CREATE TABLE IF NOT EXISTS snapshot (id INTEGER PRIMARY KEY CHECK (id = 1), state_json TEXT NOT NULL, updated_at TEXT NOT NULL)',
      'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, account_id TEXT NOT NULL, created_at TEXT NOT NULL)',
    ].map((sql) => ({ sql })),
    'write',
  );
}

async function readSnapshot(db) {
  const result = await db.execute('SELECT state_json, updated_at FROM snapshot WHERE id = 1');
  const row = result.rows[0];
  if (!row) return null;
  return { state: JSON.parse(row.state_json), updatedAt: row.updated_at };
}

function validState(state) {
  return Boolean(
    state &&
      Array.isArray(state.members) &&
      Array.isArray(state.accounts) &&
      Array.isArray(state.transactions) &&
      state.settings &&
      state.version === 4,
  );
}

async function ensureBootstrapAdmin(db, state) {
  const existing = await readSnapshot(db);
  if (existing && state.accounts.some((account) => account.role === 'admin' && account.active !== false)) {
    return state;
  }

  const email = String(process.env.BOOTSTRAP_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || '';
  if (!email.includes('@') || password.length < 12) {
    const error = new Error('Set BOOTSTRAP_ADMIN_EMAIL and a BOOTSTRAP_ADMIN_PASSWORD of at least 12 characters.');
    error.status = 503;
    throw error;
  }

  const name = String(process.env.BOOTSTRAP_ADMIN_NAME || 'Administrator').trim() || 'Administrator';
  const salt = randomBytes(16);
  const passwordHash = await pbkdf2Async(password, salt, 150000, 32, 'sha256');
  return {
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

async function putState(db, state) {
  if (!validState(state)) {
    const error = new Error('Struktur state tidak valid.');
    error.status = 400;
    throw error;
  }
  state = await ensureBootstrapAdmin(db, state);
  const updatedAt = new Date().toISOString();
  await db.execute({
    sql: 'INSERT INTO snapshot (id, state_json, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at',
    args: [JSON.stringify(state), updatedAt],
  });
  return updatedAt;
}

async function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [iterationsText, saltHex, expectedHex] = stored.split(':');
  const iterations = Number(iterationsText);
  if (!Number.isSafeInteger(iterations) || iterations < 1 || !/^[a-f\d]+$/i.test(saltHex || '') || !/^[a-f\d]+$/i.test(expectedHex || '')) {
    return false;
  }
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = await pbkdf2Async(String(password), Buffer.from(saltHex, 'hex'), iterations, expected.length, 'sha256');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function publicAccount(account) {
  const { passwordHash, ...safeAccount } = account;
  return safeAccount;
}

function bearerToken(req) {
  const match = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
  return match ? match[1] : null;
}

async function readBody(req) {
  if (req.body !== undefined) {
    if (Buffer.isBuffer(req.body)) {
      try {
        return JSON.parse(req.body.toString('utf8') || '{}');
      } catch {
        const error = new Error('JSON tidak valid.');
        error.status = 400;
        throw error;
      }
    }
    if (typeof req.body !== 'string') return req.body;
    try {
      return JSON.parse(req.body || '{}');
    } catch {
      const error = new Error('JSON tidak valid.');
      error.status = 400;
      throw error;
    }
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error('Request body terlalu besar.');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const error = new Error('JSON tidak valid.');
    error.status = 400;
    throw error;
  }
}

async function handle(req, res, db) {
  const url = new URL(req.url, 'https://localhost');
  const route = url.pathname.replace(/\/+$/, '') || '/';

  if (route === '/api/health' && req.method === 'GET') {
    const snapshot = await readSnapshot(db);
    const counts = Object.fromEntries(TABLES.map((table) => [table, snapshot?.state?.[table]?.length || 0]));
    return json(res, 200, {
      ok: true,
      service: 'kopkita-api',
      version: 4,
      counts,
      snapshotUpdatedAt: snapshot?.updatedAt || null,
    });
  }

  if (route === '/api/state' && req.method === 'GET') {
    const snapshot = await readSnapshot(db);
    if (!snapshot) return json(res, 404, { ok: false, message: 'Snapshot belum ada.' });
    return json(res, 200, { ok: true, ...snapshot });
  }

  if (route === '/api/state' && ['PUT', 'POST'].includes(req.method)) {
    const body = await readBody(req);
    const state = body?.state || body;
    const updatedAt = await putState(db, state);
    return json(res, 200, { ok: true, updatedAt });
  }

  if (route === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req);
    const snapshot = await readSnapshot(db);
    if (!snapshot) return json(res, 503, { ok: false, message: 'Database belum memiliki data.' });
    const email = String(body.email || '').trim().toLowerCase();
    const account = snapshot.state.accounts.find((item) => item.email?.toLowerCase() === email);
    if (!account) return json(res, 401, { ok: false, field: 'email', message: 'Email belum terdaftar pada sistem koperasi.' });
    if (account.active === false) return json(res, 401, { ok: false, field: 'email', message: 'Akun ini dinonaktifkan. Hubungi pengurus.' });
    const isStaff = account.role !== 'anggota';
    if (body.role && ((body.role === 'admin' && !isStaff) || (body.role === 'anggota' && isStaff))) {
      return json(res, 403, { ok: false, field: 'role', message: 'Peran akun tidak sesuai.' });
    }
    if (!(await verifyPassword(body.password || '', account.passwordHash))) {
      return json(res, 401, { ok: false, field: 'password', message: 'Kata sandi salah. Periksa kembali.' });
    }
    if (account.role === 'anggota' && account.memberId) {
      const member = snapshot.state.members.find((item) => item.id === account.memberId);
      if (member && ['pending', 'nonaktif'].includes(member.status)) {
        return json(res, 403, { ok: false, field: 'pending', message: 'Akun anggota belum aktif. Hubungi pengurus.' });
      }
    }
    const token = randomBytes(24).toString('hex');
    await db.execute({
      sql: 'INSERT INTO sessions (token, account_id, created_at) VALUES (?, ?, ?)',
      args: [token, account.id, new Date().toISOString()],
    });
    return json(res, 200, { ok: true, account: publicAccount(account), token });
  }

  if (route === '/api/auth/logout' && req.method === 'POST') {
    const token = bearerToken(req);
    if (token) await db.execute({ sql: 'DELETE FROM sessions WHERE token = ?', args: [token] });
    return json(res, 200, { ok: true });
  }

  if (route === '/api/auth/me' && req.method === 'GET') {
    const token = bearerToken(req);
    if (!token) return json(res, 401, { ok: false, message: 'Token tidak ada.' });
    const session = await db.execute({ sql: 'SELECT account_id FROM sessions WHERE token = ?', args: [token] });
    const accountId = session.rows[0]?.account_id;
    const snapshot = await readSnapshot(db);
    const account = snapshot?.state.accounts.find((item) => item.id === accountId);
    if (!account) return json(res, 401, { ok: false, message: 'Sesi tidak dikenal.' });
    return json(res, 200, { ok: true, account: publicAccount(account) });
  }

  if (route === '/api/members' && req.method === 'GET') {
    const snapshot = await readSnapshot(db);
    const term = (url.searchParams.get('q') || '').trim().toLowerCase();
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 100), 1), 500);
    const members = (snapshot?.state.members || [])
      .filter((member) => !term || [member.name, member.email, member.nik, member.memberNo].some((value) => String(value || '').toLowerCase().includes(term)))
      .slice(0, limit);
    return json(res, 200, { ok: true, count: members.length, members });
  }

  if (route === '/api/transactions' && req.method === 'GET') {
    const snapshot = await readSnapshot(db);
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 50), 1), 500);
    const transactions = [...(snapshot?.state.transactions || [])]
      .sort((a, b) => `${b.date || ''} ${b.time || ''}`.localeCompare(`${a.date || ''} ${a.time || ''}`))
      .slice(0, limit);
    return json(res, 200, { ok: true, count: transactions.length, transactions });
  }

  if (route === '/api/summary' && req.method === 'GET') {
    const snapshot = await readSnapshot(db);
    const state = snapshot?.state;
    const counts = Object.fromEntries(TABLES.map((table) => [table, state?.[table]?.length || 0]));
    const kas = (state?.transactions || []).reduce((total, transaction) => {
      if (transaction.nonCash) return total;
      return total + (transaction.direction === 'out' ? -Number(transaction.amount || 0) : Number(transaction.amount || 0));
    }, 0);
    const totalSimpananAnggota = (state?.members || []).reduce(
      (total, member) => total + Number(member.simpananPokok || 0) + Number(member.simpananWajib || 0) + Number(member.simpananSukarela || 0),
      0,
    );
    const pinjamanByStatus = {};
    for (const loan of state?.loans || []) pinjamanByStatus[loan.status] = (pinjamanByStatus[loan.status] || 0) + 1;
    return json(res, 200, {
      ok: true,
      kas,
      totalSimpananAnggota,
      pinjamanByStatus,
      angsuranTerlambat: (state?.installments || []).filter((item) => !item.paidDate && item.dueDate < new Date().toISOString().slice(0, 10)).length,
      counts,
      snapshotUpdatedAt: snapshot?.updatedAt || null,
    });
  }

  return json(res, 404, { ok: false, message: 'Endpoint tidak dikenal.' });
}

export default async function handler(req, res) {
  let db;
  try {
    db = database();
    await initialize(db);
    await handle(req, res, db);
  } catch (error) {
    if (!res.headersSent) {
      const status = error.status || (error.message?.includes('TURSO_') ? 503 : 500);
      const message = status === 503 || status === 400 || status === 413
        ? error.message
        : 'Terjadi kesalahan pada layanan database.';
      json(res, status, { ok: false, message });
    }
    if (!error.status || error.status >= 500) console.error('[kopkita-turso]', error);
  } finally {
    db?.close();
  }
}
