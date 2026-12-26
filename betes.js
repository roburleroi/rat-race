/* Les ennemis propres à chaque niveau (fiche « La Morsure », section 6) et les têtes des gardes.
   Tout danger se voit venir : une ombre, un geste, un reflet. Dessins provisoires : un sprite de l'atlas qui porte le bon nom les remplace. */
'use strict';
{
  const K = N3.kit, { px, rnd, clamp, INK, R } = K;
  const see = (e, up = 50) => G().onView(e.x, e.y - 30, -6) && !G().P.dead && G().los(e.x, e.y - up, G().P.x, G().P.y - 40);
  const G = () => K.G, warn = (e, y = 98) => G().text('!', e.x, e.y - y, 16, '#ff6a50', 'center');
  const shadow = (e, w) => { if (!e.dead) R(e.x - w / 2, e.y - 1, w, 3, '#00000066'); };
  const lit = e => e.flash > 0 || (e.dead && e.die < .08), fall = e => e.dead ? Math.min(1.5, e.die * 4) * (e.vx > 0 ? 1 : -1) : 0;
  const near = dy => Math.abs(dy) < 60;
  /* une image livrée, si elle existe : nom, nom0, nom_r0… tournée à droite */
  const many = {}, art = (names, e, o = {}) => {
    const D = names[names.length - 1].replace(/0$/, '') + '_die'; if (e.dead && ATLAS[D + '0']) { if (!many[D]) { let i = 1; while (ATLAS[D + i]) i++; many[D] = i; } return K.blit(D + Math.min(many[D] - 1, Math.floor(e.die * 11)), e.x, e.y, { flip: e.face < 0, flash: lit(e) }); } for (const n of names) if (ATLAS[n]) return K.blit(n, e.x, e.y, { flip: e.face < 0, flash: lit(e), ...o }); return false; };
  const step = (e, v, n = 6) => Math.floor(e.t * v) % n;

  /* ---------- recolorations ---------- */
  const DYES = {
    voleur: [['gray', '#7a6a58', 1.9]], lanceur: [['gray', '#6a7078', 1.8]], male: [['gray', '#9a9aa4', 2.1]], vision: [],
    enrage_h: [['skin', '#a8b09a', 1.25], ['brown', '#d8d4c4', 2.4], ['green', '#3c3a44', 2]], enrage_f: [['skin', '#a8b09a', 1.25], ['red', '#8c8c9c', 2.2], ['green', '#4a3a3a', 2]],
    patineur: [['skin', '#a8b09a', 1.25], ['green', '#d8762a', 2]], ragondin: [['pink', '#a87850', 1.4], ['all', '#7a5636', 2.2]],
    mirador: [['green', '#e6e8ee', 2]],
  };
  const dyed = k => [k, DYES[k]];

  /* ========== niveau 1 ========== */
  /* le Voleur : il ne mord pas, il arrache et il file ; touché avant de sortir, il rend tout */
  N3.add('voleur', {
    k: { hp: 1, w: 42, h: 42, blood: '#b4303a', body: true, touch: 1 },
    ai(e, dt, dx, dy) {
      const P = G().P, ad = Math.abs(dx), dir = Math.sign(dx) || 1;
      if (e.st === 'flee') { e.face = e.run; e.vx = e.run * 270; if (G().solidAt(e.x + e.run * 28, e.y - 20)) { if (G().solidAt(e.x + e.run * 28, e.y - 110)) e.run = -e.run; else if (e.ground) { e.vy = -470; e.leap = true; } } if ((e.s <= 0 || !G().onView(e.x, e.y, 60)) && !e.inArena) { e.dead = true; e.die = 9; } else if (e.s <= 0) e.st = 'go'; return; }
      e.face = dir; if (e.ground) e.vx = near(dy) || ad > 60 ? dir * 205 : 0;
      if (e.ground && e.cd <= 0 && ad < 150 && ad > 50 && Math.abs(dy) < 80) { e.vy = -300; e.vx = dir * 300; e.leap = true; e.cd = 1.2; }
      if (e.ground && G().solidAt(e.x + dir * 28, e.y - 20) && ad < 400) { e.vy = -500; e.leap = true; e.vx = dir * 160; }
    },
    hit(e) {
      const P = G().P; if (e.st === 'flee') return; P.inv = .6;
      if (P.bombs > 1) { P.bombs = Math.max(0, P.bombs - 3); e.loot = true; } else { P.hp = Math.max(1, P.hp - 8); e.drop = 'heart'; }
      e.st = 'flee'; e.s = 2.6; e.run = -Math.sign(P.x - e.x) || 1; G().say(P.x, P.y - 100, 'VOLÉ !', 1.1); G().burst(e.x, e.y - 30, 6, '#d8503c', 90);
    },
    draw(e) {
      const air = !e.ground || e.leap, n = e.dead ? 'cousin_hurt' : air ? 'cousin_leap' : 'cousin' + step(e, 15); shadow(e, 40);
      if (!art([air ? 'cousin_voleur_a' : 'cousin_voleur' + step(e, 15), 'cousin_voleur0'], e)) K.blit(n, e.x, e.y, { flip: e.face > 0, flash: lit(e), sx: .78, dye: dyed('voleur'), rot: 0 });
      if (ATLAS.cousin_voleur0) return; const f = e.face, x = e.x + f * 12, y = e.y - 36; for (let i = 0; i < 6; i++) R(x - f * i * 6 - 3, y + Math.sin(e.t * 16 + i) * (1 + i * .6), 7, 5, i % 2 ? '#c8323a' : '#e04a4a'); R(x - 4, y - 2, 9, 8, '#c8323a');
      if (e.st === 'flee') { R(e.x + f * 24 - 6, e.y - 30, 12, 12, INK); R(e.x + f * 24 - 5, e.y - 29, 10, 10, '#c8b48a'); }
    },
  });
  /* le Lanceur : perché, il jette pierres et réveils ; la clé les lui renvoie */
  N3.add('lanceur', {
    k: { hp: 2, w: 46, h: 50, blood: '#b4303a', body: true, touch: .6 },
    ai(e, dt, dx, dy) {
      e.vx = 0; e.face = Math.sign(dx) || 1;
      if (e.st === 'go') { if (e.cd <= 0 && Math.hypot(dx, dy) < 460 && see(e)) { e.st = 'tell'; e.s = .7; } }
      else if (e.s <= 0) { const P = G().P, t = clamp(Math.abs(dx) / 330, .55, 1.05), y0 = e.y - 60; G().enemyShot({ x: e.x + e.face * 16, y: y0, vx: (P.x - e.x - e.face * 16) / t, vy: (P.y - 42 - y0 - 320 * t * t) / t, g: 640, rock: true, clock: Math.random() < .5, r: 8 }); e.st = 'go'; e.cd = 2.2 + Math.random(); }
    },
    head: e => [e.x + e.face * 22, e.y - 44, 13, 11],
    draw(e) {
      const up = e.st === 'tell'; shadow(e, 40);
      if (!art([up ? 'cousin_lanceur_t' + step(e, 6, 3) : 'cousin_lanceur' + step(e, 4, 4), 'cousin_lanceur0'], e)) K.blit(e.dead ? 'cousin_hurt' : up ? 'cousin_up' : 'cousin_sit', e.x, e.y, { flip: e.face > 0, flash: lit(e), dye: dyed('lanceur') });
      if (!e.dead && !ATLAS.cousin_lanceur0) { const f = e.face, hx = e.x + f * (up ? 14 : 17), hy = e.y - (up ? 66 : 57); R(hx - 7, hy, 15, 5, INK); R(hx - 5, hy + 1, 5, 3, '#8ad0c8'); R(hx + 2, hy + 1, 5, 3, '#8ad0c8'); if (up) { const y = e.y - 82 + Math.sin(G().T * 40) * 1.5; R(e.x + f * 20 - 6, y, 12, 11, INK); R(e.x + f * 20 - 5, y + 1, 10, 9, '#c0502a'); R(e.x + f * 20 - 3, y + 3, 6, 5, '#f4f1e6'); } else R(e.x + f * 20 - 4, e.y - 12, 9, 9, '#c0502a'); }
    },
  });
  /* le Gros Mâle : il frappe deux fois le sol, il charge, il s'assomme au mur */
  N3.add('male', {
    k: { hp: 7, w: 84, h: 76, blood: '#b4303a', body: true, touch: 1.4 },
    ai(e, dt, dx, dy) {
      const ad = Math.abs(dx), dir = Math.sign(dx) || 1, A = e.inArena && G().arena;
      if (e.st === 'go') { e.touch = 1; e.face = dir; e.vx = near(dy) && ad > 120 ? dir * 58 : 0; if (e.cd <= 0 && ad < 430 && near(dy) && see(e, 60)) { e.st = 'tell'; e.s = 1; e.n = 0; e.vx = 0; } }
      else if (e.st === 'tell') { e.vx = 0; e.face = dir; if (e.s < .66 && e.n < 1 || e.s < .3 && e.n < 2) { e.n++; G().shake = 4; G().burst(e.x + e.face * 40, e.y - 4, 8, '#8a7c70', 110); } if (e.s <= 0) { e.st = 'charge'; e.s = 1.5; e.go = e.face; } }
      else if (e.st === 'charge') {
        e.touch = 1.5; e.vx = e.go * 345; const wall = G().solidAt(e.x + e.go * 50, e.y - 30) || (A && (e.go > 0 ? e.x > A.x1 - 62 : e.x < A.x0 + 62));
        if (wall) { e.st = 'stun'; e.s = 2.2; e.vx = 0; e.touch = 0; G().shake = 9; G().burst(e.x + e.go * 40, e.y - 40, 22, '#8a7c70', 190); } else if (e.s <= 0 || !G().footing(e.x + e.go * 44, e.y)) { e.st = 'go'; e.cd = 1.4; }
      } else { e.vx = 0; if (e.s <= 0) { e.st = 'go'; e.cd = .8; } }
    },
    head: e => e.st === 'stun' ? [e.x + e.face * 34, e.y - 40, 18, 16] : null,
    draw(e) {
      const st = e.st, n = e.dead ? 'cousin_hurt' : st === 'stun' ? 'cousin_dizzy' : st === 'tell' ? (Math.floor(e.s * 6) % 2 ? 'cousin_up' : 'cousin_sit') : Math.abs(e.vx) > 5 ? 'cousin' + step(e, st === 'charge' ? 16 : 7) : 'cousin_sit'; shadow(e, 84);
      if (!art([st === 'stun' ? 'cousin_male_s' : st === 'charge' ? 'cousin_male_c' + step(e, 14) : 'cousin_male' + step(e, 7), 'cousin_male0'], e)) K.blit(n, e.x, e.y, { flip: e.face > 0, flash: lit(e), sx: 1.45, dye: dyed('male') });
      if (e.dead) return; if (st === 'stun') for (let i = 0; i < 3; i++) { const a = G().T * 5 + i * 2.1; R(e.x + e.face * 34 + Math.cos(a) * 20, e.y - 84 + Math.sin(a) * 5, 4, 4, '#ffd860'); } if (st === 'tell') warn(e, 122);
    },
  });
  /* le Soudeur : une étincelle bleue, puis une langue de feu ; sa bouteille de gaz est dans son dos */
  N3.add('soudeur', {
    k: { hp: 4, w: 34, h: 82, blood: '#c23a3a', body: true, touch: 0 },
    ai(e, dt, dx, dy) {
      const P = G().P, ad = Math.abs(dx), dir = Math.sign(dx) || 1; e.turn = (e.turn || 0) - dt; if (e.st === 'go' && dir !== e.face && e.turn <= 0) { e.face = dir; e.turn = .8; }
      if (e.st === 'go') { e.vx = Math.abs(dy) < 100 && ad > 80 ? e.face * 50 : 0; if (e.cd <= 0 && ad < 135 && near(dy) && dir === e.face) { e.st = 'tell'; e.s = .65; e.vx = 0; } }
      else if (e.st === 'tell') { e.vx = 0; if (e.s <= 0) { e.st = 'fire'; e.s = 1; } }
      else { e.vx = 0; const fx = e.x + e.face * 30; if ((P.x - fx) * e.face > -10 && (P.x - fx) * e.face < 112 && P.y > e.y - 66 && P.y - (P.crouch ? 34 : 70) < e.y - 34) G().hurt(1.1); if (e.s <= 0) { e.st = 'go'; e.cd = 1.6; } }
    },
    armor: (e, fromX) => (fromX - e.x) * e.face < 0 ? 9 : 1,
    killed(e) { if (e.boum) return; e.boum = true; if ((G().P.x - e.x) * e.face < 0) G().boom(e.x, e.y - 40, 70, 6, false); },
    head: e => [e.x + e.face * 4, e.y - 78, 13, 11],
    draw(e) { G().guard(e); const f = e.face, y = e.y; if (e.dead) return; if (!ATLAS.soudeur0) { R(e.x - f * 20 - 6, y - 66, 12, 30, INK); R(e.x - f * 20 - 5, y - 65, 10, 28, '#c03a2c'); R(e.x - f * 20 - 5, y - 60, 10, 3, '#f4f1e6'); R(e.x - f * 20 - 2, y - 70, 4, 5, '#8a94a0'); }
      if (e.st === 'tell') { const s = G().T * 40; for (let i = 0; i < 4; i++) R(e.x + f * 34 + Math.cos(s + i * 2) * 7, y - 50 + Math.sin(s * 1.3 + i) * 7, 3, 3, i % 2 ? '#8ad8ff' : '#ffffff'); G().glowAt(G().BG.T.cold, e.x + f * 34, y - 50, 1); }
      if (e.st === 'fire') { if (OBJ.blit('jet_feu', e.x + f * 30, y - 49, 0, .5, { flip: f < 0, sx: (112 + Math.sin(G().T * 40) * 6) / 127, sy: 1.15 + Math.sin(G().T * 55) * .18 })) ; else for (let i = 0; i < 16; i++) { const u = (i / 16 + G().T * 3) % 1, w = 5 + u * 15; R(e.x + f * (34 + u * 104) - w / 2, y - 49 + Math.sin(i * 3 + G().T * 30) * u * 12 - w / 2, w, w, u < .3 ? '#d8f0ff' : u < .6 ? '#ffd860' : u < .85 ? '#ff8a2c' : '#8a3a1c'); } G().glowAt(G().BG.T.fire, e.x + f * 80, y - 48, 1); } },
  });

  /* ========== niveau 2 ========== */
  /* l'Alligator : deux yeux rouges au ras de l'eau, puis la gueule ; il ne craint rien tant qu'il est dessous */
  const croc = open => p => { p.L([[10, 34], [40, 37], [70, 35]], 9, '#3a4a38'); p.E(92, 32, 40, 12, '#3f5240'); p.E(96, 38, 34, 7, '#8a8c68'); for (let i = 0; i < 9; i++) p.P([[58 + i * 8, 23 - (i % 2)], [62 + i * 8, 15], [66 + i * 8, 23]], '#5c7a48'); p.L([[72, 40], [66, 50]], 7, '#3a4a38'); p.L([[112, 40], [118, 50]], 7, '#3a4a38');
    p.E(128, 28, 14, 10, '#465a44'); if (open) { p.P([[132, 22], [172, 4], [176, 10], [136, 30]], '#465a44'); p.P([[132, 32], [172, 44], [168, 49], [130, 40]], '#6a7a58'); p.P([[136, 28], [168, 12], [166, 42], [136, 34]], '#b4484c'); for (let i = 0; i < 5; i++) { p.B(142 + i * 6, 20 - i * 2, 3, 5, '#f4f1e6'); p.B(142 + i * 6, 34 + i, 3, 5, '#f4f1e6'); } } else { p.P([[132, 24], [176, 27], [176, 34], [132, 38]], '#465a44'); for (let i = 0; i < 6; i++) p.B(140 + i * 6, 31, 3, 4, '#f4f1e6'); } p.E(126, 20, 4, 4, '#ff5a3c'); p.B(74, 42, 4, 3, '#ffd860'); };
  KIT.define('alligator', 184, 60, 100, 34, croc(false)); KIT.define('alligator_open', 184, 60, 100, 34, croc(true));
  N3.add('alligator', {
    k: { hp: 5, w: 110, h: 40, blood: '#7a2a34', fly: true, fixed: true },
    place(e) { const w = LEVEL.water.find(([a, b]) => e.x > px(a) && e.x < px(b)); e.x0 = px(w[0]); e.x1 = px(w[1]); e.s0 = px(w[2]); e.st = 'under'; e.cd = 1; e.home = e.y = e.s0 + 12; },
    armor: e => e.st === 'under' ? 0 : 1,
    ai(e, dt, dx, dy) {
      const P = G().P, mid = clamp(P.x, e.x0 + 46, e.x1 - 46), over = P.x > e.x0 - 60 && P.x < e.x1 + 60 && Math.abs(P.y - e.s0) < 90; e.touch = 0;
      if (e.st === 'under') { e.y = e.s0 + 12; e.x += clamp(mid - e.x, -70 * dt, 70 * dt); if (Math.abs(mid - e.x) > 3) e.face = Math.sign(mid - e.x); if (over && e.cd <= 0 && Math.abs(P.x - e.x) < 120) { e.st = 'eyes'; e.s = .95; } }
      else if (e.st === 'eyes') { e.face = Math.sign(P.x - e.x) || 1; if (e.s <= 0) { e.st = 'snap'; e.vy = -400; e.vx = clamp((P.x - e.x) * 1.6, -150, 150); G().burst(e.x, e.s0, 30, '#8ac4cc', 210, 700, .7, 3); G().shake = 4; } }
      else { e.touch = 1.4; e.vy += 900 * dt; e.x = clamp(e.x + e.vx * dt, e.x0 + 40, e.x1 - 40); e.y += e.vy * dt; if (e.vy > 0 && e.y > e.s0 + 12) { e.st = 'under'; e.cd = 2.6; G().burst(e.x, e.s0, 20, '#8ac4cc', 170); } }
    },
    draw(e) {
      const a = e.st === 'snap' ? clamp(e.vy / 700, -.7, .7) * e.face : 0; if (e.st === 'snap' || e.dead) { if (!art([e.dead ? 'alligator_d' : 'alligator_b' + (e.vy < 0 ? 0 : 1), 'alligator0'], e, { rot: a })) K.blit(e.vy < 120 && !e.dead ? 'alligator_open' : 'alligator', e.x, e.y, { flip: e.face < 0, flash: lit(e), rot: a * e.face, sy: e.dead ? -1 : 1, sx: 1 }); return; }
      const x = e.x + e.face * 30, y = e.s0 - 3, b = e.st === 'eyes' ? 1 : .5; R(x - 8, y, 5, 4, INK); R(x + 5, y, 5, 4, INK); R(x - 7, y + 1, 3, 2, '#ff4a30'); R(x + 6, y + 1, 3, 2, '#ff4a30'); G().glowAt(G().BG.T.red, x, y, b * .7); if (e.st === 'eyes') { R(e.x - 30, e.s0 + 1, 64, 2, '#5c7a48'); if (Math.random() < .3) G().parts.push({ x: x + rnd(-26, 26), y: e.s0, vx: 0, vy: -30, g: 100, life: .4, color: '#c8ecf0', size: 2 }); }
    },
  });
  /* le Ragondin : lent, il grimpe et il ronge */
  N3.add('ragondin', {
    k: { hp: 2, w: 48, h: 36, blood: '#b4303a', body: true, touch: .7 },
    ai(e, dt, dx, dy) { const ad = Math.abs(dx); if (ad > 34) e.face = Math.sign(dx); e.vx = Math.abs(dy) < 200 ? e.face * 105 : 0; if (e.ground && (G().solidAt(e.x + e.face * 28, e.y - 10) || dy < -40 && ad < 120 && e.cd <= 0)) { e.vy = -430; e.leap = true; e.cd = 1.2; } },
    draw(e) { shadow(e, 46); if (!art(['ragondin' + step(e, 11), 'ragondin0'], e)) { const up = Math.abs(G().P.x - e.x) < 60; K.blit(e.dead ? 'rat_hurt' : up ? 'rat_up' : 'rat' + step(e, 12), e.x, e.y, { flip: e.face > 0, flash: lit(e), dye: dyed('ragondin') }); if (!e.dead) { const h = e.face * (up ? 30 : 42), v = up ? 40 : 14; R(e.x + h - 3, e.y - v, 3, 7, '#ff9a30'); R(e.x + h + 1, e.y - v, 3, 7, '#ff9a30'); } } },
  });
  /* la Sangsue : une goutte noire prévient ; collée, elle boit ; une roulade la décolle */
  KIT.define('sangsue', 18, 34, 9, 4, p => { p.L([[9, 4], [7, 14], [11, 22], [9, 30]], 9, '#2a2430'); p.E(9, 4, 5, 3, '#6a3a4a'); p.E(9, 30, 5, 3, '#7a3a4a'); p.L([[6, 8], [5, 16], [8, 24]], 2, '#5a5468'); });
  N3.add('sangsue', {
    k: { hp: 1, w: 26, h: 34, blood: '#5a1a2a', fly: true, fixed: true },
    place(e) { e.y += 14; e.st = 'hang'; },
    ai(e, dt, dx, dy) {
      const P = G().P; if (e.st === 'hang') { if (Math.abs(dx) < 46 && dy > 0 && dy < 330) { e.st = 'drip'; e.s = .5; } }
      else if (e.st === 'drip') { if (e.s <= 0) { e.st = 'fall'; e.vy = 40; } }
      else if (e.st === 'fall') { e.vy = Math.min(e.vy + 900 * dt, 520); e.y += e.vy * dt; if (Math.abs(P.x - e.x) < 22 && Math.abs(P.y - 50 - e.y) < 34 && !P.dead && !(P.slide > 0)) { e.st = 'stuck'; e.s = 4.5; e.n = 0; } else if (G().solidAt(e.x, e.y + 14) || e.y > P.y + 300) G().kill(e); }
      else { e.x = P.x - P.face * 9; e.y = P.y - (P.crouch ? 34 : 54); e.n += dt; if (e.n > .5) { e.n = 0; P.hp = Math.max(1, P.hp - (G().D.easy ? 1 : 2)); G().burst(e.x, e.y, 3, '#c0262c', 50); } if (P.slide > 0 || P.climb && P.vy || e.s <= 0 || P.dead) G().kill(e); }
    },
    draw(e) { const w = Math.sin(e.t * 9) * .12; if (!art(['sangsue' + (e.st === 'stuck' ? '_c' : ''), 'sangsue0'], e, { rot: w })) K.blit('sangsue', e.x, e.y - 12, { flash: lit(e), rot: w, sy: e.st === 'stuck' ? .8 : 1 + (e.st === 'drip' ? .25 : 0) }); if (e.st === 'drip') { const d = (.5 - e.s) * 160; R(e.x - 1, e.y + 20 + d, 3, 6, '#120c16'); } },
  });
  /* le Forain : une tête de carton qui bouge derrière un comptoir ; caché, on ne le touche pas */
  KIT.define('forain', 46, 60, 22, 58, p => { p.B(12, 40, 24, 20, '#35633f'); p.E(23, 22, 20, 20, '#f0e4d0'); p.E(23, 6, 16, 6, '#d8503c'); p.E(6, 12, 6, 7, '#d8503c'); p.E(40, 12, 6, 7, '#d8503c'); p.E(15, 20, 4, 5, '#2a2430'); p.E(31, 20, 4, 5, '#2a2430'); p.E(23, 26, 4, 4, '#e04a3c'); p.L([[12, 32], [18, 36], [28, 36], [34, 32]], 3, '#a02028'); p.E(12, 28, 3, 3, '#e8988a'); p.E(34, 28, 3, 3, '#e8988a'); });
  N3.add('forain', {
    k: { hp: 2, w: 36, h: 58, blood: '#c23a3a', body: true, touch: 0 },
    place(e) { e.st = 'hide'; e.up = 0; }, armor: e => e.up > .5 ? 1 : 0, head: e => e.up > .5 ? [e.x, e.y - 60, 19, 16] : null,
    ai(e, dt, dx) { e.vx = 0; e.face = Math.sign(dx) || 1; const up = e.st !== 'hide'; e.up = clamp((e.up || 0) + (up ? 5 : -5) * dt, 0, 1);
      if (e.st === 'hide') { if (e.cd <= 0 && Math.abs(dx) < 430 && see(e)) { e.st = 'aim'; e.s = .75; } } else if (e.st === 'aim') { if (e.s <= 0) { G().shootAt(e.x + e.face * 26, e.y - 44, 320, G().aimAt(e.x, e.y - 44), { bullet: true, r: 4 }); G().snd('rifle', e.x); e.st = 'out'; e.s = .55; } } else if (e.s <= 0) { e.st = 'hide'; e.cd = 1.5; } },
    draw(e) {
      const c = G().ctx, y = e.y, up = e.dead ? 1 - e.die : e.up || 0; c.save(); c.beginPath(); c.rect(e.x - 60, y - 160, 120, 128); c.clip(); if (!art(['forain' + (e.st === 'aim' ? '_t' : ''), 'forain0'], { ...e, y: y + (1 - up) * 46 }, { rot: e.dead ? .8 : 0 })) { K.blit('forain', e.x, y - 22 + (1 - up) * 48, { flash: lit(e), rot: Math.sin(e.t * 3) * .05 + (e.dead ? .7 : 0) }); if (up > .5 && !e.dead) { const a = e.face; R(e.x + (a > 0 ? 4 : -34), y - 47, 30, 5, INK); R(e.x + (a > 0 ? 5 : -33), y - 46, 28, 3, '#8a5a2c'); } } c.restore();
      if (OBJ.put('stand_tir', e.x, y + 1, { sx: 84 / 56, sy: 1.02 })) { if (!e.dead && e.st === 'hide' && Math.abs(G().P.x - e.x) < 430) R(e.x - 6 + Math.sin(e.t * 2) * 8, y - 44, 12, 5, '#d8503c'); if (e.st === 'aim') warn(e, 104); return; } R(e.x - 40, y - 34, 80, 34, INK); for (let i = 0; i < 8; i++) R(e.x - 39 + i * 10, y - 30, 9, 29, i % 2 ? '#e8e0cc' : '#b8343c'); R(e.x - 42, y - 36, 84, 7, INK); R(e.x - 41, y - 35, 82, 5, '#a8743a'); R(e.x + 18, y - 44, 7, 8, '#ffd860'); R(e.x + 27, y - 42, 6, 6, '#5ec46a');
      if (!e.dead && e.st === 'hide' && Math.abs(G().P.x - e.x) < 430) R(e.x - 6 + Math.sin(e.t * 2) * 8, y - 40, 12, 5, '#d8503c'); if (e.st === 'aim') warn(e, 104);
    },
  });
  /* la gaffe tendue : le manche et le crochet de son propre dessin, allongés à partir de la main ; [main, bois, fin du bois, crochet] en pixels de l'image */
  const PERCHE = { garde_2_t1: [90, 96, 110, 122], garde_2b_t1: [81, 82, 92, 96] };
  function perche(e, out) {
    const n = (Math.round(e.hx ?? e.x) % 2 ? 'garde_2_' : 'garde_2b_') + 't1', q = PERCHE[n], s = ATLAS[n] && KIT.get(n); if (!s) return false;
    const c = G().ctx, [main, b0, b1, cr] = q, w = s.c.width - cr, h = s.c.height, x0 = main - Math.round(s.ax), x1 = Math.round(out) - w, y = -Math.round(s.ay);
    e.perche = true; c.save(); c.beginPath(); if (e.face > 0) c.rect(e.x - 200, e.y - 200, 200 + x0, 260); else c.rect(e.x - x0, e.y - 200, 200 + x0, 260); c.clip(); G().guard(e); c.restore(); e.perche = false;
    c.save(); c.translate(Math.round(e.x), Math.round(e.y)); c.scale(e.face, 1); for (let x = x0; x < x1; x += b1 - b0) { const l = Math.min(b1 - b0, x1 - x); c.drawImage(s.c, b0, 0, l, h, x, y, l, h); } c.drawImage(s.c, cr, 0, w, h, x1, y, w, h); c.restore(); return true;
  }
  /* le garde à la gaffe : il la tend à plat, il accroche, il tire vers lui */
  N3.add('gaffe', {
    k: { hp: 3, w: 30, h: 82, blood: '#c23a3a', body: true, touch: 0 }, head: e => [e.x + e.face * 4, e.y - 79, 13, 11],
    ai(e, dt, dx, dy) {
      const P = G().P, ad = Math.abs(dx), dir = Math.sign(dx) || 1;
      if (e.st === 'go') { e.face = dir; e.vx = Math.abs(dy) < 100 && ad > 130 ? dir * 62 : ad < 60 ? -dir * 50 : 0; if (e.cd <= 0 && ad < 178 && near(dy)) { e.st = 'tell'; e.s = .6; e.vx = 0; } }
      else if (e.st === 'tell') { e.vx = 0; if (e.s <= 0) { e.st = 'hook'; e.s = .3; } }
      else if (e.st === 'hook') { e.vx = 0; const r = (P.x - e.x) * e.face; if (r > 20 && r < 185 && P.y > e.y - 24 && P.y < e.y + 20 && !(P.slide > 0) && !P.dead && !(P.inv > 0)) { e.st = 'pull'; e.s = .55; G().hurt(.7); } else if (e.s <= 0) { e.st = 'go'; e.cd = 1.7; } }
      else { e.vx = 0; const to = e.x + e.face * 40; if (!P.dead && Math.abs(P.x - to) > 6 && !G().solidAt(P.x - e.face * 16, P.y - 30)) P.x -= e.face * 250 * dt; if (e.s <= 0) { e.st = 'go'; e.cd = 1.8; } }
    },
    draw(e) { const loin = e.dead ? 0 : e.st === 'hook' ? 178 : e.st === 'pull' ? clamp((G().P.x - e.x) * e.face, 40, 178) : 0; if (loin > 96 && perche(e, loin)) return; G().guard(e); if (e.dead || e.st === 'go' && ATLAS.garde_2_0) return; const f = e.face, out = e.st === 'hook' ? 178 : e.st === 'pull' ? clamp((G().P.x - e.x) * f, 40, 178) : e.st === 'tell' ? 60 + Math.sin(G().T * 40) * 2 : 62, held = ATLAS.garde_2_t0 ? 60 : -20, y = e.y - (held > 0 ? 49 : e.st === 'go' ? 52 : 34); if (held > 0 && out <= 96) { if (e.st === 'tell') warn(e); return; } const x0 = f > 0 ? e.x + held : e.x - out, hx = e.x + f * out; if (OBJ.along('harpon_manche', f > 0 ? [[x0, y + 1], [x0 + out - held, y + 1]] : [[x0 + out - held, y + 1], [x0, y + 1]])) OBJ.blit('harpon_pointe', hx - f * 8, y + 1, 0, .5, { flip: f < 0 }); else { R(x0, y - 1, out - held, 5, INK); R(x0, y, out - held, 3, '#a8743a'); R(hx - 2, y - 7, 4, 15, INK); R(hx - 1, y - 6, 3, 13, '#c8ccd8'); R(hx - f * 7, y + 5, 8, 3, '#c8ccd8'); } if (e.st === 'tell') warn(e); },
  });

  /* ========== niveau 3 ========== */
  /* l'Enragé : il renifle une seconde, puis il court tout droit ; il ne sait pas s'arrêter */
  function rabid(e, dt, dx, dy) {
    const ad = Math.abs(dx), dir = Math.sign(dx) || 1; if (e.bit && G().T - e.bit < .9) { e.vx = -e.go * 60; return; }
    /* il craint la lumière, lui aussi : il attend dans l'ombre */
    const lit = x => !e.inArena && N3.cur.sunny?.(x, e.y - 40); if (e.st === 'run' && e.ground && lit(e.x + e.go * 26) && !lit(e.x)) { e.vx = 0; e.face = dir; if ((G().P.x - e.x) * e.go < 0) e.go = dir; e.s = 4; return; }
    if (e.st === 'go') { e.face = dir; e.vx = 0; e.st = 'sniff'; e.s = e.inArena ? .55 : .9; if (!e.said && Math.random() < .3) { e.said = true; G().say(e.x, e.y - 96, 'C’est quelle heure ?', 1.4); } }
    else if (e.st === 'sniff') { e.vx = 0; e.face = dir; if (e.s <= 0) { e.st = 'run'; e.go = dir; e.s = 5; } }
    else if (e.st === 'run') {
      e.face = e.go; if (e.ground) e.vx = e.go * 262; const wall = G().solidAt(e.x + e.go * 26, e.y - 14), edge = !G().footing(e.x + e.go * 22, e.y);
      if (e.ground && (wall || edge || dy < -50 && ad < 130 && ad > 50)) { if (G().solidAt(e.x + e.go * 26, e.y - 118)) { e.st = 'trip'; e.s = .9; } else { e.vy = wall ? -520 : -430; e.leap = true; e.vx = e.go * 250; } }
      if ((e.x - G().P.x) * e.go > 70 && Math.abs(dy) < 90 && e.ground) { e.st = 'trip'; e.s = 1.05; }
      if (e.s <= 0) e.st = 'go';
    } else { e.vx *= .95; if (e.s <= 0) e.st = 'go'; }
  }
  function drawRabid(e, set, base) {
    const st = e.st, trip = st === 'trip' || e.dead, run = st === 'run', air = !e.ground || e.leap; shadow(e, 30);
    if (art([trip ? base + '_d' : air ? base + '_b' : run ? base + step(e, 14) : base + '_s', base + '0'], e, { rot: e.dead ? fall(e) * .6 : 0 })) return;
    const n = set + (run || air ? '_r' + (air ? 2 : step(e, 15)) : '_i' + step(e, 3, 4)), lean = trip ? Math.min(1.4, (e.dead ? e.die : 1.05 - e.s) * 7) : run ? .34 : .16 + Math.sin(e.t * 9) * .04;
    K.blit(n, e.x - (trip ? 0 : e.face * 12 * lean * 2), e.y - (trip ? 6 : 0), { flip: e.face < 0, flash: lit(e), dye: dyed(base), rot: lean });
    if (trip) return; const c = G().ctx; c.save(); c.translate(Math.round(e.x - e.face * 24 * lean), Math.round(e.y)); c.scale(e.face, 1); c.rotate(lean); R(9, -74, 3, 3, '#ffa030'); R(7, -64, 6, 4, '#5a1018'); R(4, -58, 2, 6, '#2a2030'); R(0, -56, 2, 9, '#2a2030'); R(15, -50 + step(e, 9, 2) * 2, 14, 5, INK); R(16, -49 + step(e, 9, 2) * 2, 13, 3, '#9aa08c'); c.restore(); G().glowAt(G().BG.T.fire, e.x + e.face * 22, e.y - 68, .2);
    if (st === 'sniff') warn(e, 104);
  }
  for (const [t, set] of [['enrage_h', 'egare_a'], ['enrage_f', 'egare_b']]) N3.add(t, { k: { hp: 3, w: 32, h: 76, blood: '#7a2430', body: true, touch: 1.4, bite: true }, ai: rabid, head: e => e.st === 'trip' ? null : [e.x + e.face * 16, e.y - 70, 13, 11], draw: e => drawRabid(e, set, t) });
  /* l'Enragé patineur : il traverse la glace, il ne tourne pas */
  N3.add('patineur', {
    k: { hp: 3, w: 32, h: 76, blood: '#7a2430', body: true, touch: 1.4, bite: true }, head: e => [e.x + e.face * 14, e.y - 70, 13, 11],
    ai(e, dt, dx) { const A = G().arena; e.go ||= Math.sign(dx) || 1; e.face = e.go; e.st = 'run'; const x0 = A && e.inArena ? A.x0 + 30 : e.hx - 330, x1 = A && e.inArena ? A.x1 - 30 : e.hx + 330; e.vx += (e.go * 285 - e.vx) * dt * 2; if (e.x < x0 && e.go < 0 || e.x > x1 && e.go > 0 || G().solidAt(e.x + e.go * 24, e.y - 30)) { e.go = -e.go; } if (e.ground && Math.random() < .5) G().parts.push({ x: e.x - e.go * 10, y: e.y - 2, vx: -e.go * 60, vy: -30, g: 200, life: .3, color: '#e8f4ff', size: 2 }); },
    draw(e) { if (art(['patineur' + step(e, 5, 3), 'patineur0'], e, { rot: fall(e) })) return; const l = e.dead ? Math.min(1.4, e.die * 6) : .3 + Math.sin(e.t * 4) * .08; K.blit('colas_r' + (step(e, 3, 2) ? 2 : 5), e.x - e.face * 10, e.y - 4, { flip: e.face < 0, flash: lit(e), dye: dyed('patineur'), rot: l }); if (!e.dead) { R(e.x - 22, e.y - 3, 18, 2, '#d8e4f0'); R(e.x + 6, e.y - 3, 18, 2, '#d8e4f0'); G().glowAt(G().BG.T.fire, e.x + e.face * 18, e.y - 68, .2); } },
  });
  /* les Loups : ils tournent, et ils sautent quand Vincent recharge ; le plus clair est le chef */
  const wolf = (f, air) => p => { const a = Math.sin(f * 1.05), b = Math.cos(f * 1.05), C = '#7c7c86', D = '#565662', y = 24; p.L([[14, y - 4], [4, y + 4 + a * 2]], 7, D);
    if (air) { p.L([[24, y + 4], [12, y + 14], [4, y + 16]], 6, D); p.L([[58, y + 4], [72, y + 10], [82, y + 8]], 6, D); } else { p.L([[24, y + 4], [22 + a * 7, y + 14], [20 + a * 11, y + 24]], 6, D); p.L([[56, y + 5], [58 - a * 7, y + 14], [58 - a * 11, y + 24]], 6, D); }
    p.E(40, y, 25, 10, C); p.E(56, y - 2, 13, 12, C); p.E(40, y + 5, 20, 5, '#a8a8b0'); p.P([[60, y - 8], [74, y - 18], [82, y - 10], [72, y + 2]], C); p.E(77, y - 14, 9, 7, C); p.P([[82, y - 18], [96, y - 12], [95, y - 8], [80, y - 7]], '#94949e'); if (air) p.P([[82, y - 8], [94, y - 5], [92, y - 1], [80, y - 4]], '#94949e'); p.P([[70, y - 18], [70, y - 28], [77, y - 20]], D); p.P([[76, y - 19], [78, y - 28], [83, y - 19]], C); p.B(93, y - 13, 4, 3, '#1a1420'); p.B(80, y - 16, 3, 2, '#ffd040'); if (air) { p.B(88, y - 8, 2, 3, '#fff'); p.B(84, y - 7, 2, 3, '#fff'); }
    if (air) { p.L([[28, y + 4], [16, y + 12], [8, y + 12]], 6, C); p.L([[54, y + 4], [70, y + 6], [80, y + 3]], 6, C); } else { p.L([[28, y + 4], [28 - b * 7, y + 14], [27 - b * 11, y + 24]], 6, C); p.L([[60, y + 5], [61 + b * 7, y + 14], [62 + b * 11, y + 24]], 6, C); } };
  for (let i = 0; i < 6; i++) KIT.define('loup_p' + i, 100, 54, 46, 51, wolf(i, false)); KIT.define('loup_pa', 100, 54, 46, 44, wolf(0, true));
  const PALE = ['chef', [['gray', '#e4e4ea', 1.5]]];
  N3.add('loup', {
    k: { hp: 2, w: 58, h: 46, blood: '#b4303a', body: true, touch: 0 },
    place(e, side) { e.chef = side === 1 || !!e.chef; e.pack = e.inArena ? 'a' : 'z' + e.zone; if (e.chef) e.hp = 4; },
    ai(e, dt, dx, dy) {
      const P = G().P, ad = Math.abs(dx), dir = Math.sign(dx) || 1; e.touch = e.leap && e.st === 'bite' ? 1 : 0; e.ph ??= Math.random() * 6;
      if (!e.chef && e.st !== 'away' && e.pack && (e.wait = (e.wait ?? 2) - dt) <= 0 && G().enemies.every(o => o.pack !== e.pack || !o.chef || o.dead)) { e.st = 'away'; e.s = 3; e.run = -dir; }
      if (e.st === 'away') { e.face = e.run; e.vx = e.run * 280; if (e.ground && G().solidAt(e.x + e.run * 34, e.y - 14)) { e.vy = -480; e.leap = true; } if (!G().onView(e.x, e.y, 30) || e.s <= 0) { e.dead = true; e.die = 9; G().stats.kills++; } return; }
      if (e.st === 'crouch') { e.vx = 0; e.face = dir; if (e.s <= 0) { e.st = 'bite'; e.s = .8; e.vy = -300; e.vx = dir * clamp(ad * 1.7, 200, 360); e.leap = true; e.ground = false; } return; }
      if (e.st === 'bite') { if (e.ground && !e.leap || e.s <= 0) { e.st = 'go'; e.cd = 2.6 + Math.random() * 2; } return; }
      const want = 190 + Math.sin(e.t * .9 + e.ph) * 70, side = e.side ??= Math.random() < .5 ? 1 : -1, tx = P.x + side * want, d = tx - e.x; if (Math.random() < dt * .25) e.side = -side;
      e.vx = Math.abs(d) > 16 ? Math.sign(d) * 170 : 0; e.face = e.vx ? Math.sign(e.vx) : dir; if (e.ground && e.vx && G().solidAt(e.x + e.face * 34, e.y - 14)) { e.vy = -470; e.leap = true; }
      if (ad < 260 && near(dy) && e.ground && (P.reload > 0 ? e.cd < 1.6 : e.cd <= 0) && !G().enemies.some(o => o !== e && o.type === 'loup' && !o.dead && (o.st === 'crouch' || o.st === 'bite'))) { e.st = 'crouch'; e.s = .5; }
    },
    head: e => [e.x + e.face * 32, e.y - 42, 12, 10],
    draw(e) { shadow(e, 60); const air = e.leap && !e.ground, n = air ? 'loup_pa' : 'loup_p' + (Math.abs(e.vx) > 5 ? step(e, 13) : 0); if (!art([e.st === 'crouch' ? 'loup_c' : air ? 'loup_b' : 'loup' + step(e, 12), 'loup0'], e, { rot: fall(e) * .8 })) K.blit(n, e.x, e.y - (e.dead ? 6 : 0), { flip: e.face < 0, flash: lit(e), dye: e.chef ? PALE : null, rot: e.dead ? Math.min(1.5, e.die * 4) : 0, sy: e.st === 'crouch' ? .82 : 1, sx: 1 }); if (e.st === 'crouch') warn(e, 74); else if (!e.dead && Math.sin(e.t * 3) > .7) R(e.x + e.face * 54, e.y - 44, 6, 3, '#ffffff66'); },
  });
  /* le garde au miroir : une tache de soleil qui glisse vers Vincent ; une balle casse la glace */
  N3.add('miroir', {
    k: { hp: 3, w: 34, h: 82, blood: '#c23a3a', body: true, touch: 0 },
    place(e) { e.glass = true; }, head: e => e.glass ? null : [e.x + e.face * 4, e.y - 79, 13, 11],
    armor(e) { if (!e.glass) return 1; e.glass = false; G().burst(e.x + e.face * 20, e.y - 50, 26, '#e8f8ff', 220, 500, .7, 3); e.st = 'run'; e.s = 3; return 0; },
    ai(e, dt, dx, dy) {
      const P = G().P, dir = Math.sign(dx) || 1; if (!e.glass) { e.face = -dir; e.vx = e.ground ? -dir * 150 : e.vx; if (e.s <= 0 || !G().onView(e.x, e.y, 30)) { e.dead = true; e.die = 9; G().stats.kills++; } return; }
      e.vx = 0; e.face = dir; e.sx ??= e.x + dir * 60; if (Math.hypot(dx, dy) > 520 || !G().los(e.x, e.y - 56, P.x, P.y - 40)) { e.on = 0; return; }
      e.on = Math.min(1, (e.on || 0) + dt); e.sx += clamp(P.x - e.sx, -88 * dt, 88 * dt); e.sy = P.y; if (Math.abs(P.x - e.sx) < 26) N3.burn = Math.max(N3.burn || 0, 1);
    },
    draw(e) { if (e.glass && e.on > 0 && !e.dead) { const c = G().ctx, x0 = e.x + e.face * 22, y0 = e.y - 52, x = e.sx, y = e.sy; c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,240,190,${.16 * e.on})`; c.beginPath(); c.moveTo(x0, y0 - 14); c.lineTo(x + 24, y - 70); c.lineTo(x + 26, y); c.lineTo(x - 26, y); c.lineTo(x0, y0 + 16); c.fill(); c.fillStyle = `rgba(255,248,214,${.4 * e.on})`; c.beginPath(); c.ellipse(x, y - 2, 30, 6, 0, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; } G().guard(e); if (e.glass && !e.dead && OBJ.put('miroir', e.x + e.face * 20, e.y - 18, { flip: e.face < 0, s: 1.05 })) G().glowAt(G().BG.T.warm, e.x + e.face * 20, e.y - 52, .8); else if (e.glass && !e.dead) { const x = e.x + e.face * 20; R(x - 9, e.y - 78, 18, 54, INK); R(x - 8, e.y - 77, 16, 52, '#8a6a3a'); R(x - 6, e.y - 75, 12, 48, '#c8e8f4'); R(x - 5, e.y - 72, 3, 30, '#ffffff'); R(x + 1, e.y - 60, 2, 20, '#ffffff'); G().glowAt(G().BG.T.warm, x, e.y - 52, .8); } },
  });
  /* le garde à la lance d'incendie : le tuyau gonfle, puis l'eau repousse ; la clé coupe le tuyau */
  N3.add('lance', {
    k: { hp: 3, w: 32, h: 82, blood: '#c23a3a', body: true, touch: 0 }, head: e => [e.x + e.face * 4, e.y - 79, 13, 11],
    ai(e, dt, dx, dy) {
      const P = G().P, ad = Math.abs(dx), dir = Math.sign(dx) || 1; e.vx = 0;
      if (e.st === 'go') { e.face = dir; if (e.inArena && ad > 290) e.vx = dir * 80; if (e.cd <= 0 && ad < 330 && near(dy) && see(e)) { e.st = 'tell'; e.s = .8; } }
      else if (e.st === 'tell') { if (e.s <= 0) { e.st = 'jet'; e.s = 1.8; } }
      else { const r = (P.x - e.x) * e.face; if (r > 10 && r < 320 && P.y > e.y - 60 && P.y < e.y + 30 && !P.dead) { if (!G().solidAt(P.x + e.face * 16, P.y - 30)) P.x += e.face * (P.crouch || P.slide > 0 ? 70 : 215) * dt; G().fear(1); e.n = (e.n || 0) + dt; if (e.n > .9) { e.n = 0; G().hurt(.5); } } if (e.s <= 0) { e.st = 'go'; e.cd = 1.9; } }
    },
    armor: (e, fromX, heavy) => heavy ? 3 : 1,
    draw(e) { const f = e.face, y = e.y, fat = e.st === 'tell' ? 4 + Math.sin(G().T * 30) * 3 : e.st === 'jet' ? 6 : 2; if (!OBJ.along('conduite_noire', [0, 1, 2, 3, 4, 5].map(i => [e.x - f * (6 + i * 16), y - 6 - Math.max(0, 5 - i * 2) * 6 + Math.sin(i + G().T * (e.st === 'jet' ? 20 : 0)) * 2]), { e: 7 + fat })) for (let i = 0; i < 12; i++) R(e.x - f * (10 + i * 7), y - 7 - Math.max(0, 5 - i) * 6 + Math.sin(i + G().T * (e.st === 'jet' ? 20 : 0)) * 2, 8, 4 + fat, i % 2 ? '#b8443a' : '#d05a48'); G().guard(e); if (e.dead) return; const pro = !!ATLAS.Ga_aim_0, ny = pro ? 74 : 50; if (OBJ.blit('lance_cuivre', e.x + f * (pro ? 46 : 14), y - ny, 0, .5, { flip: f < 0, s: .75 })) ; else if (pro) { R(e.x + (f > 0 ? 52 : -72), y - 78, 20, 9, INK); R(e.x + (f > 0 ? 53 : -71), y - 77, 18, 7, '#d8a03c'); R(e.x + (f > 0 ? 53 : -71), y - 77, 18, 2, '#f4d070'); } else { R(e.x + (f > 0 ? 14 : -44), y - 50, 30, 8, INK); R(e.x + (f > 0 ? 15 : -43), y - 49, 28, 6, '#d8a03c'); } if (e.st === 'tell') warn(e);
      if (e.st === 'jet' && OBJ.has('jet_eau')) { const L = pro ? 242 : 270, y0 = y - ny + 4; for (let i = 0; i < 3; i++) OBJ.blit('jet_eau', e.x + f * ((pro ? 72 : 44) + i * L / 3.2), y0 + i * i * (pro ? 9 : 5), 0, .5, { flip: f < 0, sx: L / 2.9 / OBJ.size('jet_eau')[0], sy: .6 + i * .22 + Math.sin(G().T * 44 + i * 2) * .1, rot: f * (.05 + i * .07), a: .95 }); } else if (e.st === 'jet') for (let i = 0; i < 26; i++) { const u = (i / 26 + G().T * 2.4) % 1; R(e.x + f * ((pro ? 72 : 44) + u * (pro ? 242 : 270)), y - ny + 2 + u * u * (pro ? 50 : 26) + Math.sin(i * 5) * u * 9, 14, 5 - u * 2, i % 3 ? '#8ac4dc' : '#e8f8ff'); } },
  });
  /* une vision : un Cousin sans ombre. C'est quelqu'un. */
  N3.add('vision', {
    k: { hp: 1, w: 40, h: 60, blood: '#c23a3a', body: true, touch: 0, folk: true },
    ai(e, dt, dx) { e.face = Math.sign(dx) || 1; e.vx = 0; e.near = Math.abs(dx) < 120; e.sad = Math.max(0, (e.sad || 0) - dt); },
    armor(e) { if (e.sad > 0) return 0; e.sad = 1.8; N3.cur.innocent?.(e); return 0; },
    draw(e) { const k = e.sad > 0 ? 1 : e.near ? clamp((e.real = Math.min(1, (e.real || 0) + .03)), 0, 1) : (e.real = Math.max(0, (e.real || 0) - .03)), n = ['wet_a', 'wet_b', 'wet_c', 'wet_d'][Math.floor(e.hx / 24) % 4]; if (k > 0) K.blit(e.sad > 0 ? n + '_duck' : n, e.x, e.y, { flip: e.face < 0, a: k }); if (k < 1) { const g = Math.random() < .06 ? 3 : 0; K.blit('cousin_sit', e.x + g, e.y, { flip: e.face > 0, a: 1 - k }); } },
  });

  /* ========== têtes des gardes : seize, tirées au sort, posées sur le même corps ========== */
  const S1 = '#e0a080', S2 = '#8a5638', S3 = '#c08058', S4 = '#f0c0a0';
  const face = (p, s, eye = '#1a1420') => { p.E(15, 20, 8, 9, s); p.B(6, 20, 3, 4, s); p.B(10, 18, 2, 3, eye); p.B(9, 26, 4, 1, '#8a4a40'); p.B(17, 26, 8, 6, s); };
  const HEADS = [
    p => { face(p, S1); p.B(8, 23, 4, 5, '#b87858'); p.E(16, 11, 11, 7, '#4a7a52'); p.B(4, 13, 24, 4, '#35633f'); p.B(9, 24, 6, 5, '#c89070'); },
    p => { face(p, S4); p.E(22, 21, 4, 5, S4); p.E(16, 11, 8, 4, '#c89048'); p.B(9, 12, 5, 3, '#c89048'); },
    p => { face(p, S1); p.B(4, 11, 21, 6, '#3a4a5c'); p.B(7, 7, 17, 5, '#4a5c70'); p.B(2, 15, 9, 2, '#1c2430'); p.B(14, 10, 4, 3, '#ffd860'); p.B(5, 23, 9, 4, '#b8b8c0'); p.B(20, 17, 4, 6, '#b8b8c0'); },
    p => { p.L([[22, 14], [28, 20], [27, 30]], 5, '#6a3a24'); face(p, S3); p.E(17, 11, 9, 6, '#7a4428'); p.B(6, 22, 18, 7, '#c0483c'); p.B(7, 24, 14, 1, '#8a2c28'); },
    p => { p.E(15, 19, 10, 11, '#3a4038'); p.E(10, 17, 5, 5, '#a8d0c0'); p.B(8, 15, 3, 3, '#e8fff4'); p.E(5, 26, 5, 5, '#8a7450'); p.B(16, 9, 3, 18, '#2a2e28'); },
    p => { p.E(15, 19, 10, 11, '#b05a6a'); for (let i = 0; i < 4; i++) p.B(5, 11 + i * 5, 20, 2, '#d88a90'); p.B(8, 17, 7, 5, S4); p.B(10, 18, 2, 3, '#1a1420'); p.E(16, 6, 4, 4, '#f4f1e6'); },
    p => { face(p, S1); p.E(16, 13, 8, 5, '#d09878'); p.E(21, 20, 5, 6, '#f0ece0'); p.B(20, 19, 3, 3, '#c0404a'); p.B(14, 11, 11, 2, '#f0ece0'); },
    p => { face(p, S4); p.E(17, 10, 13, 8, '#4a7a52'); p.B(3, 14, 27, 4, '#35633f'); p.E(10, 20, 4, 4, '#e8f4ff'); p.B(13, 19, 8, 1, '#2a2430'); p.B(9, 19, 2, 3, '#1a1420'); },
    p => { face(p, S2); p.E(16, 12, 10, 7, '#3a8ab0'); p.B(6, 16, 18, 5, '#1a2430'); p.B(7, 17, 6, 3, '#8ad8f0'); },
    p => { face(p, S1); p.E(16, 11, 10, 7, '#e0b030'); p.B(1, 14, 27, 4, '#c89020'); p.E(10, 27, 7, 5, '#5a4a3a'); p.B(8, 25, 4, 2, '#8a7450'); },
    p => { face(p, S3); p.E(18, 13, 10, 7, '#a8a8b0'); p.E(23, 21, 4, 6, '#a8a8b0'); p.B(1, 25, 8, 2, '#f4f1e6'); p.B(1, 25, 2, 2, '#8a8494'); },
    p => { p.E(16, 18, 12, 13, '#e6e8ee'); p.E(12, 20, 7, 8, S1); p.B(4, 16, 15, 6, '#2a2430'); p.B(5, 17, 12, 4, '#ff8a3c'); p.B(7, 17, 3, 2, '#ffe0b0'); },
    p => { face(p, S4); p.E(16, 10, 12, 7, '#6a4a34'); p.B(4, 12, 11, 6, '#8a6448'); p.E(22, 20, 5, 7, '#8a6448'); p.B(5, 20, 4, 4, '#e05a4a'); },
    p => { face(p, S3); p.E(17, 11, 9, 6, '#3a3038'); p.B(4, 21, 22, 9, '#5a7a9a'); p.B(4, 24, 22, 2, '#8aa8c4'); p.B(8, 15, 5, 2, '#f4f4fa'); },
    p => { face(p, S2); p.B(7, 7, 18, 8, '#f0f0f4'); p.B(7, 13, 18, 2, '#c8ccd8'); p.B(5, 22, 13, 7, '#d8e8ee'); p.B(18, 22, 7, 1, '#d8e8ee'); },
    p => { face(p, S4); p.E(18, 12, 10, 7, '#5a3a28'); p.E(26, 13, 4, 4, '#5a3a28'); p.B(6, 17, 7, 5, '#2a2430'); p.B(7, 18, 5, 3, '#c8e4f0'); p.B(13, 19, 8, 1, '#2a2430'); },
  ];
  HEADS.forEach((f, i) => KIT.define('tete_p' + (i + 1), 32, 34, 15, 30, f));
  const TEAM = { 1: [1, 2, 3, 4, 5, 6, 7, 8], 2: [1, 3, 4, 8, 9, 10, 11], 3: [2, 5, 6, 7, 11, 12, 14], 4: [4, 6, 12, 13, 14], 5: [7, 11, 15, 16] };
  const SUIT = { 2: ['cire', [['green', '#7c8a3c', 1.9]]], 3: ['cape', [['green', '#e2e6ee', 2]]], 4: ['fourrure', [['green', '#8a6448', 2.1]]], 5: ['blouse', [['green', '#eef0f2', 2.2]]], soudeur: ['cuir', [['green', '#7a5434', 2]]] };
  /* l'équipement change avec le niveau */
  N3.uniform = e => SUIT[e.type] || SUIT[LEVEL.n] || null;
  const spot = {};
  /* où est le casque dans ce buste ? on cherche le vert le plus haut */
  function helm(n) {
    if (n in spot) return spot[n]; const s = KIT.cut(n); if (!s) return spot[n] = null; const w = s.c.width, h = s.c.height, d = s.c.getContext('2d').getImageData(0, 0, w, h).data, on = (x, y) => { const i = (y * w + x) * 4; return d[i + 3] > 100 && d[i + 1] > d[i] + 12 && d[i + 1] > d[i + 2] + 6; };
    for (let y = 0; y < h - 12; y++) { let m = 0, k = 0; for (let j = 0; j < 9; j++) for (let x = 0; x < w; x++) if (on(x, y + j)) { m += x; k++; } if (k > 70) { let first = y; for (let x = 0, f = 0; first < y + 9 && !f; first += f ? 0 : 1) { f = 0; for (x = 0; x < w; x++) if (on(x, first)) f = 1; } return spot[n] = [m / k - s.ax, first - s.ay]; } } return spot[n] = null;
  }
  /* dessinée dans le repère du garde, qui regarde à gauche ; flip = il regarde à droite */
  N3.hat = (e, torso, hy, flip, flash) => {
    if (e.type === 'soudeur') { const p = helm(torso); if (p) { const c = G().ctx, x = (flip ? -1 : 1) * (p[0] - 3), y = hy + p[1]; R(x - 12, y - 1, 25, 25, INK); R(x - 11, y, 23, 23, flash ? '#fff' : '#5a5e6a'); R(x - 11, y, 23, 3, '#8a90a0'); const ex = x + (flip ? 0 : -10); R(ex, y + 8, 11, 7, INK); R(ex + 1, y + 9, 9, 5, '#2a6a50'); } return; }
    const t = TEAM[LEVEL.n] || TEAM[1]; e.tete ??= t[Math.floor(Math.random() * t.length)]; const p = helm(torso), n = ATLAS['tete_' + e.tete] ? 'tete_' + e.tete : 'tete_p' + e.tete; if (!p) return;
    const old = ATLAS['tete_' + e.tete]; K.blit(n, (flip ? -1 : 1) * (p[0] - 2), hy + p[1] + 26, { flip: old ? !flip : flip, flash });
  };
}
