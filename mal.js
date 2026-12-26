/* Sous Paris : « La Morsure », ce que la maladie change à l'image. Se charge après anim2.js et avant anim.js.
   Comme les autres couches, elle lit le jeu et ne l'écrit jamais. Elle a besoin de G.hours (72 à 0) ; sinon elle prend 70 au niveau 1, 50 ensuite.
   Si une fonction échoue ou si une image manque, elle rend false et l'ancien dessin reprend ; l'erreur est dans MAL.errors. */
'use strict';
const MAL = (() => {
let G = null, K = null, ctx, R, spr, T = 0;
const DT = 1 / 60, TS = 24, errors = {}, INK = '#0d0b14', has = n => !!ATLAS[n];
const guard = (n, f) => (...a) => { if (!G) return false; try { return f(...a); } catch (e) { if (!errors[n]) { errors[n] = String(e && e.stack || e); console.warn('MAL.' + n, e); } return false; } };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let st = {}, sw = {}, actors = [], who = new WeakMap(), dye = null;
function reset() { st = { P: G.P, still: 0, surge: 0, stage: stage() }; sw = { a: 0, v: 0, vx: 0, vy: 0 }; actors = []; dye = null; }

/* ---------- le temps qui reste, et le stade de la maladie ---------- */
const hours = () => typeof G.hours === 'number' ? G.hours : LEVEL.n === 2 ? 50 : 70;
const stage = () => { const h = hours(); return h > 50 ? 0 : h > 32 ? 1 : h > 20 ? 2 : h > 8 ? 3 : 4; };

/* ---------- couleurs repères : RIG.mal dit par quoi les remplacer à chaque stade ---------- */
const tints = new Map(), RAG = ['3c3a42', '625f68', '8a8790', '28272c', '424046', '5d5b61'];
const COATS = { jonas: ['5c4214', '94702a', 'c49c48'], prune: ['3c2438', '64405e', '8c6484'], brique: ['4c2820', '7c4a3a', 'a87058'], mousse: ['2c3a28', '4c6044', '748a68'] };
const hex = (r, g, b) => (1 << 24 | r << 16 | g << 8 | b).toString(16).slice(1);
function tint(name, key) {
  const id = name + '|' + key; let c = tints.get(id); if (c !== undefined) return c;
  const [sx, sy, w, h] = ATLAS[name]; c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(G.atlas, sx, sy, w, h, 0, 0, w, h);
  let map; if (typeof key === 'number') map = k => RIG.mal[k] && RIG.mal[k][key]; else { const p = COATS[key]; map = k => { const i = RAG.indexOf(k); if (i < 0) return null; if (i < 3) return p[i]; const n = parseInt(p[i - 3], 16); return hex((n >> 16) * .68 | 0, (n >> 8 & 255) * .68 | 0, (n & 255) * .68 | 0); }; }
  const d = g.getImageData(0, 0, w, h), a = d.data, memo = {};
  for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const k = hex(a[i], a[i + 1], a[i + 2]), q = k in memo ? memo[k] : (memo[k] = map(k) || null); if (q) { const n = parseInt(q, 16); a[i] = n >> 16; a[i + 1] = n >> 8 & 255; a[i + 2] = n & 255; } }
  g.putImageData(d, 0, 0); if (tints.size > 420) tints.delete(tints.keys().next().value); tints.set(id, c); return c;
}
/* appelée par sprite() : rend vrai si elle a dessiné l'image à sa place */
const VIN = /^[tv]_/, WLK = /^walker/;
const draw = guard('draw', (name, x, y, flip, rot) => {
  let key = null, from = name, alias = false;
  if (WLK.test(name)) { if (!dye) return false; if (dye === 'bleu') { from = BLUE[name]; if (!has(from)) return false; key = 5; alias = true; } else key = dye; }
  else if (!VIN.test(name) || name === 'v_flask') return false; else { key = /^v_walk/.test(name) ? 5 : G.P.late > 0 ? 4 : stage(); if (!RIG.mal) return false; }
  if (alias) flip = !flip;                                            // les marcheurs regardent à gauche dans l'atlas, Vincent à droite
  const f = ATLAS[from], [sx, sy, w, h, ax, ay] = f, own = !alias && !/^v_walk/.test(name);
  if (own && name[0] === 't' && shiver()) x += Math.floor(T * 26) % 2 ? 1 : 0;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1); if (rot) ctx.rotate(rot);
  if (key === 0) ctx.drawImage(G.atlas, sx, sy, w, h, -ax, -ay, w, h); else ctx.drawImage(tint(from, key), -ax, -ay);
  const b = RIG.flask && RIG.flask[from]; if (b && has('v_flask')) { const v = ATLAS.v_flask, lie = /^v_dead[34]/.test(from); ctx.translate(b[0], b[1]); ctx.rotate(lie ? 1.4 : alias ? Math.sin(T * 2) * .12 : (flip ? -1 : 1) * sw.a); ctx.drawImage(G.atlas, v[0], v[1], v[2], v[3], -v[4], -v[5], v[2], v[3]); }
  ctx.restore(); return true;
});
const BLUE = { walker_hurt: 'v_late0', walker_die0: 'v_dead1', walker_die1: 'v_dead1', walker_die2: 'v_dead2', walker_die3: 'v_dead4', walker_look0: 'v_late3', walker_look1: 'v_late3' }; for (let i = 0; i < 6; i++) BLUE['walker' + i] = 'v_walk' + i;

