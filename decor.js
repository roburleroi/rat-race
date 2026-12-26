/* Les décors peints (PixelLab), dans img/decor/. Seules les images du niveau en cours sont chargées ; tant qu'une image manque, le dessin par code reste.
   LEVEL.decor : [colonne, ligne du haut, colonne, ligne du sol, image, { d: assombrir 0-1, up: 0 = une seule rangée, cut: pixels coupés en bas }]. */
'use strict';
const DECOR = (() => {
  const TS = 24, px = c => c * TS, raw = {}, ready = {}, made = {}; let G = null;
  const BASE = ['tout_sol_roche', 'tout_bord_quai', 'tout_bord_ballast', 'tout_planche_bois', 'tout_planche_fer', 'tout_tunnel_mur', 'tout_caisse_objet', 'tout_volant_objet', 'tout_plateformes', 'tout_objets'];
  /* celles dont le bord droit ne rejoint pas le bord gauche : une copie sur deux en miroir */
  const MIRROR = new Set(['n3_ciel_loin', 'n4_nuit_loin', 'n3_tapis_mur', 'n5_concorde_mur', 'n3_hotel_mur', 'n1_taniere_mur', 'n2_bastille_mur', 'n3_eglise_mur', 'n1_noye_mur', 'n2_infirmerie_mur', 'n4_salon_mur', 'n5_tunnel_mur', 'n5_velours_mur', 'n2_escalier_mur', 'n4_boutique_mur', 'n4_quais_loin', 'n1_dehors_loin']);
  /* le ciel peint au-dessus d'un toit s'enlève : on part du bord haut et on suit la couleur */
  const SKY = new Set(['n3_toit_mur', 'n3_hotel_mur']);
  /* salles plus hautes que l'image : [haut sombre enlevé, fondu, bas enlevé aux rangées du dessus] */
  const JOINT = { tout_tunnel_mur: [56, 24, 0], n1_atelier_mur: [66, 20, 0], n1_barrage_mur: [0, 8, 72], n1_chaufferie_mur: [10, 12, 30], n1_noye_mur: [60, 20, 0], n1_taniere_mur: [44, 30, 0], n2_escalier_mur: [30, 26, 0], n2_pente_mur: [46, 6, 52], n2_vanne_mur: [58, 14, 0], n2_jardin_mur: [26, 14, 0], n2_radeau_mur: [54, 24, 62], n5_concorde_mur: [64, 32, 0], n5_lac_mur: [44, 22, 62], n5_dessous_mur: [64, 14, 0], n5_scene_mur: [74, 32, 0], n5_salle_mur: [22, 4, 0], n1_quai_mur: [50, 16, 0], n1_vincennes_mur: [52, 24, 0], n1_nation_mur: [40, 30, 0], n2_foire_mur: [56, 24, 0], n2_bastille_mur: [28, 6, 0], n3_marche_mur: [66, 24, 0], n3_disparus_mur: [60, 20, 0] };
  /* celles qui ne se répètent pas en hauteur (étals, sacs de sable, affiches) : la voûte continue au-dessus */
  const VOUTE = new Set(['n1_quai_mur', 'n1_vincennes_mur', 'n1_nation_mur', 'n2_foire_mur', 'n2_bastille_mur', 'n3_marche_mur', 'n3_disparus_mur']);
  const DIM = { n4_pilier_objet: .5, n3_jacques_objet: .12 };                     // trop clairs pour qu'on lise les ennemis devant
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function finish(name, im) {
    const flip = MIRROR.has(name), c = mk(im.width * (flip ? 2 : 1), im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    if (SKY.has(name)) { const w = im.width, h = im.height, id = g.getImageData(0, 0, w, h), d = id.data, seen = new Uint8Array(w * h), q = []; for (let x = 0; x < w; x++) { q.push(x); seen[x] = 1; } while (q.length) { const i = q.pop(), r = d[i * 4], v = d[i * 4 + 1], b = d[i * 4 + 2], X = i % w; if (r + v + b < 480 || b < r - 6) continue; d[i * 4 + 3] = 0; for (const j of [X ? i - 1 : -1, X < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !seen[j]) { seen[j] = 1; q.push(j); } } g.putImageData(id, 0, 0); }
    const sombre = DIM[name] || (LEVEL.n === 4 && name === 'n2_manege_objet' ? .55 : 0); if (sombre) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(16,20,44,${sombre})`; g.fillRect(0, 0, im.width, im.height); g.globalCompositeOperation = 'source-over'; }
    if (flip) { g.save(); g.translate(im.width * 2, 0); g.scale(-1, 1); g.drawImage(c, 0, 0, im.width, im.height, 0, 0, im.width, im.height); g.restore(); }
    const t = c.getContext('2d').getImageData(Math.min(4, c.width - 1), 0, 1, 1).data; c.top = `rgb(${t[0]},${t[1]},${t[2]})`; ready[name] = c;
    const J = JOINT[name]; if (J) { const l = c.low = mk(c.width, c.height), q = l.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'destination-in'; const s = q.createLinearGradient(0, J[0], 0, J[0] + J[1]); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, '#000'); q.fillStyle = s; q.fillRect(0, 0, l.width, l.height); }
  }
  /* celles dont le motif se répète mal d'une copie à l'autre : on n'en garde qu'une période exacte [début, largeur] */
  const PERIODE = { n1_chaufferie_mur: [7, 136], n1_nation_mur: [4, 247], n1_barrage_mur: [20, 223], n2_pente_mur: [56, 182], n2_matelas_mur: [22, 228], n3_pontneuf_mur: [51, 140] };
  const trim = (name, im) => { const p = PERIODE[name]; if (!p) return im; const c = mk(p[1], im.height); c.getContext('2d').drawImage(im, -p[0], 0); return c; };
  function want(name) { if (raw[name]) return; const im = raw[name] = new Image(); im.onerror = () => { im.lost = true; }; im.onload = () => finish(name, trim(name, im)); im.src = 'img/decor/' + name + '.png'; }
  const load = L => { for (const n of BASE) want(n); for (const z of L.decor || []) want(z[4]); for (const n of L.images || []) want(n); };
  const get = name => ready[name] || null;
  /* vrai quand toutes les images d'un niveau sont prêtes (ou perdues) */
  const loaded = L => [...BASE, ...(L.decor || []).map(z => z[4]), ...(L.images || [])].every(n => ready[n] || raw[n] && raw[n].lost);
  /* les rangées d'une salle haute, de haut en bas : chacune recouvre le bas de celle du dessus par un fondu */
  function stack(im, name, x0, y0, y1, a, b, t, u, o) {
    const { ctx } = G, vo = VOUTE.has(name), up = vo ? get('tout_tunnel_mur') : im, J = JOINT[name], K = vo ? JOINT.tout_tunnel_mur : J, L = [], H = im.height; let y = y1 - (H - (o.cut || 0)), end = H - (o.cut || 0), s = y + J[0]; L.push([im, y, end]);
    while (up && up.low && s > y0 && L.length < 40) { const e = H - (K[2] || (vo ? 0 : o.cut || 0)); y = s + (L.length > 1 || !vo ? K[1] : J[1]) - e; L.push([up, y, e]); s = y + K[0]; }
    for (let i = L.length - 1; i >= 0; i--) { const [m, Y, e] = L[i]; if (Y > u || Y + e < t) continue; for (let x = x0 + Math.floor((a - x0) / m.width) * m.width; x < b; x += m.width) ctx.drawImage(m.low, 0, 0, m.width, e, x, Y, m.width, e); if (vo && i === 1) { ctx.fillStyle = 'rgba(10,7,16,.34)'; ctx.fillRect(a, t, b - a, Math.max(0, L[0][1] + J[0] + J[1] - t)); } }
    const c = Math.floor((x0 + 1) / TS), r = Math.round(y0 / TS); if (y0 + 60 > t && !at(c, r - 1)) { const g = ctx.createLinearGradient(0, y0, 0, y0 + 60); g.addColorStop(0, 'rgba(10,7,16,.85)'); g.addColorStop(1, 'rgba(10,7,16,0)'); ctx.fillStyle = g; ctx.fillRect(a, Math.max(t, y0), b - a, Math.min(u, y0 + 60) - Math.max(t, y0)); }
  }
  /* une rangée d'images sur le sol, puis d'autres au-dessus si la salle est haute */
  function wall([c0, r0, c1, r1, name, o = {}]) {
    const im = get(name); if (!im) return; const { ctx, camX, camY, W, H } = G, x0 = px(c0), x1 = px(c1), y0 = px(r0), y1 = px(r1), a = Math.max(x0, camX), b = Math.min(x1, camX + W + 1), t = Math.max(y0, camY), u = Math.min(y1, camY + H + 1); if (a >= b || t >= u) return;
    ctx.save(); ctx.beginPath(); ctx.rect(a, t, b - a, u - t); ctx.clip(); ctx.fillStyle = im.top; ctx.fillRect(a, t, b - a, u - t); const top = o.top || 0, h = im.height - (o.cut || 0) - top;
    if (y1 - y0 > h + 8 && o.up !== 0 && im.low) { stack(im, name, x0, y0, y1, a, b, t, u, o); if (o.d) { ctx.fillStyle = `rgba(10,7,16,${o.d})`; ctx.fillRect(a, t, b - a, u - t); } ctx.restore(); return; }
    for (let y = y1 - h; y > t - h; y -= h) { if (y < u) for (let x = x0 + Math.floor((a - x0) / im.width) * im.width; x < b; x += im.width) ctx.drawImage(im, 0, top, im.width, h, x, y, im.width, h); if (o.up === 0) break; }
    if (o.d) { ctx.fillStyle = `rgba(10,7,16,${o.d})`; ctx.fillRect(a, t, b - a, u - t); } ctx.restore();
  }
  const PILIER = { 1: 'pilier_brique', 2: 'pilier_fer', 3: 'pilier_brique', 5: 'pilier_brique' }, CHOIX = [[/^n3_(immeuble|hotel|toit)/, 'chaine_pierre'], [/^n5_(velours|salle|scene|fleurs)/, 'pilier_marbre'], [/^n[12]_(chaufferie|atelier|vanne)|^n5_station/, 'pilier_fer']];
  let joints = null, jointsDe = null;
  const devant = (c, r) => { let n = null; for (const z of LEVEL.decor || []) if (c >= z[0] && c < z[2] && r >= z[1] && r < z[3]) n = z[4]; return n; };
  function trouverJoints() {
    joints = []; jointsDe = LEVEL; if (LEVEL.n === 4) return; const S = (c, r) => G.solidAt(c * TS + 12, r * TS + 12), dehors = c => LEVEL.n === 3 && c < 446, ciel = (n, c) => /_loin|n3_ciel/.test(n || '') || (!n || n === 'null') && dehors(c), cols = new Set((LEVEL.decor || []).flatMap(z => [z[0], z[2]]));
    for (const c of cols) for (let r = 0, d = -1, cle = null; r <= LEVEL.rows; r++) {
      const a = devant(c - 1, r), b = devant(c, r), ok = r < LEVEL.rows && a !== b && !S(c - 1, r) && !S(c, r) && !(ciel(a, c) && ciel(b, c)) && !(ciel(a, c) && !b) && !(ciel(b, c) && !a), k = ok ? a + '|' + b : null; if (k === cle) continue;
      if (cle && r - d > 2) { const [u, v] = cle.split('|'), q = CHOIX.find(q => q[0].test(u)) || CHOIX.find(q => q[0].test(v)); const g = S(c - 1, r), h = S(c, r); joints.push([c * TS + (ciel(u, c) ? 26 : ciel(v, c) ? -26 : g && !h ? -20 : h && !g ? 20 : 0), d * TS, r * TS, q ? q[1] : PILIER[LEVEL.n] || 'pilier_brique']); } cle = k; d = r; }
  }
  function piliers() {
    if (jointsDe !== LEVEL) trouverJoints(); const { ctx, camX, camY, W, H } = G;
    for (const [x, y0, y1, n] of joints) { if (x < camX - 60 || x > camX + W + 60 || y1 < camY || y0 > camY + H || !OBJ.has(n)) continue; const w = OBJ.size(n)[0]; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(8,6,14,${.34 - i * .065})`; ctx.fillRect(s < 0 ? x - w / 2 - (i + 1) * 4 : x + w / 2 + i * 4, Math.max(y0, camY - 2), 4, Math.min(y1, camY + H + 2) - Math.max(y0, camY - 2)); } OBJ.colY(n, x, y0, y1); }
  }
  const walls = () => { for (const z of LEVEL.decor || []) wall(z); piliers(); };
  /* un lointain : deux fois plus grand, plus lent que le jeu */
  function far(name, y, k, z = 2, alpha = 1) { const im = get(name); if (!im) return false; const { ctx, camX, W } = G, w = im.width * z, off = camX * k; ctx.globalAlpha = alpha; for (let x = camX - ((off % w) + w) % w; x < camX + W; x += w) ctx.drawImage(im, Math.round(x), Math.round(y), w, im.height * z); ctx.globalAlpha = 1; return true; }
  /* un objet, posé par le bas au milieu */
  function put(name, x, y, o = {}) { const im = get(name); if (!im) return false; const { ctx } = G, s = o.s || 1; ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(o.flip ? -s : s, s); if (o.rot) ctx.rotate(o.rot); ctx.drawImage(im, -im.width / 2, -im.height + (o.dy || 0)); ctx.restore(); return true; }
  const at = (c, r) => { for (const z of LEVEL.decor || []) if (c >= z[0] && c < z[2] && r >= z[1] && r <= z[3]) return z[4]; return null; };
  /* le dessus du sol, case par case */
  function edge(c, r, x, y, name) { const im = get(name || (at(c, r) === 'tout_tunnel_mur' ? 'tout_bord_ballast' : 'tout_bord_quai')); if (!im) return false; const dy = name === 'n4_glace_bord' ? 5 : name === 'n3_neige_bord' ? 3 : 0; G.ctx.drawImage(im, ((c % 4) + 4) % 4 * TS, 0, TS, 24, x, y - dy, TS, 24); return true; }
  /* une planche : le bois est aminci, le fer garde ses croisillons */
  function plank(x, y, w, name) {
    const im = get(name); if (!im) return false; if (name === 'tout_planche_bois' && !made.bois) { const c = made.bois = mk(96, 13), g = c.getContext('2d'); g.drawImage(im, 0, 0, 96, 9, 0, 0, 96, 9); g.drawImage(im, 0, 20, 96, 4, 0, 9, 96, 4); g.fillStyle = 'rgba(255,225,180,.28)'; g.fillRect(0, 0, 96, 2); }
    const s = name === 'tout_planche_bois' ? made.bois : im, X = Math.round(x), Y = Math.round(y); for (let i = 0; i < w; i += 96) { const n = Math.min(96, w - i); G.ctx.drawImage(s, 0, 0, n, s.height, X + i, Y, n, s.height); } G.ctx.fillStyle = '#0d0b14'; G.ctx.fillRect(X - 1, Y, 1, 10); G.ctx.fillRect(X + Math.round(w), Y, 1, 10); return true;
  }
  return { bind: g => { G = g; }, load, loaded, get, wall, walls, far, put, at, edge, plank, ready, get g() { return G; } };
})();
