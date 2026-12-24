"""Original score, foley, ambience and voice, all from story.js times (events.json). Writes out/mix.wav (48 kHz stereo).
Everything except the voice is synthesised here: guqin by physical modelling, xiao, drums and foley with numpy."""
import sys, os, json, numpy as np, soundfile as sf, soxr
from scipy.signal import fftconvolve
from scipy.ndimage import uniform_filter1d
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')); sys.path.insert(0, LIB)
from core.audio.sfx import SR, t_, noise, bp, lp, hp, brown, compress, limit, add
from core.audio import pluck as P
D = os.path.dirname(os.path.abspath(__file__)); J = json.load(open(f'{D}/events.json')); DUR = J['dur']; X = J['ev'][0]; HIT, TT = X['HIT'], X['TT']
N = int(DUR * SR); rng = np.random.default_rng(5); buf = lambda: np.zeros((N, 2), np.float32)
gq, xi, dr, fx, amb, vo = [buf() for _ in range(6)]
rms = lambda x: np.sqrt(np.mean(np.square(x)) + 1e-12)

# ---------- instruments ----------
def G(t, p, d=2., v=.6, pan=0., g=1., **k): add(gq, P.pluck('guqin', p, d, v, **k).astype(np.float32), t, g, pan)
def H(t, p, v=.5, pan=0., g=.9, d=1.8): G(t, p, d, v, pan, g, harmonic=True)
def sweep(t, notes, v=.9, g=1., d=3., sp=.018): add(gq, P.strum('guqin', notes, d, v, spread=sp).astype(np.float32), t, g, 0)
def F(t, p, d, g=.5, att=.35):   # xiao: soft flute tone, breath and late vibrato
    tt = t_(d); f = 440 * 2 ** ((P.midi(p) - 69) / 12); vib = 1 + .006 * np.sin(2 * np.pi * 4.6 * tt) * np.clip((tt - .5) / .8, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib * (1 - .02 * np.exp(-tt / .06))) / SR; e = np.minimum(1, tt / att) ** 1.5 * np.minimum(1, (d - tt) / .5) * (.85 + .15 * np.sin(np.pi * tt / d))
    y = (np.sin(ph) + .28 * np.sin(2 * ph + .3) + .1 * np.sin(3 * ph) + bp(noise(d), max(200, f * .9), min(9000, f * 3.5)) * .16) * e
    add(xi, (y * .2).astype(np.float32), t, g, -.2)
def drum(t, f=52, g=1., d=1.6, tau=.45, hit=.5, pan=0.):
    tt = t_(d); y = np.sin(2 * np.pi * np.cumsum(f * (1 + .9 * np.exp(-tt / .03))) / SR) * np.exp(-tt / tau) + .35 * np.sin(2 * np.pi * f * 1.59 * tt) * np.exp(-tt / (tau * .5)) + .22 * np.sin(2 * np.pi * f * 3.1 * tt) * np.exp(-tt / .12)
    add(dr, (y + lp(noise(d), 1400) * np.exp(-tt / .012) * hit).astype(np.float32) * .55, t, g, pan)

# ---------- foley ----------
def E(d, a, r): tt = t_(d); return (1 - np.exp(-tt / a)) * np.exp(-tt / r)
def fo(t, x, g=1., pan=0.): add(fx, np.asarray(x, np.float32), t, g, pan)
def air(d, lo=1100, hi=6500, pk=.5):      # brush through air: noise with bristle grains, no metal
    u = t_(d) / d; e = np.where(u < pk, u / pk, (1 - u) / (1 - pk)) ** 1.6; gr = (rng.random(len(u)) < .02) * rng.standard_normal(len(u)) * 2.2
    return (bp(noise(d), lo, hi) + .5 * bp(gr, 2000, 8500)) * e
def step(g=1.): tt = t_(.14); return (lp(noise(.14), 700) * np.exp(-tt / .018) * 1.6 + bp(noise(.14), 1800, 6000) * np.exp(-tt / .03) * .35) * g
def splat():
    x = np.zeros(int(1.0 * SR))
    for _ in range(60):
        s = int(rng.random() ** 1.7 * .92 * SR); L = int(.02 * SR); x[s:s + L] += bp(rng.standard_normal(L), 1300, 6500) * np.exp(-np.arange(L) / SR / .004) * rng.uniform(.3, 1)
    return x
def steel(d, tau, fs=(1830, 3170, 4390, 6070), a=(.5, .4, .25, .15)): tt = t_(d); return sum(k * np.sin(2 * np.pi * f * tt + i) * np.exp(-tt / (tau / (1 + i * .5))) for i, (f, k) in enumerate(zip(fs, a)))
def scrape(d): tt = t_(d); return bp(noise(d), 2600, 8200) * (tt / d) ** .7 * (1 + .5 * np.sin(2 * np.pi * 63 * tt))
def cloth(d=.45): return bp(noise(d), 350, 2800) * np.sin(np.pi * t_(d) / d) ** 2
def broom(d=.75): tt = t_(d); return bp(noise(d), 1500, 7500) * np.sin(np.pi * tt / d) ** 2 * (.6 + .4 * uniform_filter1d(rng.standard_normal(len(tt)), 400) * 20)
def bed(t0, t1, g, lo=None, fin=.6, fout=.6, per=6.):
    d = t1 - t0; tt = t_(d); x = lp(brown(d), 520) + .10 * bp(noise(d), 500, 1500) * (.5 + .5 * np.sin(2 * np.pi * tt / per)); x *= (.65 + .35 * np.sin(2 * np.pi * tt / per + 1)) * np.minimum(1, tt / fin) * np.minimum(1, (d - tt) / fout)
    add(amb, x.astype(np.float32), t0, g, 0)

