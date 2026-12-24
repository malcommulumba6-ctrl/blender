// The samurai and the monk. Local units: height 100, soles at y=0, y down, facing right.
import { mk, draw, mass, blot } from './engine/ink.js';
import { lerp } from '/core/lib.js';
export const VERM = [176, 46, 34];

// A pen in local units: S = stroke, M = mass, B = blot. flip = -1 faces left.
export function pen(L, x, y, s, flip = 1, rot = 0, seed = 1, am = 1) {
  const co = Math.cos(rot), si = Math.sin(rot); let n = 0;
  const T = p => { const a = p[0] * co - p[1] * si, b = p[0] * si + p[1] * co; return [x + a * s * flip, y + b * s, p[2] ?? 1]; };
  return {
    T, s,
    S: (pts, o = {}) => draw(L, mk(pts.map(T), { gapLen: (o.w ?? 2) * s * 14, ...o, w: (o.w ?? 2) * s, darkDir: o.darkDir && [o.darkDir[0] * flip, o.darkDir[1]], seed: seed * 1000 + (++n) * 17 }), o.p ?? 1, (o.am ?? 1) * am),
    M: (pts, a, jit = .25, dry = false) => mass(dry ? L.dry : L.wet, pts.map(T), a * am, jit * s, seed * 9 + (++n)),
    B: (px, py, r, a, sq = 1, rt = 0, dry = false) => { const q = T([px, py]); blot(dry ? L.dry : L.wet, q[0], q[1], r * s, a * am, rt * flip, sq, seed + (++n)); },
  };
}
const mid = (a, b, t = .5) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const load = (w, tone, darkDir, o = {}) => ({ w, tone, darkDir, side: .85, brWet: true, body: .2, dry: .36, wet: .9, prof: 'robe', ...o });

export function katana(F, g, a, len, o = {}) {  // g = guard, slightly curved blade
  const d = [Math.cos(a), Math.sin(a)], n = [d[1], -d[0]], at = (u, k) => [g[0] + d[0] * u + n[0] * k, g[1] + d[1] * u + n[1] * k];
  const c = (o.curve ?? .035) * len;
  F.S([at(0, 0), at(len * .35, -c * .8), at(len * .7, -c * .8), at(len, 0)], { w: o.w ?? 1.5, tone: .96, dry: o.sheath ? .2 : .12, prof: o.sheath ? 'even' : 'nail', rough: .04 });
  F.S([at(0, 0), at(-(o.hilt ?? 11), .6)], { w: 2.1, tone: .96, dry: .3, prof: 'even' });
  F.S([at(0, 2.3), at(0, -2.3)], { w: 1.5, tone: .96, dry: .1, prof: 'even' });
}

export const SAM = {
  stand: { H: [0, -50], C: [1, -78], Hd: [3, -89], F: [[2, -50], [6, -26], [9, 0]], K: [[-2, -50], [-6, -26], [-10, 0]], aF: [[2, -76], [10, -65], [9, -53]], aB: null, wind: 1, sheath: [8, -53, 2.75] },
  slash: { H: [0, -42], C: [11, -66], Hd: [18, -75], F: [[2, -42], [22, -30], [28, 0]], K: [[-2, -42], [-20, -22], [-38, -3]], aF: [[12, -64], [25, -64], [36, -58]], aB: [[9, -65], [22, -58], [33, -56]], wind: 2.2, sheath: [6, -44, 2.7], blade: [37, -57, .02, 47] },
  walk: { H: [0, -50], C: [3, -78], Hd: [6, -88], F: [[2, -50], [9, -27], [12, 0]], K: [[-2, -50], [-7, -26], [-14, -1]], aF: [[3, -76], [8, -64], [10, -52]], aB: null, wind: 1.4, sheath: [8, -53, 2.75] },
};

export function mixPose(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t);
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => mixPose(x, b[i], t));
  if (a && b && typeof a === 'object') { const o = {}; for (const k in b) o[k] = k in a ? mixPose(a[k], b[k], t) : b[k]; return o; }
  return t < .5 ? a : b;
}
// one leg of a walk or run at phase p: hip, knee, foot
export function leg(p, hip, stride, lift) {
  const a = p * Math.PI * 2, ft = [Math.cos(a) * stride + 1, -Math.max(0, -Math.sin(a)) * lift], up = Math.max(0, -Math.sin(a));
  return [hip, [lerp(hip[0], ft[0], .5) + 3 + up * stride * .35, lerp(hip[1], ft[1], .5) - up * lift * .25], ft];
}

