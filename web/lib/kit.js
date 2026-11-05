// Convenience re-exports for shot files.
export * from './core.js';
export { A, character, pose } from './assets.js';
export { surf, setS, shellMats, applyMat, isJoint } from './mats.js';
export { stage, draw3D, lookAt } from './stage.js';
export { look, blit, bloom, feedback, transition, inRect, BLACK_TEX } from './post.js';
export * as D from './draw.js';
export * as WLD from './world.js';
export * as S from '../score.js';
import { THREE, W, H, pass, setU, rt, SCALE } from './core.js';

// Project a 3D point to design-space (1920x1080) screen coords
export function toScreen(v, cam) {
  const p = v.clone().project(cam);
  return { x: (p.x * 0.5 + 0.5) * 1920, y: (1 - (p.y * 0.5 + 0.5)) * 1080, z: p.z };
}
// Fullscreen material into named RT, returns texture
export function field(mat, name = 'field', uniforms = {}) {
  setU(mat, uniforms);
  const target = rt(name, { depth: false });
  pass(mat, target);
  return target.texture;
}
// beat helpers
export const beatPhase = (lb, div = 1) => ((lb / div) % 1 + 1) % 1;
export const pulse = (lb, div = 1, decay = 0.15) => Math.exp(-beatPhase(lb, div) * div / decay);
export const stepIdx = (lb, div = 1) => Math.floor(lb / div);
