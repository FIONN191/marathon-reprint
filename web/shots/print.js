// PRINT: bio-print chamber -> neural head map -> detail montage -> accelerating strobe
import { THREE, PAL, E, ease, clamp, mix, smooth, layer, V3, hash, rng, noise1, stage, draw3D, lookAt, look, blit, bloom, D, WLD, toScreen, field, pulse, stepIdx, beatPhase, setS, surf, A } from '../lib/kit.js';
import { runner, head } from '../lib/actors.js';

const PAPER = '#E6E7E3';

// ---------------------------------------------------------------- S05 BIO-PRINT CHAMBER
export function sChamber() {
  let st, R;
  const CX = 700, CY = 540, CR = 392;
  return {
    init() {
      st = stage({ lights: false });
      R = runner(); R.use('print'); st.scene.add(R.root);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      R.pose('idle', 0.4 + t * 0.2).time(t);
      const clipY = mix(-0.02, 1.32, ease(lb / 8, E.ioQ)) + 0.02 * Math.sin(t * 2);
      R.set('print', { clipY, lightDir: [0.4, 0.7, 0.8], glow: 1.5 });
      lookAt(st.cam, [0.0, 0.9, 2.75 - lb * 0.03], [0.4, 0.9, 0]); st.cam.fov = 38; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const gel = field(WLD.gelMat, 'gel', { time: t, c1: V3('#7aa600'), c2: V3('#d9ff3a'), c3: V3('#f7ffe0'), bubbles: 1 });
      // back: room graphics
      const B = layer('back'); const b = B.begin();
      D.grid(b, 0, 0, 1920, 1080, 60, 'rgba(0,0,0,0.06)');
      D.hazard(b, 0, 930, 1920, 150, 26, '#101012', PAPER, t * 40);
      D.rect(b, 0, 922, 1920, 8, '#101012');
      D.txt(b, '07', 1280, 900, { font: 'SairaXC', weight: 900, size: 520, color: 'rgba(0,0,0,0.05)' });
      D.dotGrid(b, 1180, 150, 18, 4, 16, 1.6, 'rgba(0,0,0,0.35)');
      B.end();
      // mask: porthole circle
      const Mk = layer('mask'); const m = Mk.begin(); m.fillStyle = '#fff'; m.beginPath(); m.arc(CX, CY, CR, 0, Math.PI * 2); m.fill(); Mk.end();
      // over: porthole ring + UI
      const O = layer('ui'); const c = O.begin();
      c.lineWidth = 34; c.strokeStyle = '#1a1b1d'; c.beginPath(); c.arc(CX, CY, CR + 17, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 3; c.strokeStyle = '#6d7174'; c.beginPath(); c.arc(CX, CY, CR + 36, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; D.rect(c, CX + Math.cos(a) * (CR + 17) - 4, CY + Math.sin(a) * (CR + 17) - 4, 8, 8, '#8d9196'); }
      D.hazard(c, CX - CR * 0.62, CY + CR * 0.78, CR * 1.24, 40, 14, '#101012', PAPER, 0, -0.785);
      // laser nozzle line at clip height
      const lp = toScreen(new THREE.Vector3(0, clipY, 0), st.cam);
      c.save(); c.beginPath(); c.arc(CX, CY, CR, 0, Math.PI * 2); c.clip();
      D.line(c, CX - CR, lp.y, CX + CR, lp.y, 'rgba(255,255,255,0.9)', 1.2);
      const nx = lp.x + Math.sin(t * 9) * 120;
      D.rect(c, nx - 18, lp.y - 34, 36, 26, '#141416'); D.rect(c, nx - 3, lp.y - 8, 6, 8, PAL.lime);
      c.restore();
      D.line(c, CX + CR + 40, lp.y, 1160, lp.y, '#101012', 1.2);
      D.txt(c, `Z ${(clipY * 1000).toFixed(1)} MM`, 1170, lp.y + 5, { size: 14, color: '#101012', ls: 1.5, weight: 700 });
      // right column
      const pc = Math.floor(clamp(clipY / 1.8) * 100);
      D.txt(c, 'BIO-PRINT', 1170, 250, { font: 'SairaXC', weight: 900, size: 150, color: '#101012', ls: 2 });
      D.txt(c, 'RUNNER SHELL // UNIT 0071', 1176, 292, { size: 18, color: '#101012', ls: 3, weight: 700 });
      const rows = [['LAYER', `${String(Math.floor(clipY * 1066)).padStart(4, '0')} / 1920`], ['GEL TEMP', `${(36.6 + Math.sin(t) * 0.05).toFixed(2)} °C`], ['NOZZLE', '0.04 MM / 7 AX'], ['MATERIAL', 'SYNTH-DERM / CL.12'], ['STATUS', 'PRINTING']];
      rows.forEach(([k, v], i) => { D.txt(c, k, 1176, 360 + i * 30, { size: 15, color: '#5b5f62', ls: 2 }); D.txt(c, v, 1420, 360 + i * 30, { size: 15, color: i === 4 && Math.floor(lb * 2) % 2 ? '#4c7400' : '#101012', ls: 1.5, weight: 700 }); });
      D.progress(c, 1176, 540, 560, 30, pc / 100, { segs: 28, color: '#101012' });
      D.txt(c, String(pc).padStart(3, '0') + '%', 1176, 720, { font: 'SairaXC', weight: 900, size: 170, color: '#101012' });
      D.barcode(c, 1560, 640, 170, 50, 21, '#101012');
      D.hudCorners(c, { tl: 'PRINT BAY 07 // UESC MARATHON', tr: 'CAM B', bl: D.tc(frame), br: 'BIO-FAB', color: '#101012' });
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, bg: PAPER, back: B.tex, under: gel, mask: Mk.tex, over: O.tex, grain: 0.03 });
    },
  };
}

