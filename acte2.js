/* Ce qui s'ajoute pour « La Morsure » : le cadre commun des nouveaux ennemis, des boss et des règles de chaque niveau.
   Les autres fichiers s'y inscrivent : N3.add(genre, {…}) et N3.level(numéro, {…}). game.js n'appelle que N3. G = la vue du jeu. */
'use strict';
const N3 = (() => {
  const TS = 24, px = c => c * TS, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), INK = '#0d0b14';
  /* k : hp, w, h, blood ; body = pesanteur et sols du jeu ; touch = force du coup au contact ; bite = donne la maladie ; label = nom d'un boss */
  const KINDS = {}, DEF = {}, LEVELS = {};
  let G = null, cur = {};
  const kit = { px, rnd, clamp, INK, get G() { return G; }, R: (...a) => G.R(...a), blit: (...a) => KIT.blit(...a) };
  function add(type, def) { KINDS[type] = def.k; DEF[type] = def; }
  function level(n, def) { LEVELS[n] = def; }

  function reset(cp) { cur = LEVELS[LEVEL.n] || {}; for (const t in DEF) DEF[t].reset?.(); for (const n in LEVELS) LEVELS[n].clear?.(); cur.reset?.(cp); }
  function placed(e, side) { e.side0 = side; DEF[e.type]?.place?.(e, side); }
  function spawn(type, arena) { return DEF[type].spawn(arena); }
  const armor = (e, fromX, heavy, dmg) => { const f = DEF[e.type].armor; return f ? f(e, fromX, heavy, dmg) : 1; };
  const head = e => DEF[e.type].head?.(e) || null;
  function enemy(e, dt, dx, dy) { DEF[e.type].ai(e, dt, dx, dy); }
  function killed(e) { DEF[e.type]?.killed?.(e); cur.killed?.(e); }
  function update(dt) { for (const t in DEF) DEF[t].tick?.(dt); cur.update?.(dt); }
  /* au contact : une morsure coûte aussi du temps */
  function touch(e) {
    const P = G.P, t = e.touch ?? e.k.touch; if (!t || P.dead || e.dead) return; const h = e.k.h, y0 = e.k.fly ? e.y - h / 2 : e.y - h, y1 = e.k.fly ? e.y + h / 2 : e.y;
    if (Math.abs(e.x - P.x) >= e.k.w / 2 + 6 || P.y <= y0 || P.y - (P.crouch ? 50 : 76) >= y1) return;
    if (DEF[e.type].hit) { if (!(P.inv > 0 || P.slide > 0)) DEF[e.type].hit(e); return; }
    if (P.inv > 0 || P.slide > 0) return; G.hurt(t); if (e.k.bite) { G.addHours(LEVEL.bite ?? -1); G.stats.bites = (G.stats.bites || 0) + 1; e.bit = G.T; }
  }
  /* le monde : ce que chaque niveau change au déplacement, à la vue, à la caméra */
  const move = (dt, dir) => cur.move?.(dt, dir), sees = e => !cur.sees || cur.sees(e), camera = () => cur.camera?.() || null, solids = () => cur.solids?.() || [], want = () => cur.want?.() || 0;
  const bullet = b => { for (const t in DEF) if (DEF[t].bullet?.(b)) return true; return !!cur.bullet?.(b); };
  function draw(e) { if (e.dead && e.die > 1.6 || !G.onView(e.x, e.y, 420)) return; const c = G.ctx; if (e.dead && !e.k.boss) c.globalAlpha = clamp(1 - (e.die - (e.type === 'vautour' ? 9 : e.k.heavy ? 1.3 : e.k.fly || e.k.fixed ? .45 : 1.25)) / .3, 0, 1); DEF[e.type].draw(e); c.globalAlpha = 1; }
  const mid = () => cur.mid?.(), skin = (c, r) => cur.skin ? cur.skin(c, r) : null, nogun = () => !!cur.nogun?.(), scenes = () => Object.assign({}, ...Object.values(LEVELS).map(l => l.scenes || {}));
  const back = () => { cur.back?.(); for (const t in DEF) DEF[t].back?.(); }, front = () => { for (const t in DEF) DEF[t].front?.(); cur.front?.(); }, over = () => cur.over?.(), hud = (...a) => cur.hud?.(...a);
  return { KINDS, kit, add, level, bind: g => { G = g; KIT.bind(g); }, reset, placed, spawn, armor, head, enemy, killed, update, touch, move, sees, camera, solids, want, bullet, draw, back, mid, skin, nogun, scenes, front, over, hud, uniform: null, get cur() { return cur; }, DEF };
})();