/* ---------- les marcheurs : certains gardent un vêtement de couleur ; e.blue porte les habits de Vincent ---------- */
const coat = e => { if (e.blue) return 'bleu'; let c = who.get(e); if (c === undefined) { const x = Math.round((e.home0 ?? e.hx ?? e.x) / TS); c = LEVEL.n === 1 && Math.abs(x - 60) < 6 ? 'jonas' : [null, 'prune', null, 'brique', 'mousse'][x % 5]; who.set(e, c); } return c; };
const wear = c => { dye = c || null; };

/* ---------- la fièvre ---------- */
const shiver = () => st.still > 1.2 && !calm && !G.scene && Math.sin(T * 1.1) > .45;
const drink = () => G.scene && G.scene.id === 'nation' ? G.scene : null;
/* le buste imposé par une scène */
const pose = guard('pose', () => {
  const s = drink(); if (s) { const t = s.t, n = t < 2.6 ? null : t < 3.1 ? 0 : t < 3.6 ? 1 : t < 5 ? 2 + Math.floor(T * 9) % 2 : t < 5.7 ? 4 : 5; return n !== null && has('t_glass' + n) ? 't_glass' + n : false; }
  return false;
});
/* les gestes de la fièvre, quand il ne fait rien */
const torso = guard('torso', idle => {
  if (st.surge > 0 && has('t_bite0')) return 't_bite' + Math.floor(T * 9) % 2;
  if (idle < 2.4) return false; const k = (idle - 2.4) % 9, s = stage();
  if (k < 1.8) return has('t_bite0') && 't_bite' + Math.floor(T * 2.2) % 2;
  if (k > 3.4 && k < 5) return has('t_sweat0') && 't_sweat' + (k < 3.6 || k > 4.8 ? 0 : 1 + Math.floor(T * 5) % 2);
  if (k > 6.4 && k < 8.2 + s * .2) return has('t_cold0') && 't_cold' + Math.floor(T * 11) % 2;
  return false;
});
/* trop tard : P.late = secondes depuis que le compteur est à zéro. Il ralentit, lâche son arme, plie les bras et se met à tourner. */
const late = guard('late', () => {
  const p = G.P, t = p.late; if (!(t > 0) || !has('v_late0')) return false;
  if (t < .8) spr('v_late0', p.x, p.y, p.face < 0); else if (t < 1.7) spr('v_late1', p.x, p.y, p.face < 0); else if (t < 2.7) spr('v_late2', p.x, p.y, p.face < 0); else if (t < 3.6) spr('v_late3', p.x, p.y, p.face < 0);
  else { const u = (t - 3.6) * .55, x = p.x - Math.sin(u) * 14; spr('v_walk' + Math.floor(t * 4.6) % 6, x, p.y, Math.cos(u) > 0); }
  return true;
});

