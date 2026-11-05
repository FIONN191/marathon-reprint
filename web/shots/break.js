// BREAK "DEATH": fall -> dissolve -> ascent -> data stream
import { THREE, PAL, E, ease, clamp, mix, smooth, fract, layer, V3, hash, rng, noise1, stage, draw3D, lookAt, look, blit, bloom, feedback, D, WLD, S, toScreen, field, pulse, stepIdx, beatPhase, setS, surf, rt, shader, W, H } from '../lib/kit.js';
import { runner, head } from '../lib/actors.js';

const GREY = '#D5D8D9', INK = '#16181a', BLUE = '#1f2fff', PINK = '#ff3ea5';
function fallXf(root, k) { root.rotation.set(-k * 1.25, Math.PI / 2 - 0.4, 0.15 * k); root.position.set(0, 0.25 * k - 0.1, -0.2 * k); }

// shared UI furniture in the style of annotated light-grey boards
function softUI(c, lb, frame, pts) {
  D.rect(c, 0, 468, 1920, 150, 'rgba(255,255,255,0.28)');
  D.rect(c, 250, 480, 10, 126, BLUE); D.rect(c, 1660, 480, 10, 126, BLUE);
  D.brackets(c, 270, 478, 1380, 130, 14, 'rgba(22,24,26,0.5)', 1.2);
  D.txt(c, 'L1', 1690, 520, { size: 16, color: INK, weight: 700, ls: 2 }); D.txt(c, 'SYSTM', 1690, 542, { size: 16, color: INK, weight: 700, ls: 2 });
  pts.forEach((p, i) => {
    const col = i % 3 === 1 ? PINK : BLUE;
    D.rect(c, p.x - 7, p.y - 7, 14, 14, col);
    D.txt(c, 'P' + (i + 1), p.x + 12, p.y - 8, { size: 11, color: col, weight: 700, ls: 1 });
    D.rect(c, p.x + 12, p.y - 2, 26, 2, col);
  });
  for (let i = 0; i < 7; i++) D.crosshair(c, 180 + i * 260, 900 + (i % 2) * 40, 5, 'rgba(22,24,26,0.35)', 1);
}

// ---------------------------------------------------------------- S17 FALL (slow motion, ghosting)
export function sFall() {
  let st, R;
  return {
    init() { st = stage({ lights: false }); R = runner(); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const k = ease(lb / 8, E.outQ);
      R.pose('run', 0.3 + lb * 0.012); fallXf(R.root, k); R.root.updateMatrixWorld(true);
      lookAt(st.cam, [2.9, 1.0 - k * 0.3, 1.6], [0, 0.75 - k * 0.3, 0]); st.cam.fov = 36; st.cam.updateProjectionMatrix();
      R.use('flat', { colA: '#ffffff' });
      const sil = draw3D(st.scene, st.cam, '3d_b');
      const ghost = feedback(sil, { decay: 0.965, shift: [0.0006, 0.0012], zoom: 1.002, mode: 0, reset: lb < 0.05 });
      R.use('toon', { colA: '#2a2d30', colB: '#8a8f93', colC: '#e9ebea', rimAmt: 0, levels: 4, lightDir: [0.3, 0.9, 0.5] });
      const t3 = draw3D(st.scene, st.cam);
      const B = layer('back'); const b = B.begin();
      D.grid(b, 0, 0, 1920, 1080, 120, 'rgba(22,24,26,0.05)');
      const pts = ['mixamorigHead', 'mixamorigLeftHand', 'mixamorigRightHand', 'mixamorigLeftFoot', 'mixamorigSpine1', 'mixamorigRightFoot'].map(n => { const o = R.ch.root.getObjectByName(n); return toScreen(o.getWorldPosition(new THREE.Vector3()), st.cam); });
      softUI(b, lb, frame, pts);
      // ECG strip: three beeps then flat
      b.strokeStyle = INK; b.lineWidth = 1.6; b.beginPath();
      const sweep = Math.min(1920, 200 + lb * 260);
      for (let x = 120; x < sweep; x += 3) {
        const tb = (x - 120) / 260; let y = 800;
        for (const pk of [0.1, 0.975, 1.85]) { const d = tb - pk; if (Math.abs(d) < 0.12) y -= Math.sin((d / 0.12 + 1) * Math.PI) * 70 * (d < 0 ? 1 : -0.5); }
        if (x === 120) b.moveTo(x, y); else b.lineTo(x, y);
      }
      b.stroke(); D.rect(b, sweep - 3, 792, 6, 16, PINK);
      B.end();
      const O = layer('ui'); const o = O.begin();
      D.txt(o, 'SHELL 0071', 110, 170, { font: 'SairaXC', weight: 900, size: 96, color: INK });
      D.txt(o, lb > 0.5 ? 'TERMINATED' : '', 116, 210, { size: 18, color: PINK, weight: 700, ls: 6 });
      D.dataBlock(o, 116, 250, ['T+' + D.tc(Math.floor(lb * 12)), 'VITALS ...... ' + (lb < 2 ? '▮▯▯▯' : 'NONE'), 'UPLINK ...... ARMED'], { size: 13, color: INK, ls: 1.5 });
      D.hudCorners(o, { tl: 'FIELD CAM // ZONE 07', tr: '0.25X SPEED', bl: D.tc(frame), br: 'TAU CETI IV', color: INK });
      O.end();
      look({ target: ctx.out, t3d: ghost, raw: true, lumAlpha: true, alpha: 0.55, colB: '#6b7074', bg: GREY, back: B.tex, grain: 0.035 });
      blit(t3, ctx.out);
      blit(O.tex, ctx.out);
    },
  };
}