// ---------------------------------------------------------------- S06 NEURAL HEAD MAP
export function sHead() {
  let st, H, mat, glowMat;
  return {
    init() {
      st = stage({ lights: false });
      H = head(); st.scene.add(H.root);
      mat = surf('contour', { colA: PAL.lime, colB: '#040405', freq: 95, thick: 0.78, rimCol: PAL.lime, rimAmt: 0.35, glow: 0.4, band: 1, side: THREE.DoubleSide });
      H.setMat(mat);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const yaw = mix(-0.95, 0.35, ease(lb / 8, E.ioQ));
      H.root.rotation.set(0.08 + Math.sin(t * 0.7) * 0.03, yaw, 0.02);
      H.root.position.set(0, 0, 0);
      const rev = mix(0.62, -0.62, ease(lb / 3.2, E.outC));
      setS(mat, { time: t, speed: -0.6, revealY: rev, lightDir: [0.6, 0.5, 0.7], lineDir: [0, 1, 0.12] });
      lookAt(st.cam, [0, 0.02, 1.55 - lb * 0.02], [-0.28, 0.0, 0]); st.cam.fov = 38; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const BL = bloom(t3, 0.5);
      const O = layer('ui'); const c = O.begin();
      const p = clamp(lb / 7);
      D.txt(c, 'NEURAL MAP', 110, 240, { font: 'SairaXC', weight: 900, size: 120, color: PAL.white, ls: 2 });
      D.txt(c, 'CONSCIOUSNESS TRANSFER // 0071', 116, 285, { size: 17, color: PAL.lime, ls: 3, weight: 700 });
      D.progress(c, 116, 318, 420, 14, 0.12 + p * 0.5, { color: PAL.lime });
      D.txt(c, `SYNC ${Math.floor(12 + p * 50)}%`, 548, 331, { size: 14, color: PAL.lime, ls: 2 });
      const labels = [[new THREE.Vector3(0.14, 0.12, 0.38), 'OCULAR ARRAY', 'CALIBRATED', 1.2], [new THREE.Vector3(0.28, 0.25, 0.1), 'CORTEX LINK', '61% / DEGRADED', 2.2], [new THREE.Vector3(0.05, -0.2, 0.42), 'VOCAL SYNTH', 'OFFLINE', 3.2], [new THREE.Vector3(-0.2, 0.36, 0.0), 'MEMORY', 'FRAGMENTED', 4.2]];
      labels.forEach(([v, a, b2, st2], i) => {
        if (lb < st2) return;
        const wv = v.clone().applyMatrix4(H.root.matrixWorld);
        const s = toScreen(wv, st.cam);
        const tx = 1480, ty = 420 + i * 120; const k = ease((lb - st2) * 2);
        D.crosshair(c, s.x, s.y, 7, PAL.white, 1.5);
        D.line(c, s.x, s.y, mix(s.x, tx - 20, k), mix(s.y, ty - 6, k), 'rgba(240,240,236,0.7)', 1);
        if (k > 0.9) { D.txt(c, a, tx, ty, { size: 15, color: PAL.white, ls: 2, weight: 700 }); D.txt(c, b2, tx, ty + 22, { size: 13, color: i === 2 ? PAL.red : PAL.lime, ls: 2 }); }
      });
      D.vtext(c, '意識転送 · 神経写像', 1830, 200, { font: 'DotGothic', size: 30, color: PAL.lime, ls: 8 });
      D.dataBlock(c, 116, 820, ['SRC  T.C.IV / ZONE 07', 'DST  UESC-M / PRINT BAY 07', 'PKT  ' + D.hexStr(Math.floor(lb * 8), 16), 'ERR  0.0' + (Math.floor(lb * 8) % 9) + '%'], { size: 13, color: 'rgba(240,240,236,0.75)', ls: 1.5 });
      D.hudCorners(c, { tl: 'NEURO // SCAN', tr: 'LAYER ' + String(Math.floor(lb * 40)).padStart(3, '0'), bl: D.tc(frame), br: 'UESC ORBITAL', color: PAL.white });
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, bg: '#040405', over: O.tex, bloomTex: BL, bloom: 0.9, grain: 0.035, rgb: 1.2 });
    },
  };
}

