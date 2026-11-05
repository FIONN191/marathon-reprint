// Reusable 3D/2.5D world components: planet, ship, stars, tunnel, particles, fullscreen fields.
import { THREE, GLSL, V3, W, H, shader, setU, pass, rt, rng, PAL } from './core.js';
import { character, pose, A } from './assets.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ------------------------------------------------------------------ PLANET
export function makePlanet(o = {}) {
  const geo = new THREE.SphereGeometry(1, 192, 96);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 }, sunDir: { value: new THREE.Vector3(-0.6, 0.35, 0.7).normalize() },
      cOcean: { value: V3(o.ocean || '#0b3b46') }, cLand: { value: V3(o.land || '#7a8a6a') }, cLand2: { value: V3(o.land2 || '#c9b89a') },
      cCloud: { value: V3(o.cloud || '#f0f2ee') }, cAtmo: { value: V3(o.atmo || '#8fd6ff') }, cNight: { value: V3(o.night || '#000000') },
      grat: { value: o.grat ?? 0 }, gratCol: { value: V3(o.gratCol || PAL.lime) }, spin: { value: 0 }, cloudAmt: { value: o.clouds ?? 0.85 }, ambient: { value: 0.03 }, cloudScale: { value: o.cloudScale ?? 2.6 },
    },
    vertexShader: /* glsl */`varying vec3 vO; varying vec3 vWN; varying vec3 vV; varying vec3 vW;
      void main(){ vO = position; vWN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position,1.); vW = wp.xyz; vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: /* glsl */`${GLSL}
      uniform float time, grat, spin, cloudAmt, ambient, cloudScale; uniform vec3 sunDir, cOcean, cLand, cLand2, cCloud, cAtmo, cNight, gratCol;
      varying vec3 vO; varying vec3 vWN; varying vec3 vV; varying vec3 vW;
      void main(){
        float c = cos(spin), s = sin(spin);
        vec3 p = vec3(c * vO.x + s * vO.z, vO.y, -s * vO.x + c * vO.z);
        float h = fbm3(p * 1.8 + 3.1);
        float land = smoothstep(.5, .53, h);
        float det = fbm3(p * 7.);
        float micro = fbm3(p * 38.) * .6 + fbm3(p * 120.) * .4;
        vec3 col = mix(cOcean * (0.72 + .4 * fbm3(p * 4.) + .18 * micro), mix(cLand, cLand2, smoothstep(.3, .7, det * .7 + micro * .3)) * (.85 + .3 * micro), land);
        float cl = smoothstep(.5, .75, fbm3(p * cloudScale + vec3(time * .015, 0., time * .01)) * .8 + fbm3(p * cloudScale * 3.1) * .22 + fbm3(p * cloudScale * 11.) * .1) * cloudAmt;
        col = mix(col, cCloud, cl * .9);
        vec3 n = normalize(vWN);
        float lit = dot(n, sunDir);
        float day = smoothstep(-.08, .25, lit);
        col *= mix(ambient, 1.2, day);
        float fres = pow(1. - max(dot(n, normalize(vV)), 0.), 2.6);
        col += cAtmo * fres * (smoothstep(-.3, .5, lit) * 1.4 + .05);
        if (grat > 0.) {
          float lat = asin(clamp(p.y, -1., 1.)) / PI * 12.;
          float lon = atan(p.z, p.x) / PI * 12.;
          float gl = min(abs(fract(lat) - .5), abs(fract(lon) - .5));
          float w = fwidth(lat) * 1.2;
          float g = 1. - smoothstep(0., w * 1.5, gl);
          col = mix(col, gratCol, g * grat);
        }
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  mat.extensions = { derivatives: true };
  const mesh = new THREE.Mesh(geo, mat);
  // atmosphere halo shell
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.028, 128, 64), new THREE.ShaderMaterial({
    uniforms: { cAtmo: mat.uniforms.cAtmo, sunDir: mat.uniforms.sunDir, strength: { value: o.halo ?? 1 } },
    vertexShader: `varying vec3 vWN; varying vec3 vV; void main(){ vWN = normalize(mat3(modelMatrix)*normal); vec4 wp = modelMatrix*vec4(position,1.); vV = normalize(cameraPosition-wp.xyz); gl_Position = projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform vec3 cAtmo, sunDir; uniform float strength; varying vec3 vWN; varying vec3 vV; void main(){ vec3 n = normalize(vWN); float f = pow(max(0., -dot(n, normalize(vV))) , 1.) ; float r = 1. - abs(dot(n, normalize(vV))); float a = pow(r, 2.5) * smoothstep(-.35, .6, dot(n, sunDir)) * strength; gl_FragColor = vec4(cAtmo * a * 2., a); }`,
    side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const g = new THREE.Group(); g.add(mesh); g.add(halo);
  g.userData.mat = mat;
  return g;
}

// ------------------------------------------------------------------ SHIP (UESC MARATHON, original design)
export function makeShip(mat) {
  const parts = [];
  const add = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { geo.rotateX(rx); geo.rotateY(ry); geo.rotateZ(rz); geo.translate(x, y, z); parts.push(geo.toNonIndexed()); };
  // spine along +x
  add(new THREE.CylinderGeometry(0.18, 0.18, 14, 24, 1), 0, 0, 0, 0, 0, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.32, 0.32, 3.2, 24, 1), -1.5, 0, 0, 0, 0, Math.PI / 2);
  // forward habitat sphere cluster
  add(new THREE.SphereGeometry(1.25, 48, 24), 6.6, 0, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.SphereGeometry(0.42, 24, 12), 6.6 + Math.cos(a) * 0.3, Math.sin(a) * 1.35, Math.cos(a) * 1.35); }
  // rings
  for (const x of [2.2, 0.2, -3.6]) { add(new THREE.TorusGeometry(1.6, 0.09, 12, 96), x, 0, 0, 0, Math.PI / 2, 0); add(new THREE.TorusGeometry(1.35, 0.03, 8, 96), x + 0.25, 0, 0, 0, Math.PI / 2, 0);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.4; const g = new THREE.BoxGeometry(0.06, 1.6, 0.06); g.rotateX(a); g.translate(x, 0, 0); parts.push(g.toNonIndexed()); } }
  // cargo modules
  const R = rng(4);
  for (let i = 0; i < 26; i++) { const x = -5.5 + R() * 9.5; const a = Math.floor(R() * 4) * Math.PI / 2; const s = 0.25 + R() * 0.35; const g = new THREE.BoxGeometry(0.6 + R() * 0.9, s, s); g.translate(0, 0.35 + s / 2, 0); g.rotateX(a); g.translate(x, 0, 0); parts.push(g.toNonIndexed()); }
  // engine block + nozzles
  add(new THREE.BoxGeometry(1.4, 1.5, 1.5), -7.2, 0, 0);
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; add(new THREE.CylinderGeometry(0.28, 0.42, 0.9, 20, 1, true), -8.3, Math.sin(a) * 0.45, Math.cos(a) * 0.45, 0, 0, Math.PI / 2); }
  // antenna mast
  add(new THREE.CylinderGeometry(0.02, 0.02, 3.2, 6), 7.9, 1.8, 0, 0, 0, 0.3);
  add(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 6), 8.2, -1.2, 0.3, 0.3, 0, -0.5);
  // truss lattice along the spine
  for (let i = 0; i < 44; i++) {
    const x = -6 + i * 0.27;
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const g = new THREE.BoxGeometry(0.02, 0.02, 0.62); g.rotateX(0.7 * (i % 2 ? 1 : -1)); g.translate(0, 0.3, 0); g.rotateX(a); g.translate(x, 0, 0); parts.push(g.toNonIndexed());
    }
  }
  // radiator fins
  for (const x of [-4.8, -2.4, 1.2, 3.6]) for (const sgn of [1, -1]) { const g = new THREE.BoxGeometry(1.4, 0.015, 1.1); g.translate(0, 0, sgn * 1.0); g.rotateX(0.35 * sgn); g.translate(x, 0, 0); parts.push(g.toNonIndexed()); }
  // dishes
  for (const [x, y, z, r] of [[5.2, 1.1, 0.4, 0.45], [4.6, -1.0, -0.5, 0.32], [-1.0, 1.0, 0.0, 0.28]]) { const g = new THREE.ConeGeometry(r, r * 0.35, 24, 1, true); g.rotateZ(Math.PI); g.translate(x, y, z); parts.push(g.toNonIndexed()); add(new THREE.CylinderGeometry(0.015, 0.015, Math.abs(y), 6), x, y / 2, z); }
  // long forward spike (signature silhouette)
  add(new THREE.ConeGeometry(0.12, 4.5, 12), 10.0, 0, 0, 0, 0, -Math.PI / 2);
  const geo = mergeGeometries(parts.map(p => { p.deleteAttribute('uv'); return p; }));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// ------------------------------------------------------------------ STARS
