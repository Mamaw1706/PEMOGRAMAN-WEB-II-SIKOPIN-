/* ==========================================================================
   KopKita (KSP Sejahtera Utama) - Interactive Finance Charts Module
   Menggunakan HTML5 Canvas dengan dukungan HiDPI & Tooltip Interaktif
   ========================================================================== */

import { formatRupiah } from './data.js';

const CASHFLOW_SERIES = {
  '6m': [
    { label: 'Apr', masuk: 145000000, keluar: 92000000 },
    { label: 'Mei', masuk: 162000000, keluar: 118000000 },
    { label: 'Jun', masuk: 178000000, keluar: 105000000 },
    { label: 'Jul', masuk: 194000000, keluar: 132000000 },
    { label: 'Agu', masuk: 215000000, keluar: 141000000 },
    { label: 'Sep', masuk: 248000000, keluar: 128000000 },
  ],
  '12m': [
    { label: 'Okt', masuk: 110000000, keluar: 85000000 },
    { label: 'Nov', masuk: 124000000, keluar: 79000000 },
    { label: 'Des', masuk: 138000000, keluar: 96000000 },
    { label: 'Jan', masuk: 131000000, keluar: 88000000 },
    { label: 'Feb', masuk: 142000000, keluar: 94000000 },
    { label: 'Mar', masuk: 155000000, keluar: 102000000 },
    { label: 'Apr', masuk: 145000000, keluar: 92000000 },
    { label: 'Mei', masuk: 162000000, keluar: 118000000 },
    { label: 'Jun', masuk: 178000000, keluar: 105000000 },
    { label: 'Jul', masuk: 194000000, keluar: 132000000 },
    { label: 'Agu', masuk: 215000000, keluar: 141000000 },
    { label: 'Sep', masuk: 248000000, keluar: 128000000 },
  ],
};

function setupCanvas(canvas) {
  const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
  const width = Math.max(rect.width || 560, 280);
  const height = Math.max(rect.height || 260, 200);
  const dpr = window.devicePixelRatio || 1;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return { ctx, width, height };
}

/**
 * Grafik Batang Berkelompok: Arus Kas Masuk vs Kas Keluar
 */
export function renderCashflowChart(canvasId, tooltipId, rangeKey = '6m') {
  const canvas = document.getElementById(canvasId);
  const tooltip = document.getElementById(tooltipId);
  if (!canvas || !(canvas instanceof HTMLCanvasElement)) return;

  const data = CASHFLOW_SERIES[rangeKey] || CASHFLOW_SERIES['6m'];
  const hitZones = [];

  const draw = (hoverIndex = -1) => {
    const { ctx, width, height } = setupCanvas(canvas);
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    hitZones.length = 0;

    const padLeft = 56;
    const padRight = 18;
    const padTop = 20;
    const padBottom = 34;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    const maxVal = Math.max(...data.flatMap((d) => [d.masuk, d.keluar])) * 1.15;

    // Grid horizontal lines
    ctx.strokeStyle = '#e7eefe';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#737782';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right';

    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const y = padTop + chartH - (chartH / steps) * i;
      const valM = Math.round(((maxVal / steps) * i) / 1000000);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
      ctx.fillText(`${valM} jt`, padLeft - 8, y + 4);
    }

    const groupW = chartW / data.length;
    const barW = Math.min(20, Math.max(8, groupW * 0.28));
    const gap = Math.max(4, barW * 0.25);

    data.forEach((item, idx) => {
      const centerX = padLeft + groupW * idx + groupW / 2;
      const hMasuk = (item.masuk / maxVal) * chartH;
      const hKeluar = (item.keluar / maxVal) * chartH;

      const xMasuk = centerX - barW - gap / 2;
      const yMasuk = padTop + chartH - hMasuk;
      const xKeluar = centerX + gap / 2;
      const yKeluar = padTop + chartH - hKeluar;

      if (hoverIndex === idx) {
        ctx.fillStyle = 'rgba(0, 66, 135, 0.06)';
        ctx.fillRect(padLeft + groupW * idx + 2, padTop, groupW - 4, chartH);
      }

      // Bar Kas Masuk
      ctx.fillStyle = hoverIndex === idx ? '#00336b' : '#004287';
      drawRoundedRect(ctx, xMasuk, yMasuk, barW, hMasuk, 4);

      // Bar Kas Keluar
      ctx.fillStyle = hoverIndex === idx ? '#006e2b' : '#4cc373';
      drawRoundedRect(ctx, xKeluar, yKeluar, barW, hKeluar, 4);

      // Label Bulan
      ctx.fillStyle = hoverIndex === idx ? '#004287' : '#424751';
      ctx.font = hoverIndex === idx ? '600 11px Inter, sans-serif' : '500 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.label, centerX, height - 10);

      hitZones.push({
        idx,
        x1: padLeft + groupW * idx,
        x2: padLeft + groupW * (idx + 1),
        item,
      });
    });
  };

  draw(-1);

  canvas.onmousemove = (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const found = hitZones.find((z) => x >= z.x1 && x <= z.x2);
    if (found && tooltip) {
      draw(found.idx);
      const surplus = found.item.masuk - found.item.keluar;
      tooltip.innerHTML = `
        <strong>Bulan ${found.item.label}</strong><br/>
        Kas Masuk: ${formatRupiah(found.item.masuk)}<br/>
        Kas Keluar: ${formatRupiah(found.item.keluar)}<br/>
        Surplus Bersih: ${formatRupiah(surplus)}
      `;
      tooltip.style.left = `${Math.min(x + 12, rect.width - 190)}px`;
      tooltip.style.top = `${Math.max(y - 72, 8)}px`;
      tooltip.classList.add('chart-tooltip--visible');
    }
  };

  canvas.onmouseleave = () => {
    draw(-1);
    if (tooltip) tooltip.classList.remove('chart-tooltip--visible');
  };
}

