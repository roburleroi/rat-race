/* Sous Paris : couche d'animation. Elle regarde le jeu et dessine par-dessus ; elle ne change jamais une règle ni une position.
   game.js l'appelle par quelques lignes (voir INTEGRATION.md). Si une fonction échoue, elle rend false et l'ancien dessin reprend. */
'use strict';
const ANIM = (() => {
let G = null, ctx = null, R = null, spr = null, T = 0;
const DT = 1 / 60, TS = 24, errors = {};
const guard = (n, f) => (...a) => { if (!G) return false; try { return f(...a); } catch (e) { if (!errors[n]) { errors[n] = String(e && e.stack || e); console.warn('ANIM.' + n, e); } return false; } };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => 1 - (1 - k) ** 3;
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const has = n => !!ATLAS[n];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lastSnd = {};
/* un son de détail : jamais deux fois de suite trop vite, jamais hors de l'écran */
function snd(n, gap = .06, x, y) { if (x !== undefined && !G.onView(x, y, 60)) return; if (T - (lastSnd[n] ?? -9) < gap) return; lastSnd[n] = T; if (x !== undefined && SND.at) SND.at(n, x); else SND.play(n); }

/* ---------- petites matières : débris, fumée, étincelles, traces ---------- */
let bits = [], puffs = [], sparks = [], decals = [], rings = [], bodies = [], flys = [], drips = [], wrecks = [], late = [];
let hs = null, seen = null, E = null, lampSt = null, dips = null, hitT = null, crateMax = null, crows = null, roaches = [], lit = 0, litT = 0, iris = 0;
let obs = {}, hud = {}, quality = 1, slow = 0;
function bit(o) { bits.push(Object.assign({ vx: 0, vy: 0, a: rnd(6.28), va: rnd(-14, 14), life: 5, g: 900, b: .35, w: 3, h: 2, col: '#888' }, o)); if (bits.length > 90) bits.shift(); }
function puff(x, y, o = {}) { if (puffs.length > 130 * quality) return; const life = o.life || rnd(.35, .6); puffs.push({ x, y, vx: o.vx ?? rnd(-16, 16), vy: o.vy ?? rnd(-22, -6), r: o.r || 2, gr: o.gr ?? 9, life, max: life, col: o.col || '#8a8090', al: o.al || .5 }); }
function spark(x, y, a, sp, n = 4, col = '#ffd050', w = .7) { for (let i = 0; i < n && sparks.length < 110; i++) { const q = a + rnd(-w, w), v = sp * rnd(.4, 1.2), life = rnd(.12, .34); sparks.push({ x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, life, col }); } }
function decal(o) { decals.push(Object.assign({ life: 9 }, o)); if (decals.length > 80) decals.shift(); }
function ring(x, y, p = 1, c = '#b8e4ec') { rings.push({ x, y, t: 0, p, c }); if (rings.length > 30) rings.shift(); }
const after = (t, f) => late.push({ t, f });
const wet = (x, y) => { for (const [c0, c1, row] of LEVEL.water) if (x > c0 * TS && x < c1 * TS && Math.abs(y - row * TS) < 14) return row * TS + 4; const f = LEVEL.flood, fl = G.flood; if (fl.on && x > f.col0 * TS && x < f.col1 * TS && Math.abs(y - fl.y) < 14) return fl.y; return null; };
function splash(x, y, p = 1) { ring(x, y, p); for (let i = 0; i < 5 * p + 3; i++) bit({ x: x + rnd(-4, 4), y: y - 2, vx: rnd(-50, 50) * p, vy: rnd(-190, -70) * Math.sqrt(p), col: i % 3 ? '#8ac4cc' : '#d8f0f4', w: 2, h: 2, life: .7, g: 700, drop: true }); snd('splash', .15, x, y); }
/* de quoi est fait l'endroit : neige dehors, tôle à l'atelier et dans les rames, pierre ailleurs */
function matter(x, y) { if (G.outside(x, y)) return 'snow'; const c = x / TS, r = y / TS; if (LEVEL.n !== 2 && c > 244 && c < 292 || P().on && P().on.raft) return 'metal'; if (P().on && P().on !== 'rock' && Math.abs(P().y - y) < 6) return 'wood'; if (r > 99) return 'gravel'; return 'stone'; }
const P = () => G.P;

function reset() {
  cov = new WeakMap(); crk = new WeakMap(); rocks = new Map();
  bits = []; puffs = []; sparks = []; decals = []; rings = []; bodies = []; flys = []; drips = []; wrecks = []; late = []; roaches = [];
  hs = { land: 0, landN: 0, skid: 0, hurt: 0, grab: 0, pull: 0, idle: 0, fired: 9, heat: 0, rise: 0, rl: 0, breath: 1 };
  seen = new WeakSet(); E = new WeakMap(); lampSt = new WeakMap(); dips = new Map(); hitT = new WeakMap(); crateMax = new WeakMap();
  crows = null; lit = G.checkpoint; litT = 9; const p = P();
  obs = { P: p, x: p.x, y: p.y, vx: 0, vy: 0, ground: true, face: p.face, hp: p.hp, reload: 0, recoil: 0, clip: p.clip, weapon: p.weapon, bombs: p.bombs, step: -1, rung: 0, aim: 0, climb: null, crates: G.crates.slice(), barrels: G.barrels.slice(), pickups: G.pickups.slice(), shots: [], foes: [], lever: G.lever.on, cage: G.cage.open, den: G.denOpen, door: G.door.open, lift: G.lift.st, train: 'idle', crumb: G.crumbles.map(c => c.st), freed: new Set(G.captives.filter(c => c.freed)), said: new Set(), pages: new Set((G.pages || []).filter(g => g.got)) };
  hud = { lost: [], heart: 0, gun: 0, bomb: 0, clip: 0, beat: 0 };
  if (!calm) iris = .55;
}

/* ---------- ce qui vient de se passer ---------- */
function watchHero() {
  const p = P(), o = obs, h = hs;
  for (const k of ['land', 'skid', 'hurt', 'grab', 'pull', 'rise']) h[k] -= DT;
  h.fired += DT; h.heat = Math.max(0, h.heat - DT * .9);
  if (p.dead) { if (!o.dead) { o.dead = true; bit({ x: p.x, y: p.y - 60, vx: -p.face * 60, vy: -160, spr: 'it_' + p.weapon, w: 22, h: 8, life: 9, va: 9 }); } return; }
  const sp = Math.abs(p.vx), mat = matter(p.x, p.y), dust = mat === 'snow' ? '#e0dedc' : mat === 'wood' ? '#a08058' : '#8a8090';
  if (p.ground && !o.ground && !o.climb) {                                    // réception
    const hard = o.vy > 430; h.landN = h.land = hard ? .2 : .1;
    for (let i = 0; i < (hard ? 9 : 4); i++) puff(p.x + rnd(-6, 6), p.y - 1, { vx: (i % 2 ? 1 : -1) * rnd(20, hard ? 90 : 45), vy: rnd(-14, -2), col: dust, r: 2, gr: hard ? 14 : 8 });
    if (p.on && p.on !== 'rock' && !p.on.mat && !p.on.raft) { dips.set(p.on, { t: 0, p: hard ? 5 : 3 }); for (let i = 0; i < 4; i++) bit({ x: p.x + rnd(-20, 20), y: p.y + 10, vy: rnd(10, 40), col: '#8a7450', w: 1, h: 1, life: .6 }); }
    if (mat === 'snow') decal({ k: 'print', x: p.x, y: p.y, w: 14, life: 14 });
  }
  if (!p.ground && o.ground && p.vy < 0) { h.rise = .1; for (let i = 0; i < 4; i++) puff(p.x + rnd(-8, 8), p.y, { vx: rnd(-40, 40), vy: rnd(-8, 0), col: dust }); }
  if (p.ground && !p.ride && Math.abs(o.vx) > 120 && sp < 10 && !(p.slide > 0)) { h.skid = .13; for (let i = 0; i < 4; i++) puff(p.x + Math.sign(o.vx) * rnd(4, 14), p.y - 1, { vx: o.vx * rnd(.1, .4), vy: rnd(-16, -4), col: dust }); }
  if (p.ground && sp > 10) {                                                  // pas
    const k = Math.floor(p.anim * (p.crouch ? 7 : 14)) % 8; if ((k === 1 || k === 5) && k !== o.step) {
      if (!p.crouch) puff(p.x - Math.sign(p.vx) * 6, p.y - 1, { vx: -p.vx * .12, vy: rnd(-14, -5), col: dust, r: mat === 'snow' ? 3 : 2, gr: 6, life: .3, al: .4 });
      if (mat === 'snow') decal({ k: 'print', x: p.x, y: p.y, w: 6, life: 14 });
    } o.step = k;
  }
  if (p.climb) { const g = Math.floor(p.y / 14); if (g !== o.rung) { o.rung = g; if (Math.random() < .7) bit({ x: p.x + rnd(-10, 10), y: p.y - 10, vy: 10, col: Math.random() < .5 ? '#a8623c' : '#4a9ac8', w: 1, h: 1, life: .8 }); } }
  // tir : douille qui rebondit, fumée au canon quand il chauffe
  if (p.recoil > 0 && p.recoil > o.recoil + .001) {
    h.fired = 0; h.idle = 0; h.heat = Math.min(1.4, h.heat + (p.weapon === 'smg' ? .16 : .34)); const m = G.muzzle(); h.mx = m.x; h.my = m.y;
    if (p.weapon !== 'shotgun') bit({ x: p.x + p.face * 14, y: m.y + 2, vx: -p.face * rnd(40, 110), vy: rnd(-210, -130), col: '#d8a840', w: 4, h: 2, life: 3.5, b: .45, snd: 'casing' });
    puff(m.x, m.y, { vx: p.face * rnd(5, 30), vy: rnd(-26, -8), col: '#c8c4d0', r: 2, gr: 10, al: .35 });
  }
  if (p.weapon === 'shotgun' && h.fired < .5 && o.pump !== o.shotId && h.fired > .16) { o.pump = o.shotId; bit({ x: p.x + p.face * 14, y: h.my || p.y - 40, vx: -p.face * rnd(30, 80), vy: -170, spr: 'p_shell', w: 7, h: 4, life: 4, snd: 'casing' }); snd('rack', .2); }
  if (h.fired === 0) o.shotId = (o.shotId || 0) + 1;
  if (h.heat > .35 && h.fired > .06 && h.fired < 1.3 && Math.random() < h.heat * .3) { const m = G.muzzle(); puff(m.x, m.y - 1, { vx: rnd(-4, 4), vy: rnd(-34, -20), col: '#b8b4c0', r: 1, gr: 5, al: .35, life: .6 }); }
  // rechargement : les gestes, le chargeur vide, les clics
  if (p.reload > 0) {
    const tot = WEAPONS_()[p.weapon].reload, k = 1 - p.reload / tot; if (!(o.reload > 0)) h.rl = 0;
    const at = (v, f) => { if (h.rl < v && k >= v) f(); };
    at(.12, () => { if (p.weapon !== 'shotgun') bit({ x: p.x + p.face * 18, y: p.y - 48, vx: p.face * 14, vy: 20, a: .3, va: rnd(-5, 5), spr: 'p_mag', w: 4, h: 9, life: 7, b: .25, snd: 'casing' }); });
    if (p.weapon === 'shotgun') { at(.34, () => snd('shell_in')); at(.56, () => snd('shell_in')); } else at(.6, () => snd('mag_in'));
    h.rl = k;
  }
  if (p.hp < o.hp) { h.hurt = .24; h.idle = 0; for (let i = p.hp; i < o.hp; i++) hud.lost.push({ i, t: 0 }); for (let i = 0; i < 6; i++) bit({ x: p.x, y: p.y - 48, vx: rnd(-90, 90), vy: rnd(-160, -20), col: '#a82028', w: 2, h: 2, life: 2.5, b: 0, drop: 'blood' }); }
  else if (p.hp > o.hp) hud.heart = .5;
  if (p.weapon !== o.weapon) hud.gun = .5; if (p.bombs > o.bombs) hud.bomb = .5; if (p.clip > o.clip) hud.clip = .3;
  // repos
  if (sp > 5 || !p.ground || p.climb || Math.abs(p.aim - o.aim) > 4 || p.reload > 0 || p.knife > 0 || p.throwT > 0 || p.ride || G.scene) h.idle = 0; else h.idle += DT;
  if (p.slide > 0 && p.ground && Math.random() < .5) { puff(p.x - p.slideDir * 14, p.y - 1, { vx: -p.slideDir * rnd(20, 60), vy: rnd(-22, -6), col: dust, r: 3, gr: 12 }); if (mat === 'metal') spark(p.x - p.slideDir * 6, p.y - 1, p.slideDir > 0 ? Math.PI + .4 : -.4, 130, 1); }
  if (p.mask && (h.breath -= DT) <= 0) { h.breath = sp > 50 ? 1 : 2.1; for (let i = 0; i < 4; i++) puff(p.x + p.face * 16, p.y - (p.crouch ? 42 : 66), { vx: p.face * rnd(8, 34), vy: rnd(-12, 4), col: '#f4f2f0', r: 2, gr: 8, life: .8, al: .4 }); }
  Object.assign(o, { x: p.x, y: p.y, vx: p.vx, vy: p.vy, ground: p.ground, face: p.face, hp: p.hp, reload: p.reload, recoil: p.recoil, clip: p.clip, weapon: p.weapon, bombs: p.bombs, aim: p.aim, climb: p.climb });
}
const WEAPONS_ = () => G.WEAPONS;

function impact(x, y, vx, vy, big) {                       // une balle dans le mur
  const v = Math.hypot(vx, vy) || 1, bx = x - vx / v * 5, by = y - vy / v * 5, m = matter(x, y), a = Math.atan2(-vy, -vx);
  decal({ k: 'hole', x: x - vx / v, y: y - vy / v, m, life: 8, s: big ? 3 : 2 });
  if (m === 'metal') spark(bx, by, a, 230, 7, '#ffe08a', .8);
  else { for (let i = 0; i < 3; i++) bit({ x: bx, y: by, vx: Math.cos(a) * rnd(30, 120) + rnd(-30, 30), vy: Math.sin(a) * 90 - rnd(20, 110), col: m === 'snow' ? '#e0dedc' : ['#8a7c90', '#6d5a70', '#b7a0ba'][i], w: 2, h: 2, life: 1.2 }); puff(bx, by, { vx: Math.cos(a) * 24, vy: Math.sin(a) * 24 - 8, col: m === 'snow' ? '#eceaea' : '#9a8ca0', r: 2, gr: 14 }); if (m === 'stone') spark(bx, by, a, 130, 2); }
}
function shake(x, y, r) {                                  // une explosion secoue les lampes, la poussière et tout ce qui traîne
  for (const l of G.lamps || []) { const d = Math.hypot(l.x - x, l.y - y); if (d < r * 3) { const s = lampOf(l); s.va += (l.x > x ? 1 : -1) * 9 * (1 - d / (r * 3)); if (d < r * .9) breakLamp(l, s); } }
  for (const b of bits.concat(bodies)) { const d = Math.hypot(b.x - x, b.y - y); if (d < r * 1.3) { const k = 1 - d / (r * 1.3); b.vx += (b.x > x ? 1 : -1) * 240 * k; b.vy = Math.min(b.vy, 0) - 260 * k; b.rest = false; b.va = rnd(-14, 14); } }
  for (let i = 0; i < 10; i++) { const cx = x + rnd(-150, 150), cy = roof(cx, y - 20, 12); if (cy !== null) after(rnd(.05, .5), () => { bit({ x: cx, y: cy + 2, vy: 10, col: '#8a7c90', w: rnd() < .3 ? 3 : 1, h: 2, life: 1.6 }); puff(cx, cy + 2, { vy: 26, vx: 0, col: '#8a7c90', al: .3 }); }); }
}
function roof(x, y, n = 8) { for (let i = 0, r = Math.floor(y / TS); i < n && r > 0; i++, r--) if (G.solidAt(x, r * TS + 12)) return (r + 1) * TS; return null; }
function floorAt(x, y, n = 8) { for (let i = 0, r = Math.floor(y / TS); i < n; i++, r++) if (G.solidAt(x, r * TS + 12)) return r * TS; return null; }

function watchWorld() {
  const o = obs, p = P(), parts = G.parts;
  for (let i = parts.length - 1, n = 0; i >= 0 && n < 90; i--, n++) { const q = parts[i]; if (q.ring && !seen.has(q)) { seen.add(q); if (q.r < 30) continue; shake(q.x, q.y, q.r); const fy = floorAt(q.x, q.y - 4, 4); if (fy !== null) decal({ k: 'scorch', x: q.x, y: fy, w: q.r * .8, life: 14 }); for (let j = 0; j < 9; j++) puff(q.x + rnd(-20, 20), q.y + rnd(-14, 8), { vx: rnd(-60, 60), vy: rnd(-70, -15), col: j % 3 ? '#4a4450' : '#6a6270', r: 5, gr: 22, life: rnd(.7, 1.3), al: .55 }); for (let j = 0; j < 8; j++) bit({ x: q.x, y: q.y, vx: rnd(-260, 260), vy: rnd(-340, -90), col: j % 2 ? '#6d5a70' : '#3a2e38', w: 3, h: 3, life: 3 }); } }
  // balles perdues
  for (const b of o.shots) if (b.gone && !seen.has(b)) { seen.add(b); if (G.solidAt(b.x, b.y) && G.onView(b.x, b.y, 20)) impact(b.x, b.y, b.vx, b.vy, b.shell); }
  o.shots = G.shots.slice();
  for (const b of o.shots) { const w = wet(b.x, b.y); if (w !== null && !seen.has(b) && b.vy > 20) { seen.add(b); splash(b.x, w, .5); } if (G.lamps) for (const l of G.lamps) if (Math.abs(b.x - l.x) < 14 && Math.abs(b.y - l.y - 4) < 12) { const s = lampOf(l); if (Math.abs(b.y - l.y - 2) < 8 && Math.abs(b.x - l.x) < 11) breakLamp(l, s); else s.va += Math.sign(b.vx) * 2; } }
  for (const f of o.foes) if (f.life <= 0 && !seen.has(f)) { seen.add(f); if (!G.onView(f.x, f.y, 20)) continue; if (f.rock) { if (f.r === 9 && f.junk !== undefined) continue; for (let i = 0; i < 7; i++) bit({ x: f.x, y: f.y - 6, vx: rnd(-140, 140), vy: rnd(-200, -40), col: ['#7a7068', '#a89c90', '#524a46'][i % 3], w: rnd(2, 6), h: rnd(2, 5), life: 3 }); for (let i = 0; i < 4; i++) puff(f.x, f.y, { vx: rnd(-50, 50), col: '#8a8078', r: 3, gr: 16 }); } else if (!f.wave && G.solidAt(f.x, f.y)) impact(f.x, f.y, f.vx, f.vy); }
  o.foes = G.foes.slice();
  // caisses, barils, objets
  for (const c of G.crates) { if (!crateMax.has(c)) crateMax.set(c, { max: c.hp, hp: c.hp, t: 9 }); const s = crateMax.get(c); s.t += DT; if (c.hp < s.hp) { s.hp = c.hp; s.t = 0; for (let i = 0; i < 3; i++) bit({ x: c.x, y: c.y - rnd(8, 26), vx: rnd(-90, 90), vy: rnd(-130, -30), col: i % 2 ? '#b98446' : '#5f3c1c', w: 4, h: 1, life: 2 }); } }
  for (const c of o.crates) if (c.gone && !seen.has(c)) { seen.add(c); for (let i = 0; i < 8; i++) bit({ x: c.x + rnd(-12, 12), y: c.y - rnd(6, 30), vx: rnd(-170, 170), vy: rnd(-300, -90), spr: 'p_plank' + i % 3, w: [22, 14, 9][i % 3], h: 5, life: rnd(3, 6), b: .3, va: rnd(-12, 12), snd: i < 2 ? 'hit_wood' : null }); for (let i = 0; i < 6; i++) puff(c.x + rnd(-14, 14), c.y - rnd(2, 20), { vx: rnd(-40, 40), col: '#b8986a', r: 3, gr: 15 }); }
  o.crates = G.crates.slice();
  for (const d of o.barrels) if (d.gone && !seen.has(d)) { seen.add(d); bit({ x: d.x, y: d.y - 34, vx: rnd(-60, 60), vy: -560, spr: 'p_lid', w: 20, h: 5, life: 7, va: 20, snd: 'hit_metal' }); for (let i = 0; i < 5; i++) bit({ x: d.x, y: d.y - 18, vx: rnd(-240, 240), vy: rnd(-360, -140), col: i % 2 ? '#a8322e' : '#7a2226', w: 7, h: 4, life: 5 }); }
  o.barrels = G.barrels.slice();
  for (const q of G.barrels) if (q.fuse > 0 && !q.gone && Math.random() < .8) spark(q.x + rnd(-6, 6), q.y - 32, -1.57, 180, 2, '#ffb03a', .5);
  for (const q of o.pickups) if (q.gone && !seen.has(q)) { seen.add(q); hs.grab = .26; flys.push({ k: q.kind, x: q.x, y: q.y, t: 0 }); for (let i = 0; i < 7; i++) spark(q.x, q.y, i * .9, 90, 1, i % 2 ? '#fff6c0' : '#ffd860', .2); }
  o.pickups = G.pickups.slice();
  for (const g of G.pages || []) if (g.got && !o.pages.has(g)) { o.pages.add(g); flys.push({ k: 'page', x: g.x, y: g.y, t: 0 }); hs.grab = .26; for (let i = 0; i < 10; i++) spark(g.x, g.y, i * .63, 110, 1, i % 2 ? '#fffbe0' : '#8ed8a0', .2); }
  // levier, portes, monte-charge, planches
  if (G.lever.on && !o.lever) { o.lever = true; if (Math.hypot(p.x - G.lever.x, p.y - G.lever.y) < 60) hs.pull = .42; spark(G.lever.x, G.lever.y - 14, -1.57, 190, 12, '#bff0ff', 1.4); after(.12, () => spark(G.lever.x + 10, G.lever.y - 8, -.6, 150, 8, '#ffd050')); after(.2, () => snd('chain')); const g = LEVEL.gate; for (let i = 0; i < 12; i++) after(.1 + i * .05, () => puff(g.col * TS + rnd(0, 24), g.r1 * TS - rnd(0, 40), { vx: rnd(-30, 30), col: '#8a8090', r: 3 })); }
  if (G.cage.open && !o.cage) { o.cage = true; bit({ x: G.cage.x - 30, y: G.cage.y - 48, vx: -70, vy: -170, spr: 'p_lock', w: 11, h: 14, life: 9, snd: 'hit_metal' }); spark(G.cage.x - 30, G.cage.y - 46, -2, 220, 12); }
  if (G.denOpen && !o.den) { o.den = true; const d = LEVEL.den; for (let i = 0; i < 16; i++) bit({ x: d.col * TS + rnd(0, 24), y: rnd(d.r0 * TS, d.r1 * TS), vx: rnd(-150, 60), vy: rnd(-220, -20), spr: 'p_plank' + i % 3, w: [22, 14, 9][i % 3], h: 5, life: 7, snd: i < 3 ? 'plank_break' : null }); for (let i = 0; i < 14; i++) puff(d.col * TS + rnd(-10, 34), rnd(d.r0 * TS, d.r1 * TS), { vx: rnd(-50, 20), col: '#8a7c70', r: 4, gr: 20, life: 1 }); }
  const D = LEVEL.door, mv = G.door.open - o.door; if (Math.abs(mv) > 1e-4) { const y = D.r0 * TS + (D.r1 - D.r0) * TS * (1 - G.door.open); for (const x of [D.col0 * TS, D.col1 * TS]) { if (Math.random() < .5) spark(x, y, -1.57, 120, 1); if (Math.random() < .4) puff(x + rnd(-6, 6), D.r0 * TS + rnd(0, 8), { vy: 30, vx: 0, col: '#8a8090', r: 3 }); } if (Math.random() < .4) bit({ x: rnd(D.col0, D.col1) * TS, y: D.r0 * TS, vy: 20, col: '#8a7c90', w: 2, h: 2, life: 1.5 }); if (G.door.open === 0 || G.door.open === 1) { for (let i = 0; i < 16; i++) puff(rnd(D.col0, D.col1) * TS, D.r1 * TS - 2, { vx: rnd(-110, 110), vy: rnd(-24, -3), col: '#a8a0b0', r: 4, gr: 20, life: .9 }); shake((D.col0 + D.col1) / 2 * TS, D.r0 * TS, 80); } } o.door = G.door.open;
  if (G.lift.st !== o.lift) { if (G.lift.st === 'up' || G.lift.st === 'down') { spark(G.lift.x + 8, G.lift.y, -1.57, 110, 5); spark(G.lift.x + G.lift.w - 8, G.lift.y, -1.57, 110, 5); } else { dips.set(G.lift, { t: 0, p: 4 }); for (let i = 0; i < 6; i++) puff(G.lift.x + rnd(0, G.lift.w), G.lift.y + 12, { vx: rnd(-30, 30), vy: 16 }); } o.lift = G.lift.st; }
  G.crumbles.forEach((c, i) => { if (c.st !== o.crumb[i]) { if (c.st === 'fall') { for (let j = 0; j < 6; j++) bit({ x: c.x + rnd(0, c.w), y: c.y, vx: rnd(-70, 70), vy: rnd(-120, 0), spr: 'p_plank' + (1 + j % 2), w: 12, h: 5, life: 3 }); } o.crumb[i] = c.st; } if (c.st === 'shake' && Math.random() < .5) bit({ x: c.x + rnd(0, c.w), y: c.y + 9, vy: 20, col: '#b4895a', w: 2, h: 1, life: .8 }); });
  for (const c of G.captives) if (c.freed && !o.freed.has(c)) { o.freed.add(c); for (let i = 0; i < 8; i++) bit({ x: c.x + rnd(-14, 14), y: c.y - rnd(18, 42), vx: rnd(-110, 110), vy: rnd(-160, -20), col: '#c9a860', w: 5, h: 2, life: 3 }); snd('plank_creak', .1); }
  // la draisine de Vincent : freinage, sauts, vitesse, barricades
  const C = G.cart; if (C) {
    const fl = LEVEL.ride.row * TS, low = C.y >= fl - 1;
    if (p.ride) {
      if (low && o.cartVx - C.vx > 1) for (const w of [-34, 34]) spark(C.x + w, fl - 5, Math.PI + .5, 200, 2, '#ffd050', .4);
      if (low && !o.cartLow) { hs.land = hs.landN = .2; for (let i = 0; i < 10; i++) puff(C.x + rnd(-50, 50), fl - 3, { vx: rnd(-70, 20), vy: rnd(-26, -6), r: 3, gr: 14 }); }
      if (low && Math.random() < C.vx / 900) puff(C.x - 46, fl - 4, { vx: -C.vx * .15, vy: rnd(-20, -6), r: 3, gr: 12, al: .35 });
      if (!low && Math.random() < .5) spark(C.x + rnd(-34, 34), C.y - 2, 1.57, 80, 1);
      hs.pumpA = Math.sin(C.t * (3 + C.vx / 40)) * .42;
    }
    if (C.st === 'wreck' && o.cartSt === 'run') { for (let i = 0; i < 14; i++) bit({ x: C.x + rnd(-40, 50), y: C.y - rnd(10, 50), vx: rnd(-160, 260), vy: rnd(-380, -120), col: ['#35633f', '#b0b4c0', '#7a4a2a'][i % 3], w: rnd(5, 12), h: 4, life: 6, snd: i < 3 ? 'hit_metal' : null }); spark(C.x + 50, C.y - 20, -1.57, 320, 24, '#ffd050', 1.4); }
    for (const w of C.walls || []) if (w.hp <= 0 && !seen.has(w)) { seen.add(w); if (!G.onView(w.x, fl, 80)) continue; const v = p.ride ? C.vx * .7 : 60; for (let i = 0; i < 12; i++) bit({ x: w.x + rnd(-10, 10), y: fl - rnd(4, 46), vx: v + rnd(-120, 160), vy: rnd(-340, -80), spr: 'p_plank' + i % 3, w: [22, 14, 9][i % 3], h: 5, life: rnd(3, 6), b: .3 }); for (let i = 0; i < 8; i++) puff(w.x + rnd(-14, 14), fl - rnd(4, 40), { vx: rnd(-20, 60), col: '#b8986a', r: 4, gr: 18 }); }
    o.cartVx = C.vx; o.cartLow = low; o.cartSt = C.st;
  }
  // la rame : étincelles aux roues, souffle, papiers
  const tr = G.train, fl = LEVEL.train.row * TS; if (tr.st === 'run') { for (const w of [26, 58, tr.w - 26]) if (G.onView(tr.x + w, fl, 40) && Math.random() < .7) spark(tr.x + w, fl - 1, -.5, 210, 2, '#ffd050', .4); if (Math.random() < .6) puff(tr.x + tr.w * rnd(), fl - rnd(4, 60), { vx: -90, vy: rnd(-20, 10), r: 3, gr: 14, col: '#8a8090', al: .35 }); if (o.train !== 'run') { for (let i = 0; i < 7; i++) after(rnd(.1, 1), () => bit({ x: tr.x + rnd(0, 60), y: fl - rnd(20, 90), vx: rnd(-320, -160), vy: rnd(-120, 0), col: '#c8c0b0', w: 6, h: 5, life: 3.5, g: 90, b: 0, va: 6 })); } for (const l of G.lamps || []) if (Math.abs(l.y - fl + 100) < 130 && l.x > tr.x - 40 && l.x < tr.x + tr.w) lampOf(l).va -= .5; } o.train = tr.st;
  if (G.checkpoint > lit) { lit = G.checkpoint; litT = 0; }
  litT += DT;
}

/* ---------- ennemis ---------- */
function eOf(e) { let s = E.get(e); if (!s) E.set(e, s = { hp: e.hp, hurt: 0, alert: 9, awake: e.awake, recoil: 0, rl: 9, ground: true, land: 9, vy: 0, seed: rnd(10) }); return s; }
const FLESH = { walker: 1, gunner: 1, sniper: 1, shield: 1, cousin: 1, rat: 1, bat: 1 };
function watchFoes() {
  for (const e of G.enemies) {
    const s = eOf(e); s.hurt -= DT; s.alert += DT; s.rl += DT; s.land += DT;
    if (e.awake && !s.awake) { s.awake = true; s.alert = OMB.on() ? 9 : 0; }
    if (e.hp < s.hp && !e.dead) { s.hurt = .13; s.hp = e.hp; if (!FLESH[e.type]) spark(e.x, e.y - 30, P().x < e.x ? 3.6 : -.5, 190, 4); }
    if (e.recoil > 0 && !(s.recoil > 0) && G.onView(e.x, e.y, 30)) { const a = e.a || 0, y = e.y - (e.type === 'turret' ? 0 : e.type === 'sniper' ? 64 : 54); if (e.type !== 'draisine') bit({ x: e.x + Math.cos(a) * 10, y, vx: -Math.cos(a) * rnd(30, 90), vy: rnd(-170, -90), col: '#d8a840', w: 3, h: 2, life: 3, b: .45 }); puff(e.x + Math.cos(a) * 34, y + Math.sin(a) * 34, { col: '#c8c4d0', al: .4, r: e.type === 'draisine' ? 5 : 2, gr: 12 }); }
    if (s.recoil > 0 && !(e.recoil > 0) && e.type === 'gunner' && e.st === 'go') s.rl = 0; s.recoil = e.recoil;
    if (e.ground && !s.ground && e.type === 'cousin') { s.land = 0; for (let i = 0; i < 4; i++) puff(e.x + rnd(-16, 16), e.y - 1, { vx: rnd(-50, 50), vy: rnd(-12, -2) }); } s.ground = e.ground;
    if (e.type === 'draisine' && !e.dead && Math.random() < .25) puff(e.x + 50, e.y - 46, { vx: rnd(10, 40), vy: rnd(-40, -20), col: '#4a4450', r: 3, gr: 14, life: 1 });
    s.flinch = (s.flinch || 0) - DT; if (e.type === 'boss' && !e.dead) watchWall(e, s);
    if (e.type === 'boss' && !e.dead) { if (e.open && Math.random() < .12) bit({ x: e.x + e.face * 80, y: e.y - 60, vy: 30, vx: rnd(-10, 10), col: '#d8e0e8', w: 2, h: 3, life: .8, g: 500 }); if (Math.abs(e.vx) > 40 && e.ground !== false) { const k = Math.floor(e.t * (e.st === 'dash' ? 13 : 7)) % 3; if (k === 0 && s.k) { for (let i = 0; i < 4; i++) puff(e.x + rnd(-60, 60), e.y - 1, { vx: rnd(-40, 40), col: '#8a7c70', r: 4, gr: 16 }); } s.k = k; } }
    if (e.dead && !s.dead) { s.dead = true; if (e.die < .5 && !e.leave) fell(e, s); }
  }
}
function fell(e, s) {
  if (e.type === 'turret') { wrecks.push({ x: e.x, y: e.y, a: e.a, side: e.side, t: 0 }); for (let i = 0; i < 8; i++) bit({ x: e.x, y: e.y, vx: rnd(-160, 160), vy: rnd(-200, 40), col: i % 2 ? '#7a7e8c' : '#8a5a4a', w: 5, h: 3, life: 6, snd: i ? null : 'hit_metal' }); return; }
  if (e.type === 'boss' || e.type === 'draisine' || !FLESH[e.type]) return;
  const from = Math.sign(e.vx) || 1, blast = G.parts.some(q => q.ring && q.life > q.max - .1 && Math.hypot(q.x - e.x, q.y - e.y) < q.r + 50), man = e.type === 'gunner' || e.type === 'sniper' || e.type === 'shield';
  const b = { x: e.x, y: e.y - (e.type === 'bat' ? 0 : 1), vx: from * (blast ? rnd(150, 230) : man || e.type === 'walker' ? 34 : 90), vy: blast ? rnd(-330, -230) : e.type === 'cousin' ? -170 : e.type === 'bat' ? -60 : -40, face: e.face, type: e.type, man, blast, back: from !== e.face, t: 0, gt: 0, rest: false, a: 0, va: rnd(6, 11) * from, life: 7, blood: e.k.blood, fly: e.k.fly, coat: M && e.type === 'walker' ? M.coat(e) : null };
  if (man && M) b.L = M.letter(e);
  if (e.type === 'walker') { b.vx = blast ? b.vx : 0; b.vy = blast ? b.vy : 0; b.life = 14; }
  if (man) {
    b.knee = !blast && (!b.back || Math.random() < .35);
    if (!b.L && !G.parts.some(q => q.helmet && Math.abs(q.x - e.x) < 40 && q.life > 1.3)) bit({ x: e.x, y: e.y - 76, vx: from * rnd(20, 90), vy: rnd(-300, -200), spr: 'p_helm', w: 20, h: 11, life: 8, b: .5, va: rnd(-9, 9), snd: 'helmet', flip: e.face > 0 });
    if (!b.L) bit({ x: e.x + e.face * 14, y: e.y - 50, vx: e.face * rnd(20, 70), vy: rnd(-170, -90), spr: 'p_rifle', w: 36, h: 6, life: 8, va: rnd(-5, 5), snd: 'hit_metal', flip: e.face < 0 });
    if (e.type === 'shield') bit({ x: e.x + e.face * 20, y: e.y - 36, vx: e.face * 50, vy: -140, spr: 'shield0', cy: 38, a: 0, va: e.face * 5, w: 22, h: 72, life: 9, b: .2, snd: 'hit_metal', flip: e.face > 0 });
  }
  bodies.push(b); if (bodies.length > 14) bodies.shift();
}
function moveBodies() {
  for (const b of bodies) {
    b.t += DT; if (b.rest) { b.gt += DT; continue; }
    b.vy = Math.min(b.vy + 900 * DT, 560); b.a += b.va * DT;
    if (!G.solidAt(b.x + b.vx * DT + Math.sign(b.vx) * 12, b.y - 14)) b.x += b.vx * DT; else b.vx = 0;
    let dy = b.vy * DT; const st = Math.sign(dy);
    while (Math.abs(dy) > .01 && !b.rest) { const q = Math.min(2, Math.abs(dy)) * st; if (st > 0 && G.footing(b.x, b.y + q)) { if (G.solidAt(b.x, b.y + q + 2)) b.y = Math.floor((b.y + q + 2) / TS) * TS; b.vy = 0; b.rest = true; if (b.t > .08) { for (let i = 0; i < 5; i++) puff(b.x + rnd(-24, 24), b.y - 1, { vx: rnd(-40, 40), vy: rnd(-12, -2) }); } } else b.y += q; dy -= q; }
    const w = wet(b.x, b.y); if (w !== null && b.vy > 0) { splash(b.x, w, 1.6); b.life = 0; }
    if (b.rest && b.blast) b.vx = 0;
  }
  bodies = bodies.filter(b => b.t < b.life && b.y < G.LH);
}
function drawBody(b) {
  if (!G.onView(b.x, b.y, 90)) return; const left = b.life - b.t; if (left < .9 && Math.floor(T * 14) % 2) return;
  const lit_ = b.t < .07, f = b.face > 0; let n, a = 0, y = b.y;
  if (b.rest && b.gt > .25 && b.type !== 'bat') { const w = Math.min(26, (b.gt - .25) * 22); R(b.x - w * .5, b.y - 1, w, 2, '#4a1016'); }
  if (b.L && M.corpse(b)) return;
  if (b.blast && (b.man || b.type === 'walker')) { if (!b.rest) n = b.man ? 'g_air' + (Math.floor(b.t * 7) % 2) : 'walker_hurt'; else n = b.man ? 'g_die4' : 'walker_die3'; }
  else if (b.man) { const seq = b.knee ? [['g_knee0', .34], ['g_knee1', .28], ['g_knee2', 99]] : [['g_die0', .09], ['g_die1', .1], ['g_die2', .11], ['g_die3', .12], ['g_die4', 99]]; let t = b.t; for (const [k, d] of seq) { n = k; if (t < d) break; t -= d; } }
  else if (b.type === 'walker') { let t = b.t; for (const [k, d] of [['walker_hurt', .14], ['walker_die0', .3], ['walker_die1', .55], ['walker_die2', .4], ['walker_die3', 99]]) { n = k; if (t < d) break; t -= d; } }
  else if (b.type === 'cousin') n = b.t < .07 ? 'cousin_hurt' : has('cousin_mort0') ? 'cousin_mort' + Math.min(5, Math.floor(b.t * 11)) : !b.rest ? 'cousin_die0' : 'cousin_die1';
  else if (b.type === 'rat' && has('rat_die0')) n = 'rat_die' + Math.min(3, Math.floor(b.t * 12));
  else if (b.type === 'rat') { n = b.rest ? 'rat0' : 'rat_hurt'; a = b.rest ? Math.PI : b.a; y -= b.rest ? ATLAS.rat0[5] - 3 : 8; if (b.rest && b.gt < .8) a += Math.sin(b.gt * 50) * .08; }
  else { n = b.rest ? 'bat_dive' : 'bat' + Math.floor(b.t * 20) % 6; a = b.rest ? Math.PI : b.a; y -= b.rest ? ATLAS[n][5] - 2 : 0; }
  if (b.coat) M.wear(b.coat); spr(n, b.x, y, f, lit_, a); if (b.coat) M.wear(null);
}

/* ---------- lampes, eau, vie du décor ---------- */
function lampOf(l) { let s = lampSt.get(l); if (!s) { const c = roof(l.x, l.y - 8, 7); lampSt.set(l, s = { haut: c ?? roof(l.x, l.y - 8, 60) ?? l.y - 700, a: 0, va: rnd(-.3, .3), broken: false, t: 0, top: c, L: Math.min(46, c === null ? 16 : Math.max(8, l.y - c - 2)), n: hash(l.x + l.y) }); } return s; }
function breakLamp(l, s) { if (s.broken) return; s.broken = true; s.t = 0; s.va += rnd(-7, 7); snd('lamp_break', .1, l.x, l.y); for (let i = 0; i < 9; i++) bit({ x: l.x, y: l.y + 2, vx: rnd(-90, 90), vy: rnd(-60, 60), col: i % 2 ? '#ffe2a0' : '#c8d8e0', w: 2, h: 1, life: 2.5 }); spark(l.x, l.y, 1.57, 200, 10, '#fff0b0', 1.5); }
const lamp = guard('lamp', (l, flick) => {
  const s = lampOf(l); s.t += DT; const px_ = l.x, py = l.y - s.L, x = px_ + Math.sin(s.a) * s.L, y = py + Math.cos(s.a) * s.L, B = G.BG.T;
  const fil = OBJ.along('cable', [[px_, Math.max(s.haut, G.camY - 20)], [px_, Math.max(py, G.camY - 19)], [x, y - 10]], { e: 9 }); if (fil) ; else if (s.top !== null) R(px_ - 1, s.top, 2, Math.max(0, py - s.top), '#2a2430'); else R(px_ - 6, py - 3, 12, 3, '#3a3440');
  if (!fil) for (let i = 0; i < s.L; i += 3) R(px_ + Math.sin(s.a) * i, py + Math.cos(s.a) * i, 2, 3, i % 6 ? '#4a4450' : '#2a2430');
  const peinte = OBJ.has('lampe'); if (peinte) OBJ.blit(s.broken || flick < 1 ? 'lampe_off' : l.cold && OBJ.has('lampe_froide') ? 'lampe_froide' : 'lampe', x, y - 13, .5, 0, { rot: -s.a });
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(-s.a); if (peinte) { if (s.broken) R(-2, 4, 3, 2, '#0d0b14'); } else {
  R(-4, -8, 8, 4, '#4a4450'); R(-8, -5, 16, 4, '#3a3440'); R(-8, -5, 16, 1, '#5a5464');
  if (s.broken) { R(-4, -1, 2, 3, '#8a9498'); R(2, -1, 2, 2, '#8a9498'); } else R(-5, -1, 10, 4, flick < 1 ? '#8a7450' : l.cold ? '#d8f0ff' : '#ffe2a0'); }
  ctx.restore();
  if (s.broken) { if (s.t < 6 && Math.random() < .03) { spark(x, y + 2, 1.57, 90, 3, '#bff0ff', 1); G.glowAt(l.cold ? B.cold : B.warm, x, y + 10, .5); } return true; }
  const A = l.cold ? B.cold : B.warm; G.glowAt(A, x, y + 16, flick * .8);
  if (quality > .6) { if (s.n > .45) for (let i = 0; i < 3; i++) { const a = T * (2.2 + i * .7) + s.n * 9 + i * 2, r = 9 + i * 5 + Math.sin(T * 5 + i) * 4; R(x + Math.cos(a) * r, y + 8 + Math.sin(a * 1.4) * r * .6, Math.sin(T * 40 + i) > 0 ? 2 : 1, 1, '#e8dcc0'); } for (let i = 0; i < 5; i++) { const k = (T * .05 + hash(s.n * 90 + i)) % 1; ctx.globalAlpha = Math.sin(k * 3.14) * .5; R(x + (hash(s.n * 50 + i * 7) - .5) * 60 + Math.sin(T * .6 + i) * 6, y + 6 + k * 62, 1, 1, '#ffe8b8'); } ctx.globalAlpha = 1; }
  return true;
});
function ambience() {
  const { camX, camY, W, H } = G, p = P();
  for (const l of G.lamps || []) { const s = lampSt.get(l); if (!s) continue; s.va += (-s.a * 26 - s.va * .9) * DT + (Math.random() < .004 ? rnd(-.4, .4) : 0); s.a = clamp(s.a + s.va * DT, -1.2, 1.2); if (Math.abs(s.va) > 3 && G.onView(l.x, l.y)) snd('lamp_swing', .5); }
  // gouttes : elles gonflent au plafond, tombent, et font un rond dans l'eau
  if (Math.random() < .07 * quality) { const x = camX + rnd(W), y = camY + rnd(H * .9); if (!G.outside(x, y) && !G.solidAt(x, y)) { const c = roof(x, y, 9); if (c !== null && c > camY - 20) drips.push({ x: Math.round(x), y: c, y0: c, t: 0, vy: 0 }); } }
  for (const d of drips) { d.t += DT; if (d.t < .7) continue; d.vy = Math.min(d.vy + 700 * DT, 480); d.y += d.vy * DT; const w = wet(d.x, d.y); if (w !== null) { ring(d.x, w, .5); d.dead = true; if (Math.random() < .4) snd('drip', 1, d.x, d.y); } else if (G.solidAt(d.x, d.y)) { d.dead = true; const y = Math.floor(d.y / TS) * TS; for (let i = 0; i < 3; i++) bit({ x: d.x, y: y - 1, vx: rnd(-34, 34), vy: rnd(-70, -30), col: '#9ab8c8', w: 1, h: 1, life: .35, drop: true }); if (Math.random() < .25) snd('drip', 1.2, d.x, d.y); } }
  drips = drips.filter(d => !d.dead && d.y < camY + H + 60).slice(-26);
  // cafards qui filent à l'approche
  if (roaches.length < 5 * quality && Math.random() < .012) { const x = p.x + rnd(90, 260) * (Math.random() < .5 ? -1 : 1), y = floorAt(x, p.y - 30, 5); if (y !== null && !G.outside(x, y - 4) && !G.solidAt(x, y - 6)) roaches.push({ x, y, d: Math.random() < .5 ? -1 : 1, t: rnd(3), run: 0 }); }
  for (const r of roaches) { r.t += DT; if (Math.abs(r.x - p.x) < 60 && Math.abs(r.y - p.y) < 40) { r.run = 1.2; r.d = r.x < p.x ? -1 : 1; } r.run -= DT; const v = r.run > 0 ? 150 : Math.sin(r.t * 2.4) > .4 ? 26 : 0; const nx = r.x + r.d * v * DT; if (G.solidAt(nx, r.y - 3) || !G.footing(nx, r.y)) r.d = -r.d; else r.x = nx; }
  roaches = roaches.filter(r => Math.abs(r.x - p.x) < 420 && Math.abs(r.y - p.y) < 260);
  // corbeaux sur les toits
  const S = LEVEL.surface;
  if (!crows) { crows = []; for (const q of G.platforms) if (q.y < S.row * TS - 200 && q.x > S.col0 * TS && q.x < S.col1 * TS && !q.hidden) for (let i = 0; i < 2; i++) if (hash(q.x + i * 31) > .35) crows.push({ x: q.x + 14 + hash(q.x * 3 + i) * (q.w - 28), y: q.y - 3, t: hash(i + q.x) * 9, d: i ? 1 : -1, fly: 0 }); }
  if (G.onView(p.x, p.y) && G.outside(p.x, p.y)) for (const c of crows) { c.t += DT; if (!c.fly && (Math.hypot(c.x - p.x, c.y - p.y) < 130 || (hs.fired < .05 && G.onView(c.x, c.y, 80)))) { c.fly = .01; c.d = c.x < p.x ? -1 : 1; c.vy = -90 - rnd(60); for (let i = 0; i < 3; i++) bit({ x: c.x, y: c.y - 6, vx: rnd(-30, 30), vy: -20, col: '#1a1820', w: 3, h: 1, life: 2, g: 60, b: 0 }); } if (c.fly) { c.fly += DT; c.x += c.d * (120 + c.fly * 40) * DT; c.y += c.vy * DT; c.vy -= 12 * DT; } }
}
function drawCrow(c) {
  if (!G.onView(c.x, c.y, 30) || c.fly > 6) return; const x = c.x, y = c.y, d = c.d, k = '#17151d', q = '#2e2a38';
  if (OBJ.has('corbeau_pose')) { const pique = Math.sin(c.t * 1.3) > .82, saute = Math.sin(c.t * .9) > .97 ? 2 : 0; if (c.fly) OBJ.mid('corbeau_vol_' + Math.floor(c.fly * 10) % 2, x, y - 6, { flip: d < 0, s: .75 }); else OBJ.put('corbeau_pose', x, y + 1 - saute, { flip: d < 0, s: .7, rot: pique ? .35 * d : 0 }); return; }
  if (c.fly) { const w = Math.floor(c.fly * 12) % 4, u = [-7, -2, 4, -2][w]; R(x - 5, y - 7, 10, 4, k); R(x + d * 5 - 1, y - 8, 4, 4, k); R(x + d * 8, y - 7, 2, 1, '#8a8494'); R(x - 4, y - 7 + Math.min(0, u), 5, Math.abs(u) + 2, q); R(x - 9, y - 6 + u, 7, 2, q); R(x + 2, y - 6 + u, 7, 2, k); return; }
  const peck = Math.sin(c.t * 1.3) > .82 ? 5 : 0, hop = Math.sin(c.t * .9) > .97 ? 2 : 0;
  R(x - 5, y - 9 - hop, 10, 6, k); R(x - d * 8 - 2, y - 6 - hop, 5, 3, k); R(x + d * 5 - 2, y - 13 - hop + peck, 5, 5, k); R(x + d * 8 - (d < 0 ? 1 : 0), y - 11 - hop + peck, 3, 2, '#8a8494'); R(x + d * 6 - 1, y - 12 - hop + peck, 1, 1, '#e8e0d0'); R(x - 4, y - 9 - hop, 6, 2, q); R(x - 2, y - 3, 1, 3, '#4a4450'); R(x + 1, y - 3, 1, 3, '#4a4450');
}
/* la lanterne des points de reprise : éteinte, puis Vincent l'allume */
function drawLantern(i) {
  const [c, r] = LEVEL.checkpoints[i], x = c * TS - 26, y = r * TS; if (!i || !G.onView(x, y - 20, 60)) return;
  const on = i <= lit, k = i === lit ? litT : 9, f = on ? Math.min(1, k * 4) : 0;
  if (OBJ.has('reprise')) { OBJ.put(on ? 'reprise_on' : 'reprise', x + 4, y + 1); if (on) G.glowAt(G.BG.T.warm, x + 9, y - 32, (.7 + Math.sin(T * 13) * .06) * f + (k < .25 ? .5 : 0)); return; }
  R(x - 2, y - 46, 3, 46, '#3a3440'); R(x - 6, y - 2, 11, 2, '#2a2430'); R(x - 2, y - 46, 12, 2, '#3a3440');
  const s = Math.sin(T * 1.6 + i) * 1.2 + (k < 1.2 ? Math.sin(k * 16) * (1.2 - k) * 5 : 0), lx = x + 9 + s;
  R(lx - 1, y - 44, 1, 5, '#8a8494'); R(lx - 5, y - 39, 10, 2, '#5a5464'); R(lx - 5, y - 27, 10, 2, '#5a5464'); R(lx - 4, y - 37, 8, 10, on ? '#6a4a18' : '#1c1822'); R(lx - 5, y - 38, 1, 12, '#5a5464'); R(lx + 4, y - 38, 1, 12, '#5a5464');
  if (on) { const h = (4 + Math.sin(T * 17 + i) + Math.sin(T * 7)) * f + (k < .3 ? 4 : 0); R(lx - 2, y - 28 - h, 4, h, '#ffb03a'); R(lx - 1, y - 28 - h * .6, 2, h * .6, '#fff6c0'); G.glowAt(G.BG.T.warm, lx, y - 32, (.7 + Math.sin(T * 13) * .06) * f + (k < .25 ? .5 : 0)); }
}

/* ---------- couches de dessin ---------- */
const HOLE = { stone: '#1a141a', metal: '#0f0d12', snow: '#8a868a' };
function drawDecals() {
  for (const d of decals) { if (!G.onView(d.x, d.y, 50)) continue; ctx.globalAlpha = Math.min(1, d.life); if (d.k === 'claw' && OBJ.mid('trace_griffe', d.x, d.y, { flip: d.s > 0 })) continue; if (d.k === 'claw') { for (let i = 0; i < 3; i++) { R(d.x - d.s * i * 3, d.y - 8 + i * 4, 2, 16, '#0d0b14'); R(d.x - d.s * i * 3 + 1, d.y - 7 + i * 4, 1, 14, '#a892ac'); } continue; }
    if (d.k === 'hole') { R(d.x - d.s / 2, d.y - d.s / 2, d.s, d.s, HOLE[d.m] || HOLE.stone); R(d.x - d.s / 2 - 1, d.y - d.s / 2, 1, 1, '#b7a0ba'); }
    else if (d.k === 'print') R(d.x - d.w / 2, d.y - 3, d.w, 2, '#8e8a90');
    else if (d.k === 'blood') R(d.x, d.y - 1, d.w, 2, '#5a1218');
    else if (d.k === 'scorch') { ctx.globalAlpha *= .6; R(d.x - d.w * .5, d.y, d.w, 3, '#0f0b10'); R(d.x - d.w * .3, d.y + 3, d.w * .6, 2, '#0f0b10'); } }
  ctx.globalAlpha = 1;
}
let cone = null;
function makeCone() {                                     // faisceau de la lampe frontale, en bandes nettes
  cone = document.createElement('canvas'); cone.width = 220; cone.height = 130; const g = cone.getContext('2d');
  for (let x = 0; x < 220; x += 4) { const h = 5 + x * .27, a = Math.max(0, 1 - x / 220); for (const [k, q] of [[1, .28], [.62, .32], [.3, .4]]) { g.fillStyle = `rgba(255,226,150,${(a * q).toFixed(3)})`; const hh = Math.round(h * k / 2) * 2; g.fillRect(x, 65 - hh, 4, hh * 2); } }
}
function headlamp() {
  const p = P(); if (OMB.lampOff || p.dead || p.mask || p.climb || G.outside(p.x, p.y) || G.scene && G.scene.def && G.scene.def.dark) return; if (!cone) makeCone();
  const legs = G.legsName(), hy = p.y - (RIG.legs[legs] || 34), x = p.x + p.face * 13, y = hy - (RIG.lamp ? 43 : 40), a = -clamp(p.aim, -70, 70) * Math.PI / 180 * .75 + (hs.reloadK || 0), fl = Math.sin(T * 31) > .985 ? .5 : 1; let far = 24; while (far < 220 && !G.solidAt(x + Math.cos(a) * far * p.face, y + Math.sin(a) * far)) far += 14; far = Math.min(220, far + 6);
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (p.face < 0) ctx.scale(-1, 1); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .34 * fl; ctx.drawImage(cone, 0, 0, far, 130, 0, -65, far, 130);
  if (quality > .6) for (let i = 0; i < 14; i++) { const u = (hash(i) * 190 + T * (4 + i % 5) + p.x * .2 * (i % 2 ? 1 : -1)) % 190; if (u + 10 > far) continue; const v = (hash(i + 40) - .5) * u * .5 + Math.sin(T + i) * 3; ctx.globalAlpha = .55 * (1 - u / 200); ctx.fillStyle = '#fff0c8'; ctx.fillRect(Math.round(u + 10), Math.round(v), i % 4 ? 1 : 2, 1); }
  ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
const wheelies = (x, y, r, a) => { if (OBJ.mid('poulie', x, y + 6, { s: r / 10 })) return; ctx.strokeStyle = '#8a8494'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { const q = a + i * 1.05; ctx.beginPath(); ctx.moveTo(x - Math.cos(q) * r, y - Math.sin(q) * r); ctx.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); ctx.stroke(); } R(x - 1, y - 1, 3, 3, '#1c1822'); };
/* derrière les personnages */
const M = typeof MAL === 'undefined' ? null : MAL;                       // ce que la morsure change à l'image
const L2 = typeof ANIM2 === 'undefined' ? null : ANIM2;                     // la couche du niveau 2, quand elle est là
const mid = guard('mid', () => {
  const { camY } = G; drawSiege();
  for (let i = 1; i < LEVEL.checkpoints.length; i++) drawLantern(i);
  const L = G.lift; if (G.onView(L.x + L.w / 2, L.y - 100, 260)) {              // chaînes et poulies du monte-charge
    const top = L.top - 130, cy = Math.max(top, camY); for (const x of [L.x + 7, L.x + L.w - 11]) { if (!PLATE.rope('chaine', x + 2, cy, L.y - 2)) for (let y = L.y - 4 - ((L.y) % 8), n = 0; y > cy; y -= 8, n++) { R(x, y, 4, 5, n % 2 ? '#8a8494' : '#5a5464'); R(x + 1, y + 1, 2, 3, '#1c1822'); } if (top > camY - 20) wheelies(x + 2, top, 9, L.y / 9); }
    const go = L.st === 'up' || L.st === 'down'; for (const x of [L.x + 3, L.x + L.w - 6]) { const on = go && Math.floor(T * 6) % 2; R(x, L.y - 4, 4, 4, on ? '#ffb03a' : '#5a3a20'); if (on) G.glowAt(G.BG.T.warm, x + 2, L.y - 3, .4); }
  }
  for (const m of G.movers) if (G.onView(m.x + m.w / 2, m.y - 60, 260)) { const x = m.x + m.w / 2; if (!PLATE.rope('chaine', x, camY - 20, m.y - 30)) for (let y = m.y - 8, n = 0; y > camY - 8; y -= 8, n++) R(x - 2, y, 4, 5, n % 2 ? '#6a6672' : '#4a4450'); if (!OBJ.along('n5_corde_h', [[m.x + 6, m.y], [x, m.y - 26], [m.x + m.w - 6, m.y]], { e: 4 })) { ctx.strokeStyle = '#4a4450'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(m.x + 6, m.y); ctx.lineTo(x, m.y - 26); ctx.lineTo(m.x + m.w - 6, m.y); ctx.stroke(); } wheelies(x, m.y - 28, 5, m.x / 9); }
  drawDecals();
  for (const w of wrecks) { w.t += DT; if (!G.onView(w.x, w.y, 40)) continue; const casse = OBJ.mid('canon_bris', w.x, w.y, { flip: w.side === 1 }); if (!casse) { ctx.save(); ctx.translate(Math.round(w.x), Math.round(w.y)); ctx.rotate(w.side === 1 ? 1.1 : w.side === -1 ? 2 : 1.57 + Math.sin(T * 1.7) * .05); R(2, -4, 20, 8, '#0d0b14'); R(4, -3, 17, 6, '#3a3d46'); ctx.restore(); R(w.x - 9, w.y - 9, 18, 18, '#0d0b14'); R(w.x - 7, w.y - 7, 14, 14, '#4a3630'); R(w.x - 4, w.y - 4, 5, 5, '#1a1418'); } if (Math.random() < (w.t < 8 ? .14 : .03)) puff(w.x, w.y - 6, { vx: rnd(-6, 6), vy: rnd(-40, -24), col: '#4a4450', r: 2, gr: 8, life: 1, al: .5 }); if (Math.random() < .01) spark(w.x, w.y, -1.57, 90, 3, '#bff0ff', 1.5); }
  for (const c of crows || []) if (!c.fly) drawCrow(c);
  for (const r of roaches) if (G.onView(r.x, r.y, 8)) { if (OBJ.put('cafard', r.x, r.y + 1, { s: .36, flip: r.d < 0, sy: Math.floor(r.t * 14) % 2 && r.run > 0 ? 1.15 : 1 })) continue; R(r.x - 2, r.y - 2, 4, 2, '#1a0f0a'); R(r.x + r.d * 2, r.y - 3 + (Math.floor(r.t * 14) % 2), 2, 1, '#4a2a18'); }
  for (const b of bodies) drawBody(b);
  drawBits(false); if (L2) L2.mid(); if (M) M.mid();
  return true;
});
function drawBits(front) {
  for (const b of bits) { if (!!b.drop !== front || !G.onView(b.x, b.y, 40)) continue; if (b.life < .7 && !b.drop && Math.floor(T * 14) % 2) continue;
    if (b.spr) { ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y - Math.abs(Math.sin(b.a)) * b.w / 2 - Math.abs(Math.cos(b.a)) * b.h / 2)); if (b.flip) ctx.scale(-1, 1); ctx.rotate(b.a); const f = ATLAS[b.spr]; if (f) ctx.drawImage(G.atlas, f[0], f[1], f[2], f[3], -Math.round(f[2] / 2), -Math.round(f[3] / 2), f[2], f[3]); ctx.restore(); }
    else if (b.w > 3 && !b.rest) { ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); ctx.rotate(b.a); ctx.fillStyle = b.col; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore(); }
    else R(b.x - b.w / 2, b.y - b.h, b.w, b.h, b.col); }
}
/* devant les personnages */
const front = guard('front', () => {
  const p = P(), st = G.state; if (st === 'title') return;
  // la clé à griffe laisse un arc clair
  if (p.knife > 0 && !p.dead) { const k = 1 - p.knife / .24, x = p.x + p.face * 4, y = p.y - (p.crouch ? 34 : 54); ctx.save(); ctx.translate(x, y); if (p.face < 0) ctx.scale(-1, 1); if (OBJ.has('arc_cle')) { ctx.rotate(-1.15 + 1.7 * Math.sqrt(k)); OBJ.mid('arc_cle', 31, 0, { sx: .8 + k * .3, sy: .55 + .45 * Math.sin(Math.min(1, k * 1.4) * 1.57), a: k < .6 ? .95 : Math.max(0, (1 - k) / .4) }); } else for (let i = 0; i < 9; i++) { const u = k * 1.25 - i * .055; if (u < 0 || u > 1) continue; const a = -1.9 + u * 2.7; ctx.globalAlpha = .75 * (1 - i / 9); R(Math.cos(a) * 42 - 3, Math.sin(a) * 42 - 3, 7 - i * .5, 7 - i * .5, i < 3 ? '#ffffff' : '#c8d8e8'); R(Math.cos(a) * 34 - 2, Math.sin(a) * 34 - 2, 4, 4, '#a8b8c8'); } ctx.restore(); ctx.globalAlpha = 1; }
  if (hs.fired < .05 && !p.dead) G.glowAt(G.BG.T.warm, hs.mx, hs.my, .4);
  headlamp();
  const C = G.cart; if (p.ride && C && C.vx > 180) for (let i = 0; i < 9; i++) { const v = 1.6 + hash(i) * 1.4, x = G.camX + G.W - ((T * C.vx * v + hash(i + 9) * G.W * 1.4) % (G.W * 1.4)), y = p.y - 190 + hash(i + 20 + Math.floor((T * C.vx * v + hash(i + 9) * G.W * 1.4) / (G.W * 1.4))) * 200; ctx.globalAlpha = (C.vx - 180) / 155 * .3; R(x, y, 26 + hash(i) * 40, 1, '#e8e0f0'); } ctx.globalAlpha = 1;
  for (const e of G.enemies) { const s = E.get(e); if (!s || e.dead) continue; if (s.alert < .7 && (e.k.h > 60 || e.type === 'cousin') && e.type !== 'walker' && e.type !== 'boss' && e.type !== 'draisine' && G.onView(e.x, e.y - 40, 10)) { const k = Math.min(1, s.alert * 7), h = back(k) * 16, y = e.y - (e.type === 'cousin' ? 62 : 100); if (e.st !== 'aim' && OBJ.put('ui_attention', e.x, y + 1, { s: h / 24 })) ; else if (e.st !== 'aim') { R(e.x - 3, y - h, 6, h * .68, '#0d0b14'); R(e.x - 2, y - h + 1, 4, h * .6, '#ffd860'); R(e.x - 3, y - 4, 6, 5, '#0d0b14'); R(e.x - 2, y - 3, 4, 3, '#ffd860'); } } }
  for (const e of G.enemies) if (e.st === 'throw' && e.s > .32 && !e.dead && G.onView(e.x, e.y, 20)) { const x = e.x + e.face * 26; if (OBJ.mid('pierre', x, e.y - 8, { s: .7 })) continue; R(x - 6, e.y - 10, 12, 10, '#0d0b14'); R(x - 5, e.y - 9, 10, 8, '#8a8078'); R(x - 5, e.y - 9, 6, 3, '#a89c90'); }
  for (const c of crows || []) if (c.fly) drawCrow(c);
  for (const g of G.grenades) if (Math.random() < .6) puff(g.x, g.y - 5, { vx: rnd(-6, 6), vy: rnd(-16, -4), r: 1, gr: 7, col: '#c8c4d0', al: .4, life: .35 });
  // eau : ronds, bulles, objets qui flottent
  for (const [c0, c1, row] of LEVEL.water) { const x0 = c0 * TS, x1 = c1 * TS, y = row * TS + 4; if (!G.onView((x0 + x1) / 2, y, (x1 - x0) / 2 + 20)) continue;
    for (let i = 0; i < 6; i++) { const x = x0 + 40 + hash(i + c0) * (x1 - x0 - 80) + Math.sin(T * .25 + i * 2) * 16, b = Math.sin(T * 1.7 + i) * 2 + Math.sin(x * .09 + T * 3) * 2, a = Math.sin(T * 1.2 + i) * .14; if (!G.onView(x, y, 30)) continue; ctx.save(); ctx.translate(Math.round(x), Math.round(y + b)); ctx.rotate(a); if (i % 3 < 2 && OBJ.mid(i % 3 ? 'bouteille_flot' : 'planche_flot', 0, 0, { s: i % 3 ? .6 : .75 })) ; else if (i % 3 === 0) { R(-13, -3, 26, 5, '#5f3c1c'); R(-13, -3, 26, 1, '#b98446'); } else if (i % 3 === 1) { R(-3, -8, 6, 9, '#4f8a58'); R(-1, -12, 3, 4, '#4f8a58'); R(-2, -7, 1, 5, '#c8ffd0'); } else if (OBJ.mid('boite_flot', 0, -2)) ; else { R(-7, -4, 14, 5, '#8a4a34'); R(-7, -4, 14, 1, '#c87458'); } ctx.restore(); }
    for (let i = 0; i < 10; i++) { const k = (T * .5 + hash(i * 3 + c0)) % 1, x = x0 + 20 + hash(i * 7 + Math.floor(T * .5 + hash(i * 3 + c0))) * (x1 - x0 - 40); if (k < .85) { ctx.globalAlpha = .6; R(x + Math.sin(k * 20 + i) * 2, y + 44 - k * 46, 2, 2, '#7ab0bc'); ctx.globalAlpha = 1; } else R(x - 3, y - 1, 6, 1, '#d8f0f4'); } }
  const F = LEVEL.flood, fl = G.flood; if (fl.on && G.onView((F.col0 + F.col1) * 12, fl.y, 420)) {
    const x0 = F.col0 * TS, x1 = F.col1 * TS; for (const x of [LEVEL.flood.col0 * TS + 58, F.col1 * TS - 54]) { const y0 = Math.max(F.top * TS + 60, camTop() - 20); if (fl.y > y0) { for (let y = y0 - (y0 % 12) + (T * 420 % 12); y < fl.y; y += 12) { R(x - 5 + Math.sin(y * .05 + T * 9) * 1.5, y, 10, 9, '#2f9a48aa'); R(x - 2, y + 3, 3, 7, '#a8ffa0aa'); } if (Math.random() < .5) puff(x + rnd(-12, 12), fl.y, { vx: rnd(-30, 30), vy: rnd(-40, -12), col: '#a8ffa0', r: 2, gr: 12 }); } }
    for (let i = 0; i < 16; i++) { const x = x0 + ((hash(i) * (x1 - x0) + T * (i % 2 ? 9 : -7)) % (x1 - x0) + (x1 - x0)) % (x1 - x0); R(x, fl.y + Math.sin(x * .09 + T * 4) * 3 - 1, 4 + i % 5, 2, '#cfeef4'); } for (let i = 0; i < 4; i++) { const x = x0 + 40 + hash(i + 5) * (x1 - x0 - 80), b = Math.sin(T * 3 + i) * 3; ctx.save(); ctx.translate(Math.round(x), Math.round(fl.y + b)); ctx.rotate(Math.sin(T * 2 + i) * .3); if (OBJ.mid('planche_flot', 0, 0, { s: .7 })) { ctx.restore(); continue; } R(-12, -4, 24, 6, '#5f3c1c'); R(-12, -4, 24, 1, '#b98446'); ctx.restore(); } }
  for (const r of rings) { const k = r.t / .8, w = (4 + k * 26) * r.p; ctx.globalAlpha = 1 - k; R(r.x - w, r.y, w * .7, 1, r.c); R(r.x + w * .3, r.y, w * .7, 1, r.c); if (r.t < .16) R(r.x - 1, r.y - 9 * r.p * (1 - r.t / .16), 2, 9 * r.p, r.c); } ctx.globalAlpha = 1;
  for (const d of drips) if (d.t < .7) R(d.x, d.y0, 1, 1 + d.t * 4, '#9ab8c8'); else R(d.x, d.y - 4, 1, 5, '#b8d8e8');
  // porte de Nation : gyrophares
  const D = LEVEL.door; if ((G.door.want || G.door.open > 0) && G.onView((D.col0 + D.col1) * 12, D.r0 * TS, 220)) for (const x of [D.col0 * TS - 16, D.col1 * TS + 14]) { const y = D.r0 * TS - 42, a = Math.cos(T * 7); if (!OBJ.mid(Math.abs(a) > .45 ? 'voyant_jaune' : 'voyant_eteint', x, y + 3)) { R(x - 5, y, 10, 7, '#5a3010'); R(x - 4 + a * 2, y + 1, 6, 5, '#ffb03a'); } G.glowAt(G.BG.T.fire, x + a * 46, y + 6, .55 * Math.abs(a) + .15); }
  drawHeld(); drawBits(true); if (L2) L2.front();
  for (const s of sparks) { const v = Math.hypot(s.vx, s.vy) || 1; for (let i = 0; i < 3; i++) R(s.x - s.vx / v * i * 2, s.y - s.vy / v * i * 2, i ? 1 : 2, i ? 1 : 2, i ? s.col : '#fffbe0'); }
  for (const q of puffs) { if (!G.onView(q.x, q.y, 20)) continue; const k = 1 - q.life / q.max, r = q.r + q.gr * k; if (r > 4 && OBJ.n('fumee')) { OBJ.mid(OBJ.step('fumee', k * .8), q.x, q.y, { s: r / 13, a: Math.min(1, q.al * 1.5 * (1 - k)) }); continue; } ctx.globalAlpha = q.al * (1 - k); R(q.x - r / 2, q.y - r / 2, r, r, q.col); if (r > 5) R(q.x - r / 2 - 1, q.y - r / 4, r + 2, r / 2, q.col); } ctx.globalAlpha = 1;
  return true;
});
const camTop = () => G.camY;

