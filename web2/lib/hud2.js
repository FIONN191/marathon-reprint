// HUD primitives for the BOOT SEQUENCE look: segmented rings, pixel blocks, glyphs, banners, orbit diagrams.
import { rng, hash, clamp, mix, PAL } from './core.js';
import * as D from './draw.js';

export const C = { blue: PAL.blue, green: PAL.green, lime: PAL.lime, red: PAL.red, yellow: PAL.yellow, white: PAL.white, pink: PAL.pink, cyan: PAL.cyan, navy: '#0b1170', dim: '#141a6e' };

// Segmented "defrag" ring. step = integer that changes the arrangement (e.g. per 8th note)
export function segRing(c, x, y, r, w, o = {}) {
  const R = rng((o.seed || 1) * 31 + (o.step || 0) * 7);
  const n = o.n || 18, cols = o.cols || [C.blue, C.green, C.blue, C.white];
  let a = (o.rot || 0);
  for (let i = 0; i < n; i++) {
    const len = (Math.PI * 2 / n) * (0.35 + R() * 0.9);
    const gap = (Math.PI * 2 / n) * (0.05 + R() * 0.25);
    const ww = w * (0.35 + R() * 0.75);
    const rr = Math.max(0.5, r + (R() - 0.5) * w * 0.35 * (o.jitter ?? 1));
    if (R() < (o.fill ?? 0.85)) {
      c.strokeStyle = cols[Math.floor(R() * cols.length)];
      c.lineWidth = Math.max(0.1, ww); c.lineCap = 'butt';
      c.beginPath(); c.arc(x, y, rr, a, a + len); c.stroke();
      if (R() < 0.25) { c.lineWidth = Math.max(0.1, ww * 0.25); c.beginPath(); c.arc(x, y, Math.max(0.5, rr + ww * 0.8), a, a + len * 0.5); c.stroke(); }
    }
    a += len + gap;
  }
}
// thin tick ring
export function tickRing(c, x, y, r, n, len, color, rot = 0, lw = 1.2) {
  c.strokeStyle = color; c.lineWidth = lw; c.beginPath();
  for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * (r + len), y + Math.sin(a) * (r + len)); }
  c.stroke();
}
// progress arc
export function arcProg(c, x, y, r, p, w, color, a0 = -Math.PI / 2) {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.arc(x, y, r, a0, a0 + Math.PI * 2 * clamp(p)); c.stroke();
}
// mosaic of blocks in a region; density 0..1
export function blocks(c, x, y, w, h, cell, density, seed, color, t = 0) {
  const R = rng(seed); c.fillStyle = color;
  const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const v = hash(i * 13.1 + j * 71.7 + seed + Math.floor(t) * 0.37);
    if (v < density) c.fillRect(x + i * cell, y + j * cell, cell - (R() < 0.2 ? 1 : 0), cell);
  }
}
// 5x5 pixel glyph (Marathon-ish UI icon)
export function glyph(c, x, y, s, seed, color) {
  const R = rng(seed + 11); c.fillStyle = color; const px = s / 5;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) { if (R() < 0.55) { c.fillRect(x + i * px, y + j * px, px, px); c.fillRect(x + (4 - i) * px, y + j * px, px, px); } }
}
export function checker(c, x, y, s, n, a, b) {
  const q = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { c.fillStyle = (i + j) % 2 ? b : a; c.fillRect(x + i * q, y + j * q, q, q); }
}
// dark navy UI block background typical of the look
export function bgBlocks(c, seed, t = 0, o = {}) {
  const R = rng(seed);
  const col = o.color || 'rgba(30,34,255,0.06)';
  for (let i = 0; i < (o.n || 40); i++) {
    const w = 20 + R() * 200, h = 4 + R() * 50, x = R() * 1920, y = R() * 1080;
    c.fillStyle = col; c.fillRect(x + Math.sin(t * 0.5 + i) * 4, y, w, h);
  }
  c.fillStyle = o.text || 'rgba(60,70,255,0.28)';
  c.font = '500 10px JBM';
  for (let i = 0; i < (o.cols || 8); i++) {
    const x = R() * 1900, y0 = R() * 900;
    for (let k = 0; k < 8; k++) c.fillText(D.hexStr(seed + i * 9 + k, 6 + Math.floor(R() * 6)), x, y0 + k * 12);
  }
}
// repeating text banner (e.g. WARNING_WARNING_)
export function banner(c, text, y, h, off, fg, font = 'ArchivoBlack', size = null) {
  const sz = size || h * 0.72;
  D.ticker(c, text, y + h * 0.5 + sz * 0.36, off, { font, size: sz, color: fg, gap: 0 });
}
// orbital diagram
export function orbits(c, cx, cy, radii, t, color, dots = []) {
  c.strokeStyle = color; c.lineWidth = 1.3;
  for (const [rx, ry, rot] of radii) { c.beginPath(); c.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2); c.stroke(); }
  for (const [ri, ph, size, col] of dots) {
    const [rx, ry, rot] = radii[ri]; const a = ph + t;
    const px = Math.cos(a) * rx, py = Math.sin(a) * ry; const cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    c.fillStyle = col || color; c.beginPath(); c.arc(cx + px * cr - py * sr, cy + px * sr + py * cr, size, 0, Math.PI * 2); c.fill();
  }
}
// vertical big label
export function vbig(c, s, x, y, size, color, font = 'ArchivoBlack', ls = 0) {
  c.save(); c.translate(x, y); c.rotate(Math.PI / 2); D.txt(c, s, 0, 0, { font, size, color, ls }); c.restore();
}
// stacked letters (one per line) — "S/H/E/L/L"
export function stackText(c, s, x, y, size, color, font = 'ArchivoBlack') {
  for (let i = 0; i < s.length; i++) D.txt(c, s[i], x, y + i * size * 0.92, { font, size, color, align: 'center' });
}
// highlight label block (text on colored bar)
export function tag(c, s, x, y, o = {}) {
  const size = o.size || 22;
  const w = D.measure(c, s, { font: o.font || 'ArchivoBlack', size, ls: o.ls || 0 });
  c.fillStyle = o.bg || C.green; c.fillRect(x - 6, y - size * 0.95, w + 12, size * 1.2);
  D.txt(c, s, x, y, { font: o.font || 'ArchivoBlack', size, color: o.fg || '#000', ls: o.ls || 0 });
  return w + 12;
}
// pseudo random data columns
export function dataCol(c, x, y, rows, seed, color, size = 11) {
  for (let i = 0; i < rows; i++) D.txt(c, D.hexStr(seed + i * 3, 4) + '  ' + D.numStr(seed + i, 3), x, y + i * size * 1.3, { size, color, ls: 1 });
}
