// Shots of the film. Each draws one moment of its shot into layer set A and returns compositor options.
import { mk, draw, mass, blot } from './engine/ink.js';
import { mountainLayer, ridgeFn, cun, vn2 } from './engine/land.js';
import { layerSet } from './engine/comp.js';
import { mulberry, lerp, clamp, seg, ss, eo } from '/core/lib.js';
import { HIT, TT } from './story.js';
import { pen, samurai, monk, petal, SAM, VERM, mixPose, leg } from './figures.js';
const W = 1080, H = 1920;
const line = (A, p, o) => draw(A.ink, mk(p, o), o.p ?? 1, o.am ?? 1);
const on2 = t => Math.floor(t * 12 + 1e-6) / 12;                                   // figures step on twos
const key = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return lerp(K[i - 1][1], K[i][1], (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
// Camera: world point (cx, cy) at the centre of the frame, zoom z. Returns the paper offset, so the paper travels with the world.
function cam(A, z = 1, cx = 540, cy = 960) { cx = clamp(cx, 540 / z, 1080 - 540 / z); cy = clamp(cy, 960 / z, 1920 - 960 / z); const tx = 540 - cx * z, ty = 960 - cy * z; A.xf(z, tx, ty); return [-tx, -ty, z]; }
// Parts that never change are painted once (at q times size) and reused.
const CACHE = {};
function still(A, id, q, fn, w = W) {
  const l = CACHE[id] ??= (() => { const l = layerSet(Math.round(w * q), Math.round(H * q)); l.xf(q, 0, 0); fn(l); return l; })();
  A.cw.drawImage(l.wet, 0, 0, w, H); A.cd.drawImage(l.dry, 0, 0, w, H); A.cc.drawImage(l.col, 0, 0, w, H);
}

function range(A, pk, base, o) {
  const ridge = ridgeFn(pk, base, o.seed, o.rough ?? 40);
  A.cw.drawImage(mountainLayer({ W, H, ridge, depth: o.depth, tone: o.tone, rim: o.rim ?? .6, rimW: o.rimW ?? 18, mist: o.mist ?? .5, seed: o.seed }), 0, 0);
  if (o.cun) cun(A.ink, { ridge, x0: o.x0 ?? 0, x1: o.x1 ?? W, tone: o.tone, seed: o.seed, cun: o.cun, moss: o.moss ?? 2, cunLen: o.cunLen ?? 2, cunW: 1.6, cunDepth: o.cunDepth ?? 3, mossR: 1.6 });
  return ridge;
}
function ground(A, y, seed, tone = .5, x0 = -60, x1 = W + 60) {
  const R = mulberry(seed);
  line(A, [[x0, y + 26], [lerp(x0, x1, .3), y + 4], [lerp(x0, x1, .65), y + 14], [x1, y - 8]], { w: 70, tone, darkDir: [0, -1], side: .8, brWet: true, body: .2, dry: .6, wet: .9, prof: 'tip', seed });
  for (let i = 0; i < 12; i++) { const x = lerp(x0, x1, R()), yy = y + 20 + R() * 90, l = 60 + R() * 220; line(A, [[x, yy], [x + l * .5, yy - 5], [x + l, yy + 3]], { w: 4 + R() * 9, tone: tone * .9, dry: .7, prof: 'tip', seed: seed * 40 + i }); }
}
function splat(A, x, y, dx, dy, n, seed, r = 9, pr = 1, am = 1) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) { const u = Math.pow(R(), .7), sp = (R() - .5) * .5; blot(A.cd, x + (dx - dy * sp) * u * pr, y + (dy + dx * sp) * u * pr + 130 * pr * pr * u, r * (.15 + Math.pow(R(), 3) * 1.5), .9 * am, Math.atan2(dy, dx), .35 + R() * .5, seed + i); }
}
function dust(A, y, x0, x1, seed) { const R = mulberry(seed); for (let i = 0; i < 9; i++) { const x = lerp(x0, x1, R()), l = 120 + R() * 300; line(A, [[x, y - R() * 40], [x + l, y - R() * 60]], { w: 6 + R() * 16, tone: .35, dry: .8, prof: 'tip', seed: seed + i }); } }

