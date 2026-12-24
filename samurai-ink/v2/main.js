import { makePaint } from './paint.js';
import { mk, draw, blot } from './engine/ink.js';
import { SHOTS, setup } from './shots.js';
import { mulberry, clamp, lerp, seg, ss, eo, vnoise } from '/core/lib.js';
const TL = await (await fetch('timeline.json')).json(), W = 1080, H = 1920, VERM = 'rgb(186,38,28)';
const P = makePaint(document.getElementById('c')), ov = document.createElement('canvas'); ov.width = W; ov.height = H; const c = ov.getContext('2d');
for (const f of ['700 60px Cormorant', 'italic 700 60px Cormorant', '600 60px CormorantSC']) await document.fonts.load(f);
const load = async u => { const i = new Image(); i.src = u; await i.decode(); return i; }, T = {};
for (const id of new Set(TL.shots.map(s => s.img))) T[id] = { img: P.tex(await load(`img/${id}.jpg`)), depth: P.tex(await load(`depth/${id}.png`)) };

const STEEL = await load('img/steel.png');
// ---------- overlay tools (screen space) ----------
export const G = {
  steel: STEEL, c, W, H, VERM, clamp, lerp, seg, ss, eo, vnoise, mulberry,
  petal(x, y, r, rot, a = 1, fold = 1, col = VERM) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, fold); c.globalAlpha = a; c.fillStyle = col;
    const p = new Path2D(); p.moveTo(-r * .98, r * .04); p.bezierCurveTo(-r * .62, -r * .62, r * .30, -r * .98, r * .86, -r * .50); p.bezierCurveTo(r * .97, -r * .34, r * .90, -r * .16, r * .80, -r * .05); p.bezierCurveTo(r * .96, r * .06, r * 1.0, r * .26, r * .84, r * .44); p.bezierCurveTo(r * .28, r * .92, -r * .60, r * .62, -r * .98, r * .04); c.fill(p);
    if (r > 14) { c.clip(p); const g = c.createLinearGradient(-r * .2, r * .8, r * .2, -r * .8); g.addColorStop(0, 'rgba(48,2,4,.72)'); g.addColorStop(.42, 'rgba(60,4,4,.10)'); g.addColorStop(.75, 'rgba(255,170,140,.10)'); g.addColorStop(1, 'rgba(255,206,180,.42)'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
      c.strokeStyle = 'rgba(70,6,6,.35)'; c.lineWidth = r * .022; for (const k of [-.3, -.1, .1, .3]) { c.beginPath(); c.moveTo(-r * .85, 0); c.quadraticCurveTo(0, k * r * 1.1, r * .7, k * r * .9); c.stroke(); } }
    c.restore();
  },
  drift(t, n, seed, o = {}) {   // grey blossom petals carried by the wind
    const R = mulberry(seed); for (let i = 0; i < n; i++) { const z = .4 + R() * .9, v = (o.v ?? 150) * z, y0 = R() * (H + 300), x0 = R() * (W + 400), x = ((x0 - v * t * (o.dir ?? 1) * .9 + 40 * Math.sin(t * 1.7 + i)) % (W + 400) + W + 400) % (W + 400) - 200, y = ((y0 + v * t * .55 + 30 * Math.sin(t * 2.3 + i * 2)) % (H + 300)) - 150;
      G.petal(x, y, 13 * z, t * (1 + z) + i, (o.a ?? .55) * z, .35 + .65 * Math.abs(Math.sin(t * 2.2 + i)), 'rgb(92,90,94)'); } },
  snow(t, n, seed, o = {}) { const R = mulberry(seed); for (let i = 0; i < n; i++) { const z = Math.pow(R(), 2) + .15, v = (o.v ?? 420) * (.4 + z), x = ((R() * (W + 300) - (o.wind ?? 260) * z * t + 24 * Math.sin(t * 2 + i)) % (W + 300) + W + 300) % (W + 300) - 150, y = (R() * (H + 80) + v * t) % (H + 80) - 40, r = 2 + z * (o.r ?? 8);
      c.globalAlpha = (o.a ?? .9) * (.35 + .6 * z); c.fillStyle = 'rgb(247,242,231)'; c.beginPath(); c.ellipse(x, y, r * (1 + (o.st ?? 0)), r, -.5, 0, 7); c.fill(); } c.globalAlpha = 1; },
  stroke(pts, w, p, a, seed, dry = .7, prof = 'nail') { if (a > 0 && p > 0) draw({ dry: c }, mk(pts, { w, tone: .95, dry, prof, seed, nb: 52, gapLen: w * 9 }), p, a); },
  splat(x, y, dx, dy, n, seed, r, p, a) { const R = mulberry(seed); for (let i = 0; i < n; i++) { const u = Math.pow(R(), .6), k = (R() - .5) * .7; blot(c, x + (dx - dy * k) * u * p, y + (dy + dx * k) * u * p + 160 * p * p * u, r * (.12 + Math.pow(R(), 3) * 1.6), .93 * a, Math.atan2(dy, dx), .3 + R() * .5, seed + i); } },
  title(a) { if (a <= 0) return; c.save(); c.textAlign = 'center'; c.lineJoin = 'round'; const T = (f, sp, s, y) => { c.font = f; c.letterSpacing = sp; c.globalAlpha = a; c.shadowColor = 'rgba(12,9,8,.9)'; c.shadowBlur = 30; c.lineWidth = 12; c.strokeStyle = 'rgba(16,13,12,.88)'; c.strokeText(s, 700, y); c.shadowBlur = 0; c.fillStyle = 'rgb(247,238,220)'; c.fillText(s, 700, y); };
    T('600 78px CormorantSC', '3px', 'The Samurai', 1236); T('italic 700 60px Cormorant', '1px', 'and the petal', 1310); c.restore(); },
};
function caption(t) {
  const k = TL.caps.find(k => t >= k.t0 && t < k.t1); if (!k) return;
  const inv = k.dark, y = k.y ?? 1330, big = 88; c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  const a = Math.min(clamp((t - k.t0) / .09), clamp((k.t1 - t) / .07)), s = 1 + .06 * (1 - eo(clamp((t - k.t0) / .16)));
  c.translate(W / 2, y); c.scale(s, s); c.font = `700 ${big}px Cormorant`; const lines = k.text.split('|');
  lines.forEach((l, i) => { const yy = (i - (lines.length - 1) / 2) * 92; const wd = c.measureText(l).width, f = Math.min(1, 900 / wd); c.save(); c.translate(0, yy); c.scale(f, f);
    c.globalAlpha = a; c.strokeStyle = inv ? 'rgba(16,13,12,.9)' : 'rgba(244,237,222,.94)'; c.shadowColor = inv ? 'rgba(10,8,8,.9)' : 'rgba(244,237,222,.95)'; c.shadowBlur = 26; c.lineWidth = 15; c.strokeText(l, 0, 0); c.shadowBlur = 0; c.fillStyle = inv ? 'rgb(246,239,224)' : (k.red ? VERM : 'rgb(18,15,14)'); c.fillText(l, 0, 0); c.restore(); });
  c.restore();
}
setup(TL, G);
const state = (s, t) => { const u = clamp((t - s.t0) / (s.t1 - s.t0)), d = SHOTS[s.id], e = d.ease === 'lin' ? u : lerp(u, ss(u), .6), a = d.cam[0], b = d.cam[1], mix = a.map((v, i) => lerp(v, b[i], e)), pa = d.par ?? [[.02, 0, 0], [-.02, 0, .05]];
  return { ...T[s.img], cam: mix, par: pa[0].map((v, i) => lerp(v, pa[1][i], e)), warp: d.warp, lk: d.lk ?? [.5, 0, 1.06, 1] }; };
window.DUR = TL.dur; window.EV = [{ t: 0, type: 'timeline', TL }];
window.render = t => {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
  const i = Math.max(0, TL.shots.findLastIndex(s => s.t0 <= t + 1e-6)), s = TL.shots[i], d = SHOTS[s.id], tr = d.in, o = {}; let A = state(s, t), B = null;
  if (tr && i > 0 && t < s.t0 + tr[1]) { B = A; A = state(TL.shots[i - 1], t); o.tr = [tr[0], (t - s.t0) / tr[1], tr[2] ?? .5, tr[3] ?? .5]; }
  if (d.over) Object.assign(o, d.over(t, t - s.t0, s) || {});
  c.globalAlpha = 1; if (!new URLSearchParams(location.search).has('nocap')) caption(t);
  P.draw(t, A, B, ov, o);
};
window.READY = true;