// ---------------------------------------------------------------- S18 DISSOLVE
export function sDissolve() {
  let st, P, R;
  return {
    init() {
      st = stage({ lights: false });
      const pos = WLD.sampleBody('xbot', 'run', 0.3 + 8 * 0.012, 60000, 0.004, root => fallXf(root, 1));
      P = WLD.makeParticles(pos, { color: '#2a2d30', color2: BLUE, size: 2.4, lift: 2.6, spread: 1.4 });
      st.scene.add(P);
      R = runner(); R.use('toon', { colA: '#2a2d30', colB: '#8a8f93', colC: '#e9ebea', rimAmt: 0, levels: 4, lightDir: [0.3, 0.9, 0.5] }); st.scene.add(R.root);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      R.pose('run', 0.3 + 8 * 0.012); fallXf(R.root, 1); R.root.updateMatrixWorld(true);
      R.root.visible = lb < 0.5;
      const prog = ease(lb / 7.5, E.ioQ) * 1.35;
      P.material.uniforms.t.value = t; P.material.uniforms.prog.value = prog; P.material.uniforms.sweepY.value = 0.0;
      lookAt(st.cam, [2.9, 0.7 + lb * 0.12, 1.6 + lb * 0.1], [0, 0.45 + lb * 0.18, 0]); st.cam.fov = 36; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const B = layer('back'); const b = B.begin();
      D.grid(b, 0, 0, 1920, 1080, 120, 'rgba(22,24,26,0.05)');
      softUI(b, lb, frame, []);
      B.end();
      const O = layer('ui'); const o = O.begin();
      const words = [['THE', 4.0], ['BODY', 4.35], ['IS', 4.9], ['TEMPORARY.', 5.15]];
      let x = 110;
      words.forEach(([w, at], i) => {
        if (lb < at) return;
        const k = ease((lb - at) / 0.3, E.outX);
        const line = i < 2 ? 0 : 1; if (i === 2) x = 110;
        const y = 820 + line * 170;
        o.save(); o.globalAlpha = k;
        const ww = D.txt(o, w, x, y + (1 - k) * 30, { font: 'SairaXC', weight: 900, size: 180, color: INK, ls: 2 });
        o.restore(); x += ww + 40;
      });
      if (lb > 5.6) D.txt(o, '躯壳只是暂时的', 116, 1040, { font: 'NotoSC', weight: 700, size: 26, color: INK, ls: 8 });
      D.txt(o, 'DECOMPILE ' + String(Math.min(100, Math.floor(prog / 1.35 * 100))).padStart(3, '0') + '%', 1810, 170, { font: 'SairaXC', weight: 900, size: 64, color: INK, align: 'right' });
      D.txt(o, 'CONSCIOUSNESS EXTRACTION IN PROGRESS', 1810, 200, { size: 13, color: BLUE, ls: 2, weight: 700, align: 'right' });
      D.hudCorners(o, { tl: 'FIELD CAM // ZONE 07', tr: '0.25X SPEED', bl: D.tc(frame), br: 'TAU CETI IV', color: INK });
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, bg: GREY, back: B.tex, over: O.tex, grain: 0.035 });
    },
  };
}

