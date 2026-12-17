/* ==========================================================================
   KopKita - Runner halaman
   Urutan init: store (seed/storage) -> guard sesi -> shell -> konten halaman.
   Setiap halaman cukup mengekspor render(ctx) dan opsional meta.
   ========================================================================== */

import { initStore } from './data.js';
import { guardSession, renderShell, setupTheme } from './ui.js';

/**
 * @param {object} page
 * @param {string} page.active       kunci menu sidebar
 * @param {string} page.title        judul topbar
 * @param {string} [page.subtitle]
 * @param {boolean} [page.adminOnly]
 * @param {boolean} [page.noShell]    untuk halaman auth (index.html)
 * @param {(ctx: object) => void | Promise<void>} page.render
 */
export async function mountPage(page) {
  await initStore();

  if (page.noShell) {
    setupTheme();
    await page.render({});
    registerServiceWorker();
    return;
  }

  const session = guardSession({ adminOnly: page.adminOnly });
  if (!session) return;

  renderShell({
    active: page.active,
    title: page.title,
    subtitle: page.subtitle,
    searchPlaceholder: page.searchPlaceholder,
    actions: page.actions,
    session,
  });

  const main = document.getElementById('mainContent');
  await page.render({ session, main, rerender: () => mountPage(page) });
  registerServiceWorker();
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const swPath = new URL('../sw.js', import.meta.url);
  navigator.serviceWorker.register(swPath.href).catch(() => {
    /* PWA opsional: offline tidak tersedia (mis. saat dev/HMR) */
  });
}
