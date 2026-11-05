// Post / compositing passes: look (treatments), blit into rects, bloom, transitions, master.
import { THREE, renderer, W, H, SCALE, shader, setU, pass, makeRT, rt, V3 } from './core.js';

const v2 = (x, y) => new THREE.Vector2(x, y);
const v4 = (a, b, c, d) => new THREE.Vector4(a, b, c, d);
const BLACK_TEX = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); BLACK_TEX.needsUpdate = true;
export { BLACK_TEX };

// ---------------------------------------------------------------------------------
// LOOK: universal treatment. Composites [bg] + [under 2D] + [3D treated] + [over 2D], then post.
// modes for 3D: 0 normal(tonemapped) 1 duotone 2 halftone 3 dither 4 ramp(3 colors) 5 silhouette 6 lines(engrave) 7 invert-normal
const lookMat = shader(/* glsl */`
uniform sampler2D t3d, tUnder, tOver, tBloom, tBack, tMask;
uniform float hasBack, hasMask, maskInv;
uniform vec3 bg, colA, colB, colC;
uniform float mode, exposure, hasUnder, hasOver, bloomAmt, contrast, gammaK;
uniform vec4 uvRect;      // source sub-rect (x,y,w,h) in uv of t3d
uniform vec2 res;          // pixel resolution of target region
uniform float htSize, htAngle, dLevels, dScale, pixel, rgbShift, glitch, scan, grain, time, alphaMul, threeOver, lumMin, lumMax;
uniform float posterize, rawIn, htTrans, smear, smearThr, lumAlpha, blend3;

vec4 sample3d(vec2 uv){ return texture2D(t3d, uvRect.xy + uv * uvRect.zw); }

void main(){
  vec2 uv = vUv;
  vec2 px = uv * res;
  // pixelate
  if (pixel > 1.) { vec2 cell = vec2(pixel); px = (floor(px / cell) + .5) * cell; uv = px / res; }
  // glitch block displacement
  if (glitch > 0.) {
    float row = floor(uv.y * 24. + floor(time * 17.) );
    float h = hash11(row + floor(time * 13.) * 7.13);
    float blk = step(1. - glitch * .6, h);
    uv.x += blk * (hash11(row * 3.1 + floor(time*9.)) - .5) * .25 * glitch;
    float row2 = floor(uv.y * 90.);
    uv.x += step(1. - glitch * .3, hash11(row2 + floor(time*31.))) * (hash11(row2) - .5) * .05;
  }
  vec3 col = bg;
  if (hasBack > .5) { vec4 bk = texture2D(tBack, uv); col = mix(col, bk.rgb, bk.a); }
  vec3 outside = col;
  if (hasUnder > .5) { vec4 u = texture2D(tUnder, uv); col = mix(col, u.rgb, u.a); }

  vec2 rs = vec2(rgbShift / res.x, 0.);
  vec4 s = sample3d(uv);
  if (rgbShift != 0.) { s.r = sample3d(uv + rs).r; s.b = sample3d(uv - rs).b; s.a = max(s.a, max(sample3d(uv+rs).a, sample3d(uv-rs).a)); }
  if (smear > 0.) { // directional streak (pixel-sort-ish): drag bright/covered pixels to the right
    for (int k = 1; k <= 28; k++) {
      float fk = float(k) / 28.;
      vec2 o2 = vec2(-fk * smear / res.x, 0.);
      vec4 q = sample3d(uv + o2);
      float gate = step(smearThr, hash12(vec2(floor(uv.y * res.y / 3.), 7.)));
      q *= (1. - fk * .85) * gate;
      if (q.a > s.a) s = mix(s, q, .9);
    }
  }
  vec3 hdr = s.rgb * exposure;
  if (bloomAmt > 0.) hdr += texture2D(tBloom, uvRect.xy + uv * uvRect.zw).rgb * bloomAmt;
  vec3 c = rawIn > .5 ? hdr : lin2srgb(aces(hdr));
  c = pow(c, vec3(gammaK));
  c = (c - .5) * contrast + .5;
  float L = clamp((luma(c) - lumMin) / max(lumMax - lumMin, 1e-3), 0., 1.);
  float a = clamp(s.a * alphaMul, 0., 1.);
  vec3 t;
  if (mode < .5) t = c;
  else if (mode < 1.5) t = mix(colA, colB, L);
  else if (mode < 2.5) {
    // halftone: dots of colA over colB, dot radius from darkness
    vec2 p = rot(htAngle) * (vUv * res);
    vec2 cell = floor(p / htSize); vec2 f = fract(p / htSize) - .5;
    vec2 cc = (cell + .5) * htSize; vec2 suv = (rot(-htAngle) * cc) / res;
    vec4 s2 = sample3d(suv);
    vec3 c2 = rawIn > .5 ? s2.rgb * exposure : lin2srgb(aces(s2.rgb * exposure)); c2 = (pow(c2, vec3(gammaK)) - .5) * contrast + .5;
    float L2 = clamp((luma(c2) - lumMin) / max(lumMax - lumMin, 1e-3), 0., 1.);
    float r = sqrt(1. - L2) * .75;
    float d = length(f);
    float aa = 1.5 / htSize;
    float dotm = 1. - smoothstep(r - aa, r + aa, d);
    t = mix(colB, colA, dotm);
    a = clamp(s2.a * alphaMul, 0., 1.);
    if (htTrans > .5) { t = colA; a *= dotm; }
  }
  else if (mode < 3.5) {
    float th = bayer8(floor(vUv * res / dScale));
    float q = floor(L * dLevels + th) / dLevels;
    t = q < .5 ? mix(colA, colB, q * 2.) : mix(colB, colC, q * 2. - 1.);
    if (dLevels < 1.5) t = q > .5 ? colB : colA;
  }
  else if (mode < 4.5) {
    float q = posterize > 0. ? floor(L * posterize) / (posterize - 1.) : L;
    t = q < .5 ? mix(colA, colB, q * 2.) : mix(colB, colC, q * 2. - 1.);
  }
  else if (mode < 5.5) t = colA;
  else if (mode < 6.5) {
    // engraving lines: horizontal lines whose thickness depends on darkness
    float yy = vUv.y * res.y / dScale;
    float th = 1. - L;
    float f = abs(fract(yy) - .5) * 2.;
    float line = 1. - smoothstep(th - .15, th + .15, f);
    t = mix(colB, colA, line);
  }
  else t = 1. - c;
  if (lumAlpha > .5) { a = clamp(L * alphaMul, 0., 1.); t = colB; }
  if (blend3 < .5) col = mix(col, t, a); else if (blend3 < 1.5) col = max(col, t * a); else col += t * a;
  if (hasMask > .5) { float mk = texture2D(tMask, uv).a; if (maskInv > .5) mk = 1. - mk; col = mix(outside, col, mk); }

  if (hasOver > .5) { vec4 o = texture2D(tOver, uv); col = mix(col, o.rgb, o.a); }
  if (scan > 0.) col *= 1. - scan * (.5 + .5 * sin(vUv.y * res.y * 1.5));
  if (grain > 0.) col += (hash12(vUv * res + fract(time * 7.1) * 100.) - .5) * grain;
  gl_FragColor = vec4(col, 1.);
}
`, { t3d: BLACK_TEX, tUnder: BLACK_TEX, tOver: BLACK_TEX, tBloom: BLACK_TEX, bg: new THREE.Vector3(0, 0, 0), colA: new THREE.Vector3(0, 0, 0), colB: new THREE.Vector3(1, 1, 1), colC: new THREE.Vector3(1, 1, 1),
  mode: 0, exposure: 1, hasUnder: 0, hasOver: 0, bloomAmt: 0, contrast: 1, gammaK: 1, uvRect: v4(0, 0, 1, 1), res: v2(W, H), htSize: 8, htAngle: 0.4, dLevels: 2, dScale: 1, pixel: 0, rgbShift: 0, glitch: 0, scan: 0, grain: 0, time: 0, alphaMul: 1, threeOver: 1, lumMin: 0, lumMax: 1, posterize: 0, rawIn: 0, tBack: BLACK_TEX, tMask: BLACK_TEX, hasBack: 0, hasMask: 0, maskInv: 0, htTrans: 0, smear: 0, smearThr: 0, lumAlpha: 0, blend3: 0 });


