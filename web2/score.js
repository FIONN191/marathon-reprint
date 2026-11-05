// BOOT SEQUENCE score (v2): 144 BPM, 60 bars + tail. Shared by visuals and audio synth.
export const BPM = 144, SPB = 60 / BPM, BAR = SPB * 4, BARS = 60, TAIL = 3.0;
export const TOTAL_SEC = BARS * BAR + TAIL;
export const FPS = 30;
export const TOTAL_FRAMES = Math.round(TOTAL_SEC * FPS);

export const SECTIONS = [
  { name: 'boot', from: 0, to: 8 },
  { name: 'sync', from: 8, to: 20 },
  { name: 'psyche', from: 20, to: 28 },
  { name: 'approach', from: 28, to: 40 },
  { name: 'drop', from: 40, to: 48 },
  { name: 'recover', from: 48, to: 56 },
  { name: 'online', from: 56, to: 60 },
];
export const sectionAt = (bar) => SECTIONS.find(s => bar >= s.from && bar < s.to) || SECTIONS[SECTIONS.length - 1];

const N = '................';
export function drumBar(bar) {
  const d = { kick: N, snare: N, clap: N, hat: N, ohat: N, rim: N, tick: N, kickLP: 0 };
  const s = sectionAt(bar).name;
  if (s === 'boot') {
    d.tick = bar < 4 ? 'x..x.x....x..x..' : 'x.xx.x..x.xx.x.x';
    if (bar >= 4) { d.kick = 'x...............'; d.kickLP = 0.8; }
    if (bar >= 6) { d.kick = 'x.......x.......'; d.hat = '..o...o...o...o.'; }
    if (bar === 7) { d.snare = 'x.x.x.x.xxxxxxxx'; }
  } else if (s === 'sync' || s === 'psyche') {
    const alt = bar % 2;
    d.kick = alt ? 'x.....x...x..x..' : 'x..x......x.....';
    d.snare = '....x.......x..o';
    d.hat = s === 'psyche' ? 'xoxxxoxoxoxxxoxx' : 'x.xxx.x.x.xxx.x.';
    d.tick = '.x...x.x...x..x.';
    if (bar === 19 || bar === 27) { d.snare = '....x...x.x.xxxx'; d.kick = 'x..x......x.....'; }
  } else if (s === 'approach') {
    d.kick = bar % 2 ? 'x......x..x.....' : 'x.........x.....';
    d.snare = '........x.......';
    d.hat = 'x.x.x.x.x.x.x.x.';
    d.ohat = bar >= 36 ? '..x...x...x...x.' : N;
    d.tick = 'x...x..x.x..x...';
    if (bar === 39) { d.snare = 'x.x.x.x.xxxxxxxx'; d.kick = 'x...x...x.......'; }
  } else if (s === 'drop') {
    d.kick = 'x...x...x...x...';
    d.snare = bar % 2 ? '....x..o.o..x.oo' : '....x..o....x..o';
    d.hat = 'xoxxxoxoxoxxxoxo'; d.ohat = '..x...x...x...x.';
    d.tick = 'x.x..x.xx.x..x.x';
    if (bar === 46) { d.kick = 'x.x.x.x.x.x.x.x.'; d.snare = 'x...x...x...x...'; }
    if (bar === 47) { d.kick = 'x.x.x.x.x.......'; d.snare = 'xxxxxxxxxxxx....'; d.hat = N; }
  } else if (s === 'recover') {
    if (bar >= 52) { d.kick = bar < 54 ? 'x...x...x...x...' : 'x.x.x.x.x.x.x.x.'; d.kickLP = bar < 54 ? 0.8 : 0.4; d.tick = bar < 54 ? 'x...x...x...x...' : 'xxxxxxxxxxxxxxxx'; }
    if (bar === 55) d.snare = 'x.x.x.x.xxxxxxxx';
  } else if (s === 'online') {
    if (bar === 58) d.kick = 'x...............';
  }
  return d;
}

