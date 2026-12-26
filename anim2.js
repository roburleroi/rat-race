/* Sous Paris : couche d'animation du niveau 2. Comme anim.js, elle regarde le jeu et dessine ; elle ne change jamais une règle.
   vue2.js lui demande quelle image montrer (eel, bite, colas, folk, diver...). Si une fonction échoue ou si l'image manque,
   elle rend null et l'ancien dessin reprend. Les petites matières (gouttes, fumée, sons) viennent d'anim.js, dans K. */
'use strict';
const ANIM2 = (() => {
let G = null, K = null, ctx, R, spr, T = 0;
const DT = 1 / 60, TS = 24, errors = {}, on = () => G && LEVEL.n === 2 && G.N2 && G.N2.s.raft;
const guard = (n, f) => (...a) => { if (!on()) return null; try { return f(...a); } catch (e) { if (!errors[n]) { errors[n] = String(e && e.stack || e); console.warn('ANIM2.' + n, e); } return null; } };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), has = n => !!ATLAS[n], pick = (...n) => n.find(has) || null;
const FOAM = '#d8f0f4', SEA = '#7ac0cc', DEEP = '#3f8494';
let crowns = [], foam = [], drift = [], corpses = [], broken = new Map(), seen = new WeakSet(), mem = new WeakMap(), hero = {}, st = {};
const m = o => { let s = mem.get(o); if (!s) mem.set(o, s = { t: 0, st: null }); return s; };
function reset() { crowns = []; foam = []; drift = []; corpses = []; broken = new Map(); seen = new WeakSet(); mem = new WeakMap(); hero = { wet: 0, vy: 0, ground: true }; st = { lamp: G.N2.s.skiff ? G.N2.s.skiff.lamp : 0, haul: 0, run: G.N2.s.raft }; }

/* ---------- l'eau ---------- */
/* une gerbe : des doigts d'eau qui montent, se séparent en gouttes et retombent */
function crown(x, y, p = 60, w = 40, dir = 0) {
  if (!G.onView(x, y, 160)) return; const n = Math.max(3, Math.round(w / 8));
  crowns.push({ x, y, p, w, t: 0, len: .34 + p / 260, f: Array.from({ length: n * 2 + 1 }, (_, i) => { const u = (i - n) / n; return { u, h: (1 - Math.abs(u) ** 1.6 * .7) * rnd(.6, 1.1), l: u * .55 + dir * .5 + rnd(-.1, .1), w: rnd(3, 6) * (1 + p / 90) }; }) });
  if (crowns.length > 14) crowns.shift();
  for (let i = 0; i < p / 7; i++) K.bit({ x: x + rnd(-w, w) * .8, y: y - 4, vx: rnd(-1, 1) * (40 + w) + dir * 60, vy: -Math.sqrt(p) * rnd(16, 34), col: i % 3 ? '#8ac4cc' : FOAM, w: i % 4 ? 2 : 3, h: 2, g: 760, life: 1.2, drop: true });
  for (const s of [-1, 1]) foamAt(x + s * w * .7, y, w * .8, s * 34, .9);
}
function foamAt(x, y, w, vx = 0, life = .8) { if (foam.length > 70) foam.shift(); foam.push({ x, y, w, vx, life, max: life }); }
function bubbles(x, y, n = 3, spread = 20) { for (let i = 0; i < n; i++) if (G.parts.length < 400) drift.push({ k: 'bub', x: x + rnd(-spread, spread), y: y + rnd(-8, 8), vy: -rnd(26, 60), ph: rnd(6), life: rnd(.8, 1.8), r: rnd() < .3 ? 3 : 2 }); }
function drawCrowns() {
  for (const c of crowns) { const k = c.t / c.len, up = Math.sin(Math.min(1, k * 1.05) * Math.PI); ctx.globalAlpha = k > .7 ? (1 - k) / .3 : 1;
    if (OBJ.n('gerbe')) { const [w0, h0] = OBJ.size('gerbe_0'), n = Math.max(1, Math.round(c.w / 46)), h = Math.max(.7, Math.min(1.5, c.p * 1.1 / h0)); for (let i = 0; i < n; i++) OBJ.put(OBJ.step('gerbe', k), c.x + (i - (n - 1) / 2) * c.w * 1.5 / n, c.y + 3, { sx: Math.max(.7, Math.min(1.5, c.w * 2.1 / n / w0)) * (i % 2 ? -1 : 1), sy: h * (i === (n - 1) / 2 ? 1 : .85), a: .88 }); continue; }
    for (const f of c.f) { const h = c.p * f.h * up, x = c.x + f.u * c.w * (.7 + k * .5); if (h < 2) continue;
      for (let s = 0; s < h; s += 6) { const q = s / h, w = Math.max(2, f.w * (1 - q * .55)); R(x + f.l * s - w / 2, c.y - s - 6, w, 7, q > .72 ? FOAM : q > .35 ? '#8ac4cc' : '#4a93a2'); }
      R(x + f.l * h - 2, c.y - h - 7, 4, 4, '#f4ffff'); if (k > .4) R(x + f.l * h * 1.25 - 1, c.y - h * 1.22, 2, 3, FOAM); }
    R(c.x - c.w * (.8 + k * .5), c.y - 2, c.w * (1.6 + k), 3, FOAM); } ctx.globalAlpha = 1;
}
/* l'écume le long d'une coque ou d'un corps qui sort de l'eau */
function hull(x0, x1, y, seed, a = 1) { ctx.globalAlpha = a; for (let x = x0, i = 0; x < x1; i++) { const w = 4 + (i * 7 + seed) % 9, o = Math.sin(T * 3.4 + i * 1.3 + seed) * 1.6; R(x, y + o, Math.min(w, x1 - x), 2, i % 3 ? FOAM : SEA); if (i % 4 === 0) R(x + 2, y + 4 + o, w - 2, 1, DEEP); x += w + 3 + (i * 5 + seed) % 6; } ctx.globalAlpha = 1; }
const drip = (x, y, vx = 0) => K.bit({ x, y, vx: vx + rnd(-8, 8), vy: rnd(0, 30), col: rnd() < .3 ? FOAM : '#8ac4cc', w: 2, h: 3, g: 640, life: 1.4, drop: true });

/* ---------- le silure ---------- */
const EYE = { eel_up0: [-9, -44], eel_up1: [-11, -85], eel_up2: [-14, -120], eel_up3: [-8, -121], eel_dz0: [-35, -113], eel_dz1: [-45, -102], eel_slam: [47, -71], eel_grab0: [29, -52], eel_grab1: [27, -54], ...RIG.eye };
const water = () => LEVEL.raft.row * TS + 2;
/* l'image du boss : nom, retourné ou non, décalage */
const eel = guard('eel', e => {
  const r = G.N2.s.raft, left = e.x > r.x, dir = left ? -1 : 1; let n, dx = 0, dy = 0;
  if (e.st === 'grab') { n = 'eel_grab' + Math.floor(T * (e.soft ? 9 : 5)) % 2; dx = -dir * 30 + Math.sin(T * 23) * (e.soft ? 2 : 1); }
  else if (e.st === 'dazzle' || e.st === 'lit') { n = 'eel_dz' + Math.floor(T * (e.st === 'lit' ? 7 : 3.4)) % 2; dy = Math.sin(T * 5) * 2; }
  else if (e.st === 'lunge') { const t = 1.5 - e.s; n = t < .05 ? 'eel_up0' : t < .1 ? 'eel_up1' : t < .16 ? 'eel_up2' : t < .5 ? 'eel_slam' : e.s > .26 ? (Math.floor(T * 5) % 2 ? 'eel_up2' : 'eel_up3') : e.s > .13 ? 'eel_up1' : 'eel_up0'; if (n === 'eel_slam') dx = dir * 26; dy = t < .16 ? (1 - t / .16) * 14 : e.s < .26 ? (1 - e.s / .26) * 26 : 0; }
  if (!n || !has(n)) return null; const q = m(e); q.name = n; q.dx = dx; q.dy = dy; q.left = left; return { n, flip: left, dx, dy: Math.round(dy) };
});
const eye = guard('eye', b => { const q = m(b), o = EYE[q.name]; return o && { x: b.x + q.dx + (q.left ? -1 : 1) * o[0], y: water() + q.dy + o[1] }; });
/* la gueule qui happe par dessous (jardin, matelas) : elle se tourne vers Vincent au départ et garde ce côté */
const bite = guard('bite', o => { const q = m(o); if (q.side === undefined || q.bt !== o.st) { q.side = G.P.x < o.tx; q.bt = o.st; } const t = .6 - o.t, n = t < .06 ? 'eel_up0' : t < .12 ? 'eel_up1' : t < .38 ? (t < .26 ? 'eel_up2' : 'eel_up3') : t < .48 ? 'eel_up1' : 'eel_up0'; return has(n) ? { n, flip: q.side, dy: t < .12 ? 10 - t * 80 : t > .48 ? (t - .48) * 200 : 0 } : null; });
const rise = guard('rise', k => { const n = k > .95 ? (Math.floor(T * 4) % 2 ? 'eel_up2' : 'eel_up3') : k > .7 ? 'eel_up2' : k > .35 ? 'eel_up1' : 'eel_up0'; return has(n) ? n : null; });
function watchEels() {
  const S = G.N2.s, b = S.big, r = S.raft, y = water();
  if (b && !b.gone) {
    const q = m(b); q.t += DT;
    if (b.st !== q.st) { const was = q.st; q.st = b.st; q.t = 0; const up = ['lunge', 'lit', 'dazzle', 'grab'];
      if (up.includes(b.st) && !up.includes(was)) crown(b.x, y, b.st === 'grab' ? 96 : 84, 62); if (up.includes(was) && !up.includes(b.st)) { crown(b.x, y, b.st === 'gone' ? 130 : 58, b.st === 'gone' ? 84 : 54); bubbles(b.x, y + 40, 14, 46); } }
    const dir = b.x > r.x ? -1 : 1;
    if (b.st === 'lunge') { const t = 1.5 - b.s; if (t > .2 && !q.slam) { q.slam = true; crown(b.x + dir * 40, y - 4, 46, 44, dir); for (let i = 0; i < 12; i++) drip(r.x - dir * rnd(10, 100), r.y - rnd(20, 90), dir * 50); hero.wet = 2.4; } } else q.slam = false;
    if (['lunge', 'lit', 'dazzle', 'grab'].includes(b.st) && Math.random() < .7) { const o = EYE[q.name] || [0, -80]; drip(b.x + (b.x > r.x ? -1 : 1) * rnd(-36, 56), y + o[1] * rnd(.35, .9)); }
    if (b.st === 'pass') { if (Math.random() < .3) bubbles(b.x - Math.sign(b.x - (q.x || b.x)) * 60, y + 74, 1, 30); if (Math.abs(b.x - (q.x || b.x)) > .6 && Math.random() < .35) foamAt(b.x + rnd(-14, 14), y - 1, 24, 0, .5); }
    if (b.st === 'barbs' && Math.random() < .2) bubbles(b.x, y + 34, 2, 26);
    if (b.st === 'lit' && Math.random() < .25) bubbles(b.x + rnd(-40, 40), y + rnd(20, 70), 1, 10);
    q.x = b.x;
  }
  const c = G.scene; if (c && c.id === 'silure') { if (c.t > 3.25 && st.rise !== c) { st.rise = c; crown(r.x - 168, y, 96, 66); } if (c.t > 3.3 && Math.random() < .6) drip(r.x - 168 + rnd(-34, 50), y - rnd(40, 110)); }
  for (const o of S.eels) { const q = m(o); if (o.st !== q.st) { if (o.st === 'bite') crown(o.tx, o.y, 88, 56); if (q.st === 'bite') { crown(o.tx, o.y, 46, 48); bubbles(o.tx, o.y + 40, 12, 40); } q.st = o.st; } if (o.st === 'bite' && Math.random() < .7) drip(o.tx + rnd(-36, 50), o.y - rnd(30, 100)); if (o.st === 'barbs' && Math.random() < .15) bubbles(o.tx, o.y + 30, 2, 24); }
}

/* ---------- le radeau, Colas, Awa, Vincent ---------- */
const colas = guard('colas', c => { const m = typeof MAL === 'undefined' ? null : MAL.milo(); if (m) return m; const b = G.N2.s.big; if (c.grab || c.hurt || !b || b.gone) return null; if (b.st === 'lunge' || b.st === 'dazzle' && b.s > 2.7) return pick('colas_duck' + Math.floor(T * 8) % 2); return null; });
const hauling = () => { const S = G.N2.s, p = G.P; return S.raft.st === 'go' && S.big && S.big.gone && p.on && p.on.raft && p.ground && !p.dead && !p.crouch; };
/* 0 : il attrape haut ; 1 : il tire ; 2 : les mains contre lui */
const grip = () => { const a = G.N2.s.raft.arm; return a > .14 ? 1 : a > -.06 ? 2 : a > -.16 ? 1 : 0; };
const torso = guard('torso', n => { const p = G.P; if (!hauling() || !grip() && (p.recoil > 0 || st.fired < .35 || p.reload > 0) || p.throwT > 0 || p.knife > 0 || !n.startsWith('t_' + p.weapon + '_')) return null; return pick('t_haul' + grip()); });
const legs = guard('legs', n => n === 'legs_idle' && hauling() && grip() ? (RIG.legs.legs_pump1 !== undefined ? 'legs_pump1' : null) : null);
const haulY = guard('haulY', () => has('t_haul0') && (grip() || !(st.fired < .35)) ? [87, 81, 75][grip()] : null);
function watchRaft() {
  const S = G.N2.s, r = S.raft, p = G.P, y = water(), v = r.dx / DT, onR = p.on && p.on.raft;
  st.fired = p.recoil > 0 ? 0 : (st.fired ?? 9) + DT;
  if (G.onView(r.x, r.y, 220)) {
    st.w = (st.w || 0) + Math.abs(r.dx); if (st.w > 7) { st.w = 0; foamAt(r.x - 110 + rnd(-4, 4), y - 1, 16 + Math.min(40, v * .2), -12, 1.3); if (v > 60) { foamAt(r.x + 108, y - 2, 14, 26, .5); if (Math.random() < .5) drip(r.x + 106, y - 4, 40); } }
    if (Math.abs(r.kick || 0) > .8 && !(Math.abs(st.kick || 0) > .8)) { const s = Math.sign(r.kick); crown(r.x + s * 92, y, 30, 26, s); crown(r.x - s * 96, y, 16, 18, -s); }
    if (onR && !hero.on && hero.vy > 180) { for (const s of [-1, 1]) crown(r.x + s * 104, y, 14 + hero.vy / 40, 12, s); }
    if ((r.hauls || 0) !== st.haul) { st.haul = r.hauls || 0; if (st.haul) { crown(r.x + 112, y, 22, 14, .6); foamAt(r.x - 116, y - 1, 40, -30, 1.2); for (let i = 0; i < 4; i++) K.puff(p.x + p.face * 12, r.y - 80, { col: '#a08a5a', r: 1, gr: 4, life: .3 }); } }
  }
  st.kick = r.kick; hero.on = onR;
  const a = S.awa; if (['swim', 'up'].includes(a.st) && G.onView(a.x, y, 80)) { st.aw = (st.aw || 0) + DT; if (st.aw > .5) { st.aw = 0; K.ring(a.x + 36, y, .8); foamAt(a.x - 40, y - 1, 14, -14, .9); foamAt(a.x + 26, y - 1, 9, 10, .5); drip(a.x + 40, y - 6, 20); } }
  if (a.st !== st.awa) { if (a.st === 'dive') { crown(a.x, y, 26, 16); bubbles(a.x, y + 24, 8, 12); } if (st.awa === 'dive') crown(a.x, y, 30, 18); st.awa = a.st; } if (a.st === 'dive' && Math.random() < .2) bubbles(a.x, y + 50, 1, 14);
}
function watchHero() {
  const p = G.P, s = LEVEL.shallow.find(([a, b, r]) => p.x > a * TS && p.x < b * TS && Math.abs(p.y - r * TS) < 6);
  if (s && p.ground && !hero.ground && hero.vy > 160) crown(p.x, s[2] * TS - s[3], 12 + hero.vy / 22, 18);
  if (s) { hero.wet = Math.min(3, hero.wet + DT * 3); const y = s[2] * TS - s[3]; if (Math.abs(p.vx) > 30 && Math.random() < .16) foamAt(p.x - Math.sign(p.vx) * rnd(10, 22), y, 10, -p.vx * .1, .6); }
  else if (hero.wet > 0) { hero.wet -= DT; if (!p.dead && Math.random() < hero.wet * .08) drip(p.x + rnd(-9, 9), p.y - rnd(4, 34)); if (p.ground && Math.abs(p.vx) > 40 && Math.random() < .05) K.decal({ k: 'print', x: p.x, y: p.y, w: 6, life: 4 }); }
  for (const w of LEVEL.water) if (p.x > w[0] * TS && p.x < w[1] * TS && p.y > w[2] * TS + 6) { if (!hero.in) crown(p.x, w[2] * TS + 2, 50, 26); hero.in = .5; hero.wet = 3; } hero.in = Math.max(0, (hero.in || 0) - DT);
  hero.vy = p.vy; hero.ground = p.ground;
}

/* ---------- ce qui flotte ---------- */
function watchFloat() {
  const S = G.N2.s;
  for (const q of S.mats) { if (!G.onView(q.x + 46, q.y, 90)) continue; const o = m(q), y = q.y0 + 8;
    if (q.was && !o.was) { for (const s of [0, 1]) crown(q.x + 4 + s * 86, y, 12, 9, s ? .5 : -.5); K.ring(q.x + 46, y, 2.4); } o.was = q.was;
    if (q.was && Math.random() < q.k * .5) bubbles(q.x + rnd(6, 86), y + 12, 1, 4);
    if (q.st !== o.st) { if (q.st === 'gone') { crown(q.x + 46, y, 20, 44); bubbles(q.x + 46, y + 26, 12, 40); } if (q.st === 'ok' && o.st === 'rise') { crown(q.x + 46, y, 10, 40); for (let i = 0; i < 6; i++) drip(q.x + rnd(4, 88), y - 4); } o.st = q.st; } }
  const k = S.skiff; if (k) { if (k.lamp !== st.lamp) { const x = k.x + 124, y = k.y - 21; K.spark(x, y, -1.57, 190, k.lamp > 0 ? 6 : 14, '#ffe08a', 1.6); if (k.lamp <= 0) for (let i = 0; i < 10; i++) K.bit({ x, y, vx: rnd(-110, 110), vy: rnd(-170, -30), col: i % 2 ? '#b8e4ec' : '#ffe9b0', w: 2, h: 3, life: 1.4 }); st.lamp = k.lamp; } if (k.lost && !st.lost) { st.lost = true; crown(k.x + 56, k.y + 8, 90, 70); bubbles(k.x + 56, k.y + 40, 18, 50); for (let i = 0; i < 6; i++) K.bit({ x: k.x + rnd(10, 110), y: k.y - 6, vx: rnd(-150, 150), vy: rnd(-300, -120), col: i % 2 ? '#3a6044' : '#6a9a6c', w: 12, h: 4, life: 3, va: 10 }); } if (k.lost && Math.random() < .3) bubbles(k.x + 56, k.y0 + 30, 1, 50); }
  for (const f of S.flares) if (f.water ? Math.random() < .35 : Math.random() < .4) f.water ? bubbles(f.x, f.y - 6, 1, 5) : K.puff(f.x + rnd(-4, 4), f.y - 10, { vx: rnd(-10, 10), vy: rnd(-50, -26), r: 2, gr: 12, col: '#8a4a4a', al: .32, life: .9 });
  for (const e of G.enemies) if (e.type === 'fry') { const o = m(e); if (e.st !== o.st) { const y = o.y0 || e.y; if (e.st === 'leap') { o.y0 = e.y; crown(e.x, e.y + 4, 30, 14, Math.sign(e.vx) * .5); } else if (o.st === 'leap' && !e.dead) { crown(e.x, y + 4, 20, 13); bubbles(e.x, y + 20, 5, 8); } o.st = e.st; } if (e.st === 'leap' && !e.dead && Math.random() < .5) drip(e.x - Math.sign(e.vx) * 22, e.y, 0); }
}

/* ---------- les Mouillés : ils respirent, lèvent la tête, se recroquevillent, puis se couchent ---------- */
const folk = guard('folk', (f, low) => {
  if (!/^wet_/.test(f.spr)) return null; const q = m(f), p = G.P, side = p.x < f.x, near = Math.abs(p.x - f.x) < 170 && Math.abs(p.y - f.y) < 110 && !p.dead; if (q.ph === undefined) { q.ph = rnd(6); q.lag = rnd(0, .16); q.stay = rnd(.3, 1.3); q.low = 0; q.up = 9; q.flip = false; }
  if (low) { q.low += DT; q.up = 0; } else { q.up += DT; if (q.up > q.stay) q.low = 0; }
  let n = '';
  if (q.low > q.lag) n = low || q.up < q.stay - .3 ? (q.low < q.lag + .14 ? '_duck' : '_low') : '_duck';
  else if (near && !low) { q.see = (q.see || 0) + DT; if (q.see > .25 + q.lag) { q.flip = side; n = '_look'; } }
  else { q.see = 0; n = Math.sin(T * 1.7 + q.ph) > .3 ? '_1' : ''; }
  return has(f.spr + n) ? { n: f.spr + n, flip: q.flip } : null;
});

/* ---------- le scaphandrier ---------- */
const diver = guard('diver', (e, name) => { if (e.dead) return pick(e.die < .22 ? 'diver_hurt' : e.die < .62 ? 'diver_knee' : 'diver_dead'); if (name === 'diver0' && !e.moving && Math.sin(T * 2.6) > 0) return pick('diver_i1'); return null; });
function watchDiver() {
  for (const e of G.enemies) { if (e.type !== 'diver') continue; const q = m(e), f = e.face, pool = 39 * TS;
    if (e.st !== q.st) { if (e.st === 'rise') crown(e.x, pool + 2, 66, 40); if (e.st === 'under' && q.st) { crown(e.x, pool + 2, 74, 44); bubbles(e.x, pool + 40, 14, 24); } if (e.st === 'stun') for (let i = 0; i < 8; i++) K.puff(e.x - f * 26, e.y - 92, { vx: -f * rnd(20, 90), vy: rnd(-60, 10), col: '#e8f4ff', r: 2, gr: 12, al: .5, life: .6 }); q.st = e.st; q.t = 0; }
    q.t += DT; if (e.st === 'under') { if (Math.random() < .3) bubbles(e.x, pool + 46, 1, 12); continue; }
    if (e.recoil > 0 && !(q.rec > 0)) { K.spark(e.x + f * 46, e.y - 74, f > 0 ? 0 : Math.PI, 190, 6, '#e8f4ff', .5); for (let i = 0; i < 5; i++) K.puff(e.x + f * 46, e.y - 74, { vx: f * rnd(10, 60), vy: rnd(-20, 10), col: '#c8dce4', r: 2, gr: 12, al: .45 }); } q.rec = e.recoil;
    if (!e.dead) { if (e.st === 'rise' || q.t < 5 && Math.random() < .35 / (1 + q.t)) for (let i = 0; i < (e.st === 'rise' ? 3 : 1); i++) drip(e.x + rnd(-24, 24), e.y - rnd(10, 100));
      if (e.beat !== q.beat) { q.beat = e.beat; for (let i = 0; i < 5; i++) { drip(e.x + f * 16 + rnd(-12, 12), e.y - 5, rnd(-50, 50)); K.puff(e.x + f * 14 + rnd(-12, 12), e.y - 1, { vx: rnd(-40, 40), vy: rnd(-10, 0), col: '#7a8a94', r: 2, gr: 8 }); } K.decal({ k: 'print', x: e.x + f * 14, y: e.y, w: 18, life: 6 }); }
      if ((q.air = (q.air || 0) + DT) > 2.4) { q.air = 0; for (let i = 0; i < 4; i++) K.puff(e.x - f * 6, e.y - 120, { vx: rnd(-10, 10), vy: rnd(-46, -20), col: '#e8f4ff', r: 1, gr: 7, al: .4, life: .8 }); } }
    else if (!q.dead && e.die > .6) { q.dead = true; corpses.push({ x: e.x, y: e.y, flip: f < 0, t: 0 }); K.spark(e.x + f * 40, e.y - 6, -1.57, 180, 10, '#ffd050', 1.4); for (let i = 0; i < 12; i++) K.puff(e.x + rnd(-50, 50), e.y - 2, { vx: rnd(-50, 50), vy: rnd(-18, -4), col: '#8a94a0', r: 3, gr: 12 }); K.snd('hit_metal', .1, e.x, e.y); }
  }
  for (const c of corpses) { c.t += DT; if (c.t < 7 && Math.random() < .3 * (1 - c.t / 7)) { const f = c.flip ? -1 : 1; K.puff(c.x + f * 31, c.y - 63, { vx: rnd(-14, 14), vy: rnd(-60, -24), col: '#e8f4ff', r: 1, gr: 8, al: .4, life: .7 }); } }
}

/* ---------- la foire : on peut casser les bocaux, les cibles, les lampes et le cheval ---------- */
let goods = null;
function stock() {
  goods = []; const y = 30 * TS;
  LEVEL.platforms.filter(p => p[0] < 98 && p[1] === 26).forEach(([a, , b], i) => { const x = (a + b) / 2 * TS, add = (dx, dy, w, h, k, c) => goods.push({ x: x + dx, y: y + dy, w, h, k, c, id: i + ':' + dx + ':' + dy });
    if (i % 3 === 0) { for (let j = 0; j < 7; j++) add(-30 + j * 10, -44, 8, 13, 'tin', '#7a8e8c'); }
    else if (i % 3 === 1) { for (const [row, dy] of [[0, -62], [1, -43]]) for (let j = 0; j < 10; j++) { const dx = -67 + j * 15; if (row === 0 && Math.abs(dx) < 56 || (j * 7 + row) % 9 === 4) continue; add(dx, dy, 12, 18, 'jar', ['#4a7a8a', '#8a7a3a', '#6a4a5a', '#5a7a4a'][(j + row) % 4]); } }
    else for (const dx of [-34, -10, 14, 36]) add(dx, -43, 12, 21, 'lamp', '#8ab8c0'); });
}
function watchFair() {
  if (G.P.x > 110 * TS) return; if (!goods) stock();
  for (const b of [...G.shots, ...G.foes.filter(f => f.bullet)]) { if (b.y < 27 * TS - 6 || b.y > 30 * TS) continue;
    for (const g of goods) { if (broken.has(g.id) || Math.abs(b.x - g.x) > 13 || b.y > g.y + 3 || b.y < g.y - g.h - 3) continue; broken.set(g.id, 1); const s = Math.sign(b.vx) || 1, cy = g.y - g.h / 2;
      if (g.k === 'tin') { K.bit({ x: g.x, y: cy, vx: s * rnd(60, 170), vy: rnd(-340, -200), col: g.c, w: 7, h: 11, life: 6, va: s * 16, b: .5, snd: 'hit_metal' }); K.spark(g.x, cy, s > 0 ? 3.4 : -.3, 150, 5); K.snd('hit_metal', .04, g.x, g.y); }
      else { for (let i = 0; i < 9; i++) K.bit({ x: g.x + rnd(-4, 4), y: cy, vx: s * rnd(-20, 130), vy: rnd(-200, -20), col: ['#c8e4ea', '#8ab8c0', g.c][i % 3], w: rnd(2, 4), h: 2, life: 2.4, b: .3 }); for (let i = 0; i < (g.k === 'jar' ? 6 : 2); i++) K.puff(g.x + rnd(-5, 5), cy, { vx: s * rnd(0, 24), vy: rnd(-26, -8), col: g.c, r: 3, gr: 15, al: .4, life: 1.1 }); K.snd('lamp_break', .05, g.x, g.y); } break; }
    if (!seen.has(b) && Math.abs(b.x - 42.5 * TS) < 34 && b.y > 30 * TS - 84 && b.y < 30 * TS - 40) { seen.add(b); for (let i = 0; i < 4; i++) K.bit({ x: b.x, y: b.y, vx: Math.sign(b.vx) * rnd(-90, 60), vy: rnd(-160, -40), col: ['#d0c8b0', '#a83430', '#8a6a48'][i % 3], w: 3, h: 2, life: 2 }); K.snd('hit_wood', .08, b.x, b.y); } }
}

/* ---------- le jardin : les feuilles ---------- */
const LEAF = ['#2f6a3a', '#3a8246', '#4c9a4e', '#6aa85a'];
function leaf(x, y, vx = 0, vy = 0) { if (drift.length < 90) drift.push({ k: 'leaf', x, y, vx, vy, ph: rnd(6), life: rnd(5, 9), c: LEAF[Math.floor(rnd(4))], w: rnd(5, 9) }); }
function watchGarden() {
  const p = G.P; if (p.x < 474 * TS || p.x > 554 * TS) return;
  if (Math.random() < .035) leaf(G.camX + rnd(G.W), Math.max(G.camY - 6, 21 * TS));
  for (const b of G.shots.concat(G.foes)) if (b.y < 31 * TS && Math.random() < .1) leaf(b.x, b.y, (b.vx || 0) * .05, -20);
  if (p.ground && !hero.gl && hero.gvy > 200) for (let i = 0; i < 4; i++) leaf(p.x + rnd(-22, 22), p.y + 8, rnd(-30, 30), -10); hero.gl = p.ground; hero.gvy = p.vy;
}

/* ---------- une image ---------- */
const tick = guard('tick', () => {
  T = G.T ?? T + DT; if (st.run !== G.N2.s.raft) reset(); if (!G.scene || G.scene.id === 'silure' || G.scene.id === 'embarquement') watchEels();
  watchRaft(); watchHero(); watchFloat(); watchDiver(); watchFair(); watchGarden();
  for (const c of crowns) c.t += DT; crowns = crowns.filter(c => c.t < c.len);
  for (const f of foam) { f.life -= DT; f.x += f.vx * DT; } foam = foam.filter(f => f.life > 0);
  for (const d of drift) { d.life -= DT; if (d.k === 'bub') { d.y += d.vy * DT; const w = LEVEL.water.find(([a, b]) => d.x > a * TS && d.x < b * TS); if (!w || d.y < w[2] * TS + 5) { if (w && d.life > 0 && Math.random() < .3) K.ring(d.x, w[2] * TS + 3, .3); d.life = 0; } } else { d.vx *= .97; d.vy += (34 - d.vy) * .04; d.x += (d.vx + Math.sin(T * 2.4 + d.ph) * 22) * DT; const ny = d.y + d.vy * DT; if (!d.rest && G.solidAt(d.x, ny + 2)) d.rest = true; if (!d.rest) d.y = ny; } } drift = drift.filter(d => d.life > 0);
  return true;
});
const mid = guard('mid', () => {
  if (goods && G.camX < 110 * TS) for (const g of goods) if (broken.has(g.id) && G.onView(g.x, g.y, 20)) { R(g.x - g.w / 2, g.y - g.h + 1, g.w, g.h - 1, '#17141c'); if (OBJ.put('casse_foire', g.x, g.y + 1)) continue; if (g.k === 'jar') { R(g.x - 5, g.y - 3, 4, 2, '#8ab8c0'); R(g.x + 1, g.y - 4, 3, 3, '#c8e4ea'); } if (g.k === 'lamp') R(g.x - 5, g.y - 5, 10, 4, '#6a707c'); }
  for (const c of corpses) if (G.onView(c.x, c.y, 90)) spr('diver_dead', c.x, c.y, c.flip);
  return true;
});
const front = guard('front', () => {
  const S = G.N2.s, r = S.raft, y = water(), b = S.big;
  for (const f of foam) { if (!G.onView(f.x, f.y, 60)) continue; const k = f.life / f.max, w = f.w * (1.5 - k * .5); ctx.globalAlpha = Math.min(1, k * 1.3); R(f.x - w / 2, f.y, w * .55, 2, FOAM); R(f.x + w * .12, f.y + 3, w * .4, 1, SEA); } ctx.globalAlpha = 1;
  if (G.onView(r.x, r.y, 160)) hull(r.x - 98, r.x + 100, y - 1, 3, .75);
  if (b && !b.gone) { if (['lunge', 'lit', 'dazzle', 'grab'].includes(b.st)) { const q = m(b); hull(b.x + (q.dx || 0) - 52, b.x + (q.dx || 0) + 46, y - 1, 5); } else if (b.st === 'pass') { ctx.globalAlpha = .5; R(b.x - 26, y - 2 + Math.sin(T * 6) * 1.5, 52, 2, SEA); R(b.x - 14, y - 4 + Math.sin(T * 6) * 1.5, 28, 2, FOAM); ctx.globalAlpha = 1; } }
  for (const o of S.eels) if (o.st === 'bite') hull(o.tx - 52, o.tx + 46, o.y, 5);
  if (G.scene && G.scene.id === 'silure' && G.scene.t > 3.3) hull(r.x - 220, r.x - 122, y - 1, 5);
  for (const q of S.mats) if (q.st === 'ok' && G.onView(q.x + 46, q.y, 60)) hull(q.x - 2, q.x + 94, q.y0 + 12, Math.round(q.bx) % 7, .5);
  if (S.skiff && !S.skiff.lost && G.onView(S.skiff.x + 56, S.skiff.y, 90)) hull(S.skiff.x + 4, S.skiff.x + 112, S.skiff.y0 + 9, 2, .7);
  for (const d of drift) { if (!G.onView(d.x, d.y, 12)) continue; if (d.k === 'bub') { const x = d.x + Math.sin(T * 7 + d.ph) * 2; ctx.globalAlpha = .7; R(x, d.y, d.r, d.r, '#8ad0d8'); R(x, d.y, 1, 1, '#f4ffff'); ctx.globalAlpha = 1; } else { const u = d.rest ? 1 : Math.abs(Math.sin(T * 2.4 + d.ph)); ctx.globalAlpha = Math.min(1, d.life); R(d.x - d.w / 2, d.y - 1, d.w, 1 + Math.round(u * 2), d.c); R(d.x - d.w / 2 + 1, d.y - 1, d.w * .5, 1, '#8ac87a'); ctx.globalAlpha = 1; } }
  drawCrowns(); return true;
});
return { bind(g, kit) { G = g; K = kit; ctx = g.ctx; R = g.R; spr = g.sprite; }, tick, mid, front, torso, legs, haulY, eel, eye, bite, rise, colas, folk, diver, errors, get count() { return { crowns: crowns.length, foam: foam.length, drift: drift.length, broken: broken.size }; } };
})();
