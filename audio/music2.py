"""MARATHON // BOOT SEQUENCE — soundtrack v2 (144 BPM glitch-industrial, E minor)."""
import json, os, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from pedalboard import Pedalboard, Chorus, Delay, Compressor, Distortion, Phaser, Bitcrush, PitchShift, HighpassFilter, LowpassFilter, Gain
from dsp import *

HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, 'score2.json')))
BPM = S['bpm']; SPB = 60 / BPM; BAR = SPB * 4
N = int(S['total'] * SR)
def bs(b): return int(round(b * SPB * SR))
def sec_of(bar):
    for s in S['sections']:
        if s['from'] <= bar < s['to']: return s['name']
    return 'online'
EV = S['events']
SIL = [(e['b'], e['to']) for e in EV if e['type'] == 'silence']
def silenced(b): return any(a <= b < c for a, c in SIL)
f64 = lambda a: np.ascontiguousarray(a, dtype=np.float64)
T = lambda n: np.arange(n) / SR
rng = np.random.default_rng(72)
st = {k: np.zeros((N, 2)) for k in ['kick', 'drums', 'tick', 'bass', 'pad', 'arp', 'lead', 'fx', 'impact', 'voice']}
def crush(x, bits=6):
    q = 2 ** bits; return np.round(x * q) / q

# ------------------------------------------------------------ drums
def kick_s(length=0.3):
    n = int(length * SR); t = T(n)
    body = sine(f64(52 + 220 * np.exp(-t / 0.016) + 20 * np.exp(-t / 0.08)))
    amp = np.exp(-t / 0.15) * (1 - np.exp(-t / 0.0006)) * np.clip((length - t) / 0.04, 0, 1)
    click = hp(noise(n, 3), 2500) * np.exp(-t / 0.003) * 0.6
    return lp(np.tanh((body * amp + click) * 2.8) * 0.95, 10000)
def snare_s():
    n = int(0.35 * SR); t = T(n)
    tone = sine(f64(np.full(n, 210.0) + 60 * np.exp(-t / 0.01))) * np.exp(-t / 0.05)
    nz = bp(noise(n, 8), 3500, 0.6) * np.exp(-t / 0.09) * 1.5
    x = np.tanh((tone + nz) * 1.8)
    gate = np.where(t < 0.12, 1.0, np.exp(-(t - 0.12) / 0.01))
    ir = make_ir(0.5, seed=4, damp_start=8000, damp_end=3000, width=0.8)
    y = np.stack([x, x], 1); y = y + convolve_st(y, ir, 0.6)
    return crush(y * gate[:, None], 7) * 0.7
def hat_s(opn=False):
    n = int((0.25 if opn else 0.05) * SR); t = T(n)
    x = np.zeros(n)
    for f in [317, 453, 612, 777, 921, 1231]: x += square(f64(np.full(n, f * 2.1)), f64(np.full(n, 0.5)))
    x = hp(x, 7500) * np.exp(-t / (0.08 if opn else 0.012))
    return crush(x * 0.3, 5)
def tick_s(seed):
    r = np.random.default_rng(seed); n = int(r.uniform(0.004, 0.02) * SR); t = T(n)
    kind = r.integers(0, 3)
    if kind == 0: x = sine(f64(np.full(n, r.choice([2400.0, 3600.0, 4800.0, 6200.0])))) * np.exp(-t / 0.004)
    elif kind == 1: x = crush(noise(n, seed) * np.exp(-t / 0.003), 3)
    else: x = square(f64(np.full(n, r.uniform(800, 5000))), f64(np.full(n, 0.2))) * np.exp(-t / 0.006) * 0.5
    return x * 0.5, r.uniform(-0.9, 0.9)