// ---------------------------------------------------------------- S07 DETAIL MONTAGE (2-beat cuts)
export function sDetail() {
  let st, R, stP;
  return {
    init() {
      st = stage({ env: true, key: 2.5, rim: 5, hemi: 0.2 });
      st.scene.userData.lights.key.position.set(4, 3, 1);
      R = runner(); st.scene.add(R.root);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const cut = Math.min(3, Math.floor(lb / 2)); const cl = lb - cut * 2;
      const punch = 1 + 0.035 * Math.exp(-beatPhase(lb) / 0.12);
      const O = layer('ui'); const c = O.begin();
      const pcs = [74, 83, 91, 97];
      let bg = '#050506', ink = PAL.white, mode = 0, raw = false, colA, colB, t3;
      R.shell.body.envMapIntensity = cut === 0 ? 0.22 : 0.7; R.shell.joint.envMapIntensity = cut === 0 ? 0.35 : 0.7;
      if (cut === 0) {
        R.use('shell').pose('idle', 1 + t * 0.2);
        const a = -0.6 + cl * 0.18;
        lookAt(st.cam, [Math.sin(a) * 1.1, 1.52, Math.cos(a) * 1.1], [0, 1.38, 0]); st.cam.fov = 30 / punch;
        D.label(c, 'DERMAL SHELL · CLEARCOAT 0.12 · OK', 110, 960, { size: 16 });
      } else if (cut === 1) {
        R.use('dots', { lightDir: [0.5, 0.8, 0.6], dotScale: 70 }).pose('idle', 2 + t * 0.2);
        R.root.rotation.y = cl * 1.2;
        lookAt(st.cam, [0, 1.0, 3.4], [0, 0.92, 0]); st.cam.fov = 34 / punch;
        bg = PAPER; ink = '#101012'; raw = true;
        D.vtext(c, 'LATTICE', 1500, 90, { font: 'SairaXC', weight: 900, size: 230, color: '#101012', ls: 10 });
      } else if (cut === 2) {
        R.use('contour', { lightDir: [0.5, 0.6, 0.7], freq: 160, lineDir: [0.2, 1, 0.1] }).pose('idle', 3 + t * 0.2);
        R.root.rotation.y = 0;
        const hand = new THREE.Vector3(); R.ch.root.getObjectByName('mixamorigRightHand')?.getWorldPosition(hand);
        lookAt(st.cam, [hand.x - 0.35, hand.y + 0.05, hand.z + 0.55], [hand.x, hand.y - 0.02, hand.z]); st.cam.fov = 30 / punch;
        raw = true;
        D.txt(c, 'MOTOR CONTROL · 27 DOF', 110, 960, { size: 16, color: PAL.lime, ls: 3, weight: 700 });
      } else {
        R.use('print', { clipY: 1.62 + cl * 0.06, glow: 1.6, lightDir: [0.4, 0.7, 0.8] }).pose('idle', 4 + t * 0.2);
        R.root.rotation.y = 0.3 - cl * 0.15;
        lookAt(st.cam, [0, 1.2, 3.0 - cl * 0.2], [0, 1.0, 0]); st.cam.fov = 34 / punch;
        raw = true; bg = '#0a0d02';
      }
      st.cam.updateProjectionMatrix(); R.time(t);
      t3 = draw3D(st.scene, st.cam);
      const pc = Math.floor(mix(pcs[cut] - 6, pcs[cut], clamp(cl)));
      D.txt(c, String(pc).padStart(3, '0') + '%', 1810, 1000, { font: 'SairaXC', weight: 900, size: 260, color: cut === 3 ? PAL.lime : ink, align: 'right' });
      D.hudCorners(c, { tl: ['DETAIL 01', 'DETAIL 02', 'DETAIL 03', 'DETAIL 04'][cut] + ' // SHELL 0071', tr: 'PRINT BAY 07', bl: D.tc(frame), br: 'REPRINT', color: ink });
      O.end();
      const gel = cut === 3 ? field(WLD.gelMat, 'gel', { time: t, c1: V3('#1e2e00'), c2: V3('#5f8f00'), c3: V3('#d8ff6a'), bubbles: 1 }) : null;
      look({ target: ctx.out, t3d: t3, raw, bg, under: gel, over: O.tex, exposure: cut === 0 ? 0.85 : 1, contrast: cut === 0 ? 1.1 : 1, grain: 0.035 });
    },
  };
}