// ---------------------------------------------------------------- S19 ASCENT
const skyMat = shader(/* glsl */`
uniform float time; uniform vec2 res; uniform vec3 c1, c2, c3;
void main(){ vec2 p = vUv; float n = fbm(vec2(p.x * 2.2, p.y * 1.4 - time * .35)); float n2 = fbm(vec2(p.x * 5., p.y * 3. - time * .6) + 3.);
  vec3 col = mix(c1, c2, smoothstep(0., 1., p.y));
  col = mix(col, c3, smoothstep(.45, .8, n * .75 + n2 * .35) * .75);
  gl_FragColor = vec4(col, 1.); }`, { time: 0, res: new THREE.Vector2(W, H), c1: V3('#c9d3d8'), c2: V3('#eef1f1'), c3: V3('#ffffff') });
export function sAscent() {
  let st, pts;
  return {
    init() {
      st = stage({ lights: false });
      const n = 26000, pos = new Float32Array(n * 3), R = rng(8);
      for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, r = Math.pow(R(), 1.2) * 2.2; pos.set([Math.cos(a) * r, R() * 20, Math.sin(a) * r], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, size: { value: 4.2 * H / 1080 } }, transparent: true, depthWrite: false,
        vertexShader: `uniform float t, size; varying float vA; void main(){ vec3 p = position; p.y = mod(p.y + t * (2.5 + fract(position.x * 13.) * 3.), 20.) - 4.; float tw = sin(t * 3. + position.z * 40.) * .15; p.x += tw * .2; vA = smoothstep(16., 6., p.y) * smoothstep(-4., -2., p.y); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = size * (4. / -mv.z); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying float vA; void main(){ vec2 d = gl_PointCoord - .5; if (max(abs(d.x),abs(d.y)) > .5) discard; gl_FragColor = vec4(fract(gl_FragCoord.x * .013 + gl_FragCoord.y * .007) < .08 ? vec3(.82,1.,0.) : vec3(.12,.18,1.), vA); }` });
      pts = new THREE.Points(g, m); pts.frustumCulled = false; st.scene.add(pts);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      pts.material.uniforms.t.value = t;
      lookAt(st.cam, [2.2, -1.2 + lb * 0.1, 3.0], [0, 3.5 + lb * 0.3, 0]); st.cam.fov = 42; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const sky = field(skyMat, 'sky', { time: t });
      const O = layer('ui'); const o = O.begin();
      // distant ship with beam
      const sx = 1180, sy = 150;
      const g = o.createLinearGradient(0, sy, 0, 1080); g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      o.fillStyle = g; o.beginPath(); o.moveTo(sx - 6, sy); o.lineTo(sx + 6, sy); o.lineTo(sx + 160, 1080); o.lineTo(sx - 160, 1080); o.fill();
      D.rect(o, sx - 90, sy - 3, 180, 6, INK); D.rect(o, sx + 60, sy - 10, 24, 20, INK); D.rect(o, sx - 110, sy - 1, 40, 2, INK);
      D.brackets(o, sx - 130, sy - 40, 260, 80, 10, BLUE, 1.5); D.txt(o, 'UESC MARATHON · UPLINK', sx - 130, sy - 50, { size: 12, color: BLUE, weight: 700, ls: 2 });
      // Chinese vertical columns
      const cols = [['躯', '壳', '会', '碎'], ['奔', '跑', '不', '止']];
      cols.forEach((col, ci) => col.forEach((ch, i) => {
        const at = 0.8 + ci * 1.6 + i * 0.3; if (lb < at) return;
        const k = ease((lb - at) / 0.4, E.outX);
        o.save(); o.globalAlpha = k; D.txt(o, ch, 1700 - ci * 170, 250 + i * 170 + (1 - k) * 20, { font: 'NotoSC', weight: 900, size: 150, color: INK }); o.restore();
      }));
      if (lb > 5.9) {
        const k = ease((lb - 5.9) / 0.35, E.outX);
        D.rect(o, 0, 610, 1920 * k, 150, BLUE);
        o.save(); o.beginPath(); o.rect(0, 610, 1920 * k, 150); o.clip();
        D.txt(o, 'THE RUN IS NOT.', 110, 728, { font: 'SairaXC', weight: 900, size: 132, color: '#f1f1ec', ls: 6 });
        D.txt(o, 'TO LEAVE THE BODY. TO KEEP THE RUN. TO WAKE UP AGAIN.', 1100, 650, { size: 14, color: '#f1f1ec', ls: 2 });
        o.restore();
      }
      D.hudCorners(o, { tl: 'ASCENT // SIGNAL PATH', tr: 'ALT ' + Math.floor(lb * 4200).toString().padStart(6, '0') + ' M', bl: D.tc(frame), br: 'UPLINK', color: INK });
      O.end();
      look({ target: ctx.out, t3d: t3, raw: true, under: sky, over: O.tex, grain: 0.035 });
    },
  };
}