# 1. the cut
fo(TT['slash'] - .02, air(.42, pk=.25), .95); fo(.12, scrape(.16) * .5, .5); drum(.32, 46, .9, tau=.6); G(.36, 'D2', 4.5, .85, 0, 1.1)
H(1.05, 'D5', .5, .2); G(2.05, 'A2', 2, .4, -.1, .7); [H(t, p, .42, q, .8) for t, p, q in [(2.95, 'A5', .3), (3.5, 'F5', -.1), (4.15, 'D5', .15)]]
fo(2.95, air(2., 2500, 8000), .06, .2); fo(5.22, air(.6, 700, 6000, .7), .8); sweep(5.62, ['D2', 'A2', 'D3', 'F3', 'A3'], .7, .8, 2.6, .05)
# 2. the samurai
bed(5.4, 9.7, .9); F(6.8, 'A4', 2.2, .5); G(7.3, 'F3', 1.5, .5, .1, .8, vib=(4.6, .2, .4)); G(8.3, 'D3', 1.4, .6, 0, .8, bend=[(0, 0), (.4, 0), (1., -2)]); fo(8.3, cloth(), .5)
for t in (6.0, 7.1, 8.9): fo(t, cloth(.6), .16, -.4)
# 3. the duels: the beat is the distance between two cuts
b = (HIT[1] - HIT[0]) / 2; T0 = HIT[0] - 2 * b; bed(9.4, 14.9, 1.1, per=2.5)
for i in range(12):
    t = T0 + i * b / 2
    if t >= 9.3 and t < HIT[2] - .05: drum(t, 118 if i % 2 else 92, .3 if i % 2 else .42, .5, .09, .5, .2 * (-1) ** i); G(t, ['D2', 'A2', 'D3', 'A2'][i % 4], .35, .42, .25 * (-1) ** i, .6)
    if 9.5 <= t < HIT[2] and min(abs(t - h) for h in HIT) > .05: fo(t, step(), .5, -.2)
for i, h in enumerate(HIT):
    fo(h - .24, air(.34, pk=.8), .8, -.2); fo(h - .02, air(.3, 700, 5000, .1), 1.0, .2); fo(h + .03, splat(), .85, .4); fo(h + .35, step(1.3), .7, .4)
    drum(h, 48, 1.0 + .2 * i, 2.2, .5 + .15 * i, .7); sweep(h, [['D2', 'A2', 'D3'], ['F2', 'C3', 'F3'], ['D2', 'A2', 'D3', 'F3', 'A3', 'D4']][i], .9, .95, 2.6 if i == 2 else 1.1, .01)
fo(12.35, cloth(.7), .4); H(13.4, 'A4', .4, .2, .7)
# 4. the climb
bed(14.2, 19.6, 1.5, per=4.2); fo(14.3, air(.9, 300, 2500, .3), .45)
for t, p, d, g in [(14.6, 'D4', 1.5, .55), (15.9, 'F4', 1.0, .5), (16.8, 'A4', 1.7, .55), (18.3, 'G4', 1.2, .5)]: F(t, p, d, g)
for t, p in [(14.5, 'D2'), (15.7, 'A2'), (16.9, 'D3'), (18.1, 'C3')]: G(t, p, 2.2, .5, .1, .8)
for i in range(8): fo(14.8 + i * .53, step(), .1, -.4)
# 5. the summit: quiet air and a broom
bed(19.1, 24.6, .45, fout=1.); fo(19.1, air(.8, 300, 2500, .3), .3)
for k in range(5): fo(19.0 + 2.027 * k - .37, broom(), .34, .15); fo(20.013 + 2.027 * k - .3, broom(.6), .15, .1)
for i in range(4): fo(19.85 + i * .583, step(), .3, -.5)
for t, p, q in [(19.6, 'A4', -.2), (21.3, 'D5', .2), (22.95, 'F5', 0)]: H(t, p, .42, q, .8)
# 6. the breath: everything thins out
G(23.65, 'D2', 1.6, .45, 0, .8); tt = t_(.05); fo(25.05, (steel(.05, .02) * .5 + bp(noise(.05), 1500, 6000) * np.exp(-tt / .004)), .8); drum(25.75, 44, .22, .5, .12, .1)
# 7. draw, stop, silence
fo(26.17, scrape(.27), .75, .1); fo(26.38, air(.17, 900, 8000, .7), 1.3, .4); fo(26.53, steel(.5, .16), .42, .15); drum(26.53, 60, .5, .4, .06, .9)
H(32.12, 'D5', .45, .1, .8, 2.4); fo(34.95, steel(1.2, .35) * .3 + np.pad(scrape(.5) * .1, (0, int(1.2 * SR) - int(.5 * SR))), .35, .3)
# 8. the sword laid down
bed(35.6, DUR, .5, fout=1.8)
fo(36.08, step(1.6) + np.pad(steel(.1, .04) * .2, (0, int(.14 * SR) - int(.1 * SR))), .8, -.1); fo(36.2, air(.5, 900, 5000, .3), .3, .1); fo(38.7, cloth(.8), .3, -.2)
for k in range(5): fo(36.48 + 2.027 * k - .37 + .06, broom(), .16, .35)
for t, p, d, v in [(36.3, 'D3', 2., .5), (37.4, 'F3', 1.4, .45), (38.4, 'A3', 1.8, .5), (39.6, 'G3', 1.2, .42), (40.4, 'F3', 1.2, .42)]: G(t, p, d, v, .05, .8, vib=(4.4, .18, .4))
F(38.5, 'A4', 1.8, .36); F(40.2, 'F4', 1.3, .34); H(37.4, 'A5', .35, .3, .6)
s = TT['seal']; tt = t_(.4); fo(s, np.sin(2 * np.pi * (105 + 70 * np.exp(-tt / .01)) * tt) * np.exp(-tt / .07) + bp(noise(.4), 600, 2600) * np.exp(-tt / .012) * .6 + bp(noise(.4), 3000, 9000) * np.exp(-tt / .06) * .1, .9, .2)
G(s, 'D2', 2.1, .75, 0, 1.); G(s, 'D3', 2.1, .5, 0, .7); H(s + .02, 'D5', .4, .2, .7)

