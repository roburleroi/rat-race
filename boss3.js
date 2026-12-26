/* Niveau 3 : LE GARDIEN (mini boss, sur la glace) et LA CAPITAINE SOREL (gros boss, à Pont Neuf). */
'use strict';
{
  const K = N3.kit, { px, rnd, clamp, INK, R } = K, G = () => K.G;

  /* ========== LE GARDIEN : il charge et ne sait pas s'arrêter ; sa crosse et ses jambières arrêtent les balles ; dans son dos, rien ========== */
  const goalie = pose => p => {
    const W = '#e4e6ec', B = '#3a5a9a', J = '#b83a3e', D = '#8a2a30', S = '#c8a060', lean = pose === 'charge' ? 14 : pose === 'swing' ? 4 : 0, y0 = 128;
    if (pose === 'back') {                                 // sonné, de dos, plié sur la balustrade
      p.L([[46, 96], [40, y0 - 8]], 20, W); p.L([[74, 96], [80, y0 - 8]], 20, W); p.B(30, 100, 20, 5, B); p.B(72, 100, 20, 5, B); p.B(28, y0 - 6, 26, 5, '#a8b0bc'); p.B(70, y0 - 6, 26, 5, '#a8b0bc');
      p.E(62, 70, 34, 34, J); p.B(30, 78, 62, 7, '#e8e4dc'); p.B(52, 50, 6, 20, '#f4f1e6'); p.B(64, 50, 6, 20, '#f4f1e6'); p.B(48, 48, 14, 5, '#f4f1e6'); p.E(70, 34, 15, 14, '#d8dce4'); p.B(60, 26, 22, 4, B); p.L([[92, 60], [106, 76]], 12, D); p.L([[34, 60], [24, 80]], 12, D); return;
    }
    p.L([[44, 88], [36 - lean, y0 - 10]], 22, '#c4c8d2'); p.B(26 - lean, 100, 20, 5, B); p.B(22 - lean, y0 - 6, 30, 5, '#a8b0bc');
    p.L([[70, 88], [76 + lean, y0 - 10]], 24, W); p.B(66 + lean * .7, 94, 22, 6, B); p.B(68 + lean * .8, 108, 22, 5, B); p.B(64 + lean, y0 - 6, 32, 5, '#a8b0bc');
    p.E(58 + lean, 62, 30, 32, J); p.B(32 + lean, 74, 54, 6, '#e8e4dc'); p.B(34 + lean, 82, 50, 5, D); p.E(38 + lean, 48, 13, 13, D);
    const hx = 72 + lean * 1.6; p.E(hx, 26, 17, 18, W); p.B(hx + 1, 16, 15, 22, '#5a6270'); for (let i = 0; i < 4; i++) p.B(hx + 2 + i * 4, 16, 2, 22, '#c8ccd8'); p.B(hx + 1, 22, 15, 2, '#c8ccd8'); p.B(hx + 1, 30, 15, 2, '#c8ccd8'); p.L([[hx - 9, 10], [hx - 2, 20], [hx - 8, 34]], 2, '#8a3a3a'); p.B(hx + 5, 24, 4, 3, '#ff9a30'); p.B(hx + 11, 24, 4, 3, '#ff9a30');
    if (pose === 'charge') { p.L([[82, 58], [108, 78]], 14, D); p.L([[104, 76], [150, 112]], 6, S); p.L([[146, 112], [172, 118]], 9, S); p.E(108, 78, 10, 10, '#6a4a34'); }
    else if (pose === 'swing') { p.L([[76, 52], [100, 34]], 14, D); p.L([[96, 40], [136, 8]], 6, S); p.L([[132, 10], [154, 20]], 9, S); p.E(100, 34, 10, 10, '#6a4a34'); }
    else { p.L([[80, 58], [98, 74]], 14, D); p.L([[96, 70], [112, 116]], 6, S); p.L([[110, 118], [138, 122]], 9, S); p.E(98, 74, 10, 10, '#6a4a34'); }
    p.L([[44, 60], [58, 82]], 13, J); p.E(62, 84, 12, 13, '#8a6038');
  };
  for (const n of ['glide', 'charge', 'swing', 'back']) KIT.define('gardien_p' + n, 184, 134, 60, 128, goalie(n));
  let holes = [];
  N3.add('gardien', {
    k: { hp: 62, w: 74, h: 112, blood: '#c23a3a', heavy: true, body: true, boss: true, label: 'LE GARDIEN', touch: 1 },
    reset() { holes = []; },
    spawn: A => G().makeEnemy('gardien', A.x1 - 70, A.floor, { st: 'enter', s: 1.1, awake: true, inArena: true, face: -1, n: 0 }),
    armor(e, fromX, heavy) { if (e.st === 'stun') return heavy ? 1.6 : 1; if ((fromX - e.x) * e.face > 0) { if (Math.random() < .5) G().burst(e.x + e.face * 34, e.y - 60, 2, '#e8f0ff', 130, 300, .2, 1); return 0; } return .5; },
    head: () => null,
    ai(e, dt, dx, dy) {
      const A = G().arena, P = G().P; if (!A) return; const dir = Math.sign(dx) || 1, ad = Math.abs(dx), rage = e.hp < e.k.hp / 2, x0 = A.x0 + 54, x1 = A.x1 - 54; e.touch = e.st === 'charge' ? 1.7 : e.st === 'stun' ? 0 : 1;
      if (e.st === 'enter') { e.vx = -60; if (e.s <= 0) { e.st = 'aim'; e.s = 1; } }
      else if (e.st === 'aim') { e.vx *= .94; e.face = dir; if (e.s <= 0) { e.st = 'charge'; e.go = dir; } }
      else if (e.st === 'charge') {
        e.face = e.go; e.vx += (e.go * (rage ? 470 : 410) - e.vx) * dt * 3.4; if (Math.random() < .8) G().parts.push({ x: e.x - e.go * 30, y: e.y - 3, vx: -e.go * rnd(40, 120), vy: -rnd(20, 90), g: 260, life: .4, color: '#eaf6ff', size: 3 });
        if (e.go > 0 ? e.x > x1 : e.x < x0) { e.x = clamp(e.x, x0, x1); e.vx = 0; e.st = 'stun'; e.s = rage ? 2.6 : 3; G().shake = 12; G().burst(e.x + e.go * 40, e.y - 50, 34, '#eaf6ff', 240, 500, .7, 3); if (rage && !e.cracked) { e.cracked = true; } if (rage) for (const o of [A.x0 + (A.x1 - A.x0) * (.3 + Math.random() * .12), A.x0 + (A.x1 - A.x0) * (.6 + Math.random() * .12)]) if (holes.length < 2) holes.push({ x: o, w: 0, t: 1.3 }); }
      } else if (e.st === 'stun') { e.vx = 0; if (e.s <= 0) { e.st = ad < 110 ? 'swing' : 'aim'; e.s = rage ? .75 : .95; e.hit = false; e.face = dir; } }
      else if (e.st === 'swing') { e.vx = 0; if (e.s < .28 && !e.done) { e.done = true; const r = (P.x - e.x) * e.face; if (r > -20 && r < 112 && P.y > e.y - 60) G().hurt(1.5); G().shake = 4; } if (e.s <= 0) { e.done = false; e.st = 'aim'; e.s = 1; } }
      e.x = clamp(e.x, x0 - 4, x1 + 4);
    },
    tick(dt) { const P = G().P; for (const h of holes) { h.t -= dt; h.w = h.t > 0 ? 0 : Math.min(30, h.w + dt * 60); if (h.w > 20 && Math.abs(P.x - h.x) < h.w - 6 && P.y > px(44) - 6 && P.y < px(44) + 10 && !P.dead) { G().hurt(1, true); P.vy = -470; P.ground = false; P.on = null; P.inv = Math.max(P.inv, 1.2); G().fear(3); G().burst(h.x, px(44), 26, '#8ac4cc', 190); } } },
    killed(e) { G().shake = 12; G().burst(e.x, e.y, 60, '#8ac4cc', 260, 700, .9, 4); G().burst(e.x, e.y - 10, 30, '#ffffff', 200, 600, .8, 4); holes = []; G().pickups.push({ x: e.x + (e.x > px(374) ? -90 : 90), y: e.y - 40, vy: -200, kind: 'heart' }); },
    back() { for (const h of holes) if (G().onView(h.x, px(44), 60)) { const y = px(44); if (h.w < 4) { for (let i = 0; i < 7; i++) R(h.x - 36 + i * 11, y - 1 + (i % 2) * 2, 10, 2, '#4a7a94'); if (Math.floor(G().T * 8) % 2) R(h.x - 34, y - 3, 68, 1, '#ff6a50'); } } },
    front() { for (const h of holes) if (h.w >= 4) { const y = px(44); if (!OBJ.blit('eau_glacee', h.x, y - 3, .5, 0, { sx: (h.w * 2 + 8) / OBJ.size('eau_glacee')[0] })) { R(h.x - h.w - 2, y - 2, h.w * 2 + 4, 14, INK); R(h.x - h.w, y, h.w * 2, 12, '#16445a'); } R(h.x - h.w + 4 + Math.sin(G().T * 2) * 4, y + 3, 14, 1, '#8ac4cc'); for (const s of [-1, 1]) OBJ.mid('glace_bris', h.x + s * h.w, y, { s: .34, flip: s > 0 }) || R(h.x + s * h.w - 4, y - 4, 9, 5, '#eaf6ff'); } },
    draw(e) {
      const st = e.st, n = st === 'charge' ? 'charge' : st === 'stun' ? 'back' : st === 'swing' && e.s > .28 ? 'swing' : st === 'swing' ? 'charge' : 'glide', sink = e.dead ? Math.min(150, e.die * 130) : 0, c = G().ctx, y = e.y;
      if (st === 'aim' && !e.dead && G().arena) { const k = 1 - clamp(e.s, 0, 1), x1 = e.face > 0 ? G().arena.x1 - 20 : G().arena.x0 + 20, w = (x1 - e.x) * k; R(Math.min(e.x, e.x + w), y - 3, Math.abs(w), 3, Math.floor(G().T * 12) % 2 ? '#ff6a50' : '#ffd860'); }
      if (e.dead) { c.save(); c.beginPath(); c.rect(e.x - 200, y - 200, 400, 200); c.clip(); }
      const f = e.flash > 0, o = { flip: e.face < 0, a: 1 }; if (!e.dead) R(e.x - 40, y - 1, 80, 3, '#00000055');
      const pat = Math.floor(e.t * (st === 'charge' ? 17 : 10)) % 14, glisse = ATLAS.gardien_p0 && !e.dead && (st === 'charge' || Math.abs(e.vx) > 12 && st !== 'stun' && st !== 'swing'); if (glisse && st === 'charge' && Math.random() < .5) G().burst(e.x - e.face * 40, y - 2, 1, '#eaf6ff', 90, 500, .35, 2);
      const shown = [glisse ? 'gardien_p' + (pat < 8 ? pat : 14 - pat) : st === 'charge' ? 'gardien' + Math.floor(e.t * 8) % 4 : st === 'stun' ? 'gardien_s0' : st === 'swing' ? 'gardien_c' + (e.s > .5 && ATLAS.gardien_c3 ? 3 : e.s > .28 ? 0 : e.s > .13 || !ATLAS.gardien_c2 ? 1 : 2) : 'gardien_i0', 'gardien0'].find(q => ATLAS[q]);
      const jig = st === 'aim' ? Math.sin(G().T * 40) * 1.5 : 0; K.blit(shown || 'gardien_p' + n, e.x + jig, y + sink - (st === 'charge' ? Math.abs(Math.sin(e.t * 9)) * 3 : 0), { ...o, rot: e.dead ? Math.min(.5, e.die * .6) * e.face : 0 }); if (f) K.blit(shown || 'gardien_p' + n, e.x + jig, y + sink, { ...o, flash: true, a: .3 });
      if (e.dead) { c.restore(); R(e.x - 52, y - 3, 104, 8, '#16445a'); if (OBJ.has('glace_bris')) for (const s of [-1, 1]) OBJ.mid('glace_bris', e.x + s * 46, y - 1, { s: .5, flip: s > 0 }); else { R(e.x - 60, y - 5, 20, 7, '#eaf6ff'); R(e.x + 40, y - 5, 20, 7, '#eaf6ff'); } if (e.die > .9) { R(e.x - 12, y - 14, 24, 14, INK); R(e.x - 10, y - 12, 20, 11, '#d8dce4'); for (let i = 0; i < 4; i++) R(e.x - 6 + i * 5, y - 11, 2, 9, '#5a6270'); } return; }
      if (st === 'stun') { for (let i = 0; i < 3; i++) { const a = G().T * 5 + i * 2.1; R(e.x + Math.cos(a) * 24, y - 120 + Math.sin(a) * 6, 4, 4, '#ffd860'); } G().text('▼', e.x, y - 134 + Math.sin(G().T * 8) * 3, 16, '#ffd860', 'center'); } if (st === 'swing' && e.s > .28) G().text('!', e.x, y - 134, 16, '#ff6a50', 'center');
    },
  });

  /* ========== LA CAPITAINE SOREL ========== */
  const COAT = ['sorel', [['blue', '#3f7a50', 2.1], ['red', '#2c2c34', 1.2]]];
  /* pieds en (x, y) ; pose : '', 'walk', 'aim', 'bras' (un bras qui pend), 'coup', 'assise' */
  function figure(x, y, face, pose, t, dark, flash) {
    const f = Math.floor(t * 9) % 6, real = [/^coup\d/.test(pose) ? 'sorel_' + pose : pose === 'bouclier' ? 'sorel_shield' + (dark ? f : 0) : pose === 'tir' ? 'sorel_tir' : pose === 'walk' ? 'sorel_walk' + f : pose === 'aim' ? 'sorel_aim0' : pose === 'bras' ? 'sorel_hurt0' : pose === 'assise' ? 'sorel_bitten0' : 'sorel0', 'sorel0'].find(n => ATLAS[n]);
    if (real) K.blit(real, x, y, { flip: face < 0, flash }); else { const sit = pose === 'assise', c = G().ctx; c.save(); if (sit) { c.beginPath(); c.rect(x - 90, y - 200, 180, 200); c.clip(); } K.blit(pose === 'walk' ? 'achard_r' + f : 'achard_i' + Math.floor(t * 2) % 4, x, y + (sit ? 26 : 0), { flip: face < 0, dye: COAT, flash, rot: pose === 'coup' ? .2 : pose === 'bras' ? .08 : 0, sy: sit ? .86 : 1 }); c.restore();
      if (pose === 'aim') { const s = face; R(x + (s > 0 ? 6 : -30), y - 61, 24, 7, INK); R(x + (s > 0 ? 6 : -30), y - 60, 24, 5, '#3f7a50'); R(x + (s > 0 ? 28 : -44), y - 63, 16, 6, INK); R(x + (s > 0 ? 29 : -43), y - 62, 14, 4, '#8a90a0'); } if (pose === 'bras') { R(x - 3, y - 50, 8, 5, '#a02028'); R(x - 2, y - 45, 5, 14, '#7a1a20'); } }
    if (dark) { const c = G().ctx; c.globalAlpha = .55; c.fillStyle = '#1c1c2a'; c.globalCompositeOperation = 'source-atop'; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  }
  let beams = [], hitAt = null, phase = 0, fx = 0;
  const alive = () => G().enemies.find(e => e.type === 'sorel' && !e.dead);
  N3.add('sorel', {
    k: { hp: 96, w: 34, h: 86, blood: '#c23a3a', heavy: true, body: true, boss: true, label: 'LA CAPITAINE SOREL', touch: 0 },
    figure, reset() { beams = []; phase = 0; }, beams: () => beams, empty: () => phase === 3, at: () => fx,
    spawn(A) { phase = 1; G().arena.queue.push({ t: .8, side: 'r', type: 'gunner', x: A.x1 - 90, y: A.floor }, { t: 1, side: 'l', type: 'gunner', x: A.x0 + 60, y: A.floor }); return G().makeEnemy('sorel', A.x1 - 150, A.floor, { st: 'enter', s: 1.4, awake: true, inArena: true, face: -1, n: 0, up: true, ph: 1 }); },
    armor(e, fromX, heavy, dmg = 1) {
      const front = (fromX - e.x) * e.face > 0; if (e.st === 'enter' || e.st === 'fall') return 0;
      if (e.ph === 1 && e.up && front && !heavy) { G().burst(e.x + e.face * 22, e.y - 46, 3, '#d8f0ff', 140, 300, .2, 1); return 0; } let k = e.ph === 1 ? (e.up ? .6 : 1) : e.ph === 2 ? (e.st === 'open' ? 1.3 : .25) : (e.st === 'open' ? 1.2 : .55);
      const floor = e.ph === 1 ? 64 : e.ph === 2 ? 30 : 0; if (e.hp - dmg * k <= floor + .5) { if (e.ph === 3) { N3.DEF.sorel.last(e); return 0; } return Math.max(0, (e.hp - floor - .4) / dmg); } return k;
    },
    last(e) { if (e.over) return; e.over = true; phase = 3; const P = G().P; fx = e.x = P.x + P.face * 40; e.face = -P.face; e.vx = 0; for (const o of G().enemies) if (o !== e) { o.dead = true; o.die = 9; } G().playScene('morsure'); },
    ai(e, dt, dx, dy) {
      const A = G().arena, P = G().P, dir = Math.sign(dx) || 1, ad = Math.abs(dx); if (!A) { e.vx = 0; return; } e.touch = 0; e.wt = (e.wt || 0) + dt;
      if (e.ph === 1 && e.hp <= 65 && e.st !== 'fall') { e.st = 'fall'; e.s = 1.6; e.up = false; e.vx = 0; G().burst(e.x + e.face * 20, e.y - 40, 20, '#8a94a0', 180); G().shake = 5; }
      if (e.ph === 2 && e.hp <= 31 && e.st !== 'fall') { e.st = 'fall'; e.s = 1.9; e.vx = 0; for (const b of beams) b.on = false; G().say(e.x, e.y - 104, 'Vide.', 1.4); }
      if (e.st === 'enter') { e.face = dir; e.vx = 0; if (e.s <= 0) e.st = 'go'; }
      else if (e.st === 'fall') { e.vx = 0; if (e.s <= 0) { e.ph++; phase = e.ph; e.st = 'go'; e.cd = 1; if (e.ph === 2) light(A); if (e.ph === 3) { P.clip = 0; P.reload = 0; G().say(P.x, P.y - 104, 'PLUS DE BALLES. LA CLÉ !', 2.2); G().pickups.push({ x: A.x0 + (A.x1 - A.x0) / 2, y: A.floor - 200, vy: 0, kind: 'heart' }); } } }
      else if (e.ph === 1) {                              // le bouclier : il baisse quand elle tire et quand elle recharge
        if (e.st === 'go') { e.up = true; e.turn = (e.turn || 0) - dt; if (dir !== e.face && e.turn <= 0) { e.face = dir; e.turn = .7; } e.vx = ad > 230 ? e.face * 66 : 0; if (e.cd <= 0) { e.st = 'aim'; e.s = .6; e.n = 0; e.vx = 0; } }
        else if (e.st === 'aim') { e.up = false; if (e.s <= 0) { G().shootAt(e.x + e.face * 34, e.y - 58, 360, G().aimAt(e.x, e.y - 58), { bullet: true, r: 4 }); G().snd('pistol', e.x); e.n++; e.s = .32; if (e.n >= 3) { e.st = 'open'; e.s = 1.7; } } }
        else { e.up = false; e.vx = 0; if (e.s <= 0) { e.st = 'go'; e.cd = 1.9; } }
      } else if (e.ph === 2) {                            // les projecteurs : tant qu'ils brûlent, elle reste loin et vise
        const left = beams.filter(b => b.on).length; if (!left && e.st !== 'open') { e.st = 'open'; e.s = 3.6; e.vx = 0; G().say(e.x, e.y - 104, '…', 1); }
        if (e.st === 'open') { e.vx = 0; if (e.s <= 0) { light(A); e.st = 'go'; e.cd = 1.4; } }
        else if (e.st === 'go') { e.face = dir; const want = P.x < (A.x0 + A.x1) / 2 ? A.x1 - 90 : A.x0 + 90; e.vx = Math.abs(want - e.x) > 20 ? Math.sign(want - e.x) * 150 : 0; if (e.vx) e.face = Math.sign(e.vx); if (e.cd <= 0) { e.st = 'aim'; e.s = .75; e.vx = 0; e.face = dir; } }
        else if (e.s <= 0) { G().shootAt(e.x + e.face * 34, e.y - 58, 400, G().aimAt(e.x, e.y - 58), { tracer: true, r: 4 }); G().snd('pistol', e.x); e.st = 'go'; e.cd = 2.3; }
      } else {                                             // à vide : clé contre crosse
        if (e.st === 'go') { e.face = dir; e.vx = ad > 52 ? dir * 118 : 0; if (ad < 66 && e.cd <= 0 && Math.abs(dy) < 40) { e.st = 'coup'; e.s = .55; e.vx = 0; e.done = false; } }
        else if (e.st === 'coup') { if (e.s < .15 && !e.done) { e.done = true; const r = (P.x - e.x) * e.face; if (r > -10 && r < 78 && Math.abs(dy) < 50) G().hurt(1.3); } if (e.s <= 0) { e.st = 'open'; e.s = 1.1; } }
        else { e.vx = 0; if (e.s <= 0) { e.st = 'go'; e.cd = .5; } }
      }
      e.x = clamp(e.x, A.x0 + 40, A.x1 - 40);
    },
    tick(dt) {
      for (const b of beams) { b.k = clamp(b.k + (b.on ? dt * 1.4 : -dt * 4), 0, 1); b.x = b.bx + Math.sin(G().T * b.v + b.o) * 120; if (b.on && b.k > .85 && Math.abs(G().P.x - b.x) < 62) N3.burn = 1; }
    },
    bullet(b) { for (const l of beams) if (l.on && Math.abs(b.x - l.bx) < 20 && Math.abs(b.y - l.y) < 20) { if (--l.hp <= 0) { l.on = false; G().burst(l.bx, l.y, 26, '#ffe9b0', 210); G().shake = 3; } else G().burst(b.x, b.y, 5, '#ffe9b0', 110); return true; } return false; },
    /* la morsure : elle le tient à la gorge ; noir ; elle est assise, elle regarde sa main */
    bitten(t) { const P = G().P, x = fx, y = P.y; if (t <= 2) { figure(x, y, -P.face, 'coup', G().T); R(Math.min(x, P.x) + 4, y - 66, Math.abs(x - P.x) - 6, 7, INK); R(Math.min(x, P.x) + 5, y - 65, Math.abs(x - P.x) - 8, 5, '#3f7a50'); } else { figure(x, y, -P.face, 'assise', G().T); const hx = x - P.face * 15, hy = y - 40; R(hx - 4, hy - 4, 9, 9, INK); R(hx - 3, hy - 3, 7, 7, '#d8b098'); if (t > 3.4) { R(hx - 2, hy - 1, 2, 2, '#c0262c'); R(hx + 1, hy, 2, 2, '#c0262c'); R(hx - 1, hy + 2, 2, 5, '#a02028'); } if (t > 3.6) { R(hx - P.face * 6, y - 8, 10, 7, INK); R(hx - P.face * 6 + 1, y - 7, 8, 5, '#2c2c34'); } } },
    back() {
      for (const b of beams) { const x = b.bx, y = b.y; if (!G().onView(x, y + 100, 300)) continue; if (!OBJ.mid('spot', x, y - 4)) { R(x - 2, y - 40, 4, 30, '#2a2a32'); R(x - 16, y - 14, 32, 26, INK); R(x - 14, y - 12, 28, 22, '#5a6270'); R(x - 10, y + 6, 20, 8, b.on ? '#fffbe0' : '#2a2a32'); } if (b.on) G().glowAt(G().BG.T.warm, x, y + 4, .8); if (b.on && Math.floor(G().T * 6) % 2) R(x - 18, y - 16, 36, 2, '#ffd860'); }
    },
    front() {
      const c = G().ctx; for (const b of beams) if (b.k > .02) { const A = G().arena, f = A ? A.floor : px(70); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,244,206,${.26 * b.k})`; c.beginPath(); c.moveTo(b.bx - 10, b.y + 10); c.lineTo(b.bx + 10, b.y + 10); c.lineTo(b.x + 74, f); c.lineTo(b.x - 74, f); c.fill(); c.fillStyle = `rgba(255,250,226,${.4 * b.k})`; c.beginPath(); c.ellipse(b.x, f - 1, 74, 7, 0, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; }
    },
    draw(e) {
      if (G().scene && G().scene.id === 'morsure') return; const walk = Math.abs(e.vx) > 5, f = e.flash > 0, x = e.x, y = e.y; R(x - 18, y - 1, 36, 3, '#00000066');
      const gris = !!ATLAS.sorel_tir && !!ATLAS.sorel_shield0, tenu = gris && e.ph === 1 && e.up && e.st !== 'fall'; if (gris && e.ph === 1 && !tenu && e.st !== 'fall') G().sprite('sorel_bouclier', x - e.face * 17, y, e.face < 0, false, .1); if (tenu) { figure(x, y, e.face, 'bouclier', e.t, walk, f); } else
      figure(x, y, e.face, walk ? 'walk' : e.st === 'aim' ? (gris ? 'tir' : 'aim') : e.ph === 3 ? (e.st === 'coup' ? (ATLAS.sorel_coup0 ? 'coup' + (e.s > .15 ? 0 : e.s > .07 ? 1 : 2) : e.s < .2 ? 'coup' : 'bras') : 'bras') : e.st === 'open' && e.ph === 2 ? 'bras' : '', e.t, false, false); if (f && !tenu) figure(x, y, e.face, walk ? 'walk' : gris && e.st === 'aim' ? 'tir' : '', e.t, false, true);
      if (e.ph === 1 && !gris) { const u = e.up, s = e.face; if (e.st !== 'fall') G().sprite('shield0', x + s * (u ? 20 : -14), y + (u ? 0 : 2), s > 0, false, u ? 0 : .3); }
      if (e.ph === 3 && !ATLAS.sorel_coup0) { const s = e.face, up = e.st === 'coup' && e.s > .15; if (!OBJ.mid('fusil_vol', x + s * (up ? 6 : 22), y - (up ? 82 : 46), { s: .9, rot: s * (up ? -1.9 : 1.2), flip: s < 0 })) R(x + s * (up ? 4 : 20) - 3, y - (up ? 96 : 60), 6, 34, INK); if (!OBJ.has('fusil_vol')) R(x + s * (up ? 4 : 20) - 2, y - (up ? 95 : 59), 4, 32, '#7a5230'); }
      if (e.st === 'aim' && e.ph === 2 && Math.floor(G().T * 16) % 2) { const c = G().ctx; c.globalAlpha = .6; c.strokeStyle = '#ff3a30'; c.beginPath(); c.moveTo(x + e.face * 34, y - 58); c.lineTo(G().P.x, G().P.y - 44); c.stroke(); c.globalAlpha = 1; }
      if (e.st === 'aim' || e.st === 'coup' && e.s > .15) G().text('!', x, y - 104, 16, '#ff6a50', 'center'); if (e.st === 'open') G().text('▼', x, y - 104 + Math.sin(G().T * 8) * 3, 16, '#ffd860', 'center');
    },
  });
  /* elle sait ce qu'il a : quatre projecteurs s'allument, il reste toujours de l'ombre entre deux */
  function light(A) { const w = A.x1 - A.x0; beams = [.31, .44, .56, .69].map((k, i) => ({ bx: A.x0 + w * k, x: A.x0 + w * k, y: A.floor - 190, on: true, hp: 2, k: 0, v: .8 + i * .13, o: i * 1.7 })); }
}
