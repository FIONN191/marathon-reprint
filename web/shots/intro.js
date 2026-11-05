// INTRO: boot -> planet -> ship -> signal
import { THREE, PAL, E, ease, clamp, mix, smooth, layer, V3, hash, rng, noise1, character, pose, surf, setS, stage, draw3D, lookAt, look, blit, bloom, D, WLD, toScreen, field, pulse, stepIdx, beatPhase } from '../lib/kit.js';

// ---------------------------------------------------------------- S01 BOOT
export function sBoot() {
  const LINES = [
    ['UESC MARATHON // ORBITAL RELAY 07', 0.25],
    ['TAU CETI IV · SURFACE LINK ......... ', 1.0, 'LOST'],
    ['YEAR 2893 · DAY 0412 · 04:12:07', 1.8],
    ['SEARCHING FOR RUNNER SIGNAL', 2.4],
  ];
  return {
    render(ctx) {
      const { lb, frame } = ctx;
      const L = layer('ui'); const c = L.begin();
      const x0 = 560, y0 = 478;
      D.brackets(c, x0 - 40, y0 - 62, 880, 236, 18, 'rgba(240,240,236,0.6)', 1.5);
      D.txt(c, 'BOOT SEQ // 0x2893', x0 - 40, y0 - 78, { size: 11, color: PAL.grey, ls: 2 });
      let lastX = x0, lastY = y0;
      LINES.forEach(([s, st, tail], i) => {
        const p = clamp((lb - st) * 22 / s.length);
        if (p <= 0) return;
        const y = y0 + i * 40;
        let shown = D.typewriter(s, p);
        if (lb > 3.45) shown = D.scramble(s, 1 - (lb - 3.45) * 2.2, i * 11 + frame);
        D.txt(c, '>', x0 - 4, y, { size: 22, color: PAL.lime, weight: 700 });
        const w = D.txt(c, shown, x0 + 24, y, { size: 22, color: PAL.white, ls: 1 });
        lastX = x0 + 24 + w; lastY = y;
        if (tail && p >= 1 && lb > st + 1.1) {
          const on = Math.floor(lb * 4) % 2 === 0 || lb > st + 1.9;
          if (on) D.label(c, tail, lastX + 6, y, { size: 20, bg: PAL.red, fg: PAL.white });
          lastX += 90;
        }
      });
      if (Math.floor(lb * 3) % 2 === 0 && lb < 3.5) D.rect(c, lastX + 6, lastY - 20, 12, 24, PAL.lime);
      D.hudCorners(c, { tl: 'UESC // ORBITAL RELAY 07', tr: 'SIGNAL ' + '▮'.repeat(1 + (Math.floor(lb * 2) % 4)).padEnd(4, '▯'), bl: D.tc(frame), br: 'CH-07 ● REC', color: PAL.white });
      D.crosshair(c, 300, 540, 7, 'rgba(210,255,0,0.8)'); D.crosshair(c, 1620, 540, 7, 'rgba(210,255,0,0.8)');
      D.txt(c, 'THIS TRANSMISSION CONTAINS FLASHING LIGHTS AND LOUD SOUND', 960, 1000, { size: 11, color: 'rgba(240,240,236,0.45)', ls: 2, align: 'center' });
      L.end();
      const stat = Math.max(0, 1 - lb / 0.5) + (lb > 3.7 ? (lb - 3.7) * 2.5 : 0);
      const t3 = field(WLD.staticMat, 'static', { time: ctx.t, amt: 1, tint: V3('#d8dcd8') });
      look({ target: ctx.out, t3d: t3, raw: true, alpha: clamp(stat), bg: '#050506', over: L.tex, glitch: lb > 3.6 ? 0.6 : 0 });
    },
  };
}

