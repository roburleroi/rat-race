/* Lumière et ombre. La règle : les gardes ont besoin de lumière pour voir, les Cousins en ont peur.
   Un niveau l'utilise s'il a `shade` ; sinon rien ne change. */
'use strict';
const OMB = (() => {
  const TS = 24, px = c => c * TS, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const MAN = { gunner: 1, sniper: 1, shield: 1 }, REACH = 250;
  let G = null, bulbs = [], nests = [], flash = 0, seen = false, inLight = false, eye = 0, told = {};
  const on = () => !!(G && LEVEL.shade && bulbs.length);

  function reset() {
    bulbs = []; nests = []; flash = 0; seen = inLight = false; eye = 0;
    if (!LEVEL.shade) return;
    bulbs = LEVEL.shade.bulbs.map(([c, r, w]) => { const x = px(c), y = px(r); let f = y + 12; while (f < y + 600 && !G.solidAt(x, f)) f += 12; return { x, y, w: w * TS, floor: Math.floor(f / TS) * TS, ok: true, t: 0, sway: 0 }; });
    nests = LEVEL.shade.nests.map(n => ({ ...n, t: 0, done: false, st: 'idle' }));
  }

  /* ---------- où est la lumière ---------- */
  const half = (b, y) => 14 + clamp((y - b.y) / (b.floor - b.y), 0, 1) * b.w;
  const under = (b, x, y) => b.ok && y > b.y && y < b.floor + 8 && Math.abs(x - b.x) < half(b, y);
  const bulbAt = (x, y) => bulbs.find(b => under(b, x, y) && G.los(b.x, b.y + 14, x, y));
  const fireAt = (x, y) => G.embers.find(m => Math.hypot(m.x - x, m.y - y) < 190);
  const torchOn = e => !e.dead && MAN[e.type] && e.mood !== undefined;
  const eyeOf = e => [e.x + e.face * 12, e.y - (e.type === 'sniper' ? 72 : 66)];
  function inTorch(e, x, y) { const [ex, ey] = eyeOf(e), dx = (x - ex) * e.face, dy = y - ey, d = Math.hypot(dx, dy); return d < REACH && dx > 0 && Math.abs(Math.atan2(dy, dx) - .1) < .27 && G.los(ex, ey, x, y); }
  const torchAt = (x, y) => G.enemies.find(e => torchOn(e) && inTorch(e, x, y));

  /* ---------- les gardes ---------- */
  /* le bruit : ceux qui sont assez près viennent voir */
  function hear(x, y, r) { if (!on()) return; for (const e of G.enemies) if (!e.dead && MAN[e.type] && e.awake && e.mood !== 'alert' && Math.hypot(e.x - x, e.y - y) < r) look(e, x); }
  function look(e, x) { if (e.mood !== 'search') { e.mark = '?'; e.markT = 1.1; G.snd('grunt', e.x); } e.mood = 'search'; e.last = x; e.look = 4.5; e.know = Math.max(e.know || 0, .25); }
  /* voit-il Vincent ? */
  function sees(e) {
    if (!on() || !MAN[e.type]) return true;
    const P = G.P, dx = P.x - e.x, d = Math.hypot(dx, P.y - e.y), front = dx * e.face > 0;
    if (P.dead) return false;
    if (d < 74 && (front || e.mood === 'alert')) return true;                       // nez à nez, l'ombre n'aide plus
    return (inLight || flash > 0 || inTorch(e, P.x, P.y - 40)) && (front || e.mood === 'alert') && d < 520;
  }
  /* vrai : c'est nous qui le faisons bouger */
  function guard(e, dt, dx, dy) {
    if (!on() || !MAN[e.type]) return false;
    const P = G.P, dir = dx < 0 ? -1 : 1, [ex, ey] = eyeOf(e);
    if (e.mood === undefined) { e.mood = 'calm'; e.know = 0; e.last = e.x; e.hx = e.x; e.way = e.face; e.turn2 = rnd(1, 2.4); if (e.inArena) look(e, P.x); }
    e.markT = (e.markT || 0) - dt; e.know = clamp(e.know, 0, 1);
    const can = G.onView(e.x, e.y - 30, 0) && sees(e) && G.los(ex, ey, P.x, P.y - 40);
    if (can) { e.know += dt / ((e.mood === 'calm' ? .5 : .28) * G.D.wait); e.last = P.x; } else e.know -= dt / (e.mood === 'alert' ? 1.5 : 3);
    if (e.know >= 1 && e.mood !== 'alert') { e.mood = 'alert'; e.mark = '!'; e.markT = .8; e.cd = .35 * G.D.wait; G.snd('aim', e.x); for (const o of G.enemies) if (o !== e && !o.dead && MAN[o.type] && o.awake && o.mood === 'calm' && Math.abs(o.x - e.x) < 260 && Math.abs(o.y - e.y) < 120) look(o, P.x); }
    if (e.mood === 'alert' && e.know <= 0) { e.mood = 'calm'; look(e, e.last); }
    if (e.st !== 'go') return false;                                                 // il finit son geste
    if (e.mood === 'alert') { if (can) return false; e.face = Math.sign(e.last - e.x) || e.face; e.vx = e.hold || e.type === 'sniper' || Math.abs(e.last - e.x) < 20 ? 0 : e.face * 58; return true; }
    const blocked = s => !G.footing(e.x + s * 26, e.y) || G.solidAt(e.x + s * 26, e.y - 30);
    if (e.mood === 'search') {
      e.look -= dt; const far = e.last - e.x, s = Math.sign(far) || 1;
      if (Math.abs(far) > 24 && !e.hold && e.type !== 'sniper' && !blocked(s)) { e.face = s; e.vx = s * 62; }
      else { e.vx = 0; e.turn2 -= dt; if (e.turn2 <= 0) { e.turn2 = .95; e.face = -e.face; } else if (Math.abs(far) > 60 && e.turn2 > .9) e.face = s; }
      if (e.look <= 0) { if (e.inArena) { look(e, P.x); } else { e.mood = 'calm'; e.hx = e.x; e.know = 0; } }
      return true;
    }
    e.turn2 -= dt; const stay = e.hold || e.type === 'sniper';
    if (stay) { e.vx = 0; if (e.turn2 <= 0) { e.face = -e.face; e.turn2 = rnd(1.8, 2.6); } return true; }
    if (e.pause > 0) { e.pause -= dt; e.vx = 0; if (e.pause <= 0) { e.way = -e.way; } return true; }
    e.face = e.way; e.vx = e.way * 30;
    if ((e.x - e.hx) * e.way > (e.beat || 80) || blocked(e.way)) { e.pause = rnd(.7, 1.3); e.vx = 0; }
    return true;
  }
  /* un garde qui n'a rien vu tombe d'un coup */
  function sneak(e) { if (!on() || !MAN[e.type] || e.mood === undefined || e.mood === 'alert' || e.mood === 'search' && Math.abs(e.x - G.P.x) > 74) return 1; G.burst(e.x, e.y - 60, 8, '#f4f1e6', 170, 300, .25); G.stats.sneak = (G.stats.sneak || 0) + 1; return 12; }

  /* ---------- les lampes ---------- */
  function smash(b) { b.ok = false; b.t = 0; G.snd('lamp_break', b.x); G.burst(b.x, b.y, 22, '#ffe2a0', 190); G.burst(b.x, b.y, 8, '#c8ecf0', 130); hear(b.x, b.y + 60, 240); }
  function bullet(b) { if (!on()) return false; for (const l of bulbs) if (l.ok && Math.abs(b.x - l.x) < 13 && Math.abs(b.y - l.y) < 13) { smash(l); return true; } return false; }
  function blast(x, y, r) { if (!on()) return; for (const l of bulbs) if (l.ok && Math.hypot(l.x - x, l.y - y) < r + 20) smash(l); hear(x, y, 460); }
  function shot(loud) { if (!on()) return; flash = .7; hear(G.P.x, G.P.y, loud); }

  /* ---------- les Cousins ---------- */
  function cousin(e) {
    if (!on() || e.type !== 'cousin' || e.dead || e.st === 'flee' || e.st === 'perch') return;
    const y = e.y - 24, l = bulbAt(e.x, y) || fireAt(e.x, y) || torchAt(e.x, y); if (!l) return;
    e.st = 'flee'; e.s = 1.4; e.fleeDir = Math.sign(e.x - l.x) || -Math.sign(G.P.x - e.x) || 1; e.scared = true; G.snd('squeak', e.x); G.burst(e.x, e.y - 40, 6, '#ffe2a0', 90);
  }
  function nest(n, dt) {
    const P = G.P; if (n.done || P.dead) return;
    const dark = !bulbs.some(b => b.ok && b.x > px(n.c0) && b.x < px(n.c1)) && P.x > px(n.c0) && P.x < px(n.c1);
    if (!dark) { n.t = Math.max(0, n.t - dt); if (n.t <= 0) n.st = 'idle'; return; }
    n.t += dt; if (n.st === 'idle' && n.t > .7) { n.st = 'eyes'; G.snd('chatter', px(n.at[0][0])); }
    if (n.t > 2.4) { n.done = true; n.at.forEach(([c, r], i) => { const e = G.makeEnemy('cousin', px(c), px(r) + 50, { awake: true }); e.vy = 60; e.ground = false; e.leap = true; e.cd = .5 + i * .5; e.hx = e.x; G.enemies.push(e); G.snd('leap', e.x); }); }
  }

  function update(dt) {
    if (!on()) return;
    const P = G.P; flash -= dt; for (const b of bulbs) b.t += dt;
    inLight = !P.dead && !!(bulbAt(P.x, P.y - 40) || bulbAt(P.x, P.y - 8) || fireAt(P.x, P.y - 40));
    seen = inLight || flash > 0 || !!torchAt(P.x, P.y - 40);
    eye += clamp((seen ? 1 : 0) - eye, -dt * 6, dt * 6);
    for (const n of nests) nest(n, dt);
    for (const [c, r, line] of LEVEL.shade.lines || []) if (!told[c + line] && Math.abs(P.x - px(c)) < 40 && Math.abs(P.y - px(r)) < 60 && !G.arena) { told[c + line] = true; G.say(null, 0, line, 2.6); }
    if (!P.dead && P.ground && P.x > px(LEVEL.shade.exit) && !G.arena) G.win();
  }

  /* ---------- dessin ---------- */
  function lamp(b) {
    if (!G.onView(b.x, (b.y + b.floor) / 2, 420)) return; const { ctx, R } = G; let top = b.y - 14; while (top > b.y - 400 && !G.solidAt(b.x, top)) top -= 8;
    R(b.x - 1, top, 2, b.y - 10 - top, '#0d0b14'); R(b.x - 4, b.y - 14, 8, 5, '#0d0b14'); R(b.x - 13, b.y - 9, 26, 7, '#0d0b14'); R(b.x - 11, b.y - 8, 22, 4, '#4a5a4a');
    if (b.ok) { R(b.x - 6, b.y - 3, 12, 5, '#fff4c8'); G.glowAt(G.BG.T.warm, b.x, b.y, .9); } else { R(b.x - 5, b.y - 3, 3, 3, '#6a6672'); R(b.x + 2, b.y - 3, 2, 5, '#6a6672'); if (b.t < 3 && Math.random() < .12) G.burst(b.x, b.y, 3, '#ffd050', 90, 500, .3, 2); }
  }
  function mid() { if (on()) for (const b of bulbs) lamp(b); }
  /* les trous de lumière dans le noir ; g est réduit quatre fois */
  function holes(g, q, camX, camY) {
    if (!on()) return;
    for (const b of bulbs) if (b.ok && G.onView(b.x, (b.y + b.floor) / 2, 420)) for (const [k, a] of [[1.12, .35], [1, .6], [.82, .75]]) { const x = (b.x - camX) / q, y = (b.y - camY) / q, f = (b.floor + 10 - camY) / q, w0 = 14 * k / q, w1 = (14 + b.w) * k / q; g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.moveTo(x - w0, y - 4); g.lineTo(x + w0, y - 4); g.lineTo(x + w1, f); g.lineTo(x - w1, f); g.fill(); }
    for (const e of G.enemies) if (torchOn(e) && G.onView(e.x, e.y - 40, REACH)) { const [x, y] = eyeOf(e), a = e.face > 0 ? .1 : Math.PI - .1; g.save(); g.beginPath(); g.rect(-9, -9, 9999, (e.y + 3 - camY) / q + 9); g.clip(); for (const [s, l, al] of [[.27, 1, .45], [.2, .9, .5], [.11, .7, .6]]) { g.fillStyle = `rgba(0,0,0,${al})`; g.beginPath(); g.moveTo((x - camX) / q, (y - camY) / q); g.arc((x - camX) / q, (y - camY) / q, REACH * l / q, a - s, a + s); g.fill(); } g.restore(); }
  }
  /* par-dessus le noir : la couleur de la lumière, les yeux, les marques */
  function glow() {
    if (!on()) return; const { ctx, R, T } = G, P = G.P;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of bulbs) if (b.ok && G.onView(b.x, (b.y + b.floor) / 2, 420)) {
      const f = b.floor, w = 14 + b.w, gr = ctx.createLinearGradient(0, b.y, 0, f); gr.addColorStop(0, 'rgba(255,214,130,.34)'); gr.addColorStop(1, 'rgba(255,190,100,.08)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(b.x - 12, b.y); ctx.lineTo(b.x + 12, b.y); ctx.lineTo(b.x + w, f); ctx.lineTo(b.x - w, f); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,130,.5)'; ctx.fillRect(b.x - w, f - 1, w * 2, 3);
    }
    for (const e of G.enemies) if (torchOn(e) && G.onView(e.x, e.y - 40, REACH)) { const [x, y] = eyeOf(e), a = e.face > 0 ? .1 : Math.PI - .1, red = e.mood === 'alert', col = red ? '255,110,80' : e.mood === 'search' ? '255,220,120' : '190,220,255', gr = ctx.createRadialGradient(x, y, 4, x, y, REACH); gr.addColorStop(0, `rgba(${col},.42)`); gr.addColorStop(1, `rgba(${col},0)`); ctx.save(); ctx.beginPath(); ctx.rect(x - REACH, y - REACH, REACH * 2, e.y + 3 - y + REACH); ctx.clip(); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, REACH, a - .27, a + .27); ctx.fill(); ctx.restore(); }
    ctx.restore();
    for (const n of nests) if (n.st === 'eyes' && !n.done) for (const [c, r] of n.at) { const x = px(c), y = Math.max(px(r) + 16, G.camY + 34); if (Math.floor(T * 5 + c) % 9) { R(x - 7, y, 4, 4, '#ff9a20'); R(x + 3, y, 4, 4, '#ff9a20'); G.glowAt(G.BG.T.fire, x, y, .5); } }
    for (const e of G.enemies) if (!e.dead && MAN[e.type] && G.onView(e.x, e.y - 60, 20)) {
      const y = e.y - 104;
      if (e.markT > 0) G.text(e.mark, e.x, y - Math.min(1, (1.1 - e.markT) * 6) * 6, 20, e.mark === '!' ? '#ff5a40' : '#ffd860', 'center');
      else if (e.mood !== 'alert' && e.know > .05) { R(e.x - 13, y, 26, 5, '#0d0b14'); R(e.x - 12, y + 1, Math.round(24 * clamp(e.know, 0, 1)), 3, '#ffd860'); }
    }
  }
  /* l'œil : ouvert, on te voit ; fermé, tu es dans l'ombre */
  function hud(x, y) {
    if (!on()) return; const { R } = G, c = eye > .5 ? '#ffd860' : '#7a8ab0';
    R(x - 1, y - 1, 21, 13, '#0d0b14');
    if (eye > .5) { R(x + 4, y + 1, 11, 1, c); R(x + 2, y + 2, 2, 2, c); R(x + 15, y + 2, 2, 2, c); R(x, y + 4, 2, 2, c); R(x + 17, y + 4, 2, 2, c); R(x + 2, y + 6, 2, 2, c); R(x + 15, y + 6, 2, 2, c); R(x + 4, y + 8, 11, 1, c); R(x + 7, y + 3, 5, 4, '#fff4c8'); R(x + 9, y + 4, 2, 2, '#0d0b14'); }
    else { R(x, y + 3, 2, 2, c); R(x + 2, y + 5, 3, 2, c); R(x + 5, y + 6, 9, 2, c); R(x + 14, y + 5, 3, 2, c); R(x + 17, y + 3, 2, 2, c); R(x + 4, y + 8, 2, 2, c); R(x + 9, y + 9, 2, 2, c); R(x + 14, y + 8, 2, 2, c); }
  }
  return { bind(g) { G = g; }, on, reset, update, guard, sees, sneak, hear, shot, blast, bullet, cousin, mid, holes, glow, hud, want: () => on() ? LEVEL.shade.dark : 0, get lampOff() { return on() && flash <= 0; }, get s() { return { bulbs, nests, flash, seen, inLight }; } };
})();
