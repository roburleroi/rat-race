/* Niveau 2 : les décors et l'eau. Rien d'ici ne change une règle.
   Une image livrée (atlas) passe toujours avant le dessin provisoire. */
'use strict';
const V2 = (() => {
let G = null, ctx, R, B, leaves = null, warned = {};
const TS = 24, px = c => c * TS, has = n => !!ATLAS[n], INK = '#0d0b14';
const on = () => LEVEL.n === 2 && G && N2.s.raft;
const see = (c0, r0, c1, r1) => px(c1) > G.camX && px(c0) < G.camX + G.W && px(r1) > G.camY && px(r0) < G.camY + G.H;
const h = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const poly = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(Math.round(x), Math.round(y)) : ctx.moveTo(Math.round(x), Math.round(y))); ctx.fill(); };
const line = (pts, c, w = 2) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
const curve = (x0, y0, cx, cy, x1, y1, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke(); };
const alpha = (a, f) => { const o = ctx.globalAlpha; ctx.globalAlpha = o * a; f(); ctx.globalAlpha = o; };
/* une image livrée, sinon rien : renvoie vrai si elle est dessinée */
const img = (n, x, y, flip, lit, rot) => has(n) && (G.sprite(n, x, y, flip, lit, rot), true);
const anim = (n, k, fps) => n + Math.floor(G.T * fps) % k;