// draw into a sub-rect (design px, top-left origin) of target (RT or null=canvas)
export function inRect(target, rect, fn) {
  const tw = target ? target.width : W, th = target ? target.height : H;
  const rx = Math.round(rect[0] * SCALE), rw = Math.round(rect[2] * SCALE), rh = Math.round(rect[3] * SCALE), ry = Math.round(th - (rect[1] * SCALE + rh));
  if (target) { target.viewport.set(rx, ry, rw, rh); target.scissor.set(rx, ry, rw, rh); target.scissorTest = true; }
  else { renderer.setViewport(rx / renderer.getPixelRatio(), ry, rw, rh); renderer.setScissor(rx, ry, rw, rh); renderer.setScissorTest(true); }
  fn(rw, rh);
  if (target) { target.viewport.set(0, 0, tw, th); target.scissor.set(0, 0, tw, th); target.scissorTest = false; }
  else { renderer.setScissorTest(false); renderer.setViewport(0, 0, tw, th); renderer.setScissor(0, 0, tw, th); }
}

const toV3 = (c) => (c == null ? null : (c.isVector3 ? c : typeof c === 'string' ? V3(c) : new THREE.Vector3(c[0], c[1], c[2])));

// o: { t3d, under, over, bg, mode, colA, colB, colC, exposure, bloom, ... , rect:[x,y,w,h] design px, target }
export function look(o = {}) {
  const target = o.target === undefined ? null : o.target;
  const rect = o.rect; // design px, origin top-left
  const tw = target ? target.width : W, th = target ? target.height : H;
  const rw = rect ? Math.round(rect[2] * SCALE) : tw, rh = rect ? Math.round(rect[3] * SCALE) : th;
  setU(lookMat, {
    t3d: o.t3d || BLACK_TEX, tUnder: o.under || BLACK_TEX, tOver: o.over || BLACK_TEX, tBloom: o.bloomTex || BLACK_TEX,
    hasUnder: o.under ? 1 : 0, hasOver: o.over ? 1 : 0, bloomAmt: o.bloomTex ? (o.bloom ?? 1) : 0,
    bg: toV3(o.bg || '#000000'), colA: toV3(o.colA || '#000000'), colB: toV3(o.colB || '#ffffff'), colC: toV3(o.colC || o.colB || '#ffffff'),
    mode: o.mode || 0, exposure: o.exposure ?? 1, contrast: o.contrast ?? 1, gammaK: o.gamma ?? 1,
    uvRect: o.uvRect ? v4(...o.uvRect) : v4(0, 0, 1, 1), res: v2(rw, rh),
    htSize: (o.htSize || 9) * SCALE, htAngle: o.htAngle ?? 0.4, dLevels: o.dLevels || 2, dScale: (o.dScale || 2) * SCALE,
    pixel: (o.pixel || 0) * SCALE, rgbShift: (o.rgb || 0) * SCALE, glitch: o.glitch || 0, scan: o.scan || 0, grain: o.grain ?? 0,
    time: o.time || 0, alphaMul: o.alpha ?? 1, lumMin: o.lumMin ?? 0, lumMax: o.lumMax ?? 1, posterize: o.posterize || 0, rawIn: o.raw ? 1 : 0, tBack: o.back || BLACK_TEX, hasBack: o.back ? 1 : 0, tMask: o.mask || BLACK_TEX, hasMask: o.mask ? 1 : 0, maskInv: o.maskInv ? 1 : 0, htTrans: o.htTrans ? 1 : 0, smear: (o.smear || 0) * SCALE, smearThr: o.smearThr ?? 0, lumAlpha: o.lumAlpha ? 1 : 0, blend3: ({ max: 1, add: 2 })[o.blend] || 0,
  });
  if (rect) inRect(target, rect, () => pass(lookMat, target, false));
  else pass(lookMat, target, o.clear !== false);
}

