// DROP 2 "MARATHON": orbital drop -> atmospheric entry -> landing run -> kaleido -> type storm -> helmet hero -> montage -> climax
import { THREE, PAL, E, ease, clamp, mix, smooth, fract, layer, V3, hash, rng, noise1, stage, draw3D, lookAt, look, blit, bloom, feedback, D, WLD, S, toScreen, field, pulse, stepIdx, beatPhase, setS, surf, rt, shader, pass, setU, W, H } from '../lib/kit.js';
import { runner, head, helmet } from '../lib/actors.js';

const INK = '#0b0b0c', PAPER = '#E6E7E3';

// ---------------------------------------------------------------- S23 ORBITAL DROP
export function sDrop() {
  let st, planet, stars;
  return {
    init() {
      st = stage({ lights: false });
      planet = WLD.makePlanet({ ocean: '#0f4550', land: '#6d7b58', land2: '#cfc09c', atmo: '#9fe0ff', clouds: 1, halo: 1.2, cloudScale: 5.5 });
      planet.scale.setScalar(4); st.scene.add(planet);
      stars = WLD.makeStars(3000, 70, 1.4); st.scene.add(stars);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const pm = planet.userData.mat; pm.uniforms.time.value = t; pm.uniforms.spin.value = 3.6 + t * 0.02; pm.uniforms.sunDir.value.set(0.5, 0.6, 0.8).normalize(); pm.uniforms.ambient.value = 0.05;
      const k = 1 - Math.pow(1 - clamp(lb / 8), 2.5);
      const dir = new THREE.Vector3(0.25, 0.45, 1).normalize();
      const dist = mix(9.5, 4.1, k);
      const pos = dir.clone().multiplyScalar(dist);
      st.cam.position.copy(pos);
      const tgt = new THREE.Vector3(0, 0, 0).lerp(dir.clone().multiplyScalar(3.4).add(new THREE.Vector3(0.6, -0.3, 0)), k);
      st.cam.up.set(Math.sin(lb * 0.22 + lb * lb * 0.02), Math.cos(lb * 0.22 + lb * lb * 0.02), 0).normalize();
      st.cam.lookAt(tgt); st.cam.fov = mix(40, 70, k); st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const O = layer('ui'); const o = O.begin();
      // radial speed lines
      const R2 = rng(Math.floor(t * 30));
      const sp = 0.2 + k * 1.5;
      for (let i = 0; i < 70 * sp; i++) { const a = R2() * Math.PI * 2, r0 = 200 + R2() * 700, len = 60 + R2() * 400 * sp; o.strokeStyle = `rgba(241,241,236,${0.15 + R2() * 0.4})`; o.lineWidth = R2() < 0.1 ? 2.5 : 1; o.beginPath(); o.moveTo(960 + Math.cos(a) * r0, 540 + Math.sin(a) * r0); o.lineTo(960 + Math.cos(a) * (r0 + len), 540 + Math.sin(a) * (r0 + len)); o.stroke(); }
      const alt = Math.max(0, (dist - 4) * 60000);
      D.txt(o, 'ALT', 110, 830, { size: 16, color: PAL.lime, ls: 4, weight: 700 });
      D.txt(o, Math.floor(alt).toLocaleString('en-US').padStart(7, '0') + ' M', 110, 950, { font: 'SairaXC', weight: 900, size: 130, color: PAL.lime });
      D.txt(o, `V ${(2.1 + k * 7.6).toFixed(2)} KM/S · PITCH -${(12 + k * 60).toFixed(1)}°`, 116, 990, { size: 15, color: '#f1f1ec', ls: 2 });
      D.brackets(o, 660, 240, 600, 600, 30, PAL.lime, 2); D.crosshair(o, 960, 540, 14, PAL.lime, 2);
      D.label(o, 'DROP ZONE 07', 1450, 200, { size: 22, pad: 10 });
      D.dataBlock(o, 1450, 250, ['POD ....... RP-0072', 'TARGET .... PERIMETER', 'WINDOW .... 00:0' + (8 - Math.floor(lb)) + ':' + String(59 - (frame % 60)).padStart(2, '0'), 'DEPLOY .... CONFIRMED'], { size: 14, color: '#f1f1ec', ls: 1.5 });
      D.hudCorners(o, { tl: 'DROP POD // RP-0072', tr: 'G ' + (1 + k * 6).toFixed(1), bl: D.tc(frame), br: 'TAU CETI IV', color: '#f1f1ec' });
      // pod doors opening
      const door = 1 - ease(lb / 0.5, E.outX);
      if (door > 0) { D.rect(o, 0, 0, 960 * door, 1080, INK); D.rect(o, 1920 - 960 * door, 0, 960 * door, 1080, INK); D.hazard(o, 960 * door - 30, 0, 30, 1080, 12, INK, PAL.lime); }
      O.end();
      ctx.fx.shakeX = noise1(t * 30) * 0.004 * k; ctx.fx.shakeY = noise1(t * 30 + 9) * 0.004 * k;
      look({ target: ctx.out, t3d: t3, raw: true, bg: '#000000', over: O.tex, rgb: 2 + 8 * k, grain: 0.035, contrast: 1.1 });
    },
  };
}

