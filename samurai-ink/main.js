import { makeComp, layerSet } from './engine/comp.js';
import { DUR, SHOTS, VO, HIT, TT } from './story.js';
import { VERM } from './figures.js';
import * as SC from './scenes.js';
import { clamp } from '/core/lib.js';
const comp = makeComp(document.getElementById('c')), A = layerSet(1080, 1920), B = layerSet(1080, 1920);
for (const f of ['600 40px CormorantSC', 'italic 600 40px Cormorant']) await document.fonts.load(f);
function subtitle(L, v, p, a, invert) {
  const size = 60, c = invert ? L.cc : L.cd; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a * .95; c.fillStyle = invert ? 'rgb(238,229,210)' : '#000'; c.font = `italic 600 ${size}px Cormorant`; c.letterSpacing = '1px';
  v.text.split('\n').forEach((l, i) => c.fillText(l, p[0] + 36, p[1] + i * 73)); c.restore();
  const k = L.cc; k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = a * .92; k.fillStyle = `rgb(${VERM})`; k.fillRect(p[0], p[1] - 31, 19, 19); k.restore();
}
const BLOOM = .7;
window.DUR = DUR; window.EV = [{ t: 0, type: 'data', SHOTS, VO, HIT, TT }];
window.render = t => {
  const i = SHOTS.findLastIndex(s => s.t <= t + 1e-6), s = SHOTS[i], k = s.bloom ? (t - s.t) / BLOOM : 1, two = k < 1;
  A.clear(); let L = A, o = SC[two ? SHOTS[i - 1].id : s.id](A, t) || {};
  if (two) { B.clear(); L = B; const n = SC[s.id](B, t) || {}; o = { ...o, paperB: n.paper, bleedB: n.bleed, trans: [...s.bloom, 3100 * Math.pow(k, 1.7) + 1, 1] }; }
  for (const v of VO) if (v.text && t >= v.t && t <= v.end && v.pos[s.id]) subtitle(L, v, v.pos[s.id], Math.min(clamp((t - v.t) / .3), clamp((v.end - t) / .3)), s.id === 'cut');
  for (const x in o) if (o[x] == null) delete o[x];
  comp(A, two ? B : null, o);
};
window.READY = true;