// ---------------------------------------------------------------- S02 PLANET
export function sPlanet() {
  let st, planet, stars;
  return {
    init() {
      st = stage({ lights: false });
      planet = WLD.makePlanet({ ocean: '#123a40', land: '#5c6b4e', land2: '#b8ab8c', atmo: '#9fd8ff', clouds: 0.9 });
      st.scene.add(planet);
      stars = WLD.makeStars(2500, 60, 1.6); st.scene.add(stars);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const pm = planet.userData.mat;
      pm.uniforms.time.value = t; pm.uniforms.spin.value = 1.2 + t * 0.07;
      pm.uniforms.sunDir.value.set(-0.8, 0.35, 0.55).normalize();
      const k = ease(lb / 12, E.outC);
      const cut = lb < 4 ? 0 : lb < 8 ? 1 : 2, cl = lb - cut * 4;
      if (cut === 0) lookAt(st.cam, [Math.sin(lb * 0.03) * 0.2, 0.2, mix(4.8, 4.1, cl / 4)], [-0.95, 0.02, 0]);
      else if (cut === 1) lookAt(st.cam, [1.2, 1.1 - cl * 0.05, mix(3.2, 2.9, cl / 4)], [-0.75, -0.05, 0]);
      else { const tp = new THREE.Vector3(0.35, 0.3, 0.88).normalize(); lookAt(st.cam, [tp.x * 2.1 + 0.9 - cl * 0.05, tp.y * 2.1 + 0.25, tp.z * 2.1 + 0.4 - cl * 0.06], [tp.x * 0.7 - 0.55, tp.y * 0.7, tp.z * 0.7]); }
      st.cam.fov = 35; st.cam.updateProjectionMatrix();
      const t3 = draw3D(st.scene, st.cam);
      // HUD
      const L = layer('ui'); const c = L.begin();
      const ctr = toScreen(new THREE.Vector3(0, 0, 0), st.cam);
      const edge = toScreen(new THREE.Vector3(0, 1, 0).applyQuaternion(st.cam.quaternion), st.cam);
      const R = Math.hypot(edge.x - ctr.x, edge.y - ctr.y) * 1.02;
      D.ring(c, ctr.x, ctr.y, R + 26, { ticks: 120, rot: lb * 0.05, len: 6, major: 10, color: 'rgba(210,255,0,0.75)', lw: 1.2 });
      D.ring(c, ctr.x, ctr.y, R + 70, { ticks: 36, rot: -lb * 0.08, len: 10, major: 9, color: 'rgba(240,240,236,0.35)', lw: 1, a0: 0.2 + lb * 0.1, a1: 2.4 + lb * 0.1 });
      // meridian arcs
      c.strokeStyle = 'rgba(240,240,236,0.25)'; c.lineWidth = 1;
      for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(ctr.x, ctr.y, R * Math.abs(Math.cos(lb * 0.07 + i * 0.8)), R, 0, 0, Math.PI * 2); c.stroke(); }
      c.beginPath(); c.moveTo(ctr.x - R - 120, ctr.y); c.lineTo(ctr.x + R + 120, ctr.y); c.stroke();
      // title block
      const tp = clamp(lb / 1.4);
      D.txt(c, D.scramble('TAU CETI IV', tp, 3), 110, 330, { font: 'Michroma', size: 64, color: PAL.white, ls: 6 });
      D.rect(c, 112, 356, 420 * ease(lb / 2), 3, PAL.lime);
      const info = ['CLASS ........ TERRESTRIAL', 'HOST ......... TAU CETI (G8V)', 'DISTANCE ..... 11.9 LY / SOL', 'ORBITAL ...... UESC MARATHON', 'COLONY ....... ' + (lb > 5 ? 'VANISHED' : '—'), 'LAST CONTACT . 2862.04.12'];
      info.forEach((s, i) => { const p = clamp((lb - 1 - i * 0.35) * 2); if (p > 0) D.txt(c, D.scramble(s, p, i), 112, 410 + i * 26, { size: 15, color: i === 4 && lb > 5 ? PAL.lime : PAL.white, ls: 1.5 }); });
      // coordinates ticker
      D.txt(c, `LAT ${(12.402 + t * 0.37).toFixed(3)}°  LON ${(221.9 - t * 1.13).toFixed(3)}°  ALT ${(36000 - lb * 240).toFixed(0)} KM`, 112, 620, { size: 13, color: PAL.grey, ls: 1.5 });
      D.barcode(c, 112, 650, 260, 26, 12, 'rgba(240,240,236,0.8)');
      D.txt(c, 'TC-IV/UESC/' + D.hexStr(Math.floor(lb * 4), 10), 112, 700, { size: 11, color: PAL.grey, ls: 2 });
      // lost link target
      if (lb > 8.6) {
        const sp = new THREE.Vector3(0.35, 0.3, 0.88).normalize();
        const s2 = toScreen(sp, st.cam);
        const blink = Math.floor(lb * 4) % 2 === 0;
        const sz = 34 + 60 * Math.max(0, 1 - (lb - 8.6) * 2);
        D.brackets(c, s2.x - sz / 2, s2.y - sz / 2, sz, sz, 10, PAL.red, 2);
        D.crosshair(c, s2.x, s2.y, 5, PAL.red, 1.5);
        D.line(c, s2.x + sz / 2, s2.y - sz / 2, s2.x + 150, s2.y - 110, PAL.red, 1.5);
        D.line(c, s2.x + 150, s2.y - 110, s2.x + 330, s2.y - 110, PAL.red, 1.5);
        if (blink || lb > 10) D.label(c, 'SURFACE LINK: LOST', s2.x + 160, s2.y - 120, { size: 16, bg: PAL.red, fg: PAL.white });
        D.txt(c, 'ZONE 07 / PERIMETER', s2.x + 154, s2.y - 88, { size: 11, color: PAL.red, ls: 2 });
      }
      D.hudCorners(c, { tl: 'SCAN // TC-IV', tr: 'MAG 0.25X', bl: D.tc(frame), br: 'UESC ORBITAL', color: PAL.white });
      L.end();
      look({ target: ctx.out, t3d: t3, raw: true, mode: 3, dLevels: 3, dScale: 3, colA: '#040404', colB: '#44580a', colC: PAL.lime, contrast: 1.35, gamma: 0.9, bg: '#040404', over: L.tex, grain: 0.03 });
    },
  };
}