// ---------------------------------------------------------------- S24 ATMOSPHERIC ENTRY
export function sEntry() {
  const WORDS = ['TAU', 'CETI', 'IV', 'DROP', 'ZONE', '07', '2893', 'NOW'];
  return {
    render(ctx) {
      const { lb, t, frame } = ctx;
      const heat = Math.sin(clamp(lb / 7) * Math.PI) * 0.95;
      const f = field(WLD.rushMat, 'rush', { time: t, speed: 2.4 + lb * 0.3, heat, streaks: 1.2, c1: V3('#0c1422'), c2: V3('#e3ecf2'), c3: V3('#ffffff'), c4: V3('#ff5a1f'), center: new THREE.Vector2(noise1(t * 2) * 0.03, noise1(t * 2 + 5) * 0.03) });
      const O = layer('ui'); const o = O.begin();
      const bi = Math.floor(lb), ph = lb - bi;
      for (let j = 0; j < 2; j++) {
        const w = WORDS[(bi - j + 8) % 8]; const p = ph + j;
        const sc = Math.pow(p + 0.15, 2.6) * 1.2;
        const a = clamp(1 - (p - 0.5) / 1.2) * clamp(p * 6);
        if (a <= 0) continue;
        o.save(); o.globalAlpha = a; o.translate(960, 540); o.scale(sc, sc);
        D.txt(o, w, 0, 110, { font: 'SairaXC', weight: 900, size: 300, color: j === 0 ? '#ffffff' : null, stroke: j ? '#ffffff' : null, lw: 2 / sc, align: 'center', ls: 6 });
        o.restore();
      }
      // pod window vignette
      o.save(); o.fillStyle = INK; o.beginPath(); o.rect(0, 0, 1920, 1080); o.ellipse(960, 540, 900, 520, 0, 0, Math.PI * 2, true); o.fill('evenodd'); o.restore();
      o.strokeStyle = '#2a2c2f'; o.lineWidth = 18; o.beginPath(); o.ellipse(960, 540, 905, 525, 0, 0, Math.PI * 2); o.stroke();
      for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; D.rect(o, 960 + Math.cos(a) * 905 - 4, 540 + Math.sin(a) * 525 - 4, 8, 8, '#777'); }
      D.txt(o, `HULL ${Math.floor(1200 + heat * 1650)}°C`, 1760, 90, { size: 18, color: heat > 0.6 ? PAL.orange : '#f1f1ec', ls: 3, weight: 700, align: 'right' });
      D.progress(o, 1440, 110, 320, 12, heat, { color: heat > 0.6 ? PAL.orange : '#f1f1ec' });
      D.txt(o, 'ATMOSPHERIC ENTRY', 160, 90, { size: 18, color: '#f1f1ec', ls: 5, weight: 700 });
      D.txt(o, D.tc(frame), 160, 1010, { size: 13, color: '#f1f1ec', ls: 2 });
      O.end();
      ctx.fx.shakeX = noise1(t * 40) * 0.006 * heat; ctx.fx.shakeY = noise1(t * 40 + 3) * 0.006 * heat;
      look({ target: ctx.out, t3d: f, raw: true, over: O.tex, rgb: 4 + 10 * heat, grain: 0.04 });
    },
  };
}

