/* Les plateformes et les échelles : images PixelLab du lot 14 (img/decor/tout_plateformes.png), un style par lieu.
   P : bout gauche, milieu qui se répète, bout droit ; E : échelle (travée, haut, patte) ; C : corde et chaîne. On marche 26 pixels sous le haut de l'image.
   Rien ici ne change où l'on marche : ce fichier ne fait que dessiner. */
'use strict';
const PLATE = (() => {
  const TS = 24, HAUT = 26, SHEET = 'tout_plateformes', M = {P:{bois:{m:[0,0,71,84],l:[72,0,44,84],r:[117,0,43,84],fit:1},etai:{m:[161,0,50,84],l:[212,0,42,84],r:[255,0,43,84],fit:1},mousse:{m:[299,0,28,84],l:[328,0,42,84],r:[371,0,30,84],fit:1},branche:{m:[402,0,27,84],l:[430,0,36,84],r:[467,0,33,84],fit:1},racine:{m:[0,85,48,84],l:[49,85,34,84],r:[84,85,24,84],fit:1},neige:{m:[109,85,70,84],l:[180,85,42,84],r:[223,85,42,84],fit:1},rouille:{m:[266,85,43,84],l:[310,85,34,84],r:[345,85,34,84],fit:1},acier:{m:[380,85,39,84],l:[420,85,32,84],r:[453,85,30,84],fit:1},chaudiere:{m:[0,170,63,84],l:[64,170,44,84],r:[109,170,29,84],fit:1},conduite:{m:[139,170,60,84],l:[200,170,40,84],r:[241,170,42,84],fit:1},balcon:{m:[284,170,60,84],l:[345,170,41,84],r:[387,170,44,84],fit:1},pierre:{m:[432,170,39,84],l:[0,255,53,84],r:[54,255,59,84],fit:1},tour:{m:[114,255,38,84],l:[153,255,23,84],r:[177,255,38,84],fit:1},cintre:{m:[216,255,71,84],l:[288,255,36,84],r:[325,255,37,84],fit:1,hang:"corde"},stand:{m:[363,255,26,84],l:[390,255,23,84],r:[414,255,39,84],fit:1},charge:{m:[454,255,25,84],l:[480,255,25,84],r:[0,340,26,84],fit:1},ascenseur:{m:[27,340,58,84],l:[86,340,35,84],r:[122,340,33,84],fit:1},contrepoids:{m:[156,340,41,84],l:[198,340,28,84],r:[227,340,25,84],fit:1},nacelle:{m:[253,340,42,84],l:[296,340,27,84],r:[324,340,17,84],fit:1}},E:{acier:[[342,340,40,48],[383,340,40,42],[424,340,40,2]],rouille:[[465,340,40,77],[0,425,40,24],[41,425,40,2]],neige:[[82,425,40,55],[123,425,40,21],[164,425,40,2]]},C:{chaine:[205,425,15,40],poulie:[221,425,27,42],corde:[249,425,5,32]}};
  /* le style suit le mur derrière la plateforme */
  const LIEU = {
    n1_chaufferie_mur: 'chaudiere', n1_atelier_mur: 'rouille', n1_noye_mur: 'mousse', n1_barrage_mur: 'acier', n1_taniere_mur: 'racine', n1_nation_mur: 'etai', n1_quai_mur: 'etai', n1_vincennes_mur: 'etai',
    n2_foire_mur: 'etai', n2_pente_mur: 'rouille', n2_escalier_mur: 'etai', n2_vanne_mur: 'conduite', n2_jardin_mur: 'branche', n3_marche_mur: 'etai', n3_tapis_mur: 'acier', n3_disparus_mur: 'etai', n3_pontneuf_mur: 'rouille',
    n5_tunnel_mur: 'acier', n5_concorde_mur: 'acier', n5_fleurs_mur: 'etai', n5_dessous_mur: 'etai', n5_scene_mur: 'cintre', tout_tunnel_mur: 'acier',
  };
  const PENDUE = {};                             // ce qui pend à des chaînes n'a pas de jambes de force
  const DEHORS = { 1: 'neige', 2: 'bois', 3: 'neige', 4: 'tour', 5: 'bois' }, ECHELLE = { n1_atelier_mur: 'rouille' };
  /* le mur visible à cet endroit : le dernier posé recouvre les autres */
  function mur(c, r) { const L = LEVEL.decor || []; for (let i = L.length - 1; i >= 0; i--) { const z = L[i]; if (c >= z[0] && c < z[2] && r >= z[1] && r <= z[3]) return z[4]; } return null; }
  function style(c0, r, c1) {
    const n = LEVEL.n, c = (c0 + c1) / 2; if (n === 3 && r < 45) return c > 211 && c < 247 ? 'pierre' : c > 200 ? 'balcon' : 'neige';
    if (n === 2 && r === 26 && c < 98) return 'stand'; if (n === 1 && r > 58 && r < 63 && c > 404 && c < 440) return 'racine';
    return LIEU[mur(c, r)] || DEHORS[n] || 'bois';
  }
  const bit = (g, im, q, sx, w, x, y) => g.drawImage(im, q[0] + sx, q[1], w, q[3], x, y, w, q[3]);
  const cache = new Map();
  function bake(name, w) {
    const k = name + w; if (cache.has(k)) return cache.get(k); const im = DECOR.get(SHEET), s = M.P[name], e = Math.min(s.l[2], w >> 1), f = Math.min(s.r[2], w - e), c = document.createElement('canvas'); c.width = w; c.height = s.m[3]; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const room = w - e - f, n = s.fit ? Math.max(1, Math.round(room / s.m[2])) : 0;
    if (s.fit && room > 0 && room < s.m[2] * .6) bit(g, im, s.m, 0, room, e, 0); else
    if (s.fit) for (let i = 0; i < n && room > 0; i++) { const a = Math.round(room * i / n), b = Math.round(room * (i + 1) / n); g.drawImage(im, ...s.m, e + a, 0, b - a, s.m[3]); }
    else for (let x = 0; x < room; x += s.m[2]) bit(g, im, s.m, 0, Math.min(s.m[2], room - x), e + x, 0);
    bit(g, im, s.l, 0, e, 0, 0); bit(g, im, s.r, s.r[2] - f, f, w - f, 0); cache.set(k, c); return c;
  }
  /* une plateforme ; rend faux tant que l'image manque, et l'ancien dessin sert de secours */
  function draw(x, y, w, name, pendue) {
    const im = DECOR.get(SHEET), G = DECOR.g; if (!im || !G) return false; w = Math.round(w); const X = Math.round(x), Y = Math.round(y), n = name || style(x / TS, Math.round(y / TS), (x + w) / TS), s = M.P[n];
    if (s.hang) for (const q of [X + 10, X + w - 14]) rope(s.hang, q, plafond(q, Y), Y + 2);
    const b = bake(n, w), h = pendue ? HAUT + (PENDUE[n] || 58) : b.height; G.ctx.drawImage(b, 0, 0, w, h, X, Y - HAUT, w, h); return true;
  }
  const tops = new Map();
  function plafond(x, y) { const c = Math.floor(x / TS), r = Math.round(y / TS), k = LEVEL.n + ':' + c + ':' + r; if (!tops.has(k)) { let q = r - 1; while (q > 0 && r - q < 60 && !DECOR.g.solidAt(c * TS + 12, q * TS + 12)) q--; tops.set(k, (q + 1) * TS); } return tops.get(k); }
  /* corde ou chaîne, du haut vers le bas ; elle est accrochée en bas et file vers le haut quand la plateforme monte */
  function rope(kind, x, y0, y1) { const im = DECOR.get(SHEET), G = DECOR.g; if (!im || !G) return false; const q = M.C[kind], h = q[3], a = Math.max(y0, G.camY - h); for (let y = y1 - h; y > a - h; y -= h) { const cut = Math.max(0, Math.ceil(a - y)); if (cut < h && y < G.camY + G.H) G.ctx.drawImage(im, q[0], q[1] + cut, q[2], h - cut, Math.round(x - q[2] / 2), Math.round(y + cut), q[2], h - cut); } return true; }
  function ladder(x, top, bot) {
    const im = DECOR.get(SHEET), G = DECOR.g; if (!im || !G) return false; const [t, h] = M.E[LEVEL.n === 3 ? 'neige' : ECHELLE[mur(x / TS, Math.round((top + bot) / 2 / TS))] || 'acier'], X = Math.round(x - t[2] / 2), y0 = top - 10;
    for (let y = y0 + h[3]; y < bot; y += t[3]) { const n = Math.min(t[3], bot - y); if (y + n > G.camY && y < G.camY + G.H) G.ctx.drawImage(im, t[0], t[1], t[2], n, X, y, t[2], n); }
    const k = Math.min(h[3], bot - y0); G.ctx.drawImage(im, h[0], h[1], h[2], k, X, y0, h[2], k); return true;
  }
  /* une planche seule, pour celles qui cèdent */
  function lame(x, y, i) { const im = DECOR.get('tout_planche_bois'), G = DECOR.g; if (!im || !G) return false; const c = G.ctx, X = Math.round(x), Y = Math.round(y), s = i % 4 * 24; c.fillStyle = '#0d0b14'; c.fillRect(X - 1, Y - 1, 24, 14); c.drawImage(im, s, 0, 22, 9, X, Y, 22, 9); c.drawImage(im, s, 20, 22, 3, X, Y + 9, 22, 3); c.fillStyle = 'rgba(255,225,180,.3)'; c.fillRect(X, Y, 22, 1); return true; }
  return { draw, ladder, rope, lame, style, SHEET };
})();
