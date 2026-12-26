/* Niveau 3 de « La Morsure » : Bastille → la rue Saint-Antoine → Saint-Paul → la rue de Rivoli → la patinoire → la tour Saint-Jacques → Châtelet → Pont Neuf.
   Cases de 24 px (colonne, ligne). Référence : fiche_niveau3.md. Les règles sont dans niv3.js. */
'use strict';
const LEVEL3 = {
  ...AILLEURS, n: 3, name: 'DE BASTILLE À PONT NEUF', hours: 33, hour: 48, goal: 'Rattraper Milo.', intro: 'quai3', cols: 796, rows: 78, ts: 24, warm: true, claw: 8, win: 'VINGT-QUATRE HEURES.',
  images: ['n1_vincennes_mur', 'n3_ciel_loin', 'n3_immeuble_mur', 'n3_toit_mur', 'n3_pierre_sol', 'n3_pave_sol', 'n3_neige_bord', 'n3_bus_objet', 'n3_colonne_objet', 'n3_genie_objet', 'n3_eglise_mur', 'n3_hotel_mur', 'n3_jacques_objet', 'n3_piece_objet'],
  decor: [
    [446, 44, 452, 70, 'tout_tunnel_mur'], [452, 58, 562, 70, 'n3_marche_mur', { d: .12 }], [562, 62, 640, 70, 'n3_tapis_mur', { d: .34 }], [640, 56, 668, 70, 'n3_disparus_mur'], [668, 62, 722, 70, 'tout_tunnel_mur'], [722, 54, 792, 70, 'n3_pontneuf_mur', { d: .12 }],
  ],
  rooms: [
    [4, 6, 452, 44], [4, 44, 50, 50],                     // la rue, à l'air libre ; le quai de Bastille, plus bas
    [446, 44, 452, 70], [446, 58, 562, 70],               // la bouche du métro, le marché de Châtelet
    [562, 62, 640, 70], [640, 56, 668, 70], [668, 62, 722, 70], [722, 54, 792, 70],   // le tapis roulant, le mur des disparus, la 7, Pont Neuf
  ],
  blocks: [
    [42, 48, 50, 50], [46, 46, 50, 50],                   // l'escalier du quai
    [60, 41, 68, 44], [80, 36, 88, 44], [106, 41, 113, 44],   // un bus, le socle de la colonne, un autre bus
    [124, 30, 140, 38], [146, 30, 160, 38], [166, 30, 182, 38], [188, 30, 204, 38], [151, 27, 153, 30], [175, 27, 177, 30],   // les arcades et leurs cheminées
    [208, 12, 212, 38], [246, 12, 250, 38],               // l'église sans toit
    [254, 28, 270, 38], [276, 28, 292, 38], [298, 28, 314, 38], [320, 28, 338, 38], [283, 25, 285, 28], [306, 25, 308, 28],
    [272, 42, 274, 44], [294, 42, 296, 44], [316, 42, 318, 44],   // barricades
    [508, 62, 510, 70],                                   // la file du verre d'eau : on passe par les poutres
  ],
  platforms: [
    [18, 45, 25], [31, 45, 38], [76, 40, 80], [88, 40, 92], [204, 41, 208], [204, 37, 208],
    [214, 40, 220], [238, 40, 244], [222, 36, 236],
    [271, 36, 275], [293, 35, 297], [315, 36, 319],       // balcons
    [446, 50, 449], [449, 56, 452], [446, 66, 449],
    [492, 66, 499], [500, 63, 507], [511, 65, 517], [530, 65, 537], [540, 61, 548],
    [642, 61, 647], [647, 65, 652], [686, 66, 691], [736, 66, 742], [770, 66, 776],
  ],
  ladders: [[141, 30, 44], [297, 28, 44]],
  /* les ombres fixes : [col0, ligne0, col1, ligne1] ; tout ce qui est sous terre est à l'ombre */
  shades: [
    [4, 40, 14, 50], [18, 45, 25, 50], [31, 45, 38, 50], [42, 42, 46, 48], [53, 38, 59, 44], [68, 40, 74, 44], [88, 34, 98, 44], [113, 40, 119, 44],
    [123, 38, 141, 44], [146, 38, 161, 44], [166, 38, 183, 44], [188, 38, 209, 44], [153, 27, 156, 30], [177, 27, 180, 30],
    [253, 38, 271, 44], [276, 38, 293, 44], [298, 38, 316, 44], [318.5, 38, 340, 44], [285, 25, 288, 28], [308, 25, 311, 28],
    [344, 6, 405, 44], [414, 20, 437, 44], [441, 36, 452, 50],
  ],
  cloud: { col0: 46, col1: 128, w: 9, speed: 105 },
  awnings: [[140, 38, 146], [182, 38, 188], [270, 38, 276]],     // stores roulés : un tir les déroule
  nave: [212, 246, 44], spots: [[219, 5, .5, 0], [229, 5, .42, 2], [239, 4, .6, 4]],   // taches de soleil dans l'église
  rink: [350, 398, 44], tower: 425, milo: [426, 44], wall: [642, 666, 70],
  stations: [
    { col0: 4, col1: 50, row: 50, name: 'BASTILLE', tint: -1, tall: 8 }, { col0: 53, col1: 120, row: 44, name: 'PLACE DE LA BASTILLE', tint: -1, tall: 9 },
    { col0: 122, col1: 206, row: 44, name: 'RUE SAINT-ANTOINE', tint: -1, tall: 16 }, { col0: 208, col1: 250, row: 44, name: 'SAINT-PAUL', tint: -1, tall: 9 },
    { col0: 252, col1: 340, row: 44, name: 'RUE DE RIVOLI', tint: -1, tall: 18 }, { col0: 344, col1: 404, row: 44, name: 'HÔTEL DE VILLE', tint: -1, tall: 9 },
    { col0: 406, col1: 445, row: 44, name: 'TOUR SAINT-JACQUES', tint: -1, tall: 9 }, { col0: 452, col1: 562, row: 70, name: 'CHÂTELET', tint: 1, tall: 12 },
    { col0: 564, col1: 640, row: 70, name: 'LE TAPIS ROULANT', tint: -1, tall: 8 }, { col0: 641, col1: 668, row: 70, name: 'LES DISPARUS', tint: -1, tall: 12 },
    { col0: 670, col1: 721, row: 70, name: 'VERS PONT NEUF', tint: -1, tall: 8 }, { col0: 722, col1: 792, row: 70, name: 'PONT NEUF', tint: 0, tall: 12 },
  ],
  surface: { col0: 4, col1: 446, row: 52, air: 95 }, dark: c => c < 448 || c > 668 && c < 722,
  checkpoints: [
    [8, 50, null], [55, 44, [51, 38, 60, 45]], [125, 44, [122, 38, 132, 45]], [205, 44, [201, 38, 212, 45]], [255, 44, [251, 38, 262, 45]], [300, 44, [298, 38, 308, 45]],
    [346, 44, [342, 38, 350, 45]], [407, 44, [400, 38, 412, 45]], [454, 70, [446, 66, 462, 71]], [565, 70, [562, 62, 572, 71]], [643, 70, [640, 62, 650, 71]], [724, 70, [721, 62, 728, 71]],
  ],
  goals: [[48, 44], [96, 44], [160, 44], [208, 44], [250, 44], [300, 44], [348, 44], [400, 44], [440, 44], [449, 70], [496, 64], [520, 70], [562, 70], [642, 70], [722, 70], [780, 70]],
  foes: [
    ['enrage_h', 71, 44, 1], ['enrage_f', 94, 44, 1], ['enrage_h', 116, 44, 1],
    ['loup', 150, 44, 2, 1], ['loup', 154, 44, 2], ['loup', 157, 44, 2], ['enrage_f', 176, 44, 2], ['sniper', 170, 30, 2], ['enrage_h', 197, 44, 2], ['bat', 192, 27, 2],
    ['miroir', 273, 36, 4], ['enrage_h', 283, 44, 4], ['sniper', 280, 28, 4], ['gunner', 290, 44, 4], ['miroir', 295, 35, 4],
    ['vision', 472, 70, 8], ['vision', 481, 70, 8], ['cousin', 503, 63, 8], ['vision', 514, 70, 8], ['vision', 521, 70, 8], ['cousin', 526, 70, 8], ['vision', 533, 70, 8], ['gunner', 541, 70, 8], ['vision', 546, 70, 8], ['sniper', 544, 61, 8], ['shield', 556, 70, 8],
    ['vision', 566, 70, 9], ['lance', 612, 70, 9], ['enrage_f', 622, 70, 9], ['vision', 617, 70, 9], ['lance', 634, 70, 9],
    ['cousin', 680, 62, 10, 0], ['cousin', 687, 62, 10, 0], ['enrage_h', 700, 70, 10], ['rat', 694, 70, 10], ['enrage_f', 711, 70, 10],
  ],
  arenas: [
    { col0: 212, col1: 246, row: 44, zone: 3, waves: [
      [['enrage_h', 'r'], ['enrage_f', 'l']], [['loup', 'r', { chef: true }], ['loup', 'r'], ['loup', 'l']], [['enrage_h', 't'], ['gunner', [229, 36], { hold: 1 }]], [['enrage_f', 't'], ['enrage_h', 'r', { drop: 'heart' }], ['sniper', [241, 40]]]] },
    { col0: 297, col1: 339, row: 44, zone: 5, waves: [
      [['enrage_f', 'r'], ['gunner', 'r']], [['enrage_h', 'l', { drop: 'heart' }], ['shield', 'r']], [['gunner', 'l'], ['enrage_f', 'r', { drop: 'heart' }]]] },
    { col0: 570, col1: 604, row: 70, zone: 9, waves: [
      [['vision', [579, 70]], ['cousin', 'r'], ['vision', [592, 70]]], [['lance', 'r'], ['vision', [586, 70]], ['cousin', 'l']], [['enrage_h', 'l'], ['enrage_f', 'r', { drop: 'heart' }], ['gunner', 'r']]] },
    { col0: 350, col1: 398, row: 44, zone: 6, key: 'gardien', boss: true, waves: [[['patineur', 'l'], ['patineur', 'r']], [['gardien', 'r']]] },
    { col0: 726, col1: 786, row: 70, zone: 11, key: 'sorel', boss: true, waves: [[['sorel', 'r']]] },
  ],
  covers: [[302, 44], [326, 44], [548, 70], [736, 70], [750, 70], [764, 70]],
  crates: [
    [11, 50, 'smg'], [22, 45, 'heart'], [57, 44, 'filter'], [64, 41, 'grenades'], [84, 36, 'smg'], [97, 44, 'heart'], [118, 44, 'filter'], [128, 44, 'shotgun'], [138, 44, 'heart'],
    [131, 30, 'filter'], [155, 30, 'heart'], [169, 44, 'grenades'], [179, 30, 'smg'], [190, 44, 'filter'], [202, 44, 'heart'], [204.5, 44, 'shotgun'], [216, 40, 'heart'], [242, 40, 'smg'],
    [252, 44, 'filter'], [257, 44, 'heart'], [268, 44, 'smg'], [286, 28, 'heart'], [289, 44, 'grenades'], [299.5, 44, 'filter'], [310, 28, 'shotgun'], [313, 44, 'heart'], [334, 44, 'smg'], [339, 44, 'heart'], [341.5, 44, 'filter'], [345, 44, 'heart'], [347.5, 44, 'shotgun'],
    [402, 44, 'filter'], [409, 44, 'heart'], [456, 70, 'smg'], [488, 70, 'heart'], [504, 63, 'grenades'], [519, 70, 'heart'], [543, 61, 'smg'], [559, 70, 'heart'], [568, 70, 'grenades'], [594, 70, 'heart'], [626, 70, 'shotgun'], [638, 70, 'heart'],
    [660, 70, 'grenades'], [671, 70, 'smg'], [716, 70, 'heart'], [719, 70, 'grenades'], [724.6, 70, 'smg'], [739, 66, 'heart'], [773, 66, 'heart'],
  ],
  barrels: [[74, 44], [133, 44], [172, 44], [262, 44], [279, 44], [327, 44], [552, 70], [606, 70], [704, 70]],
  captives: [[36, 45, 'egare_a', 'heart'], [157, 30, 'egare_b', 'smg'], [234, 36, 'egare_a', 'heart'], [303, 28, 'egare_b', 'shotgun'], [512, 65, 'egare_a', 'grenades'], [718, 70, 'egare_b', 'heart']],
  npcs: [[466, 70, 'seller', 'Opéra est bouclé. Pour toi.']],
  radio: [[538, 70, 'Un Mordu à Châtelet. Buvez devant un garde.'], [676, 70, 'Mordus, marchez jusqu’à Opéra.']],
  pages: [
    [34, 45, 'J.L. 30. UN ENFANT, VIVANT.', 'LE QUAI'], [82, 36, 'S.B. 47. UNE BOUCHÈRE, VIVANTE.', 'LA COLONNE'], [401, 44, 'R.C. 88. UN PATINEUR, TROP TARD.', 'LA PATINOIRE'], [181, 30, 'M.D. 8. LOGE 4.', 'LES TOITS'],
    [225, 36, 'A.P. 17. LOGE 4.', 'SAINT-PAUL'], [312, 28, 'S.B. 50. LOGE 2.', 'RIVOLI'], [534, 65, 'A.P. 21. LOGE 11.', 'LE MARCHÉ'], [689, 66, 'S.B. 51. INVENDU.', 'LE TUNNEL'],
  ],
  secrets: [
    { room: [190, 32, 204, 37], col: 202, r0: 32, r1: 37, loot: [[191, 'pill'], [193, 'heart'], [195.5, 'smg'], [198, 'filter']], props: [['bunk', 193, 37], ['stove', 197, 37]] },
    { room: [434, 60, 446, 66], col: 444, r0: 60, r1: 66, loot: [[435, 'pill'], [437, 'heart'], [439.5, 'shotgun']], props: [['tally', 438, 66], ['bags', 441, 66]] },
    { room: [626, 56, 640, 61], col: 638, r0: 56, r1: 61, loot: [[627, 'pill'], [629, 'heart'], [631.5, 'grenades'], [634, 'smg']], props: [['larder', 631, 61], ['bunk', 635, 61]] },
  ],
  moods: [[446, 44, 562, 70, '#b0702a', .16], [562, 62, 640, 70, '#4a8a96', .16], [640, 56, 668, 70, '#c8a86a', .14], [668, 62, 722, 70, '#2a3a6a', .2], [722, 54, 792, 70, '#8a5a8a', .12]],
  props: [['bags', 460, 70], ['reel', 494, 70], ['stove', 524, 70], ['valve', 560, 70], ['fan', 575, 64], ['fan', 600, 64], ['fan', 625, 64], ['door', 676, 70], ['reel', 702, 70], ['door', 788, 70]],
  graffiti: [[449, 48, 'CHÂTELET ↓'], [499, 60, '↑'], [697, 65, 'PONT NEUF →']],
  music: () => 'run',
};
MAPS[3] = LEVEL3;
