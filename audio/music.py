"""MARATHON // RE:PRINT — original soundtrack, fully synthesized.
150 BPM, D minor/phrygian. Hard techno drop -> ambient break -> breakbeat/reese drop.
Reads score.json (shared with the visuals) for drum grids and cue events.
"""
import json, os, subprocess, sys
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from pedalboard import Pedalboard, Reverb, Chorus, Delay, Compressor, Limiter, Distortion, Phaser, Bitcrush, PitchShift, HighpassFilter, LowpassFilter, Gain
from dsp import *

HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, 'score.json')))
BPM = S['bpm']; SPB = 60 / BPM; BAR = SPB * 4
N = int(S['total'] * SR)
def bs(b): return int(round(b * SPB * SR))
def sec_of(bar):
    for s in S['sections']:
        if s['from'] <= bar < s['to']: return s['name']
    return 'outro'
EV = S['events']
SILENCES = [(e['b'], e['to']) for e in EV if e['type'] == 'silence']
def silenced(beat): return any(a <= beat < b for a, b in SILENCES)

stems = {k: np.zeros((N, 2)) for k in ['kick', 'drums', 'bass', 'acid', 'reese', 'pad', 'stab', 'arp', 'lead', 'fx', 'voice', 'impact']}
rng = np.random.default_rng(2893)
f64 = lambda a: np.ascontiguousarray(a, dtype=np.float64)
T = lambda n: np.arange(n) / SR

# =============================================================== DRUM SOUNDS
def kick_sound(length=0.40, punch=1.0):
    n = int(length * SR); t = T(n)
    f = 45 + 200 * np.exp(-t / 0.021) + 34 * np.exp(-t / 0.10)
    body = sine(f64(f))
    amp = np.exp(-t / 0.19) * (1 - np.exp(-t / 0.0007)) * np.clip((length - t) / 0.06, 0, 1)
    click = hp(noise(n, 1), 3000) * np.exp(-t / 0.0035) * 0.55 * punch
    x = np.tanh((body * amp + click) * 2.1) * 0.95
    return lp(x, 11000)

def clap_sound():
    n = int(0.55 * SR); t = T(n); nz = noise(n, 5); env = np.zeros(n)
    for k, off in enumerate([0, 0.010, 0.021, 0.030]):
        tt = t - off; m = tt >= 0
        env[m] += np.exp(-tt[m] / (0.0055 if k < 3 else 0.17)) * (0.8 if k < 3 else 1)
    x = bp(nz * env, 1250, 1.3) * 2.6 + bp(nz * env, 3800, 0.9) * 0.7
    return np.tanh(x * 1.4)

def snare_sound(pitch=1.0):
    n = int(0.28 * SR); t = T(n)
    tone = sine(f64(np.full(n, 190 * pitch) + 40 * np.exp(-t / 0.01))) * np.exp(-t / 0.055) + sine(f64(np.full(n, 335 * pitch))) * np.exp(-t / 0.035) * 0.5
    nz = hp(noise(n, 9), 1800) * np.exp(-t / 0.11)
    return np.tanh((tone * 0.9 + nz * 1.3) * 1.6) * 0.8

def hat_sound(opn=False):
    n = int((0.38 if opn else 0.08) * SR); t = T(n)
    x = np.zeros(n)
    for f in [205.3, 304.4, 369.6, 522.7, 540.0, 800.0]:
        x += square(f64(np.full(n, f * 1.93)), f64(np.full(n, 0.5)))
    x = hp(bp(x, 9800, 0.9), 7200)
    x += hp(noise(n, 11), 9000) * 0.6
    return x * np.exp(-t / (0.13 if opn else 0.02)) * 0.5

def rim_sound():
    n = int(0.07 * SR); t = T(n)
    return (sine(f64(np.full(n, 1720.))) * np.exp(-t / 0.007) + sine(f64(np.full(n, 830.))) * np.exp(-t / 0.013) * 0.7 + hp(noise(n, 3), 3000) * np.exp(-t / 0.0025)) * 0.5

def heart_sound():
    n = int(0.4 * SR); t = T(n)
    x = sine(f64(36 + 34 * np.exp(-t / 0.045))) * np.exp(-t / 0.13) * (1 - np.exp(-t / 0.003))
    return np.tanh(x * 1.8) * 0.9

KICK = kick_sound(); CLAP = clap_sound(); HATC = hat_sound(False); HATO = hat_sound(True); RIM = rim_sound(); HEART = heart_sound()
SNARES = [snare_sound(0.9 + 0.5 * k / 15) for k in range(16)]