// ---------------------------------------------------------------------------------
// BLIT a (display-space) texture into target rect with optional uv crop, tint, alpha
const blitMat = shader(/* glsl */`
uniform sampler2D tex; uniform vec4 uvRect; uniform float alpha, invert, mulA; uniform vec3 tint; uniform float useTint;
void main(){ vec4 c = texture2D(tex, uvRect.xy + vUv * uvRect.zw); vec3 rgb = c.rgb; if(invert>.5) rgb = 1.-rgb; if(useTint>.5) rgb *= tint;
  gl_FragColor = vec4(rgb, alpha * mix(1., c.a, mulA)); }`, { tex: BLACK_TEX, uvRect: v4(0, 0, 1, 1), alpha: 1, invert: 0, tint: new THREE.Vector3(1, 1, 1), useTint: 0, mulA: 1 });
blitMat.transparent = true;
blitMat.blending = THREE.NormalBlending;
export function blit(tex, target, rect = null, o = {}) {
  const tw = target ? target.width : W, th = target ? target.height : H;
  setU(blitMat, { tex, uvRect: o.uvRect ? v4(...o.uvRect) : v4(0, 0, 1, 1), alpha: o.alpha ?? 1, invert: o.invert ? 1 : 0, tint: toV3(o.tint || '#ffffff'), useTint: o.tint ? 1 : 0, mulA: o.opaque ? 0 : 1 });
  blitMat.blending = o.add ? THREE.AdditiveBlending : THREE.NormalBlending;
  if (rect) inRect(target, rect, () => pass(blitMat, target, false));
  else pass(blitMat, target, false);
}