/* ---------- Vincent ---------- */
const legs = guard('legs', n => {
  const p = P(), ok = m => RIG.legs[m] !== undefined ? m : n, l2 = L2 && L2.legs(n); if (l2) return l2; if (p.climb && !p.ride) return ok('legs_climb' + ((Math.floor(-p.y / 7) % 4 + 4) % 4));
  if (p.slide > 0 && /^legs_c/.test(n)) return ok('legs_slide');
  if (p.ride && n === 'legs_idle') return hs.land > 0 ? ok('legs_land0') : ok(hs.fired < .35 || hs.pumpA > 0 ? 'legs_pump0' : 'legs_pump1');
  if (n === 'legs_idle') { if (hs.hurt > .06) return ok('legs_hurt'); if (hs.land > 0) return ok(hs.landN > .15 && hs.land > .08 ? 'legs_land0' : 'legs_land1'); if (hs.skid > 0) return ok('legs_skid'); }
  if (n === 'legs_jump' && hs.rise > 0) return ok('legs_rise'); if (n === 'legs_fall' && p.vy > 330 && Math.floor(T * 9) % 2) return ok('legs_drop');
  return n;
});
const torso = guard('torso', n => {
  const p = P(), h = hs; if (!n.startsWith('t_' + p.weapon + '_') || p.slide > 0) return n; const pick = m => has(m) ? m : n, l2 = L2 && L2.torso(n); if (l2) return l2; const m0 = M && M.pose(); if (m0) return m0;
  if (p.climb && !p.ride && h.hurt <= 0 && has('t_dos' + n.slice(1))) return 't_dos' + n.slice(1);
  if (G.scene && !p.ride && h.hurt <= 0 && h.pull <= 0 && h.grab <= 0 && h.fired > .3 && !(p.reload > 0) && !(p.knife > 0) && has('t_free')) return 't_free';
  if (p.ride && h.fired > .35 && !(p.reload > 0) && h.hurt <= 0) return pick('t_pump' + clamp(Math.round(2 - (h.pumpA || 0) / .42 * 2), 0, 4));
  if (h.hurt > 0 && h.fired > .1) return pick(h.hurt > .1 ? 't_hurt0' : 't_hurt1');
  if (h.pull > 0) return pick('t_lever' + clamp(Math.floor((1 - h.pull / .42) * 4.6), 0, 3));
  if (p.weapon === 'shotgun' && h.fired > .13 && h.fired < .42 && Math.abs(p.ang) <= 15 && !(p.reload > 0)) return pick('t_rl_shotgun' + (h.fired < .2 || h.fired > .32 ? 4 : 5));
  if (p.reload > 0) { const k = 1 - p.reload / WEAPONS_()[p.weapon].reload; if (p.weapon === 'shotgun') return pick('t_rl_shotgun' + (k < .06 ? 0 : k < .75 ? 1 + Math.floor((k - .06) / .23 * 3) % 3 : k < .82 ? 4 : k < .92 ? 5 : 6)); return pick('t_rl_' + p.weapon + clamp(Math.floor(k * 7), 0, 6)); }
  if (h.fired < .2) return n;
  if (h.grab > 0) return pick('t_grab' + (h.grab > .18 ? 0 : h.grab > .08 ? 1 : 2));
  if (p.hp <= 25 && h.idle > 1.4) return pick('t_pant' + Math.floor(T * 2.6) % 2);
  const m = M && M.torso(h.idle); if (m) return m;
  if (h.idle > 5) { const k = (h.idle - 5) % 8; if (k < 1.5) return pick('t_lamp' + (k < .15 || k > 1.35 ? 0 : k < .3 || k > 1.2 ? 1 : 2 + Math.floor(k * 9) % 2)); }
  return n;
});
/* images entières : la chute et l'échelle vue de dos */
const hero = guard('hero', () => {
  const p = P(); if (M && M.late()) return true;
  if (p.dead) { const d = p.dead, n = d < .2 ? 0 : d < .42 ? 1 : d < .56 ? 2 : d < .66 ? 3 : 4; if (!has('v_dead' + n)) return false; spr('v_dead' + n, p.x, p.y, p.face < 0, d < .06); if (n === 4) { const w = Math.min(30, (d - .66) * 50); R(p.x - w / 2, p.y - 1, w, 2, '#4a1016'); } return true; }
  if (p.slide > 0 && p.ground && has('v_roll0') && !(p.knife > 0)) { const k = clamp(1 - p.slide / .38, 0, .999); for (let i = 2; i > 0; i--) { ctx.globalAlpha = .16 * (3 - i); spr('v_roll' + Math.floor((k * 8 + 8 - i) % 8), p.x - p.slideDir * i * 11, p.y, p.slideDir < 0); } ctx.globalAlpha = 1; spr('v_roll' + Math.floor(k * 8), p.x, p.y, p.slideDir < 0); return true; }
  if (p.fling > 0 && !p.ground && has('v_roll0')) { spr('v_roll' + Math.floor(p.fling * 16) % 8, p.x, p.y, false); return true; }
  if (p.climb && hs.fired > .45 && !(p.throwT > 0) && !(p.reload > 0) && has('v_climb0')) { if (p.inv > 0 && Math.floor(T * 16) % 2) return true; spr('v_climb' + ((Math.floor(-p.y / 7) % 4 + 4) % 4), p.x, p.y + (Math.abs(p.vy) < 1 && Math.floor(T * 1.6) % 2), false); return true; }
  return false;
});