// ---------------------------------------------------------------- S03 SHIP silhouette over the sunrise limb
export function sShip() {
  let st, planet, ship, stars, shipMat;
  return {
    init() {
      st = stage({ lights: false });
      planet = WLD.makePlanet({ ocean: '#06161a', land: '#1a2019', land2: '#2a2a22', atmo: '#7fd8ff', cloud: '#8a9aa0', clouds: 0.8, halo: 2.2 });
      planet.scale.setScalar(7); planet.position.set(0, -7.35, -4);
      st.scene.add(planet);
      shipMat = surf('flat', { colA: '#050506', rimCol: '#b8ff3a', rimAmt: 0.55, rimPow: 3.5 });
      ship = WLD.makeShip(shipMat); ship.scale.setScalar(0.3); st.scene.add(ship);
      stars = WLD.makeStars(3000, 60, 1.3); st.scene.add(stars);
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      const k = lb / 8;
      const pm = planet.userData.mat; pm.uniforms.time.value = t; pm.uniforms.spin.value = 2.0 + t * 0.01;
      // sun rising behind the limb: direction points from planet toward camera-side top, behind planet
      const sunUp = mix(-0.02, 0.10, ease(k, E.ioQ));
      pm.uniforms.sunDir.value.set(-0.25, 0.35 + sunUp, -1).normalize();
      pm.uniforms.ambient.value = 0.02;
      ship.position.set(mix(4.2, -3.4, k), 0.5 + k * 0.06, 0.2); ship.rotation.set(0.18, 0.28 - k * 0.12, 0.04);
      lookAt(st.cam, [0, 0.25, 5.4 - k * 0.5], [0, 0.12, 0]); st.cam.fov = 36; st.cam.updateProjectionMatrix();
      ship.visible = false; planet.visible = true; stars.visible = true;
      const t3 = draw3D(st.scene, st.cam);
      ship.visible = true; planet.visible = false; stars.visible = false;
      const t3s = draw3D(st.scene, st.cam, '3d_b');
      planet.visible = true; stars.visible = true;
      const L = layer('ui'); const c = L.begin();
      // sunrise flare where the sun meets the limb
      const sun = toScreen(new THREE.Vector3(-1.6, 0.08 + sunUp * 6, -4), st.cam);
      const fl = 0.55 + 0.45 * ease(k, E.inQ);
      c.save(); c.globalCompositeOperation = 'lighter';
      let g = c.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, 520 * fl);
      g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.08, 'rgba(210,245,255,0.55)'); g.addColorStop(0.35, 'rgba(90,170,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, 1920, 1080);
      g = c.createLinearGradient(0, 0, 1920, 0); const cx = sun.x / 1920;
      g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(clamp(cx - 0.3), 'rgba(120,200,255,0.0)'); g.addColorStop(clamp(cx), 'rgba(200,240,255,0.8)'); g.addColorStop(clamp(cx + 0.3), 'rgba(120,200,255,0.0)'); g.addColorStop(1, 'rgba(120,200,255,0)');
      c.fillStyle = g; c.fillRect(0, sun.y - 2 * fl, 1920, 4 * fl);
      for (const [f, r, col] of [[0.35, 26, 'rgba(210,255,0,0.18)'], [0.6, 60, 'rgba(120,200,255,0.10)'], [1.3, 18, 'rgba(255,120,200,0.14)']]) { const fx = sun.x + (960 - sun.x) * f * 2, fy = sun.y + (540 - sun.y) * f * 2; c.beginPath(); c.arc(fx, fy, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); }
      c.restore();
      L.end();
      const L2 = layer('ui2'); const c2 = L2.begin();
      D.txt(c2, 'UESC MARATHON', 960 - lb * 14, 250, { font: 'Archivo', weight: 200, stretch: 'expanded', size: 150, color: null, stroke: 'rgba(240,240,236,0.5)', lw: 1.2, align: 'center', ls: 8 });
      const sp = toScreen(ship.position.clone().add(new THREE.Vector3(0.4, 0, 0)), st.cam);
      const bw = 420, bh = 140;
      D.brackets(c2, sp.x - bw / 2, sp.y - bh / 2, bw, bh, 14, PAL.lime, 2);
      D.txt(c2, 'VESSEL LOCK', sp.x - bw / 2, sp.y - bh / 2 - 12, { size: 12, color: PAL.lime, ls: 2, weight: 700 });
      D.txt(c2, `${Math.abs(ship.position.x * 1000).toFixed(0).padStart(5, '0')}.${String(frame % 100).padStart(2, '0')}`, sp.x + bw / 2, sp.y + bh / 2 + 22, { size: 12, color: PAL.lime, ls: 2, align: 'right' });
      const info = ['VESSEL  UESC MARATHON', 'CLASS   COLONY / DEEP HAUL', 'ORBIT   TAU CETI IV · HOLD', 'CREW    — NO RESPONSE —', 'RUNNERS ACTIVE: 0'];
      info.forEach((s, i) => { const p = clamp((lb - 0.5 - i * 0.3) * 2); if (p > 0) D.txt(c2, D.scramble(s, p, i + 5), 1450, 820 + i * 24, { size: 14, color: i === 4 ? PAL.lime : PAL.white, ls: 1.2 }); });
      D.vtext(c2, 'ウェスク・マラソン号 // UESC-M', 1840, 300, { font: 'DotGothic', size: 18, color: 'rgba(240,240,236,0.7)', ls: 4 });
      D.hudCorners(c2, { tl: 'ORBITAL VIEW // CAM 03', tr: 'EXPOSURE +1.2', bl: D.tc(frame), br: 'TAU CETI IV', color: PAL.white });
      L2.end();
      look({ target: ctx.out, t3d: t3, raw: true, bg: '#010102', over: L.tex, contrast: 1.1, grain: 0.03 });
      blit(t3s, ctx.out);
      blit(L2.tex, ctx.out);
    },
  };
}

