#!/usr/bin/env python3
"""Sambungkan data.js ke backend lokal (server.mjs) + daftarkan skrip npm.

Patch yang dilakukan (semuanya idempoten — aman dijalankan ulang):
  1. Tambah helper sinkronisasi (probeServer/pullRemoteState/scheduleServerPush)
     tepat sebelum `export function saveState`.
  2. saveState() memanggil scheduleServerPush(state) (debounce 600ms, hanya saat online).
  3. initStore() mencoba hydrate dari server dulu, jatuh ke localStorage/seed.
  4. authenticate() mencoba verifikasi via server dulu, jatuh ke verifikasi lokal.
  5. package.json: tambah skrip "server": "node server.mjs".
  6. README.md: tambah seksi "Mode Server + Database".
"""
import io
import re
import sys

ROOT = r"D:/VSCODE/ProjectFikriPemWeb2"
DATA = ROOT + "/assets/js/data.js"
PKG = ROOT + "/package.json"
README = ROOT + "/README.md"

def read(p):
    with io.open(p, "r", encoding="utf-8") as f:
        return f.read()

def write(p, s):
    with io.open(p, "w", encoding="utf-8", newline="") as f:
        f.write(s)

def eol_of(s):
    return "\r\n" if "\r\n" in s else "\n"

# ---------------------------------------------------------------- data.js ---
src = read(DATA)
E = eol_of(src)
changed = []

SYNC_BLOCK = E.join([
    "/* --------------------------------------------------------------------------",
    "   Sinkronisasi opsional dengan server lokal (server.mjs + SQLite).",
    "   Aktif otomatis hanya jika halaman dibuka via http(s) dan server hidup;",
    "   jika tidak, aplikasi berjalan penuh dengan localStorage (mode offline).",
    "   -------------------------------------------------------------------------- */",
    "let serverOnline = null;",
    "let pushTimer = null;",
    "",
    "export async function probeServer() {",
    "  if (typeof fetch !== 'function' || typeof location === 'undefined') return false;",
    "  if (location.protocol !== 'http:' && location.protocol !== 'https:') return false;",
    "  try {",
    "    const r = await fetch('api/health', { signal: AbortSignal.timeout(1500) });",
    "    serverOnline = r.ok;",
    "  } catch {",
    "    serverOnline = false;",
    "  }",
    "  return serverOnline;",
    "}",
    "",
    "export function isServerOnline() {",
    "  return serverOnline === true;",
    "}",
    "",
    "async function pullRemoteState() {",
    "  if (!(await probeServer())) return null;",
    "  try {",
    "    const r = await fetch('api/state');",
    "    if (!r.ok) return null;",
    "    const body = await r.json();",
    "    if (body && body.state && Array.isArray(body.state.members) && body.state.settings && body.state.version === 4) {",
    "      return body.state;",
    "    }",
    "  } catch {",
    "    /* server mati di tengah jalan: lanjut dengan data lokal */",
    "  }",
    "  return null;",
    "}",
    "",
    "function scheduleServerPush(state) {",
    "  if (serverOnline !== true) return;",
    "  if (typeof fetch !== 'function' || typeof location === 'undefined') return;",
    "  if (location.protocol !== 'http:' && location.protocol !== 'https:') return;",
    "  clearTimeout(pushTimer);",
    "  pushTimer = setTimeout(() => {",
    "    fetch('api/state', {",
    "      method: 'PUT',",
    "      headers: { 'Content-Type': 'application/json' },",
    "      body: JSON.stringify({ state }),",
    "    }).catch(() => {",
    "      serverOnline = false;",
    "    });",
    "  }, 600);",
    "}",
    "",
    "",
])

# --- Patch 1: sisipkan blok sinkronisasi sebelum saveState --------------------
if "Sinkronisasi opsional dengan server lokal" not in src:
    anchor = "export function saveState(state) {"
    if anchor not in src:
        sys.exit("GAGAL: anchor saveState tidak ditemukan")
    src = src.replace(anchor, SYNC_BLOCK + anchor, 1)
    changed.append("data.js: blok sinkronisasi ditambahkan")

# --- Patch 2: saveState -> scheduleServerPush --------------------------------
pat2 = re.compile(
    r"(localStorage\.setItem\(STORAGE_KEY, JSON\.stringify\(state\)\);[^\n]*\n\s*\} catch \{[^\n]*\n\s*/\*[^\n]*\*/[^\n]*\n\s*\}\n)(\s*)return state;",
)
if "scheduleServerPush(state);" not in src:
    m = pat2.search(src)
    if not m:
        # variasi tanpa komentar
        m = re.search(r"(localStorage\.setItem\(STORAGE_KEY, JSON\.stringify\(state\)\);\s*\n\s*\} catch \{\s*\n\s*\}\n)(\s*)return state;", src)
    if not m:
        sys.exit("GAGAL: pola saveState tidak ketemu")
    src = src[: m.start()] + m.group(1) + "  scheduleServerPush(state);" + E + "  return state;" + src[m.end():]
    changed.append("data.js: saveState mendorong ke server")