/* le côté où il regarde pendant qu'il tourne, pour la lampe */
const turn = guard('turn', t => t > 3.6 ? (Math.cos((t - 3.6) * .55) > 0 ? -1 : 1) : G.P.face);

/* ---------- Zoé siffle quatre notes, Milo a peur de l'eau ---------- */
const NOTES = [[0, 0], [9, -9], [18, -3], [27, -15]];
function note(x, y, a) { ctx.globalAlpha = a; for (const [o, c] of [[1, INK], [0, '#ffe9a8']]) { R(x + o, y + o, 4, 3, c); R(x + 3 + o, y - 8 + o, 1, 9, c); R(x + 4 + o, y - 8 + o, 3, 2, c); } ctx.globalAlpha = 1; }
const npc = guard('npc', (n, since) => {
  const p = G.P, flip = p.x < n.x;
  if (n.spr === 'margot' && has('margot_w0') && since > 2.1) { const k = (T + n.x) % 5.4; if (k < 1.8) { spr('margot_w' + Math.floor(T * 5) % 2, n.x, n.y, flip); const s = flip ? -1 : 1; NOTES.forEach(([dx, dy], i) => { const t = k - i * .36; if (t > 0 && t < 1.2) note(n.x + s * (14 + dx), n.y - 50 + dy - t * 9, t < .9 ? 1 : (1.2 - t) / .3); }); return true; } }
  if (n.spr === 'colas' && LEVEL.n === 2 && n.x > 550 * TS && has('colas_back0') && since > 1.9) { const k = (T + 1) % 4.2; if (k < 1.3) { spr('colas_back' + Math.floor(T * 7) % 2, n.x - Math.min(1, k * 4) * 5, n.y, false); return true; } }
  return false;
});
/* sur le radeau, il tremble avant que rien n'arrive */
const milo = guard('milo', () => { const S = G.N2 && G.N2.s; return LEVEL.n === 2 && S && S.raft && S.raft.st === 'go' && !S.big && has('colas_fear0') && 'colas_fear' + Math.floor(T * 9) % 2; });

/* ---------- Bastille : Iris ouvre son sac, Milo prend le flacon et court vers la lumière ---------- */
const FL = { bag: .7, show: 1.6, dash: 2.25, take: 2.6, run: 2.95 }, theftT = () => G.scene && G.scene.id === 'finale' ? G.scene.t : -1;
/* Iris, dessinée à la place de vue2.js ; elle se tourne vers la gauche pour compter */
const flacon = guard('flacon', (x, y) => {
  const t = theftT(); if (t < 0 || !has('awa_bag0')) return false;
  spr(t < FL.bag || t > 4.4 ? 'awa_i' + Math.floor(T * 1.6) % 2 : t < FL.show ? 'awa_bag0' : t < FL.take + .08 ? 'awa_bag1' : 'awa_bag2', x, y, t < 4.4);
  if (t > FL.show && t < FL.run) G.glowAt(G.BG.T.warm, x - 26, y - 40, .55 + Math.sin(T * 6) * .1); return true;
});
const theft = guard('theft', t => {
  if (!has('colas_f0') || !has('awa_bag0')) return false; const a = G.N2.s.awa.x, y = 70 * TS, x0 = 800 * TS, near = a - 86, r = Math.floor(T * 12) % 6;
  if (t < 1.4) { const k = clamp((t - .2) / 1.2, 0, 1); spr(k > 0 && k < 1 ? 'colas_r' + r : 'colas_i0', x0 + (near - x0) * k, y, false); }
  else if (t < FL.dash) spr('colas_look' + Math.floor(T * 5) % 2, near, y, false);
  else if (t < FL.take) spr('colas_r' + r, near + (t - FL.dash) / (FL.take - FL.dash) * 28, y, false);
  else if (t < FL.run) spr('colas_take', near + 28, y, false);
  else { const q = t - FL.run, X = near + 28 + q * 130 + q * q * 90; if (!G.onView(X, y - 30, 60)) return true; spr('colas_f' + Math.floor(q * 13) % 6, X, y, false); G.glowAt(G.BG.T.warm, X + 10, y - 50, .4); if (Math.random() < .3) K.puff(X - 8, y - 1, { vx: -20 }); }
  return true;
});