// ---------------------------------------------------------------- S04 SIGNAL -> RUNNER ACQUIRED
export function sSignal() {
  let st, ch, mat;
  return {
    init() {
      st = stage({ lights: false });
      ch = character('xbot'); st.scene.add(ch.root);
      mat = surf('scan', { colA: PAL.lime, colB: '#0a0a0a', freq: 18, thick: 0.08, rimCol: PAL.lime, rimAmt: 1.2 });
      ch.meshes.forEach(m => (m.material = mat));
    },
    render(ctx) {
      const { lb, t, frame } = ctx;
      pose(ch, 'idle', t);
      lookAt(st.cam, [0, 1.05, 3.1 - lb * 0.05], [0, 0.95, 0]); st.cam.fov = 40; st.cam.updateProjectionMatrix();
      setS(mat, { time: t, clipY: 2.2 - ((lb * 0.9) % 2.4) });
      const show = smooth(1.6, 3.2, lb);
      ch.root.visible = show > 0.01;
      const t3 = draw3D(st.scene, st.cam);
      const L = layer('ui'); const c = L.begin();
      // joy-division signal stack
      const rows = 46, x0 = 300, x1 = 1620, top = 150, gap = 17;
      for (let r = 0; r < rows; r++) {
        const y = top + r * gap;
        c.beginPath();
        for (let x = x0; x <= x1; x += 6) {
          const u = (x - x0) / (x1 - x0);
          const env = Math.exp(-Math.pow((u - 0.5) / 0.16, 2));
          const n = noise1(x * 0.035 + r * 13.1 + t * 3.0) * 0.5 + noise1(x * 0.11 + r * 7.7 - t * 5.0) * 0.5;
          const sig = Math.max(0, n) * env * (10 + 55 * smooth(0, 2.2, lb)) + Math.abs(noise1(x * 0.5 + t * 20 + r)) * 1.2;
          const yy = y - sig;
          if (x === x0) c.moveTo(x, yy); else c.lineTo(x, yy);
        }
        c.lineTo(x1, y + 40); c.lineTo(x0, y + 40); c.closePath();
        c.fillStyle = 'rgba(4,4,5,0.93)'; c.fill();
        c.strokeStyle = r > 18 && r < 28 && lb > 2 ? PAL.lime : 'rgba(236,236,230,0.9)'; c.lineWidth = 1.5; c.stroke();
      }
      L.end();
      const L2 = layer('ui2'); const c2 = L2.begin();
      if (lb > 2) {
        const p = clamp((lb - 2) * 3);
        D.label(c2, D.scramble('RUNNER SIGNAL: ACQUIRED', p, 9), 760, 108, { size: 24, bg: PAL.lime, fg: PAL.black, pad: 10 });
        D.txt(c2, `SHELL ID 0071-ᐩ · CONSCIOUSNESS INTEGRITY ${Math.min(100, Math.floor((lb - 2) * 22 + 12))}%`, 960, 1000, { size: 13, color: PAL.lime, ls: 2, align: 'center' });
      }
      D.hudCorners(c2, { tl: 'DEEP SCAN // BAND 7', tr: `${(142.08 + Math.sin(t) * 0.02).toFixed(3)} MHZ`, bl: D.tc(frame), br: 'UESC ORBITAL', color: PAL.white });
      L2.end();
      // 3D runner hologram sits over the waveform field, additive-ish via look over-compositing
      look({ target: ctx.out, t3d: t3, raw: true, alpha: show * (0.75 + 0.25 * Math.sin(frame * 1.3)), bg: '#040405', under: L.tex, over: L2.tex, rgb: lb > 6.5 ? 6 : 1.5, glitch: lb > 6.8 ? 0.5 : 0, grain: 0.035 });
    },
  };
}