// ---------------------------------------------------------------- S25 LANDING RUN (toward camera)
export function sLanding() {
  let st, R, ground, gtex, dust;
  return {
    init() {
      st = stage({ env: true, key: 2.8, rim: 4 });
      R = runner(); R.use('shell'); st.scene.add(R.root);
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
      x.fillStyle = '#16181b'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#d2ff00'; x.lineWidth = 3; x.strokeRect(0, 0, 256, 256); x.fillStyle = 'rgba(210,255,0,0.5)'; x.fillRect(124, 124, 8, 8);
      gtex = new THREE.CanvasTexture(c); gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(40, 80); gtex.colorSpace = THREE.NoColorSpace; gtex.anisotropy = 8;
      ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 160), new THREE.MeshBasicMaterial({ map: gtex, color: 0x9a9a9a }));
      ground.rotation.x = -Math.PI / 2; ground.position.z = -60; st.scene.add(ground);
      dust = WLD.makeStars(1500, 12, 2.0, '#ffffff'); st.scene.add(dust);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      R.runBeats(lb); R.root.rotation.y = 0;
      gtex.offset.y = -lb * 0.4 * 7.4 / 2;
      dust.position.z = (lb * 3) % 12; dust.rotation.y = lb * 0.02;
      const beat = Math.floor(lb);
      const low = lb >= 4 && beat % 2 === 1;
      lookAt(st.cam, [Math.sin(t * 0.8) * 0.4, low ? 0.35 : 1.1, 2.6 + Math.sin(t) * 0.1], [0, low ? 1.1 : 1.0, 0]); st.cam.fov = low ? 52 : 38; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const U = layer('under'); const u = U.begin();
      const g = u.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, '#d9dcd8'); g.addColorStop(0.6, '#f3f3ee'); g.addColorStop(1, '#ffffff'); u.fillStyle = g; u.fillRect(0, 0, 1920, 1080);
      const fs = D.fitSize(u, 'RUNNER 0072', 1800, { font: 'SairaXC', weight: 900 });
      D.txt(u, 'RUNNER 0072', 960, 330 + fs * 0.3, { font: 'SairaXC', weight: 900, size: fs, color: INK, align: 'center', ls: 4 });
      D.txt(u, 'ランナー · 跑者 · DEPLOYED', 960, 470, { font: 'DotGothic', size: 28, color: INK, align: 'center', ls: 10 });
      U.end();
      const O = layer('ui'); const o = O.begin();
      D.hudCorners(o, { tl: 'SURFACE // ZONE 07', tr: 'TEMP 288K · WIND 4.2', bl: D.tc(frame), br: 'RUNNER 0072 ONLINE', color: INK });
      O.end();
      look({ target: ctx.out, t3d: t3, under: U.tex, over: O.tex, exposure: 1.05, grain: 0.035 });
    },
  };
}

// ---------------------------------------------------------------- S26 KALEIDO
const kaleMat = shader(/* glsl */`
uniform sampler2D tex; uniform float segs, rotA, zoom; uniform vec2 res;
void main(){ vec2 p = (vUv - .5) * vec2(res.x / res.y, 1.); float r = length(p) / zoom; float a = atan(p.y, p.x) + rotA;
  float seg = TAU / segs; a = mod(a, seg); a = abs(a - seg * .5);
  vec2 q = vec2(cos(a), sin(a)) * r; q.x /= res.x / res.y; vec2 uv2 = q * .95 + vec2(.5, .5); uv2 = abs(mod(uv2 + 1., 2.) - 1.); vec4 c = texture2D(tex, uv2);
  gl_FragColor = c; }`, { tex: null, segs: 6, rotA: 0, zoom: 1, res: new THREE.Vector2(W, H) });
export function sKaleido() {
  let st, R;
  const PALS = [[INK, PAL.lime], [PAL.lime, INK], ['#1a22d8', '#f1f1ec'], [INK, '#ff3ea5']];
  return {
    init() { st = stage({ lights: false }); R = runner(); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const beat = Math.floor(lb); const [bgc, lc] = PALS[beat % 4];
      R.use('contour', { colA: lc, colB: bgc, freq: 60, thick: 0.7, band: 0, lightDir: [0.5, 0.7, 0.6] }).runBeats(lb).time(t);
      R.root.rotation.y = lb * 0.3;
      lookAt(st.cam, [0, 1.1, 1.9], [0, 1.0, 0]); st.cam.fov = 38; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const kick = S.env(S.KICKS, ctx.b, 0.15);
      const Us = layer('under'); const us = Us.begin();
      D.hazard(us, 0, 0, 1920, 1080, 70, bgc, lc + '33', t * 200);
      const fs = D.fitSize(us, 'MARATHON', 1900, { font: 'SairaXC', weight: 900 });
      for (let i = 0; i < 4; i++) D.txt(us, i % 2 ? 'マラソン' : 'MARATHON', 960 + Math.sin(t + i) * 200, 250 + i * 260, { font: i % 2 ? 'Dela' : 'SairaXC', weight: 900, size: i % 2 ? 220 : fs * 0.8, color: lc, align: 'center' });
      Us.end();
      const src = rt('kaleSrc', { depth: false });
      look({ target: src, t3d: t3, raw: true, bg: bgc, under: Us.tex });
      setU(kaleMat, { tex: src.texture, segs: [6, 8, 4, 12][Math.floor(lb / 2) % 4], rotA: t * 0.4, zoom: 1 + 0.12 * kick + lb * 0.05, res: new THREE.Vector2(W, H) });
      const K = rt('kale', { depth: false }); pass(kaleMat, K);
      const O = layer('ui'); const o = O.begin();
      D.emblem(o, 960, 540, 60 + 30 * kick, lc);
      D.hudCorners(o, { tl: 'MIRROR // ' + ['HEX', 'OCT', 'QUAD', 'DODEC'][Math.floor(lb / 2) % 4], tr: 'RUNNERS ∞', bl: D.tc(frame), br: 'MARATHON', color: lc });
      O.end();
      look({ target: ctx.out, t3d: K.texture, raw: true, bg: bgc, over: O.tex, rgb: 3 + 8 * kick, grain: 0.035 });
    },
  };
}