/* ---------- la porte de Nation : « Bois. » Le jeu dit les mots à 1,9 s et 5,75 s ; ici, les gestes ---------- */
const nation = guard('nation', t => {
  if (!has('sorel_g0')) return false; const p = G.P, x = p.x + 74, y = p.y, S = n => spr(n, x, y, true);
  if (t < 1) S('sorel_i' + Math.floor(T * 2) % 4); else if (t < 1.6) S('sorel_g0'); else if (t < 2.65) S(t > 1.85 && t < 2.3 ? 'sorel_g2' : 'sorel_g1'); else if (t < 5.35) S('sorel_g3'); else if (t < 5.7) spr('sorel_hurt', x + 6, y, true); else if (t < 6.2) spr('sorel_cmd0', x + 8, y, true); else if (t < 6.7) spr('sorel_cmd1', x + 8, y, true); else { const q = t - 6.7; spr('sorel_r' + Math.floor(q * 13) % 6, x + 8 + q * 260, y, false); }
  if (t > 3.6 && t < 5 && Math.random() < .5) K.bit({ x: p.x + p.face * 19, y: y - 62, vx: rnd(-26, 26), vy: rnd(-40, 0), col: '#a4d4e0', w: 2, h: 2, g: 640, life: 1, drop: true });
  const gx = p.x + p.face * 20, gy = y - 64; if (t >= 5 && t < 5.35) { const q = (t - 5) / .35; spr('glass1', gx + q * 8, gy + q * q * 58, false, false, q * 3.4); }
  if (t < 5.35) st.broke = false; else {
    if (!st.broke) { st.broke = true; for (let i = 0; i < 16; i++) K.bit({ x: gx + 8, y: y - 3, vx: rnd(-110, 110), vy: rnd(-190, -40), col: i % 3 ? '#a4d4e0' : '#ffffff', w: 2, h: 2, g: 700, life: 1.2, drop: i % 3 > 0 }); }
    const w = Math.min(34, (t - 5.35) * 60); ctx.globalAlpha = .55; R(gx + 8 - w / 2, y - 1, w, 2, '#7eb8c8'); ctx.globalAlpha = 1; spr('glass_b', gx + 8, y - 3, false);
  }
  return true;
});

/* ---------- Sorel sur la draisine ; à la fin du combat elle saute et s'enfuit ---------- */
const rider = guard('rider', (e, x, y) => {
  if (!has('sorel_ride0')) return false;
  if (!e.dead) { const q = e.recoil > 0 || e.st === 'rev'; spr(e.flash > 0 && Math.floor(T * 20) % 2 ? 'sorel_ride2' : q ? 'sorel_ride' + Math.floor(T * 8) % 2 : Math.sin(T * 1.2) > .3 ? 'sorel_ride0' : 'sorel_ride2', x + 18, y - 24, true); return true; }
  if (!who.has(e)) { who.set(e, null); actors.push({ x: x + 18, y: y - 24, g: e.y, vx: 150, vy: -260, t: 0 }); } return true;
});
function moveActors() { for (const a of actors) { a.t += DT; if (!a.land) { a.vy += 760 * DT; a.x += a.vx * DT; a.y += a.vy * DT; if (a.y >= a.g) { a.y = a.g; a.land = a.t; for (let i = 0; i < 6; i++) K.puff(a.x + rnd(-10, 10), a.y - 1, { vx: rnd(-40, 40) }); } } else if (a.t - a.land > .5) a.x += 210 * DT; } actors = actors.filter(a => a.t < 7 && a.x < G.camX + G.W + 90); }
function drawActors() { for (const a of actors) spr(!a.land ? 'sorel_air' : a.t - a.land < .5 ? 'sorel_hurt' : 'sorel_r' + Math.floor(a.t * 13) % 6, a.x, a.y, false); }