/**
 * Grafik Donut Interaktif: Komposisi Portofolio Dana Koperasi
 */
export function renderPortfolioDonut(canvasId, tooltipId, members) {
  const canvas = document.getElementById(canvasId);
  const tooltip = document.getElementById(tooltipId);
  if (!canvas || !(canvas instanceof HTMLCanvasElement)) return;

  const pokok = members.reduce((sum, m) => sum + (m.simpananPokok || 0), 0);
  const wajib = members.reduce((sum, m) => sum + (m.simpananWajib || 0), 0);
  const sukarela = members.reduce((sum, m) => sum + (m.simpananSukarela || 0), 0);
  const pinjaman = members.reduce((sum, m) => sum + (m.totalPinjamanAktif || 0), 0);

  const segments = [
    { label: 'Simpanan Pokok', value: pokok, color: '#1e5aa8' },
    { label: 'Simpanan Wajib', value: wajib, color: '#004287' },
    { label: 'Simpanan Sukarela', value: sukarela, color: '#006e2b' },
    { label: 'Pinjaman Disalurkan', value: pinjaman, color: '#d97706' },
  ];

  const total = segments.reduce((acc, s) => acc + s.value, 0) || 1;
  const arcMeta = [];

  const draw = (hoverIdx = -1) => {
    const { ctx, width, height } = setupCanvas(canvas);
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    arcMeta.length = 0;

    const cx = width / 2;
    const cy = height / 2;
    const outerR = Math.min(width, height) * 0.38;
    const innerR = outerR * 0.6;

    let startAngle = -Math.PI / 2;
    segments.forEach((seg, idx) => {
      const slice = (seg.value / total) * Math.PI * 2;
      const endAngle = startAngle + slice;
      const radiusOffset = hoverIdx === idx ? 6 : 0;

      ctx.beginPath();
      ctx.arc(cx, cy, outerR + radiusOffset, startAngle, endAngle);
      ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();

      arcMeta.push({ idx, startAngle, endAngle, seg });
      startAngle = endAngle;
    });

    // Center text
    const activeSeg = hoverIdx >= 0 ? segments[hoverIdx] : null;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#737782';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText(activeSeg ? activeSeg.label : 'Total Portofolio', cx, cy - 8);

    ctx.fillStyle = '#151c27';
    ctx.font = '700 14px Inter, sans-serif';
    const displayVal = activeSeg ? activeSeg.value : total;
    ctx.fillText(formatRupiah(displayVal), cx, cy + 12);
  };

  draw(-1);

  canvas.onmousemove = (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.hypot(dx, dy);
    const outerR = Math.min(rect.width, rect.height) * 0.4;
    const innerR = outerR * 0.58;

    if (dist >= innerR && dist <= outerR + 8) {
      let angle = Math.atan2(dy, dx);
      if (angle < -Math.PI / 2) angle += Math.PI * 2;
      const hit = arcMeta.find((a) => angle >= a.startAngle && angle <= a.endAngle);
      if (hit && tooltip) {
        draw(hit.idx);
        const pct = ((hit.seg.value / total) * 100).toFixed(1);
        tooltip.innerHTML = `<strong>${hit.seg.label}</strong><br/>${formatRupiah(hit.seg.value)} (${pct}%)`;
        tooltip.style.left = `${Math.min(x + 12, rect.width - 170)}px`;
        tooltip.style.top = `${Math.max(y - 54, 8)}px`;
        tooltip.classList.add('chart-tooltip--visible');
        return;
      }
    }
    draw(-1);
    if (tooltip) tooltip.classList.remove('chart-tooltip--visible');
  };

  canvas.onmouseleave = () => {
    draw(-1);
    if (tooltip) tooltip.classList.remove('chart-tooltip--visible');
  };
}

