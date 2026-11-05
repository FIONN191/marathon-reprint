// Procedural props for v2: brain mesh, point-cloud planet with spikes, wireframe helpers.
import { THREE, V3, rng, H } from './core.js';

// cheap deterministic 3D value noise (JS)
function h3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function vn3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
    L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w);
}
export function fbm3js(x, y, z) { let a = 0.5, s = 0; for (let i = 0; i < 4; i++) { s += a * vn3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; }

// Brain: two hemispheres with gyri-like ridges + cerebellum + stem. ~1 unit wide.
export function makeBrainGeo() {
  const parts = [];
  for (const side of [-1, 1]) {
    const g = new THREE.SphereGeometry(1, 160, 110);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // ellipsoid hemisphere
      const n = fbm3js(x * 2.2 + side * 7, y * 2.2, z * 2.2);
      const ridge = Math.abs(Math.sin(n * 34));
      let r = 1 + 0.085 * ridge - 0.05;
      if (y < -0.2) r *= 1 - (-0.2 - y) * 0.35;
      if (x * side < -0.1) r *= 1 - Math.min(0.35, (-(x * side) - 0.1) * 0.9); // flatten medial side
      x *= 0.46 * r; y *= 0.52 * r; z *= 0.78 * r;
      p.setXYZ(i, x + side * 0.26, y + 0.05, z);
    }
    g.computeVertexNormals(); parts.push(g);
  }
  const cb = new THREE.SphereGeometry(1, 80, 50); const q = cb.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); const r = 1 + 0.04 * Math.abs(Math.sin(y * 40)); q.setXYZ(i, x * 0.42 * r, y * 0.2 * r - 0.38, z * 0.3 * r - 0.5); }
  cb.computeVertexNormals(); parts.push(cb);
  const st = new THREE.CylinderGeometry(0.09, 0.06, 0.5, 24); st.translate(0, -0.6, -0.3); st.rotateX(0.35); parts.push(st);
  return parts;
}
export function makeBrain(mat) {
  const g = new THREE.Group();
  for (const geo of makeBrainGeo()) g.add(new THREE.Mesh(geo, mat));
  return g;
}

// Point-cloud planet with radial spikes (scanned look)
export function makePointPlanet(o = {}) {
  const n = o.count || 60000, R = rng(o.seed || 4);
  const pos = new Float32Array(n * 3), val = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const x = Math.cos(a) * s, y = u, z = Math.sin(a) * s;
    const h = fbm3js(x * 2.5 + 3, y * 2.5, z * 2.5);
    const land = h > 0.52 ? 1 : 0;
    const r = 1 + land * (h - 0.52) * 0.25;
    pos.set([x * r, y * r, z * r], i * 3); val[i] = land ? 0.6 + (h - 0.52) * 3 : 0.15;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('val', new THREE.BufferAttribute(val, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { col: { value: V3(o.color || '#3DFF3A') }, col2: { value: V3(o.color2 || '#1E22FF') }, size: { value: (o.size || 2.2) * H / 1080 }, t: { value: 0 }, scan: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float val; uniform float size, t, scan; varying float vV; varying float vS;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vV = val; vS = exp(-abs(position.y - scan) * 12.); gl_PointSize = size * (0.6 + val) * (3. / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 col, col2; varying float vV; varying float vS; void main(){ vec2 d = gl_PointCoord - .5; if (max(abs(d.x), abs(d.y)) > .5) discard; vec3 c = mix(col2, col, step(.5, vV)) * (0.5 + vV) + vec3(1.) * vS * .6; gl_FragColor = vec4(c, .9); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  // spikes on land
  const sp = []; const R2 = rng(9);
  for (let i = 0; i < 1400; i++) {
    const k = Math.floor(R2() * n); if (val[k] < 0.62) continue;
    const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2]; const L = 1 + R2() * R2() * 0.35;
    sp.push(x, y, z, x * L, y * L, z * L);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sp), 3));
  const spikes = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: new THREE.Color(o.color || '#3DFF3A'), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  const grp = new THREE.Group(); grp.add(pts, spikes); grp.userData.mat = m; grp.userData.spikes = spikes;
  return grp;
}

// Wireframe material for skinned meshes
export function wire(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(color), wireframe: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
}
