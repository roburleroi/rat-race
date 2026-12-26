/* Niveau 2 : l'eau. Le bruit attire le silure, la lumière le chasse.
   game.js appelle ce fichier par quelques points de passage ; rien d'ici ne tourne au niveau 1. */
'use strict';
const N2 = (() => {
let G = null, eels = [], mats = [], lamps = [], flares = [], projs = [], raft = null, big = null, awa = null, folk = [], skiff = null, scare = 0, wade = 0, rings = [], colas = null, light = 0;
const TS = 24, px = c => c * TS, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), on = () => LEVEL.n === 2 && G && raft;
const KINDS = {
  fry: { hp: 1, w: 44, h: 26, blood: '#5a6a74', fly: true },
  diver: { hp: 46, w: 50, h: 116, blood: '#ffb03a', heavy: true, metal: true, label: 'LE SCAPHANDRIER' },
  eel: { hp: 190, w: 96, h: 100, blood: '#7a2a34', heavy: true, label: 'LE SILURE' },
};
const has = n => typeof ATLAS !== 'undefined' && !!ATLAS[n];

/* ---------- le départ, ou une reprise ---------- */
function reset(cp) {
  const L = LEVEL;
  eels = L.eel.map(([c0, c1], i) => ({ x0: px(c0), x1: px(c1), y: px(L.water.find(w => w[0] === c0)[2]), st: 'sleep', t: 0, tx: 0, ear: 0, garden: c0 === 530 }));
  mats = L.mats.map(([c, r], i) => ({ x: px(c), bx: px(c), y0: px(r) - 10, y: px(r) - 10, w: 92, k: 0, st: 'ok', t: 0, dx: 0, dy: 0, ph: i * 1.7, mat: true }));
  skiff = { x: px(404.4), bx: px(404.4), y0: px(39) - 6, y: px(39) - 6, w: 118, dx: 0, dy: 0, lamp: 2, skiff: true, ph: 2 };
  lamps = L.hang.map(([c, r]) => ({ x: px(c), y: px(r), y0: px(r), st: 'up', vy: 0, t: 0 }));
  projs = L.projectors.map(([c, r]) => ({ x: px(c), y: px(r), on: true, t: 0 }));
  flares = []; rings = []; scare = 0; big = null; light = 0;
  const R = L.raft, past = cp >= 10;
  raft = { x: px(past ? R.end : R.start), y: px(R.row) - 24, w: 212, st: past ? 'done' : 'dock', dx: 0, dy: 0, seg: 0, tilt: 0, t: 0 }; raft.left = raft.x - raft.w / 2;
  colas = { hurt: past, grab: false, on: past };
  awa = { x: px(past ? 811.5 : 562.5), y: px(66), st: past ? 'end' : cp > 9 || G.stats.scenes.includes('awa') ? 'wait' : 'sit', t: 0 };
  folk = L.folk.map(([c, r, spr, line]) => ({ x: px(c), y: px(r), spr, line, said: false }));
  for (const e of G.enemies) if (e.type === 'gunner' && Math.abs(e.x - px(406)) < 30) { e.skiff = true; e.hold = 1; }
  G.setBlock({ col: L.valve.col, r0: L.valve.r0, r1: L.valve.r1 }, cp < 8 && !G.stats.done?.includes(7));
}

/* ---------- le bruit ---------- */
function noise(x, y, f) {
  if (!on()) return;
  scare = Math.max(scare, 1.6);
  for (const e of eels) if (x > e.x0 - 90 && x < e.x1 + 90 && Math.abs(y - e.y) < 300) { e.ear += f; e.hx = clamp(x, e.x0 + 24, e.x1 - 24); }
}
const lit = (x, y, r = 170) => flares.some(f => f.water && Math.abs(f.x - x) < r) || lamps.some(l => l.st === 'lit' && Math.abs(l.x - x) < r) ? 1 : 0;
const ring = (x, y, r = 4) => { if (G.onView(x, y, 60)) rings.push({ x, y, r, t: 0 }); };
/* la lumière : il se dresse, ébloui, puis file à l'opposé */
function flee(e) { e.st = 'flee'; e.t = 1.15; e.ear = 0; e.fled = e.tx > (e.x0 + e.x1) / 2 ? 1 : -1; const s = [...flares, ...lamps.filter(l => l.st === 'lit')].sort((a, b) => Math.abs(a.x - e.tx) - Math.abs(b.x - e.tx))[0]; if (s && Math.abs(s.x - e.tx) > 20) e.fled = s.x < e.tx ? 1 : -1; G.snd('eel_hurt', e.tx); G.snd('eel_flee', e.tx); G.burst(e.tx, e.y, 26, '#ffe9b0', 200, 700, .7, 3); for (let i = 0; i < 4; i++) ring(e.tx + rnd(-40, 40), e.y, 8); }
/* il entend, il prévient deux fois, puis il happe : là où était le bruit, pas là où l'on est */
function updateEel(e, dt) {
  const P = G.P, off = e.garden ? projs.filter(p => !p.on).length : 0, x0 = e.x0 - off * 60, x1 = e.x1 + off * 60;
  e.t -= dt; e.ear = Math.max(0, e.ear - dt * .22);
  if (e.garden && !off && e.st === 'sleep') return;
  if (e.garden && e.st === 'sleep' && G.arena) e.ear += dt * off * .16;
  if (e.st === 'sleep') { if (e.ear >= 1) { e.st = 'rings'; e.t = .9; e.tx = clamp(e.garden ? P.x : e.hx || P.x, x0, x1); G.snd('eel_rings', e.tx); } return; }
  if (e.st === 'rings') {
    { const to = clamp(e.garden ? P.x : e.hx || e.tx, x0, x1); e.tx += clamp(to - e.tx, -190 * dt, 190 * dt); }
    if (Math.random() < .2) ring(e.tx + rnd(-16, 16), e.y);
    if (lit(e.tx, e.y)) return flee(e);
    if (e.t <= 0) { e.st = 'barbs'; e.t = .9; G.snd('eel_barbs', e.tx); }
  } else if (e.st === 'barbs') {
    if (!e.garden && e.hx) e.tx += clamp(clamp(e.hx, x0, x1) - e.tx, -170 * dt, 170 * dt);   // tirer encore, c'est le guider
    if (Math.random() < .12) ring(e.tx + rnd(-20, 20), e.y, 7);
    if (lit(e.tx, e.y)) return flee(e);
    if (e.t <= 0) { e.st = 'bite'; e.t = .6; e.hit = false; G.snd('eel_bite', e.tx); G.shake = 5; G.burst(e.tx, e.y, 34, '#8ac4cc', 230, 700, .8, 3); }
  } else if (e.st === 'bite') {
    if (e.t < .48 && !e.hit) {
      e.hit = true;
      if (!P.dead && Math.abs(P.x - e.tx) < 50 && P.y > e.y - 92 && P.y < e.y + 40) { G.hurt(1); P.vy = -330; P.vx = P.x < e.tx ? -180 : 180; P.ground = false; P.on = null; }
      for (const o of G.enemies) if (!o.dead && !o.k.heavy && o.type !== 'fry' && Math.abs(o.x - e.tx) < 56 && o.y > e.y - 110 && o.y < e.y + 40) { o.eaten = true; if (o.type === 'walker') { o.dead = true; o.die = 9; } else G.kill(o); }
      for (const m of mats) if (m.st === 'ok' && Math.abs(m.x + 46 - e.tx) < 66) { m.st = 'gone'; m.t = 5; G.burst(m.x + 46, m.y, 16, '#e6dcc4', 150); }
      if (skiff && Math.abs(skiff.x + 56 - e.tx) < 70 && skiff.lamp <= 0) skiff.lost = true;
    }
    if (e.t <= 0) { e.st = 'away'; e.t = e.garden ? 3 : 2.4; e.ear = 0; }
  } else if (e.st === 'flee') { if (e.t <= 0) { e.st = 'away'; e.t = 5; } }
  else if (e.t <= 0) e.st = 'sleep';
}

/* ---------- la lumière : torches rouges et lampes suspendues ---------- */
const waterAt = (x, y) => LEVEL.water.find(([c0, c1, r]) => x > px(c0) && x < px(c1) && y > px(r));
function grenade(g) {
  if (!on()) return false;
  const w = waterAt(g.x, g.y); if (!w) return false;
  g.gone = true; flares.push({ x: g.x, y: g.y, y1: px(w[2]) + 70, t: 5.5, water: true }); G.snd('flare_water', g.x); G.burst(g.x, px(w[2]), 14, '#ff8a70', 130); ring(g.x, px(w[2]), 6); return true;
}
function flare(x, y) { if (on()) flares.push({ x, y, t: 3, water: false }); }
function dropLamp(l) { l.st = 'fall'; l.vy = 0; G.snd('lamp_snap', l.x); G.burst(l.x, l.y - 12, 6, '#ffe2a0', 90); }
/* une balle passe : touche-t-elle une lampe, la lanterne de la barque ? */
function bullet(b, mine) {
  if (!on()) return false;
  for (const l of lamps) if (l.st === 'up' && Math.abs(b.x - l.x) < 12 && Math.abs(b.y - l.y) < 14) { dropLamp(l); return true; }
  if (mine && skiff && !skiff.lost && skiff.lamp > 0 && Math.abs(b.x - skiff.x - 122) < 13 && Math.abs(b.y - skiff.y + 21) < 18) { if (--skiff.lamp <= 0) { G.snd('lamp_break', skiff.x + 100); const e = eels.find(o => skiff.x > o.x0 - 10 && skiff.x < o.x1); if (e) { e.ear = 2; e.hx = skiff.x + 56; if (e.st === 'away') e.t = 0; } } return true; }
  return false;
}
function updateLight(dt) {
  for (const l of lamps) {
    l.t -= dt;
    if (l.st === 'fall') {
      l.vy += 900 * dt; l.y += l.vy * dt; const w = waterAt(l.x, l.y);
      if (w) { l.st = 'lit'; l.t = 8; l.y1 = px(w[2]) + 60; G.snd('lamp_water', l.x); G.burst(l.x, px(w[2]), 18, '#ffe9b0', 150); ring(l.x, px(w[2]), 8); if (big) dazzle(l.x); }
      else if (G.solidAt(l.x, l.y + 6) || raftAt(l.x, l.y)) { l.st = 'out'; G.snd('lamp_break', l.x); G.burst(l.x, l.y, 16, '#ffe2a0', 170); for (const e of G.enemies) if (!e.dead && Math.abs(e.x - l.x) < 46 && Math.abs(e.y - l.y) < 70) G.damage(e, 3, l.x, true); noise(l.x, l.y, .6); }
    } else if (l.st === 'lit') { l.y = Math.min(l.y + 26 * dt, l.y1); if (l.t <= 0) l.st = 'out'; }
  }
  for (const f of flares) {
    f.t -= dt; if (f.water) { f.y = Math.min(f.y + 24 * dt, f.y1); if (Math.random() < .3) G.parts.push({ x: f.x + rnd(-6, 6), y: f.y - 8, vx: rnd(-8, 8), vy: -50, g: -40, life: .7, color: '#ffc0b0', size: 2 }); }
    else if (Math.random() < .5) G.parts.push({ x: f.x + rnd(-4, 4), y: f.y - 6, vx: rnd(-26, 26), vy: rnd(-90, -30), g: 60, life: .5, color: Math.random() < .5 ? '#ff5a40' : '#ffc0a0', size: 2 });
  }
  flares = flares.filter(f => f.t > 0); if (flares.some(f => G.onView(f.x, f.y, 60))) SND.loop('flare_loop', true, .5); else SND.loop('flare_loop', false);
}

/* ---------- ce qui flotte ---------- */
const raftAt = (x, y) => raft && x > raft.left && x < raft.left + raft.w && y > raft.y - 4 && y < raft.y + 24;
function updateFloat(dt) {
  const P = G.P, T = G.T;
  for (const m of mats) {
    const ox = m.x, oy = m.y, stood = P.on === m && !P.dead; m.t -= dt;
    if (m.st === 'ok') {
      if (stood && !m.was) noise(m.x + 46, m.y, .05);
      m.k = clamp(m.k + (stood ? dt / 2 : -dt * .8), 0, 1);
      if (m.k >= 1) { m.st = 'gone'; m.t = 1.8; G.snd('mat_sink', m.x + 46); G.burst(m.x + 46, m.y, 14, '#8ac4cc', 120); }
      m.y = m.y0 + m.k * 15 + Math.sin(T * 1.6 + m.ph) * 1.5;
    } else if (m.st === 'gone') { m.y = Math.min(m.y + 90 * dt, m.y0 + 70); if (m.t <= 0) m.st = 'rise'; }
    else { m.y -= 60 * dt; m.k = 0; if (m.y <= m.y0) { m.y = m.y0; m.st = 'ok'; } }
    m.x = m.bx + Math.sin(T * .5 + m.ph) * 7; m.dx = m.x - ox; m.dy = m.y - oy; m.was = stood;
  }
  if (skiff) { const ox = skiff.x, oy = skiff.y; skiff.x = skiff.bx + Math.sin(T * .4) * 10; skiff.y = skiff.lost ? skiff.y + 50 * dt : skiff.y0 + Math.sin(T * 1.3) * 1.5; skiff.dx = skiff.x - ox; skiff.dy = skiff.y - oy; for (const e of G.enemies) if (e.skiff && !e.dead) { e.x = skiff.x + 50; e.y = skiff.y; e.ground = true; } if (skiff.lost && skiff.y > skiff.y0 + 90) skiff = null; }
}
const solids = () => !on() ? [] : [...mats.filter(m => m.st === 'ok'), ...(skiff && !skiff.lost ? [skiff] : []), { x: raft.left, y: raft.y, w: raft.w, dx: raft.dx, dy: raft.dy, raft: true }];

/* ---------- ennemis ---------- */
function enemy(e, dt, dx, dy) {
  const P = G.P, ad = Math.abs(dx), dir = dx < 0 ? -1 : 1;
  if (e.type === 'fry') {
    const w = LEVEL.water.find(([a, b]) => e.hx >= px(a) && e.hx <= px(b)), s = w ? px(w[2]) : e.home;
    if (e.st === 'go') { e.st = 'under'; e.s = rnd(.3, 1.6); e.y = s + 60; }
    else if (e.st === 'under') { e.y = s + 60; if (e.s <= 0 && ad < 420) { e.st = 'bubble'; e.s = .75; e.side = Math.random() < .5 ? -1 : 1; e.x = clamp(P.x - e.side * 110, px(w[0]) + 20, px(w[1]) - 20); } }
    else if (e.st === 'bubble') { if (Math.random() < .5) G.parts.push({ x: e.x + rnd(-8, 8), y: s, vx: 0, vy: rnd(-40, -10), g: -20, life: .4, color: '#c8ecf0', size: 2 }); if (e.s <= 0) { e.st = 'leap'; e.vx = e.side * 200; e.vy = -440; e.y = s - 4; G.snd('fry_jump', e.x); G.burst(e.x, s, 10, '#8ac4cc', 120); ring(e.x, s, 5); } }
    else { e.vy += 800 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.face = Math.sign(e.vx) || 1; if (G.solidAt(e.x + e.face * 16, e.y)) e.vx = 0; if (e.y > s && e.vy > 0 || G.solidAt(e.x, e.y + 10)) { e.st = 'under'; e.s = rnd(1.6, 3); G.snd('fry_plop', e.x); G.burst(e.x, s, 8, '#8ac4cc', 100); e.y = s + 60; e.vx = 0; } }
    return;
  }
  if (e.type === 'diver') return diver(e, dt, dx, ad, dir);
  if (e.type === 'eel') return silure(e, dt, dx, ad);
}
/* le scaphandrier : lent, blindé devant, le tuyau d'air dans le dos */
function diver(e, dt, dx, ad, dir) {
  const P = G.P, floor = px(38), [w0, w1] = [px(430), px(448)], third = Math.ceil(e.hp / e.k.hp * 3); e.open = e.st === 'stun';
  if (e.st === 'go' && e.n0 === undefined) { e.n0 = third; e.st = 'under'; e.s = 1.6; e.side = 1; }
  if (third < e.n0 && e.st !== 'under' && e.st !== 'rise') { e.n0 = third; e.st = 'back'; G.snd('diver_hurt', e.x); if (!G.D.easy) G.arena.queue.push({ t: .8, side: 'l', type: 'gunner', x: G.arena.x0 + 40, y: floor }, { t: 1.1, side: 'r', type: 'fry', x: px(439), y: px(39) }); }
  if (e.st === 'under') { e.y = px(48); e.vx = 0; e.x += clamp((e.side > 0 ? w1 - 26 : w0 + 26) - e.x, -70 * dt, 70 * dt); if (Math.random() < .35) G.parts.push({ x: e.x + rnd(-10, 10), y: px(39), vx: 0, vy: -30, g: -10, life: .5, color: '#c8ecf0', size: 3 }); if (e.s <= 0) { e.st = 'rise'; e.s = .9; e.x = e.side > 0 ? w1 - 26 : w0 + 26; G.snd('splash', e.x); G.burst(e.x, px(39), 26, '#8ac4cc', 200); } }
  else if (e.st === 'rise') { const k = clamp(1 - e.s / .9, 0, 1), a = e.side > 0 ? w1 : w0; e.y = floor + (k < .5 ? 26 : 0); e.x = a + e.side * (k < .5 ? -26 : -26 + (k - .5) * 120); e.vx = 0; e.face = dir; if (e.s <= 0) { e.y = floor; e.st = 'walk'; e.cd = 1; } }
  else if (e.st === 'walk') {
    if (dir !== e.face) { e.turn = (e.turn || 0) + dt; if (e.turn > .85) { e.face = dir; e.turn = 0; } } else e.turn = 0;
    const nx = e.x + e.face * 34 * dt, lo = e.x > w1 ? w1 + 28 : G.arena.x0 + 30, hi = e.x > w1 ? G.arena.x1 - 30 : w0 - 28;
    e.moving = ad > 90 && nx > lo && nx < hi; if (e.moving) e.x = nx;
    const beat = Math.floor(e.t * 1.6); if (e.moving && beat !== e.beat) { e.beat = beat; G.snd('diver_step', e.x); G.shake = Math.max(G.shake, 2); }
    if (e.cd <= 0) { e.st = 'aim'; e.s = .8; G.snd('aim', e.x); }
    if ((e.dry = (e.dry || 0) + dt) > 11) { e.dry = 0; e.st = 'back'; }
  } else if (e.st === 'aim') { if (e.s <= 0) { const y = e.y - 62, t = .8, x = e.x + e.face * 40; G.enemyShot({ x, y, vx: (P.x - x) / t, vy: (P.y - 44 - y - 60 * t * t) / t, g: 120, rock: true, r: 8, harpoon: true }); G.snd('harpoon', x); e.recoil = .2; e.st = 'walk'; e.cd = 1.7; e.s = 0; } }
  else if (e.st === 'stun') { if (!e.told) { e.told = true; G.snd('diver_hurt', e.x); } if (Math.random() < .5) G.parts.push({ x: e.x - e.face * 22, y: e.y - 78, vx: -e.face * 80, vy: rnd(-60, 20), g: 0, life: .5, color: '#e8f4ff', size: 3 }); if (e.s <= 0) { e.st = 'walk'; e.cd = .7; e.told = false; } }
  else if (e.st === 'back') { e.dry = 0; const t = e.x > (w0 + w1) / 2 ? w1 - 10 : w0 + 10; e.face = Math.sign(t - e.x) || 1; e.x += e.face * 120 * dt; e.moving = true; if (Math.abs(e.x - t) < 8) { e.st = 'under'; e.s = 2.2; e.side = P.x > (w0 + w1) / 2 ? (Math.random() < .7 ? 1 : -1) : (Math.random() < .7 ? -1 : 1); G.snd('splash', e.x); G.burst(e.x, px(39), 30, '#8ac4cc', 220); } }
}
/* de face, les balles ripent sur le casque ; de dos, elles crèvent le tuyau */
function armor(e, fromX) { if (e.type === 'diver') return e.st === 'under' ? 0 : e.st === 'stun' ? 2 : (fromX - e.x) * e.face < 0 ? 1.8 : .55; if (e.type === 'eel') return e.st === 'dazzle' ? 2 : e.st === 'lunge' || e.st === 'lit' ? 1 : 0; return 1; }

/* ---------- le radeau et le silure ---------- */
function dazzle(x) { if (big && big.phase === 1 && !big.dead && Math.abs(x - big.x) < 330 && big.st !== 'dazzle') { big.st = 'dazzle'; big.s = 3.2; big.x = clamp(big.x, raft.left - 90, raft.left + raft.w + 90); if (Math.abs(big.x - raft.x) < 150) big.x = raft.x + (big.x < raft.x ? -165 : 165); G.snd('eel_hurt', big.x); G.burst(big.x, px(71), 40, '#8ac4cc', 240, 700, .8, 3); } }
function silure(e, dt, dx, ad) {
  const P = G.P, s = px(LEVEL.raft.row), hard = !!G.D.hard; big = e; e.home = s;
  const edge = side => raft.x + side * (raft.w / 2 + 34), wet = n => G.burst(e.x, s, n, '#8ac4cc', 220, 700, .8, 3);
  e.x += raft.dx; e.k = KINDS.eel;
  if (e.phase === undefined) { e.phase = 1; e.st = 'pass'; e.s = 1.2; e.side = 1; }
  if (e.phase === 1 && e.hp <= e.k.hp * .62 && e.st !== 'grab') { e.phase = 2; e.st = 'grab'; e.x = edge(1) - 6; e.y = s; e.hits = 0; e.s = 10; colas.grab = true; wet(50); G.shake = 10; G.snd('eel_bite', e.x); G.say(raft.x + 66, raft.y - 96, 'VINCENT !', 1.6); G.foes.length = 0; return; }
  // des alevins sautent par-dessus le radeau, sauf en « facile »
  if (!G.D.easy && (e.phase === 1 || e.phase === 3) && e.st !== 'dazzle' && (e.shoal = (e.shoal ?? 5) - dt) <= 0) { e.shoal = hard ? 4.5 : 7; if (G.enemies.filter(o => o.type === 'fry' && !o.dead && Math.abs(o.x - raft.x) < 500).length < (hard ? 2 : 1)) G.enemies.push(G.makeEnemy('fry', raft.x + e.side * -160, s + 60, { awake: true })); }
  if (e.st === 'pass') { e.y = s + 80; const t = edge(e.side); e.x += clamp(t - e.x, -210 * dt, 210 * dt); if (Math.random() < .25) ring(e.x + rnd(-20, 20), s, 5); if (e.s <= 0 && Math.abs(e.x - t) < 20) { e.st = 'barbs'; e.s = (hard ? .7 : .95) * G.D.wait; G.snd('eel_barbs', e.x); } }
  else if (e.st === 'barbs') { e.y = s + 60; e.x = edge(e.side); if (Math.random() < .3) ring(e.x + rnd(-16, 16), s, 6);
    if (e.phase === 3 && beam(e.x, s - 30)) { e.st = 'lit'; e.s = 1.6; e.stay = 0; return; }
    if (e.s <= 0) { e.st = 'lunge'; e.s = 1.5; e.struck = false; wet(44); G.shake = 9; G.snd('eel_bite', e.x); } }
  else if (e.st === 'lunge') { e.y = s + 6; e.face = -e.side; raft.kick = e.side; if (!e.struck && e.s < 1.34) { e.struck = true; if ((P.x - raft.x) * e.side > -26 && P.y > raft.y - 74) { G.hurt(1); P.vy = -260; P.vx = -e.side * 230; P.ground = false; P.on = null; } } if (e.s <= 0) { e.st = 'pass'; e.s = rnd(.9, 1.7); e.side = Math.random() < .68 ? -e.side : e.side; G.snd('eel_pass', e.x); } }
  else if (e.st === 'dazzle') { e.y = s + 4; if (e.s <= 0) { e.st = 'pass'; e.s = 1.2; e.side = Math.random() < .5 ? -1 : 1; } }
  else if (e.st === 'grab') {                             // il tient Colas : à la clé, tout contre lui
    e.x = edge(1) - 6 + Math.sin(G.T * 9) * 3; e.y = s + 4; e.face = -1; e.soft = Math.sin(G.T * 5) > -.35;
    if (e.s <= 0) { G.hurt(1); e.s = 6; }
    if (e.hits >= 5) { colas.grab = false; colas.hurt = true; e.phase = 3; e.st = 'pass'; e.s = 2.4; e.side = -1; e.hp = Math.min(e.hp, e.k.hp * .55); wet(50); G.shake = 10; G.snd('eel_hurt', e.x); SND.play('lights_out'); G.say(raft.x + 120, raft.y - 70, 'La lampe ! Dans l’eau !', 2.4); awa.st = 'dive'; }
  } else if (e.st === 'lit') {                            // la lampe sur lui : il reste, ébloui, et Awa frappe
    e.y = s + 6 + Math.sin(G.T * 6) * 5; e.x += Math.sin(G.T * 1.7) * 34 * dt; e.face = -e.side;
    // Awa ne tient pas longtemps : il se dégage, passe dessous et revient de l'autre côté
    if ((e.stay = (e.stay || 0) + dt) > (G.D.easy ? 2.6 : 1.7) && e.hp > 14) { e.st = 'pass'; e.side = Math.random() < .75 ? -e.side : e.side; e.s = rnd(.6, 1.2); wet(30); G.snd('eel_pass', e.x); return; }
    if (beam(e.x, s - 34)) { e.dim = 0; e.s = .5; e.flash = Math.sin(G.T * 30) > .6 ? .03 : e.flash; e.hp -= dt * 11; if (Math.random() < .1) G.burst(e.x + rnd(-30, 30), s, 4, '#ff8a6a', 90); if (e.hp <= 0) lose(e); }
    else if ((e.dim = (e.dim || 0) + dt) > (hard ? .5 : .8)) { e.dim = 0; e.st = 'barbs'; e.s = .55; if (Math.random() < .5) { e.st = 'pass'; e.side = -e.side; e.s = .5; } }
  }
  if (e.phase === 3 && e.st === 'lunge' && beam(e.x, s - 34)) { e.st = 'lit'; e.s = 1; e.stay = 0; }
}
/* la lampe frontale suit la visée */
function beam(x, y) { const P = G.P, X = P.x, Y = P.y - 62, d = Math.hypot(x - X, y - Y); if (P.dead || d > 420) return false; const a = P.aim * Math.PI / 180, vx = P.face * Math.cos(a), vy = -Math.sin(a); return ((x - X) * vx + (y - Y) * vy) / (d || 1) > (d < 150 ? .72 : .88); }
/* il perd un œil et s'enfonce ; il ne meurt pas */
function lose(e) { e.hp = 1; e.st = 'gone'; e.s = 3; e.phase = 4; G.snd('eel_hurt', e.x); G.shake = 14; G.burst(e.x, px(71), 90, '#7a2a34', 260, 600, 1, 4); awa.st = 'up'; SND.music(null); }
/* après le combat, il reste le câble du plafond : chaque appui sur « sauter » tire le radeau d'une brassée */
function haul() { const P = G.P; if (!on() || raft.st !== 'go' || !big || !big.gone || !(P.on && P.on.raft)) return false; raft.pull = Math.min(230, (raft.pull || 0) + 105); raft.arm = .22; raft.hauls = (raft.hauls || 0) + 1; SND.play('cable_pull'); G.burst(P.x + P.face * 10, raft.y - 104, 3, '#c8ecf0', 60); return true; }
function wrench(x) { if (!on() || !big || big.st !== 'grab' || Math.abs(x - big.x) > 92) return false; big.hits += big.soft ? 1 : 0; big.flash = .1; G.shake = 6; SND.play('wrench'); G.snd('hit_flesh', big.x); G.burst(big.x - 30, raft.y - 30, 12, '#7a2a34', 150); return true; }
function updateRaft(dt) {
  const P = G.P, R = LEVEL.raft, T = G.T, ox = raft.x, oy = raft.y; raft.t += dt;
  if (raft.st === 'dock' && P.on && P.on.raft && P.x > raft.x - 50 && !G.arena) { raft.st = 'go'; colas.on = true; awa.st = 'swim'; awa.x = raft.x + 180; G.playScene('embarquement'); return; }
  if (raft.st === 'go') {
    const stop = px(R.stops[Math.min(raft.seg, R.stops.length - 1)]), free = !big || big.phase === 4;
    if (raft.x < px(R.start + 13) || big) raft.x = Math.min(raft.x + (R.speed * (free ? 1.5 : 1) + (raft.pull || 0)) * dt, free ? px(R.end) : stop);
    if (!big && raft.x >= px(R.start + 13)) { G.playScene('silure'); const e = G.makeEnemy('eel', raft.x + 260, px(R.row) + 80, { awake: true }); big = e; G.enemies.push(e); G.bossRef = e; }
    if (big && (big.phase === 2 && raft.seg < 1 || big.phase === 3 && raft.seg < 2)) raft.seg = big.phase - 1;
    if (raft.x >= px(R.end) - 1) { raft.st = 'done'; G.snd('raft_creak', raft.x); awa.st = 'end'; awa.x = px(811.5); }
  }
  raft.pull = Math.max(0, (raft.pull || 0) - 150 * dt); raft.arm = (raft.arm || 0) - dt;
  // il penche du côté où l'on se tient
  const w = P.on && P.on.raft ? clamp((P.x - raft.x) / 100, -1, 1) : 0; raft.kick = (raft.kick || 0) * .9; raft.tilt += (w * .035 + (raft.kick || 0) * .05 - raft.tilt) * Math.min(1, dt * 4);
  raft.y = px(R.row) - 24 + (raft.st === 'go' ? 2 + Math.sin(T * 1.5) * 2 : 0); raft.dx = raft.x - ox; raft.dy = raft.y - oy; raft.left = raft.x - raft.w / 2;
  if (P.on && P.on.raft) P.safe = { x: raft.x, y: raft.y - 2 }; else if (P.safe && raft.st === 'go') P.safe = { x: raft.x, y: raft.y - 2 };
  if (raft.st === 'go') P.x = clamp(P.x, raft.left + 8, raft.left + raft.w - 8);
  SND.loop('raft_loop', raft.st === 'go' && !P.dead, .5);
  SND.loop('crowd_loop', !P.dead && !G.scene && P.x > px(236) && P.x < px(290) && P.y > px(30), .4);
  const dv = G.bossRef; SND.loop('diver_breath', !!dv && dv.type === 'diver' && !dv.dead && dv.st !== 'under' && !P.dead, dv ? clamp(1.1 - Math.abs(dv.x - P.x) / 620, .2, .9) : 0);
  if (dv && dv.type === 'diver' && dv.dead && !dv.told2) { dv.told2 = true; G.snd('diver_die', dv.x); }
  if (big && big.phase === 4) { big.s -= dt; big.y += 40 * dt; if (big.s <= 0 && !big.gone) { big.gone = true; G.say(null, 0, 'LE CÂBLE ! SAUTE ▲', 2.4); big.dead = true; big.die = 9; G.bossRef = null; } }
  awa.t += dt; if (awa.st === 'swim' || awa.st === 'up' || awa.st === 'dive') { const tx = awa.st === 'dive' && big && big.phase === 3 ? big.x + 30 : raft.x + 185; awa.x += clamp(tx - awa.x, -150 * dt, 150 * dt) + raft.dx; }
}

/* la leçon, au premier trou : un garde tire, le bruit l'attire ; une lampe tombe, il fuit */
const LESSON = [
  [0, () => { const g = G.makeEnemy('gunner', px(220.7), px(60), { awake: true }); g.face = -1; g.lesson = true; G.enemies.push(g); }],
  ...[.25, .55, .85, 1.3, 1.75].map(t => [t, g => { g.recoil = .1; G.snd('rifle', g.x); G.burst(g.x - 40, g.y - 52, 5, '#ffe08a', 160, 300, .15, 2); G.shake = 1.5; }]),
  [.75, (g, e) => { e.st = 'rings'; e.t = 9; e.hx = e.tx = px(218.7); G.snd('eel_rings', e.tx); }],
  [1.45, (g, e) => { e.st = 'barbs'; e.t = 9; G.snd('eel_barbs', e.tx); }],
  [2.1, (g, e) => { e.st = 'bite'; e.t = .6; G.snd('eel_bite', e.tx); G.shake = 7; G.burst(e.tx, e.y, 34, '#8ac4cc', 230, 700, .8, 3); }],
  [2.3, g => { g.dead = true; g.die = 9; g.eaten = true; G.snd('splash', g.x); G.burst(g.x, g.y - 30, 14, '#7a2a34', 170); }],
  [2.75, (g, e) => { e.st = 'rings'; e.t = 9; e.hx = e.tx = px(217.6); G.snd('eel_rings', e.tx); if (lamps[0].st === 'up') dropLamp(lamps[0]); }],
].sort((a, b) => a[0] - b[0]);
function lesson(t, dt) {
  if (!on() || !G.scene || G.scene.id !== 'regle') return;
  const e = eels[0], c = G.scene; c.k ??= 0; if (!c.k) { e.st = 'sleep'; e.ear = 0; }
  while (c.k < LESSON.length && LESSON[c.k][0] <= t) LESSON[c.k++][1](G.enemies.find(o => o.lesson), e);
  e.t -= dt; if (e.st === 'rings' || e.st === 'barbs') { if (Math.random() < .25) ring(e.tx + rnd(-16, 16), e.y); if (lit(e.tx, e.y, 120)) flee(e); }
  updateLight(dt); for (const r of rings) { r.t += dt; r.r += 22 * dt; } rings = rings.filter(r => r.t < 1.3);
}
function lessonEnd() { for (const g of G.enemies) if (g.lesson) { g.dead = true; g.die = 9; } const e = eels[0]; e.st = 'away'; e.t = 6; e.ear = 0; }

/* ---------- chaque image ---------- */
function update(dt) {
  if (!on()) return;
  const P = G.P; scare -= dt;
  for (const e of eels) updateEel(e, dt);
  updateLight(dt); updateFloat(dt); updateRaft(dt);
  for (const r of rings) { r.t += dt; r.r += 22 * dt; } rings = rings.filter(r => r.t < 1.3);
  // dans l'eau peu profonde, on avance moins vite
  const s = LEVEL.shallow.find(([a, b, r]) => P.x > px(a) && P.x < px(b) && Math.abs(P.y - px(r)) < 6);
  if (s && P.ground && Math.abs(P.vx) > 20 && !P.dead) { P.x -= P.vx * dt * Math.min(.38, s[3] / 60); if ((wade += dt) > .26) { wade = 0; G.burst(P.x, px(s[2]) - s[3], 4, '#8ac4cc', 70); ring(P.x, px(s[2]) - s[3], 3); SND.play('step_water'); } }
  if (P.landed > .09 && P.lastVy > 480 && !(P.on && P.on.mat)) noise(P.x, P.y, .5);   // un matelas amortit : on peut passer sans bruit
  P.lastVy = P.vy;
  // l'escalier : l'eau monte par vagues
  const F = G.flood; if (F.on) F.y += Math.cos(G.T * 1.5) * LEVEL.flood.swell * dt;
  // le jardin : tant qu'il reste des gardes, ils tirent sur les projecteurs
  if (G.arena && G.arena.def.garden) { const alive = G.enemies.some(e => !e.dead && e.inArena && e.type !== 'bat'); light += alive ? dt : 0; if (light > 8) { light = 0; const l = projs.filter(p => p.on); if (l.length > 1) { const p = l[Math.floor(Math.random() * l.length)]; p.on = false; p.t = .5; G.snd('rifle', p.x); G.snd('lamp_break', p.x); G.burst(p.x, p.y, 26, '#fff4c0', 200); } } }
  for (const p of projs) p.t -= dt;
  for (const f of folk) if (f.line && !f.said && Math.abs(P.x - f.x) < 60 && Math.abs(P.y - f.y) < 50) { f.said = true; G.say(f.x, f.y - 74, f.line, 2.4); }
  const S = G.stats.scenes, near = (c, r, d = 60) => Math.abs(P.x - px(c)) < d && Math.abs(P.y - px(r)) < 50 && P.ground && !G.arena;
  if (near(105, 30) && !S.includes('marchetti')) return G.playScene('marchetti');
  if (near(213, 60, 62) && !S.includes('regle')) return G.playScene('regle');
  if (near(252, 90, 70) && !S.includes('marches')) return G.playScene('marches');
  if (near(560, 70, 70) && !S.includes('awa')) { G.playScene('awa'); return; }
  if (P.x > px(818) && !P.dead && !G.scene) G.playScene('finale');
}
/* une mesure prend une seconde, au bord de l'eau */
function measure(p, dt) {
  return true;                                           // un flacon se ramasse d'un geste
  if (!p.m) SND.play('tape_out');
  p.m = (p.m || 0) + dt; p.busy = .15; if (p.m < 1) return false; SND.play('tape_done'); noise(p.x, p.y, .3); return true;
}
const camera = () => on() && raft.st === 'go' ? [raft.x, px(LEVEL.raft.row)] : null;
const want = () => on() && big && big.phase === 3 ? (scare > 1.45 ? .9 : .96) : 0;
const wall = () => { G.setBlock(LEVEL.valve, false); };
const G_ = g => { G = g; };
return { KINDS, get view() { return G; }, bind: G_, reset, noise, grenade, flare, bullet, solids, enemy, armor, wrench, haul, lesson, lessonEnd, update, measure, camera, want, openValve: wall, dazzle, get s() { return { eels, mats, lamps, flares, projs, raft, big, awa, folk, skiff, rings, colas, scare }; }, has };
})();
