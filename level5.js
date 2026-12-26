/* Niveau 5 de « La Morsure » : École Militaire → La Tour-Maubourg → Invalides → Concorde → Madeleine → Opéra, les dessous, le lac, la scène, et la fin.
   Cases de 24 px (colonne, ligne). Référence : fiche_niveau5.md. Règles, décors et scènes : niv5.js ; ennemis : betes5.js ; boss : boss5.js. */
'use strict';
const LEVEL5 = {
  ...AILLEURS, n: 5, name: 'OPÉRA', hours: 9, hour: 120, bite: -.5, pill: 1, death: -.5, goal: 'Opér .', intro: 'foule5', cols: 756, rows: 104, ts: 24, bomb: false, warm: true, win: 'BOIS.',
  images: ['n5_lustre_objet', 'n5_velours_sol', 'n4_salon_mur', 'n3_pave_sol'],
  decor: [
    [4, 48, 124, 60, 'n5_tunnel_mur', { d: .18 }], [124, 48, 190, 66, 'n1_noye_mur', { cut: 72, d: .12 }], [190, 36, 292, 66, 'n5_concorde_mur', { d: .2, top: 46 }], [292, 36, 332, 46, 'n5_fleurs_mur', { d: .08 }],
    [332, 36, 376, 46, 'n5_station_mur', { d: .12 }], [376, 36, 446, 46, 'n5_velours_mur', { d: .05 }], [446, 36, 520, 96, 'n5_dessous_mur', { d: .16 }], [520, 78, 596, 100, 'n5_lac_mur', { top: 70 }], [596, 28, 606, 94, 'n5_dessous_mur', { d: .3 }],
    [606, 12, 700, 40, 'n5_scene_mur', { d: .1, top: 44 }], [700, 12, 752, 40, 'n5_salle_mur', { d: .1, top: 40 }],
    [4, 84, 34, 94, 'n5_velours_mur', { d: .15 }], [34, 84, 84, 94, 'n5_station_mur', { d: .15 }], [84, 84, 152, 94, 'n5_tunnel_mur', { d: .22 }],
  ],
  rooms: [
    [4, 48, 124, 60], [124, 48, 190, 66], [190, 36, 292, 66], [292, 36, 332, 46], [332, 36, 376, 46], [376, 36, 446, 46],   // le tunnel, sous la Seine, Concorde, Madeleine, Opéra, le velours
    [446, 36, 520, 96], [520, 78, 606, 100], [596, 28, 606, 94], [606, 12, 700, 40], [700, 12, 752, 40],                    // les dessous, le lac, le contrepoids, la scène, la grande salle
    [4, 84, 152, 94],                                     // le chemin du retour
  ],
  blocks: [
    [62, 57, 92, 60], [58, 59, 62, 60], [92, 59, 96, 60],                 // le quai de La Tour-Maubourg
    [124, 60, 128, 66], [128, 63, 132, 66], [156, 62, 163, 66], [184, 64, 190, 66],
    [220, 58, 225, 66],                                   // un kiosque barre le quai : on passe par les tas de lettres
    [256, 63, 262, 66], [262, 60, 268, 66], [268, 56, 274, 66], [274, 53, 280, 66], [280, 49, 286, 66], [286, 46, 292, 66],
    [446, 46, 508, 48], [458, 56, 520, 58], [446, 66, 508, 68], [458, 76, 520, 78], [446, 86, 508, 88],                    // les cinq étages
    [474, 53, 478, 56], [490, 63, 494, 66], [470, 73, 474, 76], [484, 83, 488, 86],
    [520, 96, 533, 100], [538, 94, 543, 100], [548, 94, 553, 100], [558, 94, 563, 100], [568, 94, 573, 100], [578, 94, 583, 100], [588, 94, 598, 100], [598, 95, 606, 100],   // les piles du lac
  ],
  platforms: [
    [20, 56, 26], [32, 54, 39], [104, 56, 111], [142, 62, 148], [170, 61, 177],
    [198, 62, 204], [228, 62, 234], [240, 60, 247], [247, 56, 254], [300, 42, 306],
    [464, 42, 472], [480, 41, 490], [496, 42, 504], [462, 52, 470], [482, 52, 492], [500, 52, 510], [450, 62, 458], [470, 62, 480], [498, 62, 506], [466, 72, 476], [486, 72, 496], [452, 82, 460], [470, 82, 480], [494, 82, 504], [452, 92, 460],
    [614, 36, 620], [630, 36, 636],
  ],
  water: [[533, 538, 97], [543, 548, 97], [553, 558, 97], [563, 568, 97], [573, 578, 97], [583, 588, 97]],
  lift: { col0: 598, col1: 604, top: 40, bottom: 94, speed: 116 }, at: { lift: 8, colas: 0, gate: 0, den: 0, cart: 99 },
  stations: [
    { col0: 4, col1: 60, row: 60, name: 'ÉCOLE MILITAIRE', tint: -1, tall: 8 }, { col0: 61, col1: 123, row: 60, name: 'LA TOUR-MAUBOURG', tint: -1, tall: 8 }, { col0: 124, col1: 189, row: 66, name: 'INVALIDES', tint: -1, tall: 10 },
    { col0: 190, col1: 291, row: 66, name: 'CONCORDE', tint: -1, tall: 28 }, { col0: 292, col1: 331, row: 46, name: 'MADELEINE', tint: -1, tall: 8 }, { col0: 332, col1: 375, row: 46, name: 'OPÉRA', tint: -1, tall: 8 },
    { col0: 446, col1: 519, row: 96, name: 'LES DESSOUS', tint: -1, tall: 58 }, { col0: 520, col1: 605, row: 100, name: 'LE LAC', tint: -1, tall: 20 }, { col0: 606, col1: 699, row: 40, name: 'LA SCÈNE', tint: -1, tall: 26 },
  ],
  surface: { col0: -60, col1: -60, row: -60, air: 95 }, dark: () => false,
  checkpoints: [
    [8, 60, null], [98, 60, [93, 48, 104, 61]], [192, 66, [190, 52, 197, 67]], [259, 63, [256, 52, 262, 64]], [297, 46, [292, 38, 302, 47]], [371, 46, [366, 38, 375, 47]], [451, 46, [446, 38, 456, 47]], [524, 96, [520, 84, 531, 97]], [608, 40, [606, 30, 612, 41]], [642, 40, [640, 30, 645, 41]], [8, 94, [5, 84, 6, 95]],
  ],
  goals: [[60, 58], [92, 57], [122, 60], [158, 62], [188, 64], [222, 58], [252, 60], [276, 53], [288, 46], [314, 46], [360, 46], [420, 46], [514, 50], [452, 60], [514, 70], [452, 80], [514, 94], [560, 94], [601, 94], [612, 40], [640, 40], [680, 40], [60, 94], [146, 94]],
  foes: [
    ['mele_h', 30, 60, 0], ['mele_f', 46, 60, 0], ['mele_h', 70, 57, 0], ['mele_f', 84, 57, 0], ['mele_h', 108, 60, 1], ['mele_f', 114, 60, 1],
    ['flaque', 152, 66, 1], ['sangle', 160, 62, 1], ['mele_h', 172, 66, 1], ['flechette', 175, 61, 1], ['mele_f', 181, 66, 1],
    ['flechette', 202, 62, 2], ['sangle', 212, 66, 2], ['flechette', 222, 58, 2],
    ['sangle', 265, 60, 3], ['flechette', 277, 53, 3], ['mele_h', 283, 49, 3],
    ['machiniste', 484, 41, 6], ['gala', 494, 46, 6], ['masque', 505, 52, 6], ['machiniste', 466, 52, 6], ['sangle', 480, 56, 6], ['masque', 453, 62, 6], ['gala', 474, 66, 6], ['machiniste', 501, 62, 6], ['flechette', 512, 76, 6], ['machiniste', 490, 72, 6], ['gala', 466, 76, 6], ['masque', 455, 82, 6], ['machiniste', 474, 82, 6], ['sangle', 496, 86, 6], ['gala', 500, 96, 6],
  ],
  arenas: [
    { col0: 227, col1: 256, row: 66, zone: 2, waves: [
      [['enrage_h', 'l'], ['enrage_f', 'r']], [['sangle', 'r'], ['flechette', 'l'], ['enrage_h', 'r']], [['enrage_f', 'l'], ['enrage_h', 'r'], ['sangle', 'l', { drop: 'heart' }]]] },
    { col0: 386, col1: 438, row: 46, zone: 5, key: 'nadege', boss: true, waves: [[['nadege', 'r']]] },
    { col0: 533, col1: 594, row: 94, zone: 7, key: 'lac', boss: true, waves: [[['fantome', 'r']]] },
    { col0: 610, col1: 639, row: 40, zone: 8, key: 'danseuse', waves: [[['gala', 'l'], ['masque', [617, 36]]], [['danseuse', 'r']], [['gala', 'r'], ['masque', [633, 36], { drop: 'heart' }]]] },
    { col0: 646, col1: 694, row: 40, zone: 9, key: 'fantome', boss: true, waves: [[['fantome2', 'r']]] },
  ],
  covers: [[196, 66], [234, 66], [478, 56], [488, 86]],
  crates: [
    [23, 56, 'smg'], [36, 54, 'heart'], [66, 57, 'grenades'], [107, 56, 'heart'], [118, 60, 'shotgun'], [135, 66, 'heart'], [145, 62, 'smg'], [174, 61, 'heart'],
    [201, 62, 'heart'], [208, 66, 'smg'], [231, 62, 'heart'], [244, 60, 'shotgun'], [250, 56, 'grenades'], [271, 56, 'heart'], [284, 49, 'smg'],
    [303, 42, 'pill'], [326, 46, 'heart'], [372, 46, 'heart'], [374, 46, 'smg'], [381, 46, 'grenades'], [383, 46, 'heart'],
    [458, 46, 'smg'], [468, 42, 'heart'], [516, 56, 'heart'], [486, 52, 'grenades'], [450, 66, 'heart'], [476, 62, 'shotgun'], [516, 76, 'smg'], [470, 72, 'heart'], [450, 86, 'heart'], [474, 82, 'grenades'], [455, 92, 'pill'], [462, 96, 'heart'], [510, 96, 'smg'], [522, 96, 'heart'], [526, 96, 'shotgun'], [530, 96, 'grenades'],
    [591, 94, 'heart'], [594, 94, 'smg'], [618, 36, 'heart'], [633, 36, 'shotgun'], [641, 40, 'heart'], [643, 40, 'grenades'], [645, 40, 'smg'],
  ],
  barrels: [[210, 66], [500, 86]],
  captives: [[80, 57, 'egare_a', 'heart'], [248, 56, 'egare_b', 'grenades'], [462, 86, 'egare_b', 'heart']],
  /* le registre d'Opéra : à droite, la colonne qu'on n'avait jamais vue */
  pages: [
    [34, 54, 'A.P. 7. PAULETTE. PRÉLEVÉ SUR ////////', 'LA TOUR-MAUBOURG'], [160, 62, 'J.L. 44. LOGE 12. PRÉLEVÉ SUR ////////', 'INVALIDES'], [251, 56, 'S.B. 58. LOGE 9. PRÉLEVÉ SUR ////////', 'CONCORDE'], [322, 46, 'P.R. 61. LOGE 2. PRÉLEVÉ SUR ////////', 'MADELEINE'],
    [502, 42, 'M.D. 19. LOGE 4. PRÉLEVÉ SUR ////////', 'LES TREUILS'], [508, 52, 'R.C. 212. LOGE 1. PRÉLEVÉ SUR ////////', 'LA FORÊT PEINTE'], [449, 92, 'A.P. 30. LOGE 7. PRÉLEVÉ SUR ////////', 'SOUS LES TREUILS'], [592, 94, 'A.P. 31. PRÉLEVÉ SUR ////////', 'LE LAC'],
  ],
  props: [], graffiti: [], moods: [], music: () => N3.cur.music?.() || 'run',
};
MAPS[5] = LEVEL5;
