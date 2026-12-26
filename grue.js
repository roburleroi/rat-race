/* LA GRUE, mini boss de l'atelier (niveau 1) : elle roule au plafond, son ombre prévient, elle lâche un moteur ; puis elle redescend son crochet. */
'use strict';
{
  const { px, clamp, INK, R } = N3.kit, K = N3.kit; let loads = [];
  const img = (n, x, y, flip, flash, rot) => { if (!ATLAS[n]) return false; K.G.sprite(n, x, y, flip, flash, rot); return true; };
  function motor(x, y, rot = 0) { if (OBJ.has('grue_moteur')) { const c = K.G.ctx; c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(rot); OBJ.mid('grue_moteur', 0, -8); c.restore(); return; } if (img('grue_moteur', x, y, false, false, rot)) return; const c = K.G.ctx; c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(rot); R(-24, -16, 48, 32, INK); R(-22, -14, 44, 28, '#5c6470'); R(-22, -14, 44, 6, '#8a94a0'); for (let i = 0; i < 4; i++) R(-18 + i * 10, -6, 6, 16, '#343a44'); R(-6, -21, 12, 6, '#8a7450'); R(14, 2, 6, 6, '#c0502a'); c.restore(); }
  N3.add('grue', {
    k: { hp: 44, w: 92, h: 50, blood: '#ffb03a', heavy: true, metal: true, fly: true, fixed: true, boss: true, label: 'LA GRUE' },
    reset() { loads = []; },
    spawn: arena => K.G.makeEnemy('grue', arena.x1 - 120, arena.floor - 218, { st: 'enter', s: 1.5, awake: true, inArena: true, rail: arena.floor - 246, hook: 40, load: true, side: 1, n: 0 }),
    armor: e => e.st === 'fetch' ? 1 : .3,               // la cabine n'est fragile que penchée sur son crochet
    ai(e, dt) {
      const G = K.G;
      const P = G.P, A = G.arena; if (!A) return; const rage = e.hp < e.k.hp / 2, x0 = A.x0 + 60, x1 = A.x1 - 60;
      e.vx = 0;
      if (e.st === 'enter') { if (e.s <= 0) { e.st = 'roll'; e.s = 3; } }
      else if (e.st === 'roll') {
        const d = P.x - e.x; e.vx = clamp(d * 3, -1, 1) * (rage ? 210 : 160) * (Math.abs(d) < 60 ? Math.abs(d) / 60 : 1); e.hook += (46 - e.hook) * dt * 3;
        if ((Math.abs(d) < 26 && e.s < 2.3) || e.s <= 0) { e.st = 'tell'; e.s = rage ? .4 : .55; }
      } else if (e.st === 'tell') { if (e.s <= 0) { loads.push({ x: e.x, y: e.y + e.hook + 24, vy: 0, floor: A.floor }); e.load = false; e.n++; G.shake = 4; if (rage && e.n % 2) { e.st = 'reload'; e.s = .7; } else { e.st = 'go2'; e.side = P.x > (x0 + x1) / 2 ? -1 : 1; } } }
      else if (e.st === 'reload') { if (e.s <= 0) { e.load = true; e.st = 'roll'; e.s = 2.2; } }     // en colère, il en garde un second
      else if (e.st === 'go2') { const tx = e.side > 0 ? x1 : x0; e.vx = Math.sign(tx - e.x) * 260; e.hook += (30 - e.hook) * dt * 4; if (Math.abs(tx - e.x) < 8) { e.x = tx; e.vx = 0; e.st = 'fetch'; e.s = rage ? 2.6 : 3.2; } }
      else if (e.st === 'fetch') { const low = A.floor - e.y - 46; e.hook += (e.s > .8 ? low - e.hook : 60 - e.hook) * dt * 2.4; if (e.s <= .8) e.load = true; if (e.s <= 0) { e.st = 'roll'; e.s = 3; } }
      e.x = clamp(e.x + e.vx * dt, x0, x1);
    },
    killed(e) { const G = K.G; G.shake = 14; loads = []; G.burst(e.x, e.y, 40, '#ffb03a', 260, 500, .8, 4); G.say(null, 0, 'LE CONTREPOIDS LÈVE LA PORTE', 2.6); },
    tick(dt) {
      const G = K.G;
    const P = G.P;
    for (const l of loads) {
      l.vy = Math.min(l.vy + 1500 * dt, 900); l.y += l.vy * dt;
      if (l.y >= l.floor - 16) { l.gone = true; G.shake = 10; G.burst(l.x, l.floor - 8, 34, '#8a7c70', 230, 600, .7, 4); G.burst(l.x, l.floor - 14, 16, '#ffd050', 200, 500, .3, 2); if (Math.abs(P.x - l.x) < 46 && P.y > l.floor - 60) G.hurt(1.8); for (const d of [-1, 1]) G.foes.push({ x: l.x + d * 30, y: l.floor - 11, vx: d * 170, vy: 0, g: 0, wave: true, r: 9, life: .8 }); }
    }
    loads = loads.filter(l => !l.gone);
    },
    draw(e) {
      const G = K.G;
      const A = G.arena, c = G.ctx, T = G.T, x = Math.round(e.x), y = Math.round(e.y), low = A ? A.floor : e.y + 280, x0 = A ? A.x0 : e.x - 300, x1 = A ? A.x1 : e.x + 300, drop = 0, sol = low - 40, tombe = e.dead ? Math.min(sol - y, 1100 * Math.max(0, e.die - .45) ** 2) : 0, choc = e.dead && y + tombe >= sol;
      if (e.dead) {                                     // trois explosions, le rail lâche, la cabine s'écrase et fume
        const n = Math.min(3, 1 + Math.floor(e.die / .16)); while ((e.boums || 0) < n) { e.boums = (e.boums || 0) + 1; const q = [[0, 0], [-34, 14], [30, -12]][e.boums - 1]; G.parts.push({ fx: 'explosion', x: x + q[0], y: y + q[1], vx: 0, vy: 0, g: 0, life: .5, max: .5, s: .9 }); }
        if (choc && !e.pose_) { e.pose_ = true; G.shake = 12; G.burst(x, low - 6, 30, '#8a7c70', 240, 600, .7, 4); G.burst(x, low - 20, 18, '#ffd050', 220, 500, .4, 2); G.parts.push({ fx: 'explosion', x, y: low - 44, vx: 0, vy: 0, g: 0, life: .55, max: .55, s: 1.3 }); }
        if (Math.random() < .35) G.parts.push({ fx: 'fumee', x: x + (Math.random() - .5) * 50, y: y + tombe - 26, vx: 0, vy: -50, g: 0, life: .7, max: .7, s: .9, a: .8 });
      }
      const peinte = OBJ.has('grue_cabine'); if (peinte) OBJ.rowX('grue_rail', x0, x1, e.rail - 8); else { R(x0, e.rail - 8, x1 - x0, 12, INK); R(x0, e.rail - 7, x1 - x0, 4, '#8a6a3a'); R(x0, e.rail - 3, x1 - x0, 5, '#5a4426'); for (let q = x0 + 10; q < x1; q += 34) R(q, e.rail - 5, 3, 6, '#3a2c18'); }
      for (const s of [x0 + 26, x1 - 26]) if (!e.dead) { if (!peinte) R(s - 26, low - 24, 52, 24, INK); motor(s, low - 14); }
      if (e.dead && drop > .6) { c.globalAlpha = Math.max(0, 1 - (drop - .6) * 2.5); }
      if (e.load && !e.dead) { const w = 34 + Math.sin(T * 14) * (e.st === 'tell' ? 5 : 1); c.globalAlpha = e.st === 'tell' ? .75 : .45; c.fillStyle = '#05040a'; c.beginPath(); c.ellipse(x, low - 2, w, 6, 0, 0, 7); c.fill(); c.globalAlpha = 1; if (e.st === 'tell' && Math.floor(T * 14) % 2) R(x - 34, low - 3, 68, 2, '#ff6a50'); }
      if (e.dead) ; else if (peinte && OBJ.along('cable', [[x, y + 20], [x, y + 22 + e.hook]])) OBJ.hang('crochet', x, y + 14 + e.hook, { s: .8 }); else { R(x - 1, y + 20, 2, e.hook, '#c8c4d0'); R(x - 6, y + 18 + e.hook, 12, 7, INK); R(x - 5, y + 19 + e.hook, 10, 4, '#d8a03c'); } if (e.load) motor(x, y + e.hook + 40, Math.sin(T * 3) * .05);
      if (e.dead && OBJ.has('grue_morte')) { c.globalAlpha = Math.max(0, 1 - Math.max(0, e.die - 1.45) / .25); OBJ.mid('grue_morte', x, y - 2 + tombe, { sx: 1.3, sy: 1.05, rot: choc ? .16 : Math.min(.3, Math.max(0, e.die - .2) * .7) + Math.sin(e.die * 40) * .02 }); c.globalAlpha = 1; } else if (peinte) { OBJ.mid('grue_cabine', x, y - 2, { sx: 1.3, sy: 1.05, lit: e.flash > 0 }); if (e.st === 'tell' && Math.floor(T * 16) % 2) G.glowAt(G.BG.T.red, x + 36, y - 14, 1); if (e.st === 'fetch') G.glowAt(G.BG.T.warm, x, y - 6, .8); } else if (!img('grue_cabine', x, y, false, e.flash > 0)) {
        const f = e.flash > 0, body = f ? '#ffffff' : e.hp < e.k.hp / 2 ? '#7a4a34' : '#35633f';
        for (const w of [-30, 30]) { R(x + w - 8, e.rail - 14, 16, 12, INK); R(x + w - 6, e.rail - 12, 12, 8, '#8a94a0'); } R(x - 47, y - 25, 94, 50, INK); R(x - 45, y - 23, 90, 46, body); R(x - 45, y - 23, 90, 5, f ? '#ffffff' : '#5c9460'); R(x - 45, y + 14, 90, 5, f ? '#ffffff' : '#e8e6de');
        for (let i = 0; i < 6; i++) R(x - 45 + i * 16, y + 14, 8, 5, '#c0262c');
        R(x - 20, y - 15, 40, 24, INK); R(x - 18, y - 13, 36, 20, e.st === 'fetch' ? '#ffd98a' : '#4a6a72'); const lean = e.st === 'fetch' ? 6 : 0; R(x - 7 + lean, y - 9, 13, 16, INK); R(x - 5 + lean, y - 7, 9, 8, '#d8a888'); R(x - 7 + lean, y - 11, 14, 4, '#d8c23a'); R(x - 6 + lean, y + 1, 11, 6, '#2f4a68');
        R(x + 30, y - 14, 9, 9, e.st === 'tell' ? (Math.floor(T * 16) % 2 ? '#ff4a3c' : '#5a1a1a') : '#8a2a20');
      }
      if (e.st === 'fetch' && !e.dead) { G.glowAt(G.BG.T.warm, x, y, .8); G.text('▼', x, y - 34 + Math.sin(T * 8) * 3, 16, '#ffd860', 'center'); }
      c.globalAlpha = 1;
    },
    front() { for (const l of loads) motor(l.x, l.y, l.vy * .0004); },
  });
}