// ---------------------------------------------------------------- S08 STROBE (accelerating cuts) -> "RUN."
export function sStrobe() {
  let st, R, stH, H, hmat;
  const CARDS = [
    { at: 0, kind: 'word', bg: PAL.lime, ink: '#0b0b0c', word: 'RE' },
    { at: 1, kind: 'body', bg: '#050506', mat: 'flat', col: '#f1f1ec', word: 'PRINT', wcol: PAL.lime },
    { at: 2, kind: 'half', bg: PAPER, word: 'ランナー', wcol: PAL.red },
    { at: 3, kind: 'head', bg: '#040405' },
    { at: 4, kind: 'word', bg: PAL.lime, ink: '#0b0b0c', word: 'RUN' },
    { at: 4.5, kind: 'word', bg: PAPER, ink: '#0b0b0c', word: 'NER' },
    { at: 5, kind: 'word', bg: PAL.blue, ink: '#f1f1ec', word: '重生', font: 'NotoSC' },
    { at: 5.5, kind: 'hazard' },
    { at: 6, kind: 'body', bg: '#050506', mat: 'xray', word: '', wcol: PAL.lime },
    { at: 6.5, kind: 'word', bg: PAPER, ink: '#0b0b0c', word: '100%' },
    { at: 7, kind: 'run' },
  ];
  return {
    init() {
      st = stage({ lights: false }); R = runner(); st.scene.add(R.root);
      stH = stage({ lights: false }); H = head(); stH.scene.add(H.root);
      hmat = surf('contour', { colA: PAL.lime, colB: '#040405', freq: 80, thick: 0.75, band: 1, rimAmt: 0.3, rimCol: PAL.lime, side: THREE.DoubleSide }); H.setMat(hmat);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      let ci = 0; for (let i = 0; i < CARDS.length; i++) if (lb >= CARDS[i].at) ci = i;
      const cd = CARDS[ci]; const cl = lb - cd.at;
      const O = layer('ui'); const c = O.begin();
      const kick = Math.exp(-cl / 0.1);
      let t3 = null, raw = true, bg = cd.bg || '#050506', mode = 0, colA, colB, under = null;
      const U = layer('under'); const u = U.begin();
      if (cd.kind === 'word') {
        const fs = D.fitSize(u, cd.word, 1700, { font: cd.font || 'SairaXC', weight: 900 });
        const size = Math.min(fs, 900) * (1 + 0.06 * kick);
        D.sliceText(u, cd.word, 960, 540 + size * 0.36, { font: cd.font || 'SairaXC', weight: 900, size, color: cd.ink, align: 'center' }, 10, 60 * kick, frame);
        under = U.tex;
      } else if (cd.kind === 'body' || cd.kind === 'half') {
        R.use(cd.kind === 'half' ? 'toon' : cd.mat, cd.mat === 'flat' ? { colA: cd.col } : undefined).pose('run', ci * 0.13 + cl * 0.05).time(t);
        R.root.rotation.y = Math.PI / 2;
        lookAt(st.cam, [0, 0.95, 3.6], [0, 0.9, 0]); st.cam.fov = 34; st.cam.updateProjectionMatrix();
        t3 = draw3D(st.scene, st.cam);
        if (cd.word) { const fs = D.fitSize(u, cd.word, 1800, { font: cd.kind === 'half' ? 'Dela' : 'SairaXC', weight: 900 }); D.txt(u, cd.word, 960, 540 + fs * 0.35, { font: cd.kind === 'half' ? 'Dela' : 'SairaXC', weight: 900, size: fs, color: cd.wcol, align: 'center' }); }
        under = U.tex;
        if (cd.kind === 'half') { mode = 2; colA = PAL.blue; colB = PAPER; raw = true; }
      } else if (cd.kind === 'head') {
        H.root.rotation.set(0.05, -0.3 + cl * 0.5, 0);
        setS(hmat, { time: t, lightDir: [0.6, 0.5, 0.7] });
        lookAt(stH.cam, [0, 0, 1.45], [0, 0, 0]); stH.cam.fov = 40; stH.cam.updateProjectionMatrix();
        t3 = draw3D(stH.scene, stH.cam);
      } else if (cd.kind === 'hazard') {
        D.hazard(u, 0, 0, 1920, 1080, 90, '#0b0b0c', PAL.lime, t * 900);
        D.rect(u, 560, 470, 800, 140, '#0b0b0c');
        D.txt(u, 'WARNING', 960, 548, { font: 'SairaXC', weight: 900, size: 84, color: PAL.lime, align: 'center', ls: 12 });
        D.txt(u, 'CONSCIOUSNESS LOAD > 100%', 960, 590, { size: 18, color: PAL.lime, align: 'center', ls: 4, weight: 700 });
        under = U.tex;
      } else if (cd.kind === 'run') {
        const on = cl < 0.5 && Math.floor(cl * 16) % 3 !== 0;
        if (on) D.txt(u, 'RUN.', 960, 556, { font: 'JBM', weight: 700, size: 44, color: '#f1f1ec', align: 'center', ls: 14 });
        under = U.tex; bg = '#000000';
      }
      U.end();
      if (cd.kind !== 'run') {
        D.hudCorners(c, { tl: 'REPRINT // ' + String(ci + 1).padStart(2, '0') + '/11', tr: D.hexStr(ci * 7 + 1, 6), bl: D.tc(frame), br: 'SHELL 0071', color: (bg === PAL.lime || bg === PAPER) ? '#0b0b0c' : '#f1f1ec' });
      }
      O.end();
      look({ target: ctx.out, t3d: t3, raw, mode, colA, colB, htSize: 10, bg, under, over: O.tex, rgb: 10 * kick, grain: 0.035, glitch: kick > 0.5 ? 0.3 : 0 });
    },
  };
}
