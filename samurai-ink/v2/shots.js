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
    c.save(); c.transform(1, 0, 0, 1, 0, 0); for (let x = 0; x < L; x += 30) { const y0 = top(x + 15), y1 = bot(x + 15); c.drawImage(G.steel, x, 0, 30.6, 132, x, y0, 30.6, y1 - y0); } c.restore();      // painted steel, wrapped along the curve
    c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(240,222,194)'; c.fillRect(-10, -h * 1.8, L + 20, h * 3.6); c.globalCompositeOperation = 'source-over';
    let q = c.createLinearGradient(0, -h * .6, 0, h * .75); [[0, 'rgba(252,240,214,.62)'], [.14, 'rgba(252,240,214,.25)'], [.30, 'rgba(20,15,12,0)'], [.62, 'rgba(20,15,12,.12)'], [1, 'rgba(12,9,8,.80)']].forEach(([k, v]) => q.addColorStop(k, v)); c.fillStyle = q; c.fillRect(-10, -h * 1.6, L + 20, h * 3.2);
    c.lineCap = 'round'; for (const [w, o, d] of [[11, .16, 5], [2.6, .8, 0]]) { c.beginPath(); for (let x = 70; x <= L; x += 7) { const p = at(x, .27 + .06 * Math.sin(x * .036) * V(x * .011 + 4) + .09 * V(x * .024)); c.lineTo(p[0], p[1] + d); } c.strokeStyle = o > .5 ? `rgba(255,246,226,${o})` : `rgba(26,20,17,${o})`; c.lineWidth = w; c.stroke(); }      // temper line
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
    eyes: { cam: [[1.16, .50, .38, .02], [1.95, .47, .285, -.012]], par: [[.02, .01, 0], [-.02, -.01, .09]], warp: [[.12, .45, .18, 2.1, .014, .010, 0, 0], [.18, .62, .18, 1.6, .012, .012, 2, 0], [.86, .52, .14, 2.4, .010, .010, 1, 0]], lk: [0.25, 0, 1.13, 1.6],
      over: (t, u) => ({ dark: .9 * (1 - ss(seg(u, 0, .28))) }) },
    moon: { in: [BRUSH, .42], cam: [[1.55, .46, .34, 0], [1.04, .5, .49, 0]], par: [[0, .03, .02], [0, -.03, .16]], warp: [[.30, .62, .16, 2.4, .012, .006, 0, 0], [.62, .44, .10, 2.8, .010, .005, 1, 0], [.78, .42, .16, 1.2, .005, .004, 0, 0]], lk: [0.58, 0, 1.09, 1.6], over: t => { G.drift(t, 10, 5, { a: .45 }); } },
    graves: { in: [MIST, .4], cam: [[1.05, .5, .5, -.012], [1.42, .5, .58, .012]], par: [[-.03, 0, 0], [.03, 0, .14]], lk: [0.68, 0, 1.11, 1.6] },
    blade: { cam: [[1.5, .5, .45, 0], [1.62, .5, .45, 0]], lk: [0.43, .05, .5, 1.6], over: (t, u, s) => { const e = blade(150 + 26 * Math.sin(t * .5), 1010, -1, 1.35); settle(t, C.petal + .62, 540, e(290) - 32, 62, 1.5); } },
    sea: { in: [BRUSH, .4], cam: [[1.30, .47, .60, -.06], [1.10, .5, .53, .05]], par: [[.05, .02, 0], [-.05, -.02, .10]], warp: [[.40, .86, .36, 1.5, .007, .014, 0, 0], [.75, .80, .24, 1.9, .010, .014, 2, 0], [.42, .38, .20, 1.4, .010, .003, 0, 1]], lk: [0.50, 0, 1.13, 1.6], over: t => { G.snow(t, 130, 3, { v: 1500, wind: 620, r: 3, a: .5 }); } },
    gate: { in: [MIST, .45], cam: [[1.0, .5, .5, 0], [1.52, .49, .64, 0]], par: [[0, .02, 0], [0, -.02, .2]], warp: [[.46, .80, .10, 2.8, .010, .004, 0, 0]], lk: [0.72, 0, 1.08, 1.6] },
    spear: { cam: [[1.62, .50, .32, -.04], [1.22, .5, .45, .02]], par: [[-.05, 0, 0], [.06, 0, .2]], warp: [[.84, .40, .14, 4.2, .018, .008, 0, 0], [.74, .66, .16, 3.4, .014, .006, 1, 0]], lk: [0.29, 0, 1.15, 1.6] },
    giant: { in: [BRUSH, .3], cam: [[1.62, .46, .60, .03], [1.08, .48, .47, -.02]], par: [[0, .06, 0], [0, -.05, .16]], warp: [[.55, .12, .26, 1.7, .016, .010, 0, 0], [.22, .15, .15, 1.3, .010, .008, 1, 1], [.72, .68, .16, 2.6, .014, .006, 0, 0]], lk: [0.32, 0, 1.15, 1.6], over: (t, u) => { slash(t, C.cut2, [[1160, 380], [820, 640], [420, 1080], [-80, 1420]], 250, 91); if (t > C.cut2) G.splat(520, 900, -640, 380, 90, 19, 34, eo(seg(t, C.cut2, C.cut2 + .5)), 1 - seg(t, C.cut2 + .5, C.cut2 + .95)); return hit(t, C.cut2, 1.4); } },
    tip: { cam: [[1.55, .36, .48, .06], [1.95, .44, .42, -.03]], par: [[.05, 0, 0], [-.05, 0, .16]], warp: [[.84, .40, .14, 4.2, .018, .008, 0, 0]], lk: [0.29, 0, 1.15, 1.6], over: (t, u) => { slash(t, C.cut1, [[-60, 620], [320, 700], [760, 1020], [1180, 1500]], 210, 77); if (t > C.cut1) G.splat(560, 900, 620, 420, 80, 9, 30, eo(seg(t, C.cut1, C.cut1 + .5)), 1 - seg(t, C.cut1 + .5, C.cut1 + .95)); return hit(t, C.cut1); } },
    legend: { in: [MIST, .5], cam: [[1.08, .5, .5, 0], [1.50, .48, .36, 0]], par: near, lk: [0.79, 0, 1.09, 1.6], over: t => { G.drift(t, 6, 61, { a: .4, v: 80 }); } },
    empty: { in: [MIST, .5], cam: [[1.75, .62, .71, 0], [1.03, .5, .5, 0]], par: [[0, 0, .1], [0, 0, 0]], lk: [0.83, 0, 1.07, 1.6], over: t => { G.drift(t, 7, 11, { a: .4 }); } },
    peak: { in: [BLOOM, .7, .5, .5], cam: [[1.70, .70, .62, 0], [1.32, .60, .39, 0]], par: [[0, .05, 0], [0, -.05, .06]], lk: [0.90, 0, 1.09, 1.6] },
    stairs: { in: [BRUSH, .4], cam: [[1.62, .64, .67, 0], [1.10, .5, .5, 0]], par: [[0, .05, 0], [0, -.05, .1]], lk: [0.65, 0, 1.09, 1.6], over: t => { G.snow(t, 170, 4, { v: 380, wind: 220, r: 8 }); } },
    snow: { cam: [[1.25, .5, .56, -.015], [1.62, .5, .54, .015]], par: [[.03, 0, 0], [-.03, 0, .12]], warp: [[.24, .77, .14, 4.8, .020, .008, 0, 0], [.72, .60, .10, 4.2, .012, .006, 1, 0], [.80, .26, .2, 2.6, .010, .006, 2, 0], [.2, .3, .2, 2.4, .010, .006, 0, 0]], lk: [0.43, 0, 1.11, 1.6], over: t => { G.snow(t, 260, 8, { v: 620, wind: 1300, r: 11, st: .9 }); } },
    court: { in: [BLOOM, .7, .72, .75], cam: [[1.04, .5, .5, 0], [1.48, .62, .39, 0]], par: [[-.03, 0, 0], [.03, 0, .14]], warp: [[.55, .16, .25, 1.2, .006, .004, 0, 0]], lk: [0.61, 0, 1.08, 1.6], over: t => { G.drift(t, 9, 21, { a: .5, v: 90 }); } },
    monk: { in: [MIST, .35], cam: [[1.55, .64, .70, 0], [1.50, .52, .35, 0]], par: near, warp: [[.80, .81, .11, 3.3, .030, .005, 0, 1], [.68, .66, .10, 3.3, .012, .002, 0, 1], [.52, .33, .07, 1.6, .006, .003, 0, 0]], lk: [0.29, 0, 1.09, 1.6], over: t => { G.drift(t, 8, 31, { a: .5, v: 90 }); } },
    draws: { in: [BRUSH, .3], cam: [[1.18, .5, .56, .02], [1.72, .5, .32, -.01]], par: [[.03, 0, 0], [-.03, 0, .12]], warp: [[.28, .70, .13, 3.2, .014, .006, 0, 0], [.74, .72, .13, 2.8, .014, .006, 1, 0]], lk: [0.25, 0, 1.15, 1.6] },
    sweeps: { cam: [[1.18, .5, .60, 0], [1.42, .46, .66, 0]], par: near, warp: [[.36, .83, .11, 3.3, .034, .004, 0, 1], [.42, .70, .09, 3.3, .010, .002, 0, 1], [.6, .10, .28, 1.2, .006, .004, 0, 0]], lk: [0.50, 0, 1.11, 1.6], over: t => { G.drift(t, 12, 41, { a: .55, v: 100 }); } },
    swing: { cam: [[1.22, .50, .52, .07], [1.62, .58, .40, -.05]], par: [[-.06, 0, 0], [.06, 0, .24]], warp: [[.22, .68, .16, 7, .022, .010, 0, 0], [.55, .70, .16, 5.5, .016, .010, 1, 0], [.25, .55, .12, 6, .012, .008, 2, 0]], lk: [0.22, 0, 1.18, 1.6], over: (t, u) => { slash(t, C.swing, [[-80, 420], [360, 520], [820, 860], [1200, 1300]], 320, 55); if (t > C.swing) G.splat(300, 700, 900, 500, 110, 29, 34, eo(seg(t, C.swing, C.swing + .4)), 1); return hit(t, C.swing, 1.6); } },
    throat: { cam: [[1.36, .42, .46, 0], [1.46, .42, .46, 0]], par: near, warp: [[.42, .56, .08, 1.3, .006, .003, 0, 0]], lk: [0.32, 0, 1.11, 1.6], over: (t, u) => { const x = 452 - 900 * Math.pow(1 - seg(u, 0, .1), 2) + (u > .1 ? 20 * Math.exp(-(u - .1) * 13) * Math.sin((u - .1) * 60) : 0), y = 1100, e = blade(x, y, 1, 1.0); G.petal(x - 150, e(150) - 25, 42, .1 + .3 * Math.exp(-u * 3) * Math.sin(u * 16), 1, .74);
      return { shake: u < .3 ? [Math.sin(t * 95) * 14 * Math.exp(-u * 12), 0] : [0, 0] }; } },
    inch: { cam: [[2.2, .35, .50, 0], [2.45, .35, .50, 0]], par: near, warp: [[.42, .56, .08, 1.3, .006, .003, 0, 0]], lk: [0.25, 0, 1.13, 1.6], over: (t, u, s) => { const z = lerp(1.6, 1.75, ss(seg(t, s.t0, s.t1))), x = 560 + 3 * Math.sin(t * 9), e = blade(x, 1060, 1, z); G.petal(x - 230 * z, e(230) - 26 * z, 44 * z, .08, 1, .74); } },
    petal: { cam: [[1.7, .40, .42, 0], [1.95, .40, .42, 0]], lk: [0.29, .045, .62, 1.6], over: (t, u, s) => { const z = lerp(1.55, 1.8, ss(seg(t, s.t0, s.t1))), e = blade(960, 1080, 1, z), px = 960 - 250 * z; G.petal(px, e(250) - 38 * z, 70 * z, .06 + .015 * Math.sin(t * 3), 1, .74); } },
    face: { in: [MIST, .3], cam: [[1.10, .5, .46, 0], [2.0, .48, .275, 0]], par: [[.02, 0, 0], [-.02, 0, .12]], warp: [[.12, .45, .12, 1.8, .010, .010, 0, 0], [.72, .45, .12, 1.6, .010, .010, 1, 0]], lk: [0.22, 0, 1.13, 1.6] },
    hand: { cam: [[1.12, .5, .5, 0], [1.42, .54, .50, 0]], par: near, warp: [[.50, .50, .45, 47, .0045, .0035, 0, 1], [.50, .50, .45, 61, .003, .004, 1, 1]], lk: [0.25, 0, 1.15, 1.6] },
    smile: { in: [MIST, .45], cam: [[1.05, .5, .48, 0], [1.38, .57, .37, 0]], par: near, warp: [[.52, .68, .14, 1.3, .008, .004, 0, 0]], lk: [0.29, 0, 1.09, 1.6] },
    recall: { in: [MIST, .3], cam: [[1.55, .5, .56, .01], [1.25, .5, .52, -.01]], par: [[.03, 0, .1], [-.03, 0, 0]], lk: [0.72, 0, 1.11, 1.6] },
    tree: { in: [BLOOM, .8, .6, .3], cam: [[1.40, .48, .40, 0], [1.05, .5, .5, 0]], par: [[.03, 0, .05], [-.03, 0, 0]], warp: [[.45, .24, .24, 1.3, .010, .005, 0, 0], [.65, .52, .22, 1.5, .009, .005, 1, 0]], lk: [0.58, 0, 1.08, 1.6], over: t => { G.drift(t, 24, 51, { a: .7, v: 150 }); const u = t * .23 % 1; } },
    kneel: { in: [MIST, .5], cam: [[1.60, .52, .44, 0], [1.16, .5, .54, 0]], par: near, warp: [[.24, .80, .10, 2.2, .010, .012, 0, 0], [.16, .60, .12, 1.8, .010, .004, 1, 0]], lk: [0.54, 0, 1.09, 1.6], over: t => { G.drift(t, 8, 71, { a: .5, v: 90 }); } },
    sword: { in: [BLOOM, .8, .5, .6], cam: [[1.22, .47, .46, 0], [1.06, .5, .5, 0]], par: [[0, 0, 0], [0, 0, 0]], warp: [[.72, .16, .22, 1.3, .006, .005, 0, 0], [.85, .86, .14, 1.6, .008, .005, 1, 0]], lk: [.55, 0, 1.08, 1.4], over: (t, u, s) => { G.drift(t, 9, 81, { a: .5, v: 80 });
      const v = clamp(u / (s.t1 - s.t0)), e = lerp(v, ss(v), .6), z = lerp(1.22, 1.06, e), x = ((.436 - lerp(.47, .5, e)) * z + .5) * W, y = ((.3585 - lerp(.46, .5, e)) * z + .5) * H; settle(t, s.t0 + 1.7, x, y - 7 * z, 29 * z, 1.7);
      G.title(ss(seg(u, 1.0, 1.7)) * (1 - seg(t, TL.dur - .25, TL.dur))); return { dark: .9 * ss(seg(t, TL.dur - .22, TL.dur)) }; } },
  });
}