/* ---------- ennemis : ce qui change dans leur dessin ---------- */
const enemy = guard('enemy', e => { const s = eOf(e); return !!(e.dead && s.dead && FLESH[e.type]) || (e.dead && e.type === 'turret' && s.dead); });
const glegs = guard('glegs', (e, n) => { const s = eOf(e); if (s.hurt > 0 && n !== 'g_kneel') return 'g_hurt_l'; if (s.alert < .12 && n === 'g_idle') return 'g_duck'; if (n === 'g_idle' && has('g_lean') && shelter(e)) return s.flinch > 0 ? 'g_lean_low' : 'g_lean'; return n; }), GT = /^g_(gun|sniper)_/;
const gtorso = guard('gtorso', (e, n) => { const s = eOf(e); if (!GT.test(n)) return n; if (s.hurt > 0) return 'g_hurt'; if (e.type === 'sniper' || e.recoil > 0) return n; if (s.alert < .5 && e.type === 'gunner' && e.st === 'go') return 'g_alert' + (Math.floor(s.alert * 9) % 2); if (s.rl < 1.05 && e.type === 'gunner' && e.st === 'go') return 'g_rl' + clamp(Math.floor(s.rl * 4), 0, 3);
  if (e.type === 'gunner' && e.st === 'go' && has('g_rest0') && shelter(e)) { if (s.flinch > 0) return 'g_flinch'; if (e.cd > .35 || !e.awake) { const k = (T * .55 + s.seed) % 3; return 'g_rest' + (k < 1.7 ? Math.floor(T * 1.6 + s.seed) % 2 : k < 2.4 ? 2 : 3); } }
  return n; });
