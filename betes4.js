/* Les ennemis du niveau 4. Tout danger se voit venir. Un sprite de l'atlas qui porte le bon nom remplace le dessin provisoire. */
'use strict';
{
  const K = N3.kit, { px, rnd, clamp, INK, R } = K, G = () => K.G;
  const lit = e => e.flash > 0, warn = (e, y = 98) => G().text('!', e.x, e.y - y, 16, '#ff6a50', 'center'), shadow = (e, w) => { if (!e.dead) R(e.x - w / 2, e.y - 1, w, 3, '#00000066'); };
  const many = {}, art = (names, e, o = {}) => { const D = names[names.length - 1].replace(/0$/, '') + '_die'; if (e.dead && ATLAS[D + '0']) { if (!many[D]) { let i = 1; while (ATLAS[D + i]) i++; many[D] = i; } return K.blit(D + Math.min(many[D] - 1, Math.floor(e.die * 11)), e.x, e.y, { flip: e.face < 0, flash: lit(e) }); } for (const n of names) if (ATLAS[n]) return K.blit(n, e.x, e.y, { flip: e.face < 0, flash: lit(e), ...o }); return false; };
  const step = (e, v, n) => Math.floor(e.t * v) % n, sees = (e, up = 50) => G().onView(e.x, e.y - 30, -6) && !G().P.dead && G().los(e.x, e.y - up, G().P.x, G().P.y - 40);
  const shoot = (e, up = 58, v = 350, o = {}) => { const x = e.x + e.face * 34, y = e.y - up; G().shootAt(x, y, v, G().aimAt(x, y), { bullet: true, r: 4, ...o }); G().snd('rifle', e.x); e.kick = .12; };
  const skates = (e, y = e.y) => { if (e.dead) return; R(e.x - 15, y - 2, 12, 2, '#cfe0ea'); R(e.x + 4, y - 2, 12, 2, '#cfe0ea'); };

  /* ---------- le garde à patins : il tourne, il tire d'une main ; sur la Seine, la glace cède parfois sous lui ---------- */
  N3.add('garde_patin', {
    k: { hp: 2, w: 32, h: 82, blood: '#c23a3a', body: true, touch: 0 }, head: e => e.st === 'coule' ? null : [e.x + e.face * 4, e.y - 79, 13, 11],
    ai(e, dt, dx, dy) {
      const S = N3.cur.sled?.(), P = G().P, dir = Math.sign(dx) || 1; e.age = (e.age || 0) + dt; e.face = dir;
      if (e.st === 'coule') { e.vx = -120; e.y += 0; if (e.s <= 0) { e.dead = true; e.die = 9; G().stats.kills++; } return; }
      if (S && !e.said && e.age > 1.2) { e.said = true; if (Math.random() < .5) G().say(e.x, e.y - 100, e.casse ? 'Arrêtez-vous !' : 'Halte !', 1.4); }
      if (S && e.casse && e.age > e.casse - 1 && !e.said2) { e.said2 = true; G().say(e.x, e.y - 100, 'La glace tient pas !', 1.5); }
      if (S && e.casse && e.age > e.casse) { e.st = 'coule'; e.s = .8; G().burst(e.x, e.y, 34, '#a8dce4', 200, 600, .8, 3); return; }
      const home = S ? S.x + (e.coin ??= dir > 0 ? -1 : 1) * (e.loin ??= rnd(200, 300)) : e.inArena && G().arena ? clamp(P.x + (e.coin ??= dir > 0 ? -1 : 1) * 230 + Math.sin(e.age * .8) * 60, G().arena.x0 + 30, G().arena.x1 - 30) : (e.hx0 ??= e.x) + Math.sin(e.age * .8) * 110, d = home - e.x; e.vx += (clamp(d * 2.2, -230, 230) - e.vx) * Math.min(1, dt * 2.4);
      if (e.st === 'go') { if (e.cd <= 0 && sees(e) && Math.abs(dx) < 440) { e.st = 'tell'; e.s = .6; } } else if (e.s <= 0) { shoot(e); e.st = 'go'; e.cd = rnd(1.8, 2.8); }
    },
    draw(e) { if (e.st === 'coule') { const c = G().ctx; c.save(); c.beginPath(); c.rect(e.x - 60, e.y - 140, 120, 140); c.clip(); const y = e.y; e.y += (.8 - e.s) * 110; G().guard(e); e.y = y; c.restore(); R(e.x - 40, e.y - 3, 80, 7, '#16445a'); if (!OBJ.mid('glace_bris', e.x, e.y, { sx: 1.05, sy: .7 })) { R(e.x - 44, e.y - 5, 12, 5, '#eaf6ff'); R(e.x + 32, e.y - 5, 12, 5, '#eaf6ff'); } return; } shadow(e, 34); G().guard(e); skates(e); if (e.st === 'tell') warn(e); },
  });
  /* ---------- sur les ponts : il passe avec le pont, il a le temps d'un ou deux tirs ---------- */
  N3.add('parapet', {
    k: { hp: 1, w: 32, h: 60, blood: '#c23a3a', touch: 0, fixed: true }, head: e => [e.x + e.face * 4, e.y - 79, 13, 11],
    ai(e, dt, dx) { e.face = Math.sign(dx) || 1; const S = N3.cur.sled?.(); e.x -= (S ? S.v : 0) * dt; if (e.x < px(4)) { e.dead = true; e.die = 9; return; } if (e.st === 'go') { if (e.cd <= 0 && Math.abs(dx) < 430) { e.st = 'tell'; e.s = .5; } } else if (e.s <= 0) { shoot(e, 58, 330); e.st = 'go'; e.cd = 1.1; } },
    draw(e) { G().guard(e); if (!e.dead && e.st === 'tell') warn(e); },
  });
  /* ---------- le cordiste : il descend au bout de sa corde, il se balance, il tire ---------- */
  N3.add('corde', {
    k: { hp: 2, w: 32, h: 78, blood: '#c23a3a', fly: true, touch: 0 }, head: e => e.st === 'haut' ? null : [e.x + e.face * 4, e.y - 38, 13, 11],
    place(e) { e.x0 = e.x; e.top = e.y - 200; e.y = e.top; e.st = 'haut'; },
    armor: e => e.st === 'haut' ? 0 : 1,
    ai(e, dt, dx, dy) {
      const P = G().P; e.x0 ??= e.x; e.top ??= e.y - 200; e.face = Math.sign(P.x - e.x) || 1; e.vx = e.vy = 0;
      if (e.st === 'haut') { if (Math.abs(P.x - e.x0) < 300 && P.y > e.top - 40 && P.y - e.top < 420) { e.st = 'go'; e.cd = 1.2; e.long = clamp(P.y - 60 - e.top, 90, 300); G().snd('plank_creak', e.x); } return; }
      e.cur = Math.min(e.long, (e.cur || 0) + 170 * dt); e.sw = (e.sw || 0) + dt; e.x = e.x0 + Math.sin(e.sw * 1.5) * Math.min(64, e.cur * .3) + (N3.cur.wind?.() || 0) * 40; e.y = e.top + e.cur;
      if (e.st === 'go') { if (e.cd <= 0 && sees(e, 10)) { e.st = 'tell'; e.s = .6; } } else if (e.s <= 0) { shoot(e, 18, 330); e.st = 'go'; e.cd = rnd(1.8, 2.6); }
    },
    draw(e) { if (e.st === 'haut' && !e.dead) return; const c = G().ctx; if (!OBJ.along('n5_corde_h', [[e.x0, e.top - 60], [e.x, e.y - 34]], { e: 4 })) { c.strokeStyle = '#8a7450'; c.lineWidth = 2; c.beginPath(); c.moveTo(e.x0, e.top - 60); c.lineTo(e.x, e.y - 34); c.stroke(); } const y = e.y; e.y += 40 + (e.dead ? e.die * e.die * 500 : 0); G().guard(e); e.y = y; if (e.st === 'tell' && !e.dead) warn(e, 58); },
  });
  /* ---------- le projecteur : pris dans la lumière, on se fait viser de loin ; une vitre, quatre balles ---------- */
  N3.add('projo', {
    k: { hp: 4, w: 34, h: 34, blood: '#ffe9b0', fixed: true, metal: true, touch: 0, fly: true },
    ai(e, dt) {
      const P = G().P; e.a ??= Math.PI / 2; if (!G().onView(e.x, e.y, 260)) return; const ap = Math.atan2(P.y - 40 - e.y, P.x - e.x), near = Math.hypot(P.x - e.x, P.y - e.y) < 560; let d = Math.atan2(Math.sin(ap - e.a), Math.cos(ap - e.a));
      const inside = near && Math.abs(d) < .17; e.vu = clamp((e.vu || 0) + (inside ? dt : -dt * 1.5), 0, 1.6); e.a = inside ? e.a + clamp(d, -.55 * dt, .55 * dt) : Math.PI / 2 + Math.sin(e.t * .6) * 1.15;
      if (e.vu > 1.1) { e.vu = .2; e.trait = .45; e.tx = P.x; e.ty = P.y - 42; } if (e.trait > 0) { e.trait -= dt; if (e.trait <= 0) { const s = P.x > e.tx ? 1 : -1, x = G().camX + (e.x < P.x ? 0 : G().W), y = e.y - 60; G().shootAt(x, y, 460, Math.atan2(e.ty - y, e.tx - x), { tracer: true, r: 4 }); G().snd('snipe', x); } }
    },
    draw(e) {
      const c = G().ctx, a = e.a ?? 1.5; const red = e.vu > .5; if (OBJ.has('spot')) { OBJ.mid('spot', e.x, e.y - 4, { lit: lit(e), rot: (a - 1.57) * .5 }); if (e.dead) return; G().glowAt(red ? G().BG.T.red : G().BG.T.warm, e.x, e.y + 6, .8); } else { R(e.x - 3, e.y - 40, 6, 30, '#2a2a32'); R(e.x - 17, e.y - 14, 34, 28, INK); R(e.x - 15, e.y - 12, 30, 24, lit(e) ? '#ffffff' : '#5a6270'); if (e.dead) return; R(e.x - 9, e.y + 4, 18, 9, red ? '#ffb090' : '#fffbe0'); }
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = red ? 'rgba(255,150,110,.24)' : 'rgba(255,244,206,.2)'; c.beginPath(); c.moveTo(e.x, e.y + 6); for (const s of [-.17, .17]) c.lineTo(e.x + Math.cos(a + s) * 560, e.y + Math.sin(a + s) * 560); c.fill(); c.restore();
      if (e.trait > 0) { const x = G().camX + (e.x < e.tx ? 0 : G().W); c.globalAlpha = .6; c.strokeStyle = '#ff3a30'; c.beginPath(); c.moveTo(x, e.y - 60); c.lineTo(e.tx, e.ty); c.stroke(); c.globalAlpha = 1; }
    },
  });
  /* ---------- l'enragé de glace : pris jusqu'à la taille, il attrape ce qui passe ---------- */
  N3.add('enrage_glace', {
    k: { hp: 3, w: 34, h: 46, blood: '#a8dce4', fixed: true, touch: 0 }, head: e => [e.x + e.face * 3, e.y - 42, 12, 10],
    ai(e, dt, dx, dy) { const ad = Math.abs(dx); if (ad < 260) e.face = Math.sign(dx) || 1; if (e.st === 'go') { if (ad < 56 && Math.abs(dy) < 40 && e.cd <= 0) { e.st = 'tell'; e.s = .5; } } else if (e.st === 'tell') { if (e.s <= 0) { e.st = 'grab'; e.s = .35; if (ad < 58 && G().P.y > e.y - 40) { G().hurt(1); G().addHours(-.5); G().stats.bites = (G().stats.bites || 0) + 1; } } } else if (e.s <= 0) { e.st = 'go'; e.cd = 1.5; } },
    draw(e) {
      const c = G().ctx, up = e.st === 'tell', gr = e.st === 'grab', n = up ? 'enrage_glace_a0' : gr ? 'enrage_glace_a' + (e.s > .2 ? 1 : 2) : 'enrage_glace' + step(e, 3, 3); if (!art([n, 'enrage_glace0'], e)) { c.save(); c.beginPath(); c.rect(e.x - 90, e.y - 120, 180, 120); c.clip(); K.blit(gr ? 'colas_r2' : 'colas' + (Math.floor(e.t * 2) % 2 ? '0' : '_i1'), e.x, e.y + 40, { flip: e.face < 0, flash: lit(e), dye: ['glacon', [['skin', '#b8d4e0', 1.3], ['all', '#7aa4bc', 1.6]]], rot: (up ? .18 : gr ? .4 : Math.sin(e.t * 2) * .05) * e.face }); c.restore(); }
      if (ATLAS.enrage_glace0) { if (up) warn(e, 62); return; }
      if (!OBJ.put('glace_bris', e.x, e.y + 5, { s: .68 })) { R(e.x - 26, e.y - 6, 52, 7, '#d8ecf6'); R(e.x - 20, e.y - 9, 14, 4, '#ffffff'); R(e.x + 8, e.y - 8, 12, 3, '#ffffff'); } if (up) warn(e, 62); if (e.dead) for (let i = 0; i < 5; i++) R(e.x - 20 + i * 9, e.y - 6 - (i % 3) * 5, 7, 7, '#a8d0e4');
    },
  });
  /* ---------- le vautour : il plane, son ombre se resserre, il pique ---------- */
  const bird = f => p => { const u = [-26, -6, 18][f], B = '#5a4636', D = '#3e2f26', cx = 60, cy = 46; p.P([[cx - 8, cy - 4], [cx - 34, cy + u * .7 - 6], [cx - 56, cy + u + 4], [cx - 44, cy + u + 12], [cx - 26, cy + u * .5 + 12], [cx - 4, cy + 10]], D); p.E(cx, cy + 4, 18, 9, B); p.P([[cx - 16, cy + 4], [cx - 32, cy + 10], [cx - 28, cy + 16], [cx - 10, cy + 10]], D); p.P([[cx + 6, cy - 4], [cx + 24, cy + u * .7 - 8], [cx + 42, cy + u - 2], [cx + 34, cy + u + 8], [cx + 20, cy + u * .5 + 10], [cx + 2, cy + 10]], B); p.L([[cx + 16, cy], [cx + 26, cy - 8], [cx + 32, cy - 4]], 6, '#d89088'); p.E(cx + 34, cy - 5, 6, 5, '#d89088'); p.P([[cx + 38, cy - 7], [cx + 48, cy - 3], [cx + 38, cy - 1]], '#c8a050'); p.B(cx + 34, cy - 7, 2, 2, INK); p.L([[cx, cy + 12], [cx + 4, cy + 20]], 3, '#c8a050'); p.B(cx + 1, cy + 14, 5, 3, '#ffd020'); };
  for (let i = 0; i < 3; i++) KIT.define('vautour_p' + i, 116, 92, 60, 50, bird(i));
  N3.add('vautour', {
    k: { hp: 2, w: 60, h: 40, blood: '#8a6a50', fly: true, touch: 0 }, head: e => [e.x + e.face * 34, e.y - 5, 9, 8],
    ai(e, dt, dx, dy) {
      const P = G().P, w = N3.cur.wind?.() || 0; e.a ??= rnd(0, 6); e.a += dt * 1.15; e.touch = e.st === 'pique' ? 1 : 0;
      if (e.st === 'go') { const tx = P.x + Math.cos(e.a) * 220, ty = P.y - 210 + Math.sin(e.a * 2) * 30; e.vx = clamp((tx - e.x) * 2, -260, 260) + w * 120; e.vy = clamp((ty - e.y) * 2, -200, 200); e.face = Math.sign(e.vx) || 1; if (e.cd <= 0 && Math.hypot(tx - e.x, ty - e.y) < 90 && sees(e, 0)) { e.st = 'tell'; e.s = .75; e.vx = e.vy = 0; } }
      else if (e.st === 'tell') { e.face = Math.sign(dx) || 1; e.vy = -30; e.tx = P.x; e.ty = P.y - 30; if (e.s <= 0) { const d = Math.hypot(e.tx - e.x, e.ty - e.y) || 1; e.st = 'pique'; e.s = Math.min(1.1, d / 400 + .15); e.vx = (e.tx - e.x) / d * 420; e.vy = (e.ty - e.y) / d * 420; } }
      else if (e.st === 'pique') { if (e.s <= 0 || G().solidAt(e.x + e.vx * .05, e.y + e.vy * .05)) { e.st = 'monte'; e.s = .9; } } else { e.vx = e.face * 150; e.vy = -260; if (e.s <= 0) { e.st = 'go'; e.cd = rnd(1.4, 2.6); } }
      e.x += e.vx * dt; e.y += e.vy * dt;
    },
    draw(e) { const dive = e.st === 'pique', f = e.dead ? 2 : dive ? 2 : [0, 1, 2, 1][step(e, e.st === 'monte' ? 12 : 6, 4)], y = e.y + (e.dead ? e.die * e.die * 600 : 0); if (!art([dive ? 'vautour_p' + step(e, 6, 2) : 'vautour' + step(e, 6, 4), 'vautour0'], e, { rot: e.dead ? e.die * 12 : 0 })) K.blit('vautour_p' + f, e.x, y, { flip: e.face < 0, flash: lit(e), rot: e.dead ? e.die * 12 : dive ? .7 * e.face : 0 }); if (e.st === 'tell') { warn(e, 44); R(e.tx - 26, G().P.y - 2, 52, 3, '#00000088'); } },
  });
  /* ---------- l'otarie du pont Alexandre : elle aboie, elle glisse, elle saute par-dessus le traîneau ---------- */
  KIT.define('otarie_p0', 150, 84, 72, 80, p => { const B = '#5a4a44', L = '#8a7468'; p.P([[14, 78], [24, 56], [50, 44], [74, 46], [96, 60], [100, 78]], B); p.P([[6, 80], [0, 66], [10, 62], [24, 74]], B); p.E(98, 48, 20, 28, B, .3); p.E(110, 22, 17, 14, B); p.E(122, 26, 10, 8, L); p.E(130, 23, 4, 3, INK); p.B(112, 17, 4, 4, '#ffd8a0'); p.L([[122, 30], [136, 34]], 1, '#f4f4f8'); p.L([[122, 28], [138, 28]], 1, '#f4f4f8'); p.E(92, 62, 14, 14, L); p.P([[80, 70], [104, 78], [84, 82], [66, 80]], '#42342f'); p.L([[60, 52], [72, 60]], 2, '#b8a090'); });
  KIT.define('otarie_p1', 170, 60, 82, 54, p => { const B = '#5a4a44', L = '#8a7468'; p.E(80, 34, 58, 17, B); p.P([[24, 32], [4, 20], [0, 32], [8, 44], [26, 42]], B); p.E(134, 28, 18, 14, B); p.E(148, 32, 10, 8, L); p.E(156, 29, 4, 3, INK); p.P([[140, 34], [158, 38], [142, 44]], '#c05a5a'); p.B(136, 22, 4, 4, '#ffd8a0'); p.E(96, 42, 34, 8, L); p.P([[92, 42], [80, 56], [104, 50]], '#42342f'); });
  N3.add('otarie', {
    k: { hp: 18, w: 92, h: 60, blood: '#b44a4a', heavy: true, touch: 0, fixed: true, label: 'L’OTARIE' },
    ai(e, dt, dx) {
      const S = N3.cur.sled?.(); if (!S) return; e.sol ??= e.y; e.touch = e.st === 'saute' ? 1.3 : 0; if (e.st === 'go') { e.cote ??= Math.sign(dx) > 0 ? -1 : 1; const tx = S.x + e.cote * 300; e.x += clamp(tx - e.x, -260 * dt, 260 * dt); e.face = -e.cote; if (Math.abs(tx - e.x) < 12 && e.cd <= 0) { e.st = 'aboie'; e.s = 1; G().shake = 2; } }
      else if (e.st === 'aboie') { if (e.s <= 0) { e.st = 'saute'; e.s = 1.05; e.n = 0; } } else if (e.st === 'saute') { e.n += dt / 1.05; e.x += e.face * 600 / 1.05 * dt; e.y = e.sol - Math.sin(Math.min(1, e.n) * Math.PI) * 150; if (e.s <= 0) { e.y = e.sol; e.cote = -e.cote; e.st = 'go'; e.cd = 1.6; G().shake = 6; G().burst(e.x, e.y, 24, '#eaf6ff', 180); } }
    },
    draw(e) { const j = e.st === 'saute', y = e.y + (e.dead ? e.die * 60 : 0); if (!art([j ? (ATLAS.otarie_s0 ? 'otarie_s' + clamp(Math.floor(e.n * 5), 0, 3) : 'otarie_g' + step(e, 8, 4)) : e.st === 'aboie' ? 'otarie' + (1 + step(e, 9, 3)) : 'otarie0', 'otarie0'], e, j && !e.dead ? { rot: (e.n - .45) * 1.1 } : {})) K.blit(j || e.dead ? 'otarie_p1' : 'otarie_p0', e.x, y, { flip: e.face < 0, flash: lit(e), rot: j ? (e.n - .5) * 1.1 * e.face : 0, sy: e.st === 'aboie' ? 1 + Math.sin(e.t * 26) * .05 : 1 }); if (e.st === 'aboie') { warn(e, 96); G().text('OUARK', e.x + e.face * 60, e.y - 92, 8, '#f4f1e6', 'center'); } },
  });
  /* ---------- l'ours du restaurant : il dort. Il charge tout le monde, gardes compris, et le plancher ne le portera pas longtemps ---------- */
  const F = '#6a4630', FD = '#4c3222', FL = '#9a7050';
  const cloth = (p, x, y) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) p.B(x + i * 6, y + j * 6, 6, 6, (i + j) % 2 ? '#f0ece0' : '#c03a42'); };
  KIT.define('ours_dort', 168, 74, 84, 70, p => { p.E(76, 44, 64, 27, F); p.E(76, 58, 66, 13, FD); p.E(136, 54, 23, 17, F); p.E(152, 60, 10, 8, FL); p.E(160, 58, 4, 3, INK); p.E(126, 38, 8, 8, FD); p.B(138, 51, 8, 2, INK); cloth(p, 58, 18); p.E(28, 60, 18, 9, FD); });
  KIT.define('ours_debout', 130, 178, 60, 174, p => { p.L([[44, 122], [40, 168]], 26, FD); p.L([[76, 122], [80, 168]], 28, F); p.E(60, 92, 38, 52, F); p.E(66, 100, 22, 36, FL); p.E(74, 32, 25, 23, F); p.E(92, 38, 13, 10, FL); p.E(102, 34, 5, 4, INK); p.E(56, 14, 8, 8, FD); p.E(84, 11, 8, 8, F); p.B(82, 26, 5, 5, '#ffb040'); p.P([[88, 44], [104, 46], [92, 54]], '#8a2430'); p.L([[84, 70], [112, 48], [120, 26]], 18, F); p.L([[38, 74], [20, 98], [26, 116]], 17, FD); for (const x of [112, 118, 124]) p.L([[x, 24], [x + 3, 12]], 2, '#f0ece0'); cloth(p, 34, 52); });
  for (let i = 0; i < 2; i++) KIT.define('ours_court' + i, 176, 104, 88, 100, p => { const s = i ? 1 : -1; p.L([[44, 62], [34 + s * 14, 94]], 22, FD); p.L([[116, 62], [118 - s * 16, 94]], 22, FD); p.E(80, 46, 60, 28, F); p.L([[52, 64], [54 - s * 16, 94]], 22, F); p.L([[126, 62], [130 + s * 16, 94]], 22, F); p.E(140, 38, 24, 20, F); p.E(158, 46, 12, 9, FL); p.E(167, 42, 4, 4, INK); p.E(130, 20, 8, 8, FD); p.B(146, 32, 5, 4, '#ffb040'); p.P([[150, 50], [168, 52], [154, 60]], '#8a2430'); cloth(p, 60, 18); });
  N3.add('ours', {
    k: { hp: 44, w: 104, h: 84, blood: '#8a2a2a', heavy: true, body: true, touch: 0, label: 'L’OURS' },
    place(e) { e.st = 'dort'; e.lx = [px(106), px(164)]; },
    head: e => e.st === 'dort' ? null : e.st === 'debout' ? [e.x + e.face * 16, e.y - 142, 22, 20] : [e.x + e.face * 58, e.y - 62, 20, 16],
    ai(e, dt, dx, dy) {
      const P = G().P, dir = Math.sign(dx) || 1, near = Math.abs(dy) < 90; e.lx ??= [px(106), px(164)]; e.touch = e.st === 'charge' ? 1.5 : 0;
      if (e.st === 'dort') { e.vx = 0; const b = G().shots.concat(G().foes).some(s => Math.abs(s.x - e.x) < 230 && Math.abs(s.y - e.y) < 160); if (b) { e.bruit = (e.bruit || 0) + dt; } if (e.hp < e.k.hp || e.bruit > .35 || Math.abs(dx) < 34 && near && Math.abs(P.vx) > 100) { e.st = 'debout'; e.s = 1.1; e.face = dir; G().shake = 8; G().snd('roar', e.x); } return; }
      if (e.st === 'debout') { e.vx = 0; e.face = dir; if (e.s < .3 && !e.fait) { e.fait = true; if (Math.abs(dx) < 104 && P.y > e.y - 130) G().hurt(1.5); for (const o of G().enemies) if (o !== e && !o.dead && !o.k.fixed && Math.abs(o.x - e.x) < 110 && Math.abs(o.y - e.y) < 60) G().damage(o, 9, e.x, true); } if (e.s <= 0) { e.fait = false; e.st = near ? 'charge' : 'go'; e.s = 1.9; e.go = dir; } }
      else if (e.st === 'charge') { e.face = e.go; e.vx += (e.go * 330 - e.vx) * dt * 4; for (const o of G().enemies) if (o !== e && !o.dead && !o.k.fixed && Math.abs(o.x - e.x) < 60 && Math.abs(o.y - e.y) < 60) G().damage(o, 9, e.x, true); if (e.go > 0 ? e.x > e.lx[1] - 50 : e.x < e.lx[0] + 50) { e.vx = 0; e.x = clamp(e.x, e.lx[0] + 50, e.lx[1] - 50); G().shake = 9; e.coups = (e.coups || 0) + 1; G().burst(e.x, e.y, 20, '#a89a88', 160); if (e.coups >= 4) { G().kill(e); return; } e.st = 'souffle'; e.s = 1.7; } if (e.s <= 0 && Math.abs(dx) > 200) { e.st = 'souffle'; e.s = .9; } }
      else if (e.st === 'souffle') { e.vx = 0; if (e.s <= 0) { e.st = near && Math.abs(dx) < 520 ? 'debout' : 'go'; e.s = .9; } } else { e.vx = 0; e.face = dir; if (near && Math.abs(dx) < 420) { e.st = 'debout'; e.s = .9; } }
    },
    killed(e) { G().shake = 12; G().burst(e.x, e.y, 50, '#a8743a', 220, 700, .9, 4); G().pickups.push({ x: e.x, y: e.y - 60, vy: -200, kind: 'heart' }); },
    draw(e) {
      const st = e.st, n = st === 'dort' ? 'ours_dort' : st === 'debout' ? 'ours_debout' : 'ours_court' + (st === 'charge' ? step(e, 8, 2) : 0), c = G().ctx; c.save(); if (e.dead) { c.beginPath(); c.rect(e.x - 200, e.y - 260, 400, 260); c.clip(); }
      if (!art([st === 'dort' ? 'ours_i' + step(e, 1.5, 2) : st === 'debout' ? 'ours_u' + clamp(Math.floor((.9 - e.s) * 5), 0, 3) : st === 'souffle' ? 'ours' + step(e, 2, 2) : 'ours' + step(e, st === 'charge' ? 12 : 6, 6), 'ours0'], e)) K.blit(n, e.x, e.y + (e.dead ? e.die * 170 : 0), { flip: e.face < 0, flash: lit(e), sy: st === 'dort' ? 1 + Math.sin(e.t * 1.6) * .03 : 1, rot: e.dead ? e.die * .5 * e.face : 0 }); c.restore();
      if (e.dead && !ATLAS.ours_die0) { R(e.x - 56, e.y - 4, 112, 8, INK); for (let i = 0; i < 6; i++) R(e.x - 60 + i * 21, e.y - 8 - i % 2 * 5, 14, 5, '#8a6038'); return; }
      if (st === 'dort') { const u = G().T * .6 % 1; G().text('z', e.x + 60 + u * 20, e.y - 60 - u * 34, u > .5 ? 16 : 8, '#c8d4e0', 'center'); } if (st === 'debout') warn(e, 188); if (st === 'souffle') G().text('▼', e.x, e.y - 112 + Math.sin(e.t * 8) * 3, 16, '#ffd860', 'center');
    },
  });
}
