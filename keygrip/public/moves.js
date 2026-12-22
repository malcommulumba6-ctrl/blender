// Camera moves, looks and effects. All data; the engine and UI read these lists.
const { sin, cos, PI, exp } = Math;
const wob = (t, s) => sin(t * 2.1 + s) * .5 + sin(t * 4.7 + s * 2.3) * .3 + sin(t * 9.3 + s * 5.1) * .2;
const orbit = (a, z) => ({ x: sin(a) * z, z: z - cos(a) * z, yaw: -a });

// at(e, k, c): e = eased progress 0..1, k = strength 0..1.5,
// c = { s: seconds elapsed, p: linear progress, z0: distance to the subject }.
// Returns camera offsets. x/y/z translate, yaw/pitch/roll rotate (radians), f multiplies focal length,
// bx/by add motion blur, rack shifts focus from background to subject.
export const MOVES = [
  { id: 'push', name: 'Dolly in', kind: 'Dolly', note: 'Rolls toward the subject', say: 'slow dolly in toward the subject', words: /dolly in|push in|move closer/, at: (e, k, c) => ({ z: e * .34 * k * c.z0 }) },
  { id: 'pull', name: 'Dolly out', kind: 'Dolly', note: 'Backs away to reveal the place', say: 'dolly out revealing the surroundings', words: /dolly out|pull back|pull out|reveal/, at: (e, k, c) => ({ z: (1 - e) * .34 * k * c.z0 }) },
  { id: 'vertigo', name: 'Vertigo', kind: 'Dolly', note: 'Subject holds still, world stretches', say: 'dolly zoom, subject stays the same size while the background warps', words: /vertigo|dolly zoom|zolly/, at: (e, k, c) => { const z = e * .4 * k * c.z0; return { z, f: (c.z0 - z) / c.z0 * (1 + .55 * k) }; } },
  { id: 'crash', name: 'Crash zoom', kind: 'Zoom', note: 'Snaps in, then settles', say: 'sudden crash zoom onto the subject', words: /crash zoom|snap zoom|punch in/, at: (e, k, c) => { const u = 1 / (1 + exp(-(c.p - .42) * 26)); return { f: 1 + u * 1.1 * k + sin(c.p * 40) * .02 * u * (1 - c.p) }; } },
  { id: 'zoomout', name: 'Slow zoom out', kind: 'Zoom', note: 'Lens widens, camera stays put', say: 'slow optical zoom out', words: /zoom out|widen/, at: (e, k) => ({ f: 1 + (1 - e) * .8 * k }) },
  { id: 'orbitl', name: 'Arc left', kind: 'Orbit', note: 'Curves round the subject', say: 'camera arcs left around the subject', words: /arc left|orbit left/, at: (e, k, c) => orbit((.5 - e) * .5 * k, c.z0) },
  { id: 'orbitr', name: 'Arc right', kind: 'Orbit', note: 'The same curve, mirrored', say: 'camera arcs right around the subject', words: /arc right|orbit|circle/, at: (e, k, c) => orbit((e - .5) * .5 * k, c.z0) },
  { id: 'trackl', name: 'Track left', kind: 'Track', note: 'Slides sideways on rails', say: 'lateral tracking shot moving left', words: /track left|truck left|slide left/, at: (e, k) => ({ x: (.5 - e) * .42 * k }) },
  { id: 'trackr', name: 'Track right', kind: 'Track', note: 'Slides sideways on rails', say: 'lateral tracking shot moving right', words: /track|truck|slide/, at: (e, k) => ({ x: (e - .5) * .42 * k }) },
  { id: 'craneup', name: 'Crane up', kind: 'Crane', note: 'Lifts off and looks down', say: 'crane shot rising upward', words: /crane up|crane|rise|jib/, at: (e, k) => ({ y: (e - .4) * .34 * k, pitch: -(e - .4) * .17 * k }) },
  { id: 'cranedown', name: 'Crane down', kind: 'Crane', note: 'Lowers to eye level', say: 'crane shot descending', words: /crane down|descend|lower/, at: (e, k) => ({ y: (.6 - e) * .34 * k, pitch: -(.6 - e) * .17 * k }) },
  { id: 'tilt', name: 'Tilt up', kind: 'Pivot', note: 'Pivots from ground to sky', say: 'camera tilts up', words: /tilt/, at: (e, k) => ({ pitch: (e - .5) * .24 * k, f: 1 + .16 * k }) },
  { id: 'whip', name: 'Whip pan', kind: 'Pivot', note: 'Swings fast and lands on subject', say: 'fast whip pan landing on the subject', words: /whip/, at: (e, k, c) => { const u = exp(-c.p * 9); return { yaw: -.55 * k * u, bx: .5 * k * u * Math.min(1, c.p * 40 + .3) }; } },
  { id: 'dutch', name: 'Dutch roll', kind: 'Pivot', note: 'Horizon tips over', say: 'camera rolls into a dutch angle', words: /dutch|roll/, at: (e, k) => ({ roll: e * .3 * k, f: 1 + e * .25 * k }) },
  { id: 'spin', name: 'Barrel spin', kind: 'Pivot', note: 'One full turn on the lens axis', say: 'camera spins a full barrel roll', words: /spin|barrel/, at: (e, k) => ({ roll: e * 2 * PI, f: 1.75 - .3 * cos(e * 2 * PI) * k }) },
  { id: 'hand', name: 'Handheld', kind: 'Operator', note: 'Breathing, footsteps, small drift', say: 'handheld camera with natural shake', words: /handheld|shaky|documentary/, at: (e, k, c) => ({ x: wob(c.s, 1) * .025 * k, y: wob(c.s, 4) * .02 * k, yaw: wob(c.s, 7) * .012 * k, pitch: wob(c.s, 2) * .012 * k, roll: wob(c.s * .7, 9) * .014 * k, f: 1 + .05 * k }) },
  { id: 'quake', name: 'Impact shake', kind: 'Operator', note: 'A jolt that dies away', say: 'violent impact shake', words: /shake|impact|explosion|earthquake/, at: (e, k, c) => { const q = exp(-((c.s * 1.1) % 2) * 3) * k; return { x: sin(c.s * 61) * .03 * q, y: sin(c.s * 53 + 1) * .035 * q, roll: sin(c.s * 47) * .03 * q, f: 1 + .1 * k, by: .06 * q }; } },
  { id: 'rack', name: 'Rack focus', kind: 'Lens', note: 'Background sharp, then subject', say: 'rack focus from background to subject', words: /rack focus|focus pull/, at: (e, k) => ({ rack: 1 - e, soft: k, f: 1 + .03 * e }) },
];