// ---------------------------------------------------------------- S27 TYPE STORM (runner silhouette window)
export function sStorm() {
  let st, R;
  const ROWS = [['MARATHON', 'SairaXC', 900], ['マラソン', 'Dela', 400], ['RUNNER 0072', 'JBM', 800], ['马拉松', 'NotoSC', 900], ['RE:PRINT', 'Silkscreen', 400], ['TAU CETI IV', 'Michroma', 400], ['UESC', 'ArchivoBlack', 400], ['奔跑不止', 'NotoSC', 900]];
  function drawRows(c, lb, t, fg) {
    for (let i = 0; i < 9; i++) {
      const [w, f, wt] = ROWS[i % ROWS.length]; const h = 120;
      const size = i % 3 === 0 ? 140 : 100;
      const dir = i % 2 ? 1 : -1; const sp = 600 + (i * 137) % 500;
      D.ticker(c, w + '  ', 60 + i * h + size * 0.35, dir * t * sp, { font: f, weight: wt, size, color: fg, gap: 30, ls: 2 });
    }
  }
  return {
    init() { st = stage({ lights: false }); R = runner(); R.use('flat', { colA: '#ffffff' }); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const beat = Math.floor(lb);
      R.runBeats(lb); R.root.rotation.y = Math.PI / 2; R.root.position.x = mix(-0.6, 0.6, (lb % 4) / 4);
      lookAt(st.cam, [0, 0.95, 2.2], [0, 0.95, 0]); st.cam.fov = 50; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const swap = beat % 2 === 1;
      const A1 = swap ? PAL.lime : INK, A2 = swap ? INK : PAL.lime;
      const In = layer('under'); const ci = In.begin(A1); drawRows(ci, lb, t * 1.3 + 3, A2); In.end();
      const Out = layer('back'); const co = Out.begin(A2); drawRows(co, lb, t, A1); Out.end();
      const O = layer('ui'); const o = O.begin();
      D.hudCorners(o, { tl: 'SIGNAL // BROADCAST', tr: 'ALL CHANNELS', bl: D.tc(frame), br: 'RE:PRINT', color: A1 });
      O.end();
      look({ target: ctx.out, back: Out.tex, under: In.tex, mask: t3, over: O.tex, rgb: 4 * S.env(S.KICKS, ctx.b, 0.12), grain: 0.035 });
    },
  };
}