export function samurai(F, P) {
  const { S, M, B } = F, [hx, hy] = P.H, [cx, cy] = P.C, [dx, dy] = P.Hd, w = P.wind;
  // far arm
  if (P.aB) S(P.aB, load(7, .45, [0, 1]));
  // hakama: two wide pleated legs
  [[P.K, .3, -1], [P.F, .24, 1]].forEach(([l, a, k]) => {
    const [h, kn, ft] = l, up = ft[1] - 5;
    M([[h[0] - 6, h[1]], [kn[0] - 9 - w, kn[1]], [ft[0] - 11 - w * 2.5, up], [ft[0] - 2, up + 2.5], [ft[0] + 8, up + .5], [kn[0] + 7, kn[1]], [h[0] + 6, h[1]]], a);
    S([[h[0] - 5, h[1]], [kn[0] - 7.5 - w, kn[1]], [ft[0] - 9.5 - w * 2.5, up]], load(8, .8, [-1, 0]));
    S([[h[0] + 5, h[1]], [kn[0] + 6, kn[1]], [ft[0] + 6.5, up]], load(6, .62, [1, 0]));
    for (let i = 0; i < 3; i++) { const u = -4 + i * 3.4; S([[h[0] + u * .6, h[1] + 3], [kn[0] + u * 1.1 - w * .5, kn[1]], [ft[0] + u * 1.6 - w, up + 1]], { w: .95, tone: .8, dry: .55, prof: 'tip' }); }
    S([[ft[0] - 10 - w * 2.5, up], [ft[0] - 1, up + 2.8], [ft[0] + 7, up + .5]], { w: 1.2, tone: .85, dry: .45, prof: 'tip' });
    S([[ft[0] - 3, ft[1] - .8], [ft[0] + 6, ft[1]]], { w: 3, tone: .96, dry: .15, prof: 'nail' });
  });
  // torso
  const nape = [dx - 3.5, dy + 8], ch = [cx + 7, cy + 3];
  M([nape, [cx - 8, cy + 2], [hx - 7, hy - 6], [hx - 6, hy + 1], [hx + 7, hy], [cx + 8, cy + 10], ch, [dx + 2, dy + 8]], .34);
  S([nape, [cx - 7, cy + 3], [hx - 6.5, hy - 8], [hx - 5, hy]], load(8, .88, [-1, 0]));
  S([[dx + 1.5, dy + 8.5], ch, [cx + 7, cy + 12], [hx + 6, hy - 1]], load(5, .6, [1, 0]));
  S([[dx - 2, dy + 8], [cx + 3, cy + 6], [hx + 4, hy - 8]], { w: 1.5, tone: .92, dry: .35, prof: 'tip' });
  S([[dx + 2.5, dy + 8], [cx + 5, cy + 4], [cx + 1, cy + 12]], { w: 1.1, tone: .85, dry: .4, prof: 'tip' });
  // swords in the belt, then the belt
  const [sx, sy, sa] = P.sheath;
  if (P.blade) S([[sx, sy], [sx + Math.cos(sa) * 26, sy + Math.sin(sa) * 26 - 1], [sx + Math.cos(sa) * 50, sy + Math.sin(sa) * 50]], { w: 2.3, tone: .92, dry: .2, prof: 'even' });
  else katana(F, [sx, sy], sa, 52, { sheath: 1, w: 2.3, curve: -.05 });
  katana(F, [sx - 1, sy + 3.5], sa + .12, 27, { sheath: 1, w: 1.8, hilt: 6, curve: -.05 });
  S([[hx - 7.5, hy - 3], [hx, hy - 1.6], [hx + 8, hy - 3.5]], { w: 4.6, tone: .92, dry: .3, prof: 'even' });
  S([[hx - 7, hy - 2], [hx - 14 - w * 3, hy + 2], [hx - 19 - w * 7, hy + 8 - w * 3]], { w: 1.7, tone: .85, dry: .4, prof: 'tip' });
  // neck, face, hair
  M([[dx - 3, dy + 3], [dx + 1.6, dy + 4], [dx + 2, dy + 10], [dx - 3, dy + 10]], .2, .1);
  M([[dx - 4, dy - 5], [dx + 3.8, dy - 5.5], [dx + 5, dy], [dx + 4, dy + 5.6], [dx + 1, dy + 6], [dx - 3, dy + 2]], .11, .12);
  S([[dx + 3.6, dy - 5], [dx + 4.3, dy - 2], [dx + 5.8, dy + .6], [dx + 4.4, dy + 1.4], [dx + 4.9, dy + 3], [dx + 4, dy + 6], [dx + .5, dy + 6.4], [dx - 1.6, dy + 3.6]], { w: .85, tone: .94, dry: .25, prof: 'tip', per: 5 });
  S([[dx + 1.4, dy - 2.8], [dx + 4.4, dy - 1.9]], { w: 1.1, tone: .96, dry: .1, prof: 'nail' });
  S([[dx + 2.1, dy - .7], [dx + 4, dy - .4]], { w: .7, tone: .96, dry: .05, prof: 'nail' });
  S([[dx + 2.9, dy + 3.3], [dx + 4.6, dy + 3.1]], { w: .5, tone: .85, dry: .1, prof: 'tip' });
  M([[dx + 3.6, dy - 5], [dx + 1, dy - 8.2], [dx - 3.5, dy - 8], [dx - 6, dy - 4.5], [dx - 5.2, dy + 1.5], [dx - 3.2, dy + 4], [dx - 1.7, dy], [dx - .4, dy - 3.6]], .9, .2);
  S([[dx + 3.4, dy - 5.3], [dx, dy - 8], [dx - 4.5, dy - 6.5], [dx - 5.5, dy]], { w: 2.6, tone: .95, dry: .4, prof: 'brush' });
  M([[dx - 4.5, dy - 6], [dx - 6.5, dy - 10], [dx - 4.5, dy - 11.6], [dx - 1.8, dy - 10], [dx - 1.6, dy - 7]], .94, .2);
  S([[dx - 4.5, dy - 10.5], [dx - 9, dy - 9.6], [dx - 12 - w, dy - 5], [dx - 13 - w * 3, dy + 1.5]], { w: 3.2, tone: .95, dry: .55, prof: 'brush' });
  S([[dx - 5.6, dy - 8.6], [dx - 1.6, dy - 8]], { w: 1, tone: .5, dry: .1, prof: 'even' });
  for (let i = 0; i < 2; i++) S([[dx - 4.6, dy + 1 + i * 1.5], [dx - 6 - w, dy + 4 + i * 1.5], [dx - 6 - w * (2.4 - i), dy + 8 + i]], { w: .7, tone: .9, dry: .5, prof: 'tip' });
  // near arm: wide sleeve and hand
  const [s, e, h] = P.aF, wr = mid(e, h, .55);
  M([[s[0] - 4, s[1]], [s[0] + 3.5, s[1] - 1], [e[0] + 3, e[1] - 2], [wr[0] + 1.5, wr[1] - 3], [wr[0] - 1, wr[1] + 4.5], [e[0] - 4 - w * 3, e[1] + 9], [e[0] - 6 - w, e[1]]], .4);
  S([[s[0], s[1] - 1], [e[0] + .5, e[1] - 1], wr], load(7, .85, [.5, -1], { prof: 'brush' }));
  S([[e[0] - 5 - w, e[1]], [e[0] - 4 - w * 3, e[1] + 9], [wr[0] - .5, wr[1] + 4]], { w: 1.4, tone: .9, dry: .4, prof: 'tip' });
  S([wr, h], { w: 2.7, tone: .3, wet: .8, dry: .05, prof: 'even' });
  S([[wr[0] + .8, wr[1] - 1], [h[0] + 1.8, h[1] - .5], [h[0] + .6, h[1] + 1.8]], { w: .7, tone: .92, dry: .2, prof: 'tip' });
  if (P.blade) { const [bx, by, ba, bl] = P.blade; katana(F, [bx, by], ba, bl, { w: 1.9 }); }
}

