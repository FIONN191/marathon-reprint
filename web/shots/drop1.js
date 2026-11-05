// DROP 1 "RUN": title slam, runner echoes, duotone strips, tunnel sprint, poster grid, halftone poster, bullet-time, access denied.
import { THREE, PAL, E, ease, clamp, mix, smooth, fract, layer, V3, hash, rng, noise1, stage, draw3D, lookAt, look, blit, bloom, feedback, D, WLD, S, toScreen, field, pulse, stepIdx, beatPhase, setS, surf, rt } from '../lib/kit.js';
import { runner, head } from '../lib/actors.js';

const PAPER = '#E6E7E3', INK = '#0b0b0c';
export function cropFor(rect, fx = 0.5, fy = 0.5, zoom = 1) { // uvRect keeping aspect for a panel
  const a = rect[2] / rect[3], A0 = 16 / 9;
  let w = 1, h = 1; if (a < A0) w = a / A0; else h = A0 / a;
  w /= zoom; h /= zoom;
  return [clamp(fx - w / 2, 0, 1 - w), clamp(fy - h / 2, 0, 1 - h), w, h];
}

// ---------------------------------------------------------------- S09 TITLE SLAM
export function sTitle() {
  return {
    render(ctx) {
      const { lb, frame } = ctx;
      const beat = Math.floor(lb), ph = lb - beat;
      const kick = Math.exp(-ph / 0.12);
      const inv = lb >= 4 && lb < 6 && beat % 2 === 1;
      const bg = inv ? INK : PAL.lime, ink = inv ? PAL.lime : INK;
      const U = layer('under'); const c = U.begin();
      D.crossField(c, 80, 80, 1760, 920, 160, 5, inv ? 'rgba(210,255,0,0.35)' : 'rgba(0,0,0,0.25)');
      // word
      const slam = ease(lb / 0.6, E.outX);
      const zoomOut = lb >= 6 ? ease((lb - 6) / 2, E.inX) : 0;
      const size = 470 * mix(1.7, 1, slam) * (1 + 0.025 * kick) * (1 + zoomOut * 40);
      const split = (lb >= 2 && lb < 3) ? ease((lb - 2) / 0.25, E.outX) * (1 - ease((lb - 2.75) / 0.25)) : 0;
      const oy = 540 + size * 0.36;
      const opts = { font: 'SairaXC', weight: 900, size, color: ink, align: 'center', ls: size * 0.02 };
      // zoom target: the "O" counter (approx 0.72 of word width)
      const ox = 960 + (zoomOut > 0 ? -(size * 2.05) * 0.22 * zoomOut * 0 : 0);
      c.save();
      if (zoomOut > 0) { c.translate(960, 540); c.translate(-(size * 0.95) * 0.0, 0); c.translate(-960, -540); }
      if (split > 0) {
        c.save(); c.beginPath(); c.rect(0, 0, 1920, oy - size * 0.36); c.clip(); D.txt(c, 'MARATHON', ox - 140 * split, oy, opts); c.restore();
        c.save(); c.beginPath(); c.rect(0, oy - size * 0.36, 1920, 1080); c.clip(); D.txt(c, 'MARATHON', ox + 180 * split, oy, opts); c.restore();
      } else D.sliceText(c, 'MARATHON', ox, oy, opts, 12, (lb < 1 ? 120 * (1 - slam) : 0) + 40 * kick * (lb > 1 ? 1 : 0), beat * 7 + (frame % 3));
      c.restore();
      U.end();
      const O = layer('ui'); const o = O.begin();
      if (lb < 6) {
        D.txt(o, 'UESC // TAU CETI IV // 2893', 80, 110, { size: 16, color: ink, ls: 4, weight: 700 });
        D.txt(o, 'RE:PRINT', 1840, 110, { size: 16, color: ink, ls: 6, weight: 700, align: 'right' });
        D.txt(o, 'マラソン', 80, 1000, { font: 'Dela', size: 44, color: ink });
        D.txt(o, '马拉松', 300, 1000, { font: 'NotoSC', weight: 900, size: 44, color: ink });
        D.barcode(o, 1560, 960, 280, 44, 5, ink);
        D.txt(o, 'SHELL 0071 · CADENCE 150 · ' + D.hexStr(beat + 3, 8), 1840, 1030, { size: 12, color: ink, ls: 2, align: 'right' });
        if (lb > 4) D.emblem(o, 960, 150, 42, ink);
        for (let i = 0; i < 4; i++) D.rect(o, 80 + i * 26, 140, 18, 18, i <= beat % 4 ? ink : 'rgba(0,0,0,0)');
      }
      O.end();
      look({ target: ctx.out, bg: zoomOut > 0.85 ? INK : bg, under: U.tex, over: O.tex, rgb: 8 * kick, grain: 0.03, glitch: lb < 0.3 ? 0.5 : 0 });
    },
  };
}