const frame = guard('frame', (e, n) => {
  if (ONWALL.test(n)) return n; const s = eOf(e), pick = m => has(m) ? m : n;
  if (e.type === 'walker') { if (s.hurt > 0) return pick('walker_hurt'); if (Math.abs(e.vx) < 5) return pick('walker_look' + Math.floor(T * .8 + s.seed) % 2); return n; }
  if (e.type === 'cousin') { if (e.st === 'perch') return pick(Math.sin(T * .9 + s.seed) > .75 ? 'cousin_sit1' : n); if (s.hurt > 0) return pick('cousin_hurt'); if (e.ground && s.land < .1) return pick('cousin_land'); if (e.st === 'throw') return pick(e.s > .32 ? 'cousin_land' : 'cousin_up'); if (s.alert < .42 && e.ground) return pick('cousin_yell'); if (n === 'cousin_sit') { const k = (T * .7 + s.seed) % 3; return pick(k < .9 ? 'cousin_scratch' + Math.floor(T * 11) % 2 : k < 1.6 ? 'cousin_sit1' : n); } if (e.st !== 'flee' && e.cd > 0 && e.cd < .22 && e.ground) return pick('cousin_land'); return n; }
  if (e.type === 'boss' && !e.dead && !e.pose) { if (e.st === 'stun' || e.open && n === 'boss_sit') return pick('boss_pant' + Math.floor(T * 4.5) % 2); if (e.st === 'sit' && !G.scene) return pick(e.s < .28 ? 'boss_crouch' : 'boss_beat' + Math.floor(T * 9) % 2); if (e.st === 'leap' && !e.done) return pick('boss_crouch'); }
  return n;
});

