/* L'essai de lumière : un dépôt de la Régie, à part des deux niveaux. */
'use strict';
const ESSAI = {
  ...AILLEURS, n: 9, test: true, name: 'ESSAI : LES OMBRES', goal: 'Rester dans l’ombre, sortir à droite.', cols: 170, rows: 50, ts: 24,
  rooms: [
    [4, 29, 52, 40],                                     // le couloir : une lampe, un garde, une ombre
    [52, 22, 100, 40],                                   // la halle : on choisit le haut ou le bas
    [100, 32, 106, 40],                                  // un passage noir
    [106, 25, 148, 40],                                  // le nid : si tout s'éteint, ils descendent
    [148, 31, 166, 40],                                  // la sortie
  ],
  platforms: [[27, 36, 31], [58, 36, 63], [63, 32, 70], [70, 28, 82], [82, 32, 89], [89, 36, 94], [112, 36, 118], [122, 32, 132], [136, 36, 142]],
  /* lampes : [col, ligne, demi-largeur au sol en cases] ; nids : là où dorment les Cousins */
  shade: {
    dark: .8, exit: 162,
    bulbs: [[12, 33, 3], [23, 33, 3.2], [36, 33, 3.2], [46, 33, 2.6], [57, 30, 3], [68, 26, 2.4], [77, 23.5, 2.6], [78, 32, 3], [92, 30, 3.2], [111, 29, 3], [127, 28, 2.6], [142, 29, 3], [157, 34, 4]],
    nests: [{ c0: 106, c1: 148, at: [[116, 25], [131, 25], [138, 25]] }],
    lines: [[8, 40, 'L’OMBRE TE CACHE'], [30, 40, 'UNE BALLE ÉTEINT UNE LAMPE'], [103, 40, 'EUX, ILS AIMENT LE NOIR']],
  },
  stations: [
    { col0: 4, col1: 52, row: 40, name: 'LE DÉPÔT', tint: -1, tall: 9, amb: 'barrage' }, { col0: 52, col1: 100, row: 40, name: 'LA HALLE', tint: -1, tall: 18, amb: 'atelier' },
    { col0: 106, col1: 148, row: 40, name: 'LE NID', tint: -1, tall: 15, amb: 'vincennes' },
  ],
  checkpoints: [[7, 40, null], [54, 40, [52, 36, 57, 41]], [103, 40, [101, 34, 105, 41]]],
  goals: [[30, 40], [54, 40], [80, 40], [103, 40], [127, 40], [163, 40]],
  foes: [
    ['gunner', 24, 40, 0], ['gunner', 40, 40, 0], ['shield', 47, 40, 0],
    ['gunner', 62, 40, 1], ['sniper', 77, 28, 1], ['gunner', 80, 40, 1], ['gunner', 86, 32, 1], ['shield', 93, 40, 1],
  ],
  arenas: [{ col0: 106, col1: 147, row: 40, zone: 2, waves: [
    [['gunner', 'r'], ['gunner', 'l']], [['shield', 'r'], ['sniper', [127, 32]], ['gunner', 'l']], [['gunner', 'r'], ['gunner', 'l'], ['shield', 'r', { drop: 'heart' }]]] }],
  crates: [[16, 40, 'ammo'], [29, 36, 'grenades'], [50, 40, 'heart'], [60, 36, 'smg'], [73, 28, 'heart'], [98, 40, 'heart'], [102, 40, 'grenades'], [115, 36, 'smg'], [139, 36, 'heart']],
  covers: [[32, 40], [72, 40], [120, 40], [134, 40]], barrels: [[83, 40], [144, 40]],
  props: [['bags', 18, 40], ['reel', 33, 40], ['tools', 44, 40], ['fan', 28, 31], ['door', 50, 40], ['reel', 66, 40], ['tools', 88, 40], ['fan', 75, 24], ['bags', 96, 40], ['fan', 124, 27], ['reel', 109, 40], ['bigdoor', 163, 40]],
  moods: [[4, 22, 170, 41, '#2a3a7a', .16]], win: 'ESSAI TERMINÉ', music: () => 'run', dark: () => true,
};
MAPS[9] = ESSAI;
