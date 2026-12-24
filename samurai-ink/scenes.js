// Shots of the film. Each draws one moment of its shot into layer set A and returns compositor options.
import { mk, draw, mass, blot } from './engine/ink.js';
import { mountainLayer, ridgeFn, cun, vn2 } from './engine/land.js';
import { mulberry, lerp } from '/core/lib.js';
import { pen, samurai, monk, katana, petal, SAM, VERM } from './figures.js';
const W = 1080, H = 1920;
const line = (A, p, o) => draw(A.ink, mk(p, o), 1, o.am ?? 1);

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
function splat(A, x, y, dx, dy, n, seed, r = 9) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) { const u = Math.pow(R(), .7), sp = (R() - .5) * .5; blot(A.cd, x + (dx - dy * sp) * u, y + (dy + dx * sp) * u, r * (.15 + Math.pow(R(), 3) * 1.5), .9, Math.atan2(dy, dx), .35 + R() * .5, seed + i); }
}
function dust(A, y, x0, x1, seed) { const R = mulberry(seed); for (let i = 0; i < 9; i++) { const x = lerp(x0, x1, R()), l = 120 + R() * 300; line(A, [[x, y - R() * 40], [x + l, y - R() * 60]], { w: 6 + R() * 16, tone: .35, dry: .8, prof: 'tip', seed: seed + i }); } }

// 1. A black page, cut open. In the cut: his eyes.
export function cut(A) {
  for (const c of [A.cw, A.cd]) { c.fillStyle = 'rgba(0,0,0,.9)'; c.fillRect(0, 0, W, H); }
  const cy = x => 1010 - (x - 540) * .2;
  for (const c of [A.cw, A.cd]) c.globalCompositeOperation = 'destination-out';
  const R = mulberry(4);
  for (const c of [A.cw, A.cd]) {
    c.fillStyle = '#000'; c.globalAlpha = 1; c.beginPath();
    for (let i = 0; i <= 60; i++) { const u = i / 60, x = -40 + u * 1160, h = 175 * Math.pow(Math.sin(Math.PI * (.1 + u * .86)), .7) + (vn2(i * .7, 2) - .5) * 14; i ? c.lineTo(x, cy(x) - h) : c.moveTo(x, cy(x) - h); }
    for (let i = 60; i >= 0; i--) { const u = i / 60, x = -40 + u * 1160, h = 150 * Math.pow(Math.sin(Math.PI * (.1 + u * .86)), .7) + (vn2(i * .7, 9) - .5) * 14; c.lineTo(x, cy(x) + h); }
    c.fill();
  }
  const both = { wet: null, dry: A.cd };
  for (let i = 0; i < 26; i++) { const s = R() < .5 ? -1 : 1, off = s * (150 + R() * 75), x = -60 + R() * 500, l = 350 + R() * 700; for (const c of [A.cw, A.cd]) draw({ dry: c }, mk([[x, cy(x) + off], [x + l, cy(x + l) + off * .82]], { w: 4 + R() * 12, tone: 1, dry: .6, prof: 'tip', seed: 70 + i })); }
  for (const c of [A.cw, A.cd]) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  // eyes, tilted with the cut
  const F = pen(A.ink, 540, 1010, 10, 1, -.197, 5), { S, M, B } = F;
  for (const k of [-1, 1]) {
    const f = (x, y) => [k * x, y];
    S([f(7, -4.2), f(18, -8.6), f(34, -8.4)], { w: 5.4, tone: .96, dry: .42, wet: .2, prof: 'nail' });          // brow
    M([f(10, 2.4), f(16, -1.6), f(25, -1.4), f(32, 1), f(25, 4.2), f(15, 4.4)], .08, .1);
    S([f(8.5, 3.2), f(15, -1.8), f(24, -2), f(33.5, 1.6)], { w: 1.9, tone: .96, dry: .15, prof: 'brush' });      // upper lid
    S([f(12, 4.6), f(20, 5.6), f(29, 3.2)], { w: .7, tone: .8, dry: .4, prof: 'tip' });                          // lower lid
    B(k * 19.5, 1.5, 3.3, .95, 1, 0, true);
    S([f(13, 8.6), f(20, 9.6), f(28, 7.4)], { w: 1.2, tone: .3, wet: .9, dry: .2, prof: 'tip' });
    S([f(3.2, -5), f(3.8, -1)], { w: .9, tone: .7, dry: .4, prof: 'tip' });
    S([f(3.6, 2), f(4.4, 8), f(6, 13)], { w: 2.4, tone: .25, wet: 1, dry: .1, prof: 'tip' });
  }
  const c = A.cc; c.fillStyle = 'rgb(240,232,214)'; for (const k of [-1, 1]) { const q = F.T([k * 19.5 + 1.2, .4]); c.beginPath(); c.arc(q[0], q[1], 6, 0, 7); c.fill(); }
  splat(A, 960, 920, 180, -220, 0, 3);
  return { bleed: 4 };
}