KICK = kick_s(); SNR = snare_s(); HC = hat_s(); HO = hat_s(True)
kicks = []
for bar in range(S['bars']):
    d = S['drums'][bar]
    for i in range(16):
        beat = bar * 4 + i / 4
        if silenced(beat): continue
        s0 = bs(beat)
        if d['kick'][i] != '.':
            k = KICK if d['kickLP'] == 0 else lp(KICK, 200 + (1 - d['kickLP']) * 2500)
            add(st['kick'], k, s0); kicks.append(beat)
        if d['snare'][i] != '.':
            roll = d['snare'].count('x') > 6
            v = (0.35 + 0.65 * i / 15) if roll else (1 if d['snare'][i] == 'x' else 0.35)
            add(st['drums'], SNR * v * 0.8, s0)
        if d['hat'][i] != '.': add(st['drums'], pan(HC * (1 if d['hat'][i] == 'x' else 0.45), 0.3 if i % 2 else -0.2), s0)
        if d['ohat'][i] != '.': add(st['drums'], pan(HO * 0.6, -0.3), s0)
        if d['tick'][i] != '.':
            x, p = tick_s(bar * 16 + i); add(st['tick'], pan(x, p), s0)
            if rng.random() < 0.3: x2, p2 = tick_s(bar * 16 + i + 999); add(st['tick'], pan(x2, p2), s0 + int(SPB / 8 * SR))
kicks = np.array(kicks)
def duck(depth=0.8, rel=0.15):
    e = np.ones(N); L = int(rel * 5 * SR); t = T(L)
    sh = 1 - depth * np.minimum(1, t / 0.006) * np.exp(-t / rel)
    for kb in kicks:
        a = bs(kb); b = min(N, a + L); e[a:b] = np.minimum(e[a:b], sh[: b - a])
    return e
DK = duck(); DK2 = duck(0.45, 0.2)

# ------------------------------------------------------------ bass (distorted 808 with glides)
E1 = 28  # MIDI E1 = 41.2 Hz
BASS_SEQ = {  # per bar pairs: (semitone offsets on quarter grid)
    'sync': [0, 0, 3, 0, 0, 0, -2, 0], 'psyche': [0, 3, 0, 5, 0, 3, 7, 5], 'approach': [0, 0, 0, 0, -4, -4, -2, -2], 'drop': [0, 0, 12, 0, 0, 3, 0, -2],
}
def render_bass():
    freq = np.full(N, float(mtof(E1))); amp = np.zeros(N)
    for bar in range(S['bars']):
        sec = sec_of(bar)
        if sec not in BASS_SEQ: continue
        seq = BASS_SEQ[sec]
        for q in range(4):
            beat = bar * 4 + q
            if silenced(beat): continue
            note = E1 + 12 + seq[(bar % 2) * 4 + q]
            a, b = bs(beat), bs(beat + 1); n = b - a
            prev = freq[a - 1] if a > 0 else float(mtof(note))
            f = float(mtof(note)); g = np.minimum(1, T(n) / 0.04)
            freq[a:b] = prev * (f / prev) ** g
            env = np.exp(-T(n) / (0.35 if sec != 'approach' else 0.9)) * np.minimum(1, T(n) / 0.003)
            amp[a:b] = np.maximum(amp[a:b], env)
    x = sine(f64(freq)) + 0.3 * sine(f64(freq * 2))
    x = np.tanh(x * amp * 3.2) * 0.8
    x = lp(x, 900)
    return np.stack([x, x], 1)
st['bass'] = render_bass() * DK[:, None]

# ------------------------------------------------------------ pads & drones
def saws(notes, dur, cut, det=14, a=0.5, r=1.5, seed=0):
    n = int((dur + r) * SR); t = T(n); out = np.zeros((n, 2)); rr = np.random.default_rng(seed)
    for ni, m in enumerate(notes):
        for v in range(5):
            c = (v - 2) / 2; out += pan(saw(f64(np.full(n, float(mtof(m)) * 2 ** (c * det / 1200))), rr.random()), c * 0.8)
    for ch in range(2): out[:, ch] = svf(f64(out[:, ch]), f64(np.full(n, cut)), 0.9, 0)
    return out * env_adsr(n, a, 1, 0.9, r, dur)[:, None] / (len(notes) * 5) * 2
def render_pads():
    out = np.zeros((N, 2))
    segs = [(0, 32, [40, 47, 52, 55], 500, 0.4), (80, 32, [40, 47, 55, 59, 62], 1400, 0.3), (112, 48, [40, 47, 52, 54, 59], 1800, 0.45), (160, 32, [40, 52, 55, 59], 1300, 0.25), (232, 20, [28, 40, 47, 52, 55, 59, 66], 2600, 0.8)]
    for i, (b0, db, notes, cut, g) in enumerate(segs): add(out, saws(notes, db * SPB, cut, seed=i, a=1.0 if i < 4 else 0.01, r=3.5) * g, bs(b0))
    # recover drone: low beating tone bars 48-56
    a, b = bs(192), bs(224); n = b - a; t = T(n)
    dr = sine(f64(np.full(n, 41.2))) * 0.6 + sine(f64(np.full(n, 41.9))) * 0.5 + saw(f64(np.full(n, 82.4))) * 0.15
    dr = lp(dr, f64(300 + 600 * (t / (n / SR)) ** 2)) * np.minimum(1, t / 0.5) * np.clip((n / SR - t) / 0.2, 0, 1)
    out[a:b] += np.stack([dr, np.roll(dr, 200)], 1) * 0.55
    ir = make_ir(4.0, seed=12, damp_start=6000, damp_end=800, width=1.2)
    return out + convolve_st(out, ir, 0.5)