// ---------------------------------------------------------------------------------
// BLOOM (on linear HDR input). Returns texture at 1/2 res.
const brightMat = shader(`uniform sampler2D tex; uniform float thr; void main(){ vec3 c = texture2D(tex, vUv).rgb; float l = luma(c); gl_FragColor = vec4(c * smoothstep(thr, thr + .5, l), 1.); }`, { tex: BLACK_TEX, thr: 1 });
const blurMat = shader(`uniform sampler2D tex; uniform vec2 dir; void main(){
  vec3 s = texture2D(tex, vUv).rgb * .227027;
  s += texture2D(tex, vUv + dir * 1.3846).rgb * .316216; s += texture2D(tex, vUv - dir * 1.3846).rgb * .316216;
  s += texture2D(tex, vUv + dir * 3.2307).rgb * .070270; s += texture2D(tex, vUv - dir * 3.2307).rgb * .070270;
  gl_FragColor = vec4(s, 1.); }`, { tex: BLACK_TEX, dir: v2(0, 0) });
const addMat = shader(`uniform sampler2D a,b,c,d; void main(){ gl_FragColor = vec4(texture2D(a,vUv).rgb*.6 + texture2D(b,vUv).rgb*.8 + texture2D(c,vUv).rgb*1. + texture2D(d,vUv).rgb*1.2, 1.); }`, { a: BLACK_TEX, b: BLACK_TEX, c: BLACK_TEX, d: BLACK_TEX });
const bl = [];
for (let i = 0; i < 4; i++) { const d = 2 << i; bl.push([makeRT(Math.ceil(W / d), Math.ceil(H / d), { float: true, depth: false }), makeRT(Math.ceil(W / d), Math.ceil(H / d), { float: true, depth: false })]); }
const bloomOut = makeRT(Math.ceil(W / 2), Math.ceil(H / 2), { float: true, depth: false });
export function bloom(tex, threshold = 1.0) {
  let src = tex;
  for (let i = 0; i < 4; i++) {
    const [a, b] = bl[i];
    if (i === 0) { setU(brightMat, { tex: src, thr: threshold }); pass(brightMat, a); }
    else { setU(blurMat, { tex: bl[i - 1][0].texture, dir: v2(0, 0) }); pass(blurMat, a); }
    setU(blurMat, { tex: a.texture, dir: v2(1.5 / a.width, 0) }); pass(blurMat, b);
    setU(blurMat, { tex: b.texture, dir: v2(0, 1.5 / a.height) }); pass(blurMat, a);
  }
  setU(addMat, { a: bl[0][0].texture, b: bl[1][0].texture, c: bl[2][0].texture, d: bl[3][0].texture });
  pass(addMat, bloomOut);
  return bloomOut.texture;
}