// ---------------------------------------------------------------- S10 RUNNER ECHOES
export function sEchoes() {
  let st, R;
  const TINTS = ['#d2ff00', '#ff3ea5', '#2130ff', '#35f2ff'];
  return {
    init() { st = stage({ env: true, key: 2.2, rim: 4 }); R = runner(); R.use('shell'); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t, frame } = ctx;
      R.runBeats(lb + 0.1);
      R.root.rotation.y = Math.PI / 2; R.root.position.set(0, 0, 0);
      const beat = Math.floor(lb);
      const ang = lb < 4 ? 0 : [0.6, -0.5, 2.6, 0.25][beat % 4];
      const dist = lb < 4 ? 4.2 : [2.6, 3.0, 3.4, 2.2][beat % 4];
      const h = lb < 4 ? 1.0 : [0.6, 1.6, 1.0, 0.4][beat % 4];
      lookAt(st.cam, [Math.sin(ang) * dist, h, Math.cos(ang) * dist], [0, 0.95, 0]); st.cam.fov = 34; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      // echo trails: silhouette into feedback, tinted and shifted
      R.use('flat', { colA: TINTS[beat % 4] });
      const sil = draw3D(st.scene, st.cam, '3d_b');
      R.use('shell');
      const tr = feedback(sil, { decay: 0.86, shift: [lb < 4 ? 0.006 : 0.0, 0], zoom: lb < 4 ? 1 : 1.012, mode: 1, reset: lb < 0.05 });
      const U = layer('under'); const c = U.begin();
      const off = t * 2400;
      D.ticker(c, 'RUN RUN RUN ', 690, off, { font: 'SairaXC', weight: 900, size: 520, color: null, stroke: 'rgba(240,240,236,0.22)', lw: 2, gap: 0 });
      // speed lines
      const R2 = rng(beat + 1);
      for (let i = 0; i < 40; i++) { const y = R2() * 1080, len = 200 + R2() * 700, x = ((R2() * 3000 - t * (3000 + R2() * 2000)) % 2600 + 2600) % 2600 - 300; D.rect(c, x, y, len, R2() < 0.1 ? 3 : 1, `rgba(240,240,236,${0.1 + R2() * 0.35})`); }
      // treadmill floor ticks
      const gy = toScreen(new THREE.Vector3(0, 0, 0), st.cam).y;
      if (lb < 4) { D.line(c, 0, gy, 1920, gy, 'rgba(240,240,236,0.5)', 1); for (let x = -(t * 1400) % 60; x < 1920; x += 60) D.rect(c, x, gy, 2, 10, 'rgba(240,240,236,0.5)'); }
      U.end();
      const O = layer('ui'); const o = O.begin();
      D.txt(o, 'CADENCE', 110, 880, { size: 14, color: PAL.grey, ls: 3 });
      D.txt(o, String(150 + Math.floor(noise1(t * 3) * 4)), 110, 1000, { font: 'SairaXC', weight: 900, size: 140, color: PAL.lime });
      D.txt(o, 'SPM', 300, 1000, { size: 18, color: PAL.lime, ls: 3, weight: 700 });
      D.hudCorners(o, { tl: 'RUNNER 0071 // ONLINE', tr: 'VEL ' + (7.4 + noise1(t) * 0.3).toFixed(2) + ' M/S', bl: D.tc(frame), br: 'TAU CETI IV', color: '#f1f1ec' });
      O.end();
      // composite: bg -> ticker -> trails(raw) -> shell (tonemapped) -> ui
      look({ target: rt('tmpA', { depth: false }), t3d: tr, raw: true, bg: '#050506', under: U.tex, grain: 0 });
      look({ target: ctx.out, t3d: t3, under: rt('tmpA', { depth: false }).texture, over: O.tex, exposure: 1.0, grain: 0.035 });
    },
  };
}

