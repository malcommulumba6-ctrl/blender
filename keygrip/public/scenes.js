// Original start frames, painted in code. Each layer is painted once for colour and stamped into a depth map
// (0 = far, 1 = near), so the camera engine gets true parallax instead of an estimate. Standing objects are left
// out of a second copy, the plate, which the engine shows when a move uncovers what is behind them.
export const W = 1600, H = 1000;
const mk = (w = W, h = H) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32;

function paint(fn) {
  const color = mk(), depth = mk(), plate = mk(), plateDepth = mk(), tmp = mk(), ctx = x => x.getContext('2d'), g = ctx(color), d = depth.getContext('2d', { willReadFrequently: true }), pg = ctx(plate), pd = ctx(plateDepth), c = ctx(tmp);
  for (const x of [d, pd]) { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); }
  const lin = (x0, y0, x1, y1, ...s) => { const q = c.createLinearGradient(x0, y0, x1, y1); s.forEach((v, i) => q.addColorStop(i / (s.length - 1), v)); return q; };
  const rad = (x, y, r, ...s) => { const q = c.createRadialGradient(x, y, 0, x, y, r); s.forEach((v, i) => q.addColorStop(i / (s.length - 1), v)); return q; };
  const poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
  const path = (f, s) => { c.fillStyle = f; c.fill(new Path2D(s)); };
  const line = (f, w, s) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.stroke(new Path2D(s)); };
  const rect = (f, x, y, w, h, r = 0) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const disc = (f, x, y, r, ry = r) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fill(); };
  // near: one depth, or [top y, depth, bottom y, depth] for ground planes. glow layers leave depth alone.
  const layer = (near, draw) => {
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); draw(); const back = Array.isArray(near) || near < .45 /* glows (null) too */; g.drawImage(tmp, 0, 0); if (back) pg.drawImage(tmp, 0, 0);
    if (near === null) return;
    const v = n => `rgb(${n * 255 | 0},${n * 255 | 0},${n * 255 | 0})`;
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = Array.isArray(near) ? lin(0, near[0], 0, near[2], v(near[1]), v(near[3])) : v(near);
    c.fillRect(0, 0, W, H); d.drawImage(tmp, 0, 0); if (back) pd.drawImage(tmp, 0, 0);
  };
  fn({ layer, lin, rad, poly, path, line, rect, disc, c });
  return { color, depth, plate, plateDepth };
}

const ridge = (r, y, amp, n) => { let s = `M0 ${H}L0 ${y}`; for (let i = 1; i <= n; i++) s += `L${i * W / n} ${y - r() * amp}`; return s + `L${W} ${H}Z`; };

