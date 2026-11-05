// 2D design primitives (Canvas2D in 1920x1080 design space).
import { rng, hash, clamp, fract, PAL } from './core.js';

export function font(c, fam, size, weight = 400, stretch = 'normal') {
  c.font = `${weight} ${size}px ${fam}`;
  c.fontStretch = stretch;
}
export function txt(c, s, x, y, o = {}) {
  font(c, o.font || 'JBM', o.size || 16, o.weight || 400, o.stretch || 'normal');
  c.letterSpacing = (o.ls || 0) + 'px';
  c.textAlign = o.align || 'left';
  c.textBaseline = o.base || 'alphabetic';
  c.globalAlpha = o.alpha ?? 1;
  if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.lw || 2; c.strokeText(s, x, y); }
  if (o.color !== null) { c.fillStyle = o.color || PAL.white; c.fillText(s, x, y); }
  c.globalAlpha = 1; c.letterSpacing = '0px';
  return c.measureText(s).width;
}
export function measure(c, s, o = {}) { font(c, o.font || 'JBM', o.size || 16, o.weight || 400, o.stretch || 'normal'); c.letterSpacing = (o.ls || 0) + 'px'; const w = c.measureText(s).width; c.letterSpacing = '0px'; return w; }
export function fitSize(c, s, width, o = {}) { const w = measure(c, s, { ...o, size: 100 }); return 100 * width / w; }

// Big display text with horizontal slice-glitch: offsets per band
export function sliceText(c, s, x, y, o = {}, bands = 8, amp = 0, seed = 0, top = null, height = null) {
  const size = o.size || 100;
  const t0 = top ?? (y - size * 0.8), hh = height ?? size * 0.85;
  const r = rng(seed + 1);
  for (let i = 0; i < bands; i++) {
    const y0 = t0 + (hh / bands) * i, y1 = y0 + hh / bands;
    const off = (r() < 0.5 ? 0 : (r() - 0.5) * 2 * amp);
    c.save(); c.beginPath(); c.rect(-10000, y0, 20000, y1 - y0 + 0.5); c.clip();
    txt(c, s, x + off, y, o);
    c.restore();
  }
}