// ---------------------------------------------------------------- S11 DUOTONE STRIPS
export function sStrips() {
  let st, R;
  const PALS = [['#1a0803', '#ff5a1f'], ['#121517', '#aab3b8'], ['#171200', '#ffd400'], ['#0e0820', '#9b7bff'], ['#02140f', '#19c6a4'], ['#050a22', '#4a6bff']];
  return {
    init() { st = stage({ env: true, key: 2.5, rim: 3 }); R = runner(); R.use('shell'); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t, frame } = ctx;
      R.runBeats(lb);
      R.root.rotation.y = Math.PI / 2;
      const n = 5, gap = 10, bh = (1080 - gap * (n + 1)) / n;
      const beat = Math.floor(lb);
      const O = layer('ui'); const o = O.begin();
      const target = rt('stripOut', { depth: false });
      look({ target, bg: '#000000' });
      for (let i = 0; i < n; i++) {
        const k = (i + beat) % 6;
        const rr = rng(i * 13 + Math.floor((lb + i * 0.37) / 2) * 7);
        const views = [
          { p: [0.9, 0.35, 1.2], l: [0, 0.3, 0], f: 30 }, { p: [0.5, 1.55, 0.7], l: [0, 1.5, 0], f: 26 }, { p: [3.4, 1.0, 0.3], l: [0, 0.95, 0], f: 32 },
          { p: [-0.4, 1.1, 0.9], l: [0, 1.1, 0], f: 28 }, { p: [0.2, 0.1, 1.4], l: [0, 0.15, 0.1], f: 34 }, { p: [2.0, 1.4, -1.2], l: [0, 1.2, 0], f: 30 },
        ];
        const shift = Math.floor(rng(Math.floor((lb + i * 0.37) / 2) * 7 + 3)() * 6);
        const v = views[(i + shift) % views.length];
        const drift = (lb % 2) * 0.08;
        lookAt(st.cam, [v.p[0] + drift, v.p[1], v.p[2]], v.l); st.cam.fov = v.f; st.cam.updateProjectionMatrix();
        const t3 = draw3D(st.scene, st.cam);
        const y = gap + i * (bh + gap);
        const rect = [0, y, 1920, bh];
        const [ca, cb] = PALS[k];
        look({ target, t3d: t3, rect, uvRect: cropFor(rect, 0.5, 0.5, 1), mode: 1, colA: ca, colB: cb, bg: ca, contrast: 1.2, exposure: 0.9, lumMin: 0.15, lumMax: 0.95, clear: false });
        // band HUD
        D.rect(o, 1636, y + 12, 250, 116, 'rgba(0,0,0,0.55)');
        D.txt(o, 'RE:PRINT', 1650, y + 44, { font: 'Silkscreen', size: 30, color: cb });
        D.dataBlock(o, 1650, y + 72, [`[CAM 0${i + 1}] MAG ${(2 + rr() * 8).toFixed(0)}X`, `CADENCE: 150 SPM`, `SEQ ${2893}.${String(frame * 7 + i * 131).padStart(5, '0')}`], { size: 12, color: cb, ls: 1 });
        D.crosshair(o, 1870, y + bh / 2, 9, cb, 1.5);
        D.txt(o, String(i + 1).padStart(2, '0'), 40, y + 44, { size: 14, color: cb, weight: 700, ls: 2 });
      }
      O.end();
      look({ target: ctx.out, t3d: target.texture, raw: true, over: O.tex, grain: 0.035 });
    },
  };
}

