// Single source of truth for timing: picture, voice, score, foley and subtitles all read this file.
export const DUR = 43.5;
export const SHOTS = [
  { id: 'cut', t: 0, key: 2 }, { id: 'field', t: 5.7, key: 8.2 }, { id: 'duel', t: 9.5, key: 11.3 }, { id: 'climb', t: 14.3, key: 18.4, bloom: [840, 1100] },
  { id: 'summit', t: 19.1, key: 22.3, bloom: [690, 600] }, { id: 'hilt', t: 23.6, key: 25 }, { id: 'stop', t: 26.4, key: 33.4 }, { id: 'laid', t: 36, key: 42.4 },
];
export const HIT = [10.25, 11.2, 12.15];
export const TT = { slash: .1, blade: 26.4, v7b: [33.75, 35.4], seal: 41.4 };
export const VO = [
  { id: 'v1', t: .5, end: 5.3, text: 'The greatest samurai in China\nlost his last duel to a petal.', pos: { cut: [110, 1430] } },
  { id: 'v2', t: 6.1, end: 9.5, text: 'He crossed the sea to find\nsomeone who could beat him.', pos: { field: [120, 330] } },
  { id: 'v3', t: 9.8, end: 14.3, text: 'A hundred swordsmen tried.\nNone made him swing twice.', pos: { duel: [120, 265] } },
  { id: 'v4', t: 14.95, end: 19.05, text: 'So he climbed, to the\nlast master no one\nhad beaten.', pos: { climb: [90, 225] } },
  { id: 'v5', t: 19.9, end: 23.5, text: 'An old man, sweeping.\nHe never looked up.', pos: { summit: [110, 420] } },
  { id: 'v6', t: 27.8, end: 32.0, text: 'The blade stopped at his throat.\nA petal had landed on it.', pos: { stop: [120, 330] } },
  { id: 'v7a', t: 32.4, end: 35.95, text: 'The old man smiled.\n“Good. Anyone can swing.”', pos: { stop: [120, 330] } },
  { id: 'v7b', t: 33.75 },
  { id: 'v8', t: 36.6, end: 41.3, text: 'He won a hundred duels.\nThey remember the one\nhe didn’t finish.', pos: { laid: [90, 370] } },
];