/* ---------- les gardes : sept hommes entiers, dessinés tournés à gauche (a casque, b bonnet, c casquette, d chapka, e raquettes et lunette, f aviateur, g capuche) ---------- */
const TEAM = { 1: 'abcd', 2: 'badc', 3: 'eebd', 4: 'fg', 5: 'cbad' }, OWN = /[efg]/;
const letter = e => { if (!has('Ga_aim_0')) return null; let q = who.get(e); if (!q || !q.L) { const t = TEAM[LEVEL.n] || 'abcd', i = Math.abs(Math.round((e.hx ?? e.home0 ?? e.x) / 7) + (st.men = (st.men || 0) + 1)); who.set(e, q = { L: t[i % t.length] }); } return q.L; };
const own = e => e.type === 'soudeur' && has('soudeur0') ? 'soudeur' : e.type === 'gaffe' && has('garde_2_0') ? (Math.round(e.hx ?? e.x) % 2 ? 'garde_2_' : 'garde_2b_') : (e.type === 'sangle' || e.type === 'flechette') && has('garde_5_0') ? (e.type === 'sangle' ? 'garde_5_' : 'garde_5b_') : null;
const lastOf = {}; const count = n => { if (n in lastOf) return lastOf[n]; let i = 0; while (has(n + i)) i++; return lastOf[n] = i; };
/* la chute d'un garde dessiné entier : pas de rotation, il a ses propres images */
const falls = guard('falls', e => { if (!e.dead || !(own(e) || letter(e))) return false; const fin = e.k.fly || e.k.fixed || e.k.heavy ? .55 : 1.3; ctx.globalAlpha = Math.max(0, 1 - Math.max(0, e.die - fin) / .25); return true; });
/* rend vrai si le garde est dessiné ; le repère est déjà posé à ses pieds */
const soldier = guard('soldier', (e, bust, ang, lit) => {
  const o = own(e), walk = Math.abs(e.vx) > 5 && !e.dead, put = (n, right, dye) => { const flip = right ? e.face < 0 : e.face > 0; if (dye && !lit) KIT.blit(n, e.recoil > 0 ? -e.face * 2 : 0, 0, { flip, dye }); else spr(n, e.recoil > 0 ? -e.face * 2 : 0, 0, flip, lit); return true; };
  if (o) { const D = o.replace(/_$/, '') + '_die'; if (e.dead) return put(D + Math.min(count(D) - 1, Math.floor(e.die * 11)), true); if (walk) return put(o + Math.floor(e.t * (o === 'soudeur' ? 6 : 8)) % 6, true); return put(o === 'soudeur' ? (e.st === 'fire' ? 'soudeur_t1' : e.st === 'tell' ? 'soudeur_t0' : 'soudeur0') : e.type === 'flechette' ? o + 't0' : e.st === 'go' ? o + '0' : o + 't' + (e.st === 'tell' ? (o === 'garde_5_' && has('garde_5_t3') && Math.floor(T * 9) % 2 ? 3 : 0) : e.st === 'hook' || e.st === 'jet' || e.perche ? 1 : 2), true); }
  const L = letter(e); if (!L) return false; if (/[fg]/.test(L)) ang = Math.max(-30, ang); const dye = OWN.test(L) ? null : N3.uniform(e), S = 'G' + L + '_', near = Math.abs(ang) < 20;
  if (e.dead) return put(S + 'die' + Math.min(count(S + 'die') - 1, Math.floor(e.die * 11)), false, dye);
  if (walk && !(e.recoil > 0 && !near)) return put(S + 'run' + Math.floor(e.t * 9) % 6, false, dye);
  let n = S + 'aim_' + clamp(ang, -75, 75), k; const u = Math.floor(T * 1.6 + (e.x % 7)) % 2;
  if (/^g_(hurt|flinch)/.test(bust)) n = S + 'die0'; else if (/^g_alert/.test(bust)) n = L === 'a' ? 'G_alert' + bust.slice(-1) : S + 'aim_' + (bust.slice(-1) === '1' ? 45 : 60); else if (/^g_rest/.test(bust)) n = S + 'aim_' + (/[23]$/.test(bust) ? 45 : 60);
  else if (k = /^g_rl(\d)/.exec(bust)) n = L === 'a' ? 'G_rl' + k[1] : S + 'aim_' + [-30, -15, -30, -15][k[1]]; else if (e.type === 'sniper' && L === 'a' && near) n = 'G_knee'; else if (e.st === 'go' && u && ang === 0) n = S + 'aim_0';
  return put(has(n) ? n : S + 'aim_0', false, dye);
});
/* les corps couchés, dans anim.js : la même tête que le vivant */
const corpse = guard('corpse', b => { const S = 'G' + b.L + '_die', n = count(S); if (!b.L || !n) return false; const i = b.rest || !b.blast ? Math.floor(b.t * 11) : 1, m = S + Math.min(n - 1, i), dye = OWN.test(b.L) ? null : N3.uniform(b); if (dye) KIT.blit(m, b.x, b.y, { flip: b.face > 0, dye, flash: b.t < .07 }); else spr(m, b.x, b.y, b.face > 0, b.t < .07); return true; });