// ---------------------------------------------------------------- S12 TUNNEL SPRINT
export function sTunnel() {
  let st, tun, R;
  return {
    init() {
      st = stage({ lights: false });
      tun = WLD.makeTunnel({ count: 60, gap: 2.0, colA: PAL.red, colB: PAL.cyan, light: PAL.lime });
      st.scene.add(tun);
      st.scene.fog = new THREE.Fog(0xf4f4ef, 8, 70);
      R = runner(); R.use('flat', { colA: '#050506', rimCol: PAL.lime, rimAmt: 0.8, rimPow: 2.5 }); st.scene.add(R.root);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const speed = 11 + 9 * ease(Math.max(0, lb - 5) / 3, E.inQ);
      const z = -(lb * 0.4 * 11 + Math.max(0, lb - 5) ** 2 * 0.9);
      const loop = tun.userData.gap * 20; const zz = ((z % loop) + loop) % loop;
      tun.position.z = zz;
      const bob = Math.abs(Math.sin(lb * Math.PI)) * 0.06;
      st.cam.position.set(Math.sin(t * 1.3) * 0.15, -0.25 + bob, 0);
      st.cam.rotation.set(0, 0, Math.sin(t * 0.9) * 0.08 + (beatPhase(lb, 4) < 0.1 ? 0.02 : 0));
      st.cam.fov = 70 + 12 * ease(Math.max(0, lb - 5) / 3); st.cam.updateProjectionMatrix();
      R.runBeats(lb * 1.5); R.root.rotation.y = Math.PI; R.root.position.set(0.1, -1.2, -4.2 + Math.sin(t) * 0.2); R.root.scale.setScalar(1);
      R.root.visible = lb < 6;
      const t3 = draw3D(st.scene, st.cam);
      const BL = bloom(t3, 0.9);
      const O = layer('ui'); const o = O.begin();
      D.brackets(o, 960 - 110, 540 - 110, 220, 220, 20, PAL.lime, 2); D.crosshair(o, 960, 540, 12, PAL.lime, 1.5);
      D.ring(o, 960, 540, 180, { ticks: 60, rot: t * 0.8, len: 6, major: 5, color: 'rgba(210,255,0,0.6)', lw: 1.2, circle: false });
      D.txt(o, `DEPTH ${Math.abs(z * 10).toFixed(0).padStart(5, '0')} M`, 960, 800, { size: 16, color: PAL.lime, ls: 3, align: 'center', weight: 700 });
      D.ticker(o, 'RUN — ランナー — RUN — 奔跑 — ', 1030, t * 900, { font: 'JBM', size: 22, weight: 700, color: PAL.lime, gap: 20, ls: 4 });
      D.rect(o, 0, 995, 1920, 2, PAL.lime);
      D.hudCorners(o, { tl: 'SECTOR 07 // SERVICE SPINE', tr: `SPD ${speed.toFixed(1)}`, bl: D.tc(frame), br: 'PURSUIT', color: '#f1f1ec' });
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, over: O.tex, bloomTex: BL, bloom: 0.8, rgb: 3 + 6 * smooth(5, 8, lb), grain: 0.035 });
    },
  };
}