// 2. Standing among planted swords.
export function field(A) {
  range(A, [[180, 330, 200], [560, 200, 260], [930, 420, 210]], 1190, { depth: 520, tone: .15, seed: 4, mist: .8, rim: .35 });
  ground(A, 1500, 21, .55);
  const R = mulberry(8), sw = [[110, 1530, .1, 5.6], [235, 1460, -.16, 4.2], [330, 1540, .22, 5], [820, 1475, -.1, 4.4], [905, 1560, .2, 6], [1010, 1490, -.2, 4.6], [700, 1590, .12, 5.4], [40, 1600, -.2, 6.6]];
  const plant = ([x, y, a, s], i) => { const F = pen(A.ink, x, y, s, 1, a, 60 + i); F.S([[0, 3], [.6, -20], [0, -44]], { w: 1.9, tone: .85, dry: .3, prof: 'even' }); F.S([[-4, -44], [4, -44]], { w: 2, tone: .96, dry: .1, prof: 'even' }); F.S([[0, -44], [0, -58]], { w: 2.6, tone: .96, dry: .35, prof: 'even' });
    if (i % 3 === 0) F.S([[0, -57], [7, -54], [13, -48], [20, -50]], { w: 1.6, tone: .7, dry: .5, prof: 'tip' }); F.B(0, 2, 4, .4, .3); };
  sw.slice(0, 6).forEach(plant);
  samurai(pen(A.ink, 540, 1545, 9.6, 1, 0, 2), SAM.stand);
  sw.slice(6).forEach((s, i) => plant(s, i + 7));
  return {};
}

// 3. Running through shadow opponents.
export function duel(A) {
  dust(A, 1440, -100, 900, 5); ground(A, 1460, 31, .45);
  // shadow swordsmen: near-black silhouettes, no faces
  const legs = (x, y, s, seed) => { const { S, M } = pen(A.ink, x, y, s, -1, 0, seed);
    M([[-7, -48], [-13, -20], [-19, -3], [-5, -4], [0, -26], [9, -3], [21, -2], [13, -22], [8, -50]], .7, .4);
    S([[-7, -47], [-12, -22], [-17, -3]], load2(8, .85, [-1, 0])); S([[7, -48], [12, -24], [17, -3]], load2(8, .8, [1, 0]));
    S([[-15, 0], [-8, 0]], { w: 3, tone: .95, dry: .2, prof: 'nail' }); S([[12, 0], [22, 0]], { w: 3, tone: .95, dry: .2, prof: 'nail' }); };
  const torso = (x, y, s, rot, seed) => { const { S, M } = pen(A.ink, x, y, s, -1, rot, seed);
    M([[-8, 0], [-11, -16], [-8, -30], [3, -31], [10, -22], [9, -2]], .7, .4); S([[-8, 0], [-11, -16], [-7, -30]], load2(8, .85, [-1, 0]));
    M([[-3, -31], [-4, -39], [0, -43], [5, -40], [5, -32]], .85, .25);
    S([[-9, -38], [1, -45.5], [12, -37]], { w: 4.4, tone: .95, dry: .3, prof: 'lens' });
    S([[4, -26], [16, -24], [25, -31]], load2(6, .85, [0, 1])); S([[24, -30], [50, -52]], { w: 1.5, tone: .95, dry: .1, prof: 'nail' }); };
  legs(1010, 1375, 3.6, 41); torso(1010, 1208, 3.6, 0, 42);
  legs(850, 1475, 6.4, 43); torso(905, 1120, 6.4, .5, 44);
  splat(A, 815, 1085, 210, -250, 40, 9, 13); splat(A, 800, 1120, 260, 60, 22, 19, 9);
  // the stroke itself: flying white, from overhead down through the shadow
  line(A, [[210, 800], [480, 640], [800, 740], [960, 1090]], { w: 105, tone: .8, dry: .72, prof: 'nail', seed: 77, nb: 44 });
  samurai(pen(A.ink, 300, 1480, 7.6, 1, 0, 3), SAM.slash);
  return { bleed: 5 };
}
const load2 = (w, tone, darkDir) => ({ w, tone, darkDir, side: .8, brWet: true, body: .3, dry: .55, wet: .9, prof: 'robe' });

