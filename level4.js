/* Niveau 4 de « La Morsure » : la Seine gelée en traîneau, de Pont Neuf au pont d'Iéna, puis la tour Eiffel, du pied au sommet.
   Cases de 24 px (colonne, ligne). Référence : fiche_niveau4.md. La Seine est un tapis qui défile sous le traîneau : ses événements sont dans niv4.js. */
'use strict';
const LEVEL4 = {
  ...AILLEURS, n: 4, name: 'LA TOUR EIFFEL', hours: 18, hour: 80, goal: 'Atteindre la tour Eiffel.', intro: 'seine4', cols: 206, rows: 234, ts: 24, bomb: false, win: 'IL N’Y EN AVAIT QU’UN.',
  images: ['n4_cires_objet', 'n4_lune_objet', 'n4_tour_objet', 'n4_voile_objet', 'n4_toits_loin', 'n4_louvre_loin', 'n4_quai_mur', 'n4_nuit_sol', 'n4_tole_sol', 'n4_paris_loin', 'n4_nuage_objet', 'n4_fer_objet', 'n4_fer_poutre', 'n2_manege_objet', 'tout_planche_bois', 'n4_restaurant_mur', 'n4_boutique_mur', 'n4_salon_mur', 'n4_pont_objet', 'n4_zouave_objet', 'n4_cheval_objet', 'n4_bombe_objet', 'n4_pilier_objet', 'n4_glace_sol', 'n4_glace_bord', 'n4_fer_planche', 'n3_neige_bord'],
  fer: () => 'n4_fer_planche',
  rooms: [
    [2, 184, 74, 216],                                    // la Seine
    [80, 8, 200, 216],                                    // la tour, à ciel ouvert
    [6, 20, 46, 32],                                      // le petit salon : on n'y entre que par une scène
  ],
  blocks: [
    [100, 184, 167, 186], [175, 184, 180, 186],           // premier étage ; on arrive par le trou de droite
    [112, 152, 117, 154], [125, 152, 150, 154], [157, 152, 168, 154],   // deuxième étage
    [114, 56, 150, 58], [157, 56, 166, 58],               // le sommet
  ],
  platforms: [
    [92, 212, 97], [98, 209, 104], [128, 212, 134], [135, 208, 142], [146, 212, 151],                     // le manège, un kiosque
    [174, 212, 180], [166, 208, 172], [174, 204, 180], [166, 200, 172], [174, 196, 180], [166, 192, 172], [169, 188, 174],
    [106, 180, 111], [112, 176, 117], [105, 172, 110], [112, 168, 117], [106, 164, 111], [113, 160, 118], [118, 156, 124],
    [130, 178, 135], [140, 147, 146], [160, 148, 165], [106, 60, 113],
  ],
  lift: { col0: 150, col1: 156, top: 56, bottom: 152, speed: 88 },
  at: { lift: 6, colas: 0, gate: 0, den: 0, cart: 99 },
  stations: [
    { col0: 2, col1: 74, row: 216, name: 'LA SEINE', tint: -1, tall: 14 },
    { col0: 80, col1: 200, row: 216, name: 'LE CHAMP-DE-MARS', tint: -1, tall: 10 }, { col0: 100, col1: 181, row: 184, name: 'PREMIER ÉTAGE', tint: -1, tall: 6 },
    { col0: 110, col1: 169, row: 152, name: 'DEUXIÈME ÉTAGE', tint: -1, tall: 6 }, { col0: 112, col1: 167, row: 56, name: 'LE SOMMET', tint: -1, tall: 6 },
  ],
  warm: true, surface: { col0: 1, col1: 201, row: 217, air: 95 }, dark: () => false,
  checkpoints: [
    [36, 214, null], [36, 214, [-9, -9, -8, -8]], [36, 214, [-9, -9, -8, -8]], [84, 216, [80, 208, 90, 217]], [163, 184, [158, 178, 168, 185]], [127, 152, [125, 146, 131, 153]], [147, 56, [143, 50, 158, 57]],
  ],
  goals: [[95, 216], [170, 216], [176, 204], [168, 184], [104, 184], [110, 168], [122, 156], [152, 152], [146, 56], [118, 56]],
  foes: [
    ['enrage_glace', 100, 216, 3], ['enrage_glace', 109, 216, 3], ['garde_patin', 122, 216, 3], ['enrage_glace', 126, 216, 3], ['corde', 139, 206, 3], ['enrage_glace', 143, 216, 3], ['garde_patin', 152, 216, 3], ['enrage_glace', 160, 216, 3], ['shield', 164, 216, 3],
    ['corde', 172, 198, 3], ['corde', 177, 189, 3],
    ['ours', 141, 184, 4], ['gunner', 126, 184, 4], ['gunner', 121, 184, 4], ['shield', 113, 184, 4], ['sniper', 132, 178, 4],
    ['projo', 121, 166, 4], ['corde', 108, 168, 4], ['corde', 115, 163, 4], ['vautour', 100, 170, 4], ['vautour', 122, 160, 4],
    ['garde_patin', 137, 152, 5], ['corde', 146, 141, 5], ['sniper', 163, 148, 5], ['gunner', 160, 152, 5],
  ],
  arenas: [
    { col0: 88, col1: 128, row: 216, zone: 3, waves: [
      [['enrage_h', 'l'], ['garde_patin', 'r']], [['enrage_f', 'r'], ['shield', 'r'], ['enrage_h', 'l']], [['garde_patin', 'l'], ['garde_patin', 'r', { drop: 'heart' }]]] },
    { col0: 114, col1: 149, row: 56, zone: 6, key: 'veuve', boss: true, waves: [[['veuve', 'r']]] },
  ],
  covers: [[116, 184], [130, 184], [158, 216]],
  crates: [
    [82, 216, 'smg'], [87, 216, 'heart'], [101, 209, 'filter'], [131, 212, 'grenades'], [138, 208, 'filter'], [148, 212, 'heart'], [168, 216, 'shotgun'], [178, 204, 'filter'], [167, 200, 'heart'], [178, 196, 'smg'],
    [165, 184, 'filter'], [160, 184, 'heart'], [150, 184, 'grenades'], [128, 184, 'heart'], [118, 184, 'smg'], [103, 184, 'filter'], [107, 172, 'heart'], [116, 168, 'filter'], [107, 164, 'grenades'],
    [128, 152, 'heart'], [133, 152, 'filter'], [136, 152, 'shotgun'], [143, 147, 'heart'], [147, 152, 'filter'], [159, 152, 'grenades'], [165, 152, 'smg'],
    [159, 56, 'heart'], [161, 56, 'smg'], [163, 56, 'filter'], [165, 56, 'grenades'],
  ],
  barrels: [[156, 216], [124, 184]],
  captives: [[95, 212, 'egare_a', 'heart'], [133, 178, 'egare_b', 'grenades'], [162, 148, 'egare_a', 'heart']],
  pages: [
    [36, 209, 'A.P. 15. LOGE 1.', 'PONT DES ARTS'], [38, 209, 'S.B. 52. LOGE 9.', 'LA PÉNICHE'], [34, 209, 'M.D. 11. LOGE 4.', 'LES MANCHOTS'], [146, 184, 'A.P. 19. LOGE 7.', 'LE RESTAURANT'], [141, 184, 'R.C. 140. LOGE 1.', 'SOUS L’OURS'],
    [141, 147, 'A.P. 23. LOGE 7.', 'LA BOUTIQUE'], [107, 60, 'J.L. 40. LOGE 12.', 'LE NID'], [116, 56, 'A.P. 26. LOGE 1.', 'LE SALON'],
  ],
  props: [], graffiti: [], moods: [],
  music: () => N3.cur.combat ? 'boss' : 'run',
};
MAPS[4] = LEVEL4;