// 1. A black page, cut open. In the cut: his eyes, following one falling petal.
export function cut(A, t) {
  const paper = cam(A, 1 + .07 * ss(seg(t, 0, 5.3)), 540, 990);
  const run = seg(t, .1, .3), grow = .1 + .9 * eo(seg(t, .3, .85)) + 9 * Math.pow(seg(t, 5.3, 5.7), 2), eyesA = 1 - seg(t, 5.3, 5.55);
  for (const c of [A.cw, A.cd]) { c.fillStyle = 'rgba(0,0,0,.9)'; c.fillRect(-80, -80, W + 160, H + 160); }
  const cy = x => 1010 - (x - 540) * .2, xe = -60 + 1200 * run, R = mulberry(4);
  for (const c of [A.cw, A.cd]) {
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.globalAlpha = 1; c.beginPath();
    const h = (u, k, sd) => k * grow * Math.pow(Math.max(0, Math.sin(Math.PI * lerp(.1 + u * .86, .5, clamp(grow - 1)))), .7) + (vn2(u * 42, sd) - .5) * 14 * Math.min(1, grow);
    for (let i = 0; i <= 60; i++) { const u = i / 60, x = -60 + u * (xe + 60); i ? c.lineTo(x, cy(x) - h(u, 175, 2)) : c.moveTo(x, cy(x) - h(u, 175, 2)); }
    for (let i = 60; i >= 0; i--) { const u = i / 60, x = -60 + u * (xe + 60); c.lineTo(x, cy(x) + h(u, 150, 9)); }
    c.fill();
  }
  for (let i = 0; i < 26; i++) {
    const sg = R() < .5 ? -1 : 1, off = sg * (150 + R() * 75) * Math.min(grow, 4), x = -60 + R() * 500, l = 350 + R() * 700, w = 4 + R() * 12;
    for (const c of [A.cw, A.cd]) draw({ dry: c }, mk([[x, cy(x) + off], [x + l, cy(x + l) + off * .82]], { w, tone: 1, dry: .6, prof: 'tip', seed: 70 + i }), clamp(run * 1.6 - i / 60));
  }
  for (const c of [A.cw, A.cd]) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  // the petal's path; the eyes track it
  const pt = seg(t, 2.9, 5.2), px = 770 - 150 * pt + 55 * Math.sin(pt * 9), py = -80 + 2150 * pt;
  const tw = on2(t), lookK = seg(tw, 2.9, 3.3) * (1 - seg(tw, 4.9, 5.2)), look = [lerp(0, clamp((px - 540) / 110, -2.4, 2.4), lookK), lerp(0, clamp((py - 1010) / 260, -1.8, 1.8), lookK)];
  const shut = clamp(1 - seg(tw, .95, 1.15) + Math.max(0, 1 - Math.abs(tw - 2.6) / .12)), squint = .22 * seg(tw, 1.6, 2.2) * (1 - seg(tw, 2.9, 3.1));
  const c0 = Math.max(shut, squint);
  const F = pen(A.ink, 540, 1010, 10, 1, -.197, 5, eyesA), { S, M, B } = F;
  for (const k of [-1, 1]) {
    const f = (x, y) => [k * x, y], bd = squint * 5, L = (o, c) => lerp(o, c, c0);
    S([f(7, -4.2 + bd), f(18, -8.6 + bd), f(34, -8.4 + bd * .5)], { w: 5.4, tone: .96, dry: .42, wet: .2, prof: 'nail' });
    M([f(10, L(2.4, 4)), f(16, L(-1.6, 4)), f(25, L(-1.4, 4)), f(32, L(1, 3)), f(25, 4.2), f(15, 4.4)], .08, .1);
    if (c0 < .8) { M([[k * 19.5 + look[0] - 3.2, L(-1.7, 4)], [k * 19.5 + look[0] + 3.2, L(-1.7, 4)], [k * 19.5 + look[0] + 3.3, 2 + look[1] * .4], [k * 19.5 + look[0] + 1.8, 4.5], [k * 19.5 + look[0] - 1.8, 4.6], [k * 19.5 + look[0] - 3.3, 2 + look[1] * .4]], .93, .08, true); }
    S([f(8.5, L(3.2, 3.6)), f(15, L(-1.8, 4.6)), f(24, L(-2, 4.9)), f(33.5, L(1.6, 2.4))], { w: 1.9, tone: .96, dry: .15, prof: 'brush' });
    S([f(12, 4.6), f(20, 5.8), f(29, 3.6)], { w: .7, tone: .8, dry: .4, prof: 'tip' });
    S([f(13, 8.6), f(20, 9.6), f(28, 7.4)], { w: 1.2, tone: .3, wet: .9, dry: .2, prof: 'tip' });
    S([f(3.2, -5), f(3.8, -1)], { w: .9, tone: .7, dry: .4, prof: 'tip' });
    S([f(3.6, 2), f(4.4, 8), f(6, 13)], { w: 2.4, tone: .25, wet: 1, dry: .1, prof: 'tip' });
  }
  if (c0 < .4) { const c = A.cc; c.fillStyle = `rgba(240,232,214,${eyesA})`; for (const k of [-1, 1]) { const q = F.T([k * 19.5 + look[0] + 1.1, .7 + look[1] * .5]); c.beginPath(); c.arc(q[0], q[1], 6, 0, 7); c.fill(); } }
  if (pt > 0 && pt < 1) petal(A, px, py, 30, .4 + Math.sin(pt * 9) * .8 + pt * 2);
  return { bleed: 4, paper };
}

// 2. Standing among planted swords.
const SW = [[110, 1530, .1, 5.6], [235, 1460, -.16, 4.2], [330, 1540, .22, 5], [820, 1475, -.1, 4.4], [905, 1560, .2, 6], [1010, 1490, -.2, 4.6], [700, 1590, .12, 5.4], [40, 1600, -.2, 6.6]];
function plant(A, [x, y, a, s], i, t) {
  const F = pen(A.ink, x, y, s, 1, a, 60 + i); F.S([[0, 3], [.6, -20], [0, -44]], { w: 1.9, tone: .85, dry: .3, prof: 'even' }); F.S([[-4, -44], [4, -44]], { w: 2, tone: .96, dry: .1, prof: 'even' }); F.S([[0, -44], [0, -58]], { w: 2.6, tone: .96, dry: .35, prof: 'even' });
  if (i % 3 === 0) { const q = k => Math.sin(t * 6 - k + i) * k; F.S([[0, -57], [-7, -55 + q(1)], [-14, -53 + q(1.8)], [-21, -52 + q(2.6)]], { w: 1.6, tone: .7, dry: .5, prof: 'tip' }); } F.B(0, 2, 4, .4, .3);
}
const REST = { ...SAM.stand, aF: [[2, -76], [3, -61], [6, -47]] };
export function field(A, t) {
  const t2 = on2(t), paper = cam(A, 1 + .09 * ss(seg(t, 5.7, 9.6)), 540, 1010);
  still(A, 'field', 1.1, l => { range(l, [[180, 330, 200], [560, 200, 260], [930, 420, 210]], 1190, { depth: 520, tone: .15, seed: 4, mist: .8, rim: .35 }); ground(l, 1500, 21, .55); });
  SW.slice(0, 6).forEach((s, i) => plant(A, s, i, t2));
  const P = mixPose(REST, SAM.stand, ss(seg(t2, 8.3, 8.8))), br = Math.sin(t2 * 2.1) * .5;
  samurai(pen(A.ink, 540, 1545, 9.6, 1, 0, 2), { ...P, wind: 1.1 + .5 * Math.sin(t2 * 2.7) + .25 * Math.sin(t2 * 5.3), C: [P.C[0], P.C[1] + br * .5], Hd: [P.Hd[0], P.Hd[1] + br * .6] });
  SW.slice(6).forEach((s, i) => plant(A, s, i + 7, t2));
  const r = seg(t, 5.7, 6.9);
  return { paper, rev: r < 1 ? [540, 1250, 2900 * Math.pow(r, 1.3) + 1, 1] : null };
}

