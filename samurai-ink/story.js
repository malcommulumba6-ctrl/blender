// Single source of truth for timing.
export const DUR = 40;
export const SHOTS = [
  { id: 'cut', t: 0, key: 2.4 }, { id: 'field', t: 3.5, key: 6 }, { id: 'duel', t: 8.5, key: 11 }, { id: 'climb', t: 14, key: 17 },
  { id: 'summit', t: 20, key: 23 }, { id: 'hilt', t: 25, key: 27 }, { id: 'stop', t: 28.5, key: 31 }, { id: 'laid', t: 34, key: 38 },
];
export const VO = [
  { id: 'v1', t: 1.6, end: 6.6, text: 'They say the greatest samurai in China\ncame from across the sea.', pos: { cut: [120, 1400], field: [120, 330] } },
  { id: 'v2', t: 8.7, end: 13.4, text: 'A hundred swords rose against him.\nA hundred swords fell.', pos: { duel: [120, 420] } },
  { id: 'v3', t: 14.6, end: 19, text: 'So he climbed, to the\nlast man left to fight.', pos: { climb: [90, 330] } },
  { id: 'v4', t: 21, end: 24.4, text: 'An old monk,\nwith a broom.', pos: { summit: [110, 480] } },
  { id: 'v5', t: 30, end: 33.8, text: 'One petal settled on the steel.\nHe would not cut it.', pos: { stop: [150, 380] } },
  { id: 'v6', t: 35, end: 38.6, text: 'That day,\nhe became the greatest.', pos: { laid: [110, 420] } },
];
