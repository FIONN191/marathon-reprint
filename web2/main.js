import { THREE, renderer, W, H, FPS, SPB, makeRT, clamp, PAL, params } from './lib/core.js';
import { loadAll } from './lib/assets.js';
import { master, transition } from './lib/post.js';
import * as S from './score.js';
import { TIMELINE } from './timeline.js';

const status = (m) => console.log(m);
await loadAll();
status('assets loaded');
for (const e of TIMELINE) if (e.shot.init && !e.shot._inited) { await e.shot.init(e.args || {}); e.shot._inited = true; }
status('shots inited');

const outs = [makeRT(W, H, { depth: false }), makeRT(W, H, { depth: false })];
const FLASHCOL = { white: '#F4F4EF', lime: PAL.lime, green: PAL.green, red: PAL.red, black: '#000000', blue: PAL.blue };

function activeEntries(beat) {
  const res = [];
  for (let i = 0; i < TIMELINE.length; i++) {
    const e = TIMELINE[i];
    if (beat >= e.from && beat < e.to) {
      const tr = e.trans;
      if (tr && i > 0 && beat < e.from + tr.beats) res.push({ e: TIMELINE[i - 1], i: i - 1, extra: true });
      res.push({ e, i });
    }
  }
  return res;
}

function renderOnly(frame) {
  const t = frame / FPS;
  const rawBeat = t / SPB;
  const beat = S.remapBeat(rawBeat);
  const act = activeEntries(beat);
  const fx = { zoom: 1, chroma: 0, glitch: 0, flash: 0, flashCol: '#ffffff', invert: false, grain: 0.035, vig: 0.22, shakeX: 0, shakeY: 0, punch: 1 };
  const texs = [];
  for (const { e, i } of act) {
    const out = outs[i % 2];
    const lb = beat - e.from;
    const ctx = { t: beat * SPB, b: beat, rawBeat, lb, lt: lb * SPB, p: lb / (e.to - e.from), dur: e.to - e.from, frame, out, fx, args: e.args || {}, entry: e };
    e.shot.render(ctx);
    texs.push(out.texture);
  }
  let final = texs[texs.length - 1];
  if (act.length === 2) {
    const cur = act[1].e; const p = clamp((beat - cur.from) / cur.trans.beats);
    transition(texs[0], texs[1], p, cur.trans.kind, tmpRT, { seed: act[1].i * 3.1, color: cur.trans.color });
    final = tmpRT.texture;
  }
  // ---- global FX from score
  const bar = Math.floor(beat / 4);
  const sec = S.sectionAt(bar).name;
  const drop = ['sync', 'psyche', 'approach', 'drop'].includes(sec);
  const kick = S.env(S.KICKS, beat, 0.12);
  if (drop) { fx.zoom *= 1 + 0.018 * kick * fx.punch; fx.chroma += 3 * kick * fx.punch; }
  for (const ev of S.EVENTS) {
    if (ev.type === 'flash' && beat >= ev.b && beat < ev.b + ev.dur) { const k = Math.pow(1 - (beat - ev.b) / ev.dur, 3); if (k > fx.flash) { fx.flash = k * 0.9; fx.flashCol = FLASHCOL[ev.color] || ev.color; } }
    if (ev.type === 'glitch' && beat >= ev.b && beat < ev.b + ev.dur) { fx.glitch = Math.max(fx.glitch, 0.35 + 0.5 * Math.abs(Math.sin(frame * 1.7))); }
    if (ev.type === 'stutter' && rawBeat >= ev.b && rawBeat < ev.to) { fx.glitch = Math.max(fx.glitch, 0.3); fx.chroma += 4; }
  }
  if (params.get('nofx')) { fx.flash = 0; fx.glitch = 0; }
  master(final, { ...fx, frame, time: t });
}
const tmpRT = makeRT(W, H, { depth: false });

// capture
const gl = renderer.getContext();
const pix = new Uint8Array(W * H * 4);
let ws = null;
const wsPort = params.get('ws');
if (wsPort) { ws = new WebSocket(`ws://localhost:${wsPort}`); ws.binaryType = 'arraybuffer'; await new Promise(r => (ws.onopen = r)); }

window.renderOnly = (f) => { renderOnly(f); gl.finish(); };
window.renderAndSend = (f) => {
  renderOnly(f);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, pix);
  ws.send(pix);
};
const dbg = gl.getExtension('WEBGL_debug_renderer_info');
window.GPU_INFO = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown';
window.TOTAL_FRAMES = S.TOTAL_FRAMES;
window.READY = true;

// interactive preview when opened in a browser without the capture socket
if (!wsPort) {
  let f = parseInt(params.get('f') || 0);
  const loop = () => { renderOnly(f); f = (f + 1) % S.TOTAL_FRAMES; requestAnimationFrame(loop); };
  if (params.get('play')) loop(); else renderOnly(f);
}
