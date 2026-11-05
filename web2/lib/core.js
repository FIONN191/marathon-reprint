// Core: renderer, render targets, fullscreen passes, 2D canvases, math + easing, palette.
import * as THREE from 'three';

export const params = new URLSearchParams(location.search);
export const SCALE = parseFloat(params.get('scale') || 1);
export const W = Math.round(1920 * SCALE), H = Math.round(1080 * SCALE);
export const FPS = 30, BPM = 144, SPB = 60 / BPM, SPBAR = SPB * 4;

export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', alpha: false });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // we manage color manually in the composite shaders
renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);

// ---------- palette ----------
export const PAL = {
  lime: '#9DFF1F', green: '#3DFF3A', black: '#000000', ink: '#050608', white: '#F2F4F2', paper: '#E4E5E1', grey: '#8A8F99', mid: '#4A4F5A',
  blue: '#1E22FF', navy: '#060A4A', ultra: '#1A22D8', pink: '#FF2D9B', red: '#FF2A12', cyan: '#28E0FF', violet: '#7A4DFF', orange: '#FF6A00', teal: '#15C8A0', yellow: '#FFE600',
};
export const C3 = (hex) => new THREE.Color(hex); // sRGB values as-is (we composite in display space)
export const V3 = (hex) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };
// THREE.Color(hex) converts sRGB->linear under ColorManagement; disable so hex == display value
THREE.ColorManagement.enabled = false;

// ---------- math ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const fract = (x) => x - Math.floor(x);
export const step = (e, x) => (x >= e ? 1 : 0);
export const lerp = mix;
export const map = (x, a, b, c, d) => c + (d - c) * clamp((x - a) / (b - a));
export const E = {
  inQ: t => t * t, outQ: t => 1 - (1 - t) * (1 - t), ioQ: t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  inC: t => t * t * t, outC: t => 1 - Math.pow(1 - t, 3), ioC: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outX: t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)), inX: t => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  ioX: t => (t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2),
  outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  outElastic: t => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
  outQuint: t => 1 - Math.pow(1 - t, 5), inQuint: t => t * t * t * t * t,
};
export const ease = (t, fn = E.ioC) => fn(clamp(t));
// deterministic hash-based random
export function hash(n) { n = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return n - Math.floor(n); }
export function hash2(a, b) { return hash(a * 12.9898 + b * 78.233); }
export function rng(seed) { let s = (Math.floor(seed * 9973) ^ 0x9e3779b9) >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];
// Smooth value noise 1D
export function noise1(x) { const i = Math.floor(x), f = x - i; const u = f * f * (3 - 2 * f); return mix(hash(i), hash(i + 1), u) * 2 - 1; }

// ---------- render targets ----------
export function makeRT(w = W, h = H, opts = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: opts.float ? THREE.HalfFloatType : THREE.UnsignedByteType,
    minFilter: opts.nearest ? THREE.NearestFilter : THREE.LinearFilter,
    magFilter: opts.nearest ? THREE.NearestFilter : THREE.LinearFilter,
    depthBuffer: opts.depth !== false,
    samples: opts.msaa ? 4 : 0,
    colorSpace: THREE.NoColorSpace,
  });
  rt.texture.generateMipmaps = false;
  rt.texture.wrapS = rt.texture.wrapT = opts.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  return rt;
}
const rtPool = new Map();
export function rt(name, opts = {}) { // named persistent RT
  if (!rtPool.has(name)) rtPool.set(name, makeRT(opts.w || W, opts.h || H, opts));
  return rtPool.get(name);
}

// ---------- fullscreen passes ----------
const fsScene = new THREE.Scene();
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
fsMesh.frustumCulled = false;
fsScene.add(fsMesh);
export function pass(material, target = null, clear = true) {
  fsMesh.material = material;
  renderer.setRenderTarget(target);
  renderer.autoClear = clear;
  renderer.render(fsScene, fsCam);
  renderer.autoClear = true;
}

export const GLSL = /* glsl */`
#define PI 3.14159265359
#define TAU 6.28318530718
float hash11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), u.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), u.x), u.y); }
float vnoise3(vec3 p){ vec3 i = floor(p), f = fract(p); vec3 u = f*f*(3.-2.*f);
  return mix(mix(mix(hash13(i), hash13(i+vec3(1,0,0)), u.x), mix(hash13(i+vec3(0,1,0)), hash13(i+vec3(1,1,0)), u.x), u.y),
             mix(mix(hash13(i+vec3(0,0,1)), hash13(i+vec3(1,0,1)), u.x), mix(hash13(i+vec3(0,1,1)), hash13(i+vec3(1,1,1)), u.x), u.y), u.z); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<6;i++){ s += a*vnoise(p); p = p*2.03 + vec2(17.1, 3.7); a *= .5; } return s; }
float fbm3(vec3 p){ float a = .5, s = 0.; for(int i=0;i<6;i++){ s += a*vnoise3(p); p = p*2.02 + vec3(17.1, 3.7, 9.2); a *= .5; } return s; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 lin2srgb(vec3 c){ c = max(c, 0.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); }
vec3 srgb2lin(vec3 c){ return mix(c/12.92, pow((c+.055)/1.055, vec3(2.4)), step(.04045, c)); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
float bayer2(vec2 a){ a = floor(a); return fract(a.x/2. + a.y*a.y*.75); }
float bayer4(vec2 a){ return bayer2(.5*a)*.25 + bayer2(a); }
float bayer8(vec2 a){ return bayer4(.5*a)*.25 + bayer2(a); }
float sdBox(vec2 p, vec2 b){ vec2 d = abs(p)-b; return length(max(d,0.)) + min(max(d.x,d.y),0.); }
`;

export function shader(frag, uniforms = {}, opts = {}) {
  const u = {};
  for (const k in uniforms) u[k] = { value: uniforms[k] };
  return new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: opts.vertex || `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `precision highp float;\nvarying vec2 vUv;\n${GLSL}\n${frag}`,
    depthTest: false, depthWrite: false, transparent: false, glslVersion: opts.glsl3 ? THREE.GLSL3 : null,
  });
}
export function setU(mat, obj) { for (const k in obj) { if (!mat.uniforms[k]) mat.uniforms[k] = { value: obj[k] }; else mat.uniforms[k].value = obj[k]; } }

// ---------- 2D canvases (design space 1920x1080, rendered at SCALE) ----------
const cvPool = new Map();
export class Layer2D {
  constructor(w = 1920, h = 1080) {
    this.w = w; this.h = h;
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.round(w * SCALE); this.canvas.height = Math.round(h * SCALE);
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: false });
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.NoColorSpace;
    this.tex.generateMipmaps = false;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.magFilter = THREE.LinearFilter;
  }
  begin(bg = null) {
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none';
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, this.canvas.width, this.canvas.height); } else c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.letterSpacing = '0px';
    return c;
  }
  end() { this.tex.needsUpdate = true; return this.tex; }
}
export function layer(name, w, h) {
  if (!cvPool.has(name)) cvPool.set(name, new Layer2D(w, h));
  return cvPool.get(name);
}

export { THREE };
