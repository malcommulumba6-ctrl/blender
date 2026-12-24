import { makeComp, layerSet } from './engine/comp.js';
import { DUR, SHOTS, VO } from './story.js';
import { VERM } from './figures.js';
import * as SC from './scenes.js';
import { clamp } from '/core/lib.js';
const comp = makeComp(document.getElementById('c')), A = layerSet(1080, 1920);
for (const f of ['600 40px CormorantSC', 'italic 600 40px Cormorant']) await document.fonts.load(f);
function subtitle(v, p, a, invert) {
  const size = 56, c = invert ? A.cc : A.cd; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a * .95; c.fillStyle = invert ? 'rgb(238,229,210)' : '#000'; c.font = `italic 600 ${size}px Cormorant`; c.letterSpacing = '1px';
  v.text.split('\n').forEach((l, i) => c.fillText(l, p[0] + 34, p[1] + i * 68)); c.restore();
  const k = A.cc; k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = a * .92; k.fillStyle = `rgb(${VERM})`; k.fillRect(p[0], p[1] - 29, 18, 18); k.restore();
}
window.DUR = DUR;
window.render = t => {
  A.clear(); const s = SHOTS.filter(s => s.t <= t).pop(), o = SC[s.id](A, t) || {};
  for (const v of VO) if (t >= v.t && t <= v.end && v.pos[s.id]) subtitle(v, v.pos[s.id], Math.min(clamp((t - v.t) / .35), clamp((v.end - t) / .4)), s.id === 'cut');
  comp(A, null, o);
};
window.READY = true;
