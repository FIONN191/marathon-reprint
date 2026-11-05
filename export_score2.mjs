import fs from 'fs';
const S = await import('./web2/score.js');
const bars = []; for (let i = 0; i < S.BARS; i++) bars.push(S.drumBar(i));
fs.writeFileSync('audio/score2.json', JSON.stringify({ bpm: S.BPM, bars: S.BARS, tail: S.TAIL, total: S.TOTAL_SEC, sections: S.SECTIONS, drums: bars, events: S.EVENTS }, null, 1));
console.log('exported', S.EVENTS.length, 'events,', S.TOTAL_SEC.toFixed(2), 's,', S.TOTAL_FRAMES, 'frames');
