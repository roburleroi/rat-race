/* Les ennemis du niveau 5 : les gens propres. Tout danger se voit venir. Un sprite de l'atlas qui porte le bon nom remplace le dessin provisoire. */
'use strict';
{
  const K = N3.kit, { px, rnd, clamp, INK, R } = K, G = () => K.G, lit = e => e.flash > 0;
  const warn = (e, y = 98) => G().text('!', e.x, e.y - y, 16, '#ff6a50', 'center'), shadow = (e, w) => { if (!e.dead) R(e.x - w / 2, e.y - 1, w, 3, '#00000066'); };
  const many = {}, art = (names, e, o = {}) => { const D = names[names.length - 1].replace(/0$/, '') + '_die'; if (e.dead && ATLAS[D + '0']) { if (!many[D]) { let i = 1; while (ATLAS[D + i]) i++; many[D] = i; } return K.blit(D + Math.min(many[D] - 1, Math.floor(e.die * 11)), e.x, e.y, { flip: e.face < 0, flash: lit(e) }); } for (const n of names) if (ATLAS[n]) return K.blit(n, e.x, e.y, { flip: e.face < 0, flash: lit(e), ...o }); return false; };
  const step = (e, v, n) => Math.floor(e.t * v) % n, sees = (e, up = 50) => G().onView(e.x, e.y - 30, -6) && !G().P.dead && G().los(e.x, e.y - up, G().P.x, G().P.y - 40);
  const near = dy => Math.abs(dy) < 60, turn = (e, t, st = 'sniff', s = .55) => { e.type = t; e.k = N3.KINDS[t]; e.st = st; e.s = s; e.said = true; };
  const fall = e => e.dead ? Math.min(1.5, e.die * 4) * (e.vx > 0 ? 1 : -1) : 0;

  /* ---------- l'enragé dans la foule : il marche comme les autres, puis il se redresse, et il est le seul à courir ---------- */
  for (const [t, to] of [['mele_h', 'enrage_h'], ['mele_f', 'enrage_f']]) N3.add(t, {
    k: { hp: 3, w: 30, h: 78, blood: '#7a2430', body: true, touch: 0 }, head: e => [e.x + e.face * 6, e.y - 72, 13, 11],
    ai(e, dt, dx, dy) { e.go ??= 1; const x = e.x + 24 * e.go; if (G().solidAt(x, e.y - 20) || !G().footing(x, e.y) || Math.abs(e.x - (e.hx ?? e.x)) > 90 && (e.x - e.hx) * e.go > 0) e.go = -e.go; e.face = e.go; e.vx = e.go * 30; if (e.hp < 3 || e.st === 'leve') { e.vx = 0; e.face = Math.sign(dx) || 1; if (e.st !== 'leve') { e.st = 'leve'; e.s = .5; } else if (e.s <= 0) turn(e, to); } else if (Math.abs(dx) < (e.seuil ??= rnd(190, 260)) && near(dy) && sees(e)) { e.st = 'leve'; e.s = .75; G().snd('present', e.x); } },
    draw(e) { shadow(e, 28); const up = e.st === 'leve'; const chute = e.dead && ATLAS.walker_die3; if (!K.blit(chute ? 'walker_die' + Math.min(3, Math.floor(e.die * 7)) : up ? 'walker_look0' : 'walker' + step(e, 6, 6), e.x, e.y, { flip: e.face < 0, flash: lit(e), rot: chute ? 0 : e.dead ? fall(e) * .7 : up ? -.07 * e.face : 0 })) return; if (up && !e.dead) { const x = e.x + e.face * 8; R(x - 4, e.y - 74, 3, 3, '#ffa030'); R(x + 2, e.y - 74, 3, 3, '#ffa030'); G().glowAt(G().BG.T.fire, x, e.y - 72, .4); warn(e, 100); } },
  });
  /* ---------- celui-là reste devant la flaque : il en a peur aussi. Il n'attaque que si on le touche ou si on passe tout près ---------- */
  N3.add('flaque', {
    k: { hp: 3, w: 30, h: 76, blood: '#7a2430', body: true, touch: 0 }, head: e => [e.x + e.face * 12, e.y - 70, 13, 11],
    ai(e, dt, dx, dy) { const a = Math.sin(e.t * 1.7); e.vx = a * 34; e.face = -1; if (e.x > e.hx + 26) e.vx = -40; if (e.x < e.hx - 26) e.vx = 40; if (!e.said && Math.abs(dx) < 260) { e.said = true; G().say(e.x, e.y - 98, 'C’est… de l’eau.', 2); } if (e.hp < 3 || Math.abs(dx) < 74 && Math.abs(dy) < 40) turn(e, 'enrage_h'); },
    draw(e) { shadow(e, 28); const f = e.face; e.face = -1; N3.DEF.enrage_h.draw(Object.assign(Object.create(e), { st: 'go', leap: false, ground: true, face: -1 })); e.face = f; },
  });

  /* ---------- l'infirmier à la sangle : il la fait tourner, il la lance, il tire ; la clé coupe ---------- */
  N3.add('sangle', {
    k: { hp: 3, w: 30, h: 82, blood: '#c23a3a', body: true, touch: 0 }, head: e => [e.x + e.face * 4, e.y - 79, 13, 11],
    armor: (e, fromX, heavy) => heavy ? 2 : 1,
    ai(e, dt, dx, dy) {
      const P = G().P, ad = Math.abs(dx), dir = Math.sign(dx) || 1;
      if (e.st === 'go') { e.face = dir; e.vx = Math.abs(dy) < 100 && ad > 190 && ad < 520 ? dir * 66 : ad < 80 ? -dir * 60 : 0; if (e.vx && (!G().footing(e.x + Math.sign(e.vx) * 22, e.y) || G().solidAt(e.x + Math.sign(e.vx) * 22, e.y - 14))) e.vx = 0; if (e.cd <= 0 && ad < 230 && near(dy) && sees(e)) { e.st = 'tell'; e.s = .7; e.vx = 0; if (Math.random() < .3) G().say(e.x, e.y - 100, 'Doucement, on ne l’abîme pas.', 1.8); } }
      else if (e.st === 'tell') { e.vx = 0; e.face = dir; if (e.s <= 0) { e.st = 'jet'; e.s = .32; } }
      else if (e.st === 'jet') { e.vx = 0; const r = (P.x - e.x) * e.face; if (r > 16 && r < 240 && P.y > e.y - 30 && P.y < e.y + 26 && !(P.slide > 0) && !P.dead && !(P.inv > 0)) { e.st = 'tire'; e.s = 1.1; G().hurt(.5); } else if (e.s <= 0) { e.st = 'go'; e.cd = 1.8; } }
      else { e.vx = 0; if (P.knife > 0) { e.st = 'tombe'; e.s = 1.1; G().burst((P.x + e.x) / 2, e.y - 44, 12, '#a8743a', 140); return; } if (e.st === 'tombe') { if (e.s <= 0) { e.st = 'go'; e.cd = 1.4; } return; } if (ad > 44 && !G().solidAt(P.x - e.face * 16, P.y - 30)) P.x -= e.face * 170 * dt; if (e.s <= 0) { if (ad < 80) G().hurt(.8); e.st = 'go'; e.cd = 2; } }
    },
    draw(e) {
      G().guard(e); if (e.dead) return; const f = e.face, t = G().T, y = e.y - 48; if (e.st === 'tell') { if (!ATLAS.garde_5_t3 && !OBJ.mid('n5_lasso', e.x + f * 10, y - 56, { flip: Math.floor(t * 14) % 2 === 1, rot: Math.sin(t * 16) * .18, sx: 1 + Math.cos(t * 16) * .08 })) for (let i = 0; i < 9; i++) { const a = t * 16 - i * .3; R(e.x + f * 16 + Math.cos(a) * 26, y - 22 + Math.sin(a) * 26, 5, 5, i ? '#8a5a34' : '#d8b060'); } warn(e, 124); }
      if (e.st === 'jet' || e.st === 'tire') { const L = e.st === 'jet' ? 240 * clamp((.32 - e.s) / .2, .1, 1) : Math.abs(G().P.x - e.x), n = Math.floor(L / 9), q = []; for (let i = 0; i <= n; i++) if (!ATLAS.garde_5_t3 || i > 2) q.push([e.x + f * (18 + i * 9), y + 6 - (ATLAS.garde_5_t3 ? 34 * Math.max(0, 1 - (i - 3) / 7) : 0) + Math.sin(i * .5 + t * 20) * (e.st === 'tire' ? 1 : 4)]); if (!OBJ.along(OBJ.has('n5_sangle') ? 'n5_sangle' : 'n5_corde_h', q, { e: 6 })) for (let i = 0; i < n; i++) R(e.x + f * (18 + i * 9), y + 4 + Math.sin(i * .5 + t * 20) * (e.st === 'tire' ? 1 : 4), 10, 4, i % 4 ? '#8a5a34' : '#d8b060'); if (e.st === 'tire') G().text('LA CLÉ !', G().P.x, G().P.y - 104, 8, '#ffd860', 'center'); }
      if (e.st === 'tombe') G().text('…', e.x, e.y - 96, 16, '#f4f1e6', 'center');
    },
  });
  /* ---------- l'infirmier à la fléchette : il souffle dans son tube ; touché, on ralentit cinq secondes ; la clé la renvoie ---------- */
  let darts = [];
  N3.add('flechette', {
    k: { hp: 2, w: 30, h: 82, blood: '#c23a3a', body: true, touch: 0 }, head: e => e.st === 'dort' ? null : [e.x + e.face * 4, e.y - 79, 13, 11],
    reset() { darts = []; N3.lent = 0; },
    ai(e, dt, dx, dy) {
      const ad = Math.abs(dx), dir = Math.sign(dx) || 1; e.vx = 0; if (e.st === 'dort') { if (e.s <= 0) { e.st = 'go'; e.cd = 1; } return; } e.face = dir;
      if (e.st === 'go') { if (ad < 110) { e.vx = -dir * 70; if (!G().footing(e.x - dir * 24, e.y) || G().solidAt(e.x - dir * 24, e.y - 14)) e.vx = 0; } if (e.cd <= 0 && ad < 460 && sees(e)) { e.st = 'tell'; e.s = .65; } }
      else if (e.s <= 0) { const x = e.x + dir * 40, y = e.y - 62, a = G().aimAt(x, y); darts.push({ x, y, vx: Math.cos(a) * 330 * G().D.shot, vy: Math.sin(a) * 330 * G().D.shot, t: 2.4 }); G().snd('rifle', e.x, { vol: .35 }); e.st = 'go'; e.cd = rnd(2.1, 3); }
    },
    tick(dt) {
      const P = G().P; N3.lent = Math.max(0, (N3.lent || 0) - dt);
      for (const d of darts) {
        d.t -= dt; d.x += d.vx * dt; d.y += d.vy * dt; if (G().solidAt(d.x, d.y)) d.t = 0;
        if (!d.back && P.knife > 0 && Math.hypot(d.x - P.x, d.y - P.y + 44) < 56) { d.back = true; d.vx = -d.vx * 1.3; d.vy = -d.vy * 1.3; d.t = 2; G().burst(d.x, d.y, 8, '#ffd860', 140); }
        else if (!d.back && !P.dead && !(P.inv > 0) && !(P.slide > 0) && Math.abs(d.x - P.x) < 11 && d.y > P.y - (P.crouch ? 50 : 74) && d.y < P.y) { d.t = 0; G().hurt(.6); N3.lent = 4; }
        else if (d.back) for (const e of G().enemies) if (!e.dead && e.type !== 'walker' && Math.abs(d.x - e.x) < 22 && d.y > e.y - 90 && d.y < e.y) { d.t = 0; if (e.type === 'flechette' || e.type === 'sangle') { e.st = e.type === 'sangle' ? 'tombe' : 'dort'; e.s = 5; } G().damage(e, 2, d.x, true); break; }
      } darts = darts.filter(d => d.t > 0);
    },
    front() { for (const d of darts) { const c = G().ctx; c.save(); c.translate(Math.round(d.x), Math.round(d.y - (d.back || !ATLAS.garde_5b_die5 ? 0 : 18 * Math.max(0, (d.t - 2.1) / .3)))); c.rotate(Math.atan2(d.vy, d.vx)); if (!OBJ.mid('n5_flechette', 0, 0, { s: .8 })) { R(-9, -2, 14, 4, INK); R(-8, -1, 9, 2, '#e8f4f4'); R(3, -1, 7, 1, '#c8ccd8'); R(-14, -3, 6, 6, '#e2443c'); } c.restore(); } if (N3.lent > 0 && !G().P.dead) { const P = G().P; for (let i = 0; i < 3; i++) { const a = G().T * 3 + i * 2.1; R(P.x + Math.cos(a) * 16 - 2, P.y - 92 + Math.sin(a) * 5, 4, 4, '#a8e0d8'); } } },
    draw(e) { const arme = !!ATLAS.garde_5b_die5; if (e.st === 'dort' && !e.dead && arme) { G().sprite('garde_5b_die5', e.x, e.y, e.face < 0); G().text('z', e.x + 14, e.y - 34 - (G().T * 14 % 14), 16, '#c8d4e0', 'center'); return; } if (e.st === 'dort' && !e.dead) { const c = G().ctx; c.save(); c.translate(e.x, e.y); c.rotate(-1.35 * e.face); c.translate(-e.x, -e.y); G().guard(e); c.restore(); G().text('z', e.x + 14, e.y - 34 - (G().T * 14 % 14), 16, '#c8d4e0', 'center'); return; } G().guard(e); if (e.dead) return; const f = e.face, y = e.y - (arme ? 80 : 58); if (!arme && !OBJ.blit('fusil_flechette', e.x + f * 2, y + 1, 0, .5, { flip: f < 0, s: .9 })) { R(e.x + (f > 0 ? 12 : -48), y - 2, 36, 6, INK); R(e.x + (f > 0 ? 13 : -47), y - 1, 34, 4, '#c8e4ea'); R(e.x + (f > 0 ? 13 : -47), y - 1, 34, 1, '#ffffff'); R(e.x + (f > 0 ? 12 : -20), y + 3, 8, 5, INK); R(e.x + (f > 0 ? 13 : -19), y + 3, 6, 4, '#7a5230'); } if (e.st === 'tell') { warn(e); OBJ.mid('n5_flechette', e.x + f * (arme ? 88 : 54), y + Math.sin(G().T * 40) * 2, { flip: f < 0, s: .7 }) || R(e.x + f * 46 - 3, y - 4 + Math.sin(G().T * 40) * 2, 6, 8, '#e2443c'); } },
  });

  /* ---------- le Gala : un couple qui valse, puis se jette ; seul, il cherche l'autre ---------- */
  const SK = '#a8b09a', V = '#2a2030', legs2 = (p, x, a, c) => { p.L([[x - 3, 58], [x - 4 - a, 72], [x - 5 - a * 1.6, 86]], 8, c); p.L([[x + 4, 58], [x + 5 + a, 72], [x + 5 + a * 1.6, 86]], 8, c); };
  const frac = (a, arm) => p => { const C = '#241f30'; p.P([[22, 44], [10, 74], [22, 70], [30, 52]], C); legs2(p, 34, a, C); p.P([[22, 28], [46, 28], [45, 60], [24, 60]], C); p.P([[35, 28], [46, 28], [44, 50], [36, 46]], '#ece8dc'); p.B(38, 36, 4, 3, '#8a2430'); p.B(37, 42, 6, 5, '#b03038'); p.L([[41, 28], [48, 28]], 3, '#ffffff'); p.E(39, 17, 9, 10, SK); p.E(35, 10, 10, 5, '#2a2430'); p.B(43, 15, 3, 3, '#ffa030'); p.B(42, 21, 6, 3, '#5a1018'); p.L([[33, 24], [30, 32]], 2, V); if (arm) { p.L([[40, 34], [54, 32], [68, 30]], 7, C); p.E(69, 30, 4, 4, '#ece8dc'); p.L([[34, 36], [50, 42], [64, 40]], 7, C); } else { p.L([[40, 34], [50, 40], [58, 34]], 7, C); p.E(59, 33, 4, 4, '#ece8dc'); } p.L([[44, 30], [49, 40]], 1, '#d8b45c'); p.E(49, 42, 2, 2, '#d8b45c'); };
  const robe = (a, arm) => p => { const C = '#b01828', D = '#7a1020'; p.P([[26, 46], [44, 46], [60 + a, 86], [12 + a, 86]], C); p.P([[26, 46], [32, 46], [26 + a, 86], [12 + a, 86]], D); p.P([[40, 50], [46, 60], [52 + a, 86], [44 + a, 86]], '#d83040'); p.P([[26, 30], [44, 30], [44, 50], [27, 50]], C); p.E(35, 29, 10, 4, SK); p.E(38, 16, 9, 10, SK); p.E(33, 11, 10, 7, '#4a2a24'); p.E(27, 14, 5, 5, '#4a2a24'); p.B(42, 14, 3, 3, '#ffa030'); p.B(41, 20, 6, 3, '#5a1018'); for (let i = 0; i < 5; i++) p.E(29 + i * 3.4, 29 + (i % 4 ? 2 : 0), 1.6, 1.6, '#ffffff'); if (arm) { p.L([[42, 34], [54, 32], [68, 28]], 6, '#ece8dc'); p.L([[36, 36], [52, 42], [64, 38]], 6, '#ece8dc'); } else { p.L([[42, 34], [50, 42], [58, 36]], 6, '#ece8dc'); } };
  for (let i = 0; i < 4; i++) { const a = Math.sin(i * 1.57) * 6; KIT.define('gala_h_p' + i, 78, 92, 34, 88, frac(a, 0)); KIT.define('gala_f_p' + i, 78, 92, 34, 88, robe(a, 0)); }
  KIT.define('gala_h_pa', 78, 92, 34, 88, frac(9, 1)); KIT.define('gala_f_pa', 78, 92, 34, 88, robe(-8, 1));
  function gala(e, dt, dx, dy) {
    const ad = Math.abs(dx), dir = Math.sign(dx) || 1, m = e.mate; if (e.bit && G().T - e.bit < .9) { e.vx = -e.face * 70; return; }
    if (e.st === 'valse') { const a = G().T * 2.2 + e.ph, x = e.cx + Math.cos(a) * 26; e.vx = 0; e.x = x; e.face = -Math.sign(Math.cos(a)) || 1; e.z = Math.sin(a); if (e.hp < e.k.hp || m.hp < m.k.hp || ad < (e.inArena ? 330 : 210) && near(dy) && sees(e)) { for (const o of [e, m]) { o.st = 'tell'; o.s = o === e ? .6 : 1.15; o.z = 0; } } return; }
    if (m && m.dead && !e.seul) { e.seul = true; e.st = 'cherche'; e.s = 1.9; e.vx = 0; G().say(e.x, e.y - 98, 'Où est… ?', 1.4); }
    if (e.st === 'cherche') { e.vx = Math.sin(e.t * 4) * 30; e.face = Math.sin(e.t * 4) > 0 ? 1 : -1; if (e.s <= 0) e.st = 'go'; }
    else if (e.st === 'go') { e.face = dir; e.vx = ad > 150 && Math.abs(dy) < 120 ? dir * 120 : ad < 90 ? -dir * 70 : 0; if (e.vx && !G().footing(e.x + Math.sign(e.vx) * 24, e.y)) e.vx = 0; if (e.cd <= 0 && ad < 250 && near(dy)) { e.st = 'tell'; e.s = .5; } }
    else if (e.st === 'tell') { e.vx = 0; e.face = dir; if (e.s <= 0) { e.st = 'saute'; e.s = .8; e.vy = -300; e.vx = dir * clamp(ad * 1.6, 180, 340); e.leap = true; e.ground = false; } }
    else if (e.st === 'saute') { if (e.ground && !e.leap || e.s <= 0) { e.st = 'go'; e.cd = rnd(1.3, 2.2); } }
  }
  for (const t of ['gala_h', 'gala_f']) N3.add(t, {
    k: { hp: 3, w: 32, h: 80, blood: '#7a2430', body: true, touch: 1.4, bite: true }, ai: gala, head: e => [e.x + e.face * 5, e.y - 72, 12, 11],
    draw(e) { shadow(e, 30); const v = e.st === 'valse', a = e.st === 'saute' || e.st === 'tell', n = t + (a ? '_a' + (e.st === 'tell' ? 0 : 1 + step(e, 6, 2)) : step(e, v ? 5 : 9, 6)); if (!art([e.dead ? t + '_d0' : n, t + '0'], e, { rot: e.dead ? fall(e) * .6 : 0 })) K.blit(t + (a ? '_pa' : '_p' + step(e, v ? 5 : 9, 4)), e.x, e.y, { flip: e.face < 0, flash: lit(e), rot: e.dead ? fall(e) : e.st === 'saute' ? .3 * e.face : 0 }); if (e.st === 'tell') warn(e); },
  });
  /* posé d'un bloc : le premier devient lui, et elle arrive avec */
  N3.add('gala', { k: { hp: 3, w: 32, h: 80, blood: '#7a2430', body: true, touch: 0 }, ai(e) { const h = e, f = G().makeEnemy('gala_f', e.x + 40, e.y, { zone: e.zone, awake: true, inArena: e.inArena, st: 'valse', ph: Math.PI, cx: e.x }); h.type = 'gala_h'; h.k = N3.KINDS.gala_h; h.st = 'valse'; h.ph = 0; h.cx = e.x; h.mate = f; f.mate = h; G().enemies.push(f); }, draw() {} });

  /* ---------- la Danseuse : rien ne la touche quand elle tourne ; après, elle a le vertige ---------- */
  const tutu = f => p => { const T1 = '#ece2c4', T2 = '#c8b88c'; if (f === 3) { p.L([[44, 58], [30, 80], [22, 90]], 6, '#e8d8cc'); p.L([[50, 58], [58, 76], [66, 90]], 6, '#e8d8cc'); } else { p.L([[47, 56], [47, 74], [46, 92]], 6, '#e8d8cc'); p.L(f === 2 ? [[50, 56], [66, 66], [50, 76]] : [[50, 56], [56, 74], [52, 90]], 6, '#d8c4b8'); p.P([[43, 88], [50, 88], [48, 98], [45, 98]], '#d88a90'); } p.E(47, 55, 34, 7, T2); p.E(47, 52, 32, 6, T1); for (let i = 0; i < 7; i++) p.L([[47, 50], [18 + i * 10, 57]], 1, '#fff8e4'); p.P([[39, 32], [56, 32], [53, 52], [42, 52]], T1); p.E(48, 19, 8, 9, SK); p.E(44, 13, 9, 6, '#3a2a24'); p.E(40, 6, 5, 5, '#3a2a24'); p.L([[37, 16], [32, 26]], 2, '#3a2a24'); p.B(52, 17, 3, 3, '#ffa030'); const A = f === 0 ? [[[40, 34], [30, 20], [40, 4]], [[55, 34], [64, 20], [54, 4]]] : f === 3 ? [[[40, 34], [30, 44], [26, 56]], [[55, 34], [64, 44], [66, 56]]] : [[[40, 34], [22, 32], [4, 34]], [[55, 34], [72, 32], [90, 34]]]; for (const q of A) { p.L(q, 5, SK); p.L([q[0], q[1]], 1, V); } };
  for (let i = 0; i < 4; i++) KIT.define('danseuse_p' + i, 96, 102, 47, 98, tutu(i));
  N3.add('danseuse', {
    k: { hp: 16, w: 36, h: 84, blood: '#7a2430', body: true, touch: 0, bite: true, heavy: true }, head: e => e.st === 'tourne' ? null : [e.x + e.face * 3, e.y - 78, 12, 11],
    armor: e => e.st === 'tourne' ? 0 : e.st === 'vertige' ? 1.6 : 1,
    ai(e, dt, dx) {
      const dir = Math.sign(dx) || 1, A = G().arena; e.touch = e.st === 'tourne' ? 1.4 : 0;
      if (e.st === 'go') { e.face = dir; e.vx = dir * 40; if (e.cd <= 0) { e.st = 'pointe'; e.s = .9; e.vx = 0; } }
      else if (e.st === 'pointe') { e.vx = 0; e.face = dir; if (e.s <= 0) { e.st = 'tourne'; e.s = 2.6; e.go = dir; } }
      else if (e.st === 'tourne') { if (A && (e.x > A.x1 - 40 && e.go > 0 || e.x < A.x0 + 40 && e.go < 0) || (e.x - G().P.x) * e.go > 190) e.go = -e.go; e.vx += (e.go * 270 - e.vx) * Math.min(1, dt * 3.4); if (Math.random() < .4) G().parts.push({ x: e.x + rnd(-30, 30), y: e.y - 3, vx: rnd(-90, 90), vy: -40, g: 160, life: .4, color: '#c8b88c', size: 2 }); if (e.s <= 0) { e.st = 'vertige'; e.s = 2.3; } }
      else { e.vx = Math.sin(e.t * 5) * 34; if (e.s <= 0) { e.st = 'go'; e.cd = .9; } }
    },
    draw(e) {
      shadow(e, 34); const st = e.st, y = e.y; if (e.dead) { if (art(['danseuse0'], e)) return; K.blit(ATLAS.danseuse_d0 ? 'danseuse_d0' : 'danseuse_p3', e.x, y, { flip: e.face < 0, rot: Math.min(1.4, e.die * 1.6), sy: Math.max(.5, 1 - e.die * .5) }); return; }
      if (st === 'tourne') { const s = Math.sin(e.t * 22), c = G().ctx; for (let i = 0; i < 3; i++) { c.globalAlpha = .28; c.strokeStyle = '#fff8e4'; c.lineWidth = 2; c.beginPath(); c.ellipse(e.x, y - 50 - i * 9, 48 - i * 4, 8, 0, e.t * 14 + i * 2, e.t * 14 + i * 2 + 2.4); c.stroke(); } c.globalAlpha = 1; if (ATLAS.danseuse_t0) { K.blit('danseuse_t' + step(e, 26, 8), e.x, y, { flash: lit(e) }); return; } K.blit(ATLAS.danseuse_s0 ? 'danseuse_s0' : 'danseuse_p2', e.x, y, { flash: lit(e), sx: Math.abs(s) < .15 ? .15 * Math.sign(s || 1) : s, sy: 1 }); return; }
      if (!art([st === 'pointe' ? 'danseuse_t0' : st === 'vertige' ? 'danseuse_v' + step(e, 4, 3) : 'danseuse' + step(e, 6, 6)], e)) K.blit(st === 'pointe' ? 'danseuse_p0' : st === 'vertige' ? 'danseuse_p3' : 'danseuse_p1', e.x, y - (st === 'go' ? Math.abs(Math.sin(e.t * 9)) * 3 : 0), { flip: e.face < 0, flash: lit(e), rot: st === 'vertige' ? Math.sin(e.t * 5) * .16 : 0 });
      if (st === 'pointe') warn(e, 112); if (st === 'vertige') for (let i = 0; i < 3; i++) R(e.x + Math.cos(e.t * 5 + i * 2.1) * 20 - 2, y - 100 + Math.sin(e.t * 5 + i * 2.1) * 6, 5, 5, '#ffd860');
    },
  });
  /* ---------- le Masque : il salue, puis il ne rate pas. Tirer pendant le salut ---------- */
  const mask = s => p => { const C = '#1c1826'; if (s === 1) { p.L([[34, 52], [32, 88]], 8, C); p.L([[42, 52], [42, 88]], 8, '#262032'); p.P([[24, 34], [44, 30], [48, 54], [30, 58]], C); p.P([[20, 40], [28, 36], [24, 70], [12, 72]], C); p.E(54, 34, 9, 10, '#e0b8a0'); p.E(50, 28, 9, 6, '#2a2430'); p.B(56, 29, 8, 7, '#ffffff'); p.B(60, 32, 3, 2, INK); p.L([[44, 38], [52, 50], [46, 58]], 6, C); p.E(46, 58, 4, 4, '#ffffff'); }
    else { p.L([[34, 52], [32, 88]], 8, C); p.L([[42, 52], [44, 88]], 8, '#262032'); p.P([[24, 26], [48, 26], [46, 58], [28, 58]], C); p.P([[24, 34], [30, 40], [24, 74], [14, 72]], C); p.P([[38, 26], [47, 26], [45, 42], [40, 40]], '#ffffff'); p.E(40, 15, 9, 10, '#e0b8a0'); p.E(36, 8, 9, 5, '#2a2430'); p.B(41, 9, 8, 8, '#ffffff'); p.B(45, 12, 3, 2, INK); if (s === 2) { p.L([[42, 34], [58, 31], [70, 30]], 6, C); p.L([[70, 28], [92, 27]], 4, '#8a7450'); p.B(68, 28, 6, 8, '#5a3a24'); } else p.L([[42, 34], [48, 46], [44, 58]], 6, C); } };
  for (let i = 0; i < 3; i++) KIT.define('masque_p' + i, 98, 92, 36, 88, mask(i));
  N3.add('masque', {
    k: { hp: 3, w: 32, h: 86, blood: '#c23a3a', body: true, touch: 0 }, head: e => e.st === 'salut' ? [e.x + e.face * 20, e.y - 56, 13, 12] : [e.x + e.face * 5, e.y - 74, 12, 11], armor: e => e.st === 'salut' ? 2 : 1,
    ai(e, dt, dx, dy) {
      const P = G().P, dir = Math.sign(dx) || 1; e.vx = 0;
      if (e.st === 'go') { e.face = dir; if (e.cd <= 0 && Math.hypot(dx, dy) < 560 && sees(e)) { e.st = 'salut'; e.s = 1; if (!e.dit) { e.dit = true; G().say(e.x, e.y - 98, 'Monsieur.', 1.2); } } }
      else if (e.st === 'salut') { if (e.s <= 0) { e.st = 'vise'; e.s = .55; e.face = dir; } }
      else if (e.st === 'vise') { if (e.s > .22) { e.tx = P.x; e.ty = P.y - (P.crouch ? 26 : 42); e.face = dir; } if (e.s <= 0) { const x = e.x + e.face * 56, y = e.y - 60; G().shootAt(x, y, 560, Math.atan2(e.ty - y, e.tx - x), { tracer: true, r: 4 }); G().snd('snipe', x); e.kick = .15; e.st = 'go'; e.cd = rnd(2.2, 3.2); } }
    },
    draw(e) { shadow(e, 30); const s = e.st, i = s === 'salut' ? 1 : s === 'vise' ? 2 : 0; if (!art([e.dead ? 'masque_d0' : [Math.abs(e.vx) > 5 ? 'masque' + step(e, 8, 6) : 'masque0', 'masque_s' + step(e, 5, 3), 'masque_t1'][i], 'masque0'], e, { rot: e.dead ? fall(e) * .5 : 0 })) K.blit('masque_p' + i, e.x, e.y, { flip: e.face < 0, flash: lit(e), rot: e.dead ? fall(e) : 0 }); if (e.dead) return; if (s === 'salut') G().text('▼', e.x + e.face * 14, e.y - 82 + Math.sin(e.t * 8) * 3, 16, '#ffd860', 'center'); if (s === 'vise') { const c = G().ctx; c.globalAlpha = e.s < .22 ? .9 : .5; c.strokeStyle = '#ff3a30'; c.lineWidth = 1; c.beginPath(); c.moveTo(e.x + e.face * 56, e.y - 60); c.lineTo(e.tx, e.ty); c.stroke(); c.globalAlpha = 1; } },
  });
  /* ---------- le Machiniste : une poulie tourne au-dessus de Vincent, puis le sac tombe ; un sac qu'on touche se vide ---------- */
  let sacs = [];
  const mach = f => p => { const C = '#26242e', a = Math.sin(f * 1.6) * 8; p.L([[32, 54], [32 - a, 70], [32 - a * 1.4, 84]], 8, C); p.L([[40, 54], [40 + a, 70], [40 + a * 1.4, 84]], 8, '#302e3a'); p.P([[24, 26], [46, 26], [45, 58], [27, 58]], C); p.E(27, 32, 9, 12, '#b89058'); p.E(27, 32, 4, 7, C); p.L([[24, 40], [36, 54]], 2, '#d8b878'); p.E(39, 16, 8, 9, '#c89070'); p.B(30, 6, 17, 6, '#3a3844'); p.B(44, 10, 8, 3, '#3a3844'); p.B(43, 15, 2, 3, INK); p.B(40, 21, 6, 2, '#5a3a30'); if (f === 9) p.L([[42, 32], [54, 20], [56, 4]], 6, C); else p.L([[42, 32], [50, 42], [56, 36]], 6, C); };
  for (let i = 0; i < 4; i++) KIT.define('machiniste_p' + i, 70, 90, 35, 86, mach(i)); KIT.define('machiniste_pt', 70, 90, 35, 86, mach(9));
  N3.add('machiniste', {
    k: { hp: 2, w: 30, h: 80, blood: '#c23a3a', body: true, touch: 0 }, head: e => [e.x + e.face * 4, e.y - 72, 12, 11], reset() { sacs = []; },
    ai(e, dt, dx, dy) { const P = G().P; e.go ??= 1; if (e.st === 'go') { const x = e.x + e.go * 20; if (!G().footing(x, e.y) || G().solidAt(x, e.y - 20)) e.go = -e.go; e.face = e.go; e.vx = e.go * 95; if (e.cd <= 0 && Math.abs(dx) < 340 && dy > -30 && dy < 260 && G().onView(e.x, e.y - 40, 0)) { e.st = 'coupe'; e.s = .7; e.vx = 0; sacs.push({ x: P.x + clamp(P.vx * .45, -90, 90), y: P.y - 190, sol: P.y, t: 1.05, vy: 0 }); } } else { e.vx = 0; e.face = Math.sign(dx) || 1; if (e.s <= 0) { e.st = 'go'; e.cd = rnd(1.7, 2.6); } } },
    tick(dt) { const P = G().P; for (const s of sacs) { if (s.t > 0) { s.t -= dt; continue; } s.vy += 1100 * dt; s.y += s.vy * dt; if (!s.hit && Math.abs(s.x - P.x) < 26 && s.y > P.y - (P.crouch ? 50 : 76) && s.y - 30 < P.y) { s.hit = true; G().hurt(1.3); } if (G().solidAt(s.x, s.y) || s.y > s.sol + 4 && G().footing(s.x, s.y)) { s.gone = true; G().shake = Math.max(G().shake, 4); G().burst(s.x, s.y - 4, 24, '#c8a868', 170, 500, .6, 3); } if (s.y > s.sol + 700) s.gone = true; } sacs = sacs.filter(s => !s.gone); },
    bullet(b) { for (const s of sacs) if (!s.gone && !(s.t > .3) && Math.abs(b.x - s.x) < 16 && Math.abs(b.y - s.y + 16) < 24) { s.gone = true; G().burst(s.x, s.y - 14, 26, '#d8bc80', 130, 500, .7, 3); return true; } return false; },
    front() { for (const s of sacs) { if (s.t > 0) { const a = G().T * 14; if (!OBJ.mid('poulie', s.x, s.y - 142)) { R(s.x - 9, s.y - 46, 18, 18, INK); R(s.x - 7, s.y - 44, 14, 14, '#8a6a40'); } R(s.x + Math.cos(a) * 5 - 1, s.y - 37 + Math.sin(a) * 5 - 1, 3, 3, '#ffd860'); } OBJ.colY('n5_corde', s.x, s.y - 140, s.y - 28) || R(s.x - 1, s.y - 40, 2, 14, '#b89058'); K.blit('sac_p', s.x + (s.t > 0 ? Math.sin(G().T * 24) * 2 : 0), s.y); const c = G().ctx; c.globalAlpha = .55; R(s.x - 20, s.sol - 2, 40, 4, s.t > 0 && Math.floor(G().T * 12) % 2 ? '#ff5a40' : '#000000'); c.globalAlpha = 1; } },
    draw(e) { shadow(e, 28); const co = e.st === 'coupe'; if (!art([e.dead ? 'machiniste_d0' : co ? 'machiniste_c' + step(e, 6, 3) : 'machiniste' + step(e, 11, 6), 'machiniste0'], e, { rot: e.dead ? fall(e) * .5 : 0 })) K.blit(co ? 'machiniste_pt' : 'machiniste_p' + step(e, 11, 4), e.x, e.y, { flip: e.face < 0, flash: lit(e), rot: fall(e) }); if (co && !e.dead) { OBJ.colY('n5_corde', e.x + e.face * 20, e.y - 176, e.y - 60) || R(e.x + e.face * 20, e.y - 150, 2, 70, '#b89058'); warn(e, 98); } },
  });
  KIT.define('sac_p', 34, 40, 17, 38, p => { p.E(17, 24, 13, 14, '#a8854c'); p.P([[11, 12], [23, 12], [20, 4], [14, 4]], '#8a6a3a'); p.B(10, 12, 14, 3, '#5a4424'); p.L([[10, 24], [24, 26]], 2, '#8a6a3a'); });
}
