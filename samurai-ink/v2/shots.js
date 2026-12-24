import { mk, draw } from './engine/ink.js';
// Direction for every shot. cam: [zoom, centre x, centre y, roll] from → to, in painting coordinates (0..1).
// par: depth parallax from → to. warp: [x, y, radius, speed, dx, dy, phase, mode] (0 travelling wave, 1 sway). lk: [mist, far blur, ink, glow]. in: [transition, seconds, x, y].
export const SHOTS = {}; let G, C, TL;
const BLOOM = 1, BRUSH = 2, MIST = 3;
export function setup(tl, g) {
  TL = tl; G = g; C = tl.cue; const { c, W, H, seg, ss, eo, lerp, clamp } = G;
  // the sword, painted large: edge up, point to one side
  const blade = (tipX, y, dir, s, a = 1) => {
    c.save(); c.translate(tipX, y); c.scale(-dir * s, s); c.globalAlpha = a; const L = 1500, h = 66, b = new Path2D(), V = G.vnoise;
    const top = x => -h * .55 - 16 * Math.sin(Math.min(1, x / L) * 2.2), bot = x => top(x) + h * (1 + .22 * Math.min(1, x / L)), at = (x, k) => [x, top(x) + (bot(x) - top(x)) * k];
    b.moveTo(0, bot(0) - 4); b.quadraticCurveTo(28, top(40) + 26, 96, top(96)); for (let x = 96; x <= L; x += 40) b.lineTo(x, top(x)); for (let x = L; x >= 0; x -= 40) b.lineTo(x, bot(x)); b.closePath();
    c.shadowColor = 'rgba(24,18,14,.5)'; c.shadowBlur = 40; c.shadowOffsetY = 30 * s; c.fillStyle = 'rgb(236,221,196)'; c.fill(b); c.shadowColor = 'transparent';
    c.save(); c.clip(b);
    let q = c.createLinearGradient(0, -h * .6, 0, h * .75); [[0, 'rgba(24,19,16,.02)'], [.16, 'rgba(24,19,16,.20)'], [.30, 'rgba(24,19,16,.06)'], [.46, 'rgba(24,19,16,.34)'], [.56, 'rgba(24,19,16,.62)'], [.60, 'rgba(24,19,16,.40)'], [.82, 'rgba(18,14,12,.86)'], [1, 'rgba(12,9,8,.97)']].forEach(([k, v]) => q.addColorStop(k, v)); c.fillStyle = q; c.fillRect(-10, -h * 1.6, L + 20, h * 3.2);
    const line = (k, w, tone, dry, seed, x0 = 40) => draw({ dry: c }, mk([0, .25, .5, .75, 1].map(u => at(x0 + (L - x0) * u, k + .02 * Math.sin(u * 9 + seed))), { w, tone, dry, prof: 'even', seed, nb: 26, gapLen: w * 16 }), 1, a);   // the steel is brushed on, wet and dry
    line(.84, 20, .5, .74, 5); line(.64, 16, .34, .86, 6, 90); line(.44, 9, .22, .93, 8, 160);
    c.globalAlpha = a; c.lineCap = 'round'; for (const [w, o, d] of [[13, .10, 5], [7, .13, 2.5], [3.4, .95, 0]]) { c.beginPath(); for (let x = 70; x <= L; x += 7) { const p = at(x, .30 + .075 * Math.sin(x * .036) * V(x * .011 + 4) + .10 * V(x * .024)); c.lineTo(p[0], p[1] + d); } c.strokeStyle = o > .5 ? `rgba(252,242,220,${o})` : `rgba(26,20,17,${o})`; c.lineWidth = w; c.stroke(); }      // clouded temper line
    c.globalCompositeOperation = 'source-atop'; q = c.createLinearGradient(0, 0, L, 0); [[0, 'rgba(250,238,214,.5)'], [.08, 'rgba(250,238,214,0)'], [.2, 'rgba(250,238,214,.34)'], [.27, 'rgba(250,238,214,0)'], [.55, 'rgba(20,16,14,.12)'], [1, 'rgba(14,11,10,.62)']].forEach(([k, v]) => q.addColorStop(k, v)); c.fillStyle = q; c.fillRect(0, -h * 1.6, L, h * 3.2); c.restore();
    const edge = [[2, bot(0) - 4], [34, top(40) + 20], [96, top(96)], ...[.3, .5, .75, 1].map(u => [L * u, top(L * u)])], spine = [0, .2, .45, .7, 1].map(u => [L * u, bot(L * u) - 1]);
    draw({ dry: c }, mk(edge, { w: 3.6, tone: .95, dry: .1, prof: 'even', seed: 31, rough: .03, per: 24, gapLen: 60 }), 1, a); draw({ dry: c }, mk(spine, { w: 9, tone: .97, dry: .16, prof: 'even', seed: 32, rough: .06, nb: 10, gapLen: 120 }), 1, a); draw({ dry: c }, mk([[96, top(96)], [112, bot(112)]], { w: 2.2, tone: .6, dry: .3, prof: 'tip', seed: 33 }), 1, a);
    c.restore(); return x => y + top(x) * s;   // height of the edge at a distance x from the point
  };
  // a petal falling to rest on a point
  const settle = (t, t1, x, y, r, dur = 1.6) => { const u = clamp((t - t1 + dur) / dur), k = 1 - u, w = t - t1; const px = x + Math.sin(u * 9) * 130 * k, py = y - 900 * k * (.55 + .45 * k), rot = .12 + Math.sin(u * 8) * 1.1 * k + (w > 0 ? .10 * Math.exp(-w * 3.4) * Math.sin(w * 17) : 0); G.petal(px, py, r, rot, clamp(u * 6), lerp(.45 + .5 * Math.abs(Math.cos(u * 11)), .74, u * u)); };
  const slash = (t, h, pts, w, seed) => { const a = 1 - seg(t, h + .14, h + .62); if (t > h - .07 && a > 0) G.stroke(pts, w, seg(t, h - .07, h + .05), a, seed, .66); };
  const hit = (t, h, k = 1) => { const u = t - h; return { inv: u >= 0 && u < .085 ? 1 : 0, shake: u >= 0 && u < .45 ? [Math.sin(t * 97) * 22 * k * Math.exp(-u * 8), Math.cos(t * 83) * 15 * k * Math.exp(-u * 8)] : [0, 0] }; };
  const near = [[.012, 0, 0], [-.012, 0, .05]];

  Object.assign(SHOTS, {
    eyes: { cam: [[1.45, .64, .36, .03], [2.15, .70, .285, -.01]], par: [[.02, .01, 0], [-.02, -.01, .09]], warp: [[.10, .30, .20, 2.1, .016, .010, 0, 0], [.22, .50, .22, 1.6, .012, .012, 2, 0], [.80, .05, .16, 2.4, .012, .008, 1, 0]], lk: [.35, 0, 1.1, 1],
      over: (t, u) => ({ dark: .9 * (1 - ss(seg(u, 0, .28))) }) },
    moon: { in: [BRUSH, .42], cam: [[1.75, .50, .72, 0], [1.02, .50, .5, 0]], par: [[0, .03, .02], [0, -.03, .16]], warp: [[.44, .70, .05, 3.2, .012, .004, 0, 0], [.46, .88, .07, 2.6, .010, .004, 1, 0], [.35, .20, .25, 1.1, .005, .003, 0, 0]], lk: [.8, 0, 1.06, 1], over: t => { G.drift(t, 10, 5, { a: .45 }); } },
    graves: { in: [MIST, .4], cam: [[1.05, .5, .48, -.012], [1.38, .5, .60, .012]], par: [[-.03, 0, 0], [.03, 0, .14]], lk: [.95, 0, 1.08, 1] },
    blade: { cam: [[1.5, .5, .45, 0], [1.62, .5, .45, 0]], lk: [.6, .05, .5, 1], over: (t, u, s) => { const e = blade(150 + 26 * Math.sin(t * .5), 1010, -1, 1.35); settle(t, C.petal + .12, 540, e(290) - 32, 62, 1.5); } },
    sea: { in: [BRUSH, .4], cam: [[1.28, .60, .60, -.05], [1.12, .55, .56, .045]], par: [[.05, .02, 0], [-.05, -.02, .10]], warp: [[.55, .72, .30, 1.5, .006, .013, 0, 0], [.25, .74, .24, 1.9, .008, .012, 2, 0], [.60, .36, .16, 1.4, .009, .002, 0, 1]], lk: [.7, 0, 1.1, 1], over: t => { G.snow(t, 130, 3, { v: 1500, wind: 620, r: 3, a: .5 }); } },
    gate: { in: [MIST, .45], cam: [[1.0, .5, .5, 0], [1.55, .52, .60, 0]], par: [[0, .02, 0], [0, -.02, .2]], lk: [1, 0, 1.05, 1] },
    spear: { cam: [[1.05, .5, .48, -.05], [1.32, .5, .5, .03]], par: [[-.05, 0, 0], [.06, 0, .2]], lk: [.4, 0, 1.12, 1] },
    giant: { in: [BRUSH, .3], cam: [[1.62, .46, .60, .03], [1.08, .48, .47, -.02]], par: [[0, .06, 0], [0, -.05, .16]], warp: [[.55, .12, .26, 1.7, .016, .010, 0, 0], [.22, .15, .15, 1.3, .010, .008, 1, 1], [.72, .68, .16, 2.6, .014, .006, 0, 0]], lk: [.45, 0, 1.12, 1], over: (t, u) => { slash(t, C.cut2, [[1160, 380], [820, 640], [420, 1080], [-80, 1420]], 250, 91); if (t > C.cut2) G.splat(520, 900, -640, 380, 90, 19, 34, eo(seg(t, C.cut2, C.cut2 + .5)), 1 - seg(t, C.cut2 + .5, C.cut2 + .95)); return hit(t, C.cut2, 1.4); } },
    tip: { cam: [[1.7, .45, .42, .05], [2.0, .5, .5, -.02]], par: [[.05, 0, 0], [-.05, 0, .16]], lk: [.4, 0, 1.12, 1], over: (t, u) => { slash(t, C.cut1, [[-60, 620], [320, 700], [760, 1020], [1180, 1500]], 210, 77); if (t > C.cut1) G.splat(560, 900, 620, 420, 80, 9, 30, eo(seg(t, C.cut1, C.cut1 + .5)), 1 - seg(t, C.cut1 + .5, C.cut1 + .95)); return hit(t, C.cut1); } },
    legend: { in: [MIST, .5], cam: [[1.10, .5, .52, 0], [1.42, .5, .48, 0]], par: near, lk: [1.1, 0, 1.06, 1], over: t => { G.drift(t, 6, 61, { a: .4, v: 80 }); } },
    empty: { in: [MIST, .5], cam: [[1.45, .54, .66, 0], [1.03, .5, .5, 0]], par: [[0, 0, .1], [0, 0, 0]], lk: [1.15, 0, 1.04, 1], over: t => { G.drift(t, 7, 11, { a: .4 }); } },
    peak: { in: [BLOOM, .7, .5, .5], cam: [[1.55, .62, .66, 0], [1.18, .53, .43, 0]], par: [[0, .05, 0], [0, -.05, .06]], lk: [1.25, 0, 1.06, 1] },
    stairs: { in: [BRUSH, .4], cam: [[1.38, .5, .60, 0], [1.10, .5, .47, 0]], par: [[0, .05, 0], [0, -.05, .1]], lk: [.9, 0, 1.06, 1], over: t => { G.snow(t, 170, 4, { v: 380, wind: 220, r: 8 }); } },
    snow: { cam: [[1.45, .5, .30, -.02], [1.85, .5, .24, .02]], par: [[.03, 0, 0], [-.03, 0, .12]], warp: [[.36, .13, .09, 5, .018, .006, 0, 0], [.62, .10, .09, 5.6, .016, .006, 1, 0], [.80, .52, .12, 4.6, .016, .008, 0, 0], [.22, .45, .12, 4.2, .014, .008, 2, 0]], lk: [.6, 0, 1.08, 1], over: t => { G.snow(t, 260, 8, { v: 620, wind: 1300, r: 11, st: .9 }); } },
    court: { in: [BLOOM, .7, .72, .75], cam: [[1.05, .5, .5, 0], [1.30, .60, .62, 0]], par: [[-.03, 0, 0], [.03, 0, .14]], warp: [[.2, .18, .2, 1.2, .006, .004, 0, 0]], lk: [.85, 0, 1.05, 1], over: t => { G.drift(t, 9, 21, { a: .5, v: 90 }); } },
    monk: { in: [MIST, .35], cam: [[1.55, .42, .74, 0], [1.42, .43, .37, 0]], par: near, warp: [[.27, .86, .10, 3.3, .030, .004, 0, 1], [.27, .70, .12, 3.3, .012, .002, 0, 1], [.44, .33, .07, 1.6, .006, .003, 0, 0]], lk: [.4, 0, 1.06, 1], over: t => { G.drift(t, 8, 31, { a: .5, v: 90 }); } },
    draws: { in: [BRUSH, .3], cam: [[1.45, .42, .30, .03], [1.95, .40, .22, -.01]], par: [[.03, 0, 0], [-.03, 0, .12]], warp: [[.62, .10, .10, 3, .014, .006, 0, 0], [.35, .75, .16, 2.4, .012, .006, 1, 0]], lk: [.35, 0, 1.12, 1] },
    sweeps: { cam: [[1.32, .56, .60, 0], [1.46, .58, .62, 0]], par: near, warp: [[.66, .80, .10, 3.3, .032, .004, 0, 1], [.62, .66, .10, 3.3, .012, .002, 0, 1], [.5, .10, .28, 1.2, .006, .004, 0, 0]], lk: [.7, 0, 1.08, 1], over: t => { G.drift(t, 12, 41, { a: .55, v: 100 }); } },
    swing: { cam: [[1.15, .5, .42, .06], [1.75, .50, .28, -.05]], par: [[-.06, 0, 0], [.06, 0, .24]], warp: [[.28, .10, .16, 7, .022, .010, 0, 0], [.30, .75, .20, 5, .018, .010, 1, 0], [.80, .25, .12, 6, .014, .008, 0, 0]], lk: [.3, 0, 1.15, 1], over: (t, u) => { slash(t, C.swing, [[-80, 420], [360, 520], [820, 860], [1200, 1300]], 320, 55); if (t > C.swing) G.splat(300, 700, 900, 500, 110, 29, 34, eo(seg(t, C.swing, C.swing + .4)), 1); return hit(t, C.swing, 1.6); } },
    throat: { cam: [[1.42, .40, .33, 0], [1.60, .38, .33, 0]], par: near, warp: [[.33, .42, .07, 1.3, .004, .002, 0, 0]], lk: [.45, 0, 1.08, 1], over: (t, u) => { const x = 395 - 900 * Math.pow(1 - seg(u, 0, .1), 2) + (u > .1 ? 20 * Math.exp(-(u - .1) * 13) * Math.sin((u - .1) * 60) : 0), y = 1010, e = blade(x, y, 1, 1.0); G.petal(x - 150, e(150) - 25, 42, .1 + .3 * Math.exp(-u * 3) * Math.sin(u * 16), 1, .74);
      return { shake: u < .3 ? [Math.sin(t * 95) * 14 * Math.exp(-u * 12), 0] : [0, 0] }; } },
    inch: { cam: [[2.3, .30, .33, 0], [2.6, .30, .33, 0]], par: near, lk: [.35, 0, 1.1, 1], over: (t, u, s) => { const z = lerp(1.6, 1.75, ss(seg(t, s.t0, s.t1))), x = 430 + 3 * Math.sin(t * 9), e = blade(x, 1080, 1, z); G.petal(x - 230 * z, e(230) - 26 * z, 44 * z, .08, 1, .74); } },
    petal: { cam: [[1.75, .38, .36, 0], [2.05, .38, .36, 0]], lk: [.4, .045, .62, 1], over: (t, u, s) => { const z = lerp(1.55, 1.8, ss(seg(t, s.t0, s.t1))), e = blade(960, 1080, 1, z), px = 960 - 250 * z; G.petal(px, e(250) - 38 * z, 70 * z, .06 + .015 * Math.sin(t * 3), 1, .74); } },
    face: { in: [MIST, .3], cam: [[1.12, .5, .46, 0], [1.72, .46, .37, 0]], par: [[.02, 0, 0], [-.02, 0, .12]], warp: [[.18, .50, .12, 1.8, .010, .010, 0, 0], [.60, .55, .10, 1.6, .008, .008, 1, 0], [.2, .22, .12, 2, .010, .006, 2, 0]], lk: [.3, 0, 1.1, 1] },
    hand: { cam: [[1.12, .5, .5, 0], [1.42, .54, .50, 0]], par: near, warp: [[.50, .50, .45, 47, .0045, .0035, 0, 1], [.50, .50, .45, 61, .003, .004, 1, 1]], lk: [.35, 0, 1.12, 1] },
    smile: { in: [MIST, .45], cam: [[1.08, .5, .48, 0], [1.30, .5, .44, 0]], par: near, warp: [[.5, .75, .16, 1.3, .006, .003, 0, 0]], lk: [.4, 0, 1.06, 1] },
    recall: { in: [MIST, .3], cam: [[1.6, .5, .62, .01], [1.35, .5, .56, -.01]], par: [[.03, 0, .1], [-.03, 0, 0]], lk: [1, 0, 1.08, 1] },
    tree: { in: [BLOOM, .8, .6, .3], cam: [[1.32, .60, .36, 0], [1.06, .5, .48, 0]], par: [[.03, 0, .05], [-.03, 0, 0]], warp: [[.55, .15, .30, 1.2, .010, .006, 0, 0], [.25, .72, .18, 1.5, .008, .005, 1, 0], [.75, .40, .2, 1.4, .009, .005, 2, 0]], lk: [.8, 0, 1.05, 1], over: t => { G.drift(t, 24, 51, { a: .7, v: 150 }); const u = t * .23 % 1; } },
    kneel: { in: [MIST, .5], cam: [[1.32, .5, .56, 0], [1.10, .5, .52, 0]], par: near, lk: [.75, 0, 1.06, 1], over: t => { G.snow(t, 90, 14, { v: 150, wind: 60, r: 7 }); } },
    sword: { in: [BLOOM, .8, .5, .6], cam: [[1.22, .5, .55, 0], [1.05, .5, .5, 0]], par: near, lk: [.7, 0, 1.05, 1], over: (t, u, s) => { G.snow(t, 70, 15, { v: 120, wind: 40, r: 6 }); const k = TL.endPetal; settle(t, s.t0 + 1.7, k[0], k[1], k[2], 1.7); G.title(ss(seg(u, .9, 1.7)) * (1 - seg(t, TL.dur - .25, TL.dur))); return { dark: .9 * ss(seg(t, TL.dur - .22, TL.dur)) }; } },
  });
}
