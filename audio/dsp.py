"""DSP primitives (numba-accelerated): oscillators, filters, envelopes, reverb IR."""
import numpy as np
from numba import njit

SR = 48000


def mtof(m):
    return 440.0 * 2.0 ** ((np.asarray(m, dtype=np.float64) - 69.0) / 12.0)


@njit(cache=True)
def _blep(t, dt):
    if t < dt:
        t = t / dt
        return t + t - t * t - 1.0
    elif t > 1.0 - dt:
        t = (t - 1.0) / dt
        return t * t + t + t + 1.0
    return 0.0


@njit(cache=True)
def saw(freq, phase0=0.0):
    n = freq.shape[0]
    out = np.empty(n)
    ph = phase0
    for i in range(n):
        dt = freq[i] / SR
        out[i] = 2.0 * ph - 1.0 - _blep(ph, dt)
        ph += dt
        if ph >= 1.0:
            ph -= 1.0
    return out


@njit(cache=True)
def square(freq, pw, phase0=0.0):
    n = freq.shape[0]
    out = np.empty(n)
    ph = phase0
    for i in range(n):
        dt = freq[i] / SR
        v = 1.0 if ph < pw[i] else -1.0
        v += _blep(ph, dt)
        p2 = ph - pw[i]
        if p2 < 0.0:
            p2 += 1.0
        v -= _blep(p2, dt)
        out[i] = v
        ph += dt
        if ph >= 1.0:
            ph -= 1.0
    return out


@njit(cache=True)
def sine(freq, phase0=0.0):
    n = freq.shape[0]
    out = np.empty(n)
    ph = phase0
    for i in range(n):
        out[i] = np.sin(2.0 * np.pi * ph)
        ph += freq[i] / SR
        if ph >= 1.0:
            ph -= 1.0
    return out


@njit(cache=True)
def ladder(x, cutoff, res, drive=1.0):
    """4-pole resonant lowpass (Moog-ish) with tanh saturation, 2x oversampled."""
    n = x.shape[0]
    y = np.empty(n)
    s1 = s2 = s3 = s4 = 0.0
    prev = 0.0
    for i in range(n):
        fc = min(cutoff[i], SR * 0.45)
        g = 1.0 - np.exp(-2.0 * np.pi * fc / (SR * 2.0))
        xin = x[i] * drive
        for k in range(2):
            u = prev + (xin - prev) * (k + 1) * 0.5
            fb = res * 4.0 * (s4 - 0.5 * u * 0.0)
            v = np.tanh(u - fb)
            s1 += g * (v - s1)
            s2 += g * (s1 - s2)
            s3 += g * (s2 - s3)
            s4 += g * (s3 - s4)
        prev = xin
        y[i] = s4
    return y


@njit(cache=True)
def svf(x, fc, q, mode):
    """TPT state-variable filter. mode 0=lp 1=bp 2=hp 3=notch. fc per-sample array."""
    n = x.shape[0]
    y = np.empty(n)
    ic1 = ic2 = 0.0
    k = 1.0 / q
    for i in range(n):
        f = min(max(fc[i], 10.0), SR * 0.49)
        g = np.tan(np.pi * f / SR)
        a1 = 1.0 / (1.0 + g * (g + k))
        a2 = g * a1
        a3 = g * a2
        v3 = x[i] - ic2
        v1 = a1 * ic1 + a2 * v3
        v2 = ic2 + a2 * ic1 + a3 * v3
        ic1 = 2.0 * v1 - ic1
        ic2 = 2.0 * v2 - ic2
        if mode == 0:
            y[i] = v2
        elif mode == 1:
            y[i] = v1
        elif mode == 2:
            y[i] = x[i] - k * v1 - v2
        else:
            y[i] = x[i] - k * v1
    return y


def lp(x, fc, q=0.707):
    return svf(np.ascontiguousarray(x, dtype=np.float64), np.full(len(x), float(fc)) if np.isscalar(fc) else fc.astype(np.float64), q, 0)


def hp(x, fc, q=0.707):
    return svf(np.ascontiguousarray(x, dtype=np.float64), np.full(len(x), float(fc)) if np.isscalar(fc) else fc.astype(np.float64), q, 2)


def bp(x, fc, q=1.0):
    return svf(np.ascontiguousarray(x, dtype=np.float64), np.full(len(x), float(fc)) if np.isscalar(fc) else fc.astype(np.float64), q, 1)


def env_ad(n, a, d, curve=1.0):
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-6), np.exp(-(t - a) / max(d, 1e-6)))
    return e ** curve