// 3. Running through shadow swordsmen: three strokes.
const HX = (() => { const [a, b, c] = HIT, K = [[9.3, -160], [a - .07, 640], [a + .15, 715], [b - .07, 1400], [b + .15, 1480], [c - .07, 2180], [c + .2, 2290], [c + .7, 2480], [15.5, 2500]];
  return t => { let x = 0; for (let i = -3; i <= 3; i++) x += key(t + i * .035, K); return x / 7; }; })();
function shadowLegs(A, x, y, s, seed, am, rot = 0, st = 0) {
  const { S, M } = pen(A.ink, x, y, s, -1, rot, seed, am);
  M([[-7, -48], [-13 - st, -20], [-19 - st, -3], [-5 - st, -4], [0, -26], [9 + st, -3], [21 + st, -2], [13 + st, -22], [8, -50]], .7, .4);
  S([[-7, -47], [-12 - st, -22], [-17 - st, -3]], load2(8, .85, [-1, 0])); S([[7, -48], [12 + st, -24], [17 + st, -3]], load2(8, .8, [1, 0]));
  S([[-15 - st, 0], [-8 - st, 0]], { w: 3, tone: .95, dry: .2, prof: 'nail' }); S([[12 + st, 0], [22 + st, 0]], { w: 3, tone: .95, dry: .2, prof: 'nail' });
}
function shadowTorso(A, x, y, s, rot, seed, am, arm = 0) {
  const { S, M } = pen(A.ink, x, y, s, -1, rot, seed, am), hx = 24 - arm * 10, hy = -30 - arm * 16;
  M([[-8, 0], [-11, -16], [-8, -30], [3, -31], [10, -22], [9, -2]], .7, .4); S([[-8, 0], [-11, -16], [-7, -30]], load2(8, .85, [-1, 0]));
  M([[-3, -31], [-4, -39], [0, -43], [5, -40], [5, -32]], .85, .25);
  S([[-10, -38], [1, -45.5], [13, -37]], { w: 4.4, tone: .95, dry: .3, prof: 'lens' });
  S([[4, -26], [16, -24 - arm * 6], [hx, hy]], load2(6, .85, [0, 1])); S([[hx, hy], [hx + 26 - arm * 22, hy - 22 - arm * 16]], { w: 1.5, tone: .95, dry: .1, prof: 'nail' });
}
export function duel(A, t) {
  const t2 = on2(t), X = HX(t), X2 = HX(t2), S0 = 7.6, tx = 300 - X, back = (par, fn) => { A.xf(1, tx * par - 60, 0); fn(); };
  back(.12, () => still(A, 'dfar', 1, l => l.cw.drawImage(mountainLayer({ W: 1800, H, ridge: ridgeFn([[200, 300, 200], [700, 190, 240], [1150, 380, 210], [1600, 260, 230]], 1180, 14, 40), depth: 480, tone: .13, rim: .35, rimW: 18, mist: .8, seed: 14 }), 0, 0), 1800));
  back(.4, () => still(A, 'dcrowd', 1, l => { const R = mulberry(12); for (let i = 0; i < 22; i++) { const x = 60 + i * 102 + R() * 50, y = 1345 + R() * 40, s = 2 + R() * .7, r = (R() - .5) * .1; shadowLegs(l, x, y, s, 600 + i, .3); shadowTorso(l, x, y - 46 * s, s, r, 700 + i, .3, R()); } }, 2300));
  A.xf(1, tx, 0);
  for (let k = Math.floor((X - 400) / 1000); k <= Math.floor((X + 900) / 1000); k++) { A.xf(1, tx + k * 1000, 0); still(A, 'dground', 1, l => { ground(l, 1460, 31, .45, 20, 1160); dust(l, 1440, 60, 800, 5); }, 1200); }
  A.xf(1, tx, 0);
  let up = 0, sl = 0, ba = 3.35, hand = [-6, -50];
  HIT.forEach((h, i) => {
    const ex = HX(h) + 560 + (i === 1 ? 20 : 0), s = [6.4, 6, 6.9][i], k = seg(t2, h, h + .95), am = 1 - ss(seg(t2, h + .3, h + 1)), near = ss(seg(t2, h - .5, h));
    if (am > 0 && ex + tx > -300 && ex + tx < 1500) {
      const x = ex + 90 * (1 - near);
      shadowLegs(A, x, 1475 + 20 * k, s, 41 + i * 10, am, .5 * k * k, 2 * near);
      if (k === 0) shadowTorso(A, x, 1475 - 46 * s, s, .06, 45 + i * 10, 1, near);
      else shadowTorso(A, x + 60 + 190 * k, 1475 - 46 * s - 70 * Math.sin(Math.min(1, k * 1.4) * Math.PI) + 200 * k * k, s, .35 + 1.1 * k, 45 + i * 10, am, 1);
      if (k > 0) { const pr = eo(seg(t, h, h + .5)); splat(A, x - 30, 1100, 300, -300, 44, 9 + i, 14, pr, am); splat(A, x - 40, 1130, 340, 40, 26, 19 + i, 9, pr, am); }
    }
    // his sword: trailing, overhead, down, and round behind him again
    const last = i === HIT.length - 1, end = last ? 99 : h + .22;
    if (t2 > h - .34 && (last || t2 < h + .5)) {
      ba = key(t2, [[h - .34, 3.35], [h - .1, 4.5], [h, 6.3], [end, 6.33], [end + .26, 3.35 + 2 * Math.PI]]);
      const K = (a, b, c, d) => key(t2, [[h - .34, a], [h - .1, b], [h, c], [end, c], [end + .26, d]]); hand = [K(-6, 15, 36, -6), K(-50, -94, -57, -50)];
      sl = key(t2, [[h - .2, 0], [h, 1], [end, 1], [end + .22, 0]]);
    }
  });
  const p = X2 / 700, w = 2.2 + .5 * Math.sin(t2 * 9);
  const runP = { H: [0, -47 + 2 * Math.abs(Math.sin(p * 2 * Math.PI))], C: [10, -72], Hd: [16, -82], F: leg(p, [2, -46], 26, 17), K: leg(p + .5, [-2, -46], 26, 17), wind: w, sheath: [6, -48, 2.75] };
  const P = mixPose(runP, { ...SAM.slash, wind: w }, sl), sh = [P.C[0] + 1, P.C[1] + 2];
  P.aF = [sh, [lerp(sh[0], hand[0], .5) + 1, lerp(sh[1], hand[1], .5) + 6 * (hand[1] > -80 ? 1 : -.4)], hand]; P.aB = sl > .6 ? [[sh[0] - 2, sh[1] + 1], [lerp(sh[0], hand[0], .55), lerp(sh[1], hand[1], .5) + 6], [hand[0] - 3, hand[1] + 2]] : null;
  P.blade = [hand[0] + Math.cos(ba) * 1.5, hand[1] + Math.sin(ba) * 1.5, ba, 47];
  HIT.forEach((h, i) => { const am = 1 - seg(t, h + .12, h + .6); if (t > h - .09 && am > 0) { const b = HX(h); line(A, [[b - 90, 800], [b + 180, 640], [b + 500, 740], [b + 660, 1090]], { w: 105, tone: .82, dry: .7, prof: 'nail', seed: 77 + i, nb: 44, p: seg(t, h - .09, h + .04), am }); } });
  samurai(pen(A.ink, X2, 1480, S0, 1, 0, 3), P);
  const sk = HIT.reduce((a, h) => a + (t >= h ? Math.max(0, 1 - (t - h) / .25) : 0), 0);
  return { bleed: 5, paper: [-tx, 0, 1], shake: [Math.sin(t * 90) * 9 * sk, Math.cos(t * 77) * 9 * sk] };
}
const load2 = (w, tone, darkDir) => ({ w, tone, darkDir, side: .8, brWet: true, body: .3, dry: .55, wet: .9, prof: 'robe' });

