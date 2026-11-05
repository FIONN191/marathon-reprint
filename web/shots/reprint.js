// REPRINT: particles reassemble into a new shell -> helmet power-on -> "RUN."
import { THREE, PAL, E, ease, clamp, mix, smooth, layer, V3, hash, rng, noise1, stage, draw3D, lookAt, look, blit, bloom, D, WLD, S, toScreen, field, beatPhase, setS, rt } from '../lib/kit.js';
import { runner, helmet } from '../lib/actors.js';

// ---------------------------------------------------------------- S21 REASSEMBLY
export function sReassemble() {
  let st, P, R;
  return {
    init() {
      st = stage({ lights: false });
      const pos = WLD.sampleBody('xbot', 'idle', 0.5, 60000, 0.003);
      P = WLD.makeParticles(pos, { color: '#f4f4f0', color2: '#0b0b0c', size: 2.3, lift: 3.5, spread: 2.2, seed: 9 });
      st.scene.add(P);
      R = runner(); R.use('print'); st.scene.add(R.root);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const conv = ease(lb / 3.6, E.inOutQuad || E.ioQ);
      P.material.uniforms.t.value = t; P.material.uniforms.prog.value = 1.35 * (1 - conv); P.material.uniforms.sweepY.value = 0;
      P.visible = lb < 4.2;
      R.pose('idle', 0.5);
      const clipY = lb < 3.4 ? -1 : mix(-0.02, 1.9, ease((lb - 3.4) / 3.2, E.ioQ));
      R.set('print', { clipY, glow: 1.8, lightDir: [0.4, 0.7, 0.8], time: t });
      R.root.visible = lb >= 3.4;
      lookAt(st.cam, [0, 0.8, 3.6 - lb * 0.12], [0, 0.92, 0]); st.cam.fov = 36; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const gel = field(WLD.gelMat, 'gel', { time: t * 2, c1: V3('#7aa600'), c2: V3('#d9ff3a'), c3: V3('#f7ffe0'), bubbles: 1 });
      const O = layer('ui'); const o = O.begin();
      const pc = lb < 3.4 ? Math.floor(conv * 40) : Math.min(100, 40 + Math.floor(clamp(clipY / 1.85) * 60));
      D.txt(o, String(pc).padStart(3, '0'), 1810, 360, { font: 'SairaXC', weight: 900, size: 330, color: '#0b0b0c', align: 'right' });
      D.label(o, lb < 3.4 ? 'RECOMPILING' : pc < 100 ? 'REPRINTING' : 'COMPLETE', 1440, 420, { size: 26, bg: '#0b0b0c', fg: PAL.lime, pad: 10 });
      D.dataBlock(o, 1440, 480, ['SHELL ...... 0072', 'SOURCE ..... 0071 / RECOVERED', 'MEMORY ..... 97.1%', 'LAYER ...... ' + String(Math.floor(clamp(clipY / 1.85) * 1920)).padStart(4, '0')], { size: 15, color: '#0b0b0c', ls: 1.5, weight: 700 });
      for (let i = 0; i < 12; i++) D.rect(o, 110 + i * 24, 980, 16, 40, i < pc / 100 * 12 ? '#0b0b0c' : 'rgba(0,0,0,0.15)');
      D.txt(o, 'リプリント', 110, 960, { font: 'Dela', size: 60, color: '#0b0b0c' });
      D.hudCorners(o, { tl: 'PRINT BAY 07 // EMERGENCY CYCLE', tr: 'x' + (1 + Math.floor(lb)) + '.0 SPEED', bl: D.tc(frame), br: 'UESC MARATHON', color: '#0b0b0c' });
      O.end();
      if (lb >= 6) ctx.fx.invert = Math.floor(lb * 4) % 2 === 1;
      look({ target: ctx.out, t3d: t3, raw: true, under: gel, over: O.tex, grain: 0.035, rgb: lb > 6 ? 8 : 1 });
    },
  };
}

// ---------------------------------------------------------------- S22 HELMET POWER-ON
export function sHelmet() {
  let st, Hm;
  return {
    init() {
      st = stage({ env: true, key: 1.2, rim: 5, hemi: 0.2 });
      Hm = helmet(); st.scene.add(Hm.root);
      const L = st.scene.userData.lights; L.rimA.color.set(PAL.lime); L.rimB.color.set('#ff3ea5');
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const L = st.scene.userData.lights;
      const on = clamp(Math.floor(lb * 2) / 12);
      L.key.intensity = 0.3 + 2.6 * on; L.rimA.intensity = 1 + 7 * on; L.rimB.intensity = 0.5 + 5 * on; L.hemi.intensity = 0.1 + 0.3 * on;
      st.scene.environmentIntensity = 0.2 + 0.8 * on;
      Hm.root.rotation.set(0.1, -0.7 + lb * 0.09, 0);
      lookAt(st.cam, [0, 0.05, 1.45 - lb * 0.03], [0.12, 0, 0]); st.cam.fov = 32; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      const BL = bloom(t3, 1.2);
      const U = layer('under'); const u = U.begin();
      D.txt(u, '0072', 1320, 760, { font: 'SairaXC', weight: 900, size: 620, color: null, stroke: `rgba(210,255,0,${0.15 + 0.5 * on})`, lw: 2, align: 'center' });
      U.end();
      const O = layer('ui'); const o = O.begin();
      if (lb > 2.4) {
        const s = D.typewriter('WELCOME BACK, RUNNER.', (lb - 2.4) / 1.2);
        D.txt(o, s, 110, 900, { font: 'JBM', size: 48, weight: 700, color: '#f1f1ec', ls: 4 });
        if (Math.floor(lb * 4) % 2 === 0) D.rect(o, 110 + D.measure(o, s, { font: 'JBM', size: 48, weight: 700, ls: 4 }) + 8, 862, 24, 44, PAL.lime);
      }
      D.dataBlock(o, 116, 960, ['SHELL 0072 · INTEGRITY 100%', 'NEURAL SYNC ......... LOCKED', 'DEPLOYMENT .......... READY'], { size: 14, color: PAL.lime, ls: 2 });
      for (let i = 0; i < 12; i++) D.rect(o, 116 + i * 30, 180, 22, 22, i < on * 12 ? PAL.lime : 'rgba(210,255,0,0.15)');
      D.txt(o, 'SYSTEMS ONLINE', 116, 160, { size: 14, color: '#f1f1ec', ls: 3, weight: 700 });
      D.hudCorners(o, { tl: 'SHELL 0072 // BOOT', tr: 'VISOR ' + (on > 0.5 ? 'ACTIVE' : 'INIT'), bl: D.tc(frame), br: 'UESC MARATHON', color: '#f1f1ec' });
      O.end();
      if (lb >= 7) {
        const R2 = layer('run'); const c = R2.begin('#000000');
        if (lb > 7.05 && Math.floor(lb * 16) % 4 !== 1) D.txt(c, 'RUN.', 960, 556, { font: 'JBM', weight: 700, size: 44, color: '#f1f1ec', align: 'center', ls: 14 });
        R2.end();
        look({ target: ctx.out, bg: '#000000', over: R2.tex });
        return;
      }
      look({ target: ctx.out, t3d: t3, exposure: 1.0, bg: '#030304', under: U.tex, over: O.tex, bloomTex: BL, bloom: 0.9, grain: 0.035, rgb: 1.5 });
    },
  };
}