def env_adsr(n, a, d, s, r, gate):
    """gate: seconds held. returns envelope of length n"""
    t = np.arange(n) / SR
    e = np.zeros(n)
    atk = t < a
    e[atk] = t[atk] / max(a, 1e-6)
    dec = (t >= a) & (t < gate)
    e[dec] = s + (1 - s) * np.exp(-(t[dec] - a) / max(d, 1e-6))
    lvl = s + (1 - s) * np.exp(-(max(gate - a, 0)) / max(d, 1e-6)) if gate > a else gate / max(a, 1e-6)
    rel = t >= gate
    e[rel] = lvl * np.exp(-(t[rel] - gate) / max(r, 1e-6))
    return e


def noise(n, seed=0):
    return np.random.default_rng(seed).standard_normal(n) * 0.5


def pan(x, p):
    """equal-power pan. p in [-1,1]; returns (n,2)"""
    a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], axis=1)


def add(buf, sig, start):
    """add stereo/mono sig into stereo buffer at sample start (clipped to bounds)"""
    if sig.ndim == 1:
        sig = np.stack([sig, sig], axis=1)
    if start < 0:
        sig = sig[-start:]
        start = 0
    end = min(start + len(sig), len(buf))
    if end > start:
        buf[start:end] += sig[: end - start]


def make_ir(seconds=3.0, seed=7, damp_start=9000.0, damp_end=1500.0, predelay=0.02, width=1.0):
    n = int(seconds * SR)
    rng = np.random.default_rng(seed)
    t = np.arange(n) / SR
    decay = np.exp(-6.9 * t / seconds)  # RT60 = seconds
    ir = rng.standard_normal((n, 2)) * decay[:, None]
    # darken over time: blend lowpassed copy increasingly
    fc = damp_start * (damp_end / damp_start) ** (t / seconds)
    for ch in range(2):
        ir[:, ch] = svf(np.ascontiguousarray(ir[:, ch]), fc, 0.707, 0)
    pd = int(predelay * SR)
    ir = np.concatenate([np.zeros((pd, 2)), ir])
    # early reflections
    for k, (dt, g) in enumerate([(0.011, 0.5), (0.019, 0.35), (0.027, 0.3), (0.041, 0.22)]):
        i = int(dt * SR)
        ir[i, k % 2] += g
    mid = ir.mean(axis=1, keepdims=True)
    ir = mid + (ir - mid) * width
    return ir / np.sqrt((ir ** 2).sum() / 2)


def convolve_st(x, ir, wet=0.3):
    from scipy.signal import fftconvolve
    out = np.zeros_like(x)
    for ch in range(2):
        y = fftconvolve(x[:, ch], ir[:, ch])[: len(x)]
        out[:, ch] = y
    return out * wet


def softclip(x, drive=1.0):
    return np.tanh(x * drive) / np.tanh(drive)


def db(x):
    return 10 ** (x / 20)


@njit(cache=True)
def _limiter_gain(peak, ceiling, la, rel):
    n = peak.shape[0]
    g = np.empty(n)
    for i in range(n):
        g[i] = 1.0 if peak[i] <= ceiling else ceiling / peak[i]
    # forward-window minimum (lookahead) using simple deque-free block approach
    gmin = np.empty(n)
    for i in range(n):
        gmin[i] = g[i]
    # O(n*la) would be slow; use van Herk/Gil-Werman style block min
    blocks = (n + la - 1) // la
    pre = np.empty(n); suf = np.empty(n)
    for b in range(blocks):
        s = b * la; e = min(n, s + la)
        m = 1e9
        for i in range(s, e):
            m = min(m, g[i]); pre[i] = m
        m = 1e9
        for i in range(e - 1, s - 1, -1):
            m = min(m, g[i]); suf[i] = m
    for i in range(n):
        j = min(n - 1, i + la - 1)
        gmin[i] = min(suf[i], pre[j])
    # release smoothing: instant drop, exponential recover
    s = np.empty(n); cur = 1.0
    for i in range(n):
        if gmin[i] < cur:
            cur = gmin[i]
        else:
            cur = cur + (gmin[i] - cur) * rel
        s[i] = cur
    # box average over la for smooth attack (causal window ending at i+la-1 -> centered on peak)
    out = np.empty(n); acc = 0.0
    for i in range(n):
        acc += s[i]
        if i >= la:
            acc -= s[i - la]
        out[i] = acc / min(i + 1, la)
    return out


def limit(x, ceiling_db=-1.2, lookahead_ms=3.0, release_ms=80.0):
    """Clean lookahead brickwall limiter (no makeup gain). x: (n,2)."""
    la = max(1, int(lookahead_ms * 1e-3 * SR))
    peak = np.ascontiguousarray(np.abs(x).max(axis=1), dtype=np.float64)
    rel = 1.0 - np.exp(-1.0 / (release_ms * 1e-3 * SR))
    g = _limiter_gain(peak, 10 ** (ceiling_db / 20), la, rel)
    # delay signal by la so the ramp precedes the peak
    y = np.zeros_like(x)
    y[la:] = x[:-la]
    gd = np.ones(len(x)); gd[:] = g
    return y * gd[:, None], la
