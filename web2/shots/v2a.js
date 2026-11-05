// BOOT SEQUENCE — part A: boot / sync / psyche
import { THREE, PAL, E, ease, clamp, mix, smooth, fract, layer, V3, hash, rng, noise1, stage, draw3D, lookAt, look, blit, bloom, feedback, D, WLD, S, toScreen, field, beatPhase, setS, surf, rt, SPB } from '../lib/kit.js';
import { runner, head } from '../lib/actors.js';
import * as U from '../lib/hud2.js';
import { makeBrain, wire } from '../lib/props2.js';

const K = U.C;
const first = (ctx) => ctx.lb * SPB < 1 / 30 + 1e-6;
function stdBack(seed, t, o = {}) { const B = layer('back'); const b = B.begin(); U.bgBlocks(b, seed, t, o); B.end(); return B.tex; }

// ---------------------------------------------------------------- S1 INITIATING
export function sInit() {
  return {
    render(ctx) {
      const { lb, t, frame } = ctx; const q = Math.floor(lb * 2);
      const O = layer('ui'); const c = O.begin();
      U.blocks(c, 560, 380, 560, 300, 28, Math.min(0.42, lb * 0.09), 7, K.blue, q);
      U.blocks(c, 900, 420, 280, 200, 14, Math.min(0.2, lb * 0.05), 19, 'rgba(30,34,255,0.55)', q + 3);
      for (let i = 0; i < 6; i++) if (hash(q * 3 + i) < 0.5) U.glyph(c, 610 + i * 70, 330, 30, q * 7 + i, K.green);
      const tp = clamp((lb - 0.4) * 0.8);
      c.save(); c.translate(760, 330); c.rotate(Math.PI / 2);
      D.txt(c, D.scramble('INITIATING', tp, q), 0, 0, { font: 'ArchivoBlack', size: 58, color: K.green, ls: 4 });
      c.restore();
      D.rect(c, 700, 330, 14, 380 * ease(lb / 2), K.green);
      D.txt(c, '_BOOT SEQ // SHELL 0072', 1140, 700, { size: 12, color: K.green, ls: 2 });
      U.dataCol(c, 1240, 420, 12, q, 'rgba(61,255,58,0.6)', 11);
      if (Math.floor(lb * 4) % 2) D.rect(c, 1120, 690, 12, 14, K.green);
      O.end();
      const stat = Math.max(0, 1 - lb / 0.6);
      const sf = field(WLD.staticMat, 'static', { time: t, amt: 1, tint: V3('#3b44ff') });
      look({ target: ctx.out, t3d: sf, raw: true, alpha: stat, bg: '#000000', back: stdBack(3, t), over: O.tex, rgb: 3, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S2 DEFRAGMENTATION PROTOCOL
export function sDefrag() {
  return {
    render(ctx) {
      const { lb, t } = ctx; const q = Math.floor(lb * 2);
      const O = layer('ui'); const c = O.begin();
      const z = mix(0.85, 1.25, ease(lb / 8)) * (lb > 7 ? 1 + ease((lb - 7), E.inX) * 8 : 1);
      c.save(); c.translate(760, 540); c.scale(z, z);
      U.segRing(c, 0, 0, 300, 150, { seed: 2, step: q, rot: -0.3 + q * 0.21, cols: [K.blue, K.blue, K.green, K.blue], n: 14 });
      U.segRing(c, 0, 0, 175, 40, { seed: 5, step: q + 1, rot: q * -0.37, cols: [K.green, K.blue, K.white], n: 10 });
      U.tickRing(c, 0, 0, 400, 90, 8, 'rgba(30,34,255,0.8)', t * 0.2);
      for (const [dx, dy] of [[-470, 0], [470, 0], [0, -440]]) D.crosshair(c, dx, dy, 9, K.red, 2);
      c.restore();
      const p = clamp((lb - 0.5) / 2);
      D.txt(c, D.scramble('DEFRAGMENTATION', p, q), 900, 470, { font: 'ArchivoBlack', size: 30, color: K.green, ls: 2 });
      U.glyph(c, 858, 448, 28, q, K.green);
      const k = clamp((lb - 2) / 1);
      D.txt(c, 'PROTO', 1180, 640, { font: 'ArchivoBlack', size: 150, color: null, stroke: `rgba(61,255,58,${k * 0.9})`, lw: 2, ls: 6 });
      D.txt(c, '_COL', 1180, 790, { font: 'ArchivoBlack', size: 150, color: null, stroke: `rgba(61,255,58,${k * 0.9})`, lw: 2, ls: 6 });
      D.txt(c, 'PROTOCOL 7.2 // ' + D.hexStr(q, 8), 1190, 830, { size: 12, color: K.green, ls: 2 });
      O.end();
      look({ target: ctx.out, bg: '#000000', back: stdBack(5, t), over: O.tex, rgb: 4 * Math.exp(-beatPhase(lb) / 0.1), grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S3 EVALUATING (hand)
export function sEval() {
  let st, R;
  return {
    init() { st = stage({ lights: false }); R = runner(); st.scene.add(R.root); R.use('contour', { colA: PAL.yellow, colB: '#05060c', freq: 120, thick: 0.6, band: 0, rimAmt: 0.6, rimCol: '#3DFF3A', lightDir: [0.4, 0.8, 0.5] }); },
    render(ctx) {
      const { lb, t, frame } = ctx;
      R.pose('idle', 2 + t * 0.3).time(t);
      const hand = new THREE.Vector3(); R.ch.root.getObjectByName('mixamorigRightHand').getWorldPosition(hand);
      const sx = Math.sign(hand.x) || -1, a = lb * 0.05;
      lookAt(st.cam, [hand.x + sx * (0.55 - a * 0.3), hand.y + 0.12, hand.z + 0.28 + a * 0.4], [hand.x + sx * 0.02, hand.y - 0.04, hand.z]); st.cam.fov = 34; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const B = layer('back'); const b = B.begin('#000000');
      b.save(); b.translate(960, 540); b.rotate(-0.42);
      D.rect(b, -1400, -900, 2800, 620, PAL.yellow);
      D.txt(b, 'EVAL', -700 - lb * 30, -380, { font: 'ArchivoBlack', size: 520, color: K.blue, ls: 10 });
      for (let i = 0; i < 26; i++) D.rect(b, -1400 + ((i * 97 + lb * 60) % 2800), -240 + (i % 7) * 60, 180 + (i % 3) * 120, 14, i % 2 ? PAL.yellow : K.blue);
      b.restore();
      B.end();
      const O = layer('ui'); const c = O.begin();
      D.txt(c, '.05', 150, 900, { font: 'ArchivoBlack', size: 120, color: '#ffffff' });
      D.dotGrid(c, 150, 760, 5, 4, 12, 2, '#ffffff');
      D.txt(c, 'EVALUATING', 150, 950, { font: 'ArchivoBlack', size: 26, color: '#ffffff', ls: 2 });
      D.dataBlock(c, 380, 790, ['GR  EXC  FF', 'MOTOR ARRAY 27', 'GRIP ' + (60 + Math.floor(lb * 5)) + '%'], { size: 12, color: '#ffffff', ls: 2 });
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, back: B.tex, over: O.tex, rgb: 2, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S4 SHELL SCAN (x-ray body in ring)
export function sScan() {
  let st, R, R2;
  return {
    init() {
      st = stage({ lights: false });
      R = runner(); R.use('xray', { colA: '#28E0FF', colB: '#ffffff', glow: 2.4, rimPow: 1.6 }); st.scene.add(R.root);
      R2 = runner(); R2.use('contour', { colA: '#FF2D9B', colB: '#000000', freq: 110, thick: 0.5, band: 1, lightDir: [0.3, 0.9, 0.5] }); st.scene.add(R2.root);
      R2.root.scale.setScalar(0.985);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      R.pose('idle', 1 + t * 0.2).time(t); R2.pose('idle', 1 + t * 0.2).time(t);
      R2.set('contour', { revealY: mix(2.0, -0.2, ease(lb / 3)) });
      lookAt(st.cam, [0, 0.95, mix(3.4, 2.8, ease(lb / 8))], [0, 0.92, 0]); st.cam.fov = 38; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const BL = bloom(t3, 0.4);
      const O = layer('ui'); const c = O.begin();
      const r = mix(250, 470, ease(lb / 2, E.outX));
      c.strokeStyle = K.blue; c.lineWidth = 34; c.beginPath(); c.arc(960, 540, r, 0, Math.PI * 2); c.stroke();
      U.tickRing(c, 960, 540, r + 28, 120, 6, 'rgba(30,34,255,0.7)', t * 0.3);
      U.glyph(c, 1160, 360, 60, Math.floor(lb), K.red); U.glyph(c, 1230, 360, 60, Math.floor(lb) + 3, K.red);
      c.save(); c.translate(1500, 330); c.rotate(Math.PI / 2); D.txt(c, 'RESPONSE', 0, 0, { font: 'ArchivoBlack', size: 48, color: K.green, ls: 4 }); c.restore();
      if (lb > 4.5) { D.rect(c, 1420, 640, 96, 70, K.green); c.save(); c.translate(1438, 650); c.rotate(Math.PI / 2); D.txt(c, 'OK', 0, 0, { font: 'ArchivoBlack', size: 56, color: '#000' }); c.restore(); }
      D.dataBlock(c, 1180, 460, ['ORGANIC ... 0.0%', 'SYNTH ..... 100%', 'CORE ...... NOMINAL'], { size: 12, color: '#ffffff', ls: 1.5 });
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, blend: 'add', bg: '#000000', back: stdBack(9, t), over: O.tex, bloomTex: BL, bloom: 0.8, rgb: 2, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S5 NEURO LINK (brain + link grid)
export function sLink() {
  let st, brain, mat, mat2;
  return {
    init() {
      st = stage({ lights: false });
      mat = surf('contour', { colA: '#3DFF3A', colB: '#000000', freq: 90, thick: 0.5, band: 1, lineDir: [1, 0.15, 0.1], side: THREE.DoubleSide });
      mat2 = surf('xray', { colA: '#1E22FF', colB: '#28E0FF', glow: 0.8, rimPow: 2.6 });
      brain = makeBrain(mat); st.scene.add(brain);
      const b2 = makeBrain(mat2); b2.scale.setScalar(0.99); brain.add(b2);
    },
    render(ctx) {
      const { lb, t } = ctx;
      brain.rotation.set(0.25, -0.8 + lb * 0.15, 0); setS(mat, { time: t, speed: 0.5 });
      lookAt(st.cam, [0, 0.1, 2.7], [0.55, 0, 0]); st.cam.fov = 38; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const BL = bloom(t3, 0.4);
      const O = layer('ui'); const c = O.begin();
      const on = Math.floor(lb * 2);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) {
        const k = j * 3 + i; const x = 1180 + i * 190, y = 250 + j * 150;
        const col = k < on ? PAL.yellow : 'rgba(255,230,0,0.18)';
        D.rect(c, x, y, 130, 34, col); D.rect(c, x, y + 50, 50, 50, col); D.rect(c, x + 80, y + 50, 50, 50, col);
        D.rect(c, x - 30, y + 10, 18, 14, col);
      }
      c.save(); c.translate(1790, 470); c.rotate(Math.PI / 2); D.txt(c, 'LINK', 0, 0, { font: 'ArchivoBlack', size: 64, color: K.blue, ls: 6 }); c.restore();
      c.save(); c.translate(150, 380); c.rotate(-Math.PI / 2); D.txt(c, 'NEURO', 0, 0, { font: 'ArchivoBlack', size: 30, color: K.red, ls: 6 }); c.restore();
      D.txt(c, 'NEURAL BRIDGE ' + String(Math.min(100, on * 8)).padStart(3, '0') + '%', 220, 980, { size: 14, color: K.green, ls: 3, weight: 700 });
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, blend: 'add', bg: '#000000', back: stdBack(11, t), over: O.tex, bloomTex: BL, bloom: 1.0, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S6 LOADING MEMORY
export function sMemory() {
  return {
    render(ctx) {
      const { lb, t } = ctx;
      const O = layer('ui'); const c = O.begin();
      const n = 9, s = 64, x0 = 960 - n * s / 2 - 40, y0 = 540 - n * s / 2;
      const filled = Math.floor(lb * 4 * 2.5);
      const R = rng(4); const order = [...Array(n * n).keys()].sort(() => R() - 0.5);
      const on = new Set(order.slice(0, filled));
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i, x = x0 + i * s, y = y0 + j * s;
        c.strokeStyle = 'rgba(40,224,255,0.45)'; c.lineWidth = 1.5; c.strokeRect(x + 4, y + 4, s - 8, s - 8);
        c.strokeRect(x + 14, y + 14, s - 28, s - 28);
        if (on.has(k)) { D.rect(c, x + 6, y + 6, s - 12, s - 12, PAL.lime); D.rect(c, x + 18, y + 18, s - 36, s - 36, '#0a1a00'); }
      }
      c.save(); c.translate(1420, 330); c.rotate(Math.PI / 2); D.txt(c, 'LOADING', 0, 0, { font: 'ArchivoBlack', size: 26, color: '#fff', ls: 3 }); D.txt(c, 'MEMORY', 0, 34, { font: 'ArchivoBlack', size: 26, color: '#fff', ls: 3 }); c.restore();
      D.txt(c, '←', 1330, 560, { font: 'JBM', size: 60, color: '#28E0FF' });
      U.checker(c, 1480, 470, 90, 4, PAL.lime, '#000'); D.dataBlock(c, 1590, 490, ['SDR37  24455', 'Mq EXC  FF', '00 · ' + String(filled).padStart(3, '0')], { size: 12, color: PAL.lime, ls: 1 });
      c.save(); c.translate(560, 330); c.rotate(Math.PI / 2); D.txt(c, 'MEMORY 02 / 07', 0, 0, { size: 13, color: '#28E0FF', ls: 3 }); c.restore();
      O.end();
      look({ target: ctx.out, bg: '#000000', back: stdBack(13, t), over: O.tex, grain: 0.05, rgb: 3 * Math.exp(-beatPhase(lb) / 0.1) });
    },
  };
}

// ---------------------------------------------------------------- S7 BUFFER COUNT (red ring)
export function sBuffer(o = {}) {
  let st, R;
  const from = o.from ?? 4, to = o.to ?? 26, big = o.big || false;
  return {
    init() { st = stage({ lights: false }); R = runner(); R.use('xray', { colA: '#2a44ff', colB: '#28E0FF', glow: 2.2, rimPow: 1.8 }); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t } = ctx;
      R.pose('idle', 3 + t * 0.2).time(t);
      lookAt(st.cam, [0, 0.95, big ? 3.2 : 4.4], [0, 0.95, 0]); st.cam.fov = 36; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      D.dotGrid(c, 120, 120, 30, 16, 60, 1.2, 'rgba(255,42,18,0.25)');
      const p = ease(lb / 7.5, E.ioQ); const v = Math.floor(mix(from, to, p));
      const r = big ? 400 : 250;
      c.strokeStyle = 'rgba(255,42,18,0.85)'; c.lineWidth = big ? 6 : 3; c.beginPath(); c.arc(960, 540, r, 0, Math.PI * 2); c.stroke(); U.tickRing(c, 960, 540, r - 30, 90, 10, 'rgba(255,42,18,0.6)', t * 0.3);
      U.arcProg(c, 960, 540, r + 26, v / 100, big ? 26 : 12, K.red);
      if (big) { c.lineWidth = 8; c.strokeStyle = K.red; c.beginPath(); c.arc(960, 540, r - 130, 0, Math.PI * 2); c.stroke(); }
      c.save(); c.translate(1010, 540); c.rotate(Math.PI / 2);
      D.txt(c, String(v).padStart(2, '0'), 0, 0, { font: 'ArchivoBlack', size: big ? 150 : 110, color: K.red, align: 'center' });
      D.txt(c, 'BUFFER', 0, 40, { size: 16, color: K.red, align: 'center', ls: 5, weight: 700 });
      c.restore();
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, blend: 'add', bg: '#000000', back: stdBack(17, t), over: O.tex, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S8 ASSERT (big red/blue ring)
export function sAssert() {
  return {
    render(ctx) {
      const { lb, t } = ctx; const q = Math.floor(lb * 4);
      const O = layer('ui'); const c = O.begin();
      c.save(); c.translate(1280, 700); c.rotate(q * 0.13);
      U.segRing(c, 0, 0, 520, 260, { seed: 21, step: Math.floor(q / 2), cols: [K.red, K.red, K.blue, K.blue, '#6a0f18'], n: 16 });
      U.segRing(c, 0, 0, 280, 90, { seed: 23, step: q, cols: [K.blue, K.red, K.white], n: 11 });
      c.restore();
      const w = U.tag(c, 'ASSERT', 1180, 300, { size: 58, bg: 'rgba(0,0,0,0)', fg: K.red });
      for (let i = 0; i < 5; i++) U.glyph(c, 1000 + i * 44, 330, 36, q + i, K.blue);
      if (q % 3 === 0) U.blocks(c, 0, 0, 1920, 1080, 40, 0.06, q, 'rgba(30,34,255,0.7)');
      O.end();
      look({ target: ctx.out, bg: '#000000', back: stdBack(19, t), over: O.tex, glitch: q % 4 === 0 ? 0.4 : 0, rgb: 6, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S9 RUNNER / CONSCIOUSNESS / INHABITING
export function sInhabit() {
  let st, Rs = [], brain, bm;
  return {
    init() {
      st = stage({ lights: false });
      for (let i = 0; i < 3; i++) { const R = runner(); R.use('contour', { colA: i ? '#1E22FF' : '#5a8cff', colB: '#000', freq: 70, thick: 0.6, band: 1, lightDir: [0.4, 0.8, 0.5] }); st.scene.add(R.root); Rs.push(R); }
      bm = surf('contour', { colA: '#3DFF3A', colB: '#000', freq: 70, thick: 0.5, band: 1, side: THREE.DoubleSide });
      brain = makeBrain(bm); brain.scale.setScalar(0.35); brain.position.set(-1.6, 1.5, 0); st.scene.add(brain);
    },
    render(ctx) {
      const { lb, t } = ctx;
      Rs.forEach((R, i) => { const d = R.ch.clips.find(c => c.name === 'walk').duration; R.pose('walk', ((t * 0.9 + i * 0.13) % d)).time(t); R.root.rotation.y = Math.PI / 2 - 0.2; R.root.position.set(0.6 + i * 0.55, 0, -i * 0.3); });
      brain.rotation.y = t * 0.6;
      lookAt(st.cam, [-0.2, 1.1, 3.8], [0.3, 1.0, 0]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const tr = feedback(t3, { decay: 0.82, shift: [-0.0015, 0], mode: 0, reset: first(ctx) });
      const O = layer('ui'); const c = O.begin();
      const words = [['RUNNER', 0, 64], ['CONSCIOUSNESS', 2.5, 34], ['INHABITING', 5, 34]];
      words.forEach(([w, at, size], i) => { if (lb < at) return; const k = clamp((lb - at) * 3); const s = D.scramble(w, k, i + Math.floor(lb * 8)); U.tag(c, s, 120, 700 + i * 90, { size, bg: i === 0 ? K.green : 'rgba(0,0,0,0)', fg: i === 0 ? '#000' : K.green }); if (i > 0) D.rect(c, 110, 700 + i * 90 + 6, 700, 3, K.green); });
      D.txt(c, 'S8', 380, 160, { font: 'Silkscreen', size: 60, color: K.green }); U.glyph(c, 300, 110, 50, Math.floor(lb * 2), K.green);
      D.txt(c, 'DISCONNECTED → CONNECTED', 120, 640, { size: 12, color: K.green, ls: 3 });
      O.end();
      look({ target: ctx.out, t3d: tr, raw: true, blend: 'add', bg: '#000000', back: stdBack(23, t), over: O.tex, grain: 0.05, rgb: 2 });
    },
  };
}

// ---------------------------------------------------------------- S10 SHELL (vertical type + red dotted figure)
export function sShell() {
  let st, R, R2;
  return {
    init() {
      st = stage({ lights: false });
      R = runner(); R.use('dots', { colA: '#FF2A12', colB: '#000', dotScale: 90, band: 1, lightDir: [0.6, 0.6, 0.5] }); st.scene.add(R.root);
    },
    render(ctx) {
      const { lb, t } = ctx;
      R.runBeats(lb * 0.5); R.root.rotation.y = -0.5 + lb * 0.05;
      lookAt(st.cam, [0.2, 1.3, 2.3], [-0.5, 1.15, 0]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      c.strokeStyle = 'rgba(255,42,18,0.8)'; c.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(-200, 540, 260 + i * 22 + (lb * 10) % 22, -0.6, 0.6); c.stroke(); }
      const k = ease(lb / 1, E.outX);
      c.save(); c.globalAlpha = k; U.stackText(c, 'SHELL', 560, 200, 170, '#ffffff'); c.restore();
      c.save(); c.translate(1500, 540); c.rotate(-0.6); D.txt(c, 'CTRL', 0, 0, { font: 'ArchivoBlack', size: 40, color: K.pink, ls: 4 }); c.restore();
      D.txt(c, 'KL2 KLA', 1790, 200, { size: 12, color: '#fff', ls: 2 }); U.glyph(c, 1790, 220, 28, 5, '#fff');
      D.txt(c, 'KL2 KLA', 700, 1000, { size: 12, color: '#fff', ls: 2 });
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, blend: 'add', bg: '#000000', over: O.tex, grain: 0.05, rgb: 2 });
    },
  };
}

// ---------------------------------------------------------------- S11 PSYCHE (brain in grid box -> lines to bodies)
export function sPsyche() {
  let st, brain, bm, Rs = [], box;
  return {
    init() {
      st = stage({ lights: false });
      bm = surf('contour', { colA: '#2a44ff', colB: '#000', freq: 70, thick: 0.6, band: 1, side: THREE.DoubleSide });
      brain = makeBrain(bm); brain.position.set(-1.5, 0.9, 0); brain.scale.setScalar(0.95); st.scene.add(brain);
      box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.6, 1.3, 1.3, 1, 1, 1)), new THREE.LineBasicMaterial({ color: 0x1e22ff })); box.position.copy(brain.position); st.scene.add(box);
      const grid = new THREE.GridHelper(1.6, 12, 0x1e22ff, 0x0b1170); grid.position.set(-1.5, 0.25, 0); st.scene.add(grid);
      const poses = [['run', 0.2], ['idle', 1], ['walk', 0.5], ['run', 0.5]];
      poses.forEach(([cl, tt], i) => { const R = runner(); R.use('xray', { colA: '#2a44ff', colB: '#8a95ff', glow: 2.2, rimPow: 1.7 }); R.pose(cl, tt); R.root.position.set(0.6 + i * 0.75, 0, -0.6 - (i % 2) * 0.8); R.root.rotation.y = -0.6 + i * 0.4; st.scene.add(R.root); Rs.push(R); });
    },
    render(ctx) {
      const { lb, t } = ctx;
      brain.rotation.y = t * 0.4;
      lookAt(st.cam, [-0.2 + lb * 0.05, 1.4, 4.4], [0.1, 0.9, 0]); st.cam.fov = 42; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      const bp = toScreen(brain.position.clone(), st.cam);
      Rs.forEach((R, i) => {
        const k = clamp((lb - 0.5 - i * 0.6) * 2);
        const h = R.ch.root.getObjectByName('mixamorigHead').getWorldPosition(new THREE.Vector3());
        const s = toScreen(h, st.cam);
        for (let j = 0; j < 3; j++) { const ox = (hash(i * 3 + j) - 0.5) * 80, oy = (hash(i * 7 + j) - 0.5) * 60; D.line(c, bp.x + ox, bp.y + oy, mix(bp.x + ox, s.x, k), mix(bp.y + oy, s.y, k), 'rgba(255,230,0,0.85)', 1.2); }
        if (k >= 1) { D.crosshair(c, s.x, s.y, 8, PAL.yellow, 1.5); }
      });
      c.save(); c.translate(650, 1000); c.rotate(-Math.PI / 2); D.txt(c, 'PSYCHE', 0, 0, { font: 'ArchivoBlack', size: 36, color: K.blue, ls: 6 }); c.restore();
      c.save(); c.translate(1880, -200 + (lb * 60) % 400); c.rotate(Math.PI / 2); D.txt(c, 'PSYCHE PSYCHE', 0, 0, { font: 'ArchivoBlack', size: 200, color: K.blue, ls: 10 }); c.restore();
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, blend: 'add', bg: '#000000', back: stdBack(29, t, { color: 'rgba(30,34,255,0.14)' }), over: O.tex, grain: 0.05 });
    },
  };
}

// ---------------------------------------------------------------- S12 TRANSFER (wire boxes, yellow UI)
export function sTransfer() {
  let st, brain, bm, boxes = [];
  return {
    init() {
      st = stage({ lights: false });
      bm = surf('contour', { colA: '#3DFF3A', colB: '#000', freq: 60, thick: 0.5, band: 1, side: THREE.DoubleSide });
      brain = makeBrain(bm); brain.scale.setScalar(0.5); st.scene.add(brain);
      for (let i = 0; i < 3; i++) { const b = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.2, 1.2, 1.2)), new THREE.LineBasicMaterial({ color: i === 0 ? 0x3dff3a : 0xffe600 })); b.position.set(i * 1.6, 0, 0); st.scene.add(b); boxes.push(b); }
      const pts = []; const R = rng(3); for (let i = 0; i < 4000; i++) pts.push(1.6 + (R() - .5) * 1, (R() - .5) * 0.25 - 0.3, (R() - .5) * 1);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      st.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffe600, size: 0.012 })));
      const grid = new THREE.GridHelper(12, 60, 0x1e22ff, 0x0b1170); grid.position.y = -0.62; st.scene.add(grid);
    },
    render(ctx) {
      const { lb, t } = ctx;
      brain.rotation.y = t * 0.8; brain.position.set(0, Math.sin(t) * 0.05, 0);
      lookAt(st.cam, [-1.2 + lb * 0.28, 1.6, 2.8], [0.6 + lb * 0.15, -0.1, 0]); st.cam.fov = 42; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      const labels = [['EJECT', 0], ['TRANSF', 1.5], ['SAVE', 3]];
      labels.forEach(([w, at], i) => { if (lb < at) return; const p = toScreen(new THREE.Vector3(i * 1.6, -0.62, 0.6), st.cam); c.save(); c.translate(p.x, p.y); c.rotate(0.22); D.txt(c, w, 0, 0, { font: 'ArchivoBlack', size: 44, color: PAL.yellow, ls: 3 }); D.rect(c, 0, 16, 180, 10, PAL.yellow); c.restore(); });
      D.txt(c, '◧ FILTER', 1500, 90, { font: 'ArchivoBlack', size: 30, color: '#fff' }); D.progress(c, 1500, 110, 300, 12, clamp(lb / 7), { color: '#fff' });
      D.txt(c, 'TRANSFER 0071 → 0072', 120, 980, { size: 14, color: PAL.yellow, ls: 3, weight: 700 });
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, blend: 'add', bg: '#000000', back: stdBack(31, t), over: O.tex, grain: 0.05, rgb: 2 });
    },
  };
}

// ---------------------------------------------------------------- S13 BIO-CYBERNETIC (wire bundles around shell)
export function sBio() {
  let st, R, lines;
  return {
    init() {
      st = stage({ lights: false });
      R = runner(); R.use('contour', { colA: '#3a50ff', colB: '#000', freq: 90, thick: 0.7, band: 1 }); st.scene.add(R.root);
      lines = new THREE.Group(); const Rr = rng(5);
      const cols = [0xff2a12, 0x3dff3a, 0xffffff, 0xff2d9b];
      for (let i = 0; i < 26; i++) {
        const pts = []; const a0 = Rr() * 6.28, y0 = 0.9 + Rr() * 0.8, rad = 0.22 + Rr() * 0.18, dy = (Rr() - 0.5) * 0.03;
        for (let k = 0; k < 40; k++) { const a = a0 + k * 0.16; pts.push(new THREE.Vector3(Math.cos(a) * rad, y0 + k * dy, Math.sin(a) * rad)); }
        const g = new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(pts).getPoints(160));
        lines.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: cols[i % 4], transparent: true, opacity: 0.85 })));
      }
      st.scene.add(lines);
    },
    render(ctx) {
      const { lb, t } = ctx;
      R.pose('idle', 1 + t * 0.2).time(t);
      lines.rotation.y = t * 0.5;
      lines.children.forEach((l, i) => { l.geometry.setDrawRange(0, Math.floor(160 * clamp((lb - i * 0.03) / 3))); });
      lookAt(st.cam, [1.4, 1.5, 1.2], [0, 1.1, 0]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      D.txt(c, 'BIO', 1420, 780, { font: 'ArchivoBlack', size: 34, color: '#fff' }); D.txt(c, 'CYBERNETIC', 1420, 816, { font: 'ArchivoBlack', size: 34, color: '#fff' });
      U.blocks(c, 1420, 830, 220, 30, 10, 0.4, Math.floor(lb * 4), K.green);
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, blend: 'add', bg: '#000000', back: stdBack(37, t), over: O.tex, grain: 0.05, rgb: 3 });
    },
  };
}

// ---------------------------------------------------------------- S14 STAND BY / PLEASE (blue card)
export function sStandby() {
  let st, R;
  return {
    init() { st = stage({ lights: false }); R = runner(); R.use('contour', { colA: '#6f78ff', colB: '#1E22FF', freq: 60, thick: 0.5, band: 1 }); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t } = ctx;
      const d = R.ch.clips.find(c => c.name === 'walk').duration; R.pose('walk', (t * 0.8) % d).time(t);
      lookAt(st.cam, [0, 1.2, 3.2 - lb * 0.1], [0, 1.0, 0]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const c = O.begin();
      const word = Math.floor(lb) % 2 ? 'PLEASE' : 'STAND BY';
      U.checker(c, 520, 470, 140, 2, '#ffffff', '#1E22FF'); U.checker(c, 1260, 470, 140, 2, '#ffffff', '#1E22FF');
      U.glyph(c, 690, 480, 60, Math.floor(lb), '#fff');
      D.txt(c, 'LATCH', 770, 500, { size: 14, color: '#fff', weight: 700 }); D.txt(c, 'PULL   KL2 KLA', 770, 518, { size: 11, color: '#fff' });
      D.txt(c, word, 770, 575, { font: 'ArchivoBlack', size: 58, color: K.green });
      D.hazard(c, 1110, 540, 120, 26, 8, 'rgba(0,0,0,0)', K.green);
      for (const [x, y] of [[480, 440], [1420, 440], [480, 640], [1420, 640]]) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(x, y, 16, 16); }
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, alpha: 0.6, bg: '#1E22FF', over: O.tex, grain: 0.04 });
    },
  };
}
