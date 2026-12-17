import assert from 'node:assert/strict';
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import handler from '../api/[...path].mjs';

const originalUrl = process.env.TURSO_DATABASE_URL;
const originalToken = process.env.TURSO_AUTH_TOKEN;
const originalAdminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
const originalAdminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
const originalAdminName = process.env.BOOTSTRAP_ADMIN_NAME;
const tempDir = await mkdtemp(join(tmpdir(), 'kopkita-api-'));
const dbPath = resolve(tempDir, 'test.db').replace(/\\/g, '/');

function response() {
  return {
    headers: {},
    headersSent: false,
    statusCode: 200,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    end(body) {
      this.body = body;
      this.headersSent = true;
      return this;
    },
  };
}

async function request(method, url, body, headers = {}) {
  const res = response();
  await handler({ method, url, body, headers }, res);
  return { status: res.statusCode, body: JSON.parse(res.body) };
}

try {
  delete process.env.TURSO_DATABASE_URL;
  delete process.env.TURSO_AUTH_TOKEN;
  delete process.env.BOOTSTRAP_ADMIN_EMAIL;
  delete process.env.BOOTSTRAP_ADMIN_PASSWORD;
  delete process.env.BOOTSTRAP_ADMIN_NAME;
  const originalConsoleError = console.error;
  console.error = () => {};
  const missingConfig = await request('GET', '/api/health');
  console.error = originalConsoleError;
  assert.equal(missingConfig.status, 503);
  assert.match(missingConfig.body.message, /TURSO_DATABASE_URL/);

  process.env.TURSO_DATABASE_URL = `file:${dbPath}`;
  process.env.TURSO_AUTH_TOKEN = 'local-test-token';
  const emptyState = await request('GET', '/api/state');
  assert.equal(emptyState.status, 404);

  const password = 'Test-only-password';
  const salt = randomBytes(16).toString('hex');
  const passwordHash = `150000:${salt}:${pbkdf2Sync(password, Buffer.from(salt, 'hex'), 150000, 32, 'sha256').toString('hex')}`;
  const state = {
    version: 4,
    settings: {},
    members: [{ id: 'member-1', name: 'Test Member', email: 'member@example.test', status: 'Aktif' }],
    accounts: [{
      id: 'account-1',
      role: 'admin',
      name: 'Test Admin',
      email: 'admin@example.test',
      active: true,
      passwordHash,
    }],
    transactions: [],
    loans: [],
    installments: [],
    deposits: [],
    audit: [],
  };

  const invalidState = await request('PUT', '/api/state', { state: { version: 4 } });
  assert.equal(invalidState.status, 400);

  console.error = () => {};
  const missingBootstrap = await request('PUT', '/api/state', { state });
  console.error = originalConsoleError;
  assert.equal(missingBootstrap.status, 503);
  process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@example.test';
  process.env.BOOTSTRAP_ADMIN_PASSWORD = 'Test-only-password';
  process.env.BOOTSTRAP_ADMIN_NAME = 'Test Admin';

  const saved = await request('PUT', '/api/state', { state });
  assert.equal(saved.status, 200);

  const loaded = await request('GET', '/api/state');
  assert.equal(loaded.status, 200);
  assert.equal(loaded.body.state.accounts.length, 1);
  assert.equal(loaded.body.state.accounts[0].email, 'admin@example.test');
  assert.notEqual(loaded.body.state.accounts[0].passwordHash, passwordHash);

  const wrongPassword = await request('POST', '/api/auth/login', { email: 'admin@example.test', password: 'wrong' });
  assert.equal(wrongPassword.status, 401);

  const login = await request('POST', '/api/auth/login', { email: 'admin@example.test', password });
  assert.equal(login.status, 200);
  assert.equal(login.body.account.passwordHash, undefined);
  assert.ok(login.body.token);

  const session = await request('GET', '/api/auth/me', undefined, { authorization: `Bearer ${login.body.token}` });
  assert.equal(session.status, 200);
  assert.equal(session.body.account.id, 'acc-bootstrap-admin');

  const logout = await request('POST', '/api/auth/logout', {}, { authorization: `Bearer ${login.body.token}` });
  assert.equal(logout.status, 200);
  const expiredSession = await request('GET', '/api/auth/me', undefined, { authorization: `Bearer ${login.body.token}` });
  assert.equal(expiredSession.status, 401);

  console.log('PASS  Turso API: env bootstrap, SQLite persistence, login, and session lifecycle');
} finally {
  if (originalUrl === undefined) delete process.env.TURSO_DATABASE_URL;
  else process.env.TURSO_DATABASE_URL = originalUrl;
  if (originalToken === undefined) delete process.env.TURSO_AUTH_TOKEN;
  else process.env.TURSO_AUTH_TOKEN = originalToken;
  if (originalAdminEmail === undefined) delete process.env.BOOTSTRAP_ADMIN_EMAIL;
  else process.env.BOOTSTRAP_ADMIN_EMAIL = originalAdminEmail;
  if (originalAdminPassword === undefined) delete process.env.BOOTSTRAP_ADMIN_PASSWORD;
  else process.env.BOOTSTRAP_ADMIN_PASSWORD = originalAdminPassword;
  if (originalAdminName === undefined) delete process.env.BOOTSTRAP_ADMIN_NAME;
  else process.env.BOOTSTRAP_ADMIN_NAME = originalAdminName;
  await rm(tempDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