// ---------------------------------------------------------------------------------
// TRANSITIONS between two display textures. p: 0..1
const transMat = shader(/* glsl */`
uniform sampler2D a, b; uniform float p, kind, seed; uniform vec2 res; uniform vec3 col;
void main(){
  vec2 uv = vUv; vec3 A = texture2D(a, uv).rgb, B = texture2D(b, uv).rgb; float m = 0.;
  if (kind < .5) { // pixel block dissolve
    float cs = mix(8., 120., sin(p * PI));
    vec2 cell = floor(uv * res / cs);
    float r = hash12(cell + seed);
    m = step(r, p);
    vec2 puv = (cell + .5) * cs / res;
    vec3 Ap = texture2D(a, puv).rgb, Bp = texture2D(b, puv).rgb;
    A = mix(A, Ap, smoothstep(0., .2, p)); B = mix(B, Bp, smoothstep(1., .8, p));
  } else if (kind < 1.5) { // horizontal slice wipe
    float row = floor(uv.y * 18.);
    float d = hash11(row + seed) * .5;
    m = step(uv.x, (p * 1.5 - d) * 1.2);
  } else if (kind < 2.5) { // diagonal hard wipe with color band
    float x = uv.x + (uv.y - .5) * .35 * res.y / res.x;
    float e = p * 1.5 - .25;
    m = step(x, e - .06);
    float band = step(x, e) - m;
    gl_FragColor = vec4(mix(mix(A, B, m), col, band), 1.); return;
  } else if (kind < 3.5) { // flash through color
    vec3 c = p < .5 ? mix(A, col, p * 2.) : mix(col, B, p * 2. - 1.);
    gl_FragColor = vec4(c, 1.); return;
  } else { // vertical bars
    float bar = floor(uv.x * 12.);
    m = step(hash11(bar + seed) * .7, p * 1.4 - .1 + 0.*uv.y);
  }
  gl_FragColor = vec4(mix(A, B, m), 1.);
}`, { a: BLACK_TEX, b: BLACK_TEX, p: 0, kind: 0, seed: 0, res: v2(W, H), col: new THREE.Vector3(1, 1, 1) });
const TK = { pixel: 0, slice: 1, diag: 2, flash: 3, bars: 4 };
export function transition(texA, texB, p, kind = 'pixel', target = null, o = {}) {
  setU(transMat, { a: texA, b: texB, p, kind: TK[kind] ?? 0, seed: o.seed || 1, res: v2(W, H), col: toV3(o.color || '#D2FF00') });
  pass(transMat, target);
}