// ---------------------------------------------------------------- S13 POSTER GRID
export function sGrid() {
  let stR, R, stP, planet, stH, H, hmat;
  const LAYOUTS = [
    [[60, 60, 800, 960], [880, 60, 980, 420], [880, 500, 480, 520], [1380, 500, 480, 250], [1380, 770, 480, 250]],
    [[1060, 60, 800, 960], [60, 600, 980, 420], [560, 60, 480, 520], [60, 60, 480, 250], [60, 330, 480, 250]],
    [[560, 60, 800, 960], [60, 60, 480, 960], [1380, 60, 480, 520], [1380, 600, 480, 200], [1380, 820, 480, 200]],
    [[60, 60, 1300, 600], [60, 680, 640, 340], [720, 680, 640, 340], [1380, 60, 480, 480], [1380, 560, 480, 460]],
  ];
  return {
    init() {
      stR = stage({ lights: false }); R = runner(); R.use('toon', { colA: '#000000', colB: '#4a4d50', colC: '#a8abad', rimAmt: 0 }); stR.scene.add(R.root);
      stP = stage({ lights: false }); planet = WLD.makePlanet({ ocean: '#123a40', land: '#5c6b4e', land2: '#b8ab8c', clouds: 0.9 }); stP.scene.add(planet);
      stH = stage({ lights: false }); H = head(); hmat = surf('contour', { colA: PAL.lime, colB: '#040405', freq: 80, thick: 0.75, band: 1, side: THREE.DoubleSide }); H.setMat(hmat); stH.scene.add(H.root);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const li = Math.floor(lb / 2) % LAYOUTS.length, prev = (li + LAYOUTS.length - 1) % LAYOUTS.length;
      const k = lb < 2 ? 1 : ease((lb % 2) / 0.35, E.outX);
      const rects = LAYOUTS[li].map((r, i) => r.map((v, j) => mix(LAYOUTS[prev][i][j], v, k)));
      const target = rt('gridOut', { depth: false });
      look({ target, bg: PAPER });
      // P1 runner dither
      R.runBeats(lb); R.root.rotation.y = Math.PI / 2 + Math.sin(t * 0.5) * 0.4;
      lookAt(stR.cam, [0, 1.0, 3.3], [0, 0.95, 0]); stR.cam.fov = 36; stR.cam.updateProjectionMatrix();
      const tr = draw3D(stR.scene, stR.cam);
      look({ target, t3d: tr, rect: rects[0], uvRect: cropFor(rects[0]), raw: true, mode: 3, dLevels: 2, dScale: 3, colA: INK, colB: '#d9dad5', bg: '#d9dad5', clear: false });
      // P2 planet
      const pm = planet.userData.mat; pm.uniforms.time.value = t; pm.uniforms.spin.value = t * 0.2;
      lookAt(stP.cam, [0, 0, 2.3], [0, 0, 0]); stP.cam.fov = 40; stP.cam.updateProjectionMatrix();
      const tp = draw3D(stP.scene, stP.cam);
      look({ target, t3d: tp, rect: rects[1], uvRect: cropFor(rects[1], 0.5, 0.5, 0.9), raw: true, mode: 3, dLevels: 3, dScale: 2, colA: INK, colB: '#44580a', colC: PAL.lime, bg: INK, clear: false });
      // P3 head
      H.root.rotation.set(0, t * 0.8, 0); setS(hmat, { time: t });
      lookAt(stH.cam, [0, 0, 1.5], [0, 0, 0]); stH.cam.fov = 40; stH.cam.updateProjectionMatrix();
      const th = draw3D(stH.scene, stH.cam);
      look({ target, t3d: th, rect: rects[2], uvRect: cropFor(rects[2], 0.5, 0.5, 1.2), raw: true, bg: INK, clear: false });
      look({ target: ctx.out, t3d: target.texture, raw: true, grain: 0 });
      // 2D panels (type) over everything
      const O = layer('ui'); const o = O.begin();
      const [x3, y3, w3, h3] = rects[3]; D.rect(o, x3, y3, w3, h3, PAL.lime);
      const fs = Math.min(D.fitSize(o, '2893', w3 - 40, { font: 'SairaXC', weight: 900 }), h3 * 1.1);
      D.txt(o, '2893', x3 + 20, y3 + h3 - 22, { font: 'SairaXC', weight: 900, size: fs, color: INK });
      const [x4, y4, w4, h4] = rects[4]; D.rect(o, x4, y4, w4, h4, INK);
      D.barcode(o, x4 + 24, y4 + 24, w4 - 48, h4 * 0.35, 77 + Math.floor(lb), '#f1f1ec');
      D.dataBlock(o, x4 + 24, y4 + h4 * 0.35 + 56, ['UESC MARATHON / RE:PRINT', 'RUNNER SHELL 0071', 'TAU CETI IV · ' + D.tc(frame)], { size: 13, color: '#f1f1ec', ls: 1.5 });
      rects.slice(0, 3).forEach(([x, y, w, h], i) => { D.txt(o, ['FIG.01 RUNNER', 'FIG.02 TAU CETI IV', 'FIG.03 NEURAL MAP'][i], x + 16, y + 30, { size: 13, weight: 700, ls: 2, color: i === 0 ? INK : '#f1f1ec' }); D.crosshair(o, x + w - 20, y + 20, 7, i === 0 ? INK : '#f1f1ec'); });
      D.txt(o, 'マラソン', rects[0][0] + 16, rects[0][1] + rects[0][3] - 24, { font: 'Dela', size: 64, color: INK });
      O.end();
      blit(O.tex, ctx.out);
    },
  };
}

