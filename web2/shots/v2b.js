// BOOT SEQUENCE — part B: approach / drop / recover / online
import { THREE, PAL, E, ease, clamp, mix, smooth, fract, layer, V3, hash, rng, noise1, stage, draw3D, lookAt, look, blit, bloom, feedback, D, WLD, S, toScreen, field, beatPhase, setS, surf, rt, SPB } from '../lib/kit.js';
import { runner, head, helmet } from '../lib/actors.js';
import * as U from '../lib/hud2.js';
import { makePointPlanet, fbm3js } from '../lib/props2.js';

const K = U.C;
const first = (ctx) => ctx.lb * SPB < 1 / 30 + 1e-6;
function stdBack(seed, t, o = {}) { const B = layer('back'); const b = B.begin(); U.bgBlocks(b, seed, t, o); B.end(); return B.tex; }

// ---------------------------------------------------------------- S15 TAU_CETI SYSTEM APPROACH
export function sSystem() {
  let st, P;
  return {
    init() { st = stage({ lights: false }); P = makePointPlanet({ color: '#3DFF3A', color2: '#1E22FF', size: 2.4 }); st.scene.add(P); },
    render(ctx) {
      const { lb, t } = ctx;
      P.rotation.y = t * 0.12; P.userData.mat.uniforms.scan.value = Math.sin(t * 1.3);
      const k = ease(lb / 16, E.ioQ);
      lookAt(st.cam, [0, mix(0.4, 1.3, k), mix(4.2, 2.6, k)], [0, mix(1.1, 0.9, k), 0]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const BL = bloom(t3, 0.3);
      const O = layer('ui'); const c = O.begin();
      const cx = 960, cy = 980;
      U.orbits(c, cx, cy, [[700, 700, 0], [900, 900, 0], [1150, 1150, 0], [420, 420, 0]], t * 0.08, 'rgba(61,255,58,0.55)', [[0, 1.9, 9], [1, 2.3, 22, K.green], [2, 2.0, 6], [3, 1.4, 5]]);
      const s1 = clamp((lb - 0.3) * 2);
      D.txt(c, 'SYSTEM', 1320, 450, { font: 'ArchivoBlack', size: 18, color: K.blue, ls: 3 });
      D.txt(c, D.scramble('TAU_CETI (4)', s1, Math.floor(lb * 4)), 1320, 500, { font: 'ArchivoBlack', size: 44, color: K.blue, ls: 2 });
      D.txt(c, 'SYSTEM', 520, 450, { font: 'ArchivoBlack', size: 14, color: K.blue, ls: 3 }); D.txt(c, 'APPROACH', 520, 480, { font: 'ArchivoBlack', size: 26, color: K.blue });
      c.strokeStyle = K.blue; c.lineWidth = 3; c.beginPath(); c.moveTo(680, 450); c.lineTo(705, 470); c.lineTo(680, 490); c.stroke();
      D.txt(c, `${(1.41 - lb * 0.06).toFixed(3)} AU  //  ETA ${(16 - lb).toFixed(1)}`, 1320, 530, { size: 12, color: K.green, ls: 2 });
      if (lb > 8) { const k2 = clamp((lb - 8) / 2); const sx = mix(300, 900, k2), sy = mix(200, 380, k2); D.line(c, 300, 200, sx, sy, K.green, 1); D.rect(c, sx - 4, sy - 4, 8, 8, '#fff'); D.txt(c, 'UESC-M', sx + 12, sy - 6, { size: 12, color: '#fff', ls: 2 }); }
      if (lb > 11) { D.txt(c, 'SOS', 1130, 330, { font: 'ArchivoBlack', size: 20, color: K.green }); c.strokeStyle = K.green; c.beginPath(); c.ellipse(1120, 320, 90, 40, -0.2, 0, Math.PI * 2); c.stroke(); }
      for (let i = 0; i < 6; i++) D.crosshair(c, 150 + i * 330, 110, 6, 'rgba(61,255,58,0.6)', 1);
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, blend: 'add', bg: '#000000', over: O.tex, bloomTex: BL, bloom: 0.8, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S16 UESC (blue + hazard checker)
export function sUesc() {
  return {
    render(ctx) {
      const { lb, t } = ctx;
      const O = layer('ui'); const c = O.begin('#1E22FF');
      c.save(); c.translate(1060 - lb * 40, 760); c.rotate(-0.33); c.transform(1, 0, -0.25, 1, 0, 0);
      D.txt(c, 'UESC', 0, 0, { font: 'ArchivoBlack', size: 470, color: '#ffffff', ls: 18 });
      c.restore();
      c.save(); c.translate(560 + lb * 20, 300); c.rotate(-0.33);
      c.beginPath(); c.rect(0, 0, 1100, 160); c.clip();
      D.rect(c, 0, 0, 1100, 160, '#2a2a10');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 28; i++) if ((i + j) % 2) D.rect(c, i * 40, j * 40, 40, 40, PAL.yellow);
      c.restore();
      c.save(); c.translate(400, 220); D.txt(c, '⚠', 0, 0, { size: 36, color: PAL.yellow }); D.txt(c, 'HULL', 50, -8, { size: 13, color: '#fff', weight: 700 }); D.txt(c, 'BREACH', 50, 8, { size: 13, color: '#fff', weight: 700 }); c.restore();
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(170, 760, 36, 0, Math.PI * 2); c.stroke(); D.txt(c, 'H', 157, 772, { font: 'ArchivoBlack', size: 30, color: '#fff' });
      U.dataCol(c, 70, 840, 6, Math.floor(lb * 4), 'rgba(255,255,255,0.7)', 11);
      O.end();
      look({ target: ctx.out, bg: '#1E22FF', over: O.tex, grain: 0.05, rgb: 2 });
    },
  };
}

// ---------------------------------------------------------------- S17 SHIP SPIRE over blue planet
export function sSpire() {
  let st, planet, ship, sm;
  return {
    init() {
      st = stage({ lights: false });
      planet = WLD.makePlanet({ ocean: '#0b0f80', land: '#2e3a8a', land2: '#6a78d8', atmo: '#4a5cff', cloud: '#9aa6ff', clouds: 0.7, halo: 1.0 });
      planet.scale.setScalar(6); planet.position.set(0, -6.6, -2); st.scene.add(planet);
      sm = surf('toon', { colA: '#02031a', colB: '#1a1f8a', colC: '#8a92ff', levels: 3, rimCol: '#ffffff', rimAmt: 0.6, lightDir: [0.5, 0.6, 0.5] });
      ship = WLD.makeShip(sm); ship.scale.setScalar(0.3); ship.rotation.z = Math.PI / 2; st.scene.add(ship);
    },
    render(ctx) {
      const { lb, t } = ctx;
      const pm = planet.userData.mat; pm.uniforms.time.value = t; pm.uniforms.spin.value = t * 0.03; pm.uniforms.sunDir.value.set(0.4, 0.7, 0.6).normalize();
      ship.position.set(-0.6, 0.6 + lb * 0.05, 0.4); ship.rotation.y = t * 0.1;
      lookAt(st.cam, [0.8, 0.3, 4.4 - lb * 0.1], [-0.2, 0.4, 0]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      const sp = toScreen(ship.position.clone(), st.cam);
      c.save(); c.translate(sp.x + 70, sp.y - 260); c.rotate(Math.PI / 2); D.txt(c, 'UESC', 0, 0, { font: 'ArchivoBlack', size: 60, color: '#fff', ls: 8 }); c.restore();
      D.txt(c, 'DEIMOS-II  ◉', 1420, 380, { size: 14, color: '#fff', ls: 3, weight: 700 }); D.rect(c, 1420, 392, 200, 3, '#fff');
      for (const [x, y, r] of [[360, 140, 9], [410, 160, 5], [380, 200, 4]]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = PAL.yellow; c.lineWidth = 4; c.beginPath(); c.moveTo(250, 130); c.lineTo(280, 160); c.lineTo(250, 190); c.stroke();
      D.dotGrid(c, 300, 180, 3, 4, 14, 3, PAL.yellow);
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, bg: '#1E22FF', over: O.tex, contrast: 1.1, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S18 PATTERN -> PIXEL HELMET
export function sPixel() {
  let st, Hm;
  return {
    init() { st = stage({ env: true, key: 2.5, rim: 3 }); Hm = helmet(); st.scene.add(Hm.root); },
    render(ctx) {
      const { lb, t } = ctx;
      if (lb < 4) {
        const O = layer('ui'); const c = O.begin('#000');
        const s = 150, flip = Math.floor(lb * 2);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 14; i++) {
          const x = i * s - 60, y = j * s - 40; const up = hash(i * 3.1 + j * 7.7 + flip) < 0.5;
          c.fillStyle = K.blue; c.beginPath(); if (up) { c.moveTo(x, y); c.lineTo(x + s, y); c.lineTo(x, y + s); } else { c.moveTo(x + s, y); c.lineTo(x + s, y + s); c.lineTo(x, y + s); } c.fill();
        }
        c.save(); c.translate(1540, 250); c.rotate(-Math.PI / 2); D.txt(c, 'RN-X072', -600, 0, { font: 'Silkscreen', size: 70, color: K.green, ls: 4 }); c.restore();
        D.txt(c, '×', 1560, 80, { size: 40, color: K.green }); D.crosshair(c, 1560, 1000, 8, K.green);
        O.end();
        look({ target: ctx.out, bg: '#000', over: O.tex, grain: 0.05 });
        return;
      }
      Hm.root.rotation.set(0.05, -0.4 + (lb - 4) * 0.2, 0);
      lookAt(st.cam, [0, 0.05, 1.5], [0, 0, 0]); st.cam.fov = 34; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      D.brackets(c, 700, 140, 520, 800, 20, K.green, 2); D.progress(c, 820, 900, 280, 14, clamp((lb - 4) / 3.5), { color: K.green });
      D.txt(c, 'SHELL VISUAL // LOW-RES FEED', 720, 130, { size: 12, color: K.green, ls: 2 });
      O.end();
      look({ target: ctx.out, t3d: t3, mode: 3, dLevels: 1, dScale: 2, colA: '#000000', colB: K.green, exposure: 1.2, pixel: mix(40, 14, clamp((lb - 4) / 3)), bg: '#000', over: O.tex, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S19 SURFACE SCAN (pixel blue planet + drop lines)
export function sSurface() {
  let st, planet;
  return {
    init() {
      st = stage({ lights: false });
      planet = WLD.makePlanet({ ocean: '#05062a', land: '#1E22FF', land2: '#3a44ff', atmo: '#3a44ff', cloud: '#2a2fb0', clouds: 0.5, halo: 0.6 });
      planet.scale.setScalar(5); planet.position.set(0, -5.6, 0); st.scene.add(planet);
    },
    render(ctx) {
      const { lb, t } = ctx;
      const pm = planet.userData.mat; pm.uniforms.time.value = t; pm.uniforms.spin.value = 1 + t * 0.04; pm.uniforms.sunDir.value.set(0, 1, 0.4).normalize(); pm.uniforms.ambient.value = 0.3;
      lookAt(st.cam, [0, 0.8, 4.0], [0, -0.1, 0]); st.cam.fov = 45; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      const n = 10, k = clamp(lb / 5);
      for (let i = 0; i < n; i++) { const tx = 500 + i * 100 + Math.sin(i) * 40, ty = 760 + Math.cos(i * 1.7) * 30; const sx = 960 + (i - n / 2) * 20, sy = 140; c.strokeStyle = 'rgba(61,255,58,0.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + tx) / 2, sy + 80, mix(sx, tx, k), mix(sy, ty, k)); c.stroke(); if (k >= 1) D.txt(c, '▼', tx - 8, ty + 6, { size: 18, color: '#fff' }); }
      D.txt(c, 'ΣΞ', 900, 120, { size: 30, color: K.green }); U.glyph(c, 980, 96, 30, 4, K.green);
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, pixel: 10, bg: '#000', over: O.tex, grain: 0.05, contrast: 1.2 });
    },
  };
}

// ---------------------------------------------------------------- S20 DROPZONE MAP
export function sDropzone() {
  return {
    render(ctx) {
      const { lb, t } = ctx;
      const O = layer('ui'); const c = O.begin('#000');
      const z = 1 + ease(lb / 8) * 0.8;
      c.save(); c.translate(960, 540); c.scale(z, z); c.translate(-960, -540);
      const cell = 16;
      for (let j = 0; j < 1080 / cell; j++) for (let i = 0; i < 1920 / cell; i++) {
        const v = fbm3js(i * 0.035, j * 0.05, 1.3);
        const d = Math.hypot(i * cell - 960, (j * cell - 540) * 1.3) / 900;
        if (v - d * 0.3 > 0.34) { c.fillStyle = hash(i * 7 + j * 3) < 0.04 ? '#000' : K.blue; c.fillRect(i * cell, j * cell, cell, cell); }
      }
      c.restore();
      const fr = [[560, 260, 800, 520], [720, 350, 480, 330], [840, 420, 240, 190]];
      fr.forEach(([x, y, w, h], i) => { if (lb < i * 1.2) return; c.strokeStyle = K.green; c.lineWidth = 2; c.strokeRect(x, y, w, h); for (const [ax, ay] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) D.txt(c, '◢', ax - 8, ay + 6, { size: 14, color: K.green }); });
      if (lb > 3.5) { D.txt(c, '07', 945, 525, { font: 'ArchivoBlack', size: 60, color: K.red }); D.dotGrid(c, 1030, 470, 4, 4, 12, 2, K.red); }
      D.txt(c, 'DROPZONE', 520, 250, { font: 'ArchivoBlack', size: 20, color: K.blue });
      D.txt(c, 'ΞΣ S8', 1250, 800, { font: 'ArchivoBlack', size: 40, color: '#fff' });
      O.end();
      look({ target: ctx.out, bg: '#000', over: O.tex, grain: 0.05, rgb: 2 });
    },
  };
}

// ---------------------------------------------------------------- S21 FIELD RUN (dark duotone runner)
export function sField() {
  let st, R, ground;
  return {
    init() {
      st = stage({ env: true, key: 0.8, rim: 6, hemi: 0.1, rimA: 0xff2a12, rimB: 0x28e0ff });
      R = runner(); R.shell.body.color.set('#23263a'); R.shell.body.roughness = 0.42; R.shell.body.envMapIntensity = 0.25; R.shell.joint.envMapIntensity = 0.3; R.use('shell'); st.scene.add(R.root);
      const grid = new THREE.GridHelper(80, 120, 0x1e22ff, 0x0b1170); st.scene.add(grid); ground = grid;
    },
    render(ctx) {
      const { lb, t } = ctx;
      R.runBeats(lb); R.root.rotation.y = Math.PI / 2;
      ground.position.x = -((lb * 1.2) % (80 / 120 * 6));
      const cut = Math.floor(lb / 2) % 4;
      const cams = [[[0.3, 1.0, 3.0], [0, 1.0, 0]], [[2.2, 0.4, 1.2], [0, 1.0, 0]], [[-1.4, 1.8, 1.6], [0.2, 0.9, 0]], [[0.9, 1.5, 0.9], [0, 1.45, 0]]];
      const [p, l] = cams[cut]; lookAt(st.cam, p, l); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      c.save(); c.translate(130, 820); c.rotate(-Math.PI / 2); D.txt(c, 'PACE', 0, 0, { font: 'ArchivoBlack', size: 60, color: 'rgba(30,34,255,0.8)', ls: 10 }); c.restore();
      D.txt(c, 'SHIFT ' + (lb % 2 < 1 ? 'Α' : 'Β'), 1700, 120, { size: 13, color: K.blue, ls: 2 });
      U.dataCol(c, 1720, 160, 10, Math.floor(lb * 4), 'rgba(30,34,255,0.8)', 11);
      O.end();
      const hit = Math.exp(-beatPhase(lb, 2) * 2 / 0.12);
      look({ target: ctx.out, t3d: t3, exposure: 1.1, bg: '#02030f', back: stdBack(43, t, { color: 'rgba(30,34,255,0.12)' }), over: O.tex, smear: 120 * hit, smearThr: 0.4, rgb: 3 + 10 * hit, grain: 0.06 });
    },
  };
}

// ---------------------------------------------------------------- S22 WARNING / RUNTIME / ERROR
export function sWarning() {
  return {
    render(ctx) {
      const { lb, t, frame } = ctx;
      const q = Math.floor(lb * 2);
      const O = layer('ui'); const c = O.begin(K.red);
      let mode = lb < 2 ? 0 : lb < 3 ? 1 : lb < 4 ? 2 : (q % 3);
      const words = ['WARNING_', 'RUNTIME_', 'ERROR_'];
      const w = words[mode];
      D.txt(c, w.replace('_', ''), 960, 820, { font: 'ArchivoBlack', size: 560, color: null, stroke: '#8a0a00', lw: 6, align: 'center' });
      D.txt(c, w.replace('_', ''), 980, 330, { font: 'ArchivoBlack', size: 560, color: null, stroke: '#8a0a00', lw: 6, align: 'center' });
      D.rect(c, 0, 470, 1920, 150, mode === 2 ? '#000' : '#000');
      U.banner(c, w, 470, 150, t * 900 * (mode === 1 ? -1 : 1), mode === 2 ? K.blue : PAL.yellow, 'ArchivoBlack', 96);
      for (const [x, y] of [[120, 80], [120, 900], [1720, 80], [1720, 900]]) U.checker(c, x, y, 80, 4, '#000', K.red);
      D.txt(c, 'Ω-M  ' + D.hexStr(q, 6), 1600, 1030, { size: 14, color: '#000', ls: 2, weight: 700 });
      if (lb > 6) U.blocks(c, 0, 0, 1920, 1080, 60, (lb - 6) * 0.25, q, '#000');
      O.end();
      look({ target: ctx.out, bg: K.red, over: O.tex, glitch: lb > 4 ? 0.5 : 0.1, rgb: 8, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S23 SUB_OPTIMAL (drone)
export function sSubopt() {
  let st, R;
  return {
    init() { st = stage({ lights: false }); R = runner(); R.use('xray', { colA: '#2a44ff', colB: '#6a74ff', glow: 1.6, rimPow: 1.8 }); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t } = ctx;
      R.pose('run', 0.35); R.root.rotation.set(-1.4, 0.3, 0); R.root.position.set(0, 0.25, 0); R.time(t);
      lookAt(st.cam, [0, 2.4, 2.2], [0, 0.2, -0.2]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      const fl = 0.4 + 0.6 * Math.abs(Math.sin(t * 7)) * (hash(Math.floor(t * 12)) > 0.3 ? 1 : 0.2);
      c.globalAlpha = fl; D.txt(c, 'SUB_OPTIMAL', 1180, 560, { font: 'Michroma', size: 40, color: K.blue, ls: 2 }); c.globalAlpha = 1;
      D.txt(c, 'DURABILITY SETTINGS', 1260, 640, { size: 12, color: K.blue, ls: 3 });
      U.blocks(c, 1150, 590, 560, 26, 6, 0.6, Math.floor(lb * 2), 'rgba(30,34,255,0.8)');
      U.glyph(c, 360, 220, 40, 3, K.blue); U.glyph(c, 1640, 220, 40, 8, K.blue);
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, blend: 'add', alpha: 0.6, bg: '#000', back: stdBack(47, t, { color: 'rgba(30,34,255,0.08)' }), over: O.tex, grain: 0.06, glitch: hash(Math.floor(t * 6)) < 0.15 ? 0.3 : 0 });
    },
  };
}

// ---------------------------------------------------------------- S25 DEFRAG COMPLETE (fast ring)
export function sComplete() {
  return {
    render(ctx) {
      const { lb, t } = ctx; const q = Math.floor(lb * 8);
      const L = layer('under'); const c = L.begin();
      const collapse = ease(clamp((lb - 6) / 1.5), E.inC);
      const r = mix(300, 90, collapse);
      U.segRing(c, 960, 540, r, mix(170, 60, collapse), { seed: 41, step: q, rot: t * 6, cols: ['#ffffff', '#b8bcc4', '#5a5f6a', K.green, '#ffffff'], n: 26, jitter: 0.5 });
      U.segRing(c, 960, 540, r * 0.62, 30, { seed: 43, step: q + 2, rot: -t * 9, cols: [K.green, '#fff'], n: 16 });
      L.end();
      const tr = feedback(L.tex, { decay: 0.8, rot: 0.02, mode: 0, reset: first(ctx) });
      const O = layer('ui'); const c2 = O.begin();
      const label = lb < 4 ? 'DEFRAG' : 'COMPLETE';
      c2.save(); c2.translate(990, 470); c2.rotate(Math.PI / 2); D.txt(c2, label, 0, 0, { font: 'ArchivoBlack', size: 22, color: K.green, ls: 4 }); c2.restore();
      U.checker(c2, 945, 525, 30, 3, K.green, '#000');
      O.end();
      look({ target: ctx.out, t3d: tr, raw: true, bg: '#000', over: O.tex, grain: 0.05, rgb: 3 });
    },
  };
}

// ---------------------------------------------------------------- S26/S27 HEAD (wire head, eye rings, countdown)
export function sHead(o = {}) {
  let st, Hd, mat, mat2;
  const countdown = !!o.countdown;
  return {
    init() {
      st = stage({ lights: false }); Hd = head(); st.scene.add(Hd.root);
      mat = surf('contour', { colA: '#2a44ff', colB: '#000', freq: 70, thick: 0.45, band: 1, side: THREE.DoubleSide, lineDir: [0.25, 1, 0.15] });
      Hd.setMat(mat);
      const g2 = Hd.mesh.clone(); mat2 = surf('contour', { colA: '#FF2A12', colB: '#000', freq: 90, thick: 0.3, band: 1, side: THREE.DoubleSide, lineDir: [1, 0.1, 0.2] }); g2.material = mat2; Hd.mesh.parent.add(g2);
    },
    render(ctx) {
      const { lb, t } = ctx;
      Hd.root.rotation.set(0, Math.sin(t * 0.4) * 0.12, 0);
      const red = countdown ? 1 : clamp((lb - 2) / 5);
      setS(mat, { time: t, speed: 0.3 }); setS(mat2, { time: t, revealY: mix(0.6, -0.1, red) });
      lookAt(st.cam, [0, 0.14, 1.75], [0, 0.12, 0]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const BL = bloom(t3, 0.4);
      const O = layer('ui'); const c = O.begin();
      const eyes = [new THREE.Vector3(-0.07, 0.2, 0.33), new THREE.Vector3(0.07, 0.2, 0.33)].map(v => toScreen(v.applyMatrix4(Hd.root.matrixWorld), st.cam));
      let n = null;
      if (countdown) { n = lb < 2 ? '3' : lb < 4 ? '2' : lb < 6 ? '1' : null; }
      eyes.forEach((e, i) => {
        c.strokeStyle = K.blue; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(e.x, e.y, 16 + k * 10 + Math.sin(t * 3 + k) * 2, 0, Math.PI * 2); c.stroke(); }
        if (n) D.txt(c, n, e.x, e.y + 12, { font: 'ArchivoBlack', size: 34, color: '#fff', align: 'center' });
        else { c.fillStyle = countdown && lb > 6 ? K.green : K.blue; c.beginPath(); c.arc(e.x, e.y, 7, 0, Math.PI * 2); c.fill(); }
      });
      if (countdown && lb >= 4) { const top = toScreen(new THREE.Vector3(0, 0.5, 0.1).applyMatrix4(Hd.root.matrixWorld), st.cam); const on = Math.floor((lb - 4) * 8); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) if (j * 9 + i < on) D.rect(c, top.x - 180 + i * 40, top.y - 20 + j * 36, 32, 28, K.green); }
      U.dataCol(c, 120, 200, 18, Math.floor(lb * 4), 'rgba(30,34,255,0.6)', 11);
      D.txt(c, 'EXC  FF', 180, 150, { size: 12, color: K.blue, ls: 3 });
      O.end();
      if (countdown && lb >= 6) { look({ target: ctx.out, bg: '#000' }); return; }
      look({ target: ctx.out, t3d: t3, raw: true, blend: 'add', bg: '#000', back: stdBack(53, t, { color: 'rgba(30,34,255,0.1)' }), over: O.tex, bloomTex: BL, bloom: 0.9, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S28 LOGO (lime ring -> MARATHON)
export function sLogo() {
  return {
    render(ctx) {
      const { lb, t, frame } = ctx;
      const O = layer('ui'); const c = O.begin('#000');
      const LIME = '#9DFF1F';
      const size = 190; const word = 'MARATHON';
      c.font = `900 ${size}px Unbounded`; c.letterSpacing = '0px';
      const wTot = c.measureText(word).width; const x0 = 960 - wTot / 2;
      const oIdx = 6; const pre = c.measureText(word.slice(0, oIdx)).width, ow = c.measureText('O').width;
      const oCx = x0 + pre + ow / 2, oCy = 540 - size * 0.36;
      // ring phase: spin in, then shrink into the O
      const k1 = ease(lb / 1.2, E.outX), k2 = ease(clamp((lb - 1.4) / 0.8), E.ioC);
      const rx = mix(960, oCx, k2), ry = mix(540, oCy, k2), R = mix(260 * k1, ow * 0.36, k2), W = mix(150, ow * 0.3, k2);
      if (lb < 2.25) {
        if (R > 2) U.segRing(c, rx, ry, R, W * 0.9, { seed: 61, step: Math.floor(lb * 8), rot: t * 5, cols: [LIME, LIME, '#ffffff', '#5a5f6a'], n: 18, fill: mix(0.7, 1, k2) });
        if (R > 2 && k2 > 0) { c.strokeStyle = LIME; c.lineWidth = W * k2; c.beginPath(); c.arc(rx, ry, R, 0, Math.PI * 2); c.stroke(); }
      } else {
        // letters slide in around the O
        for (let i = 0; i < word.length; i++) {
          const lx = x0 + c.measureText(word.slice(0, i)).width;
          const d = Math.abs(i - oIdx); const k = ease(clamp((lb - 2.25 - d * 0.08) / 0.5), E.outX);
          c.save(); c.globalAlpha = i === oIdx ? 1 : k;
          const gl = lb > 13.5 && lb < 14 ? (hash(frame * 3 + i) - 0.5) * 60 : 0;
          D.txt(c, word[i], lx + (1 - k) * (i < oIdx ? -80 : 80) * (i === oIdx ? 0 : 1) + gl, 540, { font: 'Unbounded', weight: 900, size, color: LIME });
          c.restore();
        }
      }
      const k3 = ease(clamp((lb - 3.2) / 0.6), E.outX);
      if (k3 > 0) {
        c.globalAlpha = k3;
        D.txt(c, 'RUNNER 0072 // ONLINE', 960, 660, { font: 'JBM', size: 26, weight: 700, color: '#ffffff', align: 'center', ls: 10 });
        D.txt(c, 'BOOT SEQUENCE COMPLETE  ·  TAU CETI IV  ·  UESC MARATHON', 960, 700, { size: 12, color: LIME, align: 'center', ls: 4 });
        D.emblem(c, 960, 230, 34, LIME);
        c.globalAlpha = 1;
      }
      if (lb > 5) { c.globalAlpha = 0.6; D.txt(c, 'A FAN-MADE MOTION PIECE · NOT AFFILIATED WITH BUNGIE · MARATHON IS A TRADEMARK OF BUNGIE, INC.', 960, 1010, { size: 11, color: '#9a9ea0', align: 'center', ls: 2 }); c.globalAlpha = 1; }
      U.blocks(c, 0, 900, 1920, 60, 12, lb < 3 ? 0.05 : 0.02, Math.floor(lb * 4), 'rgba(157,255,31,0.25)');
      O.end();
      const fade = smooth(13.8, 15.2, lb);
      look({ target: ctx.out, bg: '#000', over: O.tex, grain: 0.04, rgb: lb < 2.5 ? 4 : 1, glitch: lb > 13.5 && lb < 14 ? 0.5 : 0 });
      if (fade > 0) { const F = layer('wo'); F.begin(`rgba(0,0,0,${fade.toFixed(3)})`); F.end(); blit(F.tex, ctx.out); }
    },
  };
}