/* ---------- une image ---------- */
const tick = guard('tick', () => {
  T += DT; if (st.P !== G.P) reset(); const p = G.P, play = G.state === 'play' && !G.scene;
  const moving = Math.abs(p.vx) > 8 || !p.ground || p.recoil > 0 || p.reload > 0 || p.knife > 0 || p.throwT > 0; st.still = moving || !play ? 0 : st.still + DT;
  const n = stage(); if (n > st.stage) { st.surge = 1.3; for (let i = 0; i < 8; i++) K.puff(p.x + rnd(-12, 12), p.y - rnd(30, 70), { vx: rnd(-20, 20), vy: rnd(-30, -8), col: '#2a1a30', al: .5, r: 3, gr: 12 }); } st.stage = n; st.surge = Math.max(0, st.surge - DT);
  if (play && !p.dead && !(p.late > 0)) { const each = st.still > .8 ? .05 : .012; if (Math.random() < each) K.bit({ x: p.x + p.face * rnd(0, 9), y: p.y - rnd(58, 70), vx: rnd(-8, 8), vy: rnd(0, 20), col: '#b8dce4', w: 1, h: 2, g: 500, life: .8, drop: true }); if (n >= 1 && st.still > .8 && Math.floor(T * .5) !== Math.floor((T - DT) * .5)) K.puff(p.x + p.face * 14, p.y - 62, { vx: p.face * 16, vy: -8, col: '#c8d4dc', al: .3, r: 2, gr: 9 }); }
  // le flacon à son cou : un petit pendule
  const ax = clamp((p.vx - sw.vx) / DT, -4000, 4000), ay = clamp((p.vy - sw.vy) / DT, -3000, 3000); sw.vx = p.vx; sw.vy = p.vy; sw.v += (-Math.sin(sw.a) * (95 + ay * .01) + ax * .03 * Math.cos(sw.a) - p.vx * .06 - sw.v * 3.2) * DT; if (Math.abs(p.vx) > 60 && p.ground) sw.v += Math.sin(T * 21) * .5; sw.a = clamp(sw.a + sw.v * DT, -1.3, 1.3); if (Math.abs(sw.a) >= 1.3) sw.v *= -.3;
  if (p.late > 0 && p.late > .8 && !st.dropped) { st.dropped = true; K.bit({ x: p.x + p.face * 12, y: p.y - 34, vx: p.face * 26, vy: -40, spr: 'it_' + p.weapon, w: 22, h: 8, life: 30, va: 4 }); } if (!(p.late > 0)) st.dropped = false;
  moveActors(); return true;
});
const mid = guard('mid', () => { drawActors(); return true; });
return { bind(g, kit) { G = g; K = kit; ctx = g.ctx; R = g.R; spr = g.sprite; reset(); }, tick, mid, draw, coat, wear, pose, torso, late, turn, npc, milo, flacon, theft, nation, rider, falls, soldier, corpse, letter, stage, errors, get count() { return tints.size; } };
})();