# --- Patch 3: initStore hydrate dari server ----------------------------------
if "pullRemoteState()" not in src.split("export function saveState")[0] or "const remote = await pullRemoteState();" not in src:
    old = "export async function initStore() {" + E + "  const stored = readStoredState();"
    new = (
        "export async function initStore() {" + E
        + "  const remote = await pullRemoteState();" + E
        + "  if (remote) {" + E
        + "    stateCache = remote;" + E
        + "    return stateCache;" + E
        + "  }" + E
        + "  const stored = readStoredState();"
    )
    if old not in src:
        # coba versi LF bila file bercampur
        old_lf = old.replace("\r\n", "\n")
        new_lf = new.replace("\r\n", "\n")
        if old_lf not in src:
            sys.exit("GAGAL: anchor initStore tidak ketemu")
        src = src.replace(old_lf, new_lf, 1)
    else:
        src = src.replace(old, new, 1)
    changed.append("data.js: initStore hydrate dari server")

# --- Patch 4: authenticate server-first ---------------------------------------
if "api/auth/login" not in src:
    old = "export async function authenticate({ email, password, role }) {" + E + "  const state = getState();"
    new = (
        "export async function authenticate({ email, password, role }) {" + E
        + "  if (await probeServer()) {" + E
        + "    try {" + E
        + "      const r = await fetch('api/auth/login', {" + E
        + "        method: 'POST'," + E
        + "        headers: { 'Content-Type': 'application/json' }," + E
        + "        body: JSON.stringify({ email, password, role })," + E
        + "      });" + E
        + "      const body = await r.json();" + E
        + "      if (body && body.ok !== undefined) return body;" + E
        + "    } catch {" + E
        + "      /* server tidak merespons: lanjut verifikasi lokal */" + E
        + "    }" + E
        + "  }" + E
        + "  const state = getState();"
    )
    if old not in src:
        old_lf = old.replace("\r\n", "\n")
        new_lf = new.replace("\r\n", "\n")
        if old_lf not in src:
            sys.exit("GAGAL: anchor authenticate tidak ketemu")
        src = src.replace(old_lf, new_lf, 1)
    else:
        src = src.replace(old, new, 1)
    changed.append("data.js: authenticate via server (fallback lokal)")

write(DATA, src)

# ------------------------------------------------------------- package.json ---
pkg = read(PKG)
if '"server"' not in pkg:
    if '"preview": "vite preview"' in pkg:
        pkg = pkg.replace('"preview": "vite preview"', '"preview": "vite preview",\r\n    "server": "node server.mjs"')
    else:
        sys.exit("GAGAL: anchor skrip package.json tidak ketemu")
    write(PKG, pkg)
    changed.append('package.json: skrip "server" ditambahkan')

# ------------------------------------------------------------------ README ----
rd = read(README)
if "Mode Server + Database" not in rd:
    section = E.join([
        "",
        "---",
        "",
        "## Mode Server + Database (Opsional)",
        "",
        "Aplikasi tetap berjalan penuh tanpa server (data di `localStorage`). Untuk memakai",
        "backend + database SQLite, jalankan:",
        "",
        "```bash",
        "npm run server",
        "# → http://localhost:5174",
        "```",
        "",
        "Server ini (nol dependensi, murni modul bawaan Node 22.5+):",
        "",
        "- menyajikan seluruh aplikasi dari `http://localhost:5174`;",
        "- menyimpan state ke `data/kopkita.db` (SQLite) dan mencerminkannya ke tabel",
        "  relasional `members`, `accounts`, `transactions`, `loans`, `installments`,",
        "  `deposits`, `audit`;",
        "- memverifikasi login lewat `POST /api/auth/login` (PBKDF2, format identik klien);",
        "- menyediakan API baca: `/api/health`, `/api/state`, `/api/members`,",
        "  `/api/transactions`, `/api/summary`, `/api/auth/me`.",
        "",
        "Klien mendeteksi server secara otomatis: saat dibuka via `http://localhost:5174`,",
        "state diambil dari database saat boot dan setiap perubahan didorong ke server",
        "(debounce 600 ms). Login pun diverifikasi di backend, dengan fallback offline.",
        "",
    ])
    rd = rd.rstrip() + E + section
    write(README, rd)
    changed.append("README.md: seksi Mode Server + Database")

print("OK — patch diterapkan:")
for c in changed:
    print("  - " + c)
if not changed:
    print("  (tidak ada perubahan — semua patch sudah ada)")