/**
 * Grafik Tren Pertumbuhan Simpanan & Kolektibilitas (untuk halaman Laporan)
 */
export function renderGrowthLineChart(canvasId, tooltipId) {
  const canvas = document.getElementById(canvasId);
  const tooltip = document.getElementById(tooltipId);
  if (!canvas || !(canvas instanceof HTMLCanvasElement)) return;

  const points = [
    { label: 'Apr', simpanan: 48200000, lancarPct: 94.5 },
    { label: 'Mei', simpanan: 51400000, lancarPct: 95.2 },
    { label: 'Jun', simpanan: 54900000, lancarPct: 96.0 },
    { label: 'Jul', simpanan: 58300000, lancarPct: 95.8 },
    { label: 'Agu', simpanan: 62100000, lancarPct: 96.7 },
    { label: 'Sep', simpanan: 66950000, lancarPct: 97.4 },
  ];

  const coords = [];

  const draw = (hoverIdx = -1) => {
    const { ctx, width, height } = setupCanvas(canvas);
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    coords.length = 0;

    const padLeft = 58;
    const padRight = 24;
    const padTop = 24;
    const padBottom = 32;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;
    const maxVal = 75000000;

    ctx.strokeStyle = '#e7eefe';
    ctx.fillStyle = '#737782';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right';

    for (let i = 0; i <= 3; i++) {
      const y = padTop + chartH - (chartH / 3) * i;
      const valM = Math.round(((maxVal / 3) * i) / 1000000);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
      ctx.fillText(`${valM} jt`, padLeft - 8, y + 4);
    }

    points.forEach((pt, idx) => {
      const x = padLeft + (chartW / (points.length - 1)) * idx;
      const y = padTop + chartH - (pt.simpanan / maxVal) * chartH;
      coords.push({ idx, x, y, pt });
    });

    // Area gradient fill
    const grad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
    grad.addColorStop(0, 'rgba(0, 66, 135, 0.22)');
    grad.addColorStop(1, 'rgba(0, 66, 135, 0.01)');

    ctx.beginPath();
    coords.forEach((c, i) => {
      if (i === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.lineTo(coords[coords.length - 1].x, padTop + chartH);
    ctx.lineTo(coords[0].x, padTop + chartH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line stroke
    ctx.beginPath();
    coords.forEach((c, i) => {
      if (i === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.strokeStyle = '#004287';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Points & Labels
    coords.forEach((c) => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, hoverIdx === c.idx ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = hoverIdx === c.idx ? '#006e2b' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#004287';
      ctx.stroke();

      ctx.fillStyle = '#424751';
      ctx.font = '500 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.pt.label, c.x, height - 10);
    });
  };

  draw(-1);

  canvas.onmousemove = (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let nearest = null;
    let minDist = 42;
    coords.forEach((c) => {
      const d = Math.abs(x - c.x);
      if (d < minDist) {
        minDist = d;
        nearest = c;
      }
    });
    if (nearest && tooltip) {
      draw(nearest.idx);
      tooltip.innerHTML = `
        <strong>${nearest.pt.label} 2025</strong><br/>
        Akumulasi Simpanan: ${formatRupiah(nearest.pt.simpanan)}<br/>
        Kolektibilitas Lancar: ${nearest.pt.lancarPct}%
      `;
      tooltip.style.left = `${Math.min(nearest.x + 12, rect.width - 190)}px`;
      tooltip.style.top = `${Math.max(y - 56, 8)}px`;
      tooltip.classList.add('chart-tooltip--visible');
    }
  };

  canvas.onmouseleave = () => {
    draw(-1);
    if (tooltip) tooltip.classList.remove('chart-tooltip--visible');
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
}