/* ---------- le siège : couverts, murs fissurés, Préfet au mur, butin lancé ---------- */
const ONWALL = /^boss_(climb|hang|throw|wallhit|spring|fall|down)/;
const LOOT = ['j_case', 'j_clock', 'j_pot'];
let cov = new WeakMap(), crk = new WeakMap(), rocks = new Map();
const shelter = e => e.hold && (G.covers || []).some(c => c.hp > 0 && Math.abs(c.y - e.y) < 8 && (c.x - e.x) * e.face > 0 && Math.abs(c.x - e.x) < 64);
const stage = c => c.hp > 7 ? 0 : c.hp > 4 ? 1 : c.hp > 2 ? 2 : 3;
/* la face du mur que Vincent voit, et le côté où tombent les pierres */
const faceOf = s => { const right = s.x > (s.room[0] + s.room[2]) / 2 * TS; return [right ? s.x + s.w : s.x, right ? 1 : -1]; };
function smash(name, x, y, vx) {                                              // le butin éclate en touchant le sol
  if (!G.onView(x, y, 40)) return;
  if (name === 'j_case') { for (let i = 0; i < 6; i++) bit({ x, y: y - 6, vx: vx * .3 + rnd(-90, 90), vy: rnd(-210, -80), col: ['#c8c0b0', '#8a92bc', '#c07a74', '#d8b070', '#5c7e96', '#a03e54'][i], w: 8, h: 5, life: 3.4, g: 520, b: .1 }); bit({ x, y: y - 6, vx: vx * .2, vy: -120, spr: name, w: 24, h: 16, life: 4, b: .2, snd: 'hit_wood' }); }
  else if (name === 'j_clock') { for (let i = 0; i < 5; i++) bit({ x, y: y - 6, vx: vx * .3 + rnd(-110, 110), vy: rnd(-230, -90), col: i % 2 ? '#e0b060' : '#a87430', w: 4, h: 3, life: 3, snd: i ? null : 'casing' }); bit({ x, y: y - 6, vx: vx * .35, vy: -150, spr: name, w: 20, h: 20, life: 4, b: .4, snd: 'hit_metal' }); }
  else if (name === 'j_pot') bit({ x, y: y - 6, vx: vx * .5, vy: -190, spr: name, w: 30, h: 13, life: 4, b: .5, snd: 'hit_metal' });
}
function watchSiege() {
  for (const c of G.covers || []) {
    let k = cov.get(c); if (!k) cov.set(c, k = { hp: c.hp, st: stage(c), sh: 0, s: 1 }); k.sh -= DT;
    if (c.hp < k.hp) {
      const d = P().x < c.x ? 1 : -1; k.sh = .22; k.s = d; k.hp = c.hp;
      for (const e of G.enemies) if (!e.dead && e.hold && Math.abs(e.x - c.x) < 64) eOf(e).flinch = .32;
      if (c.hp <= 0) {
        for (let i = 0; i < 3; i++) bit({ x: c.x + (i - 1) * 16, y: c.y - 14 - i * 9, vx: d * rnd(20, 130) + rnd(-40, 40), vy: rnd(-260, -120), spr: 'p_sack', w: 26, h: 9, life: 6, b: .12, va: rnd(-7, 7), snd: i ? null : 'hit_wood' });
        bit({ x: c.x, y: c.y - 46, vx: d * rnd(60, 140), vy: -300, spr: 'p_sheet', w: 32, h: 20, life: 7, b: .3, va: rnd(5, 9) * d, snd: 'hit_metal' });
        for (let i = 0; i < 12; i++) puff(c.x + rnd(-26, 26), c.y - rnd(2, 40), { vx: d * rnd(0, 60), vy: rnd(-30, -4), r: 4, gr: 18, life: rnd(.5, 1.1), col: '#a89878', al: .45 });
      } else { const st = stage(c); if (st > k.st) { k.st = st; k.sh = .4; snd('hit_metal', .1, c.x, c.y); if (st > 1) bit({ x: c.x - 8 * d, y: c.y - 40, vx: d * rnd(40, 90), vy: -140, spr: 'p_sack', w: 26, h: 9, life: 5, b: .1 }); for (let i = 0; i < 5; i++) puff(c.x + rnd(-16, 16), c.y - 34, { vx: rnd(-20, 20), r: 3, gr: 14, col: '#a89878' }); } }
    }
    if (c.hp > 0 && c.hp <= 7 && G.onView(c.x, c.y - 30, 20) && Math.random() < .05 + (7 - c.hp) * .03) bit({ x: c.x + (Math.random() < .5 ? 3 : -4) + rnd(-1, 1), y: c.y - (Math.random() < .5 ? 15 : 25), vx: rnd(-8, 8), vy: 10, col: Math.random() < .5 ? '#b4a89c' : '#8a8078', w: 2, h: 2, life: .8, g: 420, b: 0 });
  }
  for (const s of G.secrets || []) {
    let k = crk.get(s); if (!k) crk.set(s, k = { hp: s.hp, open: s.open, sh: 0 }); k.sh -= DT; const [fx, o] = faceOf(s);
    if (s.hp < k.hp && !s.open) { for (let j = Math.ceil(k.hp - s.hp); j > 0; j--) { const y = holeY(s, 7 - Math.max(0, s.hp) - j); bit({ x: fx + o * 7, y, vx: o * rnd(40, 120), vy: rnd(-90, 10), spr: 'p_stone' + (1 + Math.floor(rnd(2))), w: 14, h: 11, life: 6, b: .22, va: rnd(-8, 8), snd: 'hit_stone' }); } k.sh = .18; for (let i = 0; i < 5; i++) puff(fx + o * 4, s.y - rnd(10, s.h - 8), { vx: o * rnd(10, 50), vy: rnd(-14, 6), r: 2, gr: 13, col: '#a08c9c' }); k.hp = s.hp; }
    if (s.open && !k.open) {
      k.open = true;
      for (let i = 0; i < 10; i++) after(i * .035, () => bit({ x: s.x + rnd(4, s.w - 4), y: s.y - s.h + 10 + rnd(0, s.h - 30), vx: o * rnd(-20, 170), vy: rnd(-120, 30), spr: 'p_stone' + i % 3, w: [27, 20, 13][i % 3], h: [19, 15, 11][i % 3], life: rnd(5, 8), b: .18, va: rnd(-7, 7), snd: i % 3 ? null : 'hit_stone' }));
      for (let i = 0; i < 26; i++) after(rnd(0, .35), () => puff(s.x + rnd(0, s.w), s.y - rnd(0, s.h), { vx: o * rnd(-10, 90), vy: rnd(-26, 4), r: rnd(4, 8), gr: 22, life: rnd(.7, 1.6), col: i % 2 ? '#a08c9c' : '#c8b49c', al: .4 }));
    }
    if (s.open && s.t > .3 && s.t < 6 && Math.random() < .12) bit({ x: s.x + rnd(0, s.w), y: s.y - s.h + 2, vx: 0, vy: 10, col: '#8a7c90', w: 2, h: 2, life: 1.4, g: 300, b: 0 });
  }
  const live = new Set(G.foes); for (const [f, r] of rocks) if (!live.has(f)) { rocks.delete(f); if (r.name !== 'j_shell') smash(r.name, r.x, r.y, r.vx); }
  for (const f of G.foes) if (f.rock) {
    let r = rocks.get(f); if (!r) { const b = G.enemies.find(e => e.type === 'boss' && e.st === 'hang' && !e.dead && Math.abs(e.x + e.face * 60 - f.x) < 30); rocks.set(f, r = { t: 0, a: rnd(6), va: rnd(5, 9) * (Math.sign(f.vx) || 1), lift: b ? 92 : 0, name: f.junk === undefined ? (f.fallIn !== undefined ? 'j_stone' : 'j_shell') : f.r === 9 ? LOOT[f.junk] : 'j_stone' }); }
    if (!(f.fallIn > 0)) { r.t += DT; r.a += (f.back ? 2.4 : 1) * r.va * DT; } r.x = f.x; r.y = f.y; r.vx = f.vx;
    if (r.name === 'j_shell' && Math.random() < .5) puff(f.x, f.y, { vx: 0, vy: -6, r: 2, gr: 9, col: '#6a6670', al: .4 });
  }
}
const holeY = (s, j) => s.y - 16 - ((j * 3) % 7) * (s.h - 34) / 6;
const cover = guard('cover', c => {
  if (!has('cover0')) return false; const k = cov.get(c) || { sh: 0, s: 1 }, j = k.sh > 0 ? Math.round(Math.sin(k.sh * 70) * k.sh * 12) : 0;
  R(c.x - 28, c.y - 1, 56, 3, '#00000066'); spr('cover' + stage(c), c.x + j * k.s, c.y, false);
  if (c.flash > 0) { ctx.globalAlpha = .45; spr('cover' + stage(c), c.x + j * k.s, c.y, false, true); ctx.globalAlpha = 1; } return true;
});
/* pierres et butin en vol ; un liseré blanc dit : renvoie-la maintenant */
const rock = guard('rock', (f, ready) => {
  const r = rocks.get(f), n = r ? r.name : f.junk === undefined ? 'j_shell' : f.r === 9 ? LOOT[f.junk] : 'j_stone'; if (!has(n)) return false;
  const k = r && r.lift ? Math.max(0, 1 - r.t / .3) ** 2 * r.lift : 0, a = n === 'j_shell' ? Math.atan2(f.vy, f.vx) : r ? r.a : 0, x = f.x, y = f.y - k;
  if (f.back) { ctx.globalAlpha = .3; for (let i = 1; i < 4; i++) spr(n, x - f.vx * .012 * i, y - f.vy * .012 * i, false, true, a - i * .4); ctx.globalAlpha = 1; }
  if (ready) for (const [u, v] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) spr(n, x + u, y + v, false, true, a);
  spr(n, x, y, false, false, a); return true;
});
/* le Préfet au mur : rend le nom de l'image, déjà calée sur le mur */
const wall = guard('wall', e => {
  if (e.type !== 'boss' || !G.arena || !has('boss_hang0')) return false; const s = eOf(e), floor = G.arena.floor, up = floor - e.y;
  if (e.st !== 'stun') s.fell = 0;
  if (e.st === 'climb') return up > 1 ? 'boss_climb' + Math.floor(up / 17) % 4 : false;
  if (e.st === 'hang') {
    if (e.fling > 0) return e.fling > .19 ? 'boss_throw1' : 'boss_throw2'; const w = e.n < 4 ? e.s - (4.6 - e.n * .95) : 9;
    if (w < .36) return 'boss_throw0'; if (e.n >= 4 && e.s < .34) return 'boss_spring'; if (T - (s.jolt || -9) < .16) return 'boss_wallhit'; return 'boss_hang' + Math.floor(T * 3) % 2;
  }
  if (e.st === 'stun') { if (up > 2) { s.fell = 1e-3; return 'boss_fall' + Math.floor(T * 11) % 2; } if (s.fell) { s.fell += DT; if (s.fell < .55) return 'boss_down0'; if (s.fell < .85) return 'boss_down1'; } }
  return false;
});
function watchWall(e, s) {
  const up = G.arena ? G.arena.floor - e.y : 0, wx = e.x + (e.side || 1) * 80;
  if (e.st === 'hang') {
    if (s.wst !== 'hang') { for (let i = 0; i < 12; i++) puff(wx - e.side * rnd(2, 10), e.y - rnd(0, 170), { vx: -e.side * rnd(8, 46), vy: rnd(-10, 20), r: 3, gr: 15, col: '#8a7c90' }); for (let i = 0; i < 5; i++) bit({ x: wx - e.side * 6, y: e.y - rnd(20, 160), vx: -e.side * rnd(20, 90), vy: rnd(-60, 20), col: i % 2 ? '#6d5a70' : '#8a7c90', w: 5, h: 4, life: 4, snd: i ? null : 'hit_stone' }); for (const y of [152, 6]) decal({ k: 'claw', x: wx - e.side * 3, y: e.y - y, s: e.side, life: 30 }); }
    if (Math.random() < .1) bit({ x: wx - e.side * rnd(3, 9), y: e.y - (Math.random() < .5 ? 4 : 150), vx: -e.side * rnd(2, 14), vy: 10, col: '#8a7c90', w: 2, h: 2, life: 1.5, b: .1 });
    if (s.hurt > .11 && T - (s.jolt || -9) > .9) s.jolt = T;
  }
  if (e.st === 'stun' && up > 2 && s.wst === 'hang') { s.drop = true; for (const n of LOOT) bit({ x: e.x + e.face * rnd(10, 50), y: e.y - rnd(60, 130), vx: e.face * rnd(40, 160), vy: rnd(-280, -150), spr: n, w: 24, h: 18, life: 7, b: .3, va: rnd(-9, 9), snd: 'hit_metal' }); }
  if (s.drop && up < 1) { s.drop = false; for (let i = 0; i < 18; i++) puff(e.x + rnd(-90, 90), e.y - 1, { vx: rnd(-120, 120), vy: rnd(-34, -4), r: 5, gr: 24, life: rnd(.5, 1.1), col: '#8a7c70' }); for (let i = 0; i < 8; i++) bit({ x: e.x + rnd(-80, 80), y: e.y - 2, vx: rnd(-90, 90), vy: rnd(-230, -90), col: '#8a7c70', w: 4, h: 3, life: 2 }); }
  s.wst = e.st;
}
/* ce qui se dessine derrière tout le monde : restes, trous et rayons du mur fissuré */
function drawSiege() {
  for (const c of G.covers || []) if (c.hp <= 0 && has('cover_rest') && G.onView(c.x, c.y, 60)) spr('cover_rest', c.x, c.y + 1, false);
  for (const s of G.secrets || []) {
    if (!G.onView(s.x + s.w / 2, s.y - s.h / 2, 160)) continue; const [fx, o] = faceOf(s), k = 1 - Math.max(0, s.hp) / 7, q = crk.get(s) || { sh: 0 };
    if (s.open) {
      const cx = s.x + s.w / 2; if (has('rubble_open')) spr('rubble_open', cx + o * 14, s.y + 2, o < 0);
      if (!OBJ.mid('poutre_cassee', cx, s.y - s.h + 6, { sx: (s.w + 6) / 59 })) for (let i = 0; i < 4; i++) { const w = 8 + hash(i + s.id) * 10, x = s.x + 3 + i * (s.w - 14) / 3; R(x - 1, s.y - s.h - 1, w + 2, 5 + hash(i) * 7, '#0d0b14'); R(x, s.y - s.h - 1, w, 3 + hash(i) * 7, '#5a4a58'); }
      if (s.t < 1.6) { const g = 1 - s.t / 1.6; const b = ctx.createLinearGradient(fx, 0, fx + o * 190, 0); b.addColorStop(0, '#ffcf80'); b.addColorStop(1, '#ffcf8000'); ctx.globalAlpha = g * .42; ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(fx, s.y - s.h); ctx.lineTo(fx + o * 190, s.y - s.h - 26); ctx.lineTo(fx + o * 190, s.y); ctx.lineTo(fx, s.y); ctx.fill(); ctx.globalAlpha = 1; G.glowAt(G.BG.T.warm, cx, s.y - s.h / 2, g); }
      continue;
    }
    const j = q.sh > 0 ? Math.round(rnd(-1.6, 1.6)) : 0, n = Math.min(7, Math.round(7 - s.hp)), beat = .75 + Math.sin(T * 2.3 + s.id) * .25;
    for (let i = 0; i < n; i++) { const y = holeY(s, i), x = fx - o * (3 + hash(i + s.id * 9) * 9) - 6 + j; if (OBJ.mid('trou_mur', x + 6, y, { flip: i % 2 === 1 })) continue; R(x, y - 5, 13, 10, '#0d0b14'); R(x + 2, y - 3, 9, 6, '#7a4a24'); R(x + 4, y - 2, 5, 3, '#ffb860'); }
    ctx.fillStyle = '#ffcf80'; for (let i = 0; i < 2 + n; i++) { const y = i < 2 ? s.y - s.h * (.35 + i * .35) : holeY(s, i - 2), l = 34 + k * 46 + hash(i) * 20, a = (hash(i * 5 + s.id) - .5) * 22 + Math.sin(T * .7 + i) * 3; ctx.globalAlpha = (.05 + k * .08) * beat; ctx.beginPath(); ctx.moveTo(fx, y - 2); ctx.lineTo(fx + o * l, y + a - 9); ctx.lineTo(fx + o * l, y + a + 9); ctx.lineTo(fx, y + 2); ctx.fill(); } ctx.globalAlpha = 1;
  }
}
/* le bagage dans sa main, juste avant qu'il parte */
function drawHeld() {
  for (const e of G.enemies) if (e.type === 'boss' && e.st === 'hang' && !e.dead && !(e.fling > 0) && e.n < 4) { const w = e.s - (4.6 - e.n * .95); if (w < .36 && has('j_case')) { const n = (e.n + 1) % 2 ? 1 : 2; for (let i = 0; i < n; i++) spr(LOOT[(e.n + 1 + i) % 3], e.x - e.face * (8 + i * 16), e.y - 214 - i * 8, e.face > 0, false, Math.sin(T * 22) * .12); } }
}