// 4. The climb.
const crag = (peaks, base, seed, rough) => x => { let y = 0; for (const [px, h, w] of peaks) { const d = Math.abs(x - px) / w; y = Math.max(y, h * Math.exp(-Math.pow(d, 1.25))); }
  return base - y - (vn2(x * .012 + seed, 1) - .5) * rough * (.4 + y / 900) - (vn2(x * .05 + seed, 4) - .5) * rough * .35; };
function layer(A, ridge, o) { A.cw.drawImage(mountainLayer({ W, H, ridge, rim: .7, rimW: 22, mist: .4, ...o }), 0, 0); }
function climbBack(A) {
  layer(A, crag([[250, 520, 130], [60, 330, 120], [980, 420, 120]], 1130, 3, 50), { depth: 560, tone: .15, rim: .35, seed: 12, mist: .7 });
  const pk = crag([[690, 960, 190], [905, 560, 120], [480, 470, 100]], 1500, 9, 60);
  layer(A, pk, { depth: 1000, tone: .5, rim: .8, rimW: 34, seed: 7, mist: .45 });
  // hemp-fibre texture: short strokes that fall away from the ridge on both sides of the peak
  const R = mulberry(7);
  for (let i = 0; i < 64; i++) { const x = 470 + R() * 500, side = x < 690 ? -1 : 1, y = pk(x) + 18 + Math.pow(R(), 1.5) * 330, l = 50 + R() * 80; line(A, [[x, y], [x + side * l * .16, y + l * .5], [x + side * l * .42, y + l]], { w: 9 + R() * 12, tone: .34 + R() * .3, darkDir: [-1, 0], side: .7, brWet: true, body: .2, dry: .62, wet: .8, prof: 'tip', seed: 900 + i, am: Math.max(.2, 1 - (y - pk(x)) / 420) }); }
  for (let i = 0; i < 34; i++) { const x = 480 + R() * 480, y = pk(x); for (let k = 0; k < 3; k++) blot(A.cw, x + (R() - .5) * 18, y + R() * 9, 2 + R() * 4, .85, R() * 3, .65, i * 3 + k); }
  // a small roof on the summit: where he is going
  { const { S } = pen(A.ink, 690, pk(690) + 16, 3.8, 1, 0, 70); S([[-12, -9], [0, -17], [12, -9]], { w: 3, tone: .95, dry: .25, prof: 'lens' }); for (const k of [-6, 6]) S([[k, -9], [k, 0]], { w: 1.4, tone: .9, dry: .2, prof: 'even' }); }
  const fr = HILL;
  layer(A, fr, { depth: 600, tone: .72, rim: 1, rimW: 34, seed: 23, mist: .25 });
  for (let i = 0; i < 46; i++) { const x = R() * W, y = fr(x) + 10 + R() * 110, l = 50 + R() * 90, k = x < 600 ? -1 : 1; line(A, [[x, y], [x + k * l * .4, y + l * .4], [x + k * l * .6, y + l]], { w: 10 + R() * 14, tone: .5 + R() * .3, darkDir: [-1, 0], side: .7, brWet: true, body: .2, dry: .6, wet: .8, prof: 'tip', seed: 1200 + i }); }
  for (let i = 0; i < 40; i++) { const x = R() * W, y = fr(x); for (let k = 0; k < 3; k++) blot(A.cw, x + (R() - .5) * 20, y + R() * 8, 2.5 + R() * 5, .9, R() * 3, .6, i * 5 + k); }
}
const HILL = crag([[600, 400, 330], [1120, 200, 260]], 1650, 23, 60);
export function climb(A, t) {
  const t2 = on2(t), k = ss(seg(t, 14.7, 18.3)), paper = cam(A, lerp(1.75, 1, k), lerp(360, 540, k), lerp(1330, 960, k));
  still(A, 'climb', 1.6, climbBack);
  for (let i = 0; i < 5; i++) { const bx = 250 + i * 34 + (i % 2) * 14 + (t - 14) * 26, by = 720 + (i * 37) % 60 - (t - 14) * 9, f = Math.sin(t2 * 9 + i) * 5; line(A, [[bx - 13, by - 6 - f], [bx, by], [bx + 14, by - 8 - f]], { w: 3, tone: .7, dry: .2, prof: 'tip', seed: 500 + i, am: ss(seg(t, 16.7, 17.3)) }); }
  const x = 235 + (t2 - 14.3) * 34, p = (t2 - 14.3) * .95;
  samurai(pen(A.ink, x, HILL(x) * .5 + HILL(x + 8) * .25 + HILL(x - 8) * .25 + 8, 1.7, 1, 0, 4), { ...SAM.walk, C: [5, -77], Hd: [9, -87], F: leg(p, [2, -50], 12, 7), K: leg(p + .5, [-2, -50], 12, 7), wind: 1.5 + .4 * Math.sin(t2 * 4) });
  return { bleed: 6, paper };
}