// Old monk: bald, white beard, long robe, broom. Bent, facing right.
export function monk(F, o = {}) {
  const { S, M } = F, sw = o.sweep ?? 0;
  const dx = 9, dy = -71;
  if (o.broom !== false) {
    S([[4, -58], [18 + sw, -32], [30 + sw * 2, -8]], { w: 1.3, tone: .9, dry: .3, prof: 'even' });
    for (let i = 0; i < 11; i++) S([[29 + sw * 2, -9], [32 + i * .7 + sw * 2, -4], [29 + i * 2.1 + sw * 3, 0]], { w: 1, tone: .8, dry: .55, prof: 'tip' });
  }
  M([[2, -66], [-8, -60], [-13, -40], [-15, -3], [-2, 0], [12, -3], [11, -30], [12, -50], [8, -62]], .15);
  S([[3, -66], [-8, -58], [-12, -36], [-14, -3]], load(9, .62, [-1, 0]));
  S([[8, -62], [11, -46], [9, -24], [12, -3]], load(6, .42, [1, 0]));
  for (const k of [-6, 0, 5]) S([[k * .5, -38], [k * .9, -18], [k * 1.3, -4]], { w: .9, tone: .7, dry: .6, prof: 'tip' });
  S([[-15, -3], [-2, .8], [12, -3]], { w: 1.1, tone: .8, dry: .45, prof: 'tip' });
  S([[-2, -.5], [5, 0]], { w: 2.5, tone: .94, dry: .2, prof: 'nail' }); S([[8, -1], [14, 0]], { w: 2.3, tone: .94, dry: .2, prof: 'nail' });
  S([[-3, -65], [5, -52], [-9, -34]], { w: 1.6, tone: .85, dry: .4, prof: 'tip' });
  S([[1, -61], [10, -54], [17 + sw * .4, -39]], load(8, .5, [0, 1], { prof: 'brush' }));
  M([[4, -58], [12, -55], [18 + sw * .4, -38], [9, -39]], .15);
  S([[4, -52], [8, -40], [17 + sw * .4, -37]], { w: 1.1, tone: .8, dry: .4, prof: 'tip' });
  // head
  M([[dx - 6, dy], [dx - 4, dy - 6], [dx + 1, dy - 7.5], [dx + 5, dy - 4], [dx + 6, dy + 1], [dx + 3, dy + 6], [dx - 3, dy + 6]], .1, .1);
  S([[dx - 5, dy + 5], [dx - 6.4, dy], [dx - 4, dy - 6], [dx + 1, dy - 7.6], [dx + 5, dy - 4], [dx + 5.4, dy - 1], [dx + 7.2, dy + 1.5], [dx + 5.4, dy + 2.4]], { w: .95, tone: .9, dry: .3, prof: 'tip', per: 5 });
  S([[dx + 2, dy - 1.6], [dx + 5.4, dy - 1.4]], { w: 1.1, tone: .55, dry: .4, prof: 'nail' });
  S([[dx + 2.4, dy + .4], [dx + 3.6, dy + 1], [dx + 4.8, dy + .4]], { w: .6, tone: .94, dry: .05, prof: 'tip' });
  S([[dx - 2, dy], [dx - 3, dy + 2], [dx - 1.6, dy + 3]], { w: .7, tone: .8, dry: .2, prof: 'tip' });
  for (let i = 0; i < 5; i++) S([[dx + 4.6 - i * 1.1, dy + 4], [dx + 5.6 - i * .9, dy + 10], [dx + 3.5 - i * .5, dy + 17 - i]], { w: .8, tone: .5, dry: .5, prof: 'tip' });
}

// Vermilion petal
export function petal(L, x, y, r, rot = 0, a = 1) {
  const c = L.cc; c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = `rgb(${VERM.join(',')})`;
  c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r * .6, -r * .75, r * .5, -r * .8, r, -r * .2); c.lineTo(r * .8, r * .02); c.lineTo(r * .98, r * .22);
  c.bezierCurveTo(r * .4, r * .62, -r * .5, r * .5, -r, 0); c.fill(); c.restore();
}
