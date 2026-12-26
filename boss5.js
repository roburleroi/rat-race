/* Niveau 5 : NADÈGE (mini boss, le couloir de velours) et LE FANTÔME (gros boss : le lac, puis les cordages et la scène). */
'use strict';
{
  const K = N3.kit, { px, rnd, clamp, INK, R } = K, G = () => K.G, lit = e => e.flash > 0;
  const mark = (e, up = 120) => G().text('▼', e.x, e.y - up + Math.sin(e.t * 8) * 4, 16, '#ffd860', 'center'), warn = (e, up = 124) => G().text('!', e.x + e.face * 16, e.y - up, 32, '#ff6a50', 'center');
  const SK = '#d8a088', live = t => G().enemies.find(o => o.type === t && !o.dead);

  /* ---------- le fauteuil rouge à roulettes ---------- */
  KIT.define('fauteuil_p', 66, 74, 33, 71, p => { p.P([[12, 8], [28, 4], [30, 46], [14, 50]], '#a01828'); p.P([[15, 12], [25, 9], [26, 42], [17, 44]], '#d02c3c'); p.B(14, 42, 40, 12, '#a01828'); p.B(16, 42, 36, 5, '#d83c48'); p.B(48, 30, 8, 16, '#8a5a34'); p.B(20, 29, 34, 6, '#a8743a'); p.L([[18, 54], [14, 66]], 4, '#4a4450'); p.L([[50, 54], [54, 66]], 4, '#4a4450'); p.E(14, 66, 5, 5, '#3a3844'); p.E(54, 66, 5, 5, '#3a3844'); p.E(14, 66, 2, 2, '#c8ccd8'); p.E(54, 66, 2, 2, '#c8ccd8'); p.L([[28, 35], [40, 40], [52, 35]], 3, '#5a3a24'); p.B(38, 37, 5, 5, '#d8b45c'); for (let i = 0; i < 3; i++) p.B(20, 16 + i * 9, 2, 2, '#f0a050'); });
  const nadege = m => p => { const W_ = '#eceef0', W2 = '#c4ccd4', B = '#4a6a80'; if (m === 3) { p.L([[46, 74], [66, 78], [68, 104]], 13, B); p.L([[40, 78], [58, 84], [58, 106]], 13, B); p.P([[24, 40], [50, 38], [54, 80], [22, 82]], W_); } else { const a = m === 1 ? 9 : 0; p.L([[34, 74], [30 - a, 92], [28 - a, 106]], 14, B); p.L([[46, 74], [50 + a, 92], [54 + a, 106]], 14, B); p.P([[20, 38], [54, 36], [58, 90], [20, 92]], W_); p.P([[20, 38], [30, 38], [28, 92], [20, 92]], W2); p.L([[24, 64], [54, 62]], 4, '#a83038'); }
    p.E(37, 38, 20, 10, B); p.E(44, 20, 12, 14, SK); p.E(40, 11, 13, 8, '#6a4a34'); p.E(31, 18, 5, 8, '#6a4a34'); p.B(50, 18, 3, 3, INK); p.B(48, 27, 7, 2, '#8a4a40'); p.B(43, 8, 12, 5, '#eceef0'); p.B(48, 9, 3, 3, '#d83c48');
    if (m === 2) { p.L([[40, 44], [30, 26], [40, 8]], 12, SK); p.L([[50, 46], [60, 56], [66, 50]], 11, SK); } else if (m === 3) { p.L([[40, 46], [54, 66], [66, 72]], 11, SK); } else { p.L([[38, 46], [58, 56], [76, 58]], 12, SK); p.L([[48, 46], [66, 60], [80, 62]], 10, '#c89078'); } };
  for (let i = 0; i < 4; i++) KIT.define('nadege_p' + i, 92, 112, 40, 108, nadege(i));

  /* ========== NADÈGE : elle pousse, il roule, elle va le rechercher. Prise dans la sangle, la clé coupe ========== */
  let fau = [], cut = 0;                                    // les fauteuils : { x, v, who }
  N3.add('nadege', {
    k: { hp: 96, w: 46, h: 104, blood: '#c23a3a', heavy: true, boss: true, body: true, label: 'NADÈGE', touch: 0 }, reset() { fau = []; cut = 0; },
    spawn: A => { const x = A.x1 - 120; fau = [{ x: x - 56, v: 0, mine: true }]; return G().makeEnemy('nadege', x, A.floor, { st: 'mots', s: 2.2, awake: true, inArena: true, face: -1, n: 0, ground: true }); },
    armor: (e, fromX) => e.st === 'souffle' ? 1.7 : e.main && (fromX - e.x) * e.face > 0 ? .3 : 1,
    head: e => e.main ? null : [e.x + e.face * 5, e.y - 88, 15, 14],
    ai(e, dt, dx, dy) {
      const A = G().arena, P = G().P; if (!A) { e.vx = 0; return; } const c = fau[0], dir = Math.sign(dx) || 1, rage = e.hp < e.k.hp * .5; e.vx = 0; e.main = c && c.who === e;
      if (e.main) { c.x = e.x + e.face * 56; c.v = 0; }
      if (e.st === 'mots') { e.face = dir; c.who = e; if (!e.dit) { e.dit = true; G().say(e.x, e.y - 116, 'Asseyez-vous.', 2); } if (e.s <= 0) { e.st = 'marche'; e.s = 1; } }
      else if (e.st === 'marche') {                        // elle avance derrière son fauteuil
        e.face = dir; if (!e.main) { e.st = 'cherche'; return; } if (Math.abs(dx) > 260) e.vx = dir * 78; if (e.s <= 0) { e.n++; if (e.n % 3 === 0) { e.st = 'tourne'; e.s = .9; } else { e.st = 'elan'; e.s = .8; } }
      } else if (e.st === 'elan') { e.face = e.s > .3 ? dir : e.face; if (e.main) c.x -= e.face * 14 * (1 - e.s / .8); if (e.s <= 0) { c.who = null; c.v = e.face * (rage ? 500 : 430); e.main = false; e.st = 'cherche'; e.s = 1.1; G().shake = 5; G().snd('brakes', e.x, { vol: .3 }); } }
      else if (e.st === 'cherche') {                       // le fauteuil est loin : elle est à découvert
        if (e.s > 0) { e.face = dir; } else { const d = Math.sign(c.x - e.x) || 1; e.face = d; e.vx = d * (rage ? 150 : 128); if (Math.abs(c.x - e.x) < 58 && Math.abs(c.v) < 60) { c.who = e; e.face = dir; e.st = 'marche'; e.s = rage ? .5 : .9; } }
      } else if (e.st === 'tourne') { e.face = dir; if (e.s <= 0) { e.st = 'lance'; e.s = .36; } }
      else if (e.st === 'lance') { const r = (P.x - e.x) * e.face; if (r > 20 && r < 330 && P.y > A.floor - 34 && !(P.slide > 0) && !(P.inv > 0) && !P.dead) { e.st = 'tire'; e.s = 3; cut = 0; G().snd('wrench', P.x); } else if (e.s <= 0) { e.st = 'souffle'; e.s = 1.9; } }
      else if (e.st === 'tire') {
        P.vx = 0; P.inv = Math.max(P.inv, .05); if (Math.abs(dx) > 74) P.x -= e.face * 128 * dt; if (P.knife <= 0 && G().pressed.fire) P.knife = .24; if (G().pressed.fire || G().pressed.jump) { cut++; G().burst((P.x + e.x) / 2, e.y - 54, 8, '#a8743a', 130); }
        if (cut >= 3) { e.st = 'souffle'; e.s = 2.6; P.inv = .8; G().shake = 6; } else if (Math.abs(dx) <= 78) { P.inv = 0; G().hurt(1.8); P.vx = e.face * 300; P.vy = -300; P.ground = false; P.on = null; e.st = 'souffle'; e.s = 1; }
      } else if (e.st === 'souffle') { if (e.s <= 0) { e.st = 'marche'; e.s = .7; } }
      if (rage && !e.renfort) { e.renfort = true; for (const s of ['l', 'r']) A.queue.push({ t: .5, side: s, type: s === 'l' ? 'sangle' : 'flechette', x: s === 'l' ? A.x0 + 40 : A.x1 - 40, y: A.floor }); fau.push({ x: A.x1 + 140, v: 0, wait: 4 }); }
      const f2 = fau[1]; if (f2 && f2.v === 0) { f2.wait -= dt; if (f2.wait <= 0) { const s = P.x > (A.x0 + A.x1) / 2 ? 1 : -1; f2.x = s > 0 ? A.x0 - 50 : A.x1 + 50; f2.v = s * 330; f2.libre = true; f2.wait = rnd(6, 8); } }
    },
    tick(dt) {
      const A = G().arena, P = G().P; for (const f of fau) {
        if (f.who || !f.v) continue; f.x += f.v * dt; if (Math.random() < .5) G().parts.push({ x: f.x, y: px(46) - 2, vx: -f.v * .1, vy: -40, g: 220, life: .3, color: '#c8b8a0', size: 2 });
        if (!f.libre && A) { f.v *= 1 - dt * .55; if (f.x < A.x0 + 40 || f.x > A.x1 - 40) { f.x = clamp(f.x, A.x0 + 40, A.x1 - 40); f.v *= -.35; G().shake = 6; } if (Math.abs(f.v) < 40) f.v = 0; } else if (A && (f.x < A.x0 - 90 || f.x > A.x1 + 90)) f.v = 0;
        if (Math.abs(f.v) > 110 && Math.abs(P.x - f.x) < 34 && P.y > px(46) - 48 && !(P.inv > 0) && !P.dead) { G().hurt(1.8); P.vx = Math.sign(f.v) * 260; P.vy = -260; P.ground = false; P.on = null; }
        for (const o of G().enemies) if (!o.dead && !o.k.boss && Math.abs(f.v) > 200 && Math.abs(o.x - f.x) < 30 && Math.abs(o.y - px(46)) < 30) G().damage(o, 9, f.x, true);
      }
    },
    killed(e) { e.vx = 0; const f = fau[0]; if (f) { f.x = e.x; f.v = 0; f.who = null; } fau.length = 1; N3.cur.assise?.(e.x); for (const o of G().enemies) if (!o.dead && o !== e && o.inArena) { o.st = 'go'; o.cd = 99; G().kill(o); } },
    draw(e) {
      if (e.dead) return; const st = e.st, f = e.face, y = e.y; R(e.x - 24, y - 1, 48, 3, '#00000066'); const m = st === 'tourne' || st === 'lance' ? 2 : st === 'cherche' && e.s <= 0 && Math.floor(e.t * 8) % 2 ? 1 : 0, real = { 0: 'nadege' + (Math.abs(e.vx) > 5 ? Math.floor(e.t * 8) % 6 : 0), 1: 'nadege' + Math.floor(e.t * 8) % 6, 2: 'nadege_a' + (st === 'lance' ? 1 : 0) }[m === 1 || st === 'tire' ? (st === 'tire' ? 2 : 1) : m];
      const bent = st === 'souffle' ? .16 + Math.sin(e.t * 6) * .04 : st === 'elan' ? -.1 : 0; if (ATLAS[real] || ATLAS.nadege0) K.blit(ATLAS[real] ? real : 'nadege0', e.x, y, { flip: f < 0, flash: lit(e), rot: bent * f }); else K.blit('nadege_p' + (st === 'marche' && Math.floor(e.t * 6) % 2 && e.vx ? 1 : m), e.x, y, { flip: f < 0, flash: lit(e), rot: bent * f });
      const t = G().T, hx = e.x + f * 6, hy = y - 112; if (st === 'tourne' && OBJ.mid('n5_lasso', hx, hy, { s: 1.35, flip: Math.floor(t * 14) % 2 === 1, rot: Math.sin(t * 15) * .14 })) ; else if (st === 'tourne') for (let i = 0; i < 12; i++) { const a = t * 15 - i * .28; R(hx + Math.cos(a) * 38 - 3, hy + Math.sin(a) * 16 - 3, 6, 6, i ? '#8a5a34' : '#d8b060'); }
      if (st === 'lance' || st === 'tire') { const L = st === 'lance' ? 330 * clamp((.36 - e.s) / .2, .1, 1) : Math.abs(G().P.x - e.x), n = Math.floor(L / 10), q = []; for (let i = 0; i <= n; i++) q.push([e.x + f * (24 + i * 10), y - 49 + Math.sin(i * .5 + t * 18) * (st === 'tire' ? 1.5 : 5)]); if (!OBJ.along('n5_corde_h', q)) for (let i = 0; i < n; i++) R(e.x + f * (24 + i * 10), y - 52 + Math.sin(i * .5 + t * 18) * (st === 'tire' ? 1.5 : 5), 11, 6, i % 4 ? '#8a5a34' : '#d8b060'); }
      if (st === 'tire') G().text('LA CLÉ !', G().P.x, G().P.y - 106, 16, Math.floor(t * 8) % 2 ? '#ffd860' : '#ff6a50', 'center'); if (st === 'elan' || st === 'tourne') warn(e, 122); if (st === 'souffle' || st === 'cherche' && e.s > 0) mark(e, 124);
    },
    front() { for (const f of fau) { if (N3.cur.assis?.() && f === fau[0]) continue; if (!G().onView(f.x, px(46) - 30, 60)) continue; const g = f.who ? f.who.face : Math.sign(f.v) || 1; R(f.x - 30, px(46) - 1, 60, 3, '#00000066'); K.blit(ATLAS.fauteuil0 ? 'fauteuil0' : 'fauteuil_p', f.x, px(46), { flip: g < 0, rot: Math.abs(f.v) > 60 ? Math.sin(G().T * 40) * .03 : 0 }); if (Math.abs(f.v) > 200) for (let i = 0; i < 4; i++) R(f.x - g * (40 + i * 16), px(46) - 14 - i * 12, 14, 2, '#ffffff66'); }
      const f2 = fau[1]; if (f2 && f2.v === 0 && f2.wait < 1.1 && G().arena) { const s = G().P.x > (G().arena.x0 + G().arena.x1) / 2 ? 1 : -1, x = s > 0 ? Math.max(G().arena.x0, G().camX) + 24 : Math.min(G().arena.x1, G().camX + G().W) - 24; if (Math.floor(G().T * 8) % 2) G().text(s > 0 ? '→' : '←', x, px(46) - 24, 32, '#ff6a50', 'center'); } },
  });

  /* ---------- le Fantôme : une cape taillée dans un rideau, un demi-masque fendu, deux longs bras bandés ---------- */
  const CP = '#a81c2c', C2 = '#701020', C3 = '#d83c48', BD = '#d8d0bc', BK = '#1a1622';
  const headF = (p, x, y) => { p.E(x, y, 9, 11, '#c8a898'); p.E(x - 5, y - 8, 11, 7, '#2a2028'); p.L([[x - 12, y - 6], [x - 16, y + 12]], 4, '#2a2028'); p.P([[x - 1, y - 9], [x + 9, y - 8], [x + 10, y + 2], [x + 2, y + 3]], '#ffffff'); p.L([[x + 4, y - 8], [x + 6, y - 2], [x + 4, y + 3]], 1, INK); p.B(x + 5, y - 4, 3, 2, INK); p.B(x + 3, y + 7, 5, 1, '#6a3a38'); };
  const armF = (p, q) => { p.L(q, 8, BD); for (let i = 0; i < q.length - 1; i++) for (let k = 1; k < 4; k++) { const u = k / 4, x = q[i][0] + (q[i + 1][0] - q[i][0]) * u, y = q[i][1] + (q[i + 1][1] - q[i][1]) * u; p.L([[x - 3, y - 3], [x + 3, y + 3]], 1, '#9a8f78'); } const e = q[q.length - 1]; p.E(e[0], e[1], 4, 4, '#c8a898'); };
  const cape = (p, l, r) => { p.P([[46, 30], [66, 30], [78 + r, 96], [28 - l, 100]], CP); for (let i = 0; i < 5; i++) p.L([[50 + i * 4, 34], [30 - l + i * (12 + (l + r) * .16), 98]], 3, i % 2 ? C2 : C3); };
  KIT.define('fantome_barque', 130, 120, 56, 104, p => { cape(p, 4, -6); p.P([[48, 32], [64, 32], [62, 90], [48, 90]], BK); headF(p, 58, 18); armF(p, [[50, 38], [64, 54], [82, 48]]); armF(p, [[60, 38], [78, 40], [88, 30]]); });
  KIT.define('fantome_leve', 130, 120, 56, 104, p => { cape(p, 10, 0); p.P([[48, 32], [64, 32], [62, 90], [48, 90]], BK); headF(p, 58, 20); armF(p, [[50, 38], [52, 18], [64, 2]]); armF(p, [[62, 38], [72, 20], [74, 4]]); });
  KIT.define('fantome_corde', 130, 130, 60, 40, p => { cape(p, 22, 10); p.L([[54, 84], [44, 104], [52, 118]], 9, BK); p.L([[60, 84], [66, 104], [58, 120]], 9, BK); p.P([[48, 32], [64, 32], [62, 88], [50, 88]], BK); headF(p, 60, 20); armF(p, [[54, 38], [56, 20], [62, 4]]); armF(p, [[62, 38], [78, 44], [92, 36]]); });
  for (let i = 0; i < 2; i++) KIT.define('fantome_marche' + i, 130, 110, 56, 106, p => { const a = i ? 9 : -5; p.L([[52, 74], [46 - a, 90], [44 - a, 104]], 9, BK); p.L([[60, 74], [64 + a, 90], [66 + a, 104]], 9, '#241e2e'); cape(p, 8 + i * 5, -12); p.P([[48, 32], [64, 32], [62, 78], [48, 78]], BK); headF(p, 60, 18); armF(p, [[52, 40], [72, 44], [94, 40]]); armF(p, [[62, 40], [80, 38], [100, 34]]); });
  KIT.define('fantome_cape', 130, 110, 56, 106, p => { p.P([[30, 14], [78, 8], [96, 50], [88, 104], [20, 106], [16, 52]], CP); for (let i = 0; i < 7; i++) p.L([[36 + i * 7, 14], [22 + i * 11, 104]], 4, i % 2 ? C2 : C3); headF(p, 60, 12); });
  KIT.define('fantome_genoux', 130, 90, 56, 86, p => { cape(p, 24, 14); p.P([[46, 30], [64, 30], [66, 76], [46, 76]], BK); p.L([[50, 72], [72, 82]], 11, BK); headF(p, 60, 18); armF(p, [[52, 38], [70, 52], [92, 50]]); armF(p, [[62, 38], [80, 44], [102, 40]]); });
  const NOMS = { fantome_barque: 'fantome0', fantome_leve: 'fantome_t0', fantome_corde: 'fantome_c0', fantome_genoux: 'fantome_g0', fantome_cape: 'fantome_s0', fantome_marche0: 'fantome_m0', fantome_marche1: 'fantome_m1' }, vues = { fantome_genoux: t => 'fantome_g' + (2 + Math.floor(t * 1.5) % 2), fantome_corde: t => 'fantome_b' + Math.floor(t * 6) % 4, fantome_marche0: t => 'fantome' + Math.floor(t * 8) % 6, fantome_marche1: () => 'fantome5', fantome_cape: () => 'fantome3', fantome_leve: () => 'fantome0', fantome_barque: () => 'fantome0' },
    fant = (n, x, y, o) => ATLAS.fantome0 && vues[n] ? K.blit(vues[n](G().T), x, y, o) : K.blit(ATLAS[NOMS[n]] ? NOMS[n] : n, x, y, o);
  KIT.define('barque_p', 190, 50, 95, 40, p => { p.P([[4, 6], [186, 6], [164, 42], [30, 42]], '#3a2a24'); p.P([[4, 6], [186, 6], [182, 14], [10, 14]], '#6a4a34'); for (let i = 0; i < 3; i++) p.L([[20 + i * 4, 20 + i * 7], [172 - i * 6, 20 + i * 7]], 1, '#241a18'); p.B(40, 8, 6, 16, '#5a3a28'); p.B(140, 8, 6, 16, '#5a3a28'); });
  const dire = (e, n = 1) => { e.mot = (e.mot || 0) + 1; if (e.mot % 2 === 1) G().say(e.x, e.y - 130, n > 1 ? 'Repars. Repars.' : 'Repars.', 1.6); };

  /* ========== premier temps, le lac : sa barque glisse entre les piles, la rame s'abat ========== */
  const EAU = px(97);
  N3.add('fantome', {
    k: { hp: 76, w: 40, h: 96, blood: '#8a2a34', heavy: true, boss: true, fly: true, fixed: true, label: 'LE FANTÔME', touch: 0 },
    spawn: A => G().makeEnemy('fantome', A.x1 + 80, A.floor - 40, { st: 'vient', s: 1.6, awake: true, inArena: true, face: -1, n: 0 }),
    armor: e => e.st === 'leve' || e.st === 'coince' ? 1.5 : e.st === 'plonge' ? 0 : .55, head: e => [e.x + e.face * 3, e.y - 42, 13, 13],
    ai(e, dt) {
      const A = G().arena, P = G().P; if (!A) return; const rage = e.hp < e.k.hp * .5; e.y = A.floor - 40 + Math.sin(e.t * 1.8) * 3; e.vx = e.vy = 0; const dx = P.x - e.x, dir = Math.sign(dx) || 1;
      const go = (tx, v) => { const d = clamp(tx - e.x, -v * dt, v * dt); e.x += d; return Math.abs(tx - e.x) < 6; };
      if (e.st === 'vient') { e.face = -1; go(A.x1 - 190, 260); if (e.s <= 0) { e.st = 'va'; e.s = 2.6; dire(e); } }
      else if (e.st === 'va') { e.face = dir; const tx = clamp(P.x - dir * 118, A.x0 + 60, A.x1 - 60); if (go(tx, rage ? 230 : 180) && e.s < 1.9 || e.s <= 0) { e.st = 'leve'; e.s = rage ? .85 : 1.05; e.n++; e.balaie = e.n % 3 === 0; e.tx = P.x; } }
      else if (e.st === 'leve') { e.face = dir; if (e.s > .35) e.tx = P.x; if (e.s <= 0) { e.st = 'frappe'; e.s = .3; e.hit = false; } }
      else if (e.st === 'frappe') {
        if (!e.hit) { e.hit = true; G().shake = 9; const f = e.face; if (e.balaie) { if (Math.abs(dx) < 210 && dx * f > -30 && P.y > A.floor - 34 && !(P.slide > 0)) { G().hurt(1.6); P.vx = f * 240; P.vy = -220; P.ground = false; P.on = null; } }
          else { const x = clamp(e.tx, e.x - 170, e.x + 170); G().burst(x, EAU - 6, 60, '#8ac4cc', 300, 700, .9, 3); if (Math.abs(P.x - x) < 46) G().hurt(1.6); if (Math.abs(P.x - x) < 200) G().fear(rage ? 9 : 6); e.px = x; } }
        if (e.s <= 0) { e.st = 'coince'; e.s = G().D.easy ? 2.4 : 1.8; } }
      else if (e.st === 'coince') { if (e.s <= 0) { e.st = 'va'; e.s = 2.6; if (Math.random() < .5) dire(e); if (e.n % 4 === 3) { e.st = 'plonge'; e.s = 1.5; e.to = P.x < (A.x0 + A.x1) / 2 ? A.x1 - 90 : A.x0 + 90; } } }
      else if (e.st === 'plonge') { go(e.to, 520); if (e.s <= 0) { e.st = 'va'; e.s = 2; } }                 // la lanterne s'éteint, on ne voit plus que l'eau bouger
    },
    killed(e) { G().shake = 10; G().burst(e.x, e.y, 40, '#d83c48', 220, 500, .9, 4); N3.cur.envol?.(e.x, e.y); },
    front() { const e = live('fantome'); if (!e) return; const c = G().ctx, t = G().T; if (e.st === 'leve') { const A = G().arena; if (e.balaie) { if (Math.floor(t * 10) % 2) R(Math.min(e.x, e.x + e.face * 210), A.floor - 22, 210, 3, '#ff5a40'); G().text('↑', G().P.x, G().P.y - 92 + Math.sin(t * 9) * 4, 16, '#ffd860', 'center'); } else { c.globalAlpha = .5; c.fillStyle = Math.floor(t * 10) % 2 ? '#ff5a40' : '#000'; c.beginPath(); c.ellipse(clamp(e.tx, e.x - 170, e.x + 170), A.floor - 1, 46, 6, 0, 0, 7); c.fill(); c.globalAlpha = 1; } } },
    draw(e) {
      if (e.dead) return; const c = G().ctx, f = e.face, st = e.st, y = e.y, by = EAU + 2 + Math.sin(e.t * 1.8) * 3; if (st === 'plonge') { for (let i = 0; i < 7; i++) R(e.x - 90 + i * 26 + Math.sin(e.t * 9 + i) * 6, EAU - 2 + (i % 2) * 5, 20, 3, '#5a8a94'); c.globalAlpha = .3; }
      const up = st === 'leve', hit = st === 'frappe' || st === 'coince', ra = up ? -1.9 - Math.sin(e.t * 30) * .03 : hit ? e.balaie ? .1 : .75 : -.6 + Math.sin(e.t * 3) * .12, ox = e.x + f * (up ? 10 : 26), oy = y - (up ? 58 : 14);
      const oar = () => { c.save(); c.translate(Math.round(ox), Math.round(oy)); c.scale(f, 1); c.rotate(ra); if (!OBJ.blit('n5_rame', -40, 0, 0, .5, { sx: 176 / 151 })) { R(-40, -4, 150, 8, INK); R(-39, -3, 148, 5, '#8a6a44'); R(92, -11, 44, 22, INK); R(94, -9, 40, 18, '#a8824e'); R(94, -9, 40, 4, '#c8a468'); } c.restore(); };
      if (ATLAS.barque_fond) {                             // le fond, l'homme, la rame, puis l'avant de la barque
            const B = by + 8, bl = { flip: f < 0, flash: lit(e) }, lx = e.x + f * 54, ly = B - 50; if (up || hit) {
              K.blit('barque_fond', e.x, B, { flip: f < 0 }); const pose = up ? 'fantome0' : 'fantome_g0'; K.blit(pose, e.x, B - 13, bl); c.save(); c.translate(Math.round(e.x + f * (up ? 29 : 36)), Math.round(B - (up ? 100 : 72))); c.scale(f, 1); c.rotate(up ? -1.75 - Math.sin(e.t * 30) * .03 : e.balaie ? .28 : .95); if (!OBJ.blit('n5_rame', -34, 0, 0, .5, { sx: 160 / 151 })) { R(-34, -3, 128, 6, INK); R(-33, -2, 126, 4, '#8a6a44'); R(88, -9, 38, 18, INK); R(89, -8, 36, 16, '#8a6238'); R(89, -8, 36, 3, '#b08850'); } c.restore();
              K.blit('barque_p', e.x, B, { flip: f < 0 });
            } else K.blit('fantome_r' + Math.floor(e.t * 4) % 4, e.x, B, bl);
            if (!OBJ.put(st === 'plonge' ? 'reprise' : 'reprise_on', lx, ly + 24)) { R(lx - 1, ly - 4, 3, 24, '#4a3a34'); R(lx - 7, ly - 12, 14, 18, INK); R(lx - 5, ly - 10, 10, 14, st === 'plonge' ? '#3a2a20' : '#ffd070'); } c.globalAlpha = 1; if (st !== 'plonge') G().glowAt(G().BG.T.warm, lx, ly - 4, 1); if (up) warn(e, 108); if (st === 'coince') mark(e, 100); return;
          }
          if (up) oar(); fant(up ? 'fantome_leve' : 'fantome_barque', e.x, y + 48, { flip: f < 0, flash: lit(e), rot: st === 'coince' ? .14 * f : 0 }); if (!up) oar(); K.blit('barque_p', e.x, by, { flip: f < 0 });
      const lx = e.x + f * 84, ly = by - 48; R(lx - 1, ly - 16, 3, 40, '#4a3a34'); R(lx - 7, ly - 12, 14, 18, INK); R(lx - 5, ly - 10, 10, 14, st === 'plonge' ? '#3a2a20' : '#ffd070'); c.globalAlpha = 1; if (st !== 'plonge') G().glowAt(G().BG.T.warm, lx, ly - 4, 1); if (up) warn(e, 92); if (st === 'coince') mark(e, 84);
    },
  });

  /* ========== deuxième temps, les cordages ; troisième, la scène, les mains vides ========== */
  let chutes = []; const D5 = { lune: [64, 1.8], nuage: [92, 1.6], balcon: [84, 1.9] };
  KIT.define('decor_lune', 84, 84, 42, 80, p => { p.E(42, 42, 36, 36, '#e8d48a'); p.E(56, 36, 30, 30, '#a88f52'); p.E(30, 34, 3, 4, INK); p.L([[22, 54], [32, 60], [42, 60]], 2, '#8a6a34'); for (let i = 0; i < 5; i++) p.L([[12 + i * 7, 20 + i * 11], [20 + i * 6, 20 + i * 11]], 2, '#c8b060'); });
  KIT.define('decor_nuage', 122, 64, 61, 58, p => { p.E(30, 40, 26, 18, '#c8d4e0'); p.E(60, 28, 30, 24, '#e4ecf4'); p.E(92, 40, 26, 18, '#c8d4e0'); p.B(14, 40, 94, 16, '#d8e2ec'); p.L([[20, 50], [102, 50]], 3, '#8a9cb0'); });
  KIT.define('decor_balcon', 116, 78, 58, 74, p => { p.B(4, 8, 108, 10, '#d8b45c'); p.B(4, 60, 108, 12, '#a8843c'); for (let i = 0; i < 8; i++) { p.E(14 + i * 12.6, 38, 5, 14, '#e8dcc0'); p.B(12 + i * 12.6, 18, 5, 42, '#c8b890'); } });
  N3.add('fantome2', {
    k: { hp: 130, w: 38, h: 96, blood: '#8a2a34', heavy: true, boss: true, fly: true, fixed: true, label: 'LE FANTÔME', touch: 0 }, reset() { chutes = []; },
    spawn: A => G().makeEnemy('fantome2', (A.x0 + A.x1) / 2, A.floor - 420, { st: 'descend', s: 1.5, awake: true, inArena: true, face: -1, n: 0, rx: (A.x0 + A.x1) / 2, ph: 2 }),
    armor: e => e.st === 'tombe' || e.st === 'sonne' ? 1.7 : e.st === 'cape' ? 0 : e.st === 'saute' ? .5 : 1, head: e => e.st === 'cape' ? null : [e.x + e.face * 3, e.y - 36, 13, 13],
    ai(e, dt) {
      const A = G().arena, P = G().P; if (!A) return; const F = A.floor, haut = F - 210, sol = F - 52, dx = P.x - e.x, dir = Math.sign(dx) || 1; e.vx = e.vy = 0; const posts = [.14, .32, .5, .68, .86].map(u => A.x0 + (A.x1 - A.x0) * u);
      if (e.ph === 2 && e.hp < e.k.hp * .52 && e.st !== 'tombe') { e.ph = 3; e.st = 'tombe'; e.s = 1.8; e.vfall = 0; chutes = []; dire(e, 2); }
      if (e.ph === 2) {
        if (e.st === 'descend') { e.y += (haut - e.y) * Math.min(1, dt * 3); if (e.s <= 0) { e.st = 'coupe'; e.s = 1; e.k3 = 0; dire(e); } }
        else if (e.st === 'coupe') { e.face = dir; e.y = haut + Math.sin(e.t * 2) * 5; const n = e.hp < e.k.hp * .75 ? 3 : 2; if (e.s <= 0) { if (e.k3 < n) { const kinds = ['lune', 'nuage', 'balcon']; chutes.push({ k: kinds[e.n++ % 3], x: clamp(P.x + (e.k3 ? P.vx * .5 : 0), A.x0 + 40, A.x1 - 40), y: F - 480, t: 1.05, vy: 0 }); e.k3++; e.s = .85; G().snd('plank_creak', P.x); } else { e.st = 'pend'; e.s = 2.4; } } }
        else if (e.st === 'pend') { e.face = dir; e.y = haut + 26 + Math.sin(e.t * 3) * 6; if (P.knife > 0 && Math.abs(P.x - e.x) < 46 && P.ground) { e.st = 'tombe'; e.s = 2.6; e.vfall = 0; G().burst(e.x, F - 70, 16, '#c8b48a', 170); return; } if (e.s <= 0) { e.st = 'saute'; e.s = .9; e.x0 = e.x; const o = posts.filter(x => Math.abs(x - e.x) > 60).sort((a, b) => Math.abs(a - P.x) - Math.abs(b - P.x)); e.to = o[Math.floor(Math.random() * 2)]; e.face = Math.sign(e.to - e.x) || 1; } }
        else if (e.st === 'saute') { const u = clamp(1 - e.s / .9, 0, 1); e.x = e.x0 + (e.to - e.x0) * u; e.y = haut + Math.sin(u * Math.PI) * 96; if (Math.abs(P.x - e.x) < 32 && P.y - 76 < e.y + 46 && P.y > e.y - 40 && !(P.slide > 0)) G().hurt(1); if (e.s <= 0) { e.st = 'coupe'; e.s = .5; e.k3 = 0; } }
        else if (e.st === 'tombe') { e.vfall = (e.vfall || 0) + 1300 * dt; e.y = Math.min(sol, e.y + e.vfall * dt); if (e.y >= sol && !e.boum) { e.boum = true; G().shake = 8; G().burst(e.x, F, 26, '#c8b8a0', 180); } if (e.s <= 0) { e.boum = false; e.st = 'descend'; e.s = 1; } }
      } else {                                             // plus rien dans les mains : il ne frappe pas, il pousse, toujours du même côté
        if (e.st === 'tombe') { e.vfall = (e.vfall || 0) + 1300 * dt; e.y = Math.min(sol, e.y + e.vfall * dt); if (e.y >= sol && !e.boum) { e.boum = true; G().shake = 8; } if (e.s <= 0) { e.st = 'marche'; e.s = 3; } }
        else e.y = sol;
        if (e.st === 'marche') { e.face = dir; e.x += dir * 104 * dt; if (Math.abs(dx) < 150) { e.st = 'tend'; e.s = .6; } else if (e.s <= 0 && P.x > e.x) { e.st = 'cape'; e.s = .9; } }
        else if (e.st === 'tend') { e.face = dir; if (e.s <= 0) { e.st = 'pousse'; e.s = .5; e.go = dir; e.hit = false; } }
        else if (e.st === 'pousse') { e.x = clamp(e.x + e.go * 430 * dt, A.x0 + 30, A.x1 - 30); if (!e.hit && Math.abs(P.x - e.x) < 46 && P.y > F - 60 && !(P.slide > 0) && !(P.inv > 0)) { e.hit = true; G().hurt(.9); P.vy = -260; P.ground = false; P.on = null; e.jette = .45; e.sens = -1; } if (e.s <= 0) { e.st = 'sonne'; e.s = G().D.easy ? 2.4 : 1.9; if (Math.random() < .6) dire(e, 2); } }
        else if (e.st === 'sonne') { if (e.s <= 0) { e.st = P.x > e.x || Math.random() < .5 ? 'cape' : 'marche'; e.s = e.st === 'cape' ? .9 : 2.4; } }
        else if (e.st === 'cape') { if (e.s < .45 && !e.passe) { e.passe = true; e.x = clamp(P.x + 170, A.x0 + 40, A.x1 - 40); G().burst(e.x, F - 50, 26, '#d83c48', 170, 200, .6, 4); } if (e.s <= 0) { e.passe = false; e.st = 'marche'; e.s = 2.2; } }
        if (e.jette > 0) { e.jette -= dt; if (!G().solidAt(P.x + e.sens * 20, P.y - 30)) P.x += e.sens * 420 * dt; }
      }
    },
    tick(dt) { const P = G().P, A = G().arena; for (const c of chutes) { if (c.t > 0) { c.t -= dt; if (c.t < .35 && c.y < c.y0 + 1) {} continue; } c.vy += 1500 * dt; c.y += c.vy * dt; const F = A ? A.floor : px(40), w = D5[c.k][0]; if (!c.hit && Math.abs(P.x - c.x) < w / 2 + 6 && c.y > P.y - 74 && c.y - 70 < P.y) { c.hit = true; G().hurt(D5[c.k][1]); } if (c.y >= F) { c.gone = true; G().shake = 10; G().burst(c.x, F, 44, c.k === 'nuage' ? '#d8e2ec' : '#d8b45c', 240, 700, .9, 4); } } chutes = chutes.filter(c => !c.gone); },
    front() { const F = G().arena ? G().arena.floor : px(40), c_ = G().ctx; for (const c of chutes) { const w = D5[c.k][0], k = clamp(1.05 - c.t, 0, 1); c_.globalAlpha = .3 + k * .4; c_.fillStyle = Math.floor(G().T * 10) % 2 && c.t < .6 ? '#c02018' : '#000'; c_.beginPath(); c_.ellipse(c.x, F - 1, w * (.4 + k * .3), 7, 0, 0, 7); c_.fill(); c_.globalAlpha = 1; for (const d of c.k === 'lune' ? [0] : [-38, 38]) OBJ.colY('n5_corde', c.x + d, F - 330 - 480, (c.t > 0 ? F - 330 : Math.max(c.y, F - 330)) - 62) || R(c.x - 1, c.y - 480, 2, 410, '#b89058'); K.blit('decor_' + c.k, c.x, c.t > 0 ? F - 330 + Math.sin(G().T * 16) * 2 : Math.max(c.y, F - 330), { rot: c.t > 0 ? Math.sin(G().T * 12) * .03 : c.vy * .0002 }); if (c.t > 0) c.y = F - 330; } },
    killed(e) { e.y0 = e.y; e.vx = e.vy = 0; chutes = []; G().shake = 8; G().foes.length = 0; N3.cur.genoux?.(e.x); },
    draw(e) {
      if (e.dead) return; const f = e.face, st = e.st, F = G().arena ? G().arena.floor : px(40), pied = e.y + 54, o = { flip: f < 0, flash: lit(e) };
      if (e.ph === 2 && st !== 'tombe') { const top = F - 640; if (!OBJ.colY('n5_corde', e.x + f * 2, top, e.y - 34)) { R(e.x + f * 2 - 2, top, 4, e.y - 34 - top, INK); R(e.x + f * 2 - 1, top, 2, e.y - 34 - top, '#c8a468'); } if (st === 'pend' || st === 'coupe') { const bas = OBJ.along('n5_corde_h', Array.from({ length: 9 }, (_, i) => { const y = e.y + 10 + (F - 66 - e.y) * i / 8; return [e.x + Math.sin(y * .05 + e.t * 3) * 3, y]; }), { e: 5 }) && OBJ.mid('bout_corde', e.x + Math.sin(e.t * 3) * 4, F - 52); if (!bas) for (let y = e.y + 10; y < F - 56; y += 6) R(e.x - 1 + Math.sin(y * .05 + e.t * 3) * 3, y, 3, 6, y % 12 < 6 ? '#c8a468' : '#a8844c'); if (!bas) { R(e.x - 5 + Math.sin(e.t * 3) * 4, F - 58, 11, 11, INK); R(e.x - 4 + Math.sin(e.t * 3) * 4, F - 57, 9, 9, '#d8b878'); } } (ATLAS.fantome_c0 && st === 'coupe' ? (n, ...a) => K.blit('fantome_c' + Math.floor(e.t * 5) % 3, ...a) : fant)('fantome_corde', e.x, e.y - 34, { ...o, rot: st === 'saute' ? .5 * f * Math.cos(clamp(1 - e.s / .9, 0, 1) * Math.PI) : Math.sin(e.t * 2) * .06 }); if (st === 'pend') { G().text('▼', e.x, F - 78 + Math.sin(e.t * 8) * 4, 16, '#ffd860', 'center'); if (Math.abs(G().P.x - e.x) < 130) G().text('LA CLÉ', e.x, F - 98, 8, '#ffd860', 'center'); } if (st === 'coupe') warn(e, 76); return; }
      R(e.x - 24, F - 1, 48, 3, '#00000066'); if (st === 'cape') { const k = e.s < .45 ? 1 - e.s / .45 : e.s / .9; const c = G().ctx, q = clamp(k, 0, 1); c.save(); c.fillStyle = '#05030a'; c.beginPath(); c.ellipse(e.x, F + 1, 44 * Math.min(1, (1 - q) * 4 + .25), 6, 0, 0, 7); c.fill(); c.beginPath(); c.rect(e.x - 120, F - 240, 240, 242); c.clip(); fant('fantome_cape', e.x + Math.sin(e.t * 40) * (1 - q) * 2, pied + (1 - q) * (1 - q) * 124, { ...o }); c.restore(); R(e.x - 46, F, 92, 4, '#2a1c18'); R(e.x - 46, F, 92, 1, '#5a4030'); return; }
      const down = st === 'tombe' || st === 'sonne'; (ATLAS.fantome_g0 && (down || st === 'pousse') ? (n, ...a) => K.blit(st === 'pousse' ? 'fantome_g0' : 'fantome_g' + Math.min(3, 1 + Math.floor(e.t * 1.5) % 3), ...a) : fant)(down ? 'fantome_genoux' : 'fantome_marche' + (st === 'marche' ? Math.floor(e.t * 6) % 2 : 1), e.x + (st === 'tend' ? -f * 8 : 0), pied, { ...o, rot: st === 'pousse' ? .16 * f : 0 }); if (st === 'tend') warn(e, 78); if (down) mark(e, 72);
    },
  });
  N3.fantome = fant;
}