export function makeStars(n = 3000, radius = 80, size = 1.5, color = '#ffffff') {
  const R = rng(9); const pos = new Float32Array(n * 3); const sz = new Float32Array(n);
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * Math.PI * 2, r = radius * (0.7 + R() * 0.3), s = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * s * r, u * r, Math.sin(a) * s * r], i * 3); sz[i] = R() < 0.03 ? 3 : R() * 1.2 + 0.4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { col: { value: V3(color) }, scale: { value: size * H / 1080 } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float size; uniform float scale; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = size * scale; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 col; void main(){ vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, .2, length(d)); gl_FragColor = vec4(col * 2., a); }` });
  return new THREE.Points(g, m);
}

// ------------------------------------------------------------------ PARTICLE BODY (sampled from a posed character)
export function sampleBody(chName, clip, t, count = 40000, jitter = 0.004, setup = null) {
  const ch = character(chName); if (setup) setup(ch.root); pose(ch, clip, t);
  const pts = []; const R = rng(11);
  const v = new THREE.Vector3();
  const meshes = ch.meshes;
  const totals = meshes.map(m => m.geometry.attributes.position.count);
  const sum = totals.reduce((a, b) => a + b, 0);
  for (let i = 0; i < count; i++) {
    let k = Math.floor(R() * sum), mi = 0; while (k >= totals[mi]) { k -= totals[mi]; mi++; }
    const m = meshes[mi];
    m.getVertexPosition(k, v); v.applyMatrix4(m.matrixWorld);
    pts.push(v.x + (R() - .5) * jitter, v.y + (R() - .5) * jitter, v.z + (R() - .5) * jitter);
  }
  return new Float32Array(pts);
}
export function makeParticles(positions, o = {}) {
  const n = positions.length / 3; const R = rng(o.seed || 5);
  const rnd = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) rnd[i] = R();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, prog: { value: 0 }, col: { value: V3(o.color || '#ffffff') }, col2: { value: V3(o.color2 || PAL.lime) }, size: { value: (o.size || 2.2) * H / 1080 }, lift: { value: o.lift ?? 3.0 }, spread: { value: o.spread ?? 1.2 }, mode: { value: 0 }, target: { value: new THREE.Vector3(0, 8, 0) }, sweepY: { value: 0 } },
    transparent: true, depthWrite: false, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */`${GLSL}
      attribute vec4 rnd; uniform float t, prog, size, lift, spread, mode, sweepY; uniform vec3 target; varying float vA; varying float vHot;
      void main(){
        vec3 p = position;
        // local progress: dissolve sweeps from feet upward (or from top when sweepY<0)
        float start = clamp((p.y - sweepY) * .35, 0., 1.) * .5 + rnd.x * .35;
        float lp = clamp((prog - start) / .45, 0., 1.);
        lp = lp * lp * (3. - 2. * lp);
        vec3 drift = vec3(fbm3(p * 2. + t * .3) - .5, fbm3(p * 2. + 7. + t * .3) - .5, fbm3(p * 2. + 13. + t * .2) - .5) * spread;
        vec3 q = p + drift * lp * 2. + vec3(0., lift * lp * (0.5 + rnd.y), 0.);
        if (mode > .5) q = mix(p, target + (rnd.xyz - .5) * .3, lp * lp);
        vA = 1. - smoothstep(.6, 1., lp) * (mode > .5 ? 0. : 1.);
        vHot = lp;
        vec4 mv = modelViewMatrix * vec4(q, 1.);
        gl_PointSize = size * (0.6 + rnd.w) * (3.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 col, col2; varying float vA; varying float vHot; void main(){ vec2 d = gl_PointCoord - .5; if (max(abs(d.x),abs(d.y)) > .5) discard; gl_FragColor = vec4(mix(col, col2, smoothstep(.0, .5, vHot)), vA); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  return pts;
}

// ------------------------------------------------------------------ TUNNEL (instanced hazard frames)
export function stripeTexture(colA = PAL.red, colB = PAL.cyan, n = 8, size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  x.fillStyle = colA; x.fillRect(0, 0, size, size); x.fillStyle = colB;
  x.save(); x.translate(size / 2, size / 2); x.rotate(-Math.PI / 4); const sw = size / n;
  for (let i = -n * 2; i < n * 2; i += 2) x.fillRect(i * sw * 0.7071, -size, sw * 0.7071, size * 2);
  x.restore();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}
export function makeTunnel(o = {}) {
  const group = new THREE.Group();
  const count = o.count || 40, gap = o.gap || 2.2, w = o.w || 3.2, h = o.h || 2.4, th = 0.22;
  const tex = stripeTexture(o.colA || PAL.red, o.colB || PAL.cyan, 6);
  const frameMat = new THREE.MeshBasicMaterial({ map: tex });
  const darkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.dark || '#0c0c0e') });
  const lightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.light || PAL.lime).multiplyScalar(2.5) });
  const bars = [
    [new THREE.BoxGeometry(w, th, 0.4), 0, h / 2], [new THREE.BoxGeometry(w, th, 0.4), 0, -h / 2],
    [new THREE.BoxGeometry(th, h, 0.4), -w / 2, 0], [new THREE.BoxGeometry(th, h, 0.4), w / 2, 0],
  ];
  const frameGeo = mergeGeometries(bars.map(([g, x, y]) => { g.translate(x, y, 0); return g; }));
  const inst = new THREE.InstancedMesh(frameGeo, frameMat, count);
  const lightGeo = mergeGeometries([new THREE.BoxGeometry(w * 0.9, 0.04, 0.05).translate(0, h / 2 - th, 0.25), new THREE.BoxGeometry(0.04, h * 0.8, 0.05).translate(-w / 2 + th, 0, 0.25), new THREE.BoxGeometry(0.04, h * 0.8, 0.05).translate(w / 2 - th, 0, 0.25)]);
  const lights = new THREE.InstancedMesh(lightGeo, lightMat, count);
  const M = new THREE.Matrix4();
  for (let i = 0; i < count; i++) { M.makeTranslation(0, 0, -i * gap); inst.setMatrixAt(i, M); lights.setMatrixAt(i, M); }
  group.add(inst, lights);
  // floor + walls (dark with grid)
  const floorTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#0d0d10'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(210,255,0,0.35)'; x.lineWidth = 2; x.strokeRect(0, 0, 256, 256); x.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 8; i++) x.fillRect(i * 32, 120, 16, 16); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, count * gap / 2); t.colorSpace = THREE.NoColorSpace; return t; })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, count * gap), new THREE.MeshBasicMaterial({ map: floorTex }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -h / 2 + 0.01, -count * gap / 2); group.add(floor);
  const wallMat = darkMat;
  for (const s of [-1, 1]) { const wall = new THREE.Mesh(new THREE.PlaneGeometry(count * gap, h), wallMat); wall.rotation.y = s * Math.PI / 2; wall.position.set(-s * w / 2 * 1.02, 0, -count * gap / 2); group.add(wall); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, count * gap), darkMat); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, h / 2, -count * gap / 2); group.add(ceil);
  group.userData = { gap, count, tex };
  return group;
}