const b = (bar, beat = 0) => bar * 4 + beat;
export const EVENTS = [
  { b: b(0), type: 'static', dur: 1.0 },
  { b: b(0, 2), type: 'voice', text: 'Initiating.', voice: 'sys' },
  { b: b(2), type: 'glitch', dur: 0.5 },
  { b: b(2, 1), type: 'voice', text: 'Defragmentation protocol.', voice: 'sys' },
  { b: b(4), type: 'impact', size: 0.5 },
  { b: b(6), type: 'riser', to: b(8), size: 0.9 },
  { b: b(6), type: 'glitch', dur: 0.5 },
  // sync
  { b: b(8), type: 'impact', size: 1.0 },
  { b: b(8), type: 'flash', color: 'green', dur: 1 },
  { b: b(12), type: 'whoosh', size: 0.7 },
  { b: b(14), type: 'impact', size: 0.7 },
  { b: b(16), type: 'whoosh', size: 0.8 },
  { b: b(18), type: 'impact', size: 0.6 },
  { b: b(19, 2), type: 'stutter', to: b(20), slice: 0.125 },
  // psyche
  { b: b(20), type: 'impact', size: 0.9 },
  { b: b(20), type: 'flash', color: 'blue', dur: 1 },
  { b: b(24), type: 'whoosh', size: 0.8 },
  { b: b(26), type: 'voice', text: 'Stand by.', voice: 'sys' },
  { b: b(26), type: 'data', dur: 8 },
  { b: b(27, 2), type: 'stutter', to: b(28), slice: 0.0625 },
  // approach
  { b: b(28), type: 'impact', size: 1.2 },
  { b: b(28), type: 'flash', color: 'white', dur: 1.5 },
  { b: b(28, 2), type: 'voice', text: 'Approach vector: Tau Ceti Four.', voice: 'sys' },
  { b: b(32), type: 'impact', size: 0.9 },
  { b: b(34), type: 'whoosh', size: 0.9 },
  { b: b(36), type: 'impact', size: 0.7 },
  { b: b(38), type: 'riser', to: b(40), size: 1.2 },
  { b: b(39, 2), type: 'stutter', to: b(40), slice: 0.125 },
  // drop
  { b: b(40), type: 'impact', size: 1.4 },
  { b: b(40), type: 'flash', color: 'white', dur: 1.5 },
  { b: b(42), type: 'whoosh', size: 1 },
  { b: b(44), type: 'impact', size: 0.9 },
  { b: b(45, 2), type: 'stutter', to: b(46), slice: 0.125 },
  { b: b(46), type: 'alarm', to: b(48) },
  { b: b(46), type: 'voice', text: 'Warning.', voice: 'sys' },
  { b: b(46), type: 'glitch', dur: 2 },
  { b: b(47, 3), type: 'silence', to: b(48) },
  // recover
  { b: b(48), type: 'drone', to: b(56) },
  { b: b(48), type: 'impact', size: 0.6 },
  { b: b(52), type: 'riser', to: b(56), size: 1.2 },
  { b: b(54), type: 'glitch', dur: 1 },
  { b: b(55, 2), type: 'stutter', to: b(56), slice: 0.0625 },
  // online
  { b: b(56), type: 'count', n: 3 },
  { b: b(56, 2), type: 'count', n: 2 },
  { b: b(57), type: 'count', n: 1 },
  { b: b(57, 2), type: 'silence', to: b(58) },
  { b: b(58), type: 'impact', size: 1.6 },
  { b: b(58), type: 'flash', color: 'green', dur: 2 },
  { b: b(58, 2), type: 'voice', text: 'Runner. Online.', voice: 'sys' },
  { b: b(59, 3), type: 'glitch', dur: 0.5 },
];

export function remapBeat(x) {
  for (const e of EVENTS) if (e.type === 'stutter' && x >= e.b && x < e.to) return e.b + ((x - e.b) % e.slice);
  return x;
}
export function kickTimes(bar) { const d = drumBar(bar); const out = []; for (let i = 0; i < 16; i++) if (d.kick[i] !== '.') out.push(bar * 4 + i / 4); return out; }
const _k = []; for (let i = 0; i < BARS; i++) _k.push(...kickTimes(i).filter(k => !EVENTS.some(e => e.type === 'silence' && k >= e.b && k < e.to)));
export const KICKS = _k;
const _s = []; for (let i = 0; i < BARS; i++) { const d = drumBar(i); for (let s = 0; s < 16; s++) if (d.snare[s] === 'x') _s.push(i * 4 + s / 4); }
export const SNARES = _s;
export function env(list, beat, decayBeats = 0.25) {
  let last = -1e9; for (let i = 0; i < list.length; i++) { if (list[i] <= beat) last = list[i]; else break; }
  const d = beat - last; return d < 0 ? 0 : Math.exp(-d / decayBeats);
}
export function eventsIn(type, beat) { return EVENTS.filter(e => e.type === type && beat >= e.b && beat < e.b + (e.dur ?? ((e.to ?? e.b) - e.b))); }