/* ---------- décors ---------- */
function stall(x, y, w, i) {
  if (img('stall_' + 'abc'[i % 3], x + w / 2, y)) return;
  const top = y - 96, [c1, c2] = [['#a8322e', '#e8dcc4'], ['#2f5a7a', '#e8dcc4'], ['#c89030', '#5a3a4a']][i % 3];
  R(x + 6, top, 6, 96, INK); R(x + w - 12, top, 6, 96, INK); R(x + 7, top, 3, 96, '#6a4a34'); R(x + w - 11, top, 3, 96, '#6a4a34');
  R(x + 4, y - 74, w - 8, 44, '#1a131a'); R(x + 10, y - 50, w - 20, 3, '#5a3f2c');
  for (let j = 0; j * 13 < w - 34; j++) { const X = x + 16 + j * 13, k = Math.floor(h(i * 9 + j) * 5); if (k === 4) continue; R(X, y - 62, 8, 12, INK); R(X + 1, y - 61, 6, 10, ['#7ab0a8', '#c8a040', '#8a4a5a', '#5a7a4a'][k]); R(X + 1, y - 61, 2, 10, '#ffffff55'); }
  R(x, y - 34, w, 34, INK); R(x + 2, y - 32, w - 4, 30, '#4a3226'); for (let X = x + 4; X < x + w - 6; X += 14) R(X, y - 30, 12, 26, '#5e4030'); R(x + 2, y - 34, w - 4, 4, '#8a6a48');
  for (let X = x - 4, j = 0; X < x + w + 4; X += 14, j++) { R(X, top + 9, 14, 16, INK); R(X, top + 9, 14, 13, j % 2 ? c1 : c2); R(X + 3, top + 22, 8, 4, j % 2 ? c1 : c2); }
}
function horse(x, y) {
  if (img('horse', x, y)) return;
  R(x - 2, y - 150, 5, 150, INK); R(x - 1, y - 150, 3, 150, '#c8a040'); const b = Math.sin(G.T * .6) * 3; y += b - 24;
  poly([[x - 34, y - 34], [x + 22, y - 38], [x + 34, y - 62], [x + 50, y - 58], [x + 48, y - 46], [x + 36, y - 40], [x + 30, y - 14], [x - 30, y - 12]], INK);
  poly([[x - 31, y - 32], [x + 23, y - 36], [x + 35, y - 59], [x + 47, y - 56], [x + 45, y - 48], [x + 34, y - 42], [x + 27, y - 17], [x - 28, y - 15]], '#d8ccb8');
  R(x - 14, y - 40, 24, 8, '#a8322e'); R(x - 10, y - 32, 14, 14, '#a8322e'); for (const [a, l] of [[-26, 22], [-16, 16], [14, 18], [24, 24]]) R(x + a, y - 16, 5, l, '#b8aa94'); R(x + 39, y - 55, 3, 3, INK); poly([[x + 24, y - 54], [x + 34, y - 64], [x + 30, y - 40], [x + 20, y - 38]], '#6a4a34'); poly([[x - 31, y - 32], [x - 42, y - 18], [x - 36, y - 6], [x - 30, y - 20]], '#6a4a34');
}
function fair() {
  const T = G.T, y = px(30);
  for (let X = px(4); X < px(98); X += 96) { if (OBJ.has('pilier_foire')) { if (G.onView(X, px(22), 220)) alpha(.75, () => OBJ.colY('pilier_foire', X + 6, px(14), px(30))); continue; } alpha(.5, () => { R(X, px(14), 12, px(16), '#1a141c'); R(X + 2, px(14), 3, px(16), '#3a2e38'); }); }
  LEVEL.platforms.filter(p => p[0] < 98 && p[1] === 26).forEach(([a, , b], i) => G.onView(px((a + b) / 2), y - 50, px(b - a)) && stall(px(a), y, px(b - a), i));
  LEVEL.platforms.filter(p => p[0] < 98 && p[1] === 22).forEach(([a, r, b]) => { const x = px((a + b) / 2); if (!G.onView(x, px(26), 160)) return; if (OBJ.has('pieds_stand')) { const [w, h] = OBJ.size('pieds_stand'), n = Math.max(1, Math.round(px(b - a) / w)); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) OBJ.blit('pieds_stand', px(a) + i * px(b - a) / n, y - j * px(30 - r) / 2, 0, 1, { sx: px(b - a) / n / w, sy: px(30 - r) / 2 / h }); return; } for (const X of [px(a) + 6, px(b) - 10]) { R(X, px(r), 5, px(30 - r), INK); R(X + 1, px(r), 2, px(30 - r), '#4a4450'); } line([[px(a) + 8, y], [px(b) - 8, px(r) + 8]], '#2e2a36', 3); line([[px(b) - 8, y], [px(a) + 8, px(r) + 8]], '#2e2a36', 3); });
  // les guirlandes, éteintes sauf une
  for (let i = 0; i < 9; i++) { const x0 = px(6 + i * 10), x1 = px(16 + i * 10); if (!G.onView((x0 + x1) / 2, px(17), 140)) continue; if (OBJ.has('guirlande')) { const n = i === 1 ? 'guirlande_on' : 'guirlande', w = OBJ.size(n)[0]; OBJ.hang(n, (x0 + x1) / 2, px(15) - 2, { sx: 240 / w, sy: 1.15 }); if (i === 1) for (let j = 1; j < 8; j++) G.glowAt(B.T.warm, x0 + j * 30, px(15) + 30, .35 + Math.sin(T * 3 + j) * .06); continue; } curve(x0, px(15), (x0 + x1) / 2, px(19), x1, px(15), '#2a2630', 2); for (let j = 1; j < 9; j++) { const u = j / 9, X = x0 + (x1 - x0) * u, Y = px(15) + 2 * u * (1 - u) * px(4), lit = i === 1, c = ['#ff8a5a', '#ffe08a', '#8ad0c0', '#e88aa0'][j % 4]; R(X - 2, Y, 5, 7, INK); R(X - 1, Y + 1, 3, 5, lit ? c : '#4a4450'); if (lit) G.glowAt(B.T.warm, X, Y + 5, .35 + Math.sin(T * 3 + j) * .05); } }
  if (see(40, 20, 50, 31)) horse(px(42.5), y);
  if (see(84, 18, 98, 31)) { const x = px(95); R(x, y - 128, 4, 128, INK); if (!OBJ.mid('hautparleur', x - 18, y - 118, { flip: true })) { R(x - 26, y - 128, 34, 22, INK); R(x - 24, y - 126, 30, 18, '#6a727c'); poly([[x - 26, y - 122], [x - 44, y - 134], [x - 44, y - 98], [x - 26, y - 112]], '#8a929c'); } for (let i = 0; i < 2; i++) { const u = (T * .5 + i / 2) % 1; alpha(.4 * (1 - u), () => curve(x - 48 - u * 20, y - 136 - u * 8, x - 58 - u * 20, y - 116, x - 48 - u * 20, y - 96 + u * 8, '#ffe0a0', 2)); } }
}
function infirmary() {
  const x0 = px(98), y = px(30); if (!DECOR.get('n2_infirmerie_mur')) { R(x0, px(25), px(16), px(5), '#93a4a4'); for (let r = 0; r < 10; r++) for (let c = 0; c < 24; c++) R(x0 + c * 16 + (r % 2) * 8, px(25) + r * 12, 15, 11, h(r * 31 + c) > .86 ? '#a8bab8' : '#b8c8c4'); alpha(.35, () => R(x0, px(25), px(16), px(5), '#1a2830')); }
  R(x0, y - 40, px(16), 3, '#5a8a8a'); const cx = px(110); if (OBJ.has('croix')) { OBJ.mid('croix', cx + 13, y - 84); OBJ.put('armoire_inf', px(112) + 6, y + 1); OBJ.put('etagere_inf', px(100) + 24, y - 62); OBJ.put('sac_dos', px(103.5), y + 1); const lx = px(105.6); OBJ.hang('lampe_inf', lx, px(25)); G.glowAt(B.T.warm, lx - 6, px(25) + 38, .8); return; } R(cx, y - 96, 26, 26, '#e8ecea'); R(cx + 10, y - 92, 6, 18, '#b8323a'); R(cx + 4, y - 86, 18, 6, '#b8323a');
  R(px(112) - 6, y - 78, 32, 78, INK); R(px(112) - 4, y - 76, 28, 76, '#6a7a7a'); R(px(100), y - 92, 44, 30, INK); for (let i = 0; i < 5; i++) R(px(100) + 4 + i * 8, y - 84, 5, 20, ['#c8a040', '#7ab0a8', '#e8dcc4', '#8a4a5a', '#7ab0a8'][i]);
  R(px(105.6), px(25), 2, 26, INK); R(px(105.6) - 12, px(25) + 26, 26, 6, '#4a5a5a'); G.glowAt(B.T.warm, px(105.6), px(25) + 40, .8);
}
function slope() {
  for (let k = 0; k < 16; k++) { const x = px(114 + 6 * k), y = px(30 + 2 * k); if (!G.onView(x + 72, y - 60, 200)) continue;
    if (OBJ.has('conduites_h')) { OBJ.along('conduites_h', [[x, y - 170], [x + 145, y - 122]]); if (k % 3 === 1) { OBJ.nine('plaque', x + 26, y - 94, 68, 28, [9, 8]); G.text('SEINE', x + 60, y - 76, 8, '#e8f0f4', 'center'); OBJ.hang('fleche_seine', x + 60, y - 64, { s: .6 }); } if (k % 4 === 3) OBJ.mid('manometre', x + 70, y - 128); if (k > 8 && OBJ.has('eau_0')) alpha(.4, () => OBJ.rowX('eau_0', x, x + 144, y - 12)); continue; }
    line([[x, y - 176], [x + 144, y - 128]], '#1a1c26', 9); line([[x, y - 178], [x + 144, y - 130]], '#4a5666', 3); line([[x, y - 160], [x + 144, y - 112]], '#1a1c26', 6); line([[x, y - 161], [x + 144, y - 113]], '#7a4a3a', 2);
    if (k % 3 === 1) { R(x + 40, y - 92, 40, 26, INK); R(x + 42, y - 90, 36, 22, '#2f5a7a'); G.text('SEINE', x + 60, y - 80, 8, '#e8f0f4', 'center'); poly([[x + 54, y - 77], [x + 66, y - 77], [x + 60, y - 70]], '#e8f0f4'); }
    if (k > 8) alpha(.5, () => { R(x, y - 26 - (k - 8) * 3, 144, 3, '#5a7a74'); for (let i = 0; i < 8; i++) R(x + 8 + i * 18, y - 24 - (k - 8) * 3, 5, 5 + (i * 7 + k) % 14, '#3a5650'); }); }
}
/* les soixante-deux marches : la vraie forme est derrière les paliers */
function stairs() {
  if (!see(236, 26, 318, 90)) return; const P = LEVEL.platforms.filter(p => p[0] >= 246 && p[0] < 283 && p[1] > 37 && p[1] < 90);
  if (!DECOR.get('n2_escalier_mur')) for (let r = 27; r < 90; r += 1) if (px(r) > G.camY - 30 && px(r) < G.camY + G.H + 30) for (let c = 246 + (r % 2) * .5; c < 281.6; c += 1) { const n = h(r * 57 + c * 3); if (n > .1) R(px(c) + 1, px(r) + 1, 22, 22, n > .93 ? '#33506a' : r % 12 === 0 ? '#3f5a6c' : '#2a3a4a'); }
    for (const [a, r, b] of P) { const up = [272, 246].includes(a) ? 0 : 1, x0 = px(a), x1 = px(b), y = px(r); if (!G.onView((x0 + x1) / 2, y, 200)) continue;
    const s = r > 70 || (r < 54 && r > 38) ? 1 : -1; for (let i = 0; i < 6; i++) { const X = s > 0 ? x0 + i * 24 : x1 - (i + 1) * 24, Y = y + 80 - i * 16; if (!up) continue; const pas = DECOR.get('tout_bord_quai'); if (pas) { R(X - 1, Y - 1, 26, 24, '#0d0b14'); G.ctx.drawImage(pas, i % 4 * 24, 0, 24, 22, X, Y, 24, 22); continue; } R(X, Y, 25, 22, '#141a22'); R(X, Y, 25, 4, '#7a8a90'); R(X, Y + 4, 25, 14, '#465660'); }
    if (!DECOR.get(PLATE.SHEET)) R(x0, y + 8, x1 - x0, 10, '#1a222c'); OBJ.nine('plaque', (x0 + x1) / 2 - 24, y + 30, 48, 28, [9, 8]); G.text(String(Math.round((90 - r) / 52 * 62)), (x0 + x1) / 2, y + (OBJ.has('plaque') ? 50 : 28), 16, '#d8c890', 'center'); }
}
function mattressTunnel() {
  for (let x = px(318); x < px(418); x += 120) { if (!G.onView(x, px(33), 200)) continue; if (OBJ.curve('conduite_noire', x, px(38), x - 26, px(33), x, px(28), { e: 14 })) continue; curve(x, px(38), x - 26, px(33), x, px(28), INK, 12); curve(x, px(38), x - 26, px(33), x, px(28), '#3a4656', 7); }
  if (G.onView(px(323.2), px(33), 120)) OBJ.nine('plaque', px(323.2) - 76, px(33) - 21, 152, 30, [9, 8]);
  for (const c of [330, 352, 381, 409]) if (G.onView(px(c), px(33), 120)) { if (!OBJ.nine('plaque', px(c) - 52, px(32) - 1, 104, 28, [9, 8])) { R(px(c) - 46, px(32), 92, 24, INK); R(px(c) - 44, px(32) + 2, 88, 20, '#23304a'); } G.text(['REUILLY', 'EVACUATION', 'SILENCE', 'GARE DE LYON'][[330, 352, 381, 409].indexOf(c)], px(c), px(32) + 16, 8, '#c8d0dc', 'center'); }
}
function valveRoom() {
  const T = G.T, pipe = (x0, y0, x1, y1, w, c) => { const v = x0 === x1; if (v ? OBJ.colY(w > 20 ? 'conduite_verte' : 'conduite', x0, y0, y1) : OBJ.rowX('conduites_h', x0, x1, y0 - 20)) return; R(v ? x0 - w / 2 : x0, v ? y0 : y0 - w / 2, v ? w : x1 - x0, v ? y1 - y0 : w, INK); R(v ? x0 - w / 2 + 2 : x0, v ? y0 : y0 - w / 2 + 2, v ? w - 4 : x1 - x0, v ? y1 - y0 : w - 4, c); R(v ? x0 - w / 2 + 3 : x0, v ? y0 : y0 - w / 2 + 3, v ? 3 : x1 - x0, v ? y1 - y0 : 3, '#ffffff33'); };
  pipe(px(418), px(18.5), px(460), px(18.5), 26, '#4a5a56'); pipe(px(422), px(18), px(422), px(38), 18, '#6a4a3a'); pipe(px(433), px(18), px(433), px(38), 24, '#3f5a5a'); pipe(px(445), px(18), px(445), px(38), 24, '#3f5a5a'); pipe(px(457), px(16), px(457), px(30), 18, '#6a4a3a'); pipe(px(418), px(28), px(460), px(28), 12, '#5a4a3a');
  for (const [c, r] of [[422, 24], [433, 23], [445, 23], [457, 24]]) { if (OBJ.mid('manometre', px(c), px(r) + 4)) continue; R(px(c) - 16, px(r), 32, 8, INK); R(px(c) - 14, px(r) + 1, 28, 6, '#8a929c'); }
  const x = px(439), y = px(24), a = N2.s.eels.length && G.T * 0; if (DECOR.put('tout_volant_objet', x, y + 38, { s: 1.5 })) return; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.stroke(); ctx.strokeStyle = '#a8322e'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.stroke(); for (let i = 0; i < 3; i++) { ctx.rotate(1.047); R(-33, -3, 66, 6, '#8a2824'); } R(-6, -6, 12, 12, '#c8a040'); ctx.restore();
  // la grille de sortie
  const V = LEVEL.valve; if (G.solidAt(px(V.col) + 4, px(V.r1) - 10)) { if (OBJ.has('grille')) { ctx.save(); ctx.beginPath(); ctx.rect(px(V.col) - 20, px(V.r0), 64, px(V.r1 - V.r0) + 2); ctx.clip(); OBJ.put('grille', px(V.col) + 12, px(V.r1) + 1); ctx.restore(); return; } R(px(V.col), px(V.r0), 24, px(V.r1 - V.r0), INK); R(px(V.col) + 2, px(V.r0), 20, px(V.r1 - V.r0), '#4a5a5e'); for (let i = 0; i < 8; i++) R(px(V.col) + 2, px(V.r0 + i) + 10, 20, 3, '#8a929c'); }
}
function leaf(x, y, s, a, c) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(s * .9, 0, s + 1, s * .42 + 1, 0, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(s * .9, 0, s, s * .4, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#a8d880'; ctx.globalAlpha = .4; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 1.7, 0); ctx.stroke(); ctx.restore(); }
function garden() {
  const T = G.T, S = N2.s;
  // les projecteurs, tout en haut, et leur lumière
  for (const p of S.projs) { const pj = OBJ.has('projecteur'); if (pj) { OBJ.along('cable', [[p.x, px(20)], [p.x, p.y - 14]]); OBJ.mid('projecteur', p.x, p.y - 2); } else { R(p.x - 1, px(20), 3, p.y - px(20), INK); R(p.x - 15, p.y - 8, 30, 14, INK); R(p.x - 13, p.y - 6, 26, 9, '#6a727c'); } if (p.on || p.t > 0 && Math.floor(T * 30) % 2) { if (!pj) R(p.x - 11, p.y + 3, 22, 4, '#fffbe0'); G.glowAt(B.T.warm, p.x, p.y + 8, 1); const g = ctx.createLinearGradient(0, p.y, 0, px(70)); g.addColorStop(0, 'rgba(255,244,190,.24)'); g.addColorStop(1, 'rgba(255,244,190,.02)'); poly([[p.x - 11, p.y + 6], [p.x + 11, p.y + 6], [p.x + 190, px(70)], [p.x - 190, px(70)]], g); } else if (!pj) R(p.x - 11, p.y + 3, 22, 3, '#2a2a30'); }
  // le tronc et les branches
  const bark = (x0, y0, cx, cy, x1, y1, w) => { if (OBJ.curve('branche', x0, y0, cx, cy, x1, y1, { e: w + 9 })) return; curve(x0, y0, cx, cy, x1, y1, INK, w + 5); curve(x0, y0, cx, cy, x1, y1, '#4a3626', w); curve(x0 - w * .2, y0 - w * .12, cx - w * .2, cy - w * .12, x1, y1 - w * .16, '#6e5238', w * .4); };
  const arbre = OBJ.has('tronc'); if (!arbre) bark(px(513), px(71), px(509), px(48), px(514), px(21), 62);
  for (const [a, r, b] of LEVEL.platforms) if (a > 480 && a < 547 && r > 28 && r < 67) { const mid = px((a + b) / 2), y = px(r), t = Math.abs(mid - px(512)) < 90 ? 0 : 1; if (t && a > 499) bark(px(511), y + 70, (px(511) + mid) / 2, y + 40, mid + (mid > px(512) ? 40 : -40), y + 12, 15); if (!DECOR.get(PLATE.SHEET)) bark(px(a), y + 10, mid, y + 4, px(b), y + 9, 13); }
  if (arbre) { const yb = px(70) + 6, h = OBJ.size('tronc_pied')[1], t = OBJ.size('tronc')[1]; ctx.save(); ctx.beginPath(); ctx.rect(px(500), px(20), px(26), px(51)); ctx.clip(); OBJ.colY('tronc', px(513), yb - h - Math.ceil((yb - h - px(20)) / t) * t, yb - h + 1); ctx.restore(); OBJ.put('tronc_pied', px(513), yb); }
  for (let i = 0; i < 7; i++) if (!arbre || i % 2 === 0 && i !== 4) bark(px(513) + (arbre ? (i - 3) * 9 : 0), px(66) + (arbre ? 60 : 0), px(505 + i * 3), px(67) + (arbre ? 40 : 0), px(499 + i * 5), px(70) + 4, 11);
  // le mur de racines
  if (see(480, 50, 502, 71)) if (OBJ.has('racines')) { const w = 128, x = px(494) + 44; ctx.save(); ctx.beginPath(); ctx.rect(x - 60, px(53), 120, px(17) + 4); ctx.clip(); OBJ.colY('racines', x, px(53) - 40, px(70) + 4); ctx.restore(); } else for (let i = 0; i < 9; i++) bark(px(494) + i * 11, px(70), px(493.4) + i * 11 + Math.sin(i * 2) * 14, px(61), px(494) + i * 11, px(53) + 2, 12);
  if (!leaves) { leaves = []; for (let i = 0; i < 230; i++) { const up = i < 150, x = px(476 + h(i) * 74), y = up ? px(20.5 + h(i + 500) * 9) : 0; leaves.push({ x, y, s: 12 + h(i + 90) * 16, a: h(i + 7) * 6.28, c: ['#2f6a3a', '#3a8246', '#4c9a4e', '#25552f'][i % 4], p: h(i + 33) * 6 }); }
    let i = 0; for (const [a, r, b] of LEVEL.platforms) if (a > 480 && a < 553 && r > 28 && r < 67) for (let k = 0; k < 7; k++, i++) leaves.push({ x: px(a + h(i + 900) * (b - a)), y: px(r) + 8 + h(i + 40) * 12, s: 9 + h(i) * 11, a: .3 + h(i + 3) * 2.5, c: ['#3a8246', '#4c9a4e', '#2f6a3a'][i % 3], p: i, plat: true }); leaves = leaves.filter(l => l.y); }
  if (OBJ.has('feuillage')) { leaves.forEach((l, i) => { if (l.plat ? i % 7 !== 2 : i % 3) return; if (!G.onView(l.x, l.y, 70)) return; const r = Math.sin(T * .8 + l.p) * .05; l.plat ? OBJ.hang(i % 2 ? 'feuille' : 'feuille2', l.x, l.y + 6, { rot: r, s: .8 }) : OBJ.hang(['feuillage', 'feuille', 'feuille2'][i % 9 / 3 | 0], l.x, l.y - 20, { rot: r + (i % 9 ? 0 : 3.14 * 0), s: .8 + l.s / 34, flip: i % 2 === 0 }); }); for (let i = 0; i < 9; i++) { const X = px(477 + i * 8.6); if (Math.abs(X - px(497)) > 80 && Math.abs(X - px(513)) > 70) OBJ.put(['fougere', 'monstera', 'roseaux'][i % 3], X, px(70) + 3, { flip: i % 2 === 1 }); } return; }
  for (const l of leaves) if (!(l.plat && DECOR.get(PLATE.SHEET)) && G.onView(l.x, l.y, 40)) leaf(l.x, l.y, l.s, l.a + Math.sin(T * .8 + l.p) * .07, l.c);
}
function pool() { const y = px(70); if (OBJ.has('roseaux')) { for (let i = 0; i < 9; i++) { const x = px(552.5 + i * 3.1); i % 3 === 2 ? OBJ.put('nenuphar', x, y + 6 + Math.sin(G.T * 1.4 + i) * 2) : OBJ.put(i % 3 ? 'monstera' : 'roseaux', x, y + 4, { flip: i % 2 === 1 }); } OBJ.curve('branche', px(552), px(61), px(558), px(64), px(566), px(66) + 6, { e: 26 }); G.glowAt(B.T.cold, px(563) + 100, px(62), .8); return; } for (let i = 0; i < 9; i++) { const x = px(552.5 + i * 3.1); line([[x, y], [x + Math.sin(G.T + i) * 3, y - 44 - (i * 13) % 26]], '#2f6a3a', 3); leaf(x, y - 40 - (i * 13) % 26, 13, -.6 + i % 3, '#3a8246'); } const x = px(563); curve(px(552), px(61), px(558), px(64), px(566), px(66) + 6, INK, 20); curve(px(552), px(61), px(558), px(64), px(566), px(66) + 6, '#4a3626', 14); G.glowAt(B.T.cold, x + 100, px(62), .8); }
function drowned() { const c0 = Math.max(580, Math.floor(G.camX / TS / 6) * 6 - 6); for (let c = c0; c < Math.min(797, (G.camX + G.W) / TS + 8); c += 6) { const top = c < 650 ? 56 : c < 720 ? 60 : 63; if (G.solidAt(px(c), px(top) + 4)) continue; const y = px(71); if (OBJ.has('poteau_noye')) { OBJ.colY('poteau_noye', px(c) + 6, px(top), y); OBJ.rowX('poutre_noye', px(c), px(c) + 144, px(top) - 3); if (c % 18 === 6) OBJ.put('vitre_cassee', px(c) + 74, y - 10); continue; } R(px(c), px(top), 11, y - px(top), '#0f131c'); R(px(c) + 1, px(top), 3, y - px(top), '#26303e'); R(px(c), px(top), 144, 7, '#141a24'); alpha(.6, () => R(px(c) + 20, y - 34 - h(c) * 14, 110, 2, '#3a4a50')); if (c % 18 === 0) for (let i = 0; i < 5; i++) R(px(c) + 30 + i * 13, px(top) + 7, 3, 8 + h(c + i) * 26, '#2a3a34'); } }
function bastille() { const y = px(70); if (DECOR.get('n2_bastille_mur')) { const g = ctx.createLinearGradient(px(812), 0, px(830), 0); g.addColorStop(0, 'rgba(235,244,255,0)'); g.addColorStop(1, 'rgba(235,244,255,.9)'); R(px(812), px(56), px(18), px(14), g); return; } for (let r = 58; r < 70; r++) for (let c = 797; c < 830; c++) R(px(c) + 1, px(r) + 1, 22, 22, h(r * 7 + c) > .9 ? '#8a98a4' : '#a8b4bc'); alpha(.45, () => R(px(796), px(56), px(34), px(14), '#0e1622'));
  for (let i = 0; i < 4; i++) { const x = px(800 + i * 6), c = [['#c03a2a', '#e8c040', '#23304a'], ['#2f5a7a', '#e8dcc4', '#a8322e'], ['#5a7a3a', '#c8a040', '#6a3a2a'], ['#8a4a5a', '#e8dcc4', '#2f5a7a']][i]; R(x, y - 150, 92, 70, INK); R(x + 2, y - 148, 88, 66, c[1]); poly([[x + 2, y - 82], [x + 2, y - 104], [x + 30, y - 128], [x + 56, y - 100], [x + 90, y - 116], [x + 90, y - 82]], c[0]); for (let j = 0; j < 5; j++) R(x + 12 + j * 15, y - 104 + (j * 5) % 9, 7, 20, c[2]); }
  const g = ctx.createLinearGradient(px(812), 0, px(830), 0); g.addColorStop(0, 'rgba(235,244,255,0)'); g.addColorStop(1, 'rgba(235,244,255,.9)'); R(px(812), px(56), px(18), px(14), g); }
function back() {
  if (!on()) return; ctx.save();
  if (see(4, 14, 98, 30)) fair(); if (see(98, 25, 114, 30)) infirmary(); if (see(114, 20, 212, 62)) slope(); stairs(); if (see(318, 28, 418, 40)) mattressTunnel(); if (see(418, 16, 460, 40)) valveRoom(); if (see(474, 20, 552, 72)) garden(); if (see(552, 58, 580, 70)) pool(); if (see(580, 56, 797, 82)) drowned(); if (see(796, 56, 830, 70)) bastille();
  ctx.restore();
}

/* ---------- ce qui flotte, et les gens ---------- */
function mat(m) { const sink = m.st !== 'ok'; if (img(sink || m.k > .55 ? 'mat1' : 'mat0', m.x - 2, m.y)) return; alpha(m.st === 'gone' ? .5 : 1, () => { R(m.x - 2, m.y, 96, 15, INK); R(m.x, m.y + 1, 92, 12, '#cfc4ac'); for (let i = 0; i < 9; i++) R(m.x + 3 + i * 10, m.y + 1, 4, 12, '#6a86a8'); R(m.x, m.y + 1, 92, 2, '#efe6d0'); }); }
function boat(s) { const x = s.x, y = s.y, lit = s.lamp > 0; if (!img(lit ? 'skiff' : 'skiff_dark', x + 60, y + 8)) { poly([[x - 8, y - 6], [x + 120, y - 6], [x + 106, y + 18], [x + 6, y + 18]], INK); poly([[x - 5, y - 4], [x + 117, y - 4], [x + 104, y + 16], [x + 8, y + 16]], '#35633f'); R(x, y - 4, 112, 3, '#5c8a60'); R(x + 102, y - 40, 3, 36, INK); R(x + 97, y - 40, 13, 16, INK); R(x + 99, y - 38, 9, 12, lit ? '#ffe08a' : '#3a3440'); } if (lit) G.glowAt(B.T.warm, x + 124, y - 20, .9); }
function person(x, y, coat, low, seed = 0) { if (low) { R(x - 22, y - 12, 44, 12, INK); R(x - 20, y - 10, 30, 9, coat); R(x + 11, y - 10, 9, 8, '#c89a78'); return; } const b = Math.sin(G.T * 1.4 + seed) > .4 ? 1 : 0; R(x - 11, y - 32 + b, 22, 32 - b, INK); R(x - 9, y - 30 + b, 18, 24, coat); R(x - 9, y - 9, 22, 8, '#3a3440'); R(x - 6, y - 46 + b, 13, 15, INK); R(x - 5, y - 45 + b, 11, 12, '#c89a78'); R(x - 6, y - 47 + b, 13, 5, ['#4a3a30', '#8a8480', '#2a2430'][seed % 3]); }
function people() {
  const S = N2.s;
  for (const f of S.folk) { if (!G.onView(f.x, f.y - 30, 60)) continue; const low = S.scare > 0;
    if (f.spr === 'marchetti') { if (img(f.turn ? 'marchetti1' : 'marchetti0', f.x, f.y)) continue; const x = f.x, y = f.y; R(x - 52, y - 40, 4, 40, INK); R(x + 48, y - 34, 4, 34, INK); R(x - 50, y - 24, 100, 9, '#8a929c'); R(x - 48, y - 36, 96, 13, '#d8dcd4'); R(x - 24, y - 38, 70, 14, '#7a8a9a'); R(x - 46, y - 48, 16, 14, INK); R(x - 45, y - 47, 14, 12, '#d8a888'); R(x - 40 + (f.turn ? 4 : 0), y - 43, 2, 2, INK); R(x - 10, y - 42, 12, 7, '#f0ece0'); R(x + 8, y - 42, 12, 7, '#f0ece0'); continue; }
    if (f.spr === 'seller') { const X = f.x + Math.sin(G.T * .5) * 20; if (!img('seller' + (Math.floor(G.T * .7) % 3 === 2 ? 1 : 0), X, f.y, Math.cos(G.T * .5) < 0)) { R(X - 9, f.y - 70, 18, 70, INK); R(X - 7, f.y - 54, 14, 26, '#6a4a3a'); R(X - 7, f.y - 28, 14, 27, '#2a2a3a'); R(X - 6, f.y - 69, 12, 14, '#c89a78'); R(X + 6, f.y - 48, 9, 12, '#e8dcc4'); } continue; }
    const q = ANIM2.folk(f, low); if (!low && !(q && /_(duck|low)$/.test(q.n))) OBJ.put(Math.round(f.x / 24) % 2 ? 'caisse' : 'caisse_b', f.x + (q && q.flip ? 9 : -9), f.y + 1, { s: .78 }); if (q ? img(q.n, f.x, f.y, q.flip) : img(f.spr + (low ? '_low' : ''), f.x, f.y)) continue; person(f.x, f.y, { wet_a: '#5a6a7a', wet_b: '#7a5a4a', wet_c: '#4a6a5a', wet_d: '#6a4a5e' }[f.spr], low, Math.round(f.x / 24)); }
  const a = S.awa, T = G.T; if (!G.onView(a.x, px(68), 160)) return;
  const bag = (x, y) => { R(x - 7, y - 8, 14, 16, INK); R(x - 6, y - 7, 12, 14, '#e8762a'); R(x - 6, y - 7, 12, 3, '#ffa050'); }, y = px(71);
  if (a.st === 'sit' || a.st === 'wait') { if (!img(anim('awa_sit', 2, 1.4), a.x, a.y + 6)) { R(a.x - 9, a.y - 34, 18, 32, INK); R(a.x - 7, a.y - 32, 14, 28, '#22242e'); R(a.x - 7, a.y - 4, 16, 6, '#22242e'); R(a.x + 5, a.y, 5, 20, '#22242e'); R(a.x - 6, a.y - 48, 13, 15, INK); R(a.x - 5, a.y - 46, 11, 12, '#7a4a30'); R(a.x - 6, a.y - 49, 13, 5, '#141016'); bag(a.x - 14, a.y - 18); } }
  else if (a.st === 'end') { const X = Math.max(px(811.5), a.x); a.x = X; if (typeof MAL !== 'undefined' && MAL.flacon(X, px(70))) return; const z = G.scene && G.scene.id === 'finale' ? Math.min(1, G.scene.t / .6) : 0; if (z) for (let i = 0; i < 3; i++) { const mx = X + 20 + i * 13, my = px(70) - 50 + (1 - z) * 20 + (i % 2) * 4; alpha(z, () => { R(mx - 6, my - 7, 13, 14, INK); R(mx - 5, my - 6, 11, 9, '#5a6250'); R(mx - 4, my - 4, 4, 4, '#ffd98a'); R(mx + 1, my - 4, 4, 4, '#ffd98a'); R(mx - 2, my + 3, 5, 5, INK); R(mx - 1, my + 4, 3, 3, '#8a929c'); }); } if (!img(anim('awa_i', 2, 1.6), X, px(70))) { R(X - 8, px(70) - 74, 16, 74, INK); R(X - 6, px(70) - 58, 12, 57, '#22242e'); R(X - 5, px(70) - 72, 11, 13, '#7a4a30'); bag(X - 11, px(70) - 44); } }
  else if (a.st !== 'dive') { if (!img(anim('awa_swim', 4, 8), a.x, y)) { const b = Math.sin(T * 4) * 3; R(a.x - 8, y - 14 + b, 14, 14, INK); R(a.x - 6, y - 12 + b, 11, 11, '#7a4a30'); R(a.x - 7, y - 15 + b, 13, 5, '#141016'); R(a.x - 24, y - 4 + b, 18, 6, '#22242e'); bag(a.x - 28, y - 6 + b); } line([[a.x - 26, y - 4], [a.x - 54, y + 2], [S.raft.left + S.raft.w, S.raft.y + 4]], '#c8b48a', 2); }
  else img(a.t % 3 < .4 ? 'awa_dive0' : 'awa_dive1', a.x, y + Math.min(40, (a.t % 3) * 60));
}
/* le câble du plafond, au-dessus du radeau ; il plie là où Vincent le tient */
function cable(r) {
  const P = G.P, big = N2.s.big, y = px(71) - 128, held = r.st === 'go' && big && big.gone && P.on && P.on.raft;
  for (let c = 600; c < 796; c += 14) { const a = px(c), b = px(Math.min(796, c + 14)); if (b < G.camX - 20 || a > G.camX + G.W + 20) continue; const top = c < 650 ? 56 : c < 720 ? 60 : 63, fil = OBJ.has('cable'); if (!fil) R(a - 1, px(top), 2, y - px(top), '#26303e'); else OBJ.along('cable', [[a, px(top)], [a, y]]);
    if (held && P.x > a && P.x < b) { const hy = r.y - (ANIM2.haulY() || (r.arm > 0 ? 88 : 98)); if (fil) { OBJ.curve('cable', a, y, (a + P.x) / 2, y + 8, P.x, hy, { n: 6 }); OBJ.curve('cable', P.x, hy, (b + P.x) / 2, y + 8, b, y, { n: 6 }); } else for (const [w, col] of [[4, INK], [2, '#8a7a5a']]) { curve(a, y, (a + P.x) / 2, y + 8, P.x, hy, col, w); curve(P.x, hy, (b + P.x) / 2, y + 8, b, y, col, w); } }
    else if (fil) OBJ.curve('cable', a, y, (a + b) / 2, y + 16, b, y); else for (const [w, col] of [[4, INK], [2, '#8a7a5a']]) curve(a, y, (a + b) / 2, y + 16, b, y, col, w); }
  if (held && (r.hauls || 0) < 4) OBJ.mid('ui_fleche', P.x, r.y - 134 + Math.sin(G.T * 9) * 4, { rot: -Math.PI / 2 }) || G.text('▲', P.x, r.y - 124 + Math.sin(G.T * 9) * 4, 16, '#ffd860', 'center');
}
function raftShape(r) {
  if (!G.onView(r.x, r.y, 200)) return; ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.tilt || 0);
  if (!img('raft', 0, 0)) { for (let i = 0; i < 7; i++) { R(-104 + i * 30, 8, 27, 20, INK); R(-102 + i * 30, 9, 23, 17, i % 2 ? '#8a3a2a' : '#35566a'); R(-102 + i * 30, 12, 23, 3, '#ffffff33'); } for (const X of [-106, 1]) { R(X, 0, 105, 12, INK); R(X + 2, 1, 101, 8, '#4a6a5c'); R(X + 2, 1, 101, 2, '#8ab0a0'); R(X + 30, 2, 26, 6, '#22343a'); } }
  const c = N2.s.colas; if (c.on || r.st === 'go') { const X = 62; if (!img(ANIM2.colas(c) || (c.grab ? 'colas_grab' : c.hurt ? 'colas_hurt' : anim('colas_raft', 2, 2)), X, 0)) { R(X - 10, -36, 20, 36, INK); R(X - 8, -34, 16, 24, '#3f6a4a'); R(X - 8, -10, 20, 9, '#3a3440'); R(X - 6, -50, 13, 15, INK); R(X - 5, -48, 11, 12, '#d8a888'); R(X - 6, -51, 13, 5, '#c0502a'); if (c.hurt) R(X + 6, -30, 6, 16, '#1a1a1e'); if (c.grab) { R(X + 6, -30, 38, 6, '#3f6a4a'); } } }
  ctx.restore();
}
function mid() {
  if (!on()) return; ctx.save(); const S = N2.s;
  for (const l of S.lamps) if (l.st !== 'out' && G.onView(l.x, l.y, 160)) { if (l.st === 'up') { let y = l.y; while (!G.solidAt(l.x, y) && y > l.y - 200) y -= 24; OBJ.along('cable', [[l.x, y], [l.x, l.y - 8]]) || R(l.x - 1, y, 2, l.y - y, INK); } if (OBJ.mid('lampe_plong', l.x, l.y)) { G.glowAt(B.T.warm, l.x, l.y + 4, l.st === 'up' ? .8 : 1); continue; } R(l.x - 10, l.y - 9, 20, 7, INK); R(l.x - 8, l.y - 8, 16, 5, '#5a6a6a'); R(l.x - 5, l.y - 3, 10, 7, INK); R(l.x - 4, l.y - 2, 8, 5, '#ffe9a0'); G.glowAt(B.T.warm, l.x, l.y + 4, l.st === 'up' ? .8 : 1); }
  people();
  for (const m of S.mats) if (G.onView(m.x + 46, m.y, 80)) mat(m);
  if (S.skiff && G.onView(S.skiff.x + 56, S.skiff.y, 100)) boat(S.skiff);
  cable(S.raft); raftShape(S.raft); ctx.restore();
}

/* ---------- l'eau, par-dessus ---------- */
function fish(x, y, len, face, a = 1, eye = true) { const T = G.T; alpha(a, () => { ctx.fillStyle = '#04070b'; ctx.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, w = Math.sin(Math.min(1, u * 1.7) * 1.57) * (1 - u * .8) * len * .15; ctx.lineTo(x + face * (len * .5 - u * len), y - w + Math.sin(T * 5 - u * 5) * u * 7); } for (let i = 14; i >= 0; i--) { const u = i / 14, w = Math.sin(Math.min(1, u * 1.7) * 1.57) * (1 - u * .8) * len * .13; ctx.lineTo(x + face * (len * .5 - u * len), y + w + Math.sin(T * 5 - u * 5) * u * 7); } ctx.fill(); if (eye) R(x + face * len * .38, y - 5, 4, 4, '#dfe8ea'); }); }
function barbs(x, y) { if (img(anim('eel_barbs', 2, 5), x, y)) return; for (const s of [-1, 1]) { curve(x + s * 9, y + 4, x + s * (16 + Math.sin(G.T * 7 + s) * 6), y - 26, x + s * (28 + Math.sin(G.T * 5 + s) * 8), y - 44, INK, 6); curve(x + s * 9, y + 4, x + s * (16 + Math.sin(G.T * 7 + s) * 6), y - 26, x + s * (28 + Math.sin(G.T * 5 + s) * 8), y - 44, '#e8dcc8', 3); } }
function maw(x, y, k, open, flash) {                      // la gueule dressée hors de l'eau
  const H = 118 * k; ctx.save(); ctx.beginPath(); ctx.rect(x - 120, y - 220, 240, 224); ctx.clip();
  poly([[x - 44, y + 6], [x - 48, y - H * .5], [x - 40, y - H * .86], [x - 22, y - H], [x + 22, y - H], [x + 40, y - H * .86], [x + 48, y - H * .5], [x + 44, y + 6]], INK);
  poly([[x - 41, y + 6], [x - 45, y - H * .5], [x - 37, y - H * .84], [x - 20, y - H + 3], [x + 20, y - H + 3], [x + 37, y - H * .84], [x + 45, y - H * .5], [x + 41, y + 6]], flash ? '#8a4a50' : '#1c232c');
  poly([[x - 20, y + 6], [x - 24, y - H * .45], [x + 24, y - H * .45], [x + 20, y + 6]], '#8f8a80');
  const o = open ? 1 : .35; ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y - H * .72, 36, 27 * o + 3, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#b8606a'; ctx.beginPath(); ctx.ellipse(x, y - H * .72, 32, 24 * o + 1, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#4a1a24'; ctx.beginPath(); ctx.ellipse(x, y - H * .7, 21, 14 * o, 0, 0, 7); ctx.fill();
  for (const s of [-1, 1]) { R(x + s * 40 - 3, y - H * .93, 6, 6, '#eef4f4'); curve(x + s * 34, y - H * .6, x + s * 70, y - H * .8, x + s * (84 + Math.sin(G.T * 6 + s) * 6), y - H * .35, INK, 6); curve(x + s * 34, y - H * .6, x + s * 70, y - H * .8, x + s * (84 + Math.sin(G.T * 6 + s) * 6), y - H * .35, '#d8ccb8', 3); }
  ctx.restore();
}
function water() {
  const T = G.T, S = N2.s;
  for (const [c0, c1, row] of LEVEL.water) { const x0 = Math.max(px(c0), G.camX - 10), x1 = Math.min(px(c1), G.camX + G.W + 10), y = px(row) + 2; if (x1 <= x0 || y > G.camY + G.H || y < G.camY - 300) continue; let bot = row; while (!G.solidAt(px(c0) + 30, px(bot) + 4) && bot < 99) bot++;
    const g = ctx.createLinearGradient(0, y, 0, px(bot)); g.addColorStop(0, 'rgba(24,74,92,.62)'); g.addColorStop(.35, 'rgba(8,34,48,.86)'); g.addColorStop(1, 'rgba(3,10,16,.97)'); R(x0, y, x1 - x0, px(bot) - y, g);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y, x1 - x0, px(bot) - y); ctx.clip();
    for (const f of S.flares) if (f.water && f.x > px(c0) && f.x < px(c1)) { alpha(Math.min(1, f.t), () => { G.glowAt(B.T.red, f.x, f.y, 1); G.glowAt(B.T.red, f.x, f.y + 30, 1); }); img(anim('flare', 2, 10), f.x, f.y) || R(f.x - 3, f.y - 7, 6, 12, '#ffd0c0'); }
    for (const l of S.lamps) if (l.st === 'lit' && l.x > px(c0) && l.x < px(c1)) alpha(Math.min(1, l.t), () => { G.glowAt(B.T.warm, l.x, l.y, 1); G.glowAt(B.T.warm, l.x - 40, l.y + 20, .8); G.glowAt(B.T.warm, l.x + 40, l.y + 20, .8); R(l.x - 4, l.y - 2, 8, 6, '#fff4c8'); });
    for (const e of S.eels) if (e.x0 === px(c0)) { if (e.st === 'sleep') { const m = (e.x0 + e.x1) / 2, w = (e.x1 - e.x0) / 2 - 70; if (w > 60 && !e.shy) { const u = T * .32 + e.x0; img(anim('eel', 4, 5), m + Math.sin(u) * w, y + 118, Math.cos(u) < 0) || fish(m + Math.sin(u) * w, y + 118, 170, Math.cos(u) > 0 ? 1 : -1, .85); } } else if (e.st === 'rings' || e.st === 'barbs') img(anim('eel', 4, 9), e.tx, y + 86, Math.sin(T) < 0) || fish(e.tx, y + 80, 170, Math.sin(T) > 0 ? 1 : -1, 1); else if (e.st === 'flee' && e.t < .6) { const X = e.tx + e.fled * (.6 - e.t) * 620; img(anim('eel', 4, 16), X, y + 70 + (.6 - e.t) * 60, e.fled < 0) || fish(X, y + 80, 170, e.fled, 1); } }
    // la scène : il passe sous le radeau, de l'avant vers l'arrière, puis la gueule monte
    if (G.scene && G.scene.id === 'silure' && c0 === 580) { const t = G.scene.t, X = S.raft.x + 430 - t * 270; img(anim('eel', 4, 5), X, y + 84, true) || fish(X, y + 84, 230, -1, 1); if (t < 3.4) alpha(.5, () => { G.glowAt(B.T.warm, S.raft.x, y + 60, 1); G.glowAt(B.T.warm, S.raft.x, y + 100, .8); }); }
    if (S.big && !S.big.gone && (S.big.st === 'pass' || S.big.st === 'gone') && c0 === 580) { const n = S.big.st === 'gone' ? 'eel_hurt' : anim('eel', 4, 6); img(n, S.big.x, S.big.st === 'gone' ? S.big.y + 30 : y + 78, S.big.side < 0) || fish(S.big.x, y + 78, 230, S.big.side || 1, 1); }
    ctx.restore();
    if (OBJ.n('eau')) { const f = OBJ.frame('eau', 9); for (let x = Math.floor(x0 / 72) * 72; x < x1; x += 72) OBJ.rowX(f, Math.max(x, x0), Math.min(x + 72, x1), y - 3); }
    else for (let x = Math.floor(x0 / 22) * 22; x < x1; x += 22) { const o = Math.sin(T * 2 + x * .05) * 2; R(Math.max(x0, x), y + o, 13, 2, '#7ac0cc'); R(Math.max(x0, x + 8), y + 5 + o, 7, 1, '#3f8494'); } }
  for (const [c0, c1, row, d] of LEVEL.shallow) if (see(c0, row - 3, c1, row + 1)) { alpha(.55, () => R(px(c0), px(row) - d, px(c1 - c0), d, '#2a7284')); if (OBJ.n('eau')) alpha(.6, () => OBJ.rowX(OBJ.frame('eau', 7), px(c0), px(c1), px(row) - d - 2)); else for (let x = px(c0); x < px(c1) - 12; x += 24) R(x, px(row) - d + Math.sin(T * 2 + x) * 1.5, 14, 2, '#8accd4'); }
  for (const r of S.rings) alpha(1 - r.t / 1.3, () => { if (OBJ.mid('aig_onde', r.x, r.y + 3, { s: r.r * 2 / 41 })) return; ctx.strokeStyle = '#d8f2f4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(r.x, r.y + 3, r.r, r.r * .24, 0, 0, 7); ctx.stroke(); });
  for (const e of S.eels) if (e.st === 'flee') { if (e.t > .5) { const k = Math.min(1, (1.15 - e.t) * 8) * Math.min(1, (e.t - .5) * 6); G.glowAt(B.T.warm, e.tx, e.y - 60 * k, 1); img('eel_dz' + Math.floor(T * 12) % 2, e.tx, e.y + 2 + (1 - k) * 90, e.fled > 0) || maw(e.tx, e.y + 4, k, false); } } else if (e.st === 'barbs') barbs(e.tx, e.y + 2); else if (e.st === 'bite') { const k = Math.sin(Math.min(1, (.6 - e.t) / .5) * Math.PI), q = ANIM2.bite(e); (q && img(q.n, e.tx, e.y + q.dy, G.scene ? !q.flip : q.flip)) || img(k > .7 ? 'eel_up2' : k > .35 ? 'eel_up1' : 'eel_up0', e.tx, e.y) || maw(e.tx, e.y + 4, k * .95, k > .4); }
  for (const f of S.flares) if (!f.water) { img(anim('flare', 2, 10), f.x, f.y) || R(f.x - 5, f.y - 4, 10, 5, '#ffd0c0'); G.glowAt(B.T.red, f.x, f.y - 6, Math.min(1, f.t)); }
  const M = LEVEL.pages && G.state === 'play' && G.P;
}
function front() { if (!on()) return; ctx.save(); rise(); water(); ctx.restore(); }

/* ---------- ennemis ---------- */
function rise() { const c = G.scene; if (!c || c.id !== 'silure' || c.t < 3.25) return; const r = N2.s.raft, k = Math.min(1, (c.t - 3.25) * 3.2); img(ANIM2.rise(k) || (k > .8 ? 'eel_up2' : k > .4 ? 'eel_up1' : 'eel_up0'), r.x - 168, px(71) + 2, false, false) || maw(r.x - 168, px(71) + 4, k, true, false); }
function enemy(e) {
  const T = G.T, x = e.x, y = e.y, f = e.face < 0, lit = e.flash > 0 && e.type !== 'eel';
  if (e.dead && e.die > 1.2 || !G.onView(x, y - 40, 200)) return; const S = N2.s;
  if (e.type === 'fry') { if (e.st !== 'leap' && !e.dead) return; const a = Math.atan2(e.vy || 0, Math.abs(e.vx) || 1); if (e.dead) { if (e.plouf) return; const w = LEVEL.water.find(([p, q]) => x >= px(p) && x <= px(q)); if (w && y > px(w[2]) + 6 && e.die > .1) { e.plouf = true; G.burst(x, px(w[2]), 12, '#8ac4cc', 130); return; } } if (img(e.dead ? 'fry1' : e.vy < -140 ? 'fry0' : e.vy < 140 ? 'fry1' : 'fry2', x, y, f, lit, e.dead ? Math.min(3.1, e.die * 7) * (f ? -1 : 1) : 0)) return; ctx.save(); ctx.translate(x, y); ctx.scale(f ? -1 : 1, 1); ctx.rotate(a); poly([[-26, -3], [-6, -10], [14, -9], [22, 0], [14, 8], [-6, 7], [-26, 5], [-34, 12], [-32, -10]], INK); poly([[-24, -1], [-6, -8], [13, -7], [19, 0], [13, 5], [-6, 5], [-24, 3]], lit ? '#fff' : '#26313c'); R(9, -5, 3, 3, '#eef4f4'); curve(16, 3, 26, 6, 30, -4, '#c8bca8', 2); ctx.restore(); return; }
  if (e.type === 'diver') {
    const d = e.dead && ANIM2.diver(e, 'diver_hurt'); if (e.dead) alpha(d ? e.die < .62 ? 1 : 0 : Math.max(0, 1 - e.die), () => { img(d || 'diver_hurt', x, y, f) || 0; }); if (e.st === 'under') return;
    let name = e.st === 'stun' ? 'diver_hurt' : e.st === 'aim' ? 'diver_aim' : e.recoil > 0 ? 'diver_shot' : e.st === 'rise' ? 'diver_up' : e.moving ? anim('diver', 4, 4) : 'diver0'; if (!e.dead) name = ANIM2.diver(e, name) || name; else return; e.frame = name;
    if (!img(name, x, name === 'diver_up' ? (y > px(38) + 4 ? px(39) + 2 : y + 8) : y, f, false)) { ctx.save(); ctx.translate(x, y); ctx.scale(f ? -1 : 1, 1); const s = e.moving ? Math.sin(T * 8) * 6 : 0, o = e.st === 'stun' ? 5 : 0; ctx.rotate(e.st === 'stun' ? .12 : 0); for (const k of [-1, 1]) { R(-7 + k * 10 + s * k, -34, 15, 34, INK); R(-5 + k * 10 + s * k, -32, 11, 24, '#4a5a48'); R(-8 + k * 10 + s * k, -9, 19, 9, '#5a5e66'); } R(-24, -78, 48, 48, INK); R(-22, -76, 44, 44, '#5c6a50'); R(-22, -76, 12, 44, '#6e7c5e'); R(-14, -48, 28, 4, '#3a4436'); R(-31, -74, 10, 30, INK); R(-29, -72, 7, 26, '#8a929c'); R(12, -64, 10, 10, '#f0f0ea'); R(-19, -108, 40, 34, INK); R(-17, -106, 36, 30, '#b87a3a'); R(-17, -106, 36, 6, '#e0a860'); R(2, -98, 15, 15, INK); R(4, -96, 11, 11, e.st === 'aim' ? '#ffe08a' : '#8ad0d8'); R(-14, -97, 8, 8, '#5a3a1c'); curve(-20, -92, -44, -96 + o, -30, -60, '#1a1a1e', 6); curve(-20, -92, -44, -96, -30, -60, e.st === 'stun' ? '#ff8a5a' : '#5a4a3a', 3); if (e.st !== 'stun') { R(6, -64, 44, 9, INK); R(8, -62, 40, 5, '#8a929c'); R(48, -61, 10, 3, '#e8f0f4'); } if (lit) { ctx.globalAlpha = .35; R(-22, -106, 44, 100, '#fff'); } ctx.restore(); }
    if (e.st === 'aim') (OBJ.mid('ui_alerte', x, y - 132) || G.text('!', x, y - 122, 16, '#ff6a50', 'center')); if (e.st === 'stun') (OBJ.mid('ui_fleche_bas', x, y - 122 + Math.sin(T * 8) * 3 - 8) || G.text('▼', x, y - 122 + Math.sin(T * 8) * 3, 16, '#ffd860', 'center')); return; }
  if (e.type === 'eel') { const s = e.home || px(71); if (e.gone) return;
    if (e.st === 'barbs') barbs(x, s + 2);
    else if (e.st === 'lunge' || e.st === 'dazzle' || e.st === 'grab' || e.st === 'lit') { const k = e.st === 'lunge' ? Math.min(1, (1.5 - e.s) * 6) * Math.min(1, e.s * 4) : 1, n = e.st === 'grab' ? 'eel_bite' : k > .7 ? 'eel_up2' : k > .35 ? 'eel_up1' : 'eel_up0'; const q = ANIM2.eel(e); e.frame = q ? q.n : n; ctx.save(); if (e.st === 'dazzle') ctx.translate(Math.sin(T * 40) * 2, 0); if (q) { img(q.n, x + q.dx, s + 2 + q.dy, q.flip, false); if (e.flash > 0) alpha(.3, () => img(q.n, x + q.dx, s + 2 + q.dy, q.flip, true)); } else (e.st === 'grab' ? img(n, x + 96, s - 16, true, lit) : img(n, x, s + 2, false, lit)) || maw(x, s + 4, Math.max(.2, k), e.st !== 'grab', lit); if (e.flash > 0 && !q) alpha(.3, () => e.st === 'grab' ? img(n, x + 96, s - 16, true, true) : img(n, x, s + 2, false, true)); ctx.restore();
      if (e.st === 'dazzle') (OBJ.mid('ui_fleche_bas', x, s - 158 + Math.sin(T * 8) * 3 - 8) || G.text('▼', x, s - 158 + Math.sin(T * 8) * 3, 16, '#ffd860', 'center')); if (e.st === 'grab') { const u = e.soft; G.text(u ? '▼' : '·', x - 10, s - 134, 16, u ? '#ffd860' : '#8a8494', 'center'); for (let i = 0; i < 5; i++) { R(x - 36 + i * 12, s - 128, 9, 5, INK); R(x - 35 + i * 12, s - 127, 7, 3, i < e.hits ? '#ffd860' : '#4a4450'); } } }
    else if (e.st === 'gone') return; }
}
/* les trous de lumière dans le noir, et ses yeux */
function holes(hole) { if (!on()) return; const S = N2.s; for (const f of S.flares) hole(f.x, f.y, 150, Math.min(1, f.t)); for (const l of S.lamps) if (l.st === 'lit' || l.st === 'up' || l.st === 'fall') hole(l.x, l.y, l.st === 'lit' ? 170 : 70, .8); if (S.awa.st === 'up') hole(S.awa.x, px(70), 60, .6); }
function eyes(g) { const b = on() && N2.s.big; if (!b || b.gone || !['lunge', 'lit', 'barbs', 'dazzle'].includes(b.st)) return; if (b.st === 'barbs') return; const o = ANIM2.eye(b); if (o) { R(o.x - 3, o.y - 3, 6, 6, '#eef8f8'); g(o.x, o.y); return; } const y = px(71) - 58; for (const s of [-1, 1]) R(b.x + s * 42 - 3, y, 6, 5, '#eef8f8'); g(b.x, y); }
/* le mètre qui se déplie pendant la mesure */
function page(p) {
  return false;                                          // les flacons sont dessinés par anim.js
  if (!on()) return false; if (p.got || !G.onView(p.x, p.y, 60)) return true; const x = p.x, y = p.y + 20, T = G.T, k = Math.min(1, p.m || 0);
  if (k > 0) { for (let i = 0; i < 7 * k + 1; i++) { R(x - 4, y - 8 - i * 9, 8, 9, INK); R(x - 3, y - 8 - i * 9, 6, 8, i % 2 ? '#ffd860' : '#e8b840'); R(x - 3, y - 5 - i * 9, 3, 1, INK); } R(x - 16, y - 84, 32, 6, INK); R(x - 15, y - 83, 30 * k, 4, '#ffd860'); return true; }
  const b = Math.sin(T * 3 + x) * 2; for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(x - 12 + i * 7, y - 18 + b); ctx.rotate(i % 2 ? .5 : -.5); R(-3, -11, 6, 22, INK); R(-2, -10, 4, 20, '#ffd860'); for (let j = 0; j < 4; j++) R(-2, -8 + j * 5, 2, 1, INK); ctx.restore(); } G.glowAt(B.T.warm, x, y - 18, .35 + Math.sin(T * 4) * .08); return true;
}
function harpoon(f) { const a = Math.atan2(f.vy, f.vx); if (img('harpoon', f.x, f.y, false, false, a)) return; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(a); R(-26, -3, 44, 6, INK); R(-25, -2, 40, 3, '#a8b4bc'); poly([[14, -7], [28, 0], [14, 7]], '#e8f0f4'); ctx.restore(); }
return { bind(g) { G = g; ctx = g.ctx; R = g.R; B = g.BG; }, back, mid, front, enemy, holes, eyes, page, harpoon };
})();
