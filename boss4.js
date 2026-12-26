/* Niveau 4 : LE SILURE BORGNE (mini boss, sous la glace de la Seine) et LA VEUVE (gros boss, au sommet de la tour). */
'use strict';
{
  const K = N3.kit, { px, rnd, clamp, INK, R } = K, G = () => K.G, ICE = px(216), sled = () => N3.cur.sled?.();

  /* ========== LE SILURE BORGNE : une ombre, des fissures, puis la gueule. Une balle dans la voile, et le traîneau passe du côté de son œil mort ========== */
  N3.add('silure_borgne', {
    k: { hp: 74, w: 104, h: 150, blood: '#5a8a8a', heavy: true, boss: true, fly: true, fixed: true, label: 'LE SILURE BORGNE', touch: 0 },
    spawn: () => { const S = sled(); return G().makeEnemy('silure_borgne', S.x - 260, ICE + 200, { st: 'ombre', s: 2.4, awake: true, face: 1, cote: -1, n: 0, prises: 0 }); },
    armor: e => e.st === 'coince' ? 1.7 : e.st === 'dehors' || e.st === 'mord' || e.st === 'grab' ? 1 : 0,
    ai(e, dt) {
      const S = sled(), P = G().P; if (!S) return; e.vx = e.vy = 0; const up = !['ombre', 'fissure', 'replie'].includes(e.st); e.y = up ? ICE - 74 : ICE + 220;
      if (e.st === 'ombre') { const tx = S.x + e.cote * 236; e.x += clamp(tx - e.x, -340 * dt, 340 * dt); e.face = -e.cote; if (e.s <= 0 && Math.abs(tx - e.x) < 8) { if (e.hp < e.k.hp * .5 && e.prises < 2 && e.n % 2) { e.st = 'grab'; e.s = 5; e.prises++; e.coups = 0; e.face = 1; G().shake = 12; G().burst(S.x - 130, ICE, 40, '#8ac4cc', 240, 700, .8, 3); G().say(S.x + 84, S.y - 96, 'Tape-le !', 1.4); } else { e.st = 'fissure'; e.s = e.n ? 1.6 : 2; } e.n++; } }
      else if (e.st === 'fissure') { if (Math.random() < .3) G().burst(e.x + rnd(-60, 60), ICE, 2, '#eaf6ff', 90, 400, .4); if (e.s <= 0) { e.st = 'dehors'; e.s = 1.9; e.base = 1.9; G().shake = 12; G().burst(e.x, ICE, 60, '#8ac4cc', 280, 700, .9, 3); G().burst(e.x, ICE, 30, '#ffffff', 240, 700, .8, 4); } }
      else if (e.st === 'dehors') { if (e.s <= 0) { e.st = 'mord'; e.s = .5; e.hit = false; G().shake = 6; } }
      else if (e.st === 'mord') {
        if (S.swing > 0) { e.st = 'coince'; e.s = 3; G().shake = 10; G().burst(e.x + e.face * 90, ICE, 40, '#eaf6ff', 220, 600, .7, 3); return; }
        const hx = e.x + e.face * 150; if (!e.hit && e.s < .34 && Math.abs(P.x - hx) < 104 && P.y > S.y - 44) { e.hit = true; G().hurt(1.4); P.vy = -330; P.ground = false; P.on = null; } if (e.s <= 0) { e.st = 'replie'; e.s = .5; }
      } else if (e.st === 'coince') { if (e.s <= 0) { e.st = 'replie'; e.s = .5; } }
      else if (e.st === 'grab') {                          // l'arrière du traîneau dans la gueule : la clé, ou les balles à bout portant
        e.x = S.x - 176; G().shake = Math.max(G().shake, 1.6); if (G().pressed.fire && P.x < S.x + 10) { P.knife = .24; e.coups++; G().damage(e, 2, P.x, true); G().burst(S.x - 100, S.y - 40, 8, '#5a8a8a', 140); }
        if (e.coups >= 5) { e.st = 'replie'; e.s = .6; G().shake = 8; } else if (e.s <= 0) { G().hurt(1.4); e.st = 'replie'; e.s = .5; }
      } else if (e.s <= 0) { e.st = 'ombre'; e.s = 1.1; e.cote = -e.cote; }
    },
    killed(e) { G().shake = 14; G().burst(e.x, ICE, 70, '#8ac4cc', 300, 700, 1, 4); N3.cur.eelDone?.(); },
    back() { const e = G().enemies.find(o => o.type === 'silure_borgne' && !o.dead); if (!e) return; const c = G().ctx; if (e.st === 'ombre' || e.st === 'replie') { c.globalAlpha = .55; c.fillStyle = '#04101a'; c.beginPath(); c.ellipse(e.x, ICE + 20, 120, 13, 0, 0, 7); c.fill(); c.globalAlpha = 1; } },
    front() {
      const e = G().enemies.find(o => o.type === 'silure_borgne' && !o.dead); if (!e) return; const c = G().ctx, t = G().T;
      if (e.st === 'ombre' || e.st === 'replie') { c.globalAlpha = .5; c.fillStyle = '#04101a'; c.beginPath(); c.ellipse(e.x, ICE + 22, 120, 12, 0, 0, 7); c.fill(); R(e.x - 150 * e.face, ICE + 14, 34, 14, '#04101a'); c.globalAlpha = 1; }
      if (e.st === 'fissure') { const k = 1 - clamp(e.s / 1.8, 0, 1); if (!OBJ.mid('n4_fissure', e.x, ICE + 16, { sx: .4 + .6 * k, sy: .3 + .3 * k })) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = 26 + 44 * k + (i % 3) * 6; R(e.x + Math.cos(a) * r - 6, ICE + 14 + Math.sin(a) * r * .22, 13, 3, i % 2 ? '#0e3a50' : '#e8f8ff'); } if (Math.floor(t * 9) % 2) for (let i = 0; i < 12; i++) R(e.x + Math.cos(i * .52) * 78 - 4, ICE + 14 + Math.sin(i * .52) * 17, 9, 3, '#ff5a40'); G().text('!', e.x, ICE - 20, 32, '#ff6a50', 'center'); }
      if (!['ombre', 'fissure', 'replie'].includes(e.st)) { const x = e.st === 'grab' ? e.x + 10 : e.x; OBJ.blit('eau_glacee', x, ICE - 4, .5, 0, { sx: 188 / OBJ.size('eau_glacee')[0] }) || R(x - 92, ICE - 2, 184, 10, '#16445a'); if (OBJ.has('glace_bris')) { for (const d of [-74, 0, 74]) OBJ.mid('glace_bris', x + d, ICE + 1 + Math.sin(t * 2 + d) * 1.5, { flip: d === 0, sx: 1.05 }); } else for (let i = 0; i < 9; i++) R(x - 98 + i * 22, ICE - 7 - (i * 7 % 3) * 4, 19, 11, i % 2 ? '#ffffff' : '#cfe4f0'); }
      if (['fissure', 'dehors'].includes(e.st) && !(sled().swing > 0)) { const [sx, sy] = N3.cur.sail(); G().text('▼', sx, sy - 74 + Math.sin(t * 8) * 4, 16, '#ffd860', 'center'); }
    },
    draw(e) {
      const st = e.st; if (['ombre', 'fissure', 'replie'].includes(st) && !e.dead) return; const c = G().ctx, f = e.face < 0, fl = e.flash > 0; c.save(); c.beginPath(); c.rect(e.x - 400, ICE - 330, 800, 334); c.clip();
      const S = sled(), sink = e.dead ? e.die * 190 : 0;
      if (st === 'grab') K.blit(Math.floor(e.t * 6) % 2 && ATLAS.eel_grab1 ? 'eel_grab1' : 'eel_grab0', S.x - 96, S.y - 2 + sink, { flash: fl });
      else if (st === 'mord' || st === 'coince') { const k = st === 'mord' ? 1 - e.s / .5 : 1; K.blit(st === 'coince' ? 'eel_slam' : 'eel_bite', e.x + e.face * (20 + 40 * k), ICE - 14 + sink, { flip: f, flash: fl, rot: st === 'coince' ? Math.sin(e.t * 18) * .03 : 0 }); }
      else { const k = clamp((e.base - e.s) / .32, 0, 1), n = 'eel_up' + Math.min(3, Math.floor(k * 4)), tell = e.s < .6; K.blit(n, e.x - (tell ? e.face * 12 : 0), ICE + 6 + sink, { flip: f, flash: fl, rot: tell ? -.08 * e.face : Math.sin(e.t * 3) * .03 }); }
      // l'œil crevé par Iris : une couture, à la place du blanc
      c.restore(); if (e.dead) return; if (st === 'dehors' && e.s < .6) G().text('!', e.x + e.face * 30, ICE - 186, 32, '#ff6a50', 'center'); if (st === 'coince') G().text('▼', e.x + e.face * 60, ICE - 110 + Math.sin(e.t * 8) * 4, 16, '#ffd860', 'center'); if (st === 'grab') G().text('LA CLÉ !', S.x - 70, S.y - 104, 16, Math.floor(e.t * 6) % 2 ? '#ffd860' : '#ff6a50', 'center');
    },
  });

  /* ========== LA VEUVE : trois mètres trente d'ailes. On ne peut la toucher que posée ========== */
  const D = '#241c2a', B = '#3a2c38', M = '#54424c', S = '#d8a0a0', C = '#e8dccc';
  const neck = (p, x, y, dx, dy) => { p.L([[x, y], [x + dx * .5, y + dy * .2 - 8], [x + dx, y + dy]], 13, S); p.E(x + 2, y + 2, 17, 12, C); for (let i = 0; i < 5; i++) p.E(x - 10 + i * 6, y + 8 + (i % 2) * 3, 5, 6, '#c8b8ac'); p.E(x + dx + 5, y + dy - 2, 13, 11, S); p.P([[x + dx + 13, y + dy - 8], [x + dx + 40, y + dy + 1], [x + dx + 34, y + dy + 12], [x + dx + 12, y + dy + 6]], '#d8b868'); p.B(x + dx + 6, y + dy - 6, 5, 4, '#ff3a20'); p.B(x + dx - 6, y + dy + 6, 10, 2, '#b87878'); };
  const wing = (p, x, y, d, tipx, tipy, w) => { p.P([[x, y - 12], [x + d * tipx * .45, y + tipy * .6 - 20], [x + d * tipx, y + tipy], [x + d * tipx * .8, y + tipy + w * .5], [x + d * tipx * .5, y + tipy * .5 + w], [x, y + w * .5]], B); p.L([[x, y - 8], [x + d * tipx * .45, y + tipy * .6 - 14], [x + d * tipx * .96, y + tipy + 2]], 9, M); for (let i = 0; i < 7; i++) { const u = .42 + i * .095, a = x + d * tipx * u, b = y + tipy * u; p.L([[a, b + 4], [a + d * 10, b + w * (1.05 - i * .07)]], 10, i % 2 ? D : B); } };
  KIT.define('veuve_vol0', 340, 200, 170, 100, p => { wing(p, 150, 100, -1, 142, -66, 66); wing(p, 190, 100, 1, 142, -66, 66); p.E(170, 110, 44, 25, D); p.P([[128, 108], [92, 126], [98, 144], [140, 126]], B); neck(p, 202, 104, 26, 10); for (const x of [160, 182]) { p.L([[x, 132], [x + 4, 152]], 7, '#c8a050'); p.L([[x - 6, 156], [x + 4, 152], [x + 14, 157]], 4, '#e8c878'); } });
  KIT.define('veuve_vol1', 340, 200, 170, 100, p => { wing(p, 150, 100, -1, 136, 40, 50); wing(p, 190, 100, 1, 136, 40, 50); p.E(170, 106, 44, 25, D); p.P([[128, 104], [92, 122], [98, 140], [140, 122]], B); neck(p, 202, 100, 26, 10); for (const x of [160, 182]) { p.L([[x, 128], [x + 4, 148]], 7, '#c8a050'); p.L([[x - 6, 152], [x + 4, 148], [x + 14, 153]], 4, '#e8c878'); } });
  const stand = p => { for (const x of [150, 184]) { p.L([[x, 170], [x + 3, 208]], 10, '#c8a050'); p.L([[x - 12, 213], [x + 3, 208], [x + 20, 213]], 6, '#e8c878'); } };
  KIT.define('veuve_ouverte', 340, 220, 166, 214, p => { wing(p, 146, 112, -1, 138, -70, 92); wing(p, 188, 112, 1, 138, -70, 92); stand(p); p.E(166, 138, 40, 48, D); p.E(172, 146, 24, 34, M); for (let i = 0; i < 9; i++) p.E(156 + (i % 3) * 14, 126 + Math.floor(i / 3) * 16, 6, 7, i % 2 ? '#6a5660' : '#5c4852'); neck(p, 180, 100, 22, -34); });
  KIT.define('veuve_fermee', 200, 220, 86, 214, p => { stand({ ...p, L: (a, w, c) => p.L(a.map(q => [q[0] - 80, q[1]]), w, c) }); p.E(84, 134, 42, 56, D); p.P([[60, 90], [30, 140], [22, 196], [52, 200], [92, 176], [96, 100]], B); for (let i = 0; i < 5; i++) p.L([[50 + i * 6, 116 + i * 6], [28 + i * 9, 194 - i * 3]], 8, i % 2 ? D : M); neck(p, 104, 96, 52, -16); });
  KIT.define('veuve_bec', 240, 220, 86, 214, p => { stand({ ...p, L: (a, w, c) => p.L(a.map(q => [q[0] - 80, q[1]]), w, c) }); p.E(84, 140, 42, 52, D); p.P([[60, 96], [30, 146], [22, 196], [52, 200], [92, 180], [96, 106]], B); for (let i = 0; i < 5; i++) p.L([[50 + i * 6, 122 + i * 6], [28 + i * 9, 194 - i * 3]], 8, i % 2 ? D : M); neck(p, 110, 114, 72, 44); });
  N3.add('veuve', {
    k: { hp: 148, w: 92, h: 130, blood: '#8a2a34', heavy: true, boss: true, fly: true, fixed: true, label: 'LA VEUVE', touch: 0 },
    spawn: A => G().makeEnemy('veuve', A.x1 + 200, A.floor - 300, { st: 'enter', s: 1.7, awake: true, inArena: true, face: -1, n: 0 }),
    armor: e => e.st === 'cou' ? 1.7 : e.st === 'pose' ? 1 : e.st === 'plonge' ? .6 : e.st === 'emporte' ? .5 : 0,
    head: e => e.st === 'cou' ? [e.x + e.face * 74, e.y - 48, 16, 14] : e.st === 'pose' ? [e.x + e.face * 40, e.y - 78, 15, 13] : null,
    ai(e, dt, dx) {
      const A = G().arena, P = G().P; if (!A) return; const F = A.floor, rage = e.hp < e.k.hp * .5, x0 = A.x0 + 80, x1 = A.x1 - 80, ground = F - 68; e.vx = e.vy = 0; e.push = 0;
      const land = () => { e.st = 'atterrit'; e.s = .7; e.to = P.x < (A.x0 + A.x1) / 2 ? x1 - 30 : x0 + 30; e.x = e.to; e.y = F - 420; e.face = Math.sign(P.x - e.x) || 1; };
      if (e.st === 'enter') { const u = 1 - e.s / 1.7; e.x = A.x1 + 260 - u * (A.x1 - A.x0 + 520); e.y = F - 250; e.face = -1; if (e.s <= 0) { e.st = 'tourne'; e.s = 1.4; } }
      else if (e.st === 'tourne') { e.y = F - 560; e.x += clamp(P.x - e.x, -260 * dt, 260 * dt); if (e.s <= 0) { e.n++; if (e.n % 3 === 1) { e.st = 'lache'; e.s = 1.7; e.k3 = 0; } else { e.st = 'vise'; e.s = .95; e.go = P.x < (A.x0 + A.x1) / 2 ? 1 : -1; } } }
      else if (e.st === 'lache') { const k = Math.floor((1.7 - e.s) / .5); if (k > e.k3 - 1 && e.k3 < 3) { e.k3++; G().enemyShot({ x: clamp(P.x + (e.k3 - 2) * 62 + rnd(-16, 16), A.x0 + 20, A.x1 - 20), y: F - 300, vy: 0, g: 0, fallIn: .7, rock: true, fer: true, r: 11, life: 4 }); } if (e.s <= 0) { e.st = 'vise'; e.s = .95; e.go = P.x < (A.x0 + A.x1) / 2 ? 1 : -1; } }
      else if (e.st === 'vise') { e.y = F - 560; if (e.s <= 0) { e.st = 'plonge'; e.face = e.go; e.x = e.go > 0 ? A.x0 - 230 : A.x1 + 230; e.hit = false; } }
      else if (e.st === 'plonge') {
        e.x += e.go * 600 * dt; e.y = F - 104; if (!e.hit && Math.abs(P.x - e.x) < 62 && P.y - (P.crouch ? 50 : 76) < F - 58 && P.y > F - 170 && !P.dead && !(P.inv > 0) && !(P.slide > 0)) { e.hit = true; if (rage) { e.st = 'emporte'; e.s = 3.2; e.coups = 0; G().shake = 8; return; } G().hurt(1.4); }
        if (e.go > 0 ? e.x > A.x1 + 230 : e.x < A.x0 - 230) land();
      } else if (e.st === 'emporte') {                      // dans les serres : la clé, vite
        const cx = (A.x0 + A.x1) / 2 + Math.sin(e.t * 1.3) * 120; e.x += clamp(cx - e.x, -240 * dt, 240 * dt); e.y += (F - 250 - e.y) * dt * 2.4; e.face = Math.sin(e.t * 1.3 + 1.6) > 0 ? 1 : -1;
        P.x = clamp(e.x + 6, A.x0 + 20, A.x1 - 20); P.y = e.y + 134; P.vy = 0; P.vx = 0; P.ground = false; P.on = null; P.climb = null; P.inv = .3; if (G().pressed.fire || G().pressed.jump) { P.knife = .24; e.coups++; G().burst(P.x, P.y - 80, 6, '#c8a050', 120); }
        if (e.coups >= 4 || P.dead) { G().damage(e, 10, P.x, true); P.inv = 1.4; land(); e.s = .9; } else if (e.s <= 0) { P.inv = 0; G().hurt(1.2); land(); }
      } else if (e.st === 'atterrit') { e.x = e.to; e.y += (ground - e.y) * Math.min(1, dt * 7); if (e.s <= 0) { e.y = ground; e.st = 'pose'; e.s = G().D.easy ? 6 : 5; e.bc = 1.2; G().shake = 6; G().burst(e.x, F, 26, '#eaf6ff', 180); G().P.x += 0; } }
      else if (e.st === 'pose' || e.st === 'cou') {
        e.y = ground; e.face = Math.sign(dx) || 1; e.bc -= dt; if (e.st === 'pose' && (N3.cur.wind?.() || 0)) { e.st = 'cou'; e.s = Math.max(e.s, 2.4); }
        if (e.st === 'pose' && e.s < 2.6 && e.s > 1.6) e.push = e.face;   // elle bat des ailes : on recule
        if (Math.abs(dx) < 150 && e.bc <= 0 && !(e.bt > 0)) { e.bt = .8; } if (e.bt > 0) { e.bt -= dt; if (e.bt < .25 && !e.bh) { e.bh = true; const r = (P.x - e.x) * e.face; if (r > -30 && r < 134 && P.y > F - 100) G().hurt(1.2); G().shake = 4; } if (e.bt <= 0) { e.bh = false; e.bc = 1.7; } }
        if (e.s <= 0 && !(e.bt > 0)) { e.st = 'envol'; e.s = .7; }
      } else if (e.st === 'envol') { e.y -= 700 * dt; if (e.s <= 0) { e.st = 'tourne'; e.s = rage ? 1.3 : 1.9; } }
    },
    killed(e) { e.y0 = e.y; e.vx = e.vy = 0; G().shake = 14; G().burst(e.x, e.y, 60, '#54424c', 260, 300, 1.2, 4); N3.cur.gust?.(e.x < px(132) ? 1 : -1); },
    back() { const e = G().enemies.find(o => o.type === 'veuve' && !o.dead), A = G().arena; if (!e || !A) return; },
    front() {
      const e = G().enemies.find(o => o.type === 'veuve' && !o.dead), A = G().arena; if (!e || !A) return; const c = G().ctx, F = A.floor, t = G().T;
      if (['tourne', 'lache', 'vise'].includes(e.st)) { c.globalAlpha = .45; c.fillStyle = '#05040a'; c.beginPath(); c.ellipse(e.x, F + 4, 96 + Math.sin(t * 5) * 10, 9, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(e.x, F + 4, 30, 14, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
      if (e.st === 'vise') { if (Math.floor(t * 10) % 2) R(A.x0, F - 108, A.x1 - A.x0, 3, '#ff5a40'); const x = e.go > 0 ? Math.max(A.x0, G().camX) + 26 : Math.min(A.x1, G().camX + G().W) - 26; G().text(e.go > 0 ? '→' : '←', x, F - 96, 32, '#ff6a50', 'center'); G().text('▼', G().P.x, G().P.y - 96 + Math.sin(t * 9) * 4, 16, '#ffd860', 'center'); }
      if (e.st === 'emporte') G().text('LA CLÉ !', G().P.x, G().P.y + 24, 16, Math.floor(t * 8) % 2 ? '#ffd860' : '#ff6a50', 'center');
    },
    draw(e) {
      const st = e.st, fl = e.flash > 0, o = { flip: e.face < 0, flash: fl }; if (['tourne', 'lache', 'vise'].includes(st) && !e.dead) return;
      if (e.dead) { const u = e.die; if (ATLAS.veuve_d0) { K.blit('veuve_d' + Math.min(3, Math.floor(u * 6)), e.x + u * 60, e.y0 - 40 * Math.sin(u * 3) + u * u * 260, { flip: e.face < 0 }); return; } K.blit('veuve_vol0', e.x + u * 60, e.y0 - 40 * Math.sin(u * 3) + u * u * 260, { flip: e.face < 0, rot: u * 2.2, a: 1 }); return; }
      if (st === 'pose' || st === 'cou' || st === 'atterrit' && e.s < .25) { const n = e.bt > 0 && e.bt < .3 ? 'veuve_bec' : st === 'cou' ? 'veuve_fermee' : 'veuve_ouverte', real = { veuve_ouverte: e.bt > .3 ? 'veuve_a0' : 'veuve_s' + [1, 2, 3, 2][Math.floor(e.t * 5) % 4], veuve_fermee: 'veuve_s0', veuve_bec: 'veuve_a' + (e.bt > .2 ? 1 : e.bt > .1 ? 2 : 3) }[n], back = e.bt > .3 ? -8 * e.face : 0; const gr = st === 'atterrit' ? .8 + .2 * Math.min(1, Math.max(0, (.25 - e.s) / .2)) : 1; if (st !== 'atterrit') e.neige = 0; else if (!e.neige) { e.neige = 1; G().burst(e.x, G().arena ? G().arena.floor : e.y + 68, 34, '#eaf6ff', 240, 500, .6, 3); } K.blit(ATLAS[real] ? real : n, e.x + back, e.y + 68, { ...o, sx: gr, sy: gr * (1 + Math.sin(e.t * 4) * .015), rot: st === 'cou' ? Math.sin(e.t * 14) * .04 : 0 }); if (e.bt > .3) G().text('!', e.x + e.face * 30, e.y - 130, 32, '#ff6a50', 'center'); else G().text('▼', e.x, e.y - 156 + Math.sin(e.t * 8) * 4, 16, '#ffd860', 'center'); return; }
      const f = Math.floor(e.t * (st === 'plonge' ? 3 : 7)) % 2, n = 'veuve_vol' + (st === 'atterrit' ? 0 : f); K.blit(!ATLAS.veuve0 ? n : st === 'plonge' ? 'veuve_t' + Math.floor(e.t * 6) % 2 : st === 'atterrit' ? 'veuve_t2' : 'veuve' + Math.floor(e.t * 11) % 6, e.x, e.y, { ...o, rot: st === 'plonge' ? .06 * e.face : 0 });
    },
  });
}
