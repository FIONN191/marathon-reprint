// Shared musical score: timing, sections, drum grids and cue events.
// Used by the visual engine (pulses, flashes, stutters) and exported to JSON for the audio synth.
export const BPM = 150, SPB = 60 / BPM, BAR = SPB * 4, BARS = 64, TAIL = 3.6;
export const TOTAL_SEC = BARS * BAR + TAIL; // 102.4 + tail
export const FPS = 30;
export const TOTAL_FRAMES = Math.round(TOTAL_SEC * FPS);

export const SECTIONS = [
  { name: 'intro', from: 0, to: 8 },
  { name: 'print', from: 8, to: 16 },
  { name: 'drop1', from: 16, to: 32 },
  { name: 'break', from: 32, to: 40 },
  { name: 'reprint', from: 40, to: 44 },
  { name: 'drop2', from: 44, to: 60 },
  { name: 'outro', from: 60, to: 64 },
];
export const sectionAt = (bar) => SECTIONS.find(s => bar >= s.from && bar < s.to) || SECTIONS[SECTIONS.length - 1];

// 16-step grids. 'X' accent, 'x' normal, 'o' ghost, '.' rest
const P = {
  none: '................',
  four: 'x...x...x...x...',
  fourLast: 'x...x...x...x.x.',
  offhat: '..x...x...x...x.',
  hat16: 'xoxoxoxoxoxoxoxo',
  hat16b: 'xoxxxoxoxoxxxoxo',
  clap24: '....x.......x...',
  brkKick: 'x.........x.....',
  brkKick2: 'x.....x...x..x..',
  brkSnare: '....x..o....x..o',
  brkSnare2: '....x..o.o..x.oo',
  roll8: 'x.x.x.x.x.x.x.x.',
  roll16: 'xxxxxxxxxxxxxxxx',
  heart: 'x..o............',
};

export function drumBar(bar) {
  const d = { kick: P.none, snare: P.none, clap: P.none, hat: P.none, ohat: P.none, rim: P.none, heart: P.none, kickLP: 0 };
  const s = sectionAt(bar).name;
  if (s === 'intro') {
    if (bar >= 2) d.heart = P.heart;
    if (bar >= 4) d.rim = bar >= 6 ? 'x..x..x.x..x..x.' : '................';
    if (bar >= 6) d.hat = '..o...o...o...o.';
  } else if (s === 'print') {
    d.rim = 'x..x..x.x..x..x.';
    d.hat = bar >= 10 ? P.hat16 : '..o...o...o...o.';
    if (bar >= 12) { d.kick = P.four; d.kickLP = bar < 14 ? 1 : 0.5; }
    if (bar === 14) d.snare = P.roll8;
    if (bar === 15) d.snare = P.roll16;
    if (bar === 15) d.kick = 'x...x...x.......';
  } else if (s === 'drop1') {
    d.kick = (bar % 8 === 7) ? P.fourLast : P.four;
    d.clap = P.clap24; d.hat = P.hat16; d.ohat = P.offhat;
    if (bar === 23) d.snare = '........x.x.xxxx';
    if (bar === 31) { d.kick = 'x...x...x.......'; d.snare = 'x.x.x.x.xxxxxxxx'; }
  } else if (s === 'break') {
    if (bar >= 38) d.heart = P.heart;
  } else if (s === 'reprint') {
    d.kick = bar >= 42 ? 'x.x.x.x.x.x.x.x.' : P.four; d.kickLP = bar < 42 ? 0.7 : 0.2;
    d.hat = P.hat16;
    d.snare = bar === 40 ? P.none : bar === 41 ? P.roll8 : bar === 42 ? P.roll16 : 'xxxxxxxxxxxx....';
    if (bar === 43) d.kick = 'x.x.x.x.x.x.....';
  } else if (s === 'drop2') {
    const second = bar >= 52;
    d.kick = second ? 'x...x...x.x.x...' : (bar % 2 ? P.brkKick2 : P.brkKick);
    d.snare = bar % 2 ? P.brkSnare2 : P.brkSnare;
    d.hat = P.hat16b; d.ohat = second ? P.offhat : '......x.......x.';
    if (bar === 51) d.snare = '....x..o.xxxxxxx';
    if (bar === 58) { d.snare = P.roll8; }
    if (bar === 59) { d.snare = P.roll16; d.kick = 'x.x.x.x.x.x.....'; d.ohat = P.none; }
  } else if (s === 'outro') {
    if (bar === 60) d.kick = 'x...............';
  }
  return d;
}