// ---------------------------------------------------------------- S14 HALFTONE POSTER (blue dots + red type + star)
export function sPoster() {
  let st, R;
  return {
    init() { st = stage({ env: true, key: 2.6, rim: 1.5 }); R = runner(); R.use('shell'); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t, frame } = ctx;
      R.runBeats(lb * 0.5 + 0.3); R.root.rotation.y = 0.5 + lb * 0.03;
      lookAt(st.cam, [0.3, 1.25, 2.9 - lb * 0.06], [0.15, 0.95, 0]); st.cam.fov = 36; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const kick = S.env(S.KICKS, ctx.b, 0.18);
      const U = layer('under'); const c = U.begin();
      const RED = '#FF2B14';
      const typed = D.typewriter('THE BODY IS BORROWED. THE RUN IS YOURS.', lb / 2.5);
      D.txt(c, typed, 70, 90, { font: 'JBM', size: 34, weight: 700, color: RED, ls: 2 });
      D.dataBlock(c, 1400, 70, ['CONCEPT ARTWORK (C)', 'UESC / TC-IV / 2893', 'SHELL 0071 · UNIT RE:PRINT'], { size: 11, color: RED, ls: 1.5 });
      D.barcode(c, 1700, 60, 150, 30, 31, RED);
      c.save(); c.translate(0, 0); c.scale(1, 1.25);
      const fs = D.fitSize(c, 'MARATHON', 1800, { font: 'SairaXC', weight: 900 });
      D.txt(c, 'MARATHON', 960, 700 / 1.25 + fs * 0.1, { font: 'SairaXC', weight: 900, size: fs, color: RED, align: 'center', ls: 6 });
      c.restore();
      D.emblem(c, 1210, 300, 34, RED); D.txt(c, 'マラソン', 1260, 324, { font: 'Dela', size: 66, color: RED });
      D.txt(c, 'FORM/FUNCTION 07', 70, 1030, { size: 12, color: RED, ls: 2 });
      U.end();
      const O = layer('ui'); const o = O.begin();
      const sr = 210 + 110 * kick + lb * 8;
      o.save(); o.translate(300, 820); o.rotate(lb * 0.05); D.star4(o, 0, 0, sr, 0.07, RED); o.restore();
      D.rect(o, 0, 695 + 0 * kick, 560 - sr * 0.1, 0, RED);
      O.end();
      look({ target: ctx.out, t3d: t3, mode: 2, htTrans: true, htSize: 8, htAngle: 0.35, colA: '#1f2fff', exposure: 0.22, contrast: 1.5, gamma: 1.5, bg: '#EEEEEA', under: U.tex, over: O.tex, grain: 0.04 });
    },
  };
}

// ---------------------------------------------------------------- S15 BULLET-TIME ORBIT
export function sOrbit() {
  let st, R;
  const LOOKS = [
    { mat: 'contour', o: { colA: PAL.lime, colB: '#050506', freq: 70, thick: 0.72 }, bg: '#050506', ink: '#f1f1ec' },
    { mat: 'dots', o: { colA: INK, colB: PAL.lime, dotScale: 55 }, bg: PAL.lime, ink: INK },
    { mat: 'toon', o: { colA: '#0b0b0c', colB: '#ff3ea5', colC: '#f1f1ec', rimCol: PAL.lime, rimAmt: 1 }, bg: '#1a22d8', ink: '#f1f1ec' },
    { mat: 'normal', o: { colA: PAL.lime, colB: '#2130ff', colC: '#ff3ea5' }, bg: '#0b0b0c', ink: PAL.lime },
  ];
  return {
    init() { st = stage({ lights: false }); R = runner(); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const li = Math.floor(lb / 2) % 4; const L0 = LOOKS[li];
      R.use(L0.mat, L0.o).pose('run', 0.28).time(t);
      R.root.rotation.y = Math.PI / 2;
      const a = ease(lb / 8, E.ioC) * Math.PI * 2.2 - 0.6 + Math.sin(lb * Math.PI) * 0.02;
      const d = 2.9 - Math.sin(lb / 8 * Math.PI) * 0.6;
      lookAt(st.cam, [Math.sin(a) * d, 1.0 + Math.sin(lb * 0.4) * 0.3, Math.cos(a) * d], [0, 0.95, 0]); st.cam.fov = 36; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const o = O.begin();
      const bones = [['mixamorigHead', 'OPTICS', 'OK'], ['mixamorigLeftForeArm', 'ACTUATOR L', '98.2'], ['mixamorigRightUpLeg', 'HIP DRIVE', '150 SPM'], ['mixamorigLeftFoot', 'CONTACT', 'T+0.04'], ['mixamorigSpine2', 'CORE', 'SYNC']];
      bones.forEach(([bn, l1, l2], i) => {
        const b = R.ch.root.getObjectByName(bn); if (!b) return;
        const p = toScreen(b.getWorldPosition(new THREE.Vector3()), st.cam);
        const side = p.x < 960 ? -1 : 1; const tx = p.x + side * 180, ty = p.y - 60 + i * 8;
        D.crosshair(o, p.x, p.y, 6, L0.ink, 1.5); D.line(o, p.x, p.y, tx, ty, L0.ink, 1); D.line(o, tx, ty, tx + side * 120, ty, L0.ink, 1);
        D.txt(o, l1, tx + side * (side > 0 ? 4 : 120), ty - 8, { size: 12, color: L0.ink, ls: 2, weight: 700 });
        D.txt(o, l2, tx + side * (side > 0 ? 4 : 120), ty + 18, { size: 12, color: L0.ink, ls: 2 });
      });
      o.save(); o.strokeStyle = L0.ink; o.globalAlpha = 0.5; o.lineWidth = 1.2; const g = toScreen(new THREE.Vector3(0, 0, 0), st.cam);
      o.beginPath(); o.ellipse(g.x, g.y, 420, 90, 0, 0, Math.PI * 2); o.stroke(); o.beginPath(); o.ellipse(g.x, g.y, 520, 112, 0, a, a + 1.2); o.stroke(); o.restore();
      D.txt(o, 'T = 0.000 S', 110, 150, { font: 'SairaXC', weight: 900, size: 90, color: L0.ink });
      D.txt(o, 'FRAME HOLD // BULLET TIME ANALYSIS', 116, 186, { size: 14, color: L0.ink, ls: 3 });
      D.hudCorners(o, { tl: 'ORBIT CAM', tr: `AZ ${(a * 57.3 % 360).toFixed(1)}°`, bl: D.tc(frame), br: ['CONTOUR', 'LATTICE', 'TOON', 'SPECTRAL'][li], color: L0.ink });
      O.end();
      const flash = beatPhase(lb) < 0.04;
      look({ target: ctx.out, t3d: t3, raw: true, bg: L0.bg, over: O.tex, grain: 0.035, rgb: flash ? 14 : 2 });
    },
  };
}