/* ---------- habitants, captifs, cage ---------- */
function person(id, x, y, o) { const f = o.run ? id + '_r' + Math.floor(T * 13) % 6 : o.talk ? id + '_t' + [0, 1, 0, 2][Math.floor(T * 5) % 4] : o.wave ? id + '_t' + Math.floor(T * 6) % 2 : null; if (f && has(f)) { spr(f, x, y, o.flip); return true; } if (!has(id + '_i0')) return false; const k = (T + o.seed) % 6.2, g = o.busy ? k % 3 < 2.2 : k > 4.8; spr(id + '_i' + (g ? 2 + Math.floor(T * (o.busy ? 6 : 3.5)) % 2 : Math.floor(T * 1.3 + o.seed) % 2), x, y, o.flip); return true; }
const npc = guard('npc', n => {
  if (n.said && !obs.said.has(n)) { obs.said.add(n); n_talk.set(n, T); } const p = P(), t = T - (n_talk.get(n) ?? -9), near = Math.abs(p.x - n.x) < 200;
  if (M && n.said && M.npc(n, t)) return true;
  return person(n.spr, n.x, n.y, { talk: t < 1.9, wave: n.spr === 'margot' && t > 1.9 && p.x > n.x + 60 && p.x < n.x + 520 && Math.floor(T * .7) % 2 === 0, flip: near ? p.x < n.x : n.x % 48 > 24, seed: n.x % 7, busy: n.spr === 'achard' });
}), n_talk = new WeakMap();
const captive = guard('captive', c => {
  if (!has(c.spr + '_i0')) return false; const t = c.freed ? c.t : 0, x = c.x - (c.freed ? Math.max(0, t - .7) * 130 : 0); if (!G.onView(x, c.y - 40, 60) || (c.freed && t > 2.2)) return true;
  if (c.freed) { if (t < .7) spr(c.spr + '_t' + Math.floor(T * 7) % 2, x, c.y - Math.abs(Math.sin(t * 9)) * 4); else { spr(c.spr + '_r' + Math.floor(T * 14) % 6, x, c.y, true); if (Math.random() < .2) puff(x + 8, c.y - 1, { vx: 20 }); } return true; }
  const pull = Math.sin(T * 2.1 + c.x) > .55, j = pull ? Math.round(Math.sin(T * 34)) : 0; spr(c.spr + '_i' + (pull ? 2 + Math.floor(T * 9) % 2 : Math.floor(T * 1.4) % 2), x + j, c.y);
  for (const h of [40, 29, 18]) { const w = pull ? 29 + Math.floor(T * 12) % 2 : 27; if (OBJ.along('n5_corde_h', [[x - w / 2 + j, c.y - h + 2], [x + w / 2 + j, c.y - h + 2]], { e: 7 })) continue; R(x - w / 2 + j, c.y - h, w, 4, '#0d0b14'); R(x - w / 2 + 1 + j, c.y - h + 1, w - 2, 2, '#c9a860'); for (let i = 0; i < 5; i++) R(x - w / 2 + 3 + i * 8 + j, c.y - h + 1, 2, 2, '#8a7040'); }
  R(x + 12 + j, c.y - 28, 2, 7 + Math.sin(T * 5) * 2, '#c9a860'); const b = Math.abs(Math.sin(T * 4)) * 5; G.text('!', x, c.y - 103 - b, 16, '#ffd860', 'center'); return true;
});
const cage = guard('cage', () => {
  const c = G.cage, x = c.x, y = c.y; if (!has('colas_i0')) return false; if (!G.onView(x, y - 50, 90)) return true; const barreaux = OBJ.has('cage_ferme'); if (barreaux && c.open) OBJ.put('cage_ouverte', x + 8, y + 2, { s: 1.25 }); if (has('glass0')) spr('glass0', x + 18, y - 12);          // Milo n'a pas bu
  if (!c.open || c.t < 5) { const fr = c.open ? Math.max(0, c.t - 1.6) * 96 : 0; if (c.open && c.t > 1.6) spr('colas_r' + Math.floor(T * 13) % 6, x + fr, y, false); else person('colas', x, y, { talk: c.open && c.t > .3, flip: P().x < x, seed: 2, busy: true }); }
  const j = c.flash > 0 ? Math.round(rnd(-2, 2)) : 0, col = c.flash > 0 ? '#ffffff' : '#7a7e8c'; if (barreaux) { if (!c.open) { OBJ.put('cage_ferme', x + j, y + 2, { sx: 1.15, sy: 1.15, lit: c.flash > 0 }); G.text('!', x, y - 110 - Math.abs(Math.sin(T * 4)) * 5, 16, '#ffd860', 'center'); } return true; } R(x - 30, y - 98, 60, 6, '#4a4e5a'); R(x - 30, y - 98, 60, 1, '#8b909c'); R(x - 30, y - 4, 60, 4, '#4a4e5a'); R(x - 30, y - 94, 3, 90, '#5a5e6a'); R(x + 28, y - 94, 3, 90, '#5a5e6a');
  if (c.open) { const k = Math.min(1, c.t * 2.2), w = 58 * Math.cos(back(k) * 1.95); for (let i = 0; i < 6; i++) R(x + 28 - w * (i / 5), y - 94 + Math.abs(w) * 0, 3, 90, '#6a6e7c'); R(Math.min(x + 28, x + 28 - w), y - 92, Math.abs(w) + 3, 3, '#4a4e5a'); R(Math.min(x + 28, x + 28 - w), y - 10, Math.abs(w) + 3, 3, '#4a4e5a'); return true; }
  for (let i = -28; i <= 28; i += 11) { R(x + i - 1 + j, y - 94, 3, 90, col); R(x + i + 2 + j, y - 94, 1, 90, '#20222a'); } const s = c.flash > 0 ? rnd(-3, 3) : Math.sin(T * 1.4); R(x - 36 + s, y - 52, 12, 12, '#d8b040'); R(x - 36 + s, y - 52, 12, 2, '#fff0a8'); R(x - 33 + s * .5, y - 58, 6, 6, '#8b909c'); R(x - 31 + s, y - 47, 2, 4, '#3a2a10');
  G.text('!', x, y - 106 - Math.abs(Math.sin(T * 4)) * 5, 16, '#ffd860', 'center'); return true;
});