// Cue events. b = global beat (float). Visual engine reads flashes/stutters; audio renders sfx/voice.
const b = (bar, beat = 0) => bar * 4 + beat;
export const EVENTS = [
  // --- intro
  { b: b(0), type: 'impact', size: 0.55 },
  { b: b(0), type: 'static', dur: 1.2 },
  { b: b(1), type: 'voice', text: 'Tau Ceti Four.', voice: 'ai' },
  { b: b(2), type: 'whoosh', size: 0.5 },
  { b: b(3, 1), type: 'voice', text: 'Surface link... lost.', voice: 'ai' },
  { b: b(4), type: 'impact', size: 0.45 },
  { b: b(5, 2), type: 'static', dur: 0.6 },
  { b: b(6), type: 'riser', to: b(8), size: 0.5 },
  { b: b(6, 2), type: 'voice', text: 'Runner signal. Acquired.', voice: 'ai' },
  { b: b(7, 3), type: 'glitch', dur: 1 },
  // --- print
  { b: b(8), type: 'impact', size: 0.8 },
  { b: b(8), type: 'flash', color: 'lime', dur: 2 },
  { b: b(8), type: 'servo', to: b(12) },
  { b: b(10), type: 'whoosh', size: 0.6 },
  { b: b(10, 2), type: 'voice', text: 'Reprint in progress.', voice: 'ai' },
  { b: b(12), type: 'impact', size: 0.7 },
  { b: b(12), type: 'riser', to: b(15, 3), size: 1 },
  { b: b(14), type: 'whoosh', size: 0.7 },
  { b: b(15, 3), type: 'silence', to: b(16) },
  { b: b(15, 3), type: 'voice', text: 'Run.', voice: 'whisper' },
  // --- drop 1
  { b: b(16), type: 'impact', size: 1.2 },
  { b: b(16), type: 'flash', color: 'white', dur: 1.5 },
  { b: b(18), type: 'whoosh', size: 0.8 },
  { b: b(20), type: 'impact', size: 0.6 },
  { b: b(22), type: 'whoosh', size: 0.8 },
  { b: b(23, 2), type: 'revcrash', to: b(24) },
  { b: b(24), type: 'impact', size: 1.0 },
  { b: b(24), type: 'flash', color: 'lime', dur: 1 },
  { b: b(26), type: 'whoosh', size: 0.8 },
  { b: b(28), type: 'impact', size: 0.7 },
  { b: b(29, 2), type: 'glitch', dur: 0.5 },
  { b: b(30), type: 'alarm', to: b(31) },
  { b: b(30), type: 'glitch', dur: 1 },
  { b: b(31), type: 'stutter', to: b(31, 2), slice: 0.25 },
  { b: b(31, 2), type: 'stutter', to: b(31, 3), slice: 0.125 },
  { b: b(31, 3), type: 'stutter', to: b(32), slice: 0.0625 },
  { b: b(31, 2), type: 'tapestop', to: b(32) },
  // --- break
  { b: b(32), type: 'flatline', dur: 6 },
  { b: b(32), type: 'flash', color: 'white', dur: 2 },
  { b: b(32, 2), type: 'voice', text: 'Shell. Terminated.', voice: 'ai' },
  { b: b(35), type: 'voice', text: 'The body is temporary.', voice: 'ai2' },
  { b: b(37, 2), type: 'voice', text: 'The run is not.', voice: 'ai2' },
  { b: b(38), type: 'revcrash', to: b(40) },
  { b: b(38), type: 'data', dur: 8 },
  // --- reprint
  { b: b(40), type: 'impact', size: 0.9 },
  { b: b(40), type: 'riser', to: b(43, 3), size: 1.2 },
  { b: b(40, 2), type: 'voice', text: 'Reprinting.', voice: 'ai' },
  { b: b(42), type: 'glitch', dur: 1 },
  { b: b(42, 2), type: 'voice', text: 'Welcome back, runner.', voice: 'ai' },
  { b: b(43), type: 'stutter', to: b(43, 2), slice: 0.125 },
  { b: b(43, 3), type: 'silence', to: b(44) },
  { b: b(43, 3), type: 'voice', text: 'Run.', voice: 'whisper' },
  // --- drop 2
  { b: b(44), type: 'impact', size: 1.4 },
  { b: b(44), type: 'hiss', dur: 2 },
  { b: b(46), type: 'roar', to: b(48) },
  { b: b(44), type: 'flash', color: 'white', dur: 1.5 },
  { b: b(46), type: 'whoosh', size: 1 },
  { b: b(48), type: 'impact', size: 0.8 },
  { b: b(50), type: 'whoosh', size: 0.9 },
  { b: b(51, 2), type: 'revcrash', to: b(52) },
  { b: b(52), type: 'impact', size: 1.3 },
  { b: b(52), type: 'flash', color: 'lime', dur: 1 },
  { b: b(54), type: 'whoosh', size: 0.9 },
  { b: b(55, 3), type: 'stutter', to: b(56), slice: 0.125 },
  { b: b(56), type: 'impact', size: 0.9 },
  { b: b(57, 2), type: 'glitch', dur: 0.5 },
  { b: b(58), type: 'riser', to: b(59, 3), size: 1.3 },
  { b: b(59), type: 'stutter', to: b(59, 2), slice: 0.125 },
  { b: b(59, 2), type: 'stutter', to: b(59, 3), slice: 0.0625 },
  { b: b(59, 3), type: 'silence', to: b(60) },
  // --- outro
  { b: b(60), type: 'impact', size: 1.6 },
  { b: b(60), type: 'sparkle', dur: 2.5 },
  { b: b(60), type: 'flash', color: 'white', dur: 2 },
  { b: b(61), type: 'voice', text: 'マラソン', voice: 'ja' },
  { b: b(63), type: 'glitch', dur: 0.5 },
  { b: b(63, 2), type: 'static', dur: 0.5 },
  { b: b(64), type: 'impact', size: 0.7 },
];