function plum(A, x, y, s, seed, flip = 1) {
  const F = pen(A.ink, x, y, s, flip, 0, seed), { S, B } = F, R = mulberry(seed);
  const tr = [[0, 4], [-7, -22], [6, -46], [-4, -72], [12, -96], [4, -122]];
  S(tr, { w: 15, tone: .85, darkDir: [1, 0], side: .8, brWet: true, body: .5, dry: .4, wet: .8, prof: 'press' }); S(tr.map(p => [p[0] + 3, p[1]]), { w: 6, tone: .94, dry: .5, prof: 'press' });
  const br = [[[6, -46], [-20, -58], [-36, -84], [-62, -92]], [[-4, -72], [-26, -96], [-34, -122], [-58, -134]], [[12, -96], [30, -112], [36, -136], [54, -148]], [[4, -122], [-10, -142], [-8, -166]], [[-36, -84], [-52, -78], [-76, -84]], [[4, -122], [18, -146], [16, -170]]];
  br.forEach(b => S(b, { w: 5, tone: .92, dry: .5, wet: .15, prof: 'nail' }));
  for (const b of br) for (let i = 0; i < 7; i++) {
    const u = .3 + R() * .7, k = Math.min(b.length - 2, Math.floor(u * (b.length - 1))), f = u * (b.length - 1) - k, px = lerp(b[k][0], b[k + 1][0], f) + (R() - .5) * 8, py = lerp(b[k][1], b[k + 1][1], f) + (R() - .5) * 8;
    for (let j = 0; j < 5; j++) { const a = j * 1.256 + R(); B(px + Math.cos(a) * 1.9, py + Math.sin(a) * 1.9, 1.5, .24, .8, a); } B(px, py, .6, .95, 1, 0, true);
  }
}
// 5. The summit.
export function summit(A, t) {
  const t2 = on2(t), paper = cam(A, 1 + .035 * ss(seg(t, 19.1, 23.6)), 540, 1100);
  still(A, 'summit', 1.05, l => { range(l, [[200, 240, 160], [620, 150, 180]], 1080, { depth: 420, tone: .12, seed: 31, mist: .9, rim: .35 }); ground(l, 1450, 51, .6); plum(l, 880, 1450, 5.6, 6); });
  const sw = Math.sin((t2 - 19) * 3.1) * 2.6;
  monk(pen(A.ink, 640, 1470, 5.2, -1, 0, 7), { sweep: sw });
  const v = Math.cos((t2 - 19) * 3.1); if (v > .2) for (let i = 0; i < 4; i++) line(A, [[455 - i * 13 - v * 18, 1462 - i * 5], [425 - i * 18 - v * 34, 1450 - i * 9]], { w: 4, tone: .45, dry: .6, prof: 'tip', seed: 520 + i, am: v });
  const T0 = 21.6, x = t2 < T0 ? 205 - (T0 - t2) * 150 : 205, p = x / 175, still2 = ss(seg(t2, T0 - .35, T0));
  const W1 = { ...SAM.walk, F: leg(p, [2, -50], 14, 7), K: leg(p + .5, [-2, -50], 14, 7) };
  samurai(pen(A.ink, x, 1500, 5.8, 1, 0, 8), { ...mixPose(W1, { ...SAM.stand, aF: SAM.walk.aF }, still2), wind: 1.1 + .3 * Math.sin(t2 * 2.3) });
  const d = Math.max(0, t - 22.9); petal(A, 470 - 60 * d + 25 * Math.sin(d * 5), 1010 + 90 * d * (1 + d), 20, .5 + Math.sin(t * 2.5) * .12 + d * 1.5);
  return { paper };
}