st['pad'] = render_pads() * DK2[:, None]

# ------------------------------------------------------------ arp (bitcrushed square 16ths) & lead
PENT = [64, 67, 69, 71, 74, 76, 79]
def render_arp():
    out = np.zeros((N, 2))
    for bar in range(20, 48):
        sec = sec_of(bar)
        if sec == 'approach' and bar < 34: continue
        for i in range(16):
            beat = bar * 4 + i / 4
            if silenced(beat): continue
            m = PENT[(i * 3 + bar) % len(PENT)] + (12 if i % 8 == 7 else 0)
            n = int(SPB / 4 * SR * 0.8); t = T(n)
            x = square(f64(np.full(n, float(mtof(m)))), f64(np.full(n, 0.3))) * np.exp(-t / 0.05)
            x = crush(lp(x, 4000) * 0.12, 6)
            add(out, pan(x, np.sin(beat * 2.1) * 0.7), bs(beat))
    return out + convolve_st(out, make_ir(1.8, seed=22), 0.3)
def render_lead():
    out = np.zeros((N, 2))
    mel = [(0, 76, 3), (3, 74, 1), (4, 71, 4), (8, 69, 2), (10, 71, 2), (12, 67, 4), (16, 76, 3), (19, 79, 1), (20, 78, 4), (24, 74, 2), (26, 71, 2), (28, 76, 8)]
    for bb, m, d in mel:
        beat = 112 + bb; n = int((d * SPB + 0.6) * SR); t = T(n)
        vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.4)
        x = saw(f64(float(mtof(m)) * vib)) * 0.5 + saw(f64(float(mtof(m)) * 1.006 * vib)) * 0.5
        x = svf(f64(x), f64(1200 + 2500 * np.exp(-t / 0.4)), 1.2, 0) * env_adsr(n, 0.03, 0.4, 0.7, 0.5, d * SPB)
        add(out, pan(x * 0.22, 0), bs(beat))
    b = Pedalboard([Delay(delay_seconds=SPB * 0.75, feedback=0.4, mix=0.3), Chorus(rate_hz=0.4, depth=0.3, mix=0.3)])
    out = b(out.T.astype(np.float32), SR).T.astype(np.float64)
    return out + convolve_st(out, make_ir(3.5, seed=33), 0.4)
st['arp'] = render_arp() * DK2[:, None]
st['lead'] = render_lead()

# ------------------------------------------------------------ fx
def impact(size):
    L = 1.5 + size; n = int(L * SR); t = T(n)
    boom = sine(f64(30 + 90 * np.exp(-t / 0.1))) * np.exp(-t / (0.4 + 0.4 * size))
    crash = crush(lp(noise(n, 50), 6000) * np.exp(-t / (0.3 + 0.4 * size)), 5)
    x = np.tanh(boom * 1.8) + crash * 0.3 * size + hp(noise(n, 51), 300) * np.exp(-t / 0.015) * 0.5
    return np.stack([x, np.roll(x, 40)], 1) * min(1, 0.45 + 0.35 * size)
def riser(dur, size):
    n = int(dur * SR); t = T(n); p = t / dur
    fc = f64(250 * 45 ** (p ** 1.5)); x = svf(f64(noise(n, 60)), fc, 3, 1) * 1.4
    tone = crush(square(f64(90 * 2 ** (4 * p ** 2)), f64(np.full(n, 0.5))) * 0.1, 4)
    y = (x + tone) * p ** 2.2 * size
    return np.stack([y, np.roll(y, 300)], 1) * 0.5
