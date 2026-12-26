/* Niveau 2 de « La Morsure » : la foire de Nation → la pente → Reuilly - Diderot → les matelas → la vanne → Gare de Lyon → le tunnel noyé → Bastille.
   Mêmes règles que level.js : cases de 24 px (colonne, ligne), le sol d'une salle est sa ligne du bas. */
'use strict';
/* ce qui n'existe pas dans un niveau est rangé loin hors de la carte */
const AILLEURS = {
  lift: { col0: -60, col1: -54, top: -20, bottom: -20 }, movers: [], crumbles: [], water: [], steam: [], rails: [], candles: [], radio: [], npcs: [], blocks: [],
  ride: { start: -90, mid: -90, end: -90, row: -40, gaps: [], walls: [], beams: [], chase: [] },
  lever: { col: -60, row: -60 }, gate: { col: -60, r0: -60, r1: -60 }, den: { col: -60, r0: -60, r1: -60 }, door: { col0: -60, col1: -60, r0: -60, r1: -60 },
  surface: { col0: -60, col1: -60, row: -60, air: 45 }, flood: { col0: -60, col1: -60, start: -60, top: -60, speed: 0, trigger: 0 },
  rubble: { col0: -60, col1: -60, ceil: -60, floor: -60 }, train: { col0: -60, col1: -60, row: -60 }, cage: { col: -60, row: -60 },
  ladders: [], covers: [], crates: [], barrels: [], captives: [], pages: [], secrets: [], moods: [], props: [], graffiti: [], arenas: [], foes: [], platforms: [],
  at: { lift: 99, colas: 0, gate: 0, den: 0, cart: 99 }, leverGoal: -1, marks: [], dark: () => false, track: 'run', music: () => 'run',
};
const PENTE = Array.from({ length: 16 }, (_, k) => k);      // la pente : seize paliers de six cases, deux lignes plus bas à chaque fois
const LEVEL2 = {
  ...AILLEURS, n: 2, name: 'DE NATION À BASTILLE', hours: 51, hour: 42, goal: 'Atteindre Opéra.', intro: 'foire', cols: 836, rows: 100, ts: 24,
  fer: (c, r) => c > 418 && c < 474 || c > 235 && c < 246 ? 'tout_planche_fer' : null,
  decor: [
    [4, 14, 98, 30, 'n2_foire_mur', { d: .3 }], [98, 25, 114, 30, 'n2_infirmerie_mur', { d: .25 }], [114, 20, 236, 66, 'n2_pente_mur', { d: .3 }], [236, 48, 246, 90, 'n2_pente_mur', { d: .3 }],
    [246, 26, 318, 90, 'n2_escalier_mur', { d: .5 }], [318, 26, 418, 38, 'n2_matelas_mur', { d: .35, up: 0 }], [318, 38, 418, 50, 'tout_tunnel_mur', { d: .5 }], [418, 16, 460, 50, 'n2_vanne_mur', { d: .22 }], [460, 30, 474, 70, 'n2_vanne_mur', { d: .22 }],
    [474, 20, 552, 70, 'n2_jardin_mur', { d: .2 }], [530, 70, 534, 78, 'tout_tunnel_mur', { d: .5 }], [552, 58, 584, 70, 'n2_jardin_mur', { d: .2 }], [584, 56, 796, 73, 'n2_radeau_mur'], [796, 56, 830, 70, 'n2_bastille_mur', { d: .25 }],
  ],
  rooms: [
    [4, 14, 98, 30],                                     // la foire de Nation
    [98, 25, 114, 30],                                   // l'infirmerie de Rosset
    ...PENTE.map(k => [114 + 6 * k, 20 + 2 * k, 120 + 6 * k, 30 + 2 * k]),
    [210, 48, 236, 60],                                  // le bas de la pente, de l'eau au genou
    [216, 60, 220, 66], [227, 60, 231, 66],              // deux trous d'eau
    [236, 48, 246, 90],                                  // le puits de service
    [246, 26, 282, 90],                                  // Reuilly - Diderot, l'escalier
    [282, 26, 318, 38],                                  // le haut de l'escalier
    [318, 28, 418, 38],                                  // le tunnel aux matelas
    [322, 38, 340, 50], [346, 38, 366, 50], [373, 38, 394, 50], [399, 38, 414, 50],
    [418, 16, 460, 38], [430, 38, 448, 50],              // la vanne et son bassin
    [460, 30, 474, 38], [464, 30, 474, 70],              // on descend à la gare
    [474, 20, 552, 70], [530, 70, 534, 78],              // Gare de Lyon, le jardin
    [552, 58, 584, 70],                                  // le bassin d'Iris
    [580, 56, 650, 82], [650, 60, 720, 82], [720, 63, 796, 82],   // le tunnel noyé : le plafond descend
    [796, 56, 830, 70],                                  // le quai de Bastille
  ],
  blocks: [[494, 53, 498, 70]],                          // les racines : il faut grimper
  platforms: [
    [18, 26, 25], [34, 26, 41], [52, 26, 60], [70, 26, 77], [26, 22, 33], [61, 22, 69], [43, 22, 50],     // toits des stands
    [238, 65, 243], [241, 70, 246], [236, 75, 241], [241, 80, 246], [236, 85, 241],                      // puits de service
    [248, 86, 254], [254, 82, 260], [260, 78, 266], [266, 74, 272], [272, 70, 282],                      // les soixante-deux marches, volée par volée
    [266, 66, 272], [260, 62, 266], [254, 58, 260], [246, 54, 254],
    [254, 50, 260], [260, 46, 266], [266, 42, 272], [272, 38, 282],
    [290, 34, 296], [304, 34, 310],
    [422, 34, 428], [430, 30, 448], [450, 34, 456], [424, 26, 431], [447, 26, 454],                      // passerelles de la vanne
    [464, 42, 469], [469, 47, 474], [464, 52, 469], [469, 57, 474], [464, 62, 469], [464, 65, 467],
    [481, 66, 487], [488, 62, 494], [481, 58, 487], [488, 54, 494], [501, 50, 509], [511, 46, 520], [501, 42, 509], [492, 38, 500], [503, 34, 512], [514, 30, 523],   // les branches
    [522, 58, 529], [531, 62, 539], [533, 54, 541], [525, 50, 531], [535, 46, 545], [546, 46, 552], [525, 38, 533], [536, 34, 545],
    [560, 66, 566],                                      // la branche d'Iris
  ],
  water: [[216, 220, 61], [227, 231, 61], [322, 340, 39], [346, 366, 39], [373, 394, 39], [399, 414, 39], [430, 448, 39], [530, 534, 71], [580, 796, 71]],
  /* l'eau où l'on marche : [col0, col1, ligne du sol, hauteur en px] */
  shallow: [[174, 180, 50, 5], [186, 192, 54, 9], [192, 198, 56, 13], [198, 204, 58, 17], [204, 210, 60, 22], [210, 236, 60, 26], [474, 482, 70, 6], [552, 580, 70, 5]],
  /* là où le silure peut venir : [bassin, première reprise] */
  eel: [[216, 220], [227, 231], [322, 340], [346, 366], [373, 394], [399, 414], [430, 448], [530, 534]],
  /* matelas : ils s'enfoncent en deux secondes, puis remontent */
  mats: [[323, 39], [329.5, 39], [335.5, 39], [347, 39], [353, 39], [359.5, 39], [374, 39], [379.5, 39], [385, 39], [390, 39], [400, 39], [410, 39]],
  /* lampes suspendues : un tir et elles tombent, allumées */
  hang: [[217.6, 53], [229, 53], [331, 31], [356, 31], [383, 31], [406, 31], [434, 20], [444, 20], [532, 60]],
  projectors: [[487, 24], [505, 24], [526, 24], [545, 24]],
  flood: { col0: 236, col1: 282, start: 94, top: 43, speed: 27, trigger: 247, swell: 34 },
  raft: { start: 584.6, end: 791.4, row: 71, stops: [650, 718, 791.4], speed: 52 },
  squeeze: [580, 796],
  valve: { col: 459, r0: 30, r1: 38 },
  stations: [
    { col0: 4, col1: 98, row: 30, name: 'NATION', tint: 2, tall: 12, amb: 'foire' },
    { col0: 98, col1: 114, row: 30, name: 'L’INFIRMERIE', tint: -1, tall: 4, amb: 'infirmerie' },
    { col0: 116, col1: 210, row: 60, name: 'LA PENTE', tint: -1, tall: 40, amb: 'pente' },
    { col0: 246, col1: 318, row: 90, name: 'REUILLY - DIDEROT', tint: -1, tall: 60, amb: 'escalier' },
    { col0: 320, col1: 418, row: 38, name: 'LES MATELAS', tint: -1, tall: 9, amb: 'matelas' },
    { col0: 419, col1: 460, row: 38, name: 'LA VANNE', tint: -1, tall: 20, amb: 'vanne' },
    { col0: 474, col1: 552, row: 70, name: 'GARE DE LYON', tint: 1, tall: 50, amb: 'jardin' },
    { col0: 552, col1: 580, row: 70, name: 'LE BASSIN', tint: -1, tall: 10, amb: 'bassin' },
    { col0: 586, col1: 796, row: 72, name: 'LE TUNNEL NOYÉ', tint: -1, tall: 9, amb: 'radeau' },
    { col0: 797, col1: 830, row: 70, name: 'BASTILLE', tint: 0, tall: 12, amb: 'bastille' },
  ],
  checkpoints: [
    [9, 30, null], [103, 30, [98, 25, 112, 31]], [211, 60, [207, 50, 215, 61]], [248, 90, [246, 84, 254, 91]], [284, 38, [282, 30, 289, 39]],
    [320, 38, [318, 30, 322, 39]], [369, 38, [367, 30, 373, 39]], [420, 38, [418, 28, 424, 39]], [476, 70, [474, 60, 482, 71]], [556, 70, [553, 60, 562, 71]], [799, 70, [798, 60, 806, 71]],
  ],
  goals: [[50, 30], [97, 30], [150, 40], [208, 60], [242, 86], [252, 90], [276, 70], [250, 54], [284, 38], [317, 38], [369, 38], [417, 38], [458, 38], [468, 68], [500, 70], [554, 70], [578, 70], [812, 70]],
  marks: [[439, 36, '#c8a040'], [512, 40, '#5ee07a'], [815, 68, '#e8f0ff']],
  pages: [
    [90, 30, 'J.L. 17. UNE MÈRE, VIVANTE.', 'LA FOIRE'], [207, 60, 'P.R. 31. TROP TARD.', 'LA PENTE'], [264, 78, 'M.D. 6. SON FILS, VIVANT.', 'L’ESCALIER, EN BAS'], [248, 54, 'S.B. 40. VIVANT.', 'L’ESCALIER, EN HAUT'],
    [343, 38, 'P.R. 38. VIVANTE.', 'LES MATELAS'], [454, 38, 'J.L. 29. DEUX SŒURS, UNE VIVANTE.', 'LA VANNE'], [517, 30, 'M.D. 7. VIVANT.', 'LE JARDIN'], [576, 70, 'S.B. 41. LE DERNIER.', 'LE BASSIN'],
  ],
  bomb: 'TORCHE', win: 'MILO A PRIS L’ANTIDOTE.',
  track: 'tunnels', music: (z, open, n2) => z === 'foire' || z === 'infirmerie' ? 'refuge' : z === 'radeau' && n2.big && n2.big.phase < 4 ? 'boss' : 'tunnels',
  npcs: [[46, 30, 'colas', 'C’est par là. Je crois.'], [414.6, 38, 'colas', 'Je sais pas nager.'], [571, 70, 'colas', 'Il y a quoi, là-dedans ?', [563, 66, 'C’est pas pour toi.']]],
  radio: [[70, 30, 'Un Mordu à Nation. Buvez devant un garde.'], [200, 58, 'Mordus, marchez jusqu’à Opéra.']],
  /* les Mouillés : jamais des cibles ; ils se couchent quand ça tire */
  folk: [
    [249.5, 86, 'wet_a'], [251.8, 86, 'wet_b'], [256, 82, 'wet_c'], [263, 78, 'wet_d'], [269, 74, 'wet_a'], [274, 70, 'wet_b'], [277, 70, 'wet_c'], [279.5, 70, 'wet_d', 'Tu as bu, toi ?'], [268, 66, 'wet_b'],
    [262, 62, 'wet_a'], [256, 58, 'wet_d'], [248, 54, 'wet_c'], [251, 54, 'seller', 'Un flacon d’Opéra ? Trois cents cartouches.'], [258, 50, 'wet_a'], [262, 46, 'wet_b'], [270, 42, 'wet_c'], [276, 38, 'wet_d'], [279, 38, 'wet_a'],
    [107, 30, 'marchetti'],
  ],
  captives: [[64, 22, 'egare_b', 'heart'], [242, 70, 'egare_a', 'grenades'], [252, 58, 'egare_b', 'heart'], [342, 38, 'egare_a', 'grenades'], [451, 26, 'egare_b', 'shotgun'], [542, 34, 'egare_a', 'smg']],
  crates: [[14, 30, 'ammo'], [37, 26, 'smg'], [56, 26, 'grenades'], [29, 22, 'heart'], [92, 30, 'heart'], [128, 34, 'grenades'], [152, 42, 'ammo'], [176, 50, 'heart'], [206, 60, 'grenades'], [234, 60, 'smg'], [239, 75, 'heart'],
    [253, 90, 'grenades'], [277, 70, 'heart'], [248, 54, 'grenades'], [285, 38, 'shotgun'], [286.6, 38, 'heart'], [306, 34, 'grenades'], [320, 38, 'grenades'], [342.6, 38, 'heart'], [367, 38, 'grenades'], [370.6, 38, 'heart'], [395, 38, 'smg'], [416, 38, 'grenades'],
    [421, 38, 'smg'], [425, 34, 'heart'], [453, 34, 'grenades'], [449, 26, 'heart'], [471, 57, 'heart'], [478, 70, 'smg'], [483, 58, 'grenades'], [505, 34, 'shotgun'], [519, 30, 'smg'], [521, 30, 'heart'], [540, 34, 'grenades'], [496, 38, 'heart'], [555, 70, 'heart'], [557, 70, 'grenades'], [574, 70, 'smg'], [577, 70, 'grenades']],
  covers: [[31, 30], [49, 30], [67, 30], [82, 30], [143, 38], [167, 46], [297, 38], [309, 38], [516, 70], [543, 70]],
  barrels: [[60, 30], [78, 30], [138, 36], [162, 44], [190, 54], [300, 38], [311, 38], [394.6, 38], [457, 38], [546, 70]],
  steam: [{ col: 157, row: 44, off: .4 }, { col: 471, row: 70, off: 1.2 }],
  foes: [
    ['bat', 40, 18, 0], ['forain', 55, 30, 0], ['gunner', 62, 30, 0], ['sniper', 74, 26, 0], ['shield', 72, 30, 0], ['bat', 80, 19, 0], ['forain', 85, 30, 0], ['forain', 66, 22, 0],
    ['gunner', 126, 34, 1], ['shield', 136, 36, 1], ['gaffe', 145, 40, 1], ['sniper', 150, 40, 1], ['walker', 158, 44, 1], ['gunner', 169, 48, 1], ['gaffe', 175, 50, 1], ['shield', 184, 52, 1], ['sniper', 197, 56, 1], ['gaffe', 204, 58, 1], ['bat', 160, 37, 1], ['bat', 188, 47, 1],
    ['ragondin', 223, 60, 2], ['ragondin', 233, 60, 2], ['alligator', 229, 61, 2], ['sangsue', 241, 48, 2], ['bat', 240, 72, 2],
    ['bat', 262, 70, 3], ['bat', 272, 58, 3], ['ragondin', 275, 70, 3], ['bat', 256, 46, 3], ['gunner', 287, 38, 3],
    ['alligator', 331, 39, 5], ['ragondin', 344, 38, 5], ['sangsue', 342.5, 28, 5], ['walker', 344, 38, 5], ['fry', 354, 39, 5], ['fry', 361, 39, 5], ['ragondin', 370, 38, 5], ['fry', 380, 39, 5], ['fry', 388, 39, 5], ['sangsue', 396, 28, 5], ['gunner', 396.5, 38, 5], ['gunner', 406, 38, 5, 'skiff'],
    ['bat', 467, 50, 7], ['bat', 470, 60, 7],
    ['bat', 490, 40, 8], ['bat', 512, 28, 8], ['bat', 530, 34, 8], ['walker', 479, 70, 8], ['gunner', 503, 50, 8], ['bat', 542, 42, 8],
  ],
  /* les casiers de consigne : on les force comme les murs fissurés */
  secrets: [
    { room: [452, 60, 464, 65], col: 462, r0: 60, r1: 65, loot: [[453, 'pill'], [454.5, 'smg'], [457, 'heart'], [459.5, 'grenades']], props: [['larder', 456, 65], ['bags', 460, 65]] },
    { room: [282, 65, 294, 70], col: 282, r0: 65, r1: 70, loot: [[284.6, 'pill'], [286.1, 'heart'], [288.5, 'shotgun'], [291, 'grenades']], props: [['bunk', 287, 70], ['tally', 290, 70]] },
    { room: [552, 40, 564, 46], col: 552, r0: 41, r1: 46, loot: [[554.6, 'pill'], [556.1, 'smg'], [558.5, 'heart'], [561, 'ammo']], props: [['tools', 557, 46], ['bunk', 561, 46]] },
  ],
  moods: [[4, 14, 98, 30, '#a8602a', .16], [98, 25, 114, 30, '#7ab0b8', .16], [114, 20, 210, 60, '#3a5a8a', .12], [210, 48, 246, 90, '#1f6f86', .18], [246, 26, 318, 90, '#1f6f86', .14], [318, 28, 418, 50, '#2a6a8a', .16], [418, 16, 460, 50, '#8a6a2a', .14], [460, 30, 474, 70, '#2f7a4a', .12], [474, 20, 552, 78, '#3a8a3a', .2], [552, 58, 584, 70, '#2f8a5a', .16], [580, 56, 798, 82, '#16324a', .3], [796, 56, 830, 70, '#8ab0c8', .14]],
  props: [
    ['bags', 21, 30], ['stove', 88, 30], ['reel', 94, 30], ['door', 97, 30], ['valve', 122, 32], ['bags', 140, 38], ['tools', 180, 50], ['fan', 200, 52], ['door', 213, 60], ['fan', 224, 52], ['valve', 243, 65], ['reel', 238, 85],
    ['bags', 288, 38], ['door', 313, 38], ['fan', 300, 30], ['bags', 345, 38], ['reel', 372, 38], ['boat', 416, 38], ['valve', 421, 38], ['valve', 426, 26], ['valve', 456, 38], ['fan', 439, 20], ['reel', 451, 26], ['tools', 429, 38], ['bags', 554, 70], ['door', 822, 70], ['bags', 806, 70],
  ],
  graffiti: [[131, 27, 'SEINE ↓'], [240, 55, 'SERVICE ↓'], [323.2, 33, 'PAS DE BRUIT'], [468, 36, 'JARDIN ↓'], [488, 50, '↑']],
  candles: [[104, 30], [345.4, 38], [578.6, 70]],
  arenas: [
    { col0: 283, col1: 317, row: 38, zone: 4, waves: [
      [['gunner', [292, 38], { hold: 1 }], ['gunner', 'r']], [['gaffe', 'r'], ['gunner', [307, 34], { hold: 1 }]], [['gunner', 'l'], ['ragondin', 'l'], ['ragondin', 'l'], ['sniper', 'r']], [['shield', 'r'], ['gunner', [293, 34]], ['gunner', 'r', { drop: 'heart' }]]] },
    { col0: 419, col1: 459, row: 38, zone: 7, valve: true, boss: true, waves: [[['diver', [440, 38]]]] },
    { col0: 498, col1: 551, row: 70, zone: 8, garden: true, waves: [
      [['gunner', 'r'], ['gunner', [534, 62], { hold: 1 }]], [['gaffe', 'r'], ['sniper', [525, 58]], ['bat', 't']], [['gunner', 'l'], ['gunner', 'r'], ['bat', 't'], ['bat', 't']], [['shield', 'l'], ['shield', 'r'], ['gunner', [534, 62], { hold: 1, drop: 'heart' }]]] },
  ],
};
MAPS[2] = LEVEL2;
