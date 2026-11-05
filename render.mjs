// Frame-accurate renderer: drives the WebGL page in headless Chrome, streams raw RGBA frames to ffmpeg.
// usage:
//   node render.mjs --out out/test.mp4 --from 0 --to 300 [--scale 1] [--crf 12]
//   node render.mjs --stills 100,250,400 --outdir out/stills [--scale 0.5]
import http from 'http';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { spawn, execSync } from 'child_process';
import puppeteer from 'puppeteer-core';
import { WebSocketServer } from 'ws';

import { fileURLToPath } from 'url';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => {
  if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return a;
}, []));
const FPS = 30;
const scale = parseFloat(args.scale || 1);
const W = Math.round(1920 * scale), H = Math.round(1080 * scale);
const FFMPEG = execSync(`python3 -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"`).toString().trim();
const PORT = 8123 + Math.floor(Math.random() * 500), WSPORT = PORT + 1000;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.hdr': 'application/octet-stream', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(p).pipe(res);
}).listen(PORT);

let pending = null;
const wss = new WebSocketServer({ port: WSPORT, maxPayload: 1 << 30 });
wss.on('connection', ws => ws.on('message', (data) => { if (pending) { const r = pending; pending = null; r(data); } }));

function crc32(buf) { let c, crc = 0xffffffff; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xffffffff) >>> 0; }
function png(rgba, w, h) { // rgba is bottom-up (readPixels)
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { const sy = h - 1 - y; raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const s = (sy * w + x) * 4, d = y * (w * 3 + 1) + 1 + x * 3; raw[d] = rgba[s]; raw[d + 1] = rgba[s + 1]; raw[d + 2] = rgba[s + 2]; } }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 3 })), chunk('IEND', Buffer.alloc(0))]);
}

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: args.show ? false : true,
  protocolTimeout: 0,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--force-color-profile=srgb', `--window-size=${Math.min(W, 1920)},${Math.min(H, 1080)}`],
});
const page = await browser.newPage();
page.on('console', m => { const t = m.text(); if (!t.includes('THREE.') || args.verbose || t.includes('Error')) console.log('[page]', t.slice(0, args.verbose ? 100000 : 1500)); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.setViewport({ width: Math.min(W, 1920), height: Math.min(H, 1080) });
await page.goto(`http://localhost:${PORT}/${args.app || 'web'}/index.html?scale=${scale}&ws=${WSPORT}`);
await page.waitForFunction('window.READY === true', { timeout: 180000 });
console.log('renderer:', await page.evaluate('window.GPU_INFO'));

async function frame(f) {
  const p = new Promise(r => (pending = r));
  await page.evaluate(f => window.renderAndSend(f), f);
  return p;
}

const t0 = Date.now();
if (args.stills) {
  const list = String(args.stills).split(',').map(Number);
  const outdir = path.resolve(args.outdir || 'out/stills');
  fs.mkdirSync(outdir, { recursive: true });
  for (const f of list) {
    if (args.warm) for (let k = Math.max(0, f - parseInt(args.warm)); k < f; k++) await page.evaluate(k => window.renderOnly(k), k);
    const buf = await frame(f);
    fs.writeFileSync(path.join(outdir, `f${String(f).padStart(5, '0')}.png`), png(buf, W, H));
    process.stdout.write(`still ${f}\n`);
  }
} else {
  const from = parseInt(args.from || 0), to = parseInt(args.to || from + 90);
  const out = path.resolve(args.out || 'out/test.mp4');
  const crf = args.crf || '12';
  const enc = args.prores
    ? ['-c:v', 'prores_videotoolbox', '-profile:v', 'hq', '-pix_fmt', 'p210le']
    : ['-c:v', 'libx264', '-preset', args.preset || 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-tune', 'grain', '-x264-params', 'aq-mode=3', '-movflags', '+faststart'];
  const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-vf', 'vflip', ...enc, '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  // warm-up frames for feedback effects
  for (let k = Math.max(0, from - 8); k < from; k++) await page.evaluate(k => window.renderOnly(k), k);
  for (let f = from; f < to; f++) {
    const buf = await frame(f);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - from) % 30 === 0) { const el = (Date.now() - t0) / 1000; process.stdout.write(`frame ${f}/${to}  ${((f - from + 1) / el).toFixed(2)} fps\n`); }
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  console.log('wrote', out);
}
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
await browser.close();
server.close(); wss.close();
process.exit(0);