// Time remap for stutter events: returns the beat that should be displayed/played at beat x.
export function remapBeat(x) {
  for (const e of EVENTS) {
    if (e.type === 'stutter' && x >= e.b && x < e.to) return e.b + ((x - e.b) % e.slice);
  }
  return x;
}
// Envelope helpers for visuals
export function kickTimes(bar) {
  const d = drumBar(bar); const out = [];
  for (let i = 0; i < 16; i++) if (d.kick[i] !== '.') out.push(bar * 4 + i / 4);
  return out;
}
const _kicks = []; for (let i = 0; i < BARS; i++) _kicks.push(...kickTimes(i).filter(k => !EVENTS.some(e => e.type === 'silence' && k >= e.b && k < e.to)));
export const KICKS = _kicks;
const _snares = []; for (let i = 0; i < BARS; i++) { const d = drumBar(i); for (let s = 0; s < 16; s++) if (d.clap[s] !== '.' || d.snare[s] === 'x') _snares.push(i * 4 + s / 4); }
export const SNARES = _snares;
// exponential decay envelope from the most recent trigger in list (beats)
export function env(list, beat, decayBeats = 0.25) {
  let last = -1e9;
  for (let i = 0; i < list.length; i++) { if (list[i] <= beat) last = list[i]; else break; }
  const d = beat - last; return d < 0 ? 0 : Math.exp(-d / decayBeats);
}
export function eventsIn(type, beat) { return EVENTS.filter(e => e.type === type && beat >= e.b && beat < e.b + (e.dur ?? ((e.to ?? e.b) - e.b))); }