# ---------- voice ----------
mask = np.zeros(N)
for v in X['VO']:
    y, sr = sf.read(f"{D}/voices/{v['id']}.wav"); y = soxr.resample(y, sr, SR); y = compress(y / np.abs(y).max() * .8, .22, 3.); y *= .16 / rms(y[np.abs(y) > .01])
    if v['id'] == 'v7b': y = y * .95
    add(vo, y.astype(np.float32), v['t'], 1., .12 if v['id'] == 'v7b' else 0); a = int(v['t'] * SR); mask[a:a + len(y)] = 1

# ---------- room and balance ----------
def room(x, sec, mix):
    n = int(sec * SR); e = np.exp(-np.arange(n) / SR / (sec / 5)); ir = np.stack([lp(rng.standard_normal(n), 4500) * e for _ in range(2)], 1); ir /= np.sqrt((ir ** 2).sum(0)); ir = np.pad(ir, ((int(.018 * SR), 0), (0, 0)))
    return x + mix * np.stack([fftconvolve(x[:, c], ir[:, c])[:N] for c in range(2)], 1)
duck = 1 - .55 * np.clip(uniform_filter1d(mask, int(.4 * SR)) * 1.7, 0, 1)
music = room(gq, 2.4, .35) * .5 + room(xi, 2.6, .5) * .55 + room(dr, 1.4, .18) * .55
stems = dict(voice=vo + .05 * (room(vo, .9, 1.) - vo), music=music * duck[:, None], foley=room(fx, 1., .12) * .34 * (1 - (1 - duck) * .5)[:, None], amb=amb * .16 * duck[:, None])
def gate(x, a, z, fi=.02, fo_=.05):   # true digital silence between a and z
    i, j, n, m = int(a * SR), int(z * SR), int(fi * SR), int(fo_ * SR); x[i - n:i] *= np.linspace(1, 0, n)[:, None]; x[i:j] = 0; x[j:j + m] *= np.linspace(0, 1, m)[:, None]
for k in stems: gate(stems[k], 26.0, 26.14, .15); gate(stems[k], 27.0, 27.75, .12)
for k in ('music', 'amb'): gate(stems[k], 27.0, 32.05, .12)
mix = sum(stems.values()); m = int(1.2 * SR); mix[-m:] *= np.linspace(1, 0, m)[:, None] ** 1.5
for c in range(2): mix[:, c] = limit(mix[:, c], .9)
os.makedirs(f'{D}/out', exist_ok=True); sf.write(f'{D}/out/mix.wav', mix.astype(np.float32), SR)
db = lambda x: round(float(20 * np.log10(rms(x) + 1e-9)), 1); on = mask > 0
print('voice', db(stems['voice'][on]), '| under it: music', db(stems['music'][on]), 'foley', db(stems['foley'][on]), 'amb', db(stems['amb'][on]))
for a, z, n in [(0, 5.7, 'cut'), (5.7, 9.5, 'field'), (9.5, 14.3, 'duel'), (14.3, 19.1, 'climb'), (19.1, 23.6, 'summit'), (23.6, 26, 'hilt'), (26.15, 27, 'draw'), (27.02, 27.74, 'SILENCE'), (27.8, 32, 'v6'), (32.05, 36, 'smile'), (36, 43.5, 'laid')]:
    q = slice(int(a * SR), int(z * SR)); print(f'{n:8s}', *(f'{k} {db(x[q]):6.1f}' for k, x in stems.items()), f'mix {db(mix[q])}')