kick_times = []
for bar in range(S['bars']):
    d = S['drums'][bar]; sec = sec_of(bar)
    for i in range(16):
        beat = bar * 4 + i / 4
        if silenced(beat): continue
        swing = (0.035 if (sec == 'drop2' and i % 2 == 1) else 0)
        st = bs(beat + swing)
        ch = d['kick'][i]
        if ch != '.':
            k = KICK * (1.0 if ch in 'xX' else 0.6)
            if d['kickLP'] > 0:
                k = lp(k, 180 + (1 - d['kickLP']) * 3000)
            add(stems['kick'], k, st); kick_times.append(beat)
        ch = d['clap'][i]
        if ch != '.':
            add(stems['drums'], pan(CLAP * 0.55, 0.0), st)
        ch = d['snare'][i]
        if ch != '.':
            # roll dynamics: louder & higher later in the bar during rolls
            ramp = (i / 15)
            roll = d['snare'].count('x') > 6
            vel = (0.35 + 0.65 * ramp) if roll else (1.0 if ch == 'x' else 0.35)
            sn = SNARES[i if roll else 3] * vel * 0.6
            add(stems['drums'], pan(sn, (-0.15 if i % 2 else 0.15) if roll else 0), st)
        ch = d['hat'][i]
        if ch != '.':
            vel = 1.0 if ch == 'x' else 0.45
            add(stems['drums'], pan(HATC * vel * 0.32, 0.25 if i % 2 else -0.1), st)
        ch = d['ohat'][i]
        if ch != '.':
            add(stems['drums'], pan(HATO * 0.26, -0.2), st)
        ch = d['rim'][i]
        if ch != '.':
            add(stems['drums'], pan(RIM * 0.35, 0.5 if (i // 3) % 2 else -0.5), st)
        ch = d['heart'][i]
        if ch != '.':
            add(stems['kick'], HEART * (0.75 if ch == 'x' else 0.45), st)
kick_times = np.array(sorted(set(kick_times)))


# industrial FM "clank" percussion for groove in drops
def clank(ratio=1.41, f=420, dec=0.07, seed=0):
    n = int(0.25 * SR); t = T(n)
    mod = sine(f64(np.full(n, f * ratio))) * 6 * np.exp(-t / 0.02) * f
    x = sine(f64(np.full(n, f) + mod)) * np.exp(-t / dec) * np.minimum(1, t / 0.001)
    return bp(x, 2000, 0.7) * 1.3
CLANKS = [clank(1.41, 420, 0.06), clank(2.73, 610, 0.05), clank(1.13, 300, 0.09)]
for bar in range(S['bars']):
    sec = sec_of(bar)
    if sec not in ('drop1', 'drop2'): continue
    pat = [3, 7, 11, 14] if sec == 'drop1' else [2, 6, 9, 13, 15]
    for j, i in enumerate(pat):
        beat = bar * 4 + i / 4
        if silenced(beat) or bar in (31, 59): continue
        add(stems['drums'], pan(CLANKS[(j + bar) % 3] * (0.28 if j % 2 else 0.2), [-0.6, 0.5, -0.3, 0.7, 0.1][j]), bs(beat))

# sidechain envelope (1 = no duck)
def duck_env(depth=0.8, release=0.16, attack=0.007):
    e = np.ones(N)
    L = int((release * 4) * SR); t = T(L)
    shape = 1 - depth * np.where(t < attack, t / attack, 1) * np.exp(-np.maximum(t - attack, 0) / release)
    shape = np.minimum(shape, 1)
    for kb in kick_times:
        s = bs(kb); e2 = min(N, s + L)
        e[s:e2] = np.minimum(e[s:e2], shape[: e2 - s])
    return e
DUCK = duck_env(); DUCK_SOFT = duck_env(0.5, 0.2)

# hard-techno rumble in drop1: reverb of kick, lowpassed & saturated, ducked
IR_SHORT = make_ir(1.4, seed=3, damp_start=2000, damp_end=300, width=0.3)
rum = convolve_st(stems['kick'], IR_SHORT, 1.0)
rum = np.stack([np.tanh(lp(rum[:, c], 170) * 5) for c in range(2)], 1) * 0.16
mask = np.zeros(N); mask[bs(64):bs(124)] = 1; mask[bs(176):bs(240)] = 0.7
rum *= (mask * DUCK ** 2)[:, None]
stems['kick'] += rum

# =============================================================== HARMONY
D2 = 38
PROG = {  # bar -> (root midi, chord tones midi)
}
def chord(name):
    return {
        'Dm':   [50, 53, 57, 62, 64],  # D3 F3 A3 D4 E4 (add9)
        'Bb':   [46, 53, 57, 62, 65],  # Bb2 F3 A3 D4 F4 (maj7-ish)
        'Gm':   [43, 50, 55, 58, 62],  # G2 D3 G3 Bb3 D4
        'A':    [45, 52, 57, 61, 64],  # A2 E3 A3 C#4 E4
        'Asus': [45, 52, 57, 62, 64],
        'C':    [48, 55, 60, 64, 67],
        'Dm_lo': [38, 45, 50, 53, 57],
    }[name]
def bar_chord(bar):
    s = sec_of(bar)
    if s == 'intro': return 'Dm'
    if s == 'print': return ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'Asus', 'A'][bar - 8]
    if s == 'drop1': return ['Dm', 'Dm', 'Bb', 'C'][(bar // 2) % 4] if False else ['Dm', 'Dm', 'Bb', 'C'][((bar - 16) // 2) % 4]
    if s == 'break': return ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'Asus', 'A'][bar - 32]
    if s == 'reprint': return ['Dm', 'Bb', 'Gm', 'A'][bar - 40]
    if s == 'drop2': return ['Dm', 'Dm', 'Bb', 'C'][(bar - 44) % 4]
    return 'Dm'
ROOT = {'Dm': 38, 'Bb': 34, 'Gm': 43, 'A': 45, 'Asus': 45, 'C': 36}

# =============================================================== ACID 303
# step: (semitone offset from D2 or None for rest, accent, slide)
PAT_A = [(0, 1, 0), (0, 0, 0), (12, 0, 1), (0, 0, 0), (None, 0, 0), (3, 0, 0), (0, 1, 0), (1, 0, 0),
         (0, 0, 0), (12, 1, 1), (10, 0, 0), (0, 0, 0), (7, 1, 0), (0, 0, 0), (5, 0, 1), (3, 0, 0)]
PAT_B = [(0, 1, 0), (12, 0, 1), (0, 0, 0), (0, 0, 0), (15, 1, 0), (0, 0, 0), (10, 0, 1), (12, 0, 0),
         (0, 1, 0), (0, 0, 0), (7, 0, 0), (13, 1, 1), (12, 0, 0), (0, 0, 0), (3, 1, 0), (5, 0, 1)]
PAT_S = [(0, 1, 0), (None, 0, 0), (None, 0, 0), (0, 0, 0), (None, 0, 0), (None, 0, 0), (12, 0, 1), (0, 0, 0),
         (None, 0, 0), (0, 1, 0), (None, 0, 0), (3, 0, 0), (None, 0, 0), (0, 0, 0), (None, 0, 0), (1, 0, 0)]

def render_acid():
    freq = np.full(N, mtof(D2)); amp = np.zeros(N); cut = np.full(N, 200.0); envn = np.zeros(N)
    step_len = SPB / 4
    bars = [(b, 'S') for b in range(8, 16)] + [(b, 'A' if (b // 2) % 2 == 0 else 'B') for b in range(16, 31)] + [(b, 'A') for b in range(40, 44)] + [(b, 'B' if b % 4 < 2 else 'A') for b in range(44, 59)]
    last_f = mtof(D2); last_note_on = False
    for bar, p in bars:
        pat = {'A': PAT_A, 'B': PAT_B, 'S': PAT_S}[p]
        sec = sec_of(bar)
        for i, (off, acc, slide) in enumerate(pat):
            beat = bar * 4 + i / 4
            if silenced(beat): continue
            if bar == 30 and i >= 8: continue
            s0 = bs(beat); s1 = bs(beat + 0.25)
            if off is None:
                last_note_on = False; continue
            f = float(mtof(D2 + off))
            n = s1 - s0
            # glide from previous when previous had slide
            if last_note_on and prev_slide:
                g = np.minimum(1, T(n) / 0.055)
                freq[s0:s1] = last_f * (f / last_f) ** g
            else:
                freq[s0:s1] = f
            gate = n if slide else int(n * 0.62)
            e = np.zeros(n); e[:gate] = 1
            # note-level amp env with tiny attack/release
            a = np.minimum(1, T(n) / 0.002) * e
            rel = np.arange(n) >= gate
            if gate < n: a[rel] = np.exp(-(np.arange(n)[rel] - gate) / (0.004 * SR))
            amp[s0:s1] = a * (1.0 if acc else 0.72)
            if not (last_note_on and prev_slide):
                envn[s0:s1] = np.exp(-T(n) / (0.09 if acc else 0.16)) * (1.0 if acc else 0.55)
            else:
                envn[s0:s1] = envn[s0 - 1] * np.exp(-T(n) / 0.2) if s0 > 0 else 0
            # cutoff automation by section
            if sec == 'print':
                base = 180 + 520 * ((bar - 8) / 8) ** 2 + (900 if bar >= 14 else 0) * ((beat - 56) / 8)
            elif sec == 'drop1':
                ph = ((bar - 16) + i / 16) / 8
                base = 420 + 1900 * (0.5 - 0.5 * np.cos(2 * np.pi * ph))
            elif sec == 'reprint':
                base = 350 + 2600 * ((beat - 160) / 16) ** 1.6
            else:
                ph = ((bar - 44) + i / 16) / 4
                base = 800 + 2400 * (0.5 - 0.5 * np.cos(2 * np.pi * ph))
            cut[s0:s1] = base
            last_f = f; last_note_on = True; prev_slide = slide
    cutoff = cut * (1 + 5.5 * envn)
    osc = saw(f64(freq)) * 0.7 + square(f64(freq), f64(np.full(N, 0.5))) * 0.15
    y = ladder(f64(osc * amp), f64(cutoff), 0.86, 1.2) * 2.2
    y = np.tanh(y * 2.2) * 0.8
    y = hp(y, 45)
    st = np.stack([y, y], 1)
    board = Pedalboard([Delay(delay_seconds=SPB * 0.75, feedback=0.32, mix=0.18), Chorus(rate_hz=0.3, depth=0.15, mix=0.15)])
    st = board(st.T.astype(np.float32), SR).T.astype(np.float64)
    return st
stems['acid'] = render_acid() * DUCK[:, None] ** 0.8

# =============================================================== SUB (offbeat in drop1, sustained elsewhere)
def render_sub():
    out = np.zeros(N)
    for bar in range(S['bars']):
        sec = sec_of(bar); r = ROOT[bar_chord(bar)]
        f = float(mtof(r if r < 40 else r - 12))
        if sec == 'drop1':
            for q in range(4):
                beat = bar * 4 + q + 0.5
                if silenced(beat) or (bar == 31 and q >= 2): continue
                n = bs(0.42); t = T(n)
                x = sine(f64(np.full(n, f))) * np.minimum(1, t / 0.004) * np.exp(-t / 0.13)
                add_mono(out, x * 0.55, bs(beat))
        elif sec in ('drop2', 'reprint') or (sec == 'print' and bar >= 12):
            beat = bar * 4
            if sec == 'reprint' and bar < 42: continue
            n = bs(4); t = T(n)
            x = sine(f64(np.full(n, f))) * np.minimum(1, t / 0.01) * np.clip((n / SR - t) / 0.05, 0, 1)
            add_mono(out, x * (0.45 if sec == 'drop2' else 0.25), bs(beat))
    return out
def add_mono(buf, x, st):
    e = min(len(buf), st + len(x));
    if e > st: buf[st:e] += x[: e - st]
sub = render_sub()
for (a, b) in SILENCES: sub[bs(a):bs(b)] = 0
stems['bass'] = np.stack([sub, sub], 1) * DUCK[:, None]

# =============================================================== REESE (drop2)
def render_reese():
    out = np.zeros((N, 2))
    for bar in range(44, 60):
        r = ROOT[bar_chord(bar)]; f = float(mtof(r if r < 40 else r - 12)) * 2  # ~D2 region
        n = bs(4); t = T(n)
        env = np.minimum(1, t / 0.02) * np.clip((n / SR - t) / 0.06, 0, 1)
        lfo = 0.5 + 0.5 * np.sin(2 * np.pi * t / (BAR * 2) + bar)
        vs = []
        for k, det in enumerate([-0.11, 0.0, 0.13]):
            fr = f64(np.full(n, f * 2 ** (det * (0.6 + 0.4 * lfo[0]) / 12)))
            vs.append(saw(fr, rng.random()))
        L = vs[0] + vs[1] * 0.8; R = vs[2] + vs[1] * 0.8
        cut = f64(500 + 1400 * lfo + 900 * np.exp(-t / 0.3))
        L = ladder(f64(L * 0.5), cut, 0.35, 1.5); R = ladder(f64(R * 0.5), cut, 0.35, 1.5)
        L = np.tanh(L * 3.5) * env; R = np.tanh(R * 3.5) * env
        if 58 <= bar: L *= 1.0; R *= 1.0
        out[bs(bar * 4):bs(bar * 4) + n] += np.stack([L, R], 1)[: min(n, N - bs(bar * 4))]
    board = Pedalboard([Phaser(rate_hz=0.25, depth=0.6, feedback=0.3, mix=0.35), LowpassFilter(3500), HighpassFilter(40)])
    out = board(out.T.astype(np.float32), SR).T.astype(np.float64)
    for (a, b) in SILENCES: out[bs(a):bs(b)] = 0
    return out * 0.55
stems['reese'] = render_reese() * DUCK[:, None]

# =============================================================== PAD (supersaw)
def supersaw_chord(notes, dur, a=0.6, r=1.6, cutoff=1800, detune=13, voices=5, bright_lfo=0.0, seed=0):
    n = int((dur + r) * SR); t = T(n)
    out = np.zeros((n, 2)); rr = np.random.default_rng(seed)
    for ni, m in enumerate(notes):
        for v in range(voices):
            c = (v - (voices - 1) / 2) / ((voices - 1) / 2 + 1e-9)
            f = float(mtof(m)) * 2 ** (c * detune / 1200)
            x = saw(f64(np.full(n, f)), rr.random())
            p = np.clip(c * 0.8 + (ni - len(notes) / 2) * 0.08, -1, 1)
            out += pan(x, p)
    env = env_adsr(n, a, 1.0, 0.85, r, dur)
    cut = f64(cutoff * (1 + bright_lfo * np.sin(2 * np.pi * t / 6)))
    for ch in range(2): out[:, ch] = svf(f64(out[:, ch]), cut, 0.8, 0)
    return out * env[:, None] / (len(notes) * voices) * 2.2

def render_pad():
    out = np.zeros((N, 2))
    segs = []
    # intro drone: Dm low, slowly opening
    segs.append((0, 32, [38, 45, 50, 53, 57], 1.2, 2.5, 380, 0.15))
    for bar in range(8, 16, 2): segs.append((bar * 4, 8, chord(bar_chord(bar)), 0.4, 1.0, 1000 + (bar - 8) * 180, 0.1))
    for bar in range(16, 32, 4): segs.append((bar * 4, 16, [50, 57, 62, 65], 0.8, 1.2, 900, 0.1))
    for bar in range(32, 40, 2): segs.append((bar * 4, 8, chord(bar_chord(bar)) + [chord(bar_chord(bar))[0] + 24], 0.9, 2.8, 2400, 0.2))
    for bar in range(40, 44): segs.append((bar * 4, 4, chord(bar_chord(bar)), 0.2, 0.6, 1500 + (bar - 40) * 700, 0.0))
    for bar in range(44, 60, 4): segs.append((bar * 4, 16, [50, 57, 62, 64], 0.5, 1.0, 1300, 0.15))
    segs.append((240, 10, [38, 50, 57, 62, 64, 69], 0.02, 5.5, 2600, 0.0))
    for i, (b0, dur_b, notes, a, r, cut, lfo) in enumerate(segs):
        x = supersaw_chord(notes, dur_b * SPB, a=a, r=r, cutoff=cut, bright_lfo=lfo, seed=i)
        gain = {0: 0.45}.get(i, 0.5)
        if 128 <= b0 < 160: gain = 0.36
        if 64 <= b0 < 128 or 176 <= b0 < 240: gain = 0.28
        if b0 >= 240: gain = 0.9
        add(out, x * gain, bs(b0))
    ir = make_ir(4.5, seed=11, damp_start=7000, damp_end=900, width=1.2)
    wet = convolve_st(out, ir, 0.55)
    out = out * 0.8 + wet
    board = Pedalboard([Chorus(rate_hz=0.2, depth=0.3, centre_delay_ms=9, mix=0.3), HighpassFilter(90)])
    return board(out.T.astype(np.float32), SR).T.astype(np.float64)
pad = render_pad()
for (a, b) in SILENCES: pad[bs(a):bs(b)] *= 0.08
stems['pad'] = pad * DUCK_SOFT[:, None]

# =============================================================== STABS
def stab(notes, bright=1.0, length=0.6, seed=0):
    n = int(length * SR); t = T(n)
    x = np.zeros((n, 2)); rr = np.random.default_rng(seed)
    for ni, m in enumerate(notes):
        for v in range(5):
            c = (v - 2) / 2
            f = float(mtof(m)) * 2 ** (c * 16 / 1200)
            x += pan(saw(f64(np.full(n, f)), rr.random()), c * 0.9)
    cut = f64(300 + 7000 * bright * np.exp(-t / 0.09))
    for ch in range(2): x[:, ch] = svf(f64(x[:, ch]), cut, 1.4, 0)
    x *= (np.exp(-t / 0.22) * np.minimum(1, t / 0.002))[:, None]
    return np.tanh(x / len(notes) * 1.3)

def render_stabs():
    out = np.zeros((N, 2))
    for bar in range(16, 32):
        if bar % 2 == 0 and not silenced(bar * 4): add(out, stab(chord(bar_chord(bar))[:4], 1.0, 0.7, bar) * 0.55, bs(bar * 4))
        if bar % 4 == 3 and bar != 31: add(out, stab(chord(bar_chord(bar))[:4], 0.7, 0.5, bar + 50) * 0.35, bs(bar * 4 + 3.5))
    for bar in range(44, 60):
        pat = [0.75, 1.5, 2.5] if bar % 2 == 0 else [0.75, 1.75, 3.25]
        for q in pat:
            beat = bar * 4 + q
            if silenced(beat) or bar == 59: continue
            add(out, stab(chord(bar_chord(bar))[1:5], 0.8, 0.35, int(beat * 10)) * 0.32, bs(beat))
    for b0, g in [(64, 0.9), (176, 1.0), (208, 0.8), (240, 1.1)]:
        add(out, stab(chord('Dm') + [74], 1.2, 1.4, b0) * g, bs(b0))
    ir = make_ir(2.6, seed=21, damp_start=6000, damp_end=1200)
    out = out + convolve_st(out, ir, 0.35)
    board = Pedalboard([Delay(delay_seconds=SPB * 0.75, feedback=0.3, mix=0.2), HighpassFilter(150)])
    return board(out.T.astype(np.float32), SR).T.astype(np.float64)
stems['stab'] = render_stabs() * DUCK_SOFT[:, None]

# =============================================================== FM ARP / BELLS
def fm_note(f, dur, ratio=2.0, index=3.0, idecay=0.12, adecay=0.25, n_extra=0.4):
    n = int((dur + n_extra) * SR); t = T(n)
    mod = sine(f64(np.full(n, f * ratio))) * index * np.exp(-t / idecay) * f
    car = sine(f64(np.full(n, f) + mod))
    return car * np.exp(-t / adecay) * np.minimum(1, t / 0.002)

def render_arp():
    out = np.zeros((N, 2))
    order = [0, 2, 3, 1, 4, 2, 3, 0, 2, 4, 3, 1, 4, 3, 2, 1]
    for bar in range(8, 16):
        tones = chord(bar_chord(bar))
        for i in range(16):
            beat = bar * 4 + i / 4
            if silenced(beat): continue
            m = tones[order[i]] + 12
            vel = 0.35 + 0.5 * (bar - 8) / 8 + (0.2 if i % 4 == 0 else 0)
            x = fm_note(float(mtof(m)), 0.1, ratio=2.0, index=1.5 + (bar - 8) * 0.3, idecay=0.05, adecay=0.09)
            add(out, pan(x * vel * 0.2, np.sin(beat * 1.3) * 0.6), bs(beat))
    # drop2 high arp layer (sparser, 8ths)
    for bar in range(52, 59):
        tones = chord(bar_chord(bar))
        for i in range(8):
            beat = bar * 4 + i / 2
            m = tones[order[i * 2] % 5] + 24
            x = fm_note(float(mtof(m)), 0.1, ratio=3.01, index=2.0, idecay=0.04, adecay=0.08)
            add(out, pan(x * 0.12, -0.6 if i % 2 else 0.6), bs(beat))
    # break: bell melody
    mel = [(0, 69, 1.5), (1.5, 65, 1), (3, 74, 2), (6, 72, 1), (7, 69, 1), (8, 70, 2), (10, 69, 1), (11, 65, 1), (12, 67, 3), (15, 65, 1),
           (16, 62, 1.5), (17.5, 65, 1), (19, 69, 2), (22, 67, 1), (23, 64, 1), (24, 69, 3), (27, 72, 1), (28, 73, 4)]
    for (bb, m, d) in mel:
        beat = 128 + bb
        x = fm_note(float(mtof(m)), d * SPB, ratio=3.5, index=2.2, idecay=0.35, adecay=0.9, n_extra=2.5)
        add(out, pan(x * 0.13, np.sin(bb) * 0.4), bs(beat))
        x2 = fm_note(float(mtof(m + 12)), d * SPB, ratio=1.0, index=0.6, idecay=0.2, adecay=0.5, n_extra=1.5)
        add(out, pan(x2 * 0.06, -np.sin(bb) * 0.5), bs(beat))
    ir = make_ir(3.5, seed=31, damp_start=8000, damp_end=1500, width=1.3)
    out = out + convolve_st(out, ir, 0.45)
    board = Pedalboard([Delay(delay_seconds=SPB * 0.75, feedback=0.4, mix=0.28)])
    return board(out.T.astype(np.float32), SR).T.astype(np.float64)
stems['arp'] = render_arp() * DUCK_SOFT[:, None]

# =============================================================== HOOVER DIVE LEAD (drop2 downbeats)
def hoover(notes=(50, 57, 62), length=1.6):
    n = int(length * SR); t = T(n)
    bend = 2 ** ((12 * np.exp(-t / 0.07) - 1.5 * (1 - np.exp(-t / 0.5))) / 12)
    out = np.zeros((n, 2))
    for m in notes:
        f0 = float(mtof(m))
        for k, d in enumerate([-18, -6, 6, 18]):
            fr = f64(f0 * bend * 2 ** (d / 1200))
            pw = f64(0.5 + 0.35 * np.sin(2 * np.pi * t * (3 + k)))
            x = saw(fr, k * 0.21) * 0.6 + square(fr, pw) * 0.4
            out += pan(x, (k - 1.5) / 1.5 * 0.8)
    cut = f64(1200 + 4000 * np.exp(-t / 0.25))
    for ch in range(2): out[:, ch] = svf(f64(out[:, ch]), cut, 1.1, 0)
    env = np.minimum(1, t / 0.005) * np.exp(-t / 0.55)
    return np.tanh(out * env[:, None] / (len(notes) * 4) * 3.0) * 0.8
def render_lead():
    out = np.zeros((N, 2))
    for b0, notes in [(176, (50, 57, 62)), (192, (46, 53, 58)), (208, (50, 57, 62)), (224, (48, 55, 60)), (240, (38, 50, 57, 62))]:
        add(out, hoover(notes, 2.2 if b0 == 240 else 1.5) * (1.0 if b0 in (176, 208, 240) else 0.7), bs(b0))
    ir = make_ir(2.2, seed=41)
    return out + convolve_st(out, ir, 0.3)
stems['lead'] = render_lead() * 0.5

# =============================================================== FX
def impact(size=1.0):
    L = 1.6 + size * 1.4; n = int(L * SR); t = T(n)
    boom = sine(f64(28 + 80 * np.exp(-t / 0.12))) * np.exp(-t / (0.5 + 0.5 * size)) * np.minimum(1, t / 0.002)
    crash = lp(noise(n, 77), 7000) * np.exp(-t / (0.35 + 0.5 * size))
    thud = hp(noise(n, 78), 200) * np.exp(-t / 0.02)
    x = np.tanh(boom * 1.7) * 0.9 + crash * 0.3 * size + thud * 0.5
    st = np.stack([x, x], 1)
    st[:, 1] = np.roll(st[:, 1], 30)
    return st * min(1.0, 0.45 + 0.4 * size)

def riser(dur, size=1.0, seed=0):
    n = int(dur * SR); t = T(n); p = t / dur
    nz = noise(n, 100 + seed)
    fc = f64(300 * (40 ** (p ** 1.5)))
    x = svf(f64(nz), fc, 2.5, 1) * 1.5
    tone = saw(f64(110 * 2 ** (3 * p ** 1.8))) * 0.15 + saw(f64(110.7 * 2 ** (3 * p ** 1.8))) * 0.15
    tone = lp(tone, 6000)
    amp = (p ** 2.2) * size
    L = (x + tone) * amp; R = (svf(f64(noise(n, 200 + seed)), fc, 2.5, 1) * 1.5 + tone) * amp
    return np.stack([L, R], 1) * 0.55

def whoosh(size=1.0, seed=0):
    dur = 0.55 + 0.3 * size; n = int(dur * SR); t = T(n); p = t / dur
    fc = f64(400 + 6000 * np.sin(np.pi * p) ** 2)
    x = svf(f64(noise(n, 300 + seed)), fc, 1.2, 1) * np.sin(np.pi * p) ** 2 * 1.6
    return pan(x, np.sin(np.pi * p) * 0.8 - 0.4) * size * 0.8

def revcrash(dur, seed=0):
    n = int(dur * SR); t = T(n)
    x = lp(noise(n, 400 + seed), 9000) * np.exp(-(dur - t) / (dur * 0.35))
    x = x * np.minimum(1, (dur - t) / 0.01 + 0.0)
    return np.stack([x, np.roll(x, 40)], 1) * 0.5

def static(dur, seed=0):
    n = int(dur * SR); t = T(n); rr = np.random.default_rng(500 + seed)
    x = bp(noise(n, 500 + seed), 2200, 0.7) * 1.2
    flutter = (rr.random(int(dur * 60) + 2) > 0.35).astype(float)
    fl = np.repeat(flutter, SR // 60 + 1)[:n]
    crack = (rr.random(n) > 0.9993) * rr.standard_normal(n) * 4
    x = (x * (0.4 + 0.6 * fl) + crack) * np.minimum(1, t / 0.005) * np.clip((dur - t) / 0.05, 0, 1)
    return pan(x * 0.28, rr.uniform(-0.5, 0.5))

def servo(dur, seed=0):
    n = int(dur * SR); out = np.zeros((n, 2)); rr = np.random.default_rng(600 + seed)
    steps = int(dur / (SPB / 4))
    for i in range(steps):
        s0 = int(i * SPB / 4 * SR); L = int(SPB / 4 * SR * rr.uniform(0.4, 0.95)); t = T(L)
        f = rr.choice([900, 1200, 1600, 2400]) * (1 + 0.3 * t / (L / SR))
        x = square(f64(np.full(L, 1.0) * f), f64(np.full(L, 0.3))) * 0.08 * np.exp(-t / 0.08)
        x += hp(noise(L, i), 4000) * np.exp(-t / 0.003) * 0.4
        x = bp(x, 2500, 0.8)
        out[s0:s0 + L] += pan(x, rr.uniform(-0.7, 0.7))[: max(0, min(L, n - s0))]
    return out * 0.7

def glitch_fx(dur, seed=0):
    n = int(dur * SR); out = np.zeros((n, 2)); rr = np.random.default_rng(700 + seed)
    t0 = 0
    while t0 < n:
        L = int(SR * rr.choice([SPB / 8, SPB / 16, SPB / 4]))
        L = min(L, n - t0); t = T(L)
        kind = rr.integers(0, 3)
        if kind == 0: x = square(f64(np.full(L, rr.choice([800, 1200, 2000, 3200, 4800]))), f64(np.full(L, 0.5))) * 0.25
        elif kind == 1: x = np.round(noise(L, t0) * 4) / 4 * 0.6
        else: x = sine(f64(np.full(L, rr.uniform(100, 4000)))) * 0.5
        x *= (rr.random() > 0.25)
        out[t0:t0 + L] += pan(x * np.minimum(1, (L / SR - t) / 0.003), rr.uniform(-0.9, 0.9))
        t0 += L
    return out * 0.45

def alarm(dur):
    n = int(dur * SR); t = T(n)
    f = np.where((t / (SPB / 2)).astype(int) % 2 == 0, 880.0, 660.0)
    x = square(f64(f), f64(np.full(n, 0.5))) * 0.25
    x = bp(x, 1400, 1.2) * 1.5
    return pan(x * np.clip((dur - t) / 0.02, 0, 1), 0) * 0.55

def flatline(dur):
    n = int(dur * SR); t = T(n)
    x = np.zeros(n)
    for k in range(3):  # three monitor beeps then the flat tone
        s = int(k * 0.35 * SR); L = int(0.12 * SR)
        x[s:s + L] += sine(f64(np.full(L, 1000.0))) * np.minimum(1, T(L) / 0.003) * np.clip((0.12 - T(L)) / 0.005, 0, 1)
    s = int(1.05 * SR)
    x[s:] += sine(f64(np.full(n - s, 1000.0))) * np.exp(-(t[s:] - t[s]) / (dur * 0.4)) * np.minimum(1, (t[s:] - t[s]) / 0.005)
    return pan(x * 0.09, 0)


def hiss(dur):
    n = int(dur * SR); t = T(n)
    x = hp(noise(n, 801), 2500) * np.exp(-t / (dur * 0.35)) * np.minimum(1, t / 0.01)
    thunk = sine(f64(60 + 40 * np.exp(-t / 0.05))) * np.exp(-t / 0.12)
    return np.stack([x * 0.35 + thunk * 0.5, np.roll(x, 90) * 0.35 + thunk * 0.5], 1)

def roar(dur):
    n = int(dur * SR); t = T(n); p = t / dur
    env = np.sin(np.pi * np.clip(p / 0.95, 0, 1)) ** 0.7
    lo = lp(noise(n, 811), 300) * 3.0
    mid = svf(f64(noise(n, 812)), f64(600 + 2500 * env), 1.0, 1) * 1.2
    crack = (np.random.default_rng(813).random(n) > 0.9985) * np.random.default_rng(814).standard_normal(n) * 2
    x = np.tanh((lo + mid + lp(crack, 3000)) * env * 1.5)
    return np.stack([x, np.roll(x, 200)], 1) * 0.35

def sparkle(dur):
    n = int(dur * SR); out = np.zeros((n, 2)); rr = np.random.default_rng(820)
    for i in range(160):
        s = int(rr.random() ** 1.6 * n * 0.7); L = int(0.03 * SR); tt = T(L)
        f = rr.choice([2349, 2637, 2794, 3136, 3520, 4186, 4699])
        x = sine(f64(np.full(L, float(f)))) * np.exp(-tt / 0.012) * 0.25
        out[s:s + L] += pan(x, rr.uniform(-1, 1))[: max(0, min(L, n - s))]
    return out

def data_chatter(dur):
    n = int(dur * SR); out = np.zeros((n, 2)); rr = np.random.default_rng(830)
    step = int(SR * SPB / 8)
    for s in range(0, n - step, step):
        if rr.random() < 0.45:
            tt = T(step); f = rr.choice([1200, 1800, 2400, 3000, 3600])
            x = square(f64(np.full(step, float(f))), f64(np.full(step, 0.25))) * np.exp(-tt / 0.01) * 0.06
            out[s:s + step] += pan(bp(x, 2500, 1), rr.uniform(-0.8, 0.8))
    return out * np.linspace(0.3, 1, n)[:, None]

fx = np.zeros((N, 2)); imp = np.zeros((N, 2))
for k, e in enumerate(EV):
    ty = e['type']; b0 = e['b']; st = bs(b0)
    if ty == 'impact': add(imp, impact(e.get('size', 1)), st)
    elif ty == 'riser': add(fx, riser((e['to'] - b0) * SPB, e.get('size', 1), k), st)
    elif ty == 'whoosh': add(fx, whoosh(e.get('size', 1), k), st - int(0.35 * SR))
    elif ty == 'revcrash': d = (e['to'] - b0) * SPB; add(fx, revcrash(d, k), st)
    elif ty == 'static': add(fx, static(e['dur'] * SPB, k), st)
    elif ty == 'servo': add(fx, servo((e['to'] - b0) * SPB, k), st)
    elif ty == 'glitch': add(fx, glitch_fx(e['dur'] * SPB, k), st)
    elif ty == 'alarm': add(fx, alarm((e['to'] - b0) * SPB), st)
    elif ty == 'flatline': add(fx, flatline(e['dur'] * SPB), st)
    elif ty == 'hiss': add(fx, hiss(e['dur'] * SPB), st)
    elif ty == 'roar': add(fx, roar((e['to'] - b0) * SPB), st)
    elif ty == 'sparkle': add(fx, sparkle(e['dur'] * SPB), st)
    elif ty == 'data': add(fx, data_chatter(e['dur'] * SPB), st)
# data blips through intro/print/break (sparse, pentatonic, high)
PENTA = [74, 77, 79, 81, 84, 86, 89]
for beat16 in range(0, 64 * 4):
    beat = beat16 / 4
    bar = int(beat // 4)
    if sec_of(bar) not in ('intro', 'print', 'break'): continue
    prob = 0.18 if sec_of(bar) == 'intro' else 0.12
    if rng.random() < prob:
        m = PENTA[rng.integers(0, len(PENTA))]
        n = int(0.06 * SR); t = T(n)
        x = sine(f64(np.full(n, float(mtof(m))))) * np.exp(-t / 0.018) * 0.12
        add(fx, pan(x, rng.uniform(-0.9, 0.9)), bs(beat))
# typing ticks for boot text (intro bars 0-2)
for i in range(46):
    beat = 1.0 + i * 0.13 + rng.uniform(0, 0.04)
    n = int(0.01 * SR); t = T(n)
    x = hp(noise(n, 900 + i), 3000) * np.exp(-t / 0.0015) * 0.35
    add(fx, pan(x, rng.uniform(-0.3, 0.3)), bs(beat))
ir_fx = make_ir(2.5, seed=51)
fx = fx + convolve_st(fx, ir_fx, 0.25)
stems['fx'] = fx
imp = imp + convolve_st(imp, make_ir(3.0, seed=61, damp_start=5000, damp_end=600), 0.35)
stems['impact'] = imp

# =============================================================== VOICE (macOS TTS, processed)
VDIR = os.path.join(HERE, 'voice'); os.makedirs(VDIR, exist_ok=True)
def tts(text, voice, rate, fname):
    p = os.path.join(VDIR, fname + '.aiff')
    if not os.path.exists(p):
        subprocess.run(['say', '-v', voice, '-r', str(rate), '-o', p, text], check=True)
    x, sr = sf.read(p)
    if x.ndim > 1: x = x.mean(1)
    x = resample_poly(x, SR, sr)
    return x.astype(np.float64)

def ring_mod(x, f=50):
    return x * (0.6 + 0.4 * np.sin(2 * np.pi * f * T(len(x))))

vbus = np.zeros((N, 2))
for k, e in enumerate(EV):
    if e['type'] != 'voice': continue
    style = e['voice']
    if style == 'ai':
        x = tts(e['text'], 'Samantha', 150, f'v{k}')
        b = Pedalboard([PitchShift(semitones=-3), HighpassFilter(180), LowpassFilter(6500), Bitcrush(bit_depth=11), Distortion(drive_db=6), Gain(-4)])
        y = b(x.astype(np.float32)[None, :], SR)[0].astype(np.float64)
        y = ring_mod(y, 38)
        dly = Pedalboard([Chorus(rate_hz=1.2, depth=0.25, mix=0.35), Delay(delay_seconds=SPB * 0.75, feedback=0.25, mix=0.2)])
        st2 = dly(np.stack([y, y]).astype(np.float32), SR).T.astype(np.float64)
        g = 1.1
    elif style == 'ai2':
        x = tts(e['text'], 'Samantha', 128, f'v{k}')
        b = Pedalboard([PitchShift(semitones=-5), HighpassFilter(120), LowpassFilter(7500), Gain(-2)])
        y = b(x.astype(np.float32)[None, :], SR)[0].astype(np.float64)
        dly = Pedalboard([Chorus(rate_hz=0.6, depth=0.4, mix=0.4), Delay(delay_seconds=SPB * 1.5, feedback=0.35, mix=0.25)])
        st2 = dly(np.stack([y, y]).astype(np.float32), SR).T.astype(np.float64)
        g = 1.0
    elif style == 'whisper':
        x = tts(e['text'], 'Whisper', 140, f'v{k}')
        b = Pedalboard([PitchShift(semitones=-4), HighpassFilter(300), Gain(4)])
        y = b(x.astype(np.float32)[None, :], SR)[0].astype(np.float64)
        st2 = np.stack([y, y], 1)
        g = 1.4
    else:  # ja
        x = tts(e['text'], 'Kyoko', 120, f'v{k}')
        b = Pedalboard([PitchShift(semitones=-4), HighpassFilter(150), Bitcrush(bit_depth=10), Distortion(drive_db=4)])
        y = b(x.astype(np.float32)[None, :], SR)[0].astype(np.float64)
        dly = Pedalboard([Delay(delay_seconds=SPB * 0.5, feedback=0.45, mix=0.3)])
        st2 = dly(np.stack([y, y]).astype(np.float32), SR).T.astype(np.float64)
        g = 1.2
    st2 = st2 / (np.abs(st2).max() + 1e-9) * 0.5 * g
    add(vbus, st2, bs(e['b']))
vbus = vbus + convolve_st(vbus, make_ir(2.8, seed=71, damp_start=6000, damp_end=1000), 0.3)
stems['voice'] = vbus

# =============================================================== MIX
GAINS = {'kick': 0.9, 'drums': 0.95, 'bass': 0.9, 'acid': 1.25, 'reese': 1.0, 'pad': 0.7, 'stab': 0.8, 'arp': 0.7, 'lead': 0.95, 'fx': 0.75, 'impact': 0.9, 'voice': 1.05}
music = sum(stems[k] * GAINS[k] for k in stems if k != 'voice')

# master time FX: stutter + tapestop + silence (music bus only)
def apply_stutters(x):
    y = x.copy()
    for e in EV:
        if e['type'] == 'stutter':
            a, b = bs(e['b']), bs(e['to']); L = bs(e['slice'])
            seg = x[a:a + L].copy()
            fade = np.ones(L); f = min(64, L // 4); fade[:f] = np.linspace(0, 1, f); fade[-f:] = np.linspace(1, 0, f)
            seg *= fade[:, None]
            for s in range(a, b, L):
                e2 = min(b, s + L); y[s:e2] = seg[: e2 - s]
    return y
def apply_tapestop(x):
    y = x.copy()
    for e in EV:
        if e['type'] == 'tapestop':
            a, b = bs(e['b']), bs(e['to']); n = b - a
            p = np.arange(n) / n
            rate = (1 - p) ** 1.3
            pos = a + np.cumsum(rate)
            for ch in range(2): y[a:b, ch] = np.interp(pos, np.arange(len(x)), x[:, ch])
            y[a:b] *= (1 - p ** 3)[:, None]
    return y
music = apply_stutters(music)
music = apply_tapestop(music)
for (a, b) in SILENCES:
    s0, s1 = bs(a), bs(b); f = 240
    music[s0 + f:s1] *= 0.0
    music[s0:s0 + f] *= np.linspace(1, 0, f)[:, None]

SECGAIN = {'intro': 0.78, 'print': 0.9, 'drop1': 1.0, 'break': 0.6, 'reprint': 0.92, 'drop2': 1.0, 'outro': 1.0}
sg = np.ones(N)
for sct in S['sections']: sg[bs(sct['from'] * 4):bs(sct['to'] * 4)] = SECGAIN[sct['name']]
from scipy.ndimage import uniform_filter1d
sg = uniform_filter1d(sg, int(0.08 * SR))
music *= sg[:, None]
mix = music + stems['voice'] * GAINS['voice']
# final fade tail
tail0 = bs(256) + int(2.5 * SR)
if tail0 < N: mix[tail0:] *= np.linspace(1, 0, N - tail0)[:, None]

master = Pedalboard([HighpassFilter(28), Compressor(threshold_db=-16, ratio=2.2, attack_ms=12, release_ms=140)])
out = master(mix.T.astype(np.float32), SR).T.astype(np.float64)
out = np.tanh(out * 1.1) / 1.1  # gentle bus saturation
import pyloudnorm as pyln
meter = pyln.Meter(SR)
lufs = meter.integrated_loudness(out)
target = -11.0
for it in range(3):  # iterate: gain -> limiter -> measure
    trial, la = limit(out * db(target - lufs + (0 if it == 0 else corr)), -1.3, 3.0, 90.0)
    trial = trial[la:]; trial = np.concatenate([trial, np.zeros((la, 2))])
    got = meter.integrated_loudness(trial)
    corr = (0 if it == 0 else corr) + (target - got)
out = trial
pk = np.abs(resample_poly(out, 4, 1, axis=0)).max()
if pk > db(-1.0): out *= db(-1.0) / pk
print('LUFS pre', round(lufs, 2), 'after', round(meter.integrated_loudness(out), 2), 'peak dB', round(20 * np.log10(np.abs(out).max()), 2))

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'soundtrack.wav'), out.astype(np.float32), SR, subtype='PCM_24')
if '--stems' in sys.argv:
    for k, v in stems.items(): sf.write(os.path.join(HERE, 'out', f'stem_{k}.wav'), (v * GAINS[k] * 0.5).astype(np.float32), SR, subtype='PCM_24')
np.save(os.path.join(HERE, 'out', 'kick_times.npy'), kick_times)
print('done', out.shape)
