// 3D stage helpers: scene/camera creation, render to float RT with alpha coverage.
import { THREE, renderer, W, H, rt } from './core.js';
import { A } from './assets.js';

export function stage(o = {}) {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(o.fov || 35, W / H, o.near || 0.05, o.far || 500);
  if (o.env) { scene.environment = A.env; }
  if (o.lights !== false) {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x222226, o.hemi ?? 0.6); scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, o.key ?? 2.2); key.position.set(3, 5, 4); scene.add(key);
    const rimA = new THREE.DirectionalLight(o.rimA || 0xd2ff00, o.rim ?? 2.5); rimA.position.set(-4, 2, -3); scene.add(rimA);
    const rimB = new THREE.DirectionalLight(o.rimB || 0x3b5bff, o.rim ?? 2.0); rimB.position.set(4, 1, -4); scene.add(rimB);
    scene.userData.lights = { hemi, key, rimA, rimB };
  }
  return { scene, cam };
}

// Render scene into named float MSAA target. Clear to transparent so alpha = coverage.
export function draw3D(scene, cam, name = '3d', o = {}) {
  const target = rt(name, { float: true, msaa: o.msaa !== false });
  renderer.setRenderTarget(target);
  renderer.setClearColor(o.clear ?? 0x000000, o.clearAlpha ?? 0);
  renderer.clear(true, true, true);
  renderer.render(scene, cam);
  renderer.setRenderTarget(null);
  return target.texture;
}
export function lookAt(cam, pos, target) { cam.position.set(...pos); cam.lookAt(new THREE.Vector3(...target)); cam.updateMatrixWorld(); }