// 4. The climb.
const crag = (peaks, base, seed, rough) => x => { let y = 0; for (const [px, h, w] of peaks) { const d = Math.abs(x - px) / w; y = Math.max(y, h * Math.exp(-Math.pow(d, 1.25))); }
  return base - y - (vn2(x * .012 + seed, 1) - .5) * rough * (.4 + y / 900) - (vn2(x * .05 + seed, 4) - .5) * rough * .35; };
function layer(A, ridge, o) { A.cw.drawImage(mountainLayer({ W, H, ridge, rim: .7, rimW: 22, mist: .4, ...o }), 0, 0); }
export function climb(A) {
  layer(A, crag([[250, 520, 130], [60, 330, 120], [980, 420, 120]], 1130, 3, 50), { depth: 560, tone: .15, rim: .35, seed: 12, mist: .7 });
  const pk = crag([[690, 960, 190], [905, 560, 120], [480, 470, 100]], 1500, 9, 60);
  layer(A, pk, { depth: 1000, tone: .5, rim: .8, rimW: 34, seed: 7, mist: .45 });
  // hemp-fibre texture: short strokes that fall away from the ridge on both sides of the peak
  const R = mulberry(7);
  for (let i = 0; i < 64; i++) { const x = 470 + R() * 500, side = x < 690 ? -1 : 1, y = pk(x) + 18 + Math.pow(R(), 1.5) * 330, l = 50 + R() * 80; line(A, [[x, y], [x + side * l * .16, y + l * .5], [x + side * l * .42, y + l]], { w: 9 + R() * 12, tone: .34 + R() * .3, darkDir: [-1, 0], side: .7, brWet: true, body: .2, dry: .62, wet: .8, prof: 'tip', seed: 900 + i, am: Math.max(.2, 1 - (y - pk(x)) / 420) }); }
  for (let i = 0; i < 34; i++) { const x = 480 + R() * 480, y = pk(x); for (let k = 0; k < 3; k++) blot(A.cw, x + (R() - .5) * 18, y + R() * 9, 2 + R() * 4, .85, R() * 3, .65, i * 3 + k); }
  // a small roof on the summit: where he is going
  { const { S } = pen(A.ink, 690, pk(690) + 16, 3.8, 1, 0, 70); S([[-12, -9], [0, -17], [12, -9]], { w: 3, tone: .95, dry: .25, prof: 'lens' }); for (const k of [-6, 6]) S([[k, -9], [k, 0]], { w: 1.4, tone: .9, dry: .2, prof: 'even' }); }
  const fr = crag([[-20, 470, 420], [1090, 250, 260]], 1650, 23, 60);
  layer(A, fr, { depth: 600, tone: .72, rim: 1, rimW: 34, seed: 23, mist: .25 });
  for (let i = 0; i < 46; i++) { const x = R() * W, y = fr(x) + 10 + R() * 110, l = 50 + R() * 90, k = x < 760 ? 1 : -1; line(A, [[x, y], [x + k * l * .4, y + l * .4], [x + k * l * .6, y + l]], { w: 10 + R() * 14, tone: .5 + R() * .3, darkDir: [-1, 0], side: .7, brWet: true, body: .2, dry: .6, wet: .8, prof: 'tip', seed: 1200 + i }); }
  for (let i = 0; i < 40; i++) { const x = R() * W, y = fr(x); for (let k = 0; k < 3; k++) blot(A.cw, x + (R() - .5) * 20, y + R() * 8, 2.5 + R() * 5, .9, R() * 3, .6, i * 5 + k); }
  samurai(pen(A.ink, 300, fr(300) + 6, 1.7, 1, 0, 4), SAM.walk);
  for (let i = 0; i < 5; i++) { const bx = 330 + i * 34 + (i % 2) * 14, by = 700 + (i * 37) % 60; line(A, [[bx - 13, by - 6], [bx, by], [bx + 14, by - 8]], { w: 3, tone: .7, dry: .2, prof: 'tip', seed: 500 + i }); }
  return { bleed: 6 };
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
export function summit(A) {
  range(A, [[200, 240, 160], [620, 150, 180]], 1080, { depth: 420, tone: .12, seed: 31, mist: .9, rim: .35 });
  ground(A, 1450, 51, .6);
  plum(A, 880, 1450, 5.6, 6);
  monk(pen(A.ink, 640, 1470, 5.2, -1, 0, 7));
  samurai(pen(A.ink, 215, 1500, 5.8, 1, 0, 8), SAM.walk);
  petal(A, 470, 1010, 20, .5);
  return {};
}

// 6. Hand on the hilt; the petal falls.
export function hilt(A) {
  const F = pen(A.ink, 540, 1150, 10, 1, 0, 9), { S, M } = F, ld = (w, t, d, o = {}) => ({ w, tone: t, darkDir: d, side: .85, brWet: true, body: .2, dry: .4, wet: .9, prof: 'robe', ...o });
  const paper = pts => { for (const x of [A.cw, A.cd]) { x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; x.fillStyle = '#000'; x.beginPath(); pts.map(F.T).forEach((q, j) => j ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.fill(); x.globalCompositeOperation = 'source-over'; } };
  // body: pale kimono, belt, first pleats of the hakama
  M([[-60, -70], [-16, -70], [-6, -30], [-4, 20], [6, 80], [-60, 80]], .2, .6);
  S([[-14, -72], [-5, -34], [-4, 8]], ld(12, .7, [1, 0])); S([[-4, 24], [2, 50], [8, 80]], ld(16, .75, [1, 0]));
  for (const k of [-46, -32, -18]) S([[k, 28], [k + 5, 52], [k + 9, 80]], { w: 2, tone: .75, dry: .55, prof: 'tip' });
  S([[-62, 16], [-30, 19], [-1, 15]], { w: 15, tone: .92, dry: .36, prof: 'even' });
  // sword: sheath, guard, wrapped hilt
  const a = -.42, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], at = (u, k = 0) => [-6 + d[0] * u + n[0] * k, 12 + d[1] * u + n[1] * k];
  S([at(-62, 3), at(-28, 1), at(5)], { w: 6.6, tone: .96, dry: .12, prof: 'even' });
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
  petal(A, 800, 700, 38, .6);
  return { bleed: 6 };
}

// 7. The stop. Signature shot.
export function stop(A) {
  const F = pen(A.ink, 330, 1050, 10, 1, 0, 11), { S, M, B } = F;
  const ld = (w, t, d, o = {}) => ({ w, tone: t, darkDir: d, side: .85, brWet: true, body: .2, dry: .45, wet: .9, prof: 'robe', ...o });
  // shoulders
  M([[-14, 26], [-36, 40], [-40, 92], [44, 92], [38, 52], [16, 34]], .14, .8);
  S([[-13, 26], [-34, 42], [-38, 92]], ld(20, .6, [-1, 0])); S([[14, 34], [36, 50], [44, 92]], ld(15, .5, [1, 0])); S([[-12, 28], [6, 56], [2, 92]], { w: 4.4, tone: .88, dry: .45, prof: 'brush' }); S([[15, 36], [8, 58], [-6, 74]], { w: 3, tone: .85, dry: .5, prof: 'tip' });
  // head in profile, facing right
  M([[-22, -2], [-20, -24], [-6, -37], [10, -36], [20, -24], [21, -10], [25, 0], [20, 6], [18, 18], [4, 24], [-12, 26], [-20, 12]], .1, .4);
  S([[-13, 27], [-15, 14], [-22, 0], [-21, -20], [-7, -36], [9, -36], [19, -25]], { w: 2.6, tone: .9, dry: .4, prof: 'brush' });
  S([[18, -26], [21, -15], [20, -10], [24, -4], [27.5, 1], [26, 3.4], [21.5, 3.6]], { w: 1.8, tone: .94, dry: .2, prof: 'tip', per: 6 });
  S([[8, -15], [14, -18], [23, -14.5], [27, -10]], { w: 4, tone: .4, dry: .55, prof: 'nail' }); S([[10, -14], [18, -16], [25, -9]], { w: 1.4, tone: .75, dry: .6, prof: 'tip' });
  S([[9, -7.4], [13, -4.4], [19, -6]], { w: 1.8, tone: .96, dry: .08, prof: 'tip' });
  for (const k of [0, 1, 2]) S([[7, -6 + k * 1.6], [2, -8 + k * 4]], { w: .8, tone: .55, dry: .4, prof: 'tip' });
  S([[-8, -8], [-13, -5], [-12, 3], [-8, 7], [-6, 3]], { w: 1.6, tone: .88, dry: .3, prof: 'tip' });
  S([[21, 9], [16, 9.4], [12, 7]], { w: 1.3, tone: .9, dry: .15, prof: 'tip' });
  for (const k of [0, 5]) S([[5 + k, -26 - k * .4], [11 + k * .6, -27], [17, -25 + k * .5]], { w: .7, tone: .45, dry: .5, prof: 'tip' });
  S([[22, 6], [14, 7], [6, 16], [4, 26]], { w: 3, tone: .3, dry: .6, prof: 'tip' });
  for (let i = 0; i < 13; i++) S([[20 - i * 1.15, 12 + i * .55], [24 - i * 1.3, 30], [17 - i * .8, 56 - Math.abs(i - 4) * 2.6]], { w: 1.9, tone: .3 + (i % 3) * .2, dry: .62, prof: 'tip' });
  // the blade: from the right, dead level, stopped short of his throat
  // edge up: a thin upper edge sweeping down to the point, a thick spine below
  const y = 1240, tip = 640, bl = [[tip, y + 27], [tip + 32, y + 2], [tip + 84, y - 21], [tip + 150, y - 29], [1110, y - 35], [1110, y + 34], [tip + 120, y + 30]];
  for (const c of [A.cw, A.cd]) { c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; c.fillStyle = '#000'; c.beginPath(); bl.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.fill(); c.globalCompositeOperation = 'source-over'; }
  mass(A.cw, [[tip + 60, y + 14], [tip + 110, y + 4], [1110, y + 2], [1110, y + 32], [tip + 70, y + 28]], .3, 1, 3);
  line(A, [...bl.slice(0, 5)].reverse(), { w: 4.5, tone: .96, dry: .08, prof: 'even', rough: .04, seed: 801 });
  line(A, [[1110, y + 34], [850, y + 32], [tip, y + 27]], { w: 11, tone: .96, dry: .12, prof: 'nail', rough: .05, seed: 802 });
  line(A, [[tip + 84, y - 20], [tip + 98, y + 28]], { w: 3.5, tone: .8, dry: .3, prof: 'tip', seed: 804 });
  petal(A, 818, y - 48, 36, .12);
  return { bleed: 5 };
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
export function laid(A) {
  ground(A, 1120, 61, .3, 60, 1020);
  monk(pen(A.ink, 800, 1090, 2.4, 1, 0, 17));
  // kneeling samurai, bowed, from the side
  const F = pen(A.ink, 380, 1180, 7, 1, 0, 13), { S, M } = F, ld = (w, t, d, o = {}) => ({ w, tone: t, darkDir: d, side: .85, brWet: true, body: .2, dry: .4, wet: .9, prof: 'robe', ...o });
  M([[-26, 0], [-24, -13], [-12, -20], [8, -18], [20, -6], [20, 0]], .32, .4); S([[-10, -20], [-24, -14], [-27, -1]], ld(9, .85, [-1, 0])); S([[-10, -18], [10, -17], [20, -5], [21, 0]], ld(8, .65, [.6, -1])); S([[-28, 0], [0, 1], [21, 0]], { w: 1.6, tone: .9, dry: .4, prof: 'tip' });
  for (const k of [0, 6]) S([[-10 + k, -15], [2 + k, -11], [10 + k, -2]], { w: 1, tone: .8, dry: .5, prof: 'tip' });
  M([[-14, -18], [-15, -34], [-4, -46], [8, -46], [12, -34], [4, -18]], .34, .4); S([[8, -47], [-6, -46], [-15, -34], [-14, -18]], ld(9, .9, [-1, 0])); S([[11, -43], [12, -32], [4, -18]], ld(5, .55, [1, 0])); S([[-15, -19], [-4, -17], [5, -19]], { w: 4, tone: .92, dry: .3, prof: 'even' });
  S([[2, -40], [8, -26], [16, -13]], ld(8, .8, [-1, .4], { prof: 'brush' })); S([[14, -15], [18, -10]], { w: 2.6, tone: .3, wet: .8, prof: 'even' }); S([[15, -16], [19.5, -10], [17, -9]], { w: .7, tone: .9, dry: .2, prof: 'tip' });
  M([[8, -54], [15, -55], [20, -47], [17, -41], [11, -42]], .11, .1); S([[18, -53], [21, -47.5], [18.6, -46], [18, -42], [13, -40.5]], { w: .8, tone: .94, dry: .2, prof: 'tip' }); S([[15.6, -47.6], [17.6, -46.6]], { w: .7, tone: .96, prof: 'tip' });
  M([[17, -54], [12, -58.5], [6, -56], [5, -48], [9, -43], [11, -48], [13, -52]], .92, .2); M([[8, -56], [6, -60.5], [9, -62], [11.5, -60], [12, -56.5]], .94, .2); S([[8, -61], [2, -60], [-2, -55], [-3, -48]], { w: 2.8, tone: .95, dry: .55, prof: 'brush' });
  // the sword, laid across the foreground
  const K = pen(A.ink, 340, 1395, 10, 1, -.035, 14);
  K.S([[0, 0], [24, -2.2], [44, -2], [62, 1]], { w: 2.4, tone: .96, dry: .14, prof: 'nail', rough: .04 }); K.S([[0, -3], [0, 3]], { w: 2.2, tone: .96, dry: .1, prof: 'even' }); K.S([[-.5, 0], [-19, 1]], { w: 3.4, tone: .95, dry: .35, prof: 'even' });
  mass(A.cw, [[160, 1420], [500, 1408], [960, 1400], [900, 1428], [420, 1440]], .16, 5, 8);
  petal(A, 640, 1345, 23, .1);
  // title in two hanging columns
  const c = A.cd; c.save(); c.translate(846, 190); c.rotate(Math.PI / 2); c.fillStyle = '#000'; c.globalAlpha = .92; c.font = '600 54px CormorantSC'; c.letterSpacing = '7px'; c.fillText('The Greatest', 0, 0); c.fillText('Samurai in China', 0, 84); c.restore();
  seal(A.cc, 752, 765, 80);
  return {};
}
