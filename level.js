/* Niveau 1 de « La Morsure » : Saint-Mandé → Porte de Vincennes → la surface → la tanière → la porte de Nation.
   Tout est en cases de 24 px (colonne, ligne). Le sol d'une salle est sa ligne du bas. */
'use strict';
const LEVEL1 = {
  n: 1, name: 'DE SAINT-MANDÉ À NATION', hours: 72, hour: 36, goal: 'Atteindre Opéra.', intro: 'depart',
  at: { lift: 3, colas: 4, gate: 5, den: 9, cart: 10 },    // reprise à partir de laquelle c'est déjà fait
  leverGoal: 6, marks: [[480, 92, '#ff6a50'], [860, 92, '#5c9460']],
  dark: c => (c > 403 && c < 500) || (c > 505 && c < 806 && c % 27 !== 8),   // pas de lampe ici
  track: 'run', music: z => z === 0 ? 'refuge' : 'run',
  ts: 24, cols: 876, rows: 110,
  images: ['tout_velos', 'n1_dehors_loin', 'n1_grue_objet', 'n3_bus_objet'],
  fer: (c, r) => c > 243 && c < 322 || c > 505 && c < 806 ? 'tout_planche_fer' : null,
  decor: [
    [30, 27, 122, 100, 'tout_tunnel_mur'], [154, 27, 306, 104, 'tout_tunnel_mur'], [506, 82, 806, 93, 'tout_tunnel_mur'], [11, 29, 32, 39, 'n1_taniere_mur', { d: .46 }],
    [4, 77, 30, 93, 'n1_quai_mur', { d: .38 }], [30, 26, 50, 93, 'n1_chaufferie_mur', { d: .3 }], [50, 27, 59, 44, 'n1_barrage_mur', { d: .25 }],
    [102, 44, 122, 100, 'n1_noye_mur', { cut: 72 }], [122, 83, 170, 100, 'n1_noye_mur', { cut: 72 }], [125, 100, 154, 104, 'n1_noye_mur', { cut: 72, d: .4 }], [170, 40, 218, 58, 'n1_vincennes_mur', { d: .42 }],
    [244, 29, 292, 93, 'n1_atelier_mur', { d: .1 }], [306, 32, 322, 93, 'n1_chaufferie_mur', { d: .38 }],
    [404, 30, 414, 64, 'n1_taniere_mur', { d: .46 }], [404, 54, 454, 64, 'n1_taniere_mur', { d: .46 }], [442, 54, 454, 93, 'n1_taniere_mur', { d: .46 }], [454, 72, 506, 93, 'n1_taniere_mur', { d: .46 }],
    [806, 76, 872, 93, 'n1_nation_mur', { d: .4 }],
  ],
  /* salles creusées dans la roche : [col0, ligne0, col1, ligne1] */
  rooms: [
    [4, 77, 44, 93], [30, 26, 50, 93],                  // Saint-Mandé, la montée
    [11, 29, 32, 39],                                    // cachette
    [30, 27, 118, 44],                                   // galerie haute
    [102, 27, 122, 100],                                 // le grand plongeon
    [102, 83, 168, 100], [125, 99, 154, 104],            // la faille et son eau
    [154, 42, 170, 100], [162, 100, 170, 101],          // monte-charge et son logement
    [154, 40, 218, 58],                                  // Porte de Vincennes
    [208, 29, 220, 79],                                  // l'embranchement
    [208, 29, 250, 43], [208, 66, 250, 79],              // passerelle / voie basse
    [244, 29, 292, 93],                                  // l'atelier, sur quatre niveaux
    [292, 91, 306, 93],                                  // le conduit : on passe accroupi
    [306, 32, 322, 93],                                  // le puits qui s'inonde
    [322, 4, 404, 40], [352, 40, 374, 50],               // la surface et la tranchée de la Petite Ceinture
    [404, 30, 414, 64], [404, 54, 452, 64],              // on redescend : le tunnel aux os
    [442, 54, 454, 93],
    [454, 72, 498, 93],                                  // la tanière du Préfet
    [498, 88, 506, 93],
    [506, 82, 806, 93],                                  // la voie de Nation, en draisine
    [806, 76, 858, 93], [858, 84, 872, 93],              // la porte de Nation
  ],
  blocks: [[208, 58, 212, 61]],                          // roche remise après coup
  /* planches : [col0, ligne, col1] ; on les traverse par en dessous, bas + saut pour descendre */
  platforms: [
    [32, 89, 39], [41, 85, 50], [32, 81, 39], [41, 77, 50], [30, 73, 36], [41, 65, 50],
    [31, 61, 39], [41, 57, 50], [31, 53, 39], [30, 44, 47], [31, 41, 36],
    [59, 40, 67],                                        // au-dessus du rail
    [112, 52, 120], [103, 60, 111], [112, 68, 122], [103, 76, 111], [112, 84, 120], [104, 92, 112],
    [208, 43, 220],
    [220, 75, 227], [236, 75, 243],                      // abris de la voie basse
    [242, 43, 256], [268, 43, 292], [250, 61, 276], [242, 79, 258], [266, 79, 292],     // atelier
    [307, 89, 313], [314, 85, 320], [307, 81, 313], [314, 77, 320], [307, 73, 313],     // puits
    [307, 61, 313], [314, 57, 320], [314, 49, 320], [308, 45, 314], [315, 41, 322],
    [329, 36, 336], [338, 32, 345], [331, 28, 337],      // surface : bus, balcon, toit
    [352, 46, 357], [352, 43, 355], [366, 46, 371], [370, 43, 374], [355, 37, 362], [366, 37, 372],      // tranchée, passerelle
    [380, 36, 387], [389, 32, 396], [382, 28, 388],
    [404, 47, 409], [410, 55, 414],                      // puits de la tanière
    [420, 60, 426], [430, 60, 436],
    [581, 87, 588], [626, 87, 637], [766, 87, 773],       // postes de garde le long de la voie
    [448, 70, 454], [442, 77, 448], [448, 85, 454],
    [457, 89, 463], [473, 89, 480], [489, 89, 495],      // tanière
    [809, 89, 815], [822, 85, 829], [836, 89, 842],      // porte de Nation
  ],
  /* la draisine prise à la Régie : trous dans la voie [col, largeur], barricades, poutres basses, Cousins qui la poursuivent [col, nombre] */
  ride: {
    start: 513, mid: 680, end: 800, row: 93,
    gaps: [[534, 4], [548, 4], [610, 5], [674, 4], [700, 5], [752, 4], [791, 4]],
    walls: [524, 578, 620, 694, 727, 765], beams: [558, 596, 640, 664, 712, 732, 773], chase: [[570, 3], [718, 3]],
  },
  ladders: [[47, 65, 77], [33, 44, 53], [209.5, 43, 58], [256, 79, 93], [252, 61, 79], [274, 61, 79], [270, 43, 61], [309, 61, 73]],   // [colonne, ligne du haut, ligne du bas]
  lift: { col0: 162, col1: 169, top: 58, bottom: 100 },
  movers: [{ col: 132, row: 98, w: 4, ax: 5, speed: 1.15 }, { col: 310.5, row: 53, w: 4, ax: 3, speed: 1.3 }],   // plateformes qui vont et viennent
  crumbles: [[141, 97, 144], [146, 96, 149]],
  water: [[125, 154, 101]],                              // [col0, col1, ligne de surface]
  rails: [{ col0: 59, col1: 67, row: 44, off: 0 }, { col0: 817, col1: 821, row: 93, off: 1.3 }],
  steam: [{ col: 179, row: 58, off: 0 }, { col: 117, row: 100, off: 1.4 }, { col: 227, row: 43, off: .7 }, { col: 424, row: 64, off: 2 }, { col: 438, row: 64, off: .9 }],
  lever: { col: 289, row: 43 }, gate: { col: 292, r0: 91, r1: 93, back: [262, 93] },
  den: { col: 498, r0: 88, r1: 93 },                     // l'issue de la tanière, fermée tant que le Préfet vit
  door: { col0: 858, col1: 862, r0: 84, r1: 93 },        // la porte étanche de Nation
  surface: { col0: 322, col1: 404, row: 51, air: 45 },   // dehors : masque, air compté en secondes
  candles: [[57, 44]],
  flood: { col0: 306, col1: 322, start: 96, top: 42, speed: 34, trigger: 309 },
  rubble: { col0: 104, col1: 121, ceil: 27, floor: 76 },
  train: { col0: 213, col1: 240, row: 79 },
  stations: [
    { col0: 4, col1: 30, row: 93, name: 'SAINT-MANDÉ', tint: 0 },
    { col0: 30, col1: 50, row: 93, name: 'LA CHAUFFERIE', tint: -1, tall: 40 },
    { col0: 52, col1: 77, row: 44, name: 'BARRAGE OUEST', tint: -1 },
    { col0: 102, col1: 126, row: 100, name: 'TUNNEL NOYÉ', tint: -1 },
    { col0: 170, col1: 208, row: 58, name: 'PORTE DE VINCENNES', tint: 1 },
    { col0: 250, col1: 292, row: 93, name: 'L’ATELIER', tint: -1, tall: 64 },
    { col0: 306, col1: 322, row: 93, name: 'LE PUITS', tint: -1, tall: 40 },
    { col0: 323, col1: 404, row: 40, name: 'DEHORS', tint: -1 },
    { col0: 404, col1: 452, row: 64, name: 'LA TANIÈRE', tint: -1 },
    { col0: 508, col1: 804, row: 93, name: 'VERS NATION', tint: -1, tall: 9, amb: 2 },
    { col0: 808, col1: 858, row: 93, name: 'NATION', tint: 2, amb: 9 },
  ],
  checkpoints: [                                         // [col, ligne de reprise, zone qui le déclenche]
    [9, 93, null], [53, 44, [50, 40, 70, 45]], [108, 100, [97, 96, 122, 101]], [173, 58, [162, 54, 190, 59]],
    [248, 79, [244, 29, 262, 93]], [308, 93, [306, 85, 322, 94]], [325, 40, [322, 31, 340, 41]], [407, 64, [404, 60, 416, 65]],
    [450, 93, [442, 88, 456, 94]], [501, 93, [498, 88, 509, 94]], [680, 93, [680, 82, 700, 94]], [809, 93, [802, 88, 814, 94]],
  ],
  /* où aller ensuite (petit plan et flèche) */
  goals: [[46, 44], [89, 44], [108, 100], [165, 100], [188, 58], [222, 66], [289, 43], [294, 93], [312, 93], [324, 40], [378, 40], [409, 64], [448, 64], [450, 93], [476, 93], [513, 93], [810, 93], [866, 93]],
  /* ennemis : [type, colonne, ligne, zone, côté] ; 'turret' est fixé au mur ; un Cousin avec un côté guette au plafond */
  foes: [
    ['rat', 34, 93, 0], ['rat', 41, 93, 0], ['bat', 40, 74, 0], ['rat', 46, 77, 0], ['bat', 42, 50, 0], ['rat', 47, 57, 0], ['bat', 46, 53, 0], ['rat', 36, 61, 0],
    ['walker', 60, 44, 1], ['gunner', 71, 44, 1], ['turret', 64, 27, 1, 0], ['bat', 66, 33, 1], ['sniper', 75, 44, 1],
    ['turret', 122, 57, 2, -1], ['gunner', 116, 68, 2], ['bat', 112, 62, 2], ['gunner', 107, 76, 2], ['bat', 109, 88, 2],
    ['rat', 113, 100, 2], ['rat', 117, 100, 2], ['walker', 116, 100, 2], ['cousin', 121, 84, 2, 0], ['cousin', 124, 84, 2, 0], ['bat', 134, 91, 2], ['bat', 148, 90, 2],
    ['cousin', 157, 84, 2, 0], ['gunner', 158, 100, 2], ['sniper', 161, 100, 2],
    ['turret', 154, 76, 3, 1], ['turret', 170, 68, 3, -1], ['bat', 163, 66, 3], ['bat', 160, 84, 3], ['bat', 167, 90, 3], ['walker', 204, 58, 3], ['cousin', 206, 41, 3, 0],
    ['gunner', 228, 43, 3], ['bat', 236, 35, 3], ['shield', 240, 43, 3], ['turret', 234, 29, 3, 0],
    ['gunner', 232, 79, 3], ['shield', 243, 79, 3], ['voleur', 236, 79, 3], ['cousin', 224, 67, 3, 0],
    ['gunner', 264, 61, 4], ['turret', 244, 54, 4, 1], ['walker', 272, 93, 4], ['rat', 262, 93, 4], ['shield', 280, 79, 4], ['soudeur', 270, 79, 4],
    ['cousin', 272, 30, 4, 0], ['cousin', 280, 30, 4, 0], ['sniper', 286, 43, 4], ['turret', 292, 52, 4, -1], ['bat', 262, 50, 4], ['walker', 284, 93, 4],
    ['turret', 322, 70, 5, -1], ['bat', 316, 66, 5], ['bat', 312, 36, 5],
    ['walker', 336, 40, 6], ['lanceur', 341, 32, 6], ['cousin', 347, 40, 6], ['gunner', 348, 40, 6], ['sniper', 342, 32, 6],
    ['walker', 360, 50, 6], ['cousin', 364, 50, 6], ['voleur', 366, 50, 6], ['gunner', 384, 36, 6], ['walker', 350, 40, 6], ['bat', 372, 28, 6],
    ['cousin', 418, 55, 7, 0], ['cousin', 423, 55, 7, 0], ['cousin', 433, 55, 7, 0], ['male', 439, 64, 7], ['walker', 428, 64, 7], ['bat', 446, 70, 7], ['lanceur', 451, 85, 7], ['rat', 446, 93, 7],
    // le long de la voie : gardes en hauteur ou sur les rails, un marcheur, des chauves-souris
    ['gunner', 509, 93, 9], ['gunner', 516, 93, 9], ['gunner', 584, 87, 9], ['cousin', 562, 83, 9, 0], ['gunner', 629, 87, 9], ['sniper', 634, 87, 9],
    ['walker', 653, 93, 9], ['gunner', 686, 93, 10], ['gunner', 689, 93, 10], ['bat', 706, 86, 10], ['bat', 716, 86, 10], ['cousin', 738, 83, 10, 0], ['cousin', 744, 83, 10, 0], ['gunner', 769, 87, 10], ['shield', 780, 93, 10], ['gunner', 783, 93, 10],
  ],
  /* combats fermés. Chaque lieu a sa règle : couverts, noir, porte à tenir, air compté, Préfet, dernier barrage */
  arenas: [                                              // scene : courte scène jouée la première fois
    { col0: 77, col1: 101, row: 44, zone: 1, waves: [
      [['gunner', [90.6, 44], { hold: 1 }], ['gunner', [97, 44], { hold: 1 }]], [['shield', 'r'], ['gunner', 'l']],
      [['bat', 't'], ['bat', 't'], ['gunner', [97, 44], { hold: 1, drop: 'grenades' }]], [['shield', 'l'], ['gunner', 'r'], ['sniper', 'r']]] },
    { col0: 175, col1: 200, row: 58, zone: 3, scene: 'yeux', dark: true, waves: [
      [['cousin', 'r'], ['cousin', 'l'], ['cousin', 'r']], [['cousin', 't'], ['cousin', 't']], [['cousin', 'l'], ['cousin', 't'], ['gunner', 'r']], [['cousin', 't'], ['cousin', 'r'], ['cousin', 'l'], ['cousin', 't', { drop: 'heart' }]]] },
    { col0: 259, col1: 292, row: 93, zone: 4, key: 'grue', keep: true, needLever: true, boss: true, waves: [[['grue', 'r']]] },
    { col0: 259, col1: 292, row: 93, zone: 4, hold: 25, pace: 7, waves: [
      [['cousin', 'l'], ['cousin', 't'], ['cousin', 'l']], [['gunner', [268, 79], { hold: 1 }], ['soudeur', 'l']], [['voleur', 'l'], ['cousin', 't'], ['gunner', 'l', { drop: 'heart' }]]] },
    { col0: 376, col1: 403, row: 40, zone: 6, waves: [
      [['gunner', 'r'], ['gunner', [383, 36], { hold: 1 }]], [['lanceur', [391, 32]], ['voleur', 'l'], ['shield', 'r', { drop: 'filter' }]],
      [['sniper', [385, 36]], ['gunner', 'r'], ['cousin', 'l']], [['male', 'l'], ['gunner', 'r', { drop: 'filter' }]]] },
    { col0: 455, col1: 498, row: 93, zone: 8, scene: 'prefet', boss: true, waves: [[['boss', 'r']]] },
    { col0: 807, col1: 858, row: 93, zone: 11, scene: 'nation', last: true, waves: [
      [['gunner', [839, 93], { hold: 1 }], ['shield', 'r'], ['gunner', 'r']], [['sniper', [826, 85]], ['shield', 'l'], ['gunner', [839, 93], { hold: 1 }]], [['gunner', [811, 89], { hold: 1 }], ['gunner', 'r'], ['shield', 'r', { drop: 'heart' }]], [['draisine', 'r']]] },
  ],
  /* couverts : [col, ligne] */
  covers: [[88.5, 44], [95, 44], [391, 40], [822, 93], [836.5, 93]],
  crates: [                                              // [col, ligne, contenu]
    [14, 93, 'ammo'], [44, 77, 'heart'], [22, 39, 'smg'], [63, 40, 'grenades'], [52, 44, 'shotgun'], [75, 44, 'smg'],
    [106, 100, 'heart'], [115, 84, 'grenades'], [120, 100, 'smg'], [159, 100, 'heart'],
    [172, 58, 'shotgun'], [232, 43, 'smg'], [234, 43, 'heart'], [223, 75, 'grenades'], [260, 93, 'smg'], [275, 93, 'heart'], [246, 79, 'heart'], [268, 61, 'shotgun'], [290, 93, 'grenades'],
    [323, 40, 'heart'], [327, 40, 'smg'], [333, 28, 'grenades'], [340, 32, 'heart'], [355, 50, 'shotgun'], [358, 50, 'filter'], [371, 50, 'heart'], [384, 28, 'smg'], [385, 28, 'heart'],
    [394, 32, 'grenades'], [375, 40, 'shotgun'], [336, 40, 'filter'], [406, 64, 'heart'], [434, 60, 'shotgun'], [444, 93, 'heart'], [446, 93, 'smg'], [447, 93, 'grenades'], [504, 93, 'heart'], [506, 93, 'smg'], [603, 93, 'heart'], [669, 93, 'smg'], [745, 93, 'heart'], [787, 93, 'heart'], [808, 93, 'heart'], [810, 93, 'smg'], [824, 85, 'heart'], [826, 85, 'shotgun'],
  ],
  /* barils : un tir les fait sauter (et ceux d'à côté) */
  barrels: [[72, 44], [92, 44], [121, 100], [158, 100], [183, 58], [197, 58], [230, 43], [241, 79],
    [262, 61], [278, 79], [345, 40], [366, 50], [383, 40], [398, 40], [426, 64], [437, 64], [828, 93], [845, 93], [586, 87], [632, 87], [687, 93], [771, 87]],
  captives: [                                            // [col, ligne, dessin, bonus]
    [14, 39, 'egare_a', 'heart'], [110, 100, 'egare_b', 'grenades'], [225, 43, 'egare_a', 'smg'], [288, 79, 'egare_b', 'heart'], [334, 28, 'egare_a', 'filter'], [432, 64, 'egare_b', 'shotgun'],
  ],
  cage: { col: 189, row: 58 },                           // Milo
  npcs: [[13, 93, 'margot', 'Tu siffles en rentrant ?'], [20, 93, 'ferhat', 'Un jour. Pas une heure de plus.'], [6, 93, 'achard', 'La balle ou la porte.']],
  radio: [[70, 44, 'Mordus, marchez jusqu’à Opéra.'], [204, 58, 'L’antidote vous attend.']],
  /* flacons vides : [col, ligne, l'étiquette, le lieu] */
  pages: [
    [12, 39, 'A.P. 2. PAULETTE, VIVANTE.', 'LA CACHETTE'], [104, 60, 'A.P. 6. LE PETIT HUGO, VIVANT.', 'LE PLONGEON'], [238, 75, 'J.L. 3. UN GARDE, VIVANT.', 'LA VOIE BASSE'], [249, 43, 'P.R. 11. TROP TARD.', 'LA PASSERELLE'],
    [245.5, 93, 'S.B. 12. MARTHE, VIVANTE.', 'L’ATELIER'], [353, 50, 'A.P. 10. LUCIEN, VIVANT.', 'LA TRANCHÉE'], [443, 77, 'M.D. 4. SANS NOM, VIVANT.', 'LE TUNNEL AUX OS'], [841, 89, 'P.R. 22. UN CUISINIER, VIVANT.', 'NATION'],
  ],
  /* réserves murées : salle creusée quand le mur (deux cases, à partir de col) cède */
  secrets: [
    { room: [91, 95, 102, 100], col: 100, r0: 95, r1: 100, loot: [[91.8, 'pill'], [93.2, 'heart'], [95, 'shotgun'], [97.5, 'grenades']], props: [['tally', 96, 100], ['bunk', 93.5, 100], ['stove', 98.5, 100]] },
    { room: [233, 88, 244, 93], col: 242, r0: 88, r1: 93, loot: [[234, 'pill'], [235.5, 'smg'], [237.5, 'heart'], [239.5, 'ammo']], props: [['tools', 236, 93], ['bunk', 239.5, 93]] },
    { room: [430, 88, 442, 93], col: 440, r0: 88, r1: 93, loot: [[430.8, 'pill'], [432.3, 'heart'], [434.5, 'smg'], [437, 'grenades']], props: [['larder', 434, 93], ['bags', 438, 93]] },
  ],
  /* la couleur de chaque lieu : [col0, ligne0, col1, ligne1, couleur, force] */
  moods: [
    [30, 26, 50, 93, '#2f7a72', .17], [50, 27, 102, 44, '#a8602a', .14], [102, 27, 122, 83, '#5a5f8a', .14], [102, 83, 168, 104, '#1f6f86', .22], [154, 42, 170, 101, '#1f6f86', .12],
    [208, 66, 250, 79, '#8a2f3a', .16], [244, 29, 292, 93, '#b0842a', .15], [292, 91, 306, 93, '#b0842a', .1], [306, 32, 322, 93, '#1f7a86', .16], [506, 82, 806, 98, '#3a5a9a', .16],
  ],
  /* objets de décor, sans effet : [genre, col, ligne] */
  props: [
    ['door', 40, 57], ['reel', 45, 65], ['valve', 34, 61], ['fan', 44, 72], ['tools', 36, 89], ['fan', 40, 33],
    ['bags', 56, 44], ['stove', 69, 44], ['reel', 84, 44], ['door', 90, 44], ['bags', 97, 44], ['fan', 80, 33], ['fan', 95, 33],
    ['valve', 105, 60], ['fan', 117, 48], ['reel', 110, 76], ['fan', 108, 88],
    ['boat', 123, 100], ['valve', 156, 100], ['door', 159, 100], ['fan', 140, 90], ['fan', 160, 66],
    ['door', 224, 43], ['fan', 243, 34], ['reel', 218, 79], ['bags', 246, 79], ['valve', 233, 79],
    ['bigdoor', 281, 93], ['tools', 266, 93], ['tools', 254, 61], ['reel', 273, 61], ['valve', 280, 43], ['stove', 286, 93], ['door', 284, 79], ['tools', 276, 43], ['fan', 258, 52],
    ['valve', 320, 57], ['fan', 314, 68],
    ['door', 528, 93], ['fan', 541, 86], ['reel', 543, 93], ['bags', 583, 93], ['door', 590, 93], ['valve', 604, 93], ['fan', 622, 86], ['bags', 632, 93], ['tools', 646, 93], ['door', 660, 93], ['fan', 683, 86], ['reel', 708, 93], ['valve', 722, 93], ['door', 742, 93], ['fan', 757, 86], ['bags', 769, 93], ['reel', 798, 93],
  ],
  graffiti: [[36, 87, 'MONTE ↑'], [86, 34, 'OPÉRA →'], [106, 44, 'SAUTE ↓'], [128, 92, 'NE TOMBE PAS'], [195, 46, 'LA BALLE OU LA PORTE'], [222, 71, 'CONVOI RÉGIE'], [266, 88, 'PORTE : LEVIER EN HAUT ↑'], [287, 87, 'BAISSE-TOI →'], [314, 91, 'L’EAU MONTE'], [447, 60, 'IL DORT EN BAS'], [518, 87, 'VOIE DE LA RÉGIE']],
};
/* le niveau en cours : game.js le change avec loadLevel */
const MAPS = { 1: LEVEL1 };
let LEVEL = LEVEL1;