const DEFS = [
  { id: 'light', name: 'Last light', sub: [.66, .42, .16], draw({ layer, lin, rad, path, poly, rect, disc, line }) {
    const r = rng(4);
    layer(0, () => { rect(lin(0, 0, 0, 640, '#27355f', '#8d5f86', '#f0906f', '#ffd49a'), 0, 0, W, H); disc(rad(420, 560, 420, '#fff3c8', '#ffc98688', '#ffc98600'), 420, 560, 420); disc('#fff6d8', 420, 560, 52);
      for (let i = 0; i < 9; i++) disc(`rgba(255,${170 + r() * 50 | 0},160,.35)`, r() * W, 180 + r() * 260, 160 + r() * 200, 10 + r() * 14); });
    layer(.1, () => path(lin(0, 520, 0, 640, '#a5667c', '#c9806f'), 'M0 640L0 590Q160 530 300 600T620 640Z'));
    layer([630, .08, 1000, .75], () => { rect(lin(0, 630, 0, H, '#e39a78', '#6d5a80', '#222f55'), 0, 630, W, 370); for (let i = 0; i < 90; i++) { const y = 636 + r() ** 1.6 * 350; rect(`rgba(255,226,170,${.5 - (y - 636) / 900})`, 420 + (r() - .5) * (120 + (y - 630) * 2), y, 30 + r() * 90, 2 + (y - 630) / 70, 3); } });
    layer([600, .42, 1000, .72], () => { path(lin(800, 600, 1300, H, '#5d4763', '#241f3b'), 'M720 1000L790 860L850 830L880 730L960 690L990 640L1180 622L1330 650L1450 640L1600 700L1600 1000Z'); path('#8d6473', 'M990 640L1180 622L1330 650L1240 662L1130 654L1050 690L960 690Z'); path('#e59b7a55', 'M880 730L960 690L940 800L850 830ZM790 860L850 830L830 960L750 940Z'); });
    layer(.5, () => { poly(lin(1000, 0, 1110, 0, '#ffe3c4', '#e6a999', '#7a5a7c'), 1012, 650, 1030, 290, 1082, 290, 1102, 650); poly(lin(1000, 0, 1110, 0, '#d8553f', '#9b3546', '#54294a'), 1017, 550, 1022, 460, 1092, 460, 1097, 550); poly(lin(1000, 0, 1110, 0, '#d8553f', '#9b3546', '#54294a'), 1026, 370, 1030, 290, 1082, 290, 1087, 370);
      rect('#3a2744', 1016, 276, 80, 16, 4); rect('#fff2b8', 1034, 226, 44, 50); rect('#3a2744', 1053, 226, 6, 50); path('#7c2f42', 'M1024 228Q1056 176 1088 228Z'); rect('#3a2744', 1053, 178, 5, 26); rect('#4a3350', 1046, 590, 22, 50, 10);
      rect('#d9a596', 1112, 590, 130, 62); poly('#8c3645', 1100, 594, 1130, 552, 1226, 552, 1256, 594); rect('#ffe9a0', 1140, 608, 20, 24); rect('#ffe9a0', 1190, 608, 20, 24); });
    layer(null, () => { poly(lin(1056, 0, 200, 0, '#fff4c0cc', '#fff4c000'), 1050, 240, 1050, 262, 150, 380, 150, 160); disc(rad(1056, 250, 150, '#fff6cf', '#ffe59a66', '#ffe59a00'), 1056, 250, 150); });
    layer(.95, () => { path('#151430', 'M0 1000L0 850Q120 800 240 880Q340 910 420 1000Z'); for (let i = 0; i < 60; i++) { const x = r() * 380, y = 880 + Math.abs(x - 140) * .22; line('#1b1a3a', 4, `M${x} ${y + 40}Q${x + 6} ${y - 30} ${x + 22 + r() * 20} ${y - 40 - r() * 60}`); } });
  } },
  { id: 'alley', name: 'Wet neon', sub: [.5, .64, .2], draw({ layer, lin, rad, path, poly, rect, disc, line }) {
    const r = rng(11);
    layer(0, () => { rect(lin(0, 0, 0, 700, '#1a1440', '#5b2a6e', '#ff7f8e'), 0, 0, W, H); disc(rad(800, 600, 460, '#ffd0a8', '#ff7f8e77', '#ff7f8e00'), 800, 600, 460); });
    layer(.1, () => { for (let i = 0; i < 9; i++) { const x = 560 + i * 54, h = 160 + r() * 240; rect('#6d3474', x, 640 - h, 50, h); for (let j = 0; j < h / 24 - 1; j++) if (r() > .4) rect('#ffc48a', x + 8 + (r() * 3 | 0) * 12, 648 - h + j * 24, 8, 11); } });
    layer([610, .1, 1000, .95], () => { rect(lin(0, 610, 0, H, '#c4627f', '#4a2763', '#171331'), 0, 620, W, 380); for (let i = 0; i < 70; i++) { const y = 630 + r() * 360; rect(['#ff5d8f44', '#4fd3e044', '#ffc26b44'][i % 3], r() * W, y, 10 + r() * 34, 20 + r() * 90, 8); } });
    for (const [s, n] of [[0, .3], [1, .55], [2, .85]]) for (const m of [0, 1]) layer(n, () => {
      const X = x => m ? W - x : x, e = [520, 370, 170][s], w = [150, 200, 170][s], b = [690, 800, 960][s], t = [170, 30, -60][s];
      poly(lin(X(e - w), 0, X(e), 0, '#1c1538', ['#5d2f69', '#43265c', '#2b1c47'][s]), X(e - w), t, X(e), t + 60, X(e), b - 30, X(e - w), b);
      for (let y = t + 90; y < b - 190; y += 78) for (let k = 0; k < 3; k++) rect(r() > .45 ? '#ffbf7d' : '#2a1b45', X(e - 34 - k * (w / 3.4)) - 14, y, 28, 44, 2);
      const col = ['#ff5d8f', '#4fd3e0', '#ffc26b'][(s + m) % 3], y = t + 150; rect('#171031', X(e + 24) - 24, y, 48, 190, 8); c_glow(X(e + 24), y + 95, col); for (let j = 0; j < 4; j++) { rect(col, X(e + 24) - 13, y + 16 + j * 42, 26, 6, 3); rect(col, X(e + 24) - 3 + (j % 2) * 7, y + 16 + j * 42, 6, 28, 3); }
      rect(col, X(e) - (m ? 0 : 90), b - 170, 90, 10, 4);
    });
    function c_glow(x, y, col) { disc(rad(x, y, 130, col + '88', col + '00'), x, y, 130); }
    layer(.62, () => { disc('#120d28aa', 800, 822, 240, 20); path(lin(0, 610, 0, 810, '#ffcf6e', '#e8743f', '#8d2f4c'), 'M610 800L604 720Q610 690 650 684L690 616Q700 602 724 602L876 602Q900 602 910 616L950 684Q990 690 996 720L990 800Z'); path(lin(0, 610, 0, 690, '#3c2a63', '#8d5a8f'), 'M676 684L712 626Q718 618 730 618L870 618Q882 618 888 626L924 684Z'); rect('#2a1737', 630, 790, 70, 40, 8); rect('#2a1737', 900, 790, 70, 40, 8); rect('#3a1a35', 700, 730, 200, 36, 8); rect('#fff', 745, 590, 110, 14, 4);
      for (const x of [652, 948]) { disc('#fffbe0', x, 732, 26, 17); } });
    layer(null, () => { for (const x of [652, 948]) disc(rad(x, 732, 150, '#fff6cfcc', '#ffd98a33', '#ffd98a00'), x, 732, 150); for (const x of [652, 948]) rect(lin(0, 830, 0, 1000, '#ffe9a866', '#ffe9a800'), x - 30, 830, 60, 170, 20); });
    layer(.7, () => line('#0e0a22', 3, 'M0 200Q800 330 1600 160M0 90Q700 260 1600 60'));
  } },
  { id: 'dunes', name: 'Two moons', sub: [.42, .62, .13], draw({ layer, lin, rad, path, disc, rect, line }) {
    const r = rng(8);
    layer(0, () => { rect(lin(0, 0, 0, 700, '#0d4a5a', '#2f8f8c', '#f6d9a0'), 0, 0, W, H); for (let i = 0; i < 90; i++) disc('#ffffffaa', r() * W, r() * 330, r() * 2.2); disc('#f7e7c2', 1090, 270, 150); disc('#e3c79a', 1130, 300, 34); disc('#e3c79a', 1030, 220, 22); disc('#2f8f8c44', 1140, 250, 150); disc('#f4b490', 760, 170, 42); });
    layer(.1, () => path(lin(0, 420, 0, 640, '#c98a6c', '#e8b583'), 'M0 640L60 560L180 548L210 470L380 462L420 560L560 590L700 580L730 510L800 505L830 600L1200 620L1260 480L1440 470L1490 580L1600 590L1600 700L0 700Z'));
    layer([600, .18, 760, .4], () => { path(lin(0, 590, 0, 800, '#f0bd84', '#d08655'), 'M0 650Q300 590 640 650T1200 630T1600 660L1600 900L0 900Z'); path('#b9684c', 'M640 650Q900 700 1200 630Q1000 730 700 760Q760 700 640 650Z'); });
    layer([700, .42, 1000, .75], () => { path(lin(0, 690, 0, H, '#eaa367', '#b05b43'), 'M0 760Q360 660 760 770T1600 740L1600 1000L0 1000Z'); path('#96483f', 'M330 712Q560 700 760 770Q1100 850 1600 830L1600 1000L900 1000Q760 830 330 712Z'); for (let i = 0; i < 16; i++) disc('#8b4239', 660 - i * 34, 748 + i * i * .95, 6 + i * .5, 3); });
    layer(.5, () => { path('#7a3b3a88', 'M680 752L1010 820L1000 834L664 762Z'); path(lin(630, 0, 720, 0, '#fff1d6', '#d98d62', '#7d3c40'), 'M640 752L650 640Q654 590 676 588Q700 590 706 640L722 752L694 756L684 690L668 756Z'); path('#c8402f', 'M650 624Q680 648 704 622L706 640Q770 640 812 612Q800 660 706 662Q670 662 648 644Z'); disc(lin(650, 0, 706, 0, '#fff6e2', '#c98465'), 678, 572, 28); path('#184e59', 'M662 566Q680 554 702 566Q702 588 680 588Q662 586 662 566Z'); line('#4a2430', 6, 'M722 560L738 756'); });
    layer(.96, () => { path('#5b2535', 'M1180 1000Q1300 830 1600 860L1600 1000Z'); path('#74303a', 'M1430 890Q1420 760 1470 740Q1500 750 1492 830L1530 826Q1526 780 1552 776Q1580 790 1560 860L1496 880L1496 940L1430 940Z'); });
  } },
  { id: 'cable', name: 'High line', sub: [.55, .45, .17], draw({ layer, lin, rad, path, rect, disc, line }) {
    const r = rng(21);
    layer(0, () => { rect(lin(0, 0, 0, 800, '#4aa3d8', '#a8dcee', '#fdf3dc'), 0, 0, W, H); for (const [x, y, s] of [[260, 210, 1.2], [1250, 160, 1], [760, 330, .7]]) for (let i = 0; i < 6; i++) disc('#ffffffcc', x + (i - 2.5) * 50 * s, y + (i % 2) * 14, 60 * s, 30 * s); });
    layer(.1, () => { path('#9dbfd6', 'M0 1000L0 560L190 350L330 500L520 270L760 560L930 430L1180 240L1400 480L1600 380L1600 1000Z'); path('#ffffff', 'M190 350L250 414L210 430L180 410L140 440L126 420ZM520 270L610 379L560 372L530 410L490 370L440 390L428 379ZM1180 240L1285 354L1230 350L1190 390L1150 340L1090 360L1082 314Z'); path('#7ea6c655', 'M520 270L760 560L700 800L560 520ZM1180 240L1400 480L1360 800L1200 480Z'); });
    layer(.24, () => path(lin(0, 540, 0, 900, '#5f8fae', '#a9c8cf'), ridge(r, 720, 160, 14)));
    layer([700, .35, 1000, .65], () => { path(lin(0, 740, 0, H, '#f5fbff', '#a9c6df'), 'M0 830Q400 700 820 840T1600 790L1600 1000L0 1000Z'); });
    const fir = (x, y, s, a, b) => { for (let k = 0; k < 4; k++) { const w = (30 + k * 17) * s, yy = y - (190 - k * 46) * s; path(a, `M${x} ${yy - 60 * s}L${x + w} ${yy + 24 * s}L${x - w} ${yy + 24 * s}Z`); path(b, `M${x} ${yy - 60 * s}L${x - w} ${yy + 24 * s}L${x - w * .3} ${yy + 6 * s}Z`); } };
    layer(.46, () => { for (let i = 0; i < 22; i++) { const x = r() * W; if (Math.abs(x - 880) > 200) fir(x, 850 + r() * 50, .6 + r() * .4, '#2b6170', '#e6f4fa'); } });
    layer(.52, () => line('#26303f', 5, 'M0 210Q800 390 1600 120'));
    layer(.6, () => { line('#26303f', 9, 'M880 296L880 370M850 294L910 288'); rect(lin(770, 0, 990, 0, '#ff7a55', '#e2442f', '#9c2531'), 770, 366, 220, 180, 26); rect('#fff1dc', 770, 480, 220, 16); for (let i = 0; i < 3; i++) { rect(lin(0, 396, 0, 466, '#24455e', '#8fc7dc'), 788 + i * 64, 394, 56, 72, 8); disc('#1d2738', 816 + i * 64, 446, 11); rect('#1d2738', 802 + i * 64, 454, 28, 12, 5); } rect('#5e1826', 790, 540, 180, 10, 4); });
    layer(.95, () => { fir(110, 1090, 2, '#123644', '#dcedf5'); fir(1500, 1120, 1.7, '#123644', '#dcedf5'); });
  } },
  { id: 'counter', name: 'Midnight counter', sub: [.5, .5, .2], draw({ layer, lin, rad, path, rect, disc, line }) {
    layer(.02, () => { rect(lin(0, 0, 0, H, '#12343b', '#1d5a5c'), 0, 0, W, H); for (let y = 0; y < 560; y += 40) for (let x = (y / 40 % 2) * 40 - 40; x < W; x += 80) rect(y % 120 ? '#256a69' : '#1f605f', x + 2, y + 2, 76, 36, 3); });
    layer(.16, () => { for (const y of [230, 400]) { rect('#7b4430', 120, y, 1360, 18, 3); for (let i = 0; i < 21; i++) { const x = 150 + i * 64, h = 60 + (i * 37 % 50); rect(['#e8a33d', '#d9563e', '#7fb7a6', '#f3dfb7', '#8c3b4a'][(i * 3 + y) % 5], x, y - h, 36, h, 8); rect('#0f2c33', x + 12, y - h - 14, 12, 16, 3); rect('#fff4d855', x + 5, y - h + 10, 5, h - 20, 2); } } });
    layer(null, () => { for (const x of [360, 800, 1240]) disc(rad(x, 210, 430, '#ffd88a99', '#ffb85a33', '#ffb85a00'), x, 210, 430); });
    layer(.5, () => { path(lin(660, 0, 940, 0, '#fff3df', '#e8c9a8', '#a97a6b'), 'M610 720Q610 540 720 506L880 506Q990 540 990 720Z'); path('#2f7d78', 'M690 720L706 540L894 540L910 720Z'); line('#2f7d78', 12, 'M710 545L738 500M890 545L862 500'); rect('#c98663', 768, 452, 64, 70, 20); disc(lin(730, 0, 870, 0, '#f3b98c', '#c27f5e'), 800, 396, 66, 78); path('#2a1a24', 'M728 392Q720 300 800 300Q882 300 872 392Q866 350 838 346Q770 356 746 346Q732 362 728 392Z'); path('#fff', 'M726 340Q800 312 874 340L872 318Q800 270 728 318Z'); disc('#2a1a24', 776, 398, 6); disc('#2a1a24', 826, 398, 6); line('#8c4a3d', 5, 'M782 436Q800 448 820 436'); line('#6d3a36', 4, 'M766 380L786 378M816 378L836 380'); line('#e3a37c', 34, 'M640 640Q650 700 740 706M960 640Q950 700 862 706'); });
    layer(.6, () => { for (const x of [360, 800, 1240]) { line('#0d2227', 5, `M${x} 0L${x} 120`); path(lin(x - 80, 0, x + 80, 0, '#f0674a', '#a32e35'), `M${x - 84} 190Q${x - 70} 116 ${x} 112Q${x + 70} 116 ${x + 84} 190Z`); disc('#fff3c4', x, 190, 60, 12); } });
    layer([700, .55, 860, .85], () => { rect(lin(0, 700, 0, 790, '#e0975a', '#a85a38'), 0, 712, W, 90); rect(lin(0, 800, 0, H, '#5b2b2c', '#25141f'), 0, 800, W, 200); for (let x = 0; x < W; x += 90) rect('#7a3a33', x + 6, 818, 78, 190, 4); });
    layer(.8, () => { for (const [x, s] of [[790, 1.25], [340, 1], [1260, 1]]) { path(lin(x - 90, 0, x + 90, 0, '#fff', '#8fb8c2'), `M${x - 90 * s} 716Q${x - 70 * s} ${716 + 74 * s} ${x - 36 * s} ${716 + 76 * s}L${x + 36 * s} ${716 + 76 * s}Q${x + 70 * s} ${716 + 74 * s} ${x + 90 * s} 716Z`); disc('#d9563e', x, 716, 90 * s, 18 * s); disc('#f6c667', x, 716, 78 * s, 13 * s); disc('#fff7e0', x - 26, 712, 22, 9); disc('#ff9d2e', x - 26, 711, 9, 5); path('#2c6a4d', `M${x + 14} 716L${x + 50} 690L${x + 60} 716Z`); } });
    layer(null, () => { for (const x of [330, 800, 1250]) for (let i = 0; i < 6; i++) disc(rad(x + Math.sin(i) * 26, 670 - i * 34, 70, '#ffffff2e', '#ffffff00'), x + Math.sin(i) * 26, 670 - i * 34, 70); });
    layer(.98, () => { disc('#160d18', 130, 990, 130, 70); rect('#160d18', 110, 960, 40, 60); disc('#160d18', 1490, 1000, 140, 70); });
  } },
  { id: 'glass', name: 'Glasshouse', sub: [.5, .55, .15], draw({ layer, lin, rad, path, rect, disc, line }) {
    const r = rng(33);
    layer(0, () => { rect(lin(0, 0, 0, 800, '#ffe08a', '#ffc6b0', '#f58fa0'), 0, 0, W, H); disc(rad(800, 330, 520, '#ffffff', '#fff0b888', '#fff0b800'), 800, 330, 520); });
    for (const [n, w, t, col] of [[.12, 260, 260, '#d98a8a'], [.28, 400, 160, '#b3636f'], [.48, 590, 30, '#7c3a56']]) layer(n, () => { line(col, 8 + n * 34, `M${800 - w} 900L${800 - w} ${t + w * .8}Q${800 - w} ${t} 800 ${t}Q${800 + w} ${t} ${800 + w} ${t + w * .8}L${800 + w} 900`); for (const k of [-.6, -.2, .2, .6]) line(col, 3 + n * 10, `M${800 + w * k} ${t + w * .8 * k * k * .7}L${800 + w * k} ${t + w * .5}`); });
    layer([700, .12, 1000, .9], () => { path(lin(0, 700, 0, H, '#f6b49a', '#93506a'), 'M640 700L960 700L1500 1000L100 1000Z'); path('#2f6b52', 'M0 1000L0 760L640 700L100 1000ZM1600 1000L1600 760L960 700L1500 1000Z'); for (let i = 1; i < 6; i++) { const q = i * i / 25; line('#7c3a5666', 2 + i, `M${640 - 540 * q} ${700 + 300 * q}L${960 + 540 * q} ${700 + 300 * q}`); } });
    const leaf = (x, y, s, a, f) => { const dx = Math.cos(a) * 200 * s, dy = Math.sin(a) * 200 * s, nx = -dy * .28, ny = dx * .28; path(f, `M${x} ${y}Q${x + dx * .5 + nx} ${y + dy * .5 + ny} ${x + dx} ${y + dy}Q${x + dx * .5 - nx} ${y + dy * .5 - ny} ${x} ${y}Z`); line('#ffffff22', 3 * s, `M${x} ${y}L${x + dx * .9} ${y + dy * .9}`); };
    for (const [n, k, s, cols] of [[.34, 10, .6, ['#5fa06a', '#3f8560']], [.66, 9, 1, ['#2f7d58', '#1f5f50']]]) layer(n, () => { for (const side of [-1, 1]) for (let i = 0; i < k; i++) { const x = 800 + side * (n < .5 ? 330 : 560) + (r() - .5) * 170, y = n < .5 ? 760 : 900; leaf(x, y, s * (.8 + r() * .7), -Math.PI / 2 + (r() - .5) * 1.9, cols[i % 2]); if (i % 3 === 0) disc(i % 2 ? '#ff6b5e' : '#fff0c9', x + 20, y - 170 * s, 20 * s); } });
    layer(.5, () => { disc('#5f2f4a88', 800, 868, 120, 14); path(lin(720, 0, 880, 0, '#3f7fd0', '#234a9a', '#1b2c66'), 'M730 866Q744 700 768 640L832 640Q860 700 874 866Z'); path(lin(740, 0, 860, 0, '#fff', '#cfd4ea'), 'M758 640Q752 566 784 556L818 556Q850 566 844 640Z'); rect('#c98663', 788, 530, 26, 34, 8); disc('#d79a74', 801, 508, 28, 32); path('#3b1f2c', 'M770 516Q762 466 802 464Q844 466 834 520Q850 560 830 566Q826 510 812 490Q790 500 770 516Z'); path('#ffcf4a', 'M744 484Q800 440 862 484Q800 500 744 484ZM774 474Q780 440 802 440Q826 440 830 474Z'); line('#d79a74', 13, 'M760 580Q726 640 766 676M842 580Q880 620 876 690'); rect('#e8743f', 852, 690, 50, 40, 6); });
    layer(.97, () => { for (const [x, a] of [[-20, -.5], [-20, -.95], [40, -1.35], [1620, -2.6], [1620, -2.15], [1560, -1.8]]) leaf(x, 1030, 1.75, a, '#123f3c'); });
  } },
];
const cache = {};
export const SCENES = DEFS.map(({ id, name, sub }) => ({ id, name, sub }));
export const scene = id => cache[id] ||= paint((DEFS.find(d => d.id === id) || DEFS[0]).draw);

// Uploaded pictures have no depth, so estimate: the marked subject is near, ground rises toward the viewer.
export function guessDepth([sx, sy, sr], aspect) {
  const c = mk(160, 100), g = c.getContext('2d'), im = g.createImageData(160, 100);
  for (let y = 0; y < 100; y++) for (let x = 0; x < 160; x++) {
    const dx = (x / 160 - sx) * aspect, dy = (y / 100 - sy) / 1.35, q = Math.hypot(dx, dy) / sr;
    const t = Math.min(1, Math.max(0, (1.5 - q) / .9)), blob = t * t * (3 - 2 * t) * .58, g0 = Math.max(0, y / 100 - sy) * .75;
    const v = Math.min(1, Math.max(blob, g0) + .06) * 255, i = (y * 160 + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