// ------------------------------------------------------------------ FULLSCREEN FIELDS
// Gel: lime bio-gel with caustics and bubbles (display-space output)
export const gelMat = shader(/* glsl */`
uniform float time; uniform vec3 c1, c2, c3; uniform vec2 res; uniform float bubbles;
void main(){
  vec2 uv = vUv; vec2 p = (uv - .5) * vec2(res.x / res.y, 1.);
  float n = fbm(p * 1.6 + vec2(0., -time * .12));
  float caust = pow(abs(sin((fbm(p * 2.5 + time * .08) - .5) * 9.)), 10.);
  vec3 col = mix(c1, c2, smoothstep(.1, .9, n * .6 + p.y * .55 + .3));
  col += c3 * caust * .16;
  col *= .8 + .2 * smoothstep(1.2, .2, length(p));
  // rising bubbles
  float b = 0.;
  for (int i = 0; i < 24; i++) {
    float fi = float(i);
    vec2 bp = vec2(hash11(fi * 3.7) * 2. - 1., fract(hash11(fi * 1.3) + time * (.05 + hash11(fi) * .08)) * 2.4 - 1.2);
    bp.x *= res.x / res.y * .5; bp.x += sin(time + fi) * .02;
    float r = .006 + hash11(fi * 9.1) * .018;
    float d = length(p - bp);
    b += smoothstep(r, r - .003, d) - smoothstep(r - .003, r - .006, d) * .6;
  }
  col = mix(col, c3, clamp(b * bubbles, 0., 1.) * .6);
  gl_FragColor = vec4(col, 1.);
}`, { time: 0, c1: V3('#5f8f00'), c2: V3(PAL.lime), c3: V3('#f6ffd0'), res: new THREE.Vector2(W, H), bubbles: 1 });