// ---------------------------------------------------------------- S20 DATA STREAM (head unravels, heartbeat)
export function sStream() {
  let st, Hd, mat;
  return {
    init() {
      st = stage({ lights: false }); Hd = head(); st.scene.add(Hd.root);
      mat = surf('contour', { colA: '#f1f1ec', colB: '#1a22d8', freq: 85, thick: 0.7, band: 1, rimAmt: 0.2, rimCol: '#ffffff', side: THREE.DoubleSide }); Hd.setMat(mat);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const heart = S.eventsIn('x', 0).length; // placeholder no-op
      const hb = Math.max(Math.exp(-beatPhase(lb, 4) * 4 / 0.18), Math.exp(-(((lb - 0.75) % 4 + 4) % 4) / 0.15) * 0.6) * smooth(0, 0.5, lb);
      Hd.root.rotation.set(0.05, 0.6 + lb * 0.05, 0); Hd.root.scale.setScalar(1 + hb * 0.04);
      setS(mat, { time: t, speed: 0.4 });
      lookAt(st.cam, [0, 0, 1.6], [-0.35, 0, 0]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const o = O.begin();
      const R2 = rng(3);
      for (let i = 0; i < 26; i++) { const y = 90 + i * 36, sp = 200 + R2() * 700; D.txt(o, D.hexStr(i * 17 + Math.floor(t * sp / 60), 48), 1920 - ((t * sp + R2() * 2000) % 2600), y, { size: 12, color: 'rgba(241,241,236,0.35)', ls: 3 }); }
      D.txt(o, 'IN TRANSIT', 110, 190, { font: 'SairaXC', weight: 900, size: 120, color: '#f1f1ec' });
      D.txt(o, 'CONSCIOUSNESS PACKET → UESC MARATHON', 116, 232, { size: 16, color: '#f1f1ec', ls: 3, weight: 700 });
      const up = clamp(lb / 7.5);
      D.progress(o, 116, 262, 640, 18, up, { segs: 40, color: '#f1f1ec' });
      D.txt(o, String(Math.floor(up * 100)).padStart(3, '0') + '%', 780, 280, { size: 18, color: '#f1f1ec', weight: 700 });
      // heartbeat trace
      o.strokeStyle = PAL.lime; o.lineWidth = 2; o.beginPath();
      for (let x = 0; x <= 1920; x += 4) { const bb = lb - (1920 - x) / 480; const ph = ((bb % 4) + 4) % 4; let y = 960; if (ph < 0.12) y -= Math.sin(ph / 0.12 * Math.PI) * 80; else if (ph > 0.75 && ph < 0.85) y -= Math.sin((ph - 0.75) / 0.1 * Math.PI) * 45; if (x === 0) o.moveTo(x, y); else o.lineTo(x, y); }
      o.stroke();
      D.hudCorners(o, { tl: 'TRANSFER // PACKET 0071→0072', tr: 'HR ' + (lb > 0.3 ? '—' : '0') + ' BPM', bl: D.tc(frame), br: 'UESC ORBITAL', color: '#f1f1ec' });
      O.end();
      const wo = smooth(5.5, 8, lb);
      look({ target: ctx.out, t3d: t3, raw: true, bg: '#1a22d8', over: O.tex, smear: 60 + 900 * smooth(2, 7.5, lb), smearThr: 0.35, exposure: 1 + hb * 0.3, grain: 0.035, rgb: 2 + hb * 6 });
      if (wo > 0) { const L = layer('wo'); const c = L.begin('rgba(255,255,255,' + (wo * 0.95).toFixed(3) + ')'); L.end(); blit(L.tex, ctx.out); }
    },
  };
}