// ---------------------------------------------------------------- S28 HELMET HERO
export function sHero() {
  let st, Hm, dust;
  const COLS = [PAL.lime, '#ff3ea5', '#2a44ff', '#35f2ff'];
  return {
    init() {
      st = stage({ env: true, key: 2, rim: 7, hemi: 0.2 });
      Hm = helmet(); st.scene.add(Hm.root);
      dust = WLD.makeStars(800, 3, 1.6, PAL.lime); st.scene.add(dust);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const beat = Math.floor(lb); const L = st.scene.userData.lights;
      L.rimA.color.set(COLS[beat % 4]); L.rimB.color.set(COLS[(beat + 2) % 4]);
      const kick = S.env(S.KICKS, ctx.b, 0.12);
      L.rimA.intensity = 6 + 6 * kick;
      Hm.root.rotation.set(0.15 * Math.sin(t), lb * 0.35 - 0.8, 0);
      dust.rotation.y = t * 0.2;
      const a = lb * 0.1;
      lookAt(st.cam, [Math.sin(a) * 1.6, 0.15, Math.cos(a) * 1.6], [0, 0, 0]); st.cam.fov = 34 - kick * 2; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const BL = bloom(t3, 1.0);
      const U = layer('under'); const u = U.begin();
      const fs = D.fitSize(u, '0072', 1800, { font: 'SairaXC', weight: 900 });
      D.txt(u, '0072', 960, 540 + fs * 0.34, { font: 'SairaXC', weight: 900, size: fs, color: '#141416', align: 'center' });
      U.end();
      const O = layer('ui'); const o = O.begin();
      D.txt(o, 'SHELL 0072', 110, 170, { font: 'SairaXC', weight: 900, size: 80, color: COLS[beat % 4] });
      D.txt(o, 'RUNNER CLASS // ONLINE', 116, 204, { size: 15, color: '#f1f1ec', ls: 4, weight: 700 });
      D.dataBlock(o, 1500, 880, ['OPTICS ... 12K', 'HUD ...... LIVE', 'OXYGEN ... 100%', 'FACTION .. NONE'], { size: 14, color: '#f1f1ec', ls: 1.5 });
      D.hudCorners(o, { tl: 'HERO CAM', tr: 'ISO 3200', bl: D.tc(frame), br: 'UESC MARATHON', color: '#f1f1ec' });
      O.end();
      look({ target: ctx.out, t3d: t3, bg: '#050506', under: U.tex, over: O.tex, bloomTex: BL, bloom: 1.0, rgb: 2 + 6 * kick, grain: 0.035 });
    },
  };
}

// ---------------------------------------------------------------- S29 MONTAGE (reprise at half-beat cuts)
export function sMontage(list) {
  return {
    render(ctx) {
      const i = Math.floor(ctx.lb * 2) % list.length;
      const [shot, lb0, invert] = list[i];
      const lb = lb0 + (ctx.lb * 2 % 1) * 0.5;
      shot.render({ ...ctx, lb, lt: lb * 0.4, p: lb / 8 });
      if (invert) ctx.fx.invert = true;
    },
  };
}

// ---------------------------------------------------------------- S30 CLIMAX
export function sClimax() {
  let st, R;
  return {
    init() { st = stage({ lights: false }); R = runner(); st.scene.add(R.root); },
    render(ctx) {
      const { lb, t, frame } = ctx;
      if (lb >= 7.75) { look({ target: ctx.out, bg: '#000000' }); return; }
      const beat = Math.floor(lb);
      R.use('contour', { colA: PAL.lime, colB: INK, freq: 55, thick: 0.72, band: 0, rimAmt: 0.8, rimCol: PAL.lime, lightDir: [0.5, 0.7, 0.6] }).runBeats(lb * 1.0).time(t);
      R.root.rotation.y = 0;
      const push = ease(clamp((lb - 5.5) / 2.2), E.inX);
      lookAt(st.cam, [0, 1.2 + push * 0.45, mix(3.0, 0.25, push)], [0, 1.1 + push * 0.5, 0]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const tr = feedback(t3, { decay: 0.93, zoom: 1.03, mode: 0, reset: lb < 0.05 });
      const U = layer('under'); const u = U.begin();
      const words = ['RUN', 'DIE', 'PRINT', 'RUN', 'AGAIN', 'RUN', 'RUN', 'RUN'];
      const w = words[beat % 8];
      if (beatPhase(lb) < 0.5 || lb > 4) {
        const fs = Math.min(D.fitSize(u, w, 1800, { font: 'SairaXC', weight: 900 }), 1000);
        D.txt(u, w, 960, 540 + fs * 0.36, { font: 'SairaXC', weight: 900, size: fs, color: beat % 2 ? '#1a22d8' : '#ff2b14', align: 'center' });
      }
      U.end();
      const O = layer('ui'); const o = O.begin();
      D.hudCorners(o, { tl: 'RUNNER 0072 // SPRINT', tr: 'CADENCE MAX', bl: D.tc(frame), br: 'MARATHON', color: PAL.lime });
      O.end();
      if (lb > 4 && lb < 7.5) ctx.fx.invert = Math.floor(lb * 4) % 2 === 1;
      const wo = smooth(6.6, 7.6, lb);
      look({ target: ctx.out, t3d: tr, raw: true, blend: 'max', bg: INK, under: U.tex, over: O.tex, rgb: 4 + 12 * smooth(4, 7, lb), grain: 0.04 });
      if (wo > 0) { const L = layer('wo'); L.begin(`rgba(255,255,255,${wo.toFixed(3)})`); L.end(); blit(L.tex, ctx.out); }
    },
  };
}