// ---------------------------------------------------------------------------------
// MASTER: global finishing on final frame
const masterMat = shader(/* glsl */`
uniform sampler2D tex; uniform vec2 res; uniform float time, grain, vig, zoom, chroma, flash, invert, glitch, frame, shakeX, shakeY, lift;
uniform vec3 flashCol;
void main(){
  vec2 uv = vUv;
  uv = (uv - .5) / zoom + .5 + vec2(shakeX, shakeY);
  if (glitch > 0.) {
    float row = floor(uv.y * 32. + hash11(floor(frame)) * 10.);
    float h = hash11(row * 1.37 + floor(frame) * .71);
    uv.x += step(1. - glitch * .5, h) * (hash11(row + floor(frame) * 3.3) - .5) * .18 * glitch;
  }
  vec2 d = (uv - .5);
  float ca = chroma / res.x;
  vec3 c;
  c.r = texture2D(tex, uv + d * ca * 2.).r;
  c.g = texture2D(tex, uv).g;
  c.b = texture2D(tex, uv - d * ca * 2.).b;
  if (glitch > 0.) { float gs = glitch * 10. / res.x; c.r = mix(c.r, texture2D(tex, uv + vec2(gs, 0.)).r, glitch); c.b = mix(c.b, texture2D(tex, uv - vec2(gs, 0.)).b, glitch); }
  if (invert > .5) c = 1. - c;
  c = mix(c, flashCol, flash);
  float v = smoothstep(1.25, .25, length(d * vec2(1., .9)));
  c *= mix(1. - vig, 1., v);
  c += (hash12(vUv * res + fract(frame * .6180339) * 197.) - .5) * grain;
  c = c * (1. - lift) + lift * .02;
  gl_FragColor = vec4(c, 1.);
}`, { tex: BLACK_TEX, res: v2(W, H), time: 0, grain: 0.04, vig: 0.25, zoom: 1, chroma: 0, flash: 0, flashCol: new THREE.Vector3(1, 1, 1), invert: 0, glitch: 0, frame: 0, shakeX: 0, shakeY: 0, lift: 0 });
export function master(tex, o = {}) {
  setU(masterMat, { tex, res: v2(W, H), time: o.time || 0, frame: o.frame || 0, grain: o.grain ?? 0.035, vig: o.vig ?? 0.22, zoom: o.zoom ?? 1, chroma: (o.chroma || 0) * SCALE,
    flash: o.flash || 0, flashCol: toV3(o.flashCol || '#ffffff'), invert: o.invert ? 1 : 0, glitch: o.glitch || 0, shakeX: o.shakeX || 0, shakeY: o.shakeY || 0, lift: o.lift || 0 });
  pass(masterMat, null);
}

// Simple feedback/echo: mix current texture with previous accumulated
const fbMat = shader(`uniform sampler2D cur, prev; uniform float decay, zoom, rotA; uniform vec2 shift; uniform vec3 tint; uniform float mode;
void main(){ vec2 uv = (rot(rotA) * (vUv - .5)) / zoom + .5 + shift; vec3 p = texture2D(prev, uv).rgb * tint * decay; vec4 c = texture2D(cur, vUv);
 vec3 o = mode < .5 ? max(c.rgb, p) : mix(p, c.rgb, c.a); gl_FragColor = vec4(o, 1.); }`, { cur: BLACK_TEX, prev: BLACK_TEX, decay: 0.9, zoom: 1.01, rotA: 0, shift: v2(0, 0), tint: new THREE.Vector3(1, 1, 1), mode: 0 });
const fbA = makeRT(W, H, { depth: false }), fbB = makeRT(W, H, { depth: false });
let fbFlip = false;
export function feedback(cur, o = {}) {
  const src = fbFlip ? fbA : fbB, dst = fbFlip ? fbB : fbA; fbFlip = !fbFlip;
  if (o.reset) { renderer.setRenderTarget(src); renderer.setClearColor(0, 1); renderer.clear(); }
  setU(fbMat, { cur, prev: src.texture, decay: o.decay ?? 0.9, zoom: o.zoom ?? 1.0, rotA: o.rot || 0, shift: v2(...(o.shift || [0, 0])), tint: toV3(o.tint || '#ffffff'), mode: o.mode || 0 });
  pass(fbMat, dst);
  return dst.texture;
}
