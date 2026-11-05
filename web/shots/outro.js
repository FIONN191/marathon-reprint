// OUTRO: pixel-block logo assembly, lockup, credits, sign-off
import { THREE, PAL, E, ease, clamp, mix, smooth, layer, V3, hash, rng, noise1, look, blit, D, WLD, field, beatPhase } from '../lib/kit.js';

export function sLogo() {
  let blocks = [], cell = 0, ox = 0, oy = 0, sx0 = 1;
  return {
    init() {
      const cw = 260, ch = 70;
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
      c.fillStyle = '#fff'; c.font = '900 72px SairaXC'; c.textBaseline = 'alphabetic';
      const w = c.measureText('MARATHON').width; const s = (cw - 6) / w; sx0 = s;
      c.save(); c.scale(s, 1); c.fillText('MARATHON', 3 / s, 62); c.restore();
      const d = c.getImageData(0, 0, cw, ch).data;
      cell = 1600 / cw; ox = 960 - 800; oy = 470 - ch * cell / 2;
      const R = rng(71);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (d[(y * cw + x) * 4] > 128) {
        const a = R() * Math.PI * 2, r = 400 + R() * 1400;
        blocks.push({ x: ox + x * cell, y: oy + y * cell, sx: 960 + Math.cos(a) * r, sy: 540 + Math.sin(a) * r * 0.6, d: R() * 0.9 + (x / cw) * 0.5, c: R() < 0.08 ? '#ff3ea5' : R() < 0.12 ? '#f1f1ec' : PAL.lime });
      }
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const L = layer('ui'); const c = L.begin();
      const endFade = smooth(15.2, 16, lb);
      if (lb < 16) {
        if (lb < 2.2) {
          for (const b of blocks) {
            const k = ease((lb - b.d * 0.9) / 0.8, E.outX);
            if (k <= 0) continue;
            const x = mix(b.sx, b.x, k), y = mix(b.sy, b.y, k), s = cell * (k < 1 ? 1.6 - 0.6 * k : 1);
            c.fillStyle = k > 0.98 ? PAL.lime : b.c; c.fillRect(x, y, s + 0.6, s + 0.6);
          }
        } else {
          const gl = lb > 12 && lb < 12.6 ? (hash(frame) - 0.5) * 80 : 0;
          c.save(); c.translate(ox + 3 * cell, oy + 62 * cell); c.scale(sx0, 1);
          D.sliceText(c, 'MARATHON', 0, 0, { font: 'SairaXC', weight: 900, size: 72 * cell, color: PAL.lime }, 8, gl / sx0, frame);
          c.restore();
        }
        const k2 = ease((lb - 2) / 0.6, E.outX);
        if (k2 > 0) {
          c.globalAlpha = k2;
          D.txt(c, 'R E : P R I N T', 960, 700, { font: 'JBM', size: 34, weight: 700, color: '#f1f1ec', align: 'center', ls: 10 });
          D.emblem(c, 960, 180, 52 * k2, PAL.lime);
          c.globalAlpha = 1;
        }
        if (lb > 3) {
          const k3 = ease((lb - 3) / 0.5, E.outX);
          c.globalAlpha = k3;
          D.txt(c, 'マラソン', 800, 800, { font: 'Dela', size: 44, color: '#f1f1ec', align: 'center' });
          D.txt(c, '马拉松', 1120, 800, { font: 'NotoSC', weight: 900, size: 44, color: '#f1f1ec', align: 'center' });
          D.rect(c, 955, 768, 10, 36, PAL.lime);
          c.globalAlpha = 1;
        }
        if (lb >= 4 && lb < 5) { // voice hit: katakana flash
          const k = 1 - (lb - 4);
          D.sliceText(c, 'マラソン', 960, 640, { font: 'Dela', size: 260, color: `rgba(255,62,165,${(k * 0.85).toFixed(3)})`, align: 'center' }, 10, 50 * k, frame);
        }
        if (lb > 5) {
          const k4 = ease((lb - 5) / 1, E.outQ);
          c.globalAlpha = k4 * 0.75;
          D.txt(c, 'A FAN-MADE MOTION PIECE · NOT AFFILIATED WITH BUNGIE, INC. · MARATHON IS A TRADEMARK OF BUNGIE', 960, 960, { size: 12, color: '#f1f1ec', align: 'center', ls: 2 });
          D.txt(c, 'MUSIC · SOUND · MOTION — PROCEDURALLY GENERATED   /   X BOT (MIXAMO) · SCI-FI HELMET (CC0, KHRONOS) · HEAD SCAN “INFINITE” BY LEE PERRY-SMITH (CC BY 3.0)', 960, 986, { size: 11, color: '#9a9ea0', align: 'center', ls: 1.5 });
          c.globalAlpha = 1;
        }
        D.hudCorners(c, { tl: 'UESC MARATHON // RE:PRINT', tr: 'TAU CETI IV · 2893', bl: D.tc(frame), br: 'END OF TRANSMISSION', color: 'rgba(241,241,236,0.8)' });
      } else {
        const blink = Math.floor(lb * 2) % 2 === 0 && lb < 23;
        if (blink) D.txt(c, 'RUN AGAIN_', 960, 552, { font: 'JBM', size: 22, weight: 700, color: PAL.lime, align: 'center', ls: 10 });
      }
      L.end();
      const st = lb > 13.5 && lb < 14.3 ? 1 - (lb - 13.5) / 0.8 : 0;
      const sf = field(WLD.staticMat, 'static', { time: t, amt: 1, tint: V3('#d8dcd8') });
      look({ target: ctx.out, t3d: sf, raw: true, alpha: st * 0.8, bg: '#050506', over: L.tex, grain: 0.03, glitch: lb > 12 && lb < 12.6 ? 0.6 : 0 });
      if (endFade > 0 && lb < 16) { const F = layer('wo'); F.begin(`rgba(0,0,0,${endFade.toFixed(3)})`); F.end(); blit(F.tex, ctx.out); }
    },
  };
}