export function crosshair(c, x, y, s = 10, color = PAL.white, lw = 1.5) {
  c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke();
}
export function brackets(c, x, y, w, h, len = 16, color = PAL.white, lw = 2) {
  c.strokeStyle = color; c.lineWidth = lw; c.beginPath();
  c.moveTo(x, y + len); c.lineTo(x, y); c.lineTo(x + len, y);
  c.moveTo(x + w - len, y); c.lineTo(x + w, y); c.lineTo(x + w, y + len);
  c.moveTo(x + w, y + h - len); c.lineTo(x + w, y + h); c.lineTo(x + w - len, y + h);
  c.moveTo(x + len, y + h); c.lineTo(x, y + h); c.lineTo(x, y + h - len);
  c.stroke();
}
export function barcode(c, x, y, w, h, seed = 1, color = PAL.white) {
  const r = rng(seed); c.fillStyle = color; let px = x;
  while (px < x + w) { const bw = 1 + Math.floor(r() * 4); if (r() > 0.4) c.fillRect(px, y, Math.min(bw, x + w - px), h); px += bw + 1 + Math.floor(r() * 3); }
}
export function dotGrid(c, x, y, cols, rows, gap, r = 2, color = PAL.white, fill = 1, seed = 0) {
  c.fillStyle = color; const R = rng(seed + 3);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (fill < 1 && R() > fill) continue; c.fillRect(x + i * gap - r, y + j * gap - r, r * 2, r * 2); }
}
export function hazard(c, x, y, w, h, sw = 30, colA = PAL.black, colB = PAL.lime, offset = 0, angle = -0.785) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = colA; c.fillRect(x, y, w, h);
  c.translate(x + w / 2, y + h / 2); c.rotate(angle);
  const L = Math.hypot(w, h);
  c.fillStyle = colB;
  const o = ((offset % (sw * 2)) + sw * 2) % (sw * 2);
  for (let s = -L - sw * 2 + o; s < L; s += sw * 2) c.fillRect(s, -L, sw, L * 2);
  c.restore();
}
export function hexStr(seed, n = 8) { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += '0123456789ABCDEF'[Math.floor(r() * 16)]; return s; }
export function numStr(seed, n = 4) { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += Math.floor(r() * 10); return s; }
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/<>[]+=_';
export function scramble(s, p, seed = 0) { // p 0..1 reveal
  let out = ''; const n = s.length;
  for (let i = 0; i < n; i++) {
    const th = i / n;
    if (s[i] === ' ') { out += ' '; continue; }
    if (p >= 1 || p > th + 0.15) out += s[i];
    else if (p > th - 0.1) out += GLYPHS[Math.floor(hash(i * 7.1 + seed + Math.floor(p * 40)) * GLYPHS.length)];
    else out += p <= 0 ? '' : ' ';
  }
  return out;
}
export function typewriter(s, p) { return s.slice(0, Math.floor(clamp(p) * s.length)); }
export function dataBlock(c, x, y, lines, o = {}) {
  const lh = o.lh || (o.size || 12) * 1.35;
  lines.forEach((l, i) => txt(c, l, x, y + i * lh, { font: o.font || 'JBM', size: o.size || 12, color: o.color || PAL.white, weight: o.weight || 400, ls: o.ls || 0.5, alpha: o.alpha ?? 1, align: o.align }));
}
export function ring(c, x, y, r, o = {}) {
  const ticks = o.ticks || 72, rot = o.rot || 0, len = o.len || 8, col = o.color || PAL.white;
  c.strokeStyle = col; c.lineWidth = o.lw || 1.5;
  if (o.circle !== false) { c.beginPath(); c.arc(x, y, r, o.a0 ?? 0, o.a1 ?? Math.PI * 2); c.stroke(); }
  c.beginPath();
  for (let i = 0; i < ticks; i++) {
    const a = rot + (i / ticks) * Math.PI * 2; const l = i % (o.major || 6) === 0 ? len * 2 : len;
    c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * (r + l), y + Math.sin(a) * (r + l));
  }
  c.stroke();
}
export function star4(c, x, y, r, thin = 0.08, color = PAL.red) {
  // 4-pointed concave star (astroid-like) as in sci-fi poster sparkles
  c.fillStyle = color; c.beginPath();
  const k = r * thin;
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x + k, y - k, x + r, y);
  c.quadraticCurveTo(x + k, y + k, x, y + r);
  c.quadraticCurveTo(x - k, y + k, x - r, y);
  c.quadraticCurveTo(x - k, y - k, x, y - r);
  c.fill();
}
export function label(c, s, x, y, o = {}) {
  const size = o.size || 14, pad = o.pad ?? 6;
  const w = measure(c, s, { font: o.font || 'JBM', size, weight: o.weight || 700, ls: o.ls || 1 });
  c.fillStyle = o.bg || PAL.lime; c.fillRect(x - pad, y - size - pad * 0.5 + 2, w + pad * 2, size + pad * 1.2);
  txt(c, s, x, y, { font: o.font || 'JBM', size, weight: o.weight || 700, color: o.fg || PAL.black, ls: o.ls || 1 });
  return w + pad * 2;
}
export function vtext(c, s, x, y, o = {}, dir = 1) {
  c.save(); c.translate(x, y); c.rotate(dir * Math.PI / 2); txt(c, s, 0, 0, o); c.restore();
}
export function progress(c, x, y, w, h, p, o = {}) {
  c.strokeStyle = o.color || PAL.white; c.lineWidth = 1.5; c.strokeRect(x, y, w, h);
  const segs = o.segs || 0;
  c.fillStyle = o.fill || o.color || PAL.white;
  if (segs) { const sw = w / segs; for (let i = 0; i < Math.floor(p * segs); i++) c.fillRect(x + i * sw + 2, y + 2, sw - 4, h - 4); }
  else c.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * clamp(p)), h - 4);
}
// Emblem: ring with a stem notch + small cross (original mark for this piece)
export function emblem(c, x, y, r, color = PAL.lime, o = {}) {
  const th = r * (o.thick ?? 0.36);
  c.save();
  c.fillStyle = color;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.arc(x, y, r - th, 0, Math.PI * 2, true); c.fill('evenodd');
  // stem cut through bottom
  c.globalCompositeOperation = o.cut ? 'destination-out' : 'source-over';
  c.fillStyle = o.cut ? '#000' : (o.stemColor || color);
  const sw = r * 0.2;
  c.fillRect(x - sw / 2, y - r * 0.05, sw, r * 1.15);
  c.restore();
}
export function grid(c, x, y, w, h, step, color = 'rgba(255,255,255,0.12)', lw = 1) {
  c.strokeStyle = color; c.lineWidth = lw; c.beginPath();
  for (let gx = x; gx <= x + w + 0.1; gx += step) { c.moveTo(gx, y); c.lineTo(gx, y + h); }
  for (let gy = y; gy <= y + h + 0.1; gy += step) { c.moveTo(x, gy); c.lineTo(x + w, gy); }
  c.stroke();
}
export function crossField(c, x, y, w, h, step, s = 5, color = 'rgba(255,255,255,0.35)') {
  for (let gx = x; gx <= x + w; gx += step) for (let gy = y; gy <= y + h; gy += step) crosshair(c, gx, gy, s, color, 1);
}
export function rect(c, x, y, w, h, color) { c.fillStyle = color; c.fillRect(x, y, w, h); }
export function line(c, x0, y0, x1, y1, color = PAL.white, lw = 1.5) { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
// Ticker row of repeated text scrolling
export function ticker(c, s, y, offset, o = {}) {
  const w = measure(c, s, o) + (o.gap || 40);
  let x = -((offset % w) + w) % w;
  while (x < 1920) { txt(c, s, x, y, o); x += w; }
}
// frame corner info (common HUD furniture)
export function hudCorners(c, o = {}) {
  const col = o.color || PAL.white, m = o.margin || 48, f = o.frame || 0;
  crosshair(c, m, m, 9, col); crosshair(c, 1920 - m, m, 9, col); crosshair(c, m, 1080 - m, 9, col); crosshair(c, 1920 - m, 1080 - m, 9, col);
  const s = { font: 'JBM', size: 12, color: col, ls: 1.5, alpha: o.alpha ?? 0.9 };
  if (o.tl) txt(c, o.tl, m + 20, m + 4, s);
  if (o.tr) txt(c, o.tr, 1920 - m - 20, m + 4, { ...s, align: 'right' });
  if (o.bl) txt(c, o.bl, m + 20, 1080 - m + 4, s);
  if (o.br) txt(c, o.br, 1920 - m - 20, 1080 - m + 4, { ...s, align: 'right' });
}
export const tc = (frame) => { const s = Math.floor(frame / 30), ff = frame % 30; return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}:${String(ff).padStart(2, '0')}`; };
