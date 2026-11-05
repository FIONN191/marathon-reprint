import { THREE, PAL, E, ease, layer } from '../lib/core.js';
import { character, pose } from '../lib/assets.js';
import { surf, shellMats, applyMat, isJoint, setS } from '../lib/mats.js';
import { stage, draw3D, lookAt } from '../lib/stage.js';
import { look, bloom } from '../lib/post.js';
import * as D from '../lib/draw.js';

export function testShot(variant = 0) {
  let st, ch, mats;
  return {
    init() {
      st = stage({ env: true });
      ch = character('xbot'); st.scene.add(ch.root);
      mats = { contour: surf('contour', { colA: PAL.lime, colB: '#050505', freq: 60, thick: 0.7, rimAmt: 0.5, rimCol: PAL.lime }), shell: shellMats() };
    },
    render(ctx) {
      pose(ch, 'run', ctx.lt);
      if (variant === 0) applyMat(ch, m => isJoint(m) ? mats.shell.joint : mats.shell.body);
      else applyMat(ch, mats.contour);
      lookAt(st.cam, [2.8 * Math.cos(ctx.lt * 0.5), 1.3, 2.8 * Math.sin(ctx.lt * 0.5) + 0.5], [0, 0.95, 0]);
      const t3 = draw3D(st.scene, st.cam);
      const L = layer('test'); const c = L.begin();
      D.txt(c, 'MARATHON', 960, 700, { font: 'SairaXC', weight: 900, size: 420, color: variant ? PAL.black : PAL.lime, align: 'center' });
      D.hudCorners(c, { tl: 'UESC // RUNNER 0071', tr: 'TAU CETI IV', bl: D.tc(ctx.frame), br: 'RE:PRINT', color: variant ? PAL.black : PAL.white });
      L.end();
      const B = bloom(t3, 0.8);
      look({ target: ctx.out, t3d: t3, under: L.tex, bg: variant ? PAL.lime : PAL.black, mode: variant === 2 ? 2 : 0, colA: PAL.blue, colB: PAL.white, bloomTex: variant ? null : B, bloom: 0.6 });
    },
  };
}