// lift/gain: shadow and highlight tint. sat, con: saturation, contrast. glow: highlight bloom.
export const LOOKS = [
  { id: 'clean', name: 'Clean', lift: [0, 0, 0], gain: [1, 1, 1], sat: 1, con: 1, grain: 0, glow: 0, vig: 0, words: /clean/ },
  { id: 'print', name: 'Warm print', lift: [.03, .012, .02], gain: [1.07, 1, .88], sat: 1.05, con: 1.08, grain: .05, glow: .3, vig: .3, words: /warm|golden|film/ },
  { id: 'night', name: 'Tungsten night', lift: [0, .015, .05], gain: [.86, .97, 1.16], sat: .9, con: 1.12, grain: .06, glow: .45, vig: .45, words: /cold|blue|moody/ },
  { id: 'silver', name: 'Silver mono', lift: [.01, .01, .01], gain: [1.05, 1.04, 1], sat: 0, con: 1.28, grain: .09, glow: .25, vig: .4, words: /black and white|monochrome|noir/ },
  { id: 'bleach', name: 'Bleach bypass', lift: [0, 0, 0], gain: [1.05, 1.05, 1], sat: .42, con: 1.38, grain: .07, glow: .1, vig: .3, words: /bleach|gritty|war/ },
  { id: 'faded', name: 'Faded reel', lift: [.1, .06, .07], gain: [.98, .9, .8], sat: .72, con: .86, grain: .11, glow: .3, vig: .5, words: /faded|vintage|retro|old/ },
  { id: 'candy', name: 'Candy', lift: [.05, 0, .06], gain: [1.08, .98, 1.06], sat: 1.4, con: 1.04, grain: .02, glow: .5, vig: .1, words: /candy|vivid|pop|dreamy/ },
];

export const FX = [
  { id: 'none', name: 'None', words: /(?!)/ }, { id: 'rain', name: 'Rain', words: /rain|storm/ },
  { id: 'snow', name: 'Snow', words: /snow|blizzard/ }, { id: 'embers', name: 'Embers', words: /ember|fire|spark/ },
  { id: 'fog', name: 'Ground fog', words: /fog|mist|haze/ }, { id: 'leak', name: 'Light leak', words: /light leak|flare/ },
];
export const EASES = {
  smooth: { name: 'Ease in and out', f: p => p * p * (3 - 2 * p) }, linear: { name: 'Constant', f: p => p },
  out: { name: 'Fast then settle', f: p => 1 - (1 - p) ** 3 }, in: { name: 'Slow then rush', f: p => p ** 3 },
};
export const RATIOS = { '16:9': [16, 9], '9:16': [9, 16], '1:1': [1, 1], '4:5': [4, 5], '21:9': [21, 9] };

// Adds up to three stacked moves into one camera.
export function camera(shot, p, z0) {
  const e = (EASES[shot.ease] || EASES.smooth).f(p), c = { s: p * shot.dur, p, z0 };
  const o = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, f: 1, bx: 0, by: 0, rack: 0, soft: 0 };
  for (const id of shot.moves) {
    const m = MOVES.find(m => m.id === id)?.at(e, shot.power, c) || {};
    for (const key in m) key === 'f' ? o.f *= m.f : o[key] += m[key];
  }
  o.z = Math.min(o.z, z0 * .6);
  return o;
}

// Finds camera, look and weather words in a prompt.
export function readPrompt(text) {
  let s = text.toLowerCase(); const moves = [];
  for (const m of [...MOVES].sort((a, b) => b.words.source.length - a.words.source.length)) {
    const hit = s.match(new RegExp(`\\b(?:${m.words.source})`));
    if (hit && moves.length < 3) { moves.push(m.id); s = s.replace(hit[0], ' '); }
  }
  const find = l => l.find(x => new RegExp(`\\b(?:${x.words.source})\\b`).test(s))?.id;
  return { moves, look: find(LOOKS), fx: find(FX) };
}
export const aiPrompt = shot => [shot.prompt.trim(), ...shot.moves.map(id => MOVES.find(m => m.id === id)?.say)].filter(Boolean).join('. ');
