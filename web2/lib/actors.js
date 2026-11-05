// Actors: runner shell (Xbot) with a material wardrobe, head scan, helmet.
import { THREE, PAL } from './core.js';
import { A, character, pose } from './assets.js';
import { surf, setS, shellMats, applyMat, isJoint } from './mats.js';

export function runner(name = 'xbot') {
  const ch = character(name);
  const shell = shellMats();
  const M = {
    print: surf('print', { colA: PAL.lime, colB: '#f4f4f0', rimCol: '#e8ffb0', rimAmt: 0.5, freq: 90, glow: 1.4, side: THREE.DoubleSide }),
    contour: surf('contour', { colA: PAL.lime, colB: '#060607', freq: 70, thick: 0.72, rimCol: PAL.lime, rimAmt: 0.6, glow: 0.3 }),
    dots: surf('dots', { colA: '#0b0b0c', colB: '#f1f1ec', dotScale: 60, rimCol: '#ffffff', rimAmt: 0 }),
    toon: surf('toon', { colA: '#101012', colB: '#8d9296', colC: '#f4f4f0', levels: 3, rimCol: PAL.lime, rimAmt: 0.8 }),
    xray: surf('xray', { colA: PAL.lime, colB: '#ffffff', glow: 1.6, rimPow: 2.2, alpha: 1 }),
    flat: surf('flat', { colA: '#050505' }),
    scan: surf('scan', { colA: PAL.lime, colB: '#0a0a0a', freq: 18, thick: 0.08, rimCol: PAL.lime, rimAmt: 1.2 }),
    normal: surf('normal', { colA: PAL.lime, colB: PAL.blue, colC: PAL.pink, rimCol: '#f1f1ec' }),
  };
  const api = {
    ch, root: ch.root, M, shell,
    use(kind, opts) {
      if (kind === 'shell') { applyMat(ch, m => (isJoint(m) ? shell.joint : shell.body)); return api; }
      const m = M[kind]; applyMat(ch, m); if (opts) setS(m, opts); return api;
    },
    set(kind, opts) { setS(M[kind], opts); return api; },
    pose(clip, t, w) { pose(ch, clip, t, w); return api; },
    // run cycle locked to the beat: one footfall per beat (2 beats per cycle)
    runBeats(beats, offset = 0) { const d = ch.clips.find(c => c.name === 'run').duration; pose(ch, 'run', ((beats / 2 + offset) % 1) * d); return api; },
    time(t) { for (const k in M) if (M[k].uniforms.time) M[k].uniforms.time.value = t; return api; },
  };
  return api;
}

// Head scan normalized to ~1 unit tall, centered at origin
export function head() {
  const root = A.models.head.scene.clone(true);
  let mesh = null; root.traverse(o => { if (o.isMesh) mesh = o; });
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const s = 1 / size.y;
  const g = new THREE.Group(); root.position.sub(ctr); g.add(root); g.scale.setScalar(s);
  const outer = new THREE.Group(); outer.add(g);
  return { root: outer, mesh, setMat(m) { mesh.material = m; } };
}

export function helmet() {
  const root = A.models.helmet.scene.clone(true);
  const meshes = []; root.traverse(o => { if (o.isMesh) { meshes.push(o); o.userData.orig = o.material; } });
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const g = new THREE.Group(); root.position.sub(ctr); g.add(root); g.scale.setScalar(1 / size.y);
  const outer = new THREE.Group(); outer.add(g);
  for (const m of meshes) { const o = m.material; o.envMap = A.env; o.envMapIntensity = 1.2; o.needsUpdate = true; }
  return { root: outer, meshes, setMat(mat) { for (const m of meshes) m.material = mat || m.userData.orig; } };
}
