import numpy as np, soundfile as sf, json, sys, os
from scipy.signal import resample_poly, welch
import pyloudnorm as pyln
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
SR=48000
x, sr = sf.read('out/soundtrack2.wav')
S = json.load(open('score2.json')); SPB = 60/S['bpm']
meter = pyln.Meter(SR)
print('integrated LUFS', round(meter.integrated_loudness(x),2))
up = resample_poly(x, 4, 1, axis=0); i = np.abs(up).argmax()//1
print('true peak dB', round(20*np.log10(np.abs(up).max()),2), 'at sec', round(i/4/SR,2), ' sample peak', round(20*np.log10(np.abs(x).max()),2))
for s in S['sections']:
    a, b = int(s['from']*4*SPB*SR), int(s['to']*4*SPB*SR)
    seg = x[a:b]
    print(f"{s['name']:8s} LUFS {meter.integrated_loudness(seg):6.1f}  RMS {20*np.log10(np.sqrt((seg**2).mean())+1e-9):6.1f}  peak {20*np.log10(np.abs(seg).max()+1e-9):6.1f}")
# stems
for f in sorted(os.listdir('out')):
    if f.startswith('stem_'):
        y,_ = sf.read('out/'+f); print(f"{f:22s} rms {20*np.log10(np.sqrt((y**2).mean())+1e-9):6.1f} peak {20*np.log10(np.abs(y).max()+1e-9):6.1f}")
# spectrum per section
fig, axs = plt.subplots(2,1, figsize=(16,10))
m = x.mean(1)
axs[0].specgram(m, NFFT=4096, Fs=SR, noverlap=2048, cmap='magma', vmin=-120)
axs[0].set_ylim(20, 16000); axs[0].set_yscale('log')
for s in S['sections']: axs[0].axvline(s['from']*4*SPB, color='w', lw=0.8)
for s in S['sections']:
    a, b = int(s['from']*4*SPB*SR), int(s['to']*4*SPB*SR)
    f, p = welch(m[a:b], SR, nperseg=8192)
    axs[1].semilogx(f, 10*np.log10(p+1e-15), label=s['name'])
if len(sys.argv)>1:
    r,_ = sf.read(sys.argv[1]); r = r.mean(1) if r.ndim>1 else r
    f, p = welch(r, _, nperseg=8192); p *= (np.mean(m**2)/np.mean(r**2))
    axs[1].semilogx(f, 10*np.log10(p+1e-15), 'k--', label='reference')
axs[1].set_xlim(20, 20000); axs[1].set_ylim(-110, -20); axs[1].legend(); axs[1].grid(True, which='both', alpha=.3)
plt.tight_layout(); plt.savefig('out/analysis2.png', dpi=70)
