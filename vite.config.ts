import path from 'path';
import { defineConfig } from 'vite';

const page = (file: string) => path.resolve(__dirname, file);

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: page('index.html'),
        notFound: page('404.html'),
        dashboard: page('pages/dashboard.html'),
        dataMaster: page('pages/data-master.html'),
        simpanan: page('pages/simpanan.html'),
        pinjaman: page('pages/pinjaman.html'),
        laporan: page('pages/laporan.html'),
        pengaturan: page('pages/pengaturan.html'),
        portalAnggota: page('pages/portal-anggota.html'),
        formLegacy: page('pages/form.html'),
      },
    },
  },
  server: {
    port: 3000,
    open: false,
  },
});
