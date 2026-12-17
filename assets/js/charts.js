/* ==========================================================================
   KopKita - Grafik ringan berbasis SVG (tanpa library)
   - Bar chart arus kas (masuk vs keluar) dari state transaksi
   - Donut komposisi portofolio dari saldo anggota
   - Line chart tren simpanan kumulatif
   - Redraw otomatis lewat ResizeObserver, tooltip interaktif
   ========================================================================== */

import { formatRupiah, formatCompactRupiah, escapeHtml } from './data.js';

const NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function observeResize(target, draw) {
  if (!target) return;
  let raf = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  });
  ro.observe(target);
  draw();
}

function tooltipFor(id) {
  return document.getElementById(id);
}

function showTooltip(tip, x, y, html) {
  if (!tip) return;
  tip.innerHTML = html;
  tip.style.left = `${Math.max(8, x)}px`;
  tip.style.top = `${Math.max(8, y)}px`;
  tip.classList.add('chart-tooltip--visible');
}

function hideTooltip(tip) {
  if (tip) tip.classList.remove('chart-tooltip--visible');
}

/* --------------------------------------------------------------------------
   Bar chart: arus kas bulanan
   -------------------------------------------------------------------------- */
export function renderCashflowChart(containerId, tooltipId, data = []) {
  const box = document.getElementById(containerId);
  if (!box) return;
  const tip = tooltipFor(tooltipId);

  const draw = () => {
    const width = box.clientWidth || 560;
    const height = box.clientHeight || 260;
    const pad = { top: 18, right: 12, bottom: 30, left: 52 };
    const w = Math.max(200, width - pad.left - pad.right);
    const h = Math.max(120, height - pad.top - pad.bottom);
    const maxVal = Math.max(1, ...data.flatMap((d) => [d.masuk, d.keluar])) * 1.15;
    const groupW = w / Math.max(1, data.length);
    const barW = Math.min(18, Math.max(5, groupW * 0.24));

    const svg = svgEl('svg', { width: '100%', height: '100%', viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': 'Grafik arus kas bulanan' });

    for (let i = 0; i <= 4; i++) {
      const y = pad.top + h - (h / 4) * i;
      svg.append(svgEl('line', { x1: pad.left, y1: y, x2: width - pad.right, y2: y, stroke: 'var(--border)', 'stroke-width': 1 }));
      const label = svgEl('text', { x: pad.left - 8, y: y + 3.5, 'text-anchor': 'end', 'font-size': 9.5, fill: 'var(--text-subtle)' });
      label.textContent = formatCompactRupiah((maxVal / 4) * i);
      svg.append(label);
    }

    data.forEach((d, i) => {
      const gx = pad.left + groupW * i;
      const cx = gx + groupW / 2;
      const hIn = (d.masuk / maxVal) * h;
      const hOut = (d.keluar / maxVal) * h;

      const inRect = svgEl('rect', { x: cx - barW - 2, y: pad.top + h - hIn, width: barW, height: Math.max(0, hIn), rx: 3, fill: 'var(--primary)' });
      const outRect = svgEl('rect', { x: cx + 2, y: pad.top + h - hOut, width: barW, height: Math.max(0, hOut), rx: 3, fill: 'var(--success)' });
      inRect.setAttribute('opacity', '0.92');
      outRect.setAttribute('opacity', '0.85');
      svg.append(inRect, outRect);

      const label = svgEl('text', { x: cx, y: height - 9, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-subtle)' });
      label.textContent = d.label;
      svg.append(label);

      const hit = svgEl('rect', { x: gx, y: pad.top, width: groupW, height: h, fill: 'transparent', tabindex: 0, role: 'button', 'aria-label': `${d.label}: masuk ${formatRupiah(d.masuk)}, keluar ${formatRupiah(d.keluar)}` });
      const showTip = () => {
        inRect.setAttribute('opacity', '1');
        outRect.setAttribute('opacity', '1');
        showTooltip(tip, gx + 8, 6, `<strong>${escapeHtml(d.label)}</strong><br/>Kas masuk: ${formatRupiah(d.masuk)}<br/>Kas keluar: ${formatRupiah(d.keluar)}<br/>Selisih: ${formatRupiah(d.masuk - d.keluar)}`);
      };
      const hideTip = () => {
        inRect.setAttribute('opacity', '0.92');
        outRect.setAttribute('opacity', '0.85');
        hideTooltip(tip);
      };
      hit.addEventListener('mouseenter', showTip);
      hit.addEventListener('focus', showTip);
      hit.addEventListener('mouseleave', hideTip);
      hit.addEventListener('blur', hideTip);
      svg.append(hit);
    });

    box.replaceChildren(svg);
  };

  observeResize(box, draw);
}

/* --------------------------------------------------------------------------
   Donut: komposisi portofolio
   -------------------------------------------------------------------------- */
export function renderPortfolioDonut(containerId, tooltipId, segments = []) {
  const box = document.getElementById(containerId);
  if (!box) return;
  const tip = tooltipFor(tooltipId);

  const draw = () => {
    const width = box.clientWidth || 320;
    const height = box.clientHeight || 260;
    const cx = width / 2;
    const cy = height / 2;
    const outerR = Math.min(width, height) * 0.36;
    const innerR = outerR * 0.62;
    const total = segments.reduce((a, s) => a + s.value, 0);

    const svg = svgEl('svg', { width: '100%', height: '100%', viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': 'Komposisi portofolio dana koperasi' });

    if (total <= 0) {
      svg.append(svgEl('circle', { cx, cy, r: (outerR + innerR) / 2, fill: 'none', stroke: 'var(--border)', 'stroke-width': outerR - innerR }));
    } else {
      let angle = -Math.PI / 2;
      segments.forEach((seg) => {
        if (seg.value <= 0) return;
        const slice = (seg.value / total) * Math.PI * 2;
        const end = angle + slice;
        const large = slice > Math.PI ? 1 : 0;
        const x1 = cx + outerR * Math.cos(angle);
        const y1 = cy + outerR * Math.sin(angle);
        const x2 = cx + outerR * Math.cos(end);
        const y2 = cy + outerR * Math.sin(end);
        const x3 = cx + innerR * Math.cos(end);
        const y3 = cy + innerR * Math.sin(end);
        const x4 = cx + innerR * Math.cos(angle);
        const y4 = cy + innerR * Math.sin(angle);
        const path = svgEl('path', {
          d: `M${x1},${y1} A${outerR},${outerR} 0 ${large} 1 ${x2},${y2} L${x3},${y3} A${innerR},${innerR} 0 ${large} 0 ${x4},${y4} Z`,
          fill: seg.color,
          stroke: 'var(--surface)',
          'stroke-width': 1.5,
        });
        path.style.transition = 'opacity .15s';
        path.addEventListener('mouseenter', () => {
          path.setAttribute('opacity', '0.8');
          showTooltip(tip, width / 2 - 60, 4, `<strong>${escapeHtml(seg.label)}</strong><br/>${formatRupiah(seg.value)} (${((seg.value / total) * 100).toFixed(1)}%)`);
        });
        path.addEventListener('mouseleave', () => {
          path.setAttribute('opacity', '1');
          hideTooltip(tip);
        });
        svg.append(path);
        angle = end;
      });
    }

    const t1 = svgEl('text', { x: cx, y: cy - 4, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-subtle)', 'font-weight': 600 });
    t1.textContent = 'Total portofolio';
    const t2 = svgEl('text', { x: cx, y: cy + 13, 'text-anchor': 'middle', 'font-size': 12.5, fill: 'var(--text)', 'font-weight': 800 });
    t2.textContent = formatCompactRupiah(total);
    svg.append(t1, t2);

    box.replaceChildren(svg);
  };

  observeResize(box, draw);
}

/* --------------------------------------------------------------------------
   Line chart: tren simpanan kumulatif
   -------------------------------------------------------------------------- */
export function renderGrowthLineChart(containerId, tooltipId, points = []) {
  const box = document.getElementById(containerId);
  if (!box) return;
  const tip = tooltipFor(tooltipId);

  const draw = () => {
    const width = box.clientWidth || 560;
    const height = box.clientHeight || 220;
    const pad = { top: 16, right: 16, bottom: 28, left: 52 };
    const w = Math.max(160, width - pad.left - pad.right);
    const h = Math.max(100, height - pad.top - pad.bottom);
    const maxVal = Math.max(1, ...points.map((p) => p.value)) * 1.12;

    const svg = svgEl('svg', { width: '100%', height: '100%', viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': 'Tren kumulatif simpanan anggota' });

    for (let i = 0; i <= 3; i++) {
      const y = pad.top + h - (h / 3) * i;
      svg.append(svgEl('line', { x1: pad.left, y1: y, x2: width - pad.right, y2: y, stroke: 'var(--border)', 'stroke-width': 1 }));
      const label = svgEl('text', { x: pad.left - 8, y: y + 3.5, 'text-anchor': 'end', 'font-size': 9.5, fill: 'var(--text-subtle)' });
      label.textContent = formatCompactRupiah((maxVal / 3) * i);
      svg.append(label);
    }

    if (!points.length) {
      box.replaceChildren(svg);
      return;
    }

    const coords = points.map((p, i) => ({
      x: pad.left + (points.length === 1 ? w / 2 : (w / (points.length - 1)) * i),
      y: pad.top + h - (p.value / maxVal) * h,
      p,
    }));

    const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ');
    const area = `${line} L${coords[coords.length - 1].x},${pad.top + h} L${coords[0].x},${pad.top + h} Z`;

    const defs = svgEl('defs');
    const grad = svgEl('linearGradient', { id: `${containerId}-grad`, x1: 0, y1: 0, x2: 0, y2: 1 });
    grad.append(svgEl('stop', { offset: '0%', 'stop-color': 'var(--primary)', 'stop-opacity': 0.28 }));
    grad.append(svgEl('stop', { offset: '100%', 'stop-color': 'var(--primary)', 'stop-opacity': 0.02 }));
    defs.append(grad);
    svg.append(defs);

    svg.append(svgEl('path', { d: area, fill: `url(#${containerId}-grad)` }));
    svg.append(svgEl('path', { d: line, fill: 'none', stroke: 'var(--primary)', 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));

    coords.forEach((c) => {
      const dot = svgEl('circle', { cx: c.x, cy: c.y, r: 4, fill: 'var(--surface)', stroke: 'var(--primary)', 'stroke-width': 2.5 });
      svg.append(dot);

      const label = svgEl('text', { x: c.x, y: height - 8, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-subtle)' });
      label.textContent = c.p.label;
      svg.append(label);

      const hit = svgEl('rect', { x: c.x - 18, y: pad.top, width: 36, height: h, fill: 'transparent', tabindex: 0, role: 'button', 'aria-label': `${c.p.label}: ${formatRupiah(c.p.value)}` });
      const show = () => {
        dot.setAttribute('r', 6);
        showTooltip(tip, c.x - 40, c.y - 50, `<strong>${escapeHtml(c.p.label)}</strong><br/>Simpanan kumulatif: ${formatRupiah(c.p.value)}`);
      };
      const hide = () => {
        dot.setAttribute('r', 4);
        hideTooltip(tip);
      };
      hit.addEventListener('mouseenter', show);
      hit.addEventListener('focus', show);
      hit.addEventListener('mouseleave', hide);
      hit.addEventListener('blur', hide);
      svg.append(hit);
    });

    box.replaceChildren(svg);
  };

  observeResize(box, draw);
}