/* ---------- objets ---------- */
const pickup = guard('pickup', p => {
  const f = 'it_' + p.kind; if (!has(f)) return false; if (!G.onView(p.x, p.y, 40)) return true; const s = hitT.get(p) || { t: 0, vy: 0, land: 9 }; hitT.set(p, s); s.t += DT; s.land += DT; if (s.vy > 120 && p.vy === 0) { s.land = 0; for (let i = 0; i < 5; i++) puff(p.x + rnd(-8, 8), p.y + 10, { vx: rnd(-40, 40), vy: rnd(-10, 0) }); } s.vy = p.vy;
  const y = p.y - 3 + (p.vy === 0 ? Math.sin(T * 3.4 + p.x) * 3 : 0), pop = Math.min(1, s.t * 5), sq = s.land < .16 ? Math.sin(s.land / .16 * Math.PI) * .28 : 0;
  ctx.globalAlpha = .16; for (let i = 0; i < 4; i++) R(p.x - 11 + i * 2, p.y - 34 + i * 6, 22 - i * 4, 44 - i * 6, p.kind === 'heart' ? '#ff9a8a' : '#ffe08a'); ctx.globalAlpha = 1; G.glowAt(G.BG.T.warm, p.x, y, .4 + Math.sin(T * 3) * .08); R(p.x - 9, p.y + 9, 18, 2, '#00000066');
  ctx.save(); ctx.translate(Math.round(p.x), Math.round(y)); ctx.scale(back(pop) * (1 + sq), back(pop) * (1 - sq)); const a = ATLAS[f]; ctx.drawImage(G.atlas, a[0], a[1], a[2], a[3], -a[4], -a[5], a[2], a[3]);
  const g = (T * .8 + p.x * .01) % 1.6; if (g < .35) { const gx = -a[4] + g / .35 * a[2]; R(gx, -a[5] + 2, 2, a[3] - 4, '#ffffffaa'); } ctx.restore();
  const k = (T * 1.4 + hash(p.x)) % 1; R(p.x - 12 + hash(Math.floor(T * 1.4 + hash(p.x)) + p.x) * 24, y - 10 + k * 4, k < .5 ? 2 : 1, k < .5 ? 2 : 1, '#fffbe0'); return true;
});
const page = guard('page', p => {
  if (p.got || !has('it_page')) return !!p.got; if (!G.onView(p.x, p.y, 40)) return true; const x = p.x, y = p.y + Math.sin(T * 2.3 + p.id) * 4, B = G.BG.T, a = ATLAS.it_page, u = Math.cos(T * 1.7 + p.id), w = Math.max(.18, Math.abs(u));
  for (let i = 0; i < 6; i++) { const q = i * 1.047 + T * .35; ctx.globalAlpha = .13; ctx.fillStyle = '#fff0b8'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(q) * 34, y + Math.sin(q) * 34); ctx.lineTo(x + Math.cos(q + .3) * 34, y + Math.sin(q + .3) * 34); ctx.fill(); } ctx.globalAlpha = 1; G.glowAt(B.warm, x, y, .5 + Math.sin(T * 3) * .1);
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(Math.sin(T * 1.3 + p.id) * .12); ctx.scale(u < 0 ? -w : w, 1); ctx.drawImage(G.atlas, a[0], a[1], a[2], a[3], -a[4], -a[5], a[2], a[3]); if (u < 0) { ctx.fillStyle = '#d8ccaacc'; ctx.fillRect(-a[4] + 2, -a[5] + 2, a[2] - 4, a[3] - 4); } ctx.restore();
  for (let i = 0; i < 3; i++) { const k = (T * .6 + i / 3 + p.id * .2) % 1; ctx.globalAlpha = 1 - k; R(x + Math.sin(i * 9 + T) * 14, y + 12 - k * 34, 2, 2, '#fffbe0'); } ctx.globalAlpha = 1; return true;
});
const crate = guard('crate', c => {
  const s = crateMax.get(c); if (!s) return false; const j = s.t < .18 ? Math.sin(s.t * 70) * 2.5 * (1 - s.t / .18) : 0; ctx.save(); ctx.translate(Math.round(j), 0); if (s.t < .14) { ctx.translate(c.x, c.y); ctx.scale(1.05, .95); ctx.translate(-c.x, -c.y); } G.crateShape(c.x, c.y, c.flash);
  const k = 1 - c.hp / s.max, D = '#1a0f08'; if (k > .2 && !(c.flash > 0)) { R(c.x - 6, c.y - 27, 2, 9, D); R(c.x - 5, c.y - 19, 6, 2, D); R(c.x, c.y - 18, 2, 6, D); } if (k > .55 && !(c.flash > 0)) { R(c.x + 5, c.y - 25, 7, 3, D); R(c.x + 7, c.y - 22, 2, 9, D); R(c.x - 11, c.y - 12, 9, 6, D); R(c.x - 9, c.y - 10, 4, 3, '#ffd860'); }
  const g = (T * .5 + c.x * .013) % 3; if (g < .3) { const u = g / .3; ctx.globalAlpha = .4; R(c.x - 14 + u * 24, c.y - 29, 4, 26, '#fff0c8'); ctx.globalAlpha = 1; } ctx.restore(); return true;
});
const barrel = guard('barrel', d => { if (!(d.fuse > 0)) { if (Math.random() < .004) bit({ x: d.x + rnd(-6, 6), y: d.y - 4, vy: 10, col: '#c8a040', w: 1, h: 2, life: .5, drop: true }); return false; } ctx.save(); ctx.translate(d.x + rnd(-2, 2), d.y); ctx.scale(1 + (.14 - Math.min(.14, d.fuse)), 1 + (.14 - Math.min(.14, d.fuse)) * 1.5); ctx.translate(-d.x, -d.y); G.barrelShape(d); ctx.restore(); G.glowAt(G.BG.T.fire, d.x, d.y - 20, .8); return true; });
const dip = guard('dip', p => { const d = dips.get(p); if (!d) return 0; d.t += DT; if (d.t > .5) { dips.delete(p); return 0; } return Math.round(Math.sin(d.t * 18) * d.p * (1 - d.t / .5)); });
const lever = guard('lever', l => { if (!l.on) return -.8 + (Math.abs(P().x - l.x) < 90 ? Math.sin(T * 7) * .05 : 0); const k = Math.min(1, Math.max(0, l.t - .1) / .34); return -.8 + 1.6 * (l.t > .6 ? 1 : back(k)); });