def whoosh(size, seed):
    d = 0.6 + 0.3 * size; n = int(d * SR); t = T(n); p = t / d
    x = svf(f64(noise(n, 70 + seed)), f64(400 + 6000 * np.sin(np.pi * p) ** 2), 1.2, 1) * np.sin(np.pi * p) ** 2 * 1.5
    return pan(x, np.sin(np.pi * p) * 0.8 - 0.4) * size * 0.7
def static(dur, seed):
    n = int(dur * SR); t = T(n); r = np.random.default_rng(seed)
    x = crush(bp(noise(n, 80 + seed), 2500, 0.7) * (0.4 + 0.6 * (r.random(n // 800 + 1).repeat(800)[:n] > 0.4)), 4)
    return pan(x * np.clip((dur - t) / 0.05, 0, 1) * 0.3, 0)
def glitch(dur, seed):
    n = int(dur * SR); out = np.zeros((n, 2)); r = np.random.default_rng(90 + seed); p0 = 0
    while p0 < n:
        L = min(n - p0, int(SR * r.choice([SPB / 8, SPB / 16, SPB / 4]))); t = T(L)
        k = r.integers(0, 3)
        x = square(f64(np.full(L, r.choice([700.0, 1400.0, 2800.0, 4200.0]))), f64(np.full(L, 0.5))) * 0.2 if k == 0 else crush(noise(L, p0) * 0.5, 2) if k == 1 else sine(f64(np.full(L, r.uniform(80, 3000)))) * 0.4
        out[p0:p0 + L] += pan(x * (r.random() > 0.2), r.uniform(-1, 1)); p0 += L
    return out * 0.45
def alarm(dur):
    n = int(dur * SR); t = T(n)
    f = np.where((t / (SPB / 2)).astype(int) % 2 == 0, 988.0, 740.0)
    x = bp(square(f64(f), f64(np.full(n, 0.5))) * 0.25, 1400, 1.2) * 1.4
    return pan(x * np.clip((dur - t) / 0.02, 0, 1), 0) * 0.5
def beep(n_):
    L = int(0.22 * SR); t = T(L); f = 1760.0 if n_ == 1 else 880.0
    x = sine(f64(np.full(L, f))) * np.minimum(1, t / 0.002) * np.clip((0.2 - t) / 0.01, 0, 1)
    return pan(x * 0.35, 0)
def data(dur):
    n = int(dur * SR); out = np.zeros((n, 2)); r = np.random.default_rng(95); step = int(SR * SPB / 8)
    for s0 in range(0, n - step, step):
        if r.random() < 0.4:
            x = square(f64(np.full(step, float(r.choice([1200, 1800, 2400, 3000])))), f64(np.full(step, 0.25))) * np.exp(-T(step) / 0.01) * 0.06
            out[s0:s0 + step] += pan(x, r.uniform(-0.8, 0.8))
    return out
fx = np.zeros((N, 2)); imp = np.zeros((N, 2))
for k, e in enumerate(EV):
    ty, b0 = e['type'], e['b']; s0 = bs(b0)
    if ty == 'impact': add(imp, impact(e.get('size', 1)), s0)
    elif ty == 'riser': add(fx, riser((e['to'] - b0) * SPB, e.get('size', 1)), s0)
    elif ty == 'whoosh': add(fx, whoosh(e.get('size', 1), k), s0 - int(0.35 * SR))
    elif ty == 'static': add(fx, static(e['dur'] * SPB, k), s0)
    elif ty == 'glitch': add(fx, glitch(e['dur'] * SPB, k), s0)
    elif ty == 'alarm': add(fx, alarm((e['to'] - b0) * SPB), s0)
    elif ty == 'count': add(fx, beep(e['n']), s0)
    elif ty == 'data': add(fx, data(e['dur'] * SPB), s0)
# shot-change blips (every 2 bars, a short digital chirp)
for bar in range(0, 56, 2):
    L = int(0.08 * SR); t = T(L); x = sine(f64(3000 * 2 ** (-t / 0.05))) * np.exp(-t / 0.02) * 0.15
    if not silenced(bar * 4): add(fx, pan(x, 0.2), bs(bar * 4))
st['fx'] = fx + convolve_st(fx, make_ir(2.0, seed=41), 0.25)
st['impact'] = imp + convolve_st(imp, make_ir(2.8, seed=42, damp_start=5000, damp_end=700), 0.35)

# ------------------------------------------------------------ voice (system)
VD = os.path.join(HERE, 'voice2'); os.makedirs(VD, exist_ok=True)
for k, e in enumerate(EV):
    if e['type'] != 'voice': continue
    p = os.path.join(VD, f'v{k}.aiff')
    if not os.path.exists(p): subprocess.run(['say', '-v', 'Daniel', '-r', '165', '-o', p, e['text']], check=True)
    x, sr = sf.read(p); x = x.mean(1) if x.ndim > 1 else x; x = resample_poly(x, SR, sr)
    y = Pedalboard([PitchShift(semitones=-2), HighpassFilter(250), LowpassFilter(5500), Bitcrush(bit_depth=9), Distortion(drive_db=5)])(x.astype(np.float32)[None, :], SR)[0].astype(np.float64)
    y = y * (0.6 + 0.4 * np.sin(2 * np.pi * 70 * T(len(y))))
    y2 = Pedalboard([Chorus(rate_hz=1.5, depth=0.3, mix=0.4), Delay(delay_seconds=SPB * 0.5, feedback=0.3, mix=0.25)])(np.stack([y, y]).astype(np.float32), SR).T.astype(np.float64)
    y2 = y2 / (np.abs(y2).max() + 1e-9) * 0.5
    add(st['voice'], y2, bs(e['b']))
st['voice'] = st['voice'] + convolve_st(st['voice'], make_ir(2.0, seed=77), 0.25)

# ------------------------------------------------------------ mix
G = {'kick': 0.75, 'drums': 0.85, 'tick': 3.5, 'bass': 0.45, 'pad': 0.45, 'arp': 2.2, 'lead': 2.5, 'fx': 0.9, 'impact': 0.9, 'voice': 1.6}
for k in ('tick', 'fx', 'drums'):
    st[k] = np.stack([lp(st[k][:, c], 11000, 0.6) for c in range(2)], 1)
music = sum(st[k] * G[k] for k in st if k != 'voice')
for e in EV:
    if e['type'] == 'stutter':
        a, b = bs(e['b']), bs(e['to']); L = bs(e['slice']); seg = music[a:a + L].copy()
        f = min(64, L // 4); w = np.ones(L); w[:f] = np.linspace(0, 1, f); w[-f:] = np.linspace(1, 0, f); seg *= w[:, None]
        for s0 in range(a, b, L): e2 = min(b, s0 + L); music[s0:e2] = seg[: e2 - s0]
for a, b in SIL:
    s0, s1 = bs(a), bs(b); music[s0 + 240:s1] = 0; music[s0:s0 + 240] *= np.linspace(1, 0, 240)[:, None]
SG = {'boot': 0.8, 'sync': 1.0, 'psyche': 1.0, 'approach': 0.95, 'drop': 1.0, 'recover': 0.7, 'online': 1.0}
sg = np.ones(N)
for s in S['sections']: sg[bs(s['from'] * 4):bs(s['to'] * 4)] = SG[s['name']]
from scipy.ndimage import uniform_filter1d
music *= uniform_filter1d(sg, int(0.08 * SR))[:, None]
mix = music + st['voice'] * G['voice']
t0 = int((S['bars'] * BAR + 2.0) * SR)
if t0 < N: mix[t0:] *= np.linspace(1, 0, N - t0)[:, None]
out = Pedalboard([HighpassFilter(28), LowpassFilter(17000), Compressor(threshold_db=-16, ratio=2.2, attack_ms=10, release_ms=130)])(mix.T.astype(np.float32), SR).T.astype(np.float64)
out = np.tanh(out * 1.1) / 1.1
import pyloudnorm as pyln
meter = pyln.Meter(SR); lufs = meter.integrated_loudness(out); target = -11.0; corr = 0
for it in range(3):
    tr, la = limit(out * db(target - lufs + corr), -1.3, 3.0, 90.0)
    tr = np.concatenate([tr[la:], np.zeros((la, 2))]); corr += target - meter.integrated_loudness(tr)
out = tr
pk = np.abs(resample_poly(out, 4, 1, axis=0)).max()
if pk > db(-1.0): out *= db(-1.0) / pk
print('LUFS', round(meter.integrated_loudness(out), 2), 'peak', round(20 * np.log10(np.abs(out).max()), 2))
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'soundtrack2.wav'), out.astype(np.float32), SR, subtype='PCM_24')
for k, v in st.items(): print(f'{k:7s} rms {20 * np.log10(np.sqrt((v ** 2).mean()) * G[k] + 1e-9):6.1f}')