// ---------------------------------------------------------------- S16 ACCESS DENIED
export function sDenied() {
  let st, R;
  return {
    init() { st = stage({ lights: false }); R = runner(); R.use('flat', { colA: '#0a0000' }); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const hit = smooth(4, 7.5, lb);
      R.runBeats(lb * (1 - hit * 0.8)); R.root.rotation.y = Math.PI / 2 - 0.3; R.root.rotation.z = hit * 0.4;
      lookAt(st.cam, [0.4, 1.0, 3.4], [0.2, 0.95, 0]); st.cam.fov = 34; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const U = layer('under'); const c = U.begin();
      const g = c.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, '#ff2d55'); g.addColorStop(1, '#b3001b');
      c.fillStyle = g; c.fillRect(0, 0, 1920, 1080);
      for (let y = 0; y < 1080; y += 6) D.rect(c, 0, y, 1920, 2, 'rgba(0,0,0,0.12)');
      const beat = Math.floor(lb);
      const jit = (hash(frame * 3.1) - 0.5) * 30 * (lb > 4 ? 1 : 0.3);
      D.sliceText(c, 'ACCESS:DENIED', 980 + jit, 470, { font: 'Silkscreen', size: 190, color: '#ffe3e8', align: 'center', ls: 4 }, 10, 18 + 60 * hit, frame);
      D.hazard(c, 0, 560 - 30 * Math.sin(lb), 1920, 44, 24, '#140003', '#ff2d55', t * 300);
      D.dataBlock(c, 110, 700, ['[ SHELL DEATH LOG ]', 'SHELL_ID ...... 0071', 'INTEGRITY ..... ' + Math.max(0, Math.floor(100 - lb * 12.5)) + '%', 'THREAT_ID ..... [REDACTED]', 'CAUSE ......... [REDACTED]', 'RECOVERY ...... PENDING'], { size: 20, color: '#ffe3e8', ls: 2, weight: 700 });
      D.txt(c, 'アクセス拒否', 1810, 1010, { font: 'DotGothic', size: 54, color: '#ffe3e8', align: 'right' });
      U.end();
      const O = layer('ui'); const o = O.begin();
      D.hudCorners(o, { tl: 'SECURITY // UESC', tr: 'ALERT LV.' + (3 + Math.floor(lb / 2)), bl: D.tc(frame), br: 'LOCKDOWN', color: '#ffe3e8' });
      if (beat % 2 === 0 || lb > 4) D.brackets(o, 1150, 200, 520, 760, 30, '#ffe3e8', 3);
      O.end();
      const px = lb > 6 ? Math.floor(mix(2, 48, smooth(6, 7.6, lb))) : 0;
      look({ target: ctx.out, t3d: t3, raw: true, alpha: 1, bg: '#b3001b', under: U.tex, over: O.tex, pixel: px, glitch: 0.2 + 0.6 * hit, rgb: 6 + 20 * hit, grain: 0.05, contrast: 1 + hit * 0.3 });
    },
  };
}