// Cloud / hyperspace rush tunnel (display-space)
export const rushMat = shader(/* glsl */`
uniform float time, speed, heat, streaks; uniform vec3 c1, c2, c3, c4; uniform vec2 res; uniform vec2 center;
void main(){
  vec2 p = (vUv - .5) * vec2(res.x / res.y, 1.) - center;
  float r = length(p); float a = atan(p.y, p.x);
  float z = .25 / max(r, .001) + time * speed;
  float d = fbm(vec2(a * 2.5 / PI * 3., z * .8)) ;
  float d2 = fbm(vec2(a * 6. / PI, z * 2.1) + 5.);
  float cloud = smoothstep(.35, .8, d * .7 + d2 * .5);
  vec3 col = mix(c1, c2, cloud);
  float st = pow(hash12(vec2(floor(a * 90.), 0.)), 20.) * smoothstep(.1, .9, r);
  float st2 = smoothstep(.97, 1., fract(z * .5 + hash12(vec2(floor(a * 60.), 1.)))) * smoothstep(.05, .6, r);
  col += c3 * (st + st2) * streaks;
  col = mix(col, c4, heat * smoothstep(.35, 1.1, r) * (.6 + .4 * d));
  col *= smoothstep(0., .25, r) * .8 + .2;
  gl_FragColor = vec4(col, 1.);
}`, { time: 0, speed: 1, heat: 0, streaks: 1, c1: V3('#0b1020'), c2: V3('#dfe9f0'), c3: V3('#ffffff'), c4: V3(PAL.orange), res: new THREE.Vector2(W, H), center: new THREE.Vector2(0, 0) });

// Static noise screen
export const staticMat = shader(`uniform float time; uniform vec2 res; uniform float amt; uniform vec3 tint;
void main(){ vec2 px = floor(vUv * res / 2.); float n = hash12(px + floor(time * 60.) * 13.1); float line = step(.5, fract(vUv.y * 120. + time * 7.)) * .15;
 float roll = smoothstep(.0, .04, abs(fract(vUv.y - time * .7) - .5));
 gl_FragColor = vec4(tint * (n * amt + line) * (.6 + .4 * roll), 1.); }`, { time: 0, res: new THREE.Vector2(W, H), amt: 1, tint: new THREE.Vector3(1, 1, 1) });

export { character, pose };