// 6. Hand on the hilt; the petal falls.
export function hilt(A, t) {
  const paperX = cam(A, 1 + .1 * ss(seg(t, 23.6, 26.4)), 560, 1040), sd = 1.8 * eo(seg(t, 25.05, 25.17)) + 17 * Math.pow(seg(t, 26.2, 26.4), 1.5);
  const F = pen(A.ink, 540, 1150, 10, 1, 0, 9), { S, M } = F, ld = (w, t, d, o = {}) => ({ w, tone: t, darkDir: d, side: .85, brWet: true, body: .2, dry: .4, wet: .9, prof: 'robe', ...o });
  const paper = pts => { for (const x of [A.cw, A.cd]) { x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; x.fillStyle = '#000'; x.beginPath(); pts.map(F.T).forEach((q, j) => j ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.fill(); x.globalCompositeOperation = 'source-over'; } };
  // body: pale kimono, belt, first pleats of the hakama
  M([[-60, -70], [-16, -70], [-6, -30], [-4, 20], [6, 80], [-60, 80]], .2, .6);
  S([[-14, -72], [-5, -34], [-4, 8]], ld(12, .7, [1, 0])); S([[-4, 24], [2, 50], [8, 80]], ld(16, .75, [1, 0]));
  for (const k of [-46, -32, -18]) S([[k, 28], [k + 5, 52], [k + 9, 80]], { w: 2, tone: .75, dry: .55, prof: 'tip' });
  S([[-62, 16], [-30, 19], [-1, 15]], { w: 15, tone: .92, dry: .36, prof: 'even' });
  // sword: sheath, guard, wrapped hilt
  const a = -.42, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], at0 = (u, k = 0) => [-6 + d[0] * u + n[0] * k, 12 + d[1] * u + n[1] * k], at = (u, k = 0) => at0(u + sd, k);
  S([at0(-62, 3), at0(-28, 1), at0(5)], { w: 6.6, tone: .96, dry: .12, prof: 'even' });
  if (sd > .1) { const b = [at0(4.5, -2.4), at0(6 + sd, -2.4), at0(6 + sd, 2.4), at0(4.5, 2.4)]; paper(b); S([b[0], b[1]], { w: .7, tone: .95, dry: .1, prof: 'even' }); S([b[3], b[2]], { w: 1.1, tone: .95, dry: .1, prof: 'even' }); }
  S([at(8), at(60)], { w: 7.4, tone: .9, dry: .1, wet: .2, prof: 'even', rough: .03 });
  const c = A.cd; c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 7; i++) { const p = [at(10 + i * 7, 0), at(13 + i * 7, -2.5), at(16 + i * 7, 0), at(13 + i * 7, 2.5)].map(F.T); c.globalAlpha = .85; c.beginPath(); p.forEach((q, j) => j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.fill(); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  S([at(59.5, -4), at(61.5, 0), at(59.5, 4)], { w: 3.4, tone: .96, dry: .1, prof: 'even' });
  // hand: one pale shape closed around the hilt, four knuckles, fingertips below
  const hand = [[-8, -24], [6, -33], at(28, -11), at(37, -8), at(40, -2), at(39, 6), at(35, 8.5), at(17, 8.5), at(13, 5), at(12, -5), [-4, -8]];
  paper(hand); M(hand, .1, .2);
  S([[4, -34], at(24, -13), at(34, -9.6), at(39.5, -4)], { w: 1.9, tone: .94, dry: .22, prof: 'brush' });
  S([[-6, -10], at(9, -9), at(16, -6.5), at(24, -6.5), at(28, -4), at(24, -2.4), at(15, -2)], { w: 1.7, tone: .94, dry: .2, prof: 'tip' });   // thumb
  for (let i = 0; i < 4; i++) { const u = 18 + i * 6.1; S([at(u + 4.4, i > 1 ? -7 : -1), at(u + 5.4, 2), at(u + 3.6, 8), at(u + .6, 8.6), at(u - .8, 5.6)], { w: 1.45, tone: .94, dry: .18, prof: 'brush', per: 6 }); S([at(u + 3, 0), at(u + 3.2, 5)], { w: 2.4, tone: .28, wet: 1, dry: .1, prof: 'tip' }); }
  S([at(5, -9), at(6.5, 0), at(5, 9)], { w: 4.2, tone: .96, dry: .06, prof: 'lens' });
  // sleeve: one bell, its dark mouth open toward the wrist
  const slv = [[-62, -78], [-20, -80], [6, -56], [15, -36], [6, -24], [-8, -10], [-22, 0], [-40, -14], [-62, -26]];
  paper(slv); M(slv, .3, .4);
  S([[-26, -82], [2, -62], [15, -37]], ld(17, .85, [.6, -1])); S([[-62, -30], [-42, -14], [-23, 0]], ld(12, .62, [0, 1]));
  M([[15, -36], [9, -34], [-4, -20], [-22, 0], [-8, -9], [6, -23]], .8, .3);
  S([[16, -37], [6, -30], [-8, -15], [-23, 1]], { w: 2.6, tone: .95, dry: .3, prof: 'brush' });
  for (const k of [0, 9]) S([[-54 + k, -62 + k * .6], [-30 + k, -46 + k * .4], [-12 + k * .6, -26 + k * .2]], { w: 1.7, tone: .75, dry: .55, prof: 'tip' });
  const u = seg(t, 23.6, 26.5), ph = u * 8;
  petal(A, 925 + 75 * Math.sin(ph), -40 + 1150 * u, 38, .5 + .8 * Math.cos(ph) + u);
  return { bleed: 6, paper: paperX };
}

// 7. The stop. Signature shot.
function monkFace(A) {
  const F = pen(A.ink, 330, 1050, 10, 1, 0, 11), { S, M } = F;
  const ld = (w, t, d, o = {}) => ({ w, tone: t, darkDir: d, side: .85, brWet: true, body: .2, dry: .45, wet: .9, prof: 'robe', ...o });
  // shoulders
  M([[-14, 26], [-36, 40], [-40, 92], [44, 92], [38, 52], [16, 34]], .14, .8);
  S([[-13, 26], [-34, 42], [-38, 92]], ld(20, .6, [-1, 0])); S([[14, 34], [36, 50], [44, 92]], ld(15, .5, [1, 0])); S([[-12, 28], [6, 56], [2, 92]], { w: 4.4, tone: .88, dry: .45, prof: 'brush' }); S([[15, 36], [8, 58], [-6, 74]], { w: 3, tone: .85, dry: .5, prof: 'tip' });
  // head in profile, facing right
  M([[-22, -2], [-20, -24], [-6, -37], [10, -36], [20, -24], [21, -10], [25, 0], [20, 6], [18, 18], [4, 24], [-12, 26], [-20, 12]], .1, .4);
  S([[-13, 27], [-15, 14], [-22, 0], [-21, -20], [-7, -36], [9, -36], [19, -25]], { w: 2.6, tone: .9, dry: .4, prof: 'brush' });
  S([[18, -26], [21, -15], [20, -10], [24, -4], [27.5, 1], [26, 3.4], [21.5, 3.6]], { w: 1.8, tone: .94, dry: .2, prof: 'tip', per: 6 });
  S([[8, -15], [14, -18], [23, -14.5], [27, -10]], { w: 4, tone: .4, dry: .55, prof: 'nail' }); S([[10, -14], [18, -16], [25, -9]], { w: 1.4, tone: .75, dry: .6, prof: 'tip' });
  for (const k of [0, 1, 2]) S([[7, -6 + k * 1.6], [2, -8 + k * 4]], { w: .8, tone: .55, dry: .4, prof: 'tip' });
  S([[-8, -8], [-13, -5], [-12, 3], [-8, 7], [-6, 3]], { w: 1.6, tone: .88, dry: .3, prof: 'tip' });
  for (const k of [0, 5]) S([[5 + k, -26 - k * .4], [11 + k * .6, -27], [17, -25 + k * .5]], { w: .7, tone: .45, dry: .5, prof: 'tip' });
  S([[22, 6], [14, 7], [6, 16], [4, 26]], { w: 3, tone: .3, dry: .6, prof: 'tip' });
  for (let i = 0; i < 13; i++) S([[20 - i * 1.15, 12 + i * .55], [24 - i * 1.3, 30], [17 - i * .8, 56 - Math.abs(i - 4) * 2.6]], { w: 1.9, tone: .3 + (i % 3) * .2, dry: .62, prof: 'tip' });
}
export function stop(A, t) {
  const t2 = on2(t), paper = cam(A, 1 + .09 * ss(seg(t, 26.4, 35.6)), 570, 1100);
  still(A, 'monk', 1.1, monkFace);
  const F = pen(A.ink, 330, 1050, 10, 1, 0, 12), { S, M } = F;
  // eye: closed until he has something to say
  const e = ss(seg(t2, 32.0, 32.25)) * (1 - Math.max(0, 1 - Math.abs(t2 - 34.5) / .1)), m = ss(seg(t2, 32.3, 32.8)), y7 = lerp(-4.4, -8.1, e);
  if (e > .3) M([[14, -6 - 1.6 * e], [17.8, -6 - 1.4 * e], [17.6, -4.6], [16, -4], [14.4, -4.6]], .94, .06, true);
  S([[8.6, -7], [13, y7], [17, y7 + .5], [20.4, -5.6]], { w: 1.8, tone: .96, dry: .08, prof: 'tip' });
  if (e > .3) S([[10, -5.4], [15, -3.4], [19.6, -5]], { w: .8, tone: .85, dry: .2, prof: 'tip' });
  const talk = t > TT.v7b[0] && t < TT.v7b[1] ? Math.abs(Math.sin(t2 * 11)) * 1.8 : 0;
  S([[21, 9], [16, 9.6 + m * .5], [11.5 - m * 1.6, 7.4 - m * 2.8]], { w: 1.3, tone: .9, dry: .15, prof: 'tip' });
  if (talk > .3) M([[20.4, 9.2], [16, 9.8], [13.4, 8.8], [16, 10 + talk], [19.8, 10.2 + talk * .6]], .85, .05, true);
  if (m > 0) S([[9.4, 2.4], [8 - m, 5], [9, 8]], { w: .8, tone: .6, dry: .4, prof: 'tip', am: m });
  // the blade: from the right, dead level, stopped short of his throat; edge up
  const s0 = t - 26.4, bx = 1000 * Math.pow(1 - seg(s0, 0, .13), 2) - (s0 > .13 ? 16 * Math.exp(-(s0 - .13) * 14) * Math.sin((s0 - .13) * 55) : 0) + 560 * Math.pow(seg(t, 34.95, 35.9), 2);
  const y = 1240 + (s0 > .5 && t < 35 ? Math.sin(t * 13) * .8 : 0), tip = 640 + bx, R = tip + 520, bl = [[tip, y + 27], [tip + 32, y + 2], [tip + 84, y - 21], [tip + 150, y - 29], [R, y - 35], [R, y + 34], [tip + 120, y + 30]];
  if (tip < 1200) {
    for (const c of [A.cw, A.cd]) { c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; c.fillStyle = '#000'; c.beginPath(); bl.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.fill(); c.globalCompositeOperation = 'source-over'; }
    mass(A.cw, [[tip + 60, y + 14], [tip + 110, y + 4], [R, y + 2], [R, y + 32], [tip + 70, y + 28]], .3, 1, 3);
    line(A, [...bl.slice(0, 5)].reverse(), { w: 4.5, tone: .96, dry: .08, prof: 'even', rough: .04, seed: 801 });
    line(A, [[R, y + 34], [tip + 210, y + 32], [tip, y + 27]], { w: 11, tone: .96, dry: .12, prof: 'nail', rough: .05, seed: 802 });
    line(A, [[tip + 84, y - 20], [tip + 98, y + 28]], { w: 3.5, tone: .8, dry: .3, prof: 'tip', seed: 804 });
    const wob = Math.max(0, s0 - .1); petal(A, tip + 178, y - 48, 36, .12 + .5 * Math.exp(-wob * 3) * Math.sin(wob * 16));
  }
  const am = 1 - seg(s0, .1, .55);
  if (am > 0) for (const [dy, w] of [[-95, 46], [78, 60]]) line(A, [[1120, 1240 + dy], [900, 1240 + dy * .8], [690, 1240 + dy * .5]], { w, tone: .6, dry: .8, prof: 'nail', seed: 810 + w, am, p: seg(s0, 0, .1) });
  const sk = s0 > .1 ? Math.max(0, 1 - (s0 - .1) / .2) : 0;
  return { bleed: 5, paper, shake: [Math.sin(t * 95) * 8 * sk, 0] };
}

// 8. One small mark: the sword laid down, the petal still on it. Title and seal.
export function seal(c, x, y, S, seed = 3) {
  c.save(); c.translate(x, y); c.fillStyle = `rgb(${VERM.join(',')})`; c.beginPath();
  for (let i = 0; i < 28; i++) { const t = i / 7, k = Math.floor(t), u = t - k, j = () => (vn2(i * 1.7 + seed, k + seed) - .5) * S * .04, p = [[u, 0], [1, u], [1 - u, 1], [0, 1 - u]][k]; const q = [p[0] * S + j(), p[1] * S - j()]; i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
  c.fill(); c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round';
  const L = (p, w) => { c.lineWidth = S * w; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0] * S, q[1] * S) : c.moveTo(q[0] * S, q[1] * S)); c.stroke(); };
  L([[.16, .72], [.5, .67], [.86, .55]], .08); L([[.3, .56], [.35, .82]], .07);                 // blade and guard
  c.translate(S * .6, S * .38); c.rotate(-.3); c.beginPath(); c.ellipse(0, 0, S * .2, S * .11, 0, 0, 7); c.fill();   // petal resting above
  c.restore();
}
export function laid(A, t) {
  const t2 = on2(t), paper = cam(A, 1 + .05 * ss(seg(t, 36.6, 43)), 560, 1010);
  still(A, 'laid', 1.05, l => ground(l, 1120, 61, .3, 60, 1020));
  monk(pen(A.ink, 780 + (t2 - 36) * 5, 1090, 2.4, 1, 0, 17), { sweep: Math.sin(t2 * 3.1) * 2.6 });
  // kneeling samurai, bowed, from the side
  const F = pen(A.ink, 380, 1180, 7, 1, 0, 13), bow = .13 * ss(seg(t2, 38.6, 39.6)),  ld = (w, t, d, o = {}) => ({ w, tone: t, darkDir: d, side: .85, brWet: true, body: .2, dry: .4, wet: .9, prof: 'robe', ...o });
  { const { S, M } = F;
  M([[-26, 0], [-24, -13], [-12, -20], [8, -18], [20, -6], [20, 0]], .32, .4); S([[-10, -20], [-24, -14], [-27, -1]], ld(9, .85, [-1, 0])); S([[-10, -18], [10, -17], [20, -5], [21, 0]], ld(8, .65, [.6, -1])); S([[-28, 0], [0, 1], [21, 0]], { w: 1.6, tone: .9, dry: .4, prof: 'tip' });
  for (const k of [0, 6]) S([[-10 + k, -15], [2 + k, -11], [10 + k, -2]], { w: 1, tone: .8, dry: .5, prof: 'tip' });
  }
  { const px = 380 - 5 * 7, py = 1180 - 18 * 7, U = pen(A.ink, px + (5 * Math.cos(bow) - 18 * Math.sin(bow)) * 7, py + (5 * Math.sin(bow) + 18 * Math.cos(bow)) * 7, 7, 1, bow, 15), { S, M } = U;   // upper body bows about the hips
  M([[-14, -18], [-15, -34], [-4, -46], [8, -46], [12, -34], [4, -18]], .34, .4); S([[8, -47], [-6, -46], [-15, -34], [-14, -18]], ld(9, .9, [-1, 0])); S([[11, -43], [12, -32], [4, -18]], ld(5, .55, [1, 0])); S([[-15, -19], [-4, -17], [5, -19]], { w: 4, tone: .92, dry: .3, prof: 'even' });
  S([[2, -40], [8, -26], [16, -13]], ld(8, .8, [-1, .4], { prof: 'brush' })); S([[14, -15], [18, -10]], { w: 2.6, tone: .3, wet: .8, prof: 'even' }); S([[15, -16], [19.5, -10], [17, -9]], { w: .7, tone: .9, dry: .2, prof: 'tip' });
  M([[8, -54], [15, -55], [20, -47], [17, -41], [11, -42]], .11, .1); S([[18, -53], [21, -47.5], [18.6, -46], [18, -42], [13, -40.5]], { w: .8, tone: .94, dry: .2, prof: 'tip' }); S([[15.6, -47.6], [17.6, -46.6]], { w: .7, tone: .96, prof: 'tip' });
  M([[17, -54], [12, -58.5], [6, -56], [5, -48], [9, -43], [11, -48], [13, -52]], .92, .2); M([[8, -56], [6, -60.5], [9, -62], [11.5, -60], [12, -56.5]], .94, .2); S([[8, -61], [2, -60], [-2, -55], [-3, -48]], { w: 2.8, tone: .95, dry: .55, prof: 'brush' });
  }
  // the sword, laid across the foreground in one stroke
  const sp = ss(seg(t, 36.15, 36.75));
  const K = pen(A.ink, 340, 1395, 10, 1, -.035, 14);
  K.S([[0, 0], [24, -2.2], [44, -2], [62, 1]], { w: 2.4, tone: .96, dry: .14, prof: 'nail', rough: .04, p: sp }); K.S([[0, -3], [0, 3]], { w: 2.2, tone: .96, dry: .1, prof: 'even', am: seg(t, 36.1, 36.2) }); K.S([[-19, 1], [-.5, 0]], { w: 3.4, tone: .95, dry: .35, prof: 'even', p: seg(t, 36, 36.15) });
  mass(A.cw, [[160, 1420], [500, 1408], [960, 1400], [900, 1428], [420, 1440]], .16 * sp, 5, 8);
  const f = ss(seg(t, 36.6, 37.5)); petal(A, 640 + 40 * Math.sin(f * 5) * (1 - f), 1345 - 240 * (1 - f), 23, .1 + (1 - f) * 1.4, seg(t, 36.6, 36.75));
  // title in two hanging columns
  const c = A.cd; c.save(); c.translate(846, 190); c.rotate(Math.PI / 2); c.fillStyle = '#000'; c.globalAlpha = .92 * ss(seg(t, 37.6, 38.4)); c.font = '600 54px CormorantSC'; c.letterSpacing = '7px'; c.fillText('The Greatest', 0, 0); c.fillText('Samurai in China', 0, 84); c.restore();
  if (t >= TT.seal - .08) { const k = 80 * (1 + .35 * (1 - seg(t, TT.seal - .08, TT.seal))); A.cc.globalAlpha = 1; seal(A.cc, 792 - k / 2, 805 - k / 2, k); }
  return { paper };
}
