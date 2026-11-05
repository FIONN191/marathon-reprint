// Stylized surface materials (skinning-aware ShaderMaterials) + PBR shell materials.
import { THREE, GLSL, V3 } from './core.js';
import { A } from './assets.js';

const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec2 vUv; varying vec3 vV; varying vec3 vWN;
uniform float inflate;
void main(){
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  transformed += objectNormal * inflate;
  #include <project_vertex>
  vN = normalize(transformedNormal);
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
  #endif
  vW = wp.xyz; vO = transformed; vUv = uv;
  vV = normalize(-mvPosition.xyz);
  vWN = normalize(mat3(modelMatrix) * objectNormal);
}`;

// All stylized materials share one fragment shader; KIND selects the look.
const FRAG = /* glsl */`
${GLSL}
uniform float time, kind, freq, thick, speed, clipY, band, alpha, rimPow, rimAmt, levels, dotScale, seed, glow, flatShade, lineAxisMode, revealY;
uniform vec3 colA, colB, colC, lightDir, lineDir, rimCol;
varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec2 vUv; varying vec3 vV; varying vec3 vWN;
void main(){
  if (vW.y < revealY) discard;
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 L = normalize(lightDir);
  float lam = clamp(dot(n, L) * .5 + .5, 0., 1.);        // half-lambert (view space light)
  float fres = pow(1. - clamp(abs(dot(n, normalize(vV))), 0., 1.), rimPow);
  vec3 col; float a = alpha;
  int K = int(kind + .5);
  if (K == 0) { // FLAT silhouette (+ optional rim)
    col = colA + rimCol * fres * rimAmt;
  } else if (K == 1) { // CONTOUR engraving lines (world space)
    float coord = lineAxisMode < .5 ? dot(vW, normalize(lineDir)) : dot(vO, normalize(lineDir));
    float s = coord * freq + time * speed;
    float f = abs(fract(s) - .5) * 2.;
    float w = fwidth(s) * 1.5;
    float shade = mix(lam, 1., flatShade);
    float th = mix(thick * .15, thick, 1. - shade);   // darker => thicker line
    float line = 1. - smoothstep(th - w, th + w, 1. - f);
    line = max(line, smoothstep(.55, .95, fres) * rimAmt);
    col = mix(colB, colA, line) + rimCol * fres * glow;
    if (band > .5 && line < .5) discard;              // lines-only cage
  } else if (K == 2) { // DOTS triplanar halftone on surface
    vec3 wn = abs(normalize(vWN)); wn /= (wn.x + wn.y + wn.z);
    vec3 p = vW * dotScale;
    float r = sqrt(clamp(1. - lam, 0., 1.)) * .62 + .04;
    float dx = length(fract(p.yz) - .5), dy = length(fract(p.xz) - .5), dz = length(fract(p.xy) - .5);
    float d = dx * wn.x + dy * wn.y + dz * wn.z;
    float w = fwidth(d) * 1.2;
    float dotm = 1. - smoothstep(r - w, r + w, d);
    col = mix(colB, colA, dotm) + rimCol * fres * rimAmt;
    if (band > .5 && dotm < .5) discard;
  } else if (K == 3) { // PRINT: glossy shell printed up to clipY; glowing slice band; lime interior
    float y = vW.y;
    if (y > clipY) discard;
    float dist = clipY - y;
    if (band > .5 && dist > .05) discard;
    float layer = abs(fract(y * freq) - .5) * 2.;
    float lw = fwidth(y * freq) * 1.5;
    float layerLine = 1. - smoothstep(.0, lw + .15, 1. - layer);
    float hot = exp(-dist * 22.);
    vec3 R = reflect(-normalize(vV), n);
    float spec = pow(max(dot(R, L), 0.), 48.) * .9 + pow(max(R.y, 0.), 6.) * .18;
    float shade = mix(.28, 1., lam);
    vec3 base = colB * shade + vec3(spec) + rimCol * fres * rimAmt;
    base = mix(base, base * .78, layerLine * smoothstep(.5, 0., dist));
    col = mix(base, colA * glow, clamp(hot * 1.1 + layerLine * hot * 2., 0., 1.));
    if (!gl_FrontFacing) col = colA * glow * (.6 + .4 * hot);
  } else if (K == 4) { // TOON ramp 3 colors + rim
    float q = floor(lam * levels) / max(levels - 1., 1.);
    col = q < .5 ? mix(colA, colB, q * 2.) : mix(colB, colC, q * 2. - 1.);
    col += rimCol * step(.6, fres) * rimAmt;
  } else if (K == 5) { // XRAY fresnel glow (use additive)
    col = colA * (fres * glow + .04) + colB * pow(fres, 6.) * glow;
    a = clamp(fres * alpha + .02, 0., 1.);
  } else if (K == 6) { // NORMAL posterized palette
    vec3 wn = normalize(vWN);
    float h = fract(dot(wn, vec3(.3, .6, .2)) * .8 + time * .05 + seed);
    float q = floor(h * 4.) / 4.;
    col = q < .25 ? colA : q < .5 ? colB : q < .75 ? colC : rimCol;
    col *= mix(.7, 1., lam);
  } else if (K == 7) { // SCAN: horizontal scan bands sweeping + wire-ish grid
    float g1 = abs(fract(vW.y * freq) - .5) * 2.; float g2 = abs(fract(vW.x * freq) - .5) * 2.; float g3 = abs(fract(vW.z * freq) - .5) * 2.;
    float grid = max(max(smoothstep(1. - thick, 1., g1), smoothstep(1. - thick, 1., g2)), smoothstep(1. - thick, 1., g3));
    float sweep = exp(-abs(vW.y - clipY) * 6.);
    col = colB * lam * .25 + colA * grid * (.35 + sweep * 2.) + rimCol * fres * rimAmt;
  }
  gl_FragColor = vec4(col, a);
}`;

const KINDS = { flat: 0, contour: 1, dots: 2, print: 3, toon: 4, xray: 5, normal: 6, scan: 7 };
export function surf(kind, o = {}) {
  const U = {
    time: 0, revealY: -1000, kind: KINDS[kind] ?? 0, freq: 40, thick: 0.6, speed: 0, clipY: 100, band: 0, alpha: 1, rimPow: 3, rimAmt: 0, levels: 3, dotScale: 30, seed: 0, glow: 1, flatShade: 0, lineAxisMode: 0, inflate: 0,
    colA: V3('#000000'), colB: V3('#ffffff'), colC: V3('#ffffff'), lightDir: new THREE.Vector3(0.5, 0.8, 0.6), lineDir: new THREE.Vector3(0, 1, 0), rimCol: V3('#ffffff'),
  };
  for (const k in o) U[k] = (typeof o[k] === 'string') ? V3(o[k]) : Array.isArray(o[k]) ? new THREE.Vector3(...o[k]) : o[k];
  const uniforms = {}; for (const k in U) uniforms[k] = { value: U[k] };
  const m = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: o.side ?? THREE.FrontSide, transparent: kind === 'xray' || !!o.transparent, depthWrite: kind !== 'xray' });
  if (kind === 'xray') m.blending = THREE.AdditiveBlending;
  m.extensions = { derivatives: true };
  return m;
}
export function setS(m, o) { for (const k in o) { const v = o[k]; if (!m.uniforms[k]) continue; m.uniforms[k].value = typeof v === 'string' ? V3(v) : Array.isArray(v) ? new THREE.Vector3(...v) : v; } }

// PBR "shell" material (white synthetic plastic w/ clearcoat) for hero looks
export function shellMats(o = {}) {
  const body = new THREE.MeshPhysicalMaterial({ color: o.body || 0xf2f2ee, roughness: o.rough ?? 0.38, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.12, envMap: A.env, envMapIntensity: o.env ?? 0.7, sheen: 0 });
  const joint = new THREE.MeshPhysicalMaterial({ color: o.joint || 0x151517, roughness: 0.45, metalness: 0.6, clearcoat: 0.6, envMap: A.env, envMapIntensity: o.env ?? 1.0 });
  return { body, joint };
}
// Apply material(s) to a character: fn(mesh)->material or single material
export function applyMat(ch, m) {
  for (const mesh of ch.meshes) mesh.material = typeof m === 'function' ? m(mesh) : m;
}
export function isJoint(mesh) { const n = (mesh.userData.orig?.name || mesh.name || '').toLowerCase(); return n.includes('joint') || n.includes('visor'); }