/* ---------- interface ---------- */
const barLag = new WeakMap();
const bar = guard('bar', (e, x, y, w) => { let s = barLag.get(e); if (!s) barLag.set(e, s = { v: e.hp, hp: e.hp, t: 0, in: 0 }); if (e.hp < s.hp) { s.hp = e.hp; s.t = .35; } s.t -= DT; if (s.t < 0) s.v += (e.hp - s.v) * .12; R(x, y, w * clamp(s.v / e.k.hp, 0, 1), 6, s.t > .28 ? '#ffffff' : '#ffd8a0'); return true; });
let ban = null;
const banner = guard('banner', (b, Wu, y) => { if (!ban || ban.b !== b) ban = { b, t: 0 }; ban.t += DT; const n = Math.ceil(ban.t * 26), s = b.text, w = Math.min(1, ban.t * 3), out = Math.min(1, b.t * 2.2); ctx.globalAlpha = out; const half = ease(w) * Math.min(170, 24 + s.length * 7); if (!OBJ.nine('ui_bandeau', Wu / 2 - half - 12, y - 22, half * 2 + 24, 32, 8)) { R(Wu / 2 - half, y + 6, half * 2, 1, '#ffd860'); R(Wu / 2 - half, y - 19, half * 2, 1, '#ffd86088'); } G.text(s.slice(0, n), Wu / 2, y - (n < s.length ? 1 : 0), 16, '#f4f1e6', 'center'); if (n < s.length && Math.floor(T * 20) % 2) G.text('_', Wu / 2 + 4 + n * 6, y, 16, '#ffd860'); ctx.globalAlpha = 1; return true; });
const typed = new Map();
const type = guard('type', s => { let q = typed.get(s); if (!q || T - q.last > .6) { if (typed.size > 40) typed.clear(); typed.set(s, q = { t0: T, last: T }); } q.last = T; const n = 2 + Math.floor((T - q.t0) * 48); return n >= s.length ? s : s.slice(0, n); });
const hudDraw = guard('hud', (k, sa) => {
  const p = P(), Wu = G.W / k, Hu = G.H / k; ctx.save(); ctx.scale(k, k);
  if (0) for (const l of hud.lost) { const x = 8 + sa + l.i * 13, u = l.t / .55; if (l.t < .1) R(x - 1, 7, 12, 11, '#ffffff'); ctx.globalAlpha = 1 - u; R(x - 6 * u, 8 + 22 * u * u, 5, 6, '#e2443c'); R(x + 6 + 6 * u, 8 + 20 * u * u, 5, 6, '#a82028'); ctx.globalAlpha = 1; }
  const glow = (v, m, x, y, w, h) => { if (v <= 0) return; const u = v / m; ctx.globalAlpha = u * .7; R(x - 2 - (1 - u) * 5, y - 2 - (1 - u) * 5, w + 4 + (1 - u) * 10, 1, '#fffbe0'); R(x - 2 - (1 - u) * 5, y + h + 1 + (1 - u) * 5, w + 4 + (1 - u) * 10, 1, '#fffbe0'); ctx.globalAlpha = u * .35; R(x, y, w, h, '#fff6c0'); ctx.globalAlpha = 1; };
  OBJ.has('ui_pv') ? glow(hud.heart, .5, 17 + sa, 8, 132, 8) : glow(hud.heart, .5, 8 + sa, 7, 104, 12); glow(hud.gun, .5, 7 + sa, 22, 78, 20); glow(hud.clip, .3, 7 + sa, 33, 60, 9); glow(hud.bomb, .5, 7 + sa, 45, 72, 10);
  for (const f of flys) { const u = clamp(f.t / .5, 0, 1), q = u * u, x0 = (f.x - G.camX) / k, y0 = (f.y - G.camY) / k, tx = f.k === 'page' ? Wu / 2 : sa + (f.k === 'heart' ? 60 : 30), ty = f.k === 'page' ? 76 : f.k === 'heart' ? 12 : f.k === 'grenades' ? 50 : f.k === 'filter' ? 66 : 32, x = lerp(x0, tx, q), y = lerp(y0, ty, q) - Math.sin(u * 3.14) * 46, a = ATLAS['it_' + f.k]; if (!a) continue; const s = (1.25 - u * .75) / k; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.drawImage(G.atlas, a[0], a[1], a[2], a[3], -a[4], -a[5], a[2], a[3]); ctx.restore(); }
  ctx.restore();
  if (p.hp > 0 && p.hp <= 20 && !G.scene) { const b = (T * 1.25) % 1, u = Math.max(0, 1 - b * 5) + Math.max(0, 1 - Math.abs(b - .28) * 9) * .7; ctx.globalAlpha = .1 + u * .2; for (let i = 0; i < 4; i++) { const w = 5 + i * 5; R(0, 0, G.W, w, '#c01820'); R(0, G.H - w, G.W, w, '#c01820'); R(0, 0, w, G.H, '#c01820'); R(G.W - w, 0, w, G.H, '#c01820'); } ctx.globalAlpha = 1; }
  if (iris > 0) { const u = (1 - iris / .55) ** 1.8, r = Math.round(u * Math.hypot(G.W, G.H) / 12) * 12; ctx.fillStyle = '#0b0910'; ctx.beginPath(); ctx.rect(0, 0, G.W, G.H); ctx.moveTo(clamp(p.x - G.camX, 0, G.W) + Math.max(1, r), clamp(p.y - 40 - G.camY, 0, G.H)); ctx.arc(clamp(p.x - G.camX, 0, G.W), clamp(p.y - 40 - G.camY, 0, G.H), Math.max(1, r), 0, 6.2832, true); ctx.fill(); }
  return true;
});

/* ---------- le temps ---------- */
function moveBits() {
  for (const b of bits) { b.life -= DT; if (b.rest) continue; b.vy = Math.min(b.vy + b.g * DT, 640); const nx = b.x + b.vx * DT, ny = b.y + b.vy * DT; if (G.solidAt(nx, b.y - 1)) { b.vx *= -.35; } else b.x = nx;
    const w = b.vy > 60 && !b.drop ? wet(b.x, ny) : null; if (w !== null) { ring(b.x, w, .5); b.life = 0; continue; }
    if (b.vy > 0 && (G.solidAt(b.x, ny) || (b.spr && G.footing(b.x, ny)))) { if (b.drop) { b.life = 0; if (b.drop === 'blood') decal({ k: 'blood', x: Math.round(b.x), y: Math.floor((ny + 1) / TS) * TS, w: rnd(2, 6), life: 6 }); continue; } if (G.solidAt(b.x, ny)) b.y = Math.floor(ny / TS) * TS; if (b.snd && b.vy > 60) { snd(b.snd, .05, b.x, b.y); if (b.vy < 200) b.snd = null; } b.vy *= -b.b; b.vx *= .6; b.va *= .5; if (Math.abs(b.vy) < 45) { b.rest = true; b.vy = 0; if (b.spr) { const q = b.spr === 'p_helm' ? 2 * Math.PI : Math.PI; b.a = Math.round(b.a / q) * q + (b.cy ? Math.PI / 2 : 0); } } }
    else if (b.vy < 0 && G.solidAt(b.x, ny)) b.vy = 0; else b.y = ny; b.a += b.va * DT; }
  bits = bits.filter(b => b.life > 0 && b.y < G.LH);
}
const tick = guard('tick', () => {
  if (G.state === 'title') return; T += DT;
  if (obs.P !== P()) reset(); iris = Math.max(0, iris - DT); hud.heart -= DT; hud.gun -= DT; hud.bomb -= DT; hud.clip -= DT;
  if (G.state === 'play') { watchHero(); watchWorld(); watchFoes(); watchSiege(); ambience(); }
  for (const l of late) l.t -= DT; const due = late.filter(l => l.t <= 0); late = late.filter(l => l.t > 0); for (const l of due) l.f();
  moveBits(); moveBodies();
  for (const p of puffs) { p.life -= DT; p.x += p.vx * DT; p.y += p.vy * DT; p.vx *= .96; p.vy *= .97; } puffs = puffs.filter(p => p.life > 0);
  for (const s of sparks) { s.life -= DT; s.vy += 500 * DT; s.x += s.vx * DT; s.y += s.vy * DT; if (G.solidAt(s.x, s.y)) { s.vy *= -.4; s.y -= 2; } } sparks = sparks.filter(s => s.life > 0);
  if (L2) L2.tick(); if (M) M.tick();
  for (const d of decals) d.life -= DT; decals = decals.filter(d => d.life > 0); for (const r of rings) r.t += DT; rings = rings.filter(r => r.t < .8);
  for (const f of flys) { f.t += DT; if (f.t >= .5) { if (f.k === 'heart') hud.heart = .5; else if (f.k === 'grenades') hud.bomb = .5; else if (f.k !== 'page') hud.gun = .5; } } flys = flys.filter(f => f.t < .5);
  for (const l of hud.lost) l.t += DT; hud.lost = hud.lost.filter(l => l.t < .55);
  return true;
});
/* si le téléphone peine, on allège les petites choses plutôt que le jeu */
let lastF = 0; function pace(now) { requestAnimationFrame(pace); const d = now - lastF; lastF = now; if (d > 0 && d < 200) { slow += ((d > 24 ? 1 : 0) - slow) * .02; quality = slow > .5 ? .4 : slow > .2 ? .7 : 1; } }

/* ---------- menus ---------- */
function menus() {
  const $ = id => document.getElementById(id);
  for (const b of document.querySelectorAll('.screen button:not([data-level])')) { b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') SND.play('ui_move'); }); if (!b.closest('#title')) b.addEventListener('click', () => SND.play('ui_ok')); }
  const win = $('win'), st = $('winstats');
  let run = 0;
  const roll = () => {                                    // chaque ligne arrive, ses chiffres tournent puis se fixent
    if (calm || !st) return; const id = ++run, t0 = performance.now(), els = (st.children.length ? [...st.children] : [st]).map((el, i) => ({ el, end: el.textContent, at: 250 + Math.floor(i / 2) * 170, done: false }));
    const f = now => {
      if (id !== run) { for (const q of els) if (!q.done && q.el.isConnected) q.el.textContent = q.end; return; }
      let left = false;
      for (const q of els) { if (q.done) continue; const k = (now - t0 - q.at) / 380; q.el.style.opacity = k < 0 ? 0 : 1; if (k >= 1) { q.done = true; q.el.textContent = q.end; if (/\d/.test(q.end)) SND.play('ui_count'); } else { left = true; if (k >= 0) q.el.textContent = q.end.replace(/\d/g, () => Math.floor(Math.random() * 10)); } }
      if (left) requestAnimationFrame(f);
    }; requestAnimationFrame(f);
  };
  new MutationObserver(l => { for (const m of l) { if (m.target.hidden) { if (m.target === win) run++; continue; } if (m.target === win) roll();} }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
}
function bind(g) { G = g; ctx = g.ctx; R = g.R; spr = g.sprite; for (const l of [L2, M]) if (l) l.bind(g, { bit, puff, spark, decal, ring, splash, snd, after }); reset(); menus(); requestAnimationFrame(pace); }
return { bind, tick, mid, front, hud: hudDraw, legs, torso, hero, enemy, glegs, gtorso, frame, npc, captive, cage, pickup, page, cover, rock, wall, crate, barrel, dip, lever, lamp, bar, banner, type, errors, get count() { return { bits: bits.length, puffs: puffs.length, sparks: sparks.length, bodies: bodies.length, decals: decals.length, quality }; }, set quality(q) { quality = q; } };
})();
