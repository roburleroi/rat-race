/* Sous Paris : run and gun. */
'use strict';
(() => {
const $ = id => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d');
const DEBUG = {};                                       // lecture seule, pour les essais
window.RG = DEBUG;

/* ---------- affichage ---------- */
let W = 700, H = 400, portrait = false;
/* vue large : on voit environ 25 % de plus qu'avant dans chaque direction */
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  portrait = vh > vw * 1.05;
  document.body.classList.toggle('portrait', portrait);
  if (portrait) {
    W = 480;
    const maxCss = vh * 0.56;
    H = Math.round(Math.max(370, Math.min(600, W * maxCss / vw)));
    cv.style.width = Math.min(vw, maxCss * W / H) + 'px';
    cv.style.height = 'auto';
  } else {
    H = 400;
    W = Math.round(Math.max(550, Math.min(900, H * vw / vh)));
    const k = Math.min(vw / W, vh / H);
    cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
  }
  cv.width = W; cv.height = H;
  ctx.imageSmoothingEnabled = false;
}

/* ---------- images ---------- */
const atlas = new Image(); let white = null;
let dyeing = null, dyed1 = false;                                        // la couleur de l'uniforme, le temps de dessiner un garde
function sprite(name, x, y, flip, flash, rot) {
  name = KIT.vivant(name, x);
  const f = ATLAS[name]; if (!f) return; if (!flash && MAL.draw(name, x, y, flip, rot)) return;
  if (!dyeing && LEVEL.n > 1 && name.startsWith('g_')) dyeing = N3.uniform({ type: 'gunner' }), dyed1 = true;
  if (dyeing && !flash) { KIT.blit(name, x, y, { flip, rot, dye: dyeing }); if (dyed1) dyeing = null, dyed1 = false; return; }
  if (dyed1) dyeing = null, dyed1 = false;
  const [sx, sy, w, h, ax, ay] = f;
  const img = flash ? white : atlas;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  if (rot) ctx.rotate(rot);
  ctx.drawImage(img, sx, sy, w, h, -ax, -ay, w, h);
  ctx.restore();
}

/* ---------- commandes ---------- */
const keys = new Set(), touch = { l: 0, r: 0, u: 0, d: 0, fire: 0, jump: 0, bomb: 0, reload: 0 };
const pressed = { jump: false, hop: false, fire: false, bomb: false, reload: false, roll: false };
/* visée libre : souris, stick droit tactile ou stick droit de manette. Sinon, les flèches visent en 8 directions. */
const mouse = { x: 0, y: 0, on: false, down: false };
const stickAim = { on: false, x: 0, y: 0 };
const pad = { move: { l: 0, r: 0, u: 0, d: 0 }, x: 0, y: 0, fire: 0, was: {} };
function setMouse(on) { mouse.on = on; document.body.classList.toggle('mouse', on); }
function trackMouse(e) {
  const r = cv.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * W / r.width; mouse.y = (e.clientY - r.top) * H / r.height;
}
function pollPad() {
  const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p && p.connected);
  const m = pad.move; m.l = m.r = m.u = m.d = 0; pad.x = pad.y = 0; pad.fire = 0;
  if (!gp) return;
  const ax = i => gp.axes[i] || 0, b = i => gp.buttons[i] && gp.buttons[i].pressed ? 1 : 0;
  m.l = ax(0) < -.35 || b(14) ? 1 : 0; m.r = ax(0) > .35 || b(15) ? 1 : 0;
  m.u = ax(1) < -.55 || b(12) ? 1 : 0; m.d = ax(1) > .55 || b(13) ? 1 : 0;
  if (Math.hypot(ax(2), ax(3)) > .35) { if (!pad.aimed && state === 'play') pressed.fire = true; pad.aimed = true; pad.x = ax(2); pad.y = ax(3); setMouse(false); } else pad.aimed = false;
  pad.fire = b(7) || b(2);
  const now = { jump: b(0), bomb: b(1) || b(5), fire: pad.fire, reload: b(3), roll: b(4) || b(6), start: b(9) };
  if (now.start && !pad.was.start) { if (state === 'title' || state === 'over' || state === 'win') primary(); else togglePause(); }
  else if (now.jump && !pad.was.jump && state !== 'play') primary();
  else if (state === 'play') for (const k of ['jump', 'bomb', 'fire', 'reload', 'roll']) if (now[k] && !pad.was[k]) pressed[k] = true;
  pad.was = now;
}
const KEYMAP = {
  l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], u: ['ArrowUp', 'KeyW'], d: ['ArrowDown', 'KeyS'],
  fire: ['KeyJ', 'KeyX', 'Enter'], jump: ['Space', 'KeyL', 'KeyC'], bomb: ['KeyK', 'KeyV', 'KeyG'], reload: ['KeyR'], roll: ['ShiftLeft', 'ShiftRight'],
};
const held = a => touch[a] || pad.move[a] || KEYMAP[a].some(k => keys.has(k));
addEventListener('keydown', e => {
  if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }
  if (e.code === 'KeyM') { muteBtn(); return; }
  if (state !== 'play') { if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); primary(); } return; }
  for (const a of ['jump', 'fire', 'bomb', 'reload', 'roll']) if (!e.repeat && KEYMAP[a].includes(e.code)) pressed[a] = true;
  if (KEYMAP.fire.includes(e.code)) setMouse(false);                 // retour à la visée clavier
  if (mouse.on && !e.repeat && KEYMAP.u.includes(e.code)) pressed.hop = true;    // à la souris, haut fait sauter (ou grimper)
  if (Object.values(KEYMAP).some(l => l.includes(e.code))) e.preventDefault();
  keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); mouse.down = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerdown', e => { if (scene && state === 'play' && !e.target.closest('button')) scene.skip = true; });
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  if (!mouse.on && Math.hypot(e.movementX || 0, e.movementY || 0) < 2) return;
  trackMouse(e); setMouse(true);
});
addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || state !== 'play' || e.target.closest('button')) return;
  SND.init(); trackMouse(e); setMouse(true);
  if (e.button === 2) pressed.bomb = true; else if (e.button === 0) { pressed.fire = true; mouse.down = true; }
});
addEventListener('mousedown', e => {                                 // clic droit pendant qu'on tire
  if (e.button === 2 && mouse.down && state === 'play') pressed.bomb = true;
});
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button !== 2) mouse.down = false; });
addEventListener('contextmenu', e => e.preventDefault());

function setupTouch() {
  const stick = $('stick'), knob = $('knob'), box = $('buttons'), root = $('touch');
  let sid = null, ox = 0, oy = 0, flat = 0, rolled = false;
  const moveStick = e => {
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const d = Math.hypot(dx, dy), m = 44;
    if (d > m) { if (d > m * 1.6) { ox += dx * (1 - m * 1.6 / d); oy += dy * (1 - m * 1.6 / d); dx = e.clientX - ox; dy = e.clientY - oy; } }
    const k = Math.min(1, m / (Math.hypot(dx, dy) || 1));
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    const a = Math.atan2(-dy, dx) * 180 / Math.PI, on = Math.hypot(dx, dy) > 13;
    touch.r = on && Math.abs(a) < 62 ? 1 : 0;
    touch.l = on && Math.abs(a) > 118 ? 1 : 0;
    const up = Math.hypot(dx, dy) > 30 && a > 50 && a < 130 ? 1 : 0;
    if (up && !touch.u) pressed.hop = true;
    touch.u = up;
    touch.d = on && a < -38 && a > -142 ? 1 : 0;
    // petit coup sec vers le bas : roulade. Un geste lent ne fait que baisser Vincent.
    if (dy < 14) { flat = e.timeStamp; rolled = false; }
    else if (dy > 32 && !rolled) { rolled = true; if (e.timeStamp - flat < 170) pressed.roll = true; }
  };
  const endStick = e => {
    if (e.pointerId !== sid) return;
    sid = null; touch.l = touch.r = touch.u = touch.d = 0; knob.style.transform = ''; stick.classList.remove('on');
  };
  const zone = $('stickzone');
  zone.addEventListener('pointerdown', e => {
    e.preventDefault(); SND.init(); sid = e.pointerId; try { zone.setPointerCapture(sid); } catch (x) {}
    const b = stick.getBoundingClientRect(); ox = b.left + b.width / 2; oy = b.top + b.height / 2;
    if (Math.hypot(e.clientX - ox, e.clientY - oy) > 70) { ox = e.clientX; oy = e.clientY; }
    stick.classList.add('on'); flat = e.timeStamp; rolled = false; moveStick(e);
  });
  zone.addEventListener('pointermove', e => { if (e.pointerId === sid) moveStick(e); });
  zone.addEventListener('pointerup', endStick); zone.addEventListener('pointercancel', endStick); zone.addEventListener('lostpointercapture', endStick);

  const btns = [...box.querySelectorAll('[data-a]')], pts = new Map();
  const nearest = e => {
    let best = null, bd = 1e9;
    for (const b of btns) { const r = b.getBoundingClientRect(); const d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) - r.width / 2; if (d < bd) { bd = d; best = b; } }
    return bd < 34 ? best.dataset.a : null;
  };
  const refresh = () => {
    const now = new Set(pts.values());
    for (const b of btns) {
      const a = b.dataset.a, on = now.has(a) ? 1 : 0;
      if (on && !touch[a]) pressed[a] = true;
      touch[a] = on; b.classList.toggle('on', !!on);
    }
  };
  box.addEventListener('pointerdown', e => { e.preventDefault(); SND.init(); try { box.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, nearest(e)); refresh(); });
  box.addEventListener('pointermove', e => { if (pts.has(e.pointerId)) { pts.set(e.pointerId, nearest(e)); refresh(); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, e => { pts.delete(e.pointerId); refresh(); });
  const az = $('aimzone'), as = $('aimstick'), ak = $('aimknob');
  let aid = null, cx = 0, cy = 0;
  const moveAim = e => {
    let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), m = 46;
    if (d > m * 1.5) { cx += dx * (1 - m * 1.5 / d); cy += dy * (1 - m * 1.5 / d); dx = e.clientX - cx; dy = e.clientY - cy; }
    const k = Math.min(1, m / (Math.hypot(dx, dy) || 1));
    ak.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    if (Math.hypot(dx, dy) > 12) { if (!stickAim.on) pressed.fire = true; stickAim.on = true; stickAim.x = dx; stickAim.y = dy; }
  };
  const endAim = e => { if (e.pointerId !== aid) return; aid = null; stickAim.on = false; ak.style.transform = ''; as.classList.remove('on'); };
  az.addEventListener('pointerdown', e => {
    e.preventDefault(); SND.init(); setMouse(false); aid = e.pointerId; try { az.setPointerCapture(aid); } catch (x) {}
    const b = as.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2;
    if (Math.hypot(e.clientX - cx, e.clientY - cy) > 70) { cx = e.clientX; cy = e.clientY; }
    as.classList.add('on'); moveAim(e);
  });
  az.addEventListener('pointermove', e => { if (e.pointerId === aid) moveAim(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) az.addEventListener(t, endAim);
  root.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  root.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
}

/* ---------- état ---------- */
const WEAPONS = {
  pistol: { name: 'PISTOLET', rate: .2, ammo: Infinity, mag: 12, reload: 1.1, speed: 660, n: 1, spread: 0, sound: 'pistol' },
  smg: { name: 'MITRAILLE', rate: .085, ammo: 160, mag: 30, reload: 1.4, speed: 740, n: 1, spread: .05, sound: 'smg' },
  shotgun: { name: 'POMPE', rate: .55, ammo: 30, mag: 6, reload: 1.6, speed: 620, n: 6, spread: .42, sound: 'shotgun', range: 260 },
};
const KINDS = {
  walker: { hp: 3, w: 28, h: 80, blood: '#8a3a3a' },
  rat: { hp: 1, w: 50, h: 40, blood: '#b4303a' },
  cousin: { hp: 2, w: 48, h: 50, blood: '#b4303a' },
  bat: { hp: 1, w: 42, h: 38, blood: '#9a2430', fly: true },
  shield: { hp: 4, w: 34, h: 82, blood: '#c23a3a' },
  gunner: { hp: 3, w: 30, h: 82, blood: '#c23a3a' },
  sniper: { hp: 2, w: 34, h: 78, blood: '#c23a3a' },
  turret: { hp: 6, w: 34, h: 30, blood: '#ffb03a', fly: true, metal: true, fixed: true },
  draisine: { hp: 46, w: 104, h: 112, blood: '#ffb03a', heavy: true, metal: true },
  boss: { hp: 190, w: 120, h: 150, blood: '#b4303a', heavy: true },
};
Object.assign(KINDS, N2.KINDS, N3.KINDS);
/* trois difficultés : ce que dure une heure de maladie (× LEVEL.hour secondes), PV perdus par coup, attente entre deux attaques, vitesse des tirs, cousins qui jettent des pierres */
const LEVELS = {
  facile: { name: 'FACILE', easy: true, time: 1.6, hit: 9, wait: 1.35, shot: .85, stones: 0 },
  normal: { name: 'NORMAL', time: 1.15, hit: 11, wait: 1, shot: 1, stones: .5 },
  dur: { name: 'DUR', hard: true, time: .8, hit: 18, wait: .78, shot: 1.15, stones: .8 },
  cote: { name: 'RAGE', time: .9, hit: 13, wait: .85, shot: 1.08, stones: .9, pack: true },   // toute la bande est là ; s'ouvre avec un rang A
};
let D = LEVELS.normal; const PV = 100;
/* records : le meilleur temps et le meilleur rang de chaque difficulté, gardés sur l'appareil */
let best_ = {}; try { best_ = JSON.parse(localStorage.getItem('rg_best') || '{}') || {}; } catch (e) {}
const unlocked = () => Object.values(best_).some(b => b && 'SA'.includes(b.rank));
const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
/* les records du niveau 1 gardent leur nom d'avant */
const recordKey = () => (LEVEL.n > 1 ? 'n' + LEVEL.n + '_' : '') + Object.keys(LEVELS).find(k => LEVELS[k] === D);
function showRecord() {
  const id = recordKey(), b = best_[id], el = document.getElementById('record');
  el.textContent = b ? `RECORD ${clock(b.time)} · RANG ${b.rank}` : ''; document.querySelector('[data-level=cote]').hidden = !unlocked();
}
function setLevel(id) {
  if (!LEVELS[id] || (id === 'cote' && !unlocked())) id = 'normal'; D = LEVELS[id];
  try { localStorage.setItem('rg_level', id); } catch (e) {}
  for (const b of document.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', b.dataset.level === id);
  showRecord();
}
const TS = LEVEL.ts; let COLS, ROWS, LW, LH;

/* la grille : 1 = roche */
let grid;
const carve = ([c0, r0, c1, r1], v) => { for (let r = Math.max(0, r0); r < Math.min(ROWS, r1); r++) for (let c = Math.max(0, c0); c < Math.min(COLS, c1); c++) grid[r * COLS + c] = v; };
function digLevel() {
  COLS = LEVEL.cols; ROWS = LEVEL.rows; LW = COLS * TS; LH = ROWS * TS;
  grid = new Uint8Array(COLS * ROWS).fill(1);
  LEVEL.rooms.forEach(a => carve(a, 0)); LEVEL.blocks.forEach(a => carve(a, 1));
}
digLevel();
/* passer d'un niveau à l'autre : la roche, les lampes et le petit plan sont refaits */
function loadLevel(n) { if (!MAPS[n]) n = 1; if (LEVEL === MAPS[n]) return; LEVEL = MAPS[n]; digLevel(); if (lamps) makeLamps(); DECOR.load(LEVEL); preloadNext(LEVEL); }
/* les images du niveau suivant arrivent pendant qu'on joue celui-ci */
function preloadNext(L) { const n = MAPS[L.n + 1]; if (!n || L.test) return; const wait = () => { if (LEVEL !== L) return; if (DECOR.loaded(L)) DECOR.load(n); else setTimeout(wait, 800); }; setTimeout(wait, 800); }
const tileSolid = (c, r) => c < 0 || r < 0 || c >= COLS || r >= ROWS || grid[r * COLS + c] === 1;
const solidAt = (x, y) => tileSolid(Math.floor(x / TS), Math.floor(y / TS));
function los(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12);
  for (let i = 1; i < n; i++) if (solidAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  return true;
}
const px = c => c * TS;

const cart_floor = px(LEVEL.ride.row);
let state = 'title', T = 0, camX = 0, camY = 0, shake = 0, flashScreen = 0, hitstop = 0;
let P, enemies, shots, foes, parts, pickups, crates, texts, grenades, arena, arenaDone, waves, radioSeen, cage, npcs, checkpoint = 0, goT = 0, bossRef = null, banner = null, bannerSeen;
const newStats = () => ({ kills: 0, time: 0, falls: 0, saved: [], walkers: 0, heads: 0, parries: 0, pages: [], scenes: [], secrets: [] });
let stats = newStats(), barrels = [];
let lever = null, flood = null, goal = 0, lost = 0, best = 1e9;
let covers = [], embers = [], dark = 0, wasDark = false, gateK = 0, air = 0, airT = 0, denOpen = false, denT = 9, door = null, scene = null;
function setBlock(b, solid) { carve([b.col0 ?? b.col, b.r0, b.col1 ?? b.col + 1, b.r1], solid ? 1 : 0); }
const setGate = open => setBlock(LEVEL.gate, !open);
const outside = (x, y) => x > px(LEVEL.surface.col0) && x < px(LEVEL.surface.col1) && y < px(LEVEL.surface.row);
/* la maladie : les heures qui restent à Vincent. Elles descendent en jouant, jamais dans une scène, un menu ou la pause.
   Ce qui reste à la fin d'un niveau passe au suivant ; à zéro, tout recommence à Saint-Mandé. null = niveau d'essai, pas de temps. */
let hours = null, hours0 = null, hourPop = null, late = null, malaise = 0, fear = 0; const HOURS = 72;   // 72 unités = les 24 heures de l'histoire
function setHours(h) { hours = hours0 = LEVEL.test ? null : Math.min(HOURS, h); hourPop = null; }
function addHours(n) { if (hours === null) return; hours = Math.max(.02, Math.min(HOURS, hours + n)); hourPop = { v: n, t: 1.6 }; }
function saveLate(v) { try { v ? localStorage.setItem('rg_late', JSON.stringify(v)) : localStorage.removeItem('rg_late'); } catch (e) {} }
function runHours(dt) {
  if (hourPop && (hourPop.t -= dt) <= 0) hourPop = null;
  if (hours === null || P.dead) return;
  if (N3.cur.cured?.()) return;                             // l'antidote est pris : le compteur s'arrête
  hours -= dt / (LEVEL.hour * D.time) * (!LEVEL.warm && outside(P.x, P.y) ? .5 : 1);     // dehors, le froid calme la fièvre
  if (hours > 0) return;
  hours = 0; if (P.ground || P.climb || P.ride) { playScene('tard'); }
}
/* plus il est près de l'eau, plus l'image se resserre */
function runFear(dt) {
  malaise -= dt; let want = malaise > 0 ? 1 : 0;
  if (LEVEL.n === 2 && !P.dead) { for (const [a, b, r] of LEVEL.water) if (P.x > px(a) - 70 && P.x < px(b) + 70 && P.y > px(r) - 260 && P.y < px(r) + 80) want = 1; for (const [a, b, r] of LEVEL.shallow) if (P.x > px(a) && P.x < px(b) && Math.abs(P.y - px(r)) < 30) want = Math.max(want, .6); }
  fear += Math.sign(want - fear) * Math.min(Math.abs(want - fear), dt * 1.4);
}
let cart = null;                                          // la draisine que Vincent conduit
let pages = [], captives = [], platforms = [], ladders = [], movers = [], crumbles = [], lift = null, train = null, rocks = 0;

function newPlayer(x, y) {
  return { slide: 0, slideCd: 0, slideDir: 1, slid: new Set(), x, y, vx: 0, vy: 0, ground: true, on: null, climb: null, face: 1, aim: 0, hp: PV, parry: 0, rollBuf: 0, inv: 0, cd: 0, weapon: 'pistol', ammo: Infinity, clip: WEAPONS.pistol.mag, reload: 0, bombs: 8, crouch: false, ang: 0, recoil: 0, anim: 0, knife: 0, throwT: 0, ride: false, fling: 0, dead: 0, drop: 0, landed: 0, coyote: 0, buffer: 0, safe: { x, y } };
}
function makeEnemy(type, x, y, extra) {
  const k = KINDS[type];
  return Object.assign({ type, k, x, y, vx: 0, vy: 0, hp: k.hp, t: Math.random() * 3, st: 'go', s: 0, flash: 0, face: -1, dead: false, open: false, cd: .8 + Math.random(), awake: false, ground: true, a: Math.PI, burst: 0, recoil: 0, die: 0 }, extra);
}
function placedFoe([type, c, r, zone, side]) {
  if (type === 'turret') {
    const x = side === 1 ? px(c) + 16 : side === -1 ? px(c) - 16 : px(c);
    const y = side === 0 ? px(r) + 16 : px(r);
    return makeEnemy(type, x, y, { zone, side, a: side === 1 ? 0 : side === -1 ? Math.PI : -Math.PI / 2 });
  }
  const e = makeEnemy(type, px(c), px(r), { zone });
  if (type === 'cousin' && side === 0) { e.st = 'perch'; e.y = px(r) + 50; const Q = LEVEL.tuyaux ||= []; if (!Q.some(q => q[0] === e.x && q[1] === px(r))) Q.push([e.x, px(r)]); }   // il guette, accroché au plafond
  e.hx = e.x;
  if (e.k.fly) e.home = e.y;
  if (N3.KINDS[type]) N3.placed(e, side);
  return e;
}
function reset(cp = 0, keep = null) {
  checkpoint = cp;
  const [cc, cr] = LEVEL.checkpoints[cp];
  P = newPlayer(px(cc), px(cr));
  if (keep) { P.weapon = keep.weapon; P.ammo = keep.ammo == null ? Infinity : keep.ammo; P.bombs = Math.max(6, keep.bombs); fillClip(); }
  if (cp === 4 && LEVEL.n === 1 && stats.lever) { P.x = px(LEVEL.gate.back[0]); P.y = px(LEVEL.gate.back[1]); P.safe = { x: P.x, y: P.y }; }   // le levier est tiré : on reprend devant la porte, pas en bas de la montée
  if (cp) P.inv = 1.5;
  shots = []; foes = []; parts = []; pickups = []; texts = []; grenades = [];
  enemies = LEVEL.foes.filter(f => f[3] >= cp).map(placedFoe);
  if (D.pack) for (const f of LEVEL.foes) if (f[3] >= cp && f[0] === 'cousin') enemies.push(placedFoe([f[0], f[1] + 1.6, ...f.slice(2)]));
  crates = LEVEL.crates.map(([c, r, drop]) => ({ x: px(c) + 12, y: px(r), drop, hp: 2, flash: 0 }));
  platforms = LEVEL.platforms.map(([c0, r, c1]) => ({ x: px(c0), y: px(r), w: px(c1 - c0) }));
  ladders = LEVEL.ladders.map(([c, top, bot]) => ({ x: px(c), top: px(top), bot: px(bot) }));
  for (const l of ladders) platforms.push({ x: l.x - 18, y: l.top, w: 36, hidden: true });
  movers = LEVEL.movers.map(m => ({ ...m, cx: px(m.col), x: px(m.col), y: px(m.row), w: px(m.w), t: 0, dx: 0, dy: 0 }));
  const L = LEVEL.lift;
  lift = { x: px(L.col0), w: px(L.col1 - L.col0) + 22, y: px(L.bottom), top: px(L.top), bot: px(L.bottom), st: 'bot', t: 0, dx: 0, dy: 0 };
  if (cp >= LEVEL.at.lift) { lift.y = lift.top; lift.st = 'top'; }
  crumbles = LEVEL.crumbles.map(([c0, r, c1]) => ({ x: px(c0), y: px(r), y0: px(r), w: px(c1 - c0), st: 'ok', t: 0, vy: 0, dx: 0, dy: 0 }));
  const rd = LEVEL.ride;
  cart = { x: px(cp === LEVEL.at.cart ? rd.mid : rd.start), y: px(rd.row), vx: 0, vy: 0, st: 'idle', t: 0, spin: 0, chase: 0,
    walls: rd.walls.map(c => ({ x: px(c), hp: 4, flash: 0 })), beams: rd.beams.map(c => ({ x: px(c), hit: false })) };
  for (const [c, w] of rd.gaps) carve([c, rd.row, c + w, rd.row + 5], 0);
  if (cp === LEVEL.at.cart) { P.x = cart.x - 8; cart.chase = 1; }
  train = { st: 'idle', t: 2, x: 0, w: 290, h: 76 };
  arena = null; bossRef = null; waves = 0; dark = 0; wasDark = false; embers = [];
  covers = LEVEL.covers.map(([c, r]) => ({ x: px(c), y: px(r), hp: 10, flash: 0 }));
  arenaDone = new Set(LEVEL.arenas.filter(a => a.zone < cp || ((LEVEL.n > 1 || a.keep) && stats.done?.includes(a.key ?? a.zone))));   // au niveau 2, un combat gagné reste gagné
  const past = cp >= LEVEL.at.gate, pulled = past || !!stats.lever; gateK = past ? 1 : 0; setGate(past); lever = { x: px(LEVEL.lever.col), y: px(LEVEL.lever.row), on: pulled, t: 9 };
  flood = { y: px(LEVEL.flood.start), on: false };
  goal = cp ? Math.max(0, LEVEL.goals.findIndex(([c]) => c > LEVEL.checkpoints[cp][0])) : 0; lost = 0; best = 1e9;
  radioSeen = new Set(LEVEL.radio.slice(0, cp > 1 ? 1 : 0));
  air = LEVEL.surface.air; airT = 0; scene = null; document.body.classList.remove('scene');
  denOpen = cp >= LEVEL.at.den; denT = 9; setBlock(LEVEL.den, !denOpen);
  door = { open: 0, want: 0 }; setBlock(LEVEL.door, true);
  const colas = cp >= LEVEL.at.colas || stats.saved.includes('colas');
  cage = { x: px(LEVEL.cage.col), y: px(LEVEL.cage.row), hp: 8, open: colas, flash: 0, t: colas ? 9 : 0 };
  npcs = LEVEL.npcs.map(([c, r, spr, say_, reply]) => ({ reply, rt: 0, x: px(c), y: px(r), spr, line: say_, said: false }));
  captives = LEVEL.captives.map(([c, r, spr, drop], id) => ({ id, x: px(c), y: px(r), spr, drop, freed: stats.saved.includes(id), t: 9 }));
  pages = LEVEL.pages.map(([c, r, line], id) => ({ id, x: px(c), y: px(r) - 20, line, got: stats.pages.includes(id), t: 0 }));
  barrels = LEVEL.barrels.map(([c, r]) => ({ x: px(c) + 12, y: px(r), fuse: 0, gone: false }));
  secrets = LEVEL.secrets.map((s, id) => { const open = stats.secrets.includes(id); carve(s.room, open ? 0 : 1);
    return { ...s, id, x: px(s.col), y: px(s.r1), w: px(2), h: px(s.r1 - s.r0), hp: 7, flash: 0, open, t: 9 }; });
  bannerSeen = new Set(); banner = null; goT = 0; rocks = 0;
  camX = Math.max(0, Math.min(LW - W, P.x - W * .45)); camY = Math.max(0, Math.min(LH - H, P.y - H * .66));
  SND.stopLoops(); SND.listener(P.x); playPlace();
  if (LEVEL.n === 2) N2.reset(cp);
  OMB.reset(); N3.reset(cp); malaise = 0; fear = 0;
  /* là où la partie d'avant s'est arrêtée, un marcheur tourne, dans la veste de Vincent */
  let old = null; try { old = JSON.parse(localStorage.getItem('rg_late') || 'null'); } catch (e) {}
  if (old && old.m === LEVEL.n) enemies.push(makeEnemy('walker', old.x, old.y, { zone: 99, blue: true, said: true, hx: old.x }));
  if (!cp && LEVEL.intro) playScene(LEVEL.intro);
}

/* ---------- effets ---------- */
const snd = (name, x, opt) => SND.at(name, x, opt);          // un son qui vient d'un endroit
const GERBE = { sang: /^#(9a2430|b4303a|c23a3a|8a3a3a|b8323a|a01828)$/i, gerbe: /^#(8ac4cc|9fdce4|c8ecf0)$/i, eclat_pierre: /^#(b4a89c|8a8078|6d5a70|b7a0ba)$/i, eclat_bois: /^#(8a5a2c|b98446|7a5a3a)$/i };
function burst(x, y, n, color, sp = 120, grav = 500, life = .5, size = 2) {
  if (n > 5) for (const k in GERBE) if (GERBE[k].test(color) && OBJ.n(k)) { fx(k, x, y + (k === 'gerbe' ? 4 : 0), { life: k === 'sang' ? .27 : .42, vol: k !== 'gerbe' && !solidAt(x, y + 14), s: Math.min(1.6, .7 + n / 34), bas: k === 'gerbe' }); n = Math.ceil(n * .45); }
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, v = sp * (.3 + Math.random() * .9);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .4, g: grav, life: life * (.5 + Math.random()), color, size: Math.random() < .3 ? size + 1 : size });
  }
}
/* un effet animé PixelLab : il joue ses images une fois, puis s'efface */
const fx = (n, x, y, o = {}) => { if (OBJ.n(n) && parts.length < 420) parts.push({ fx: n, x, y, vx: 0, vy: 0, g: 0, life: o.life || .4, max: o.life || .4, s: o.s, flip: o.flip ?? Math.random() < .5, bas: o.bas, rot: o.rot, a: o.a, vol: o.vol }); };
const say = (x, y, text, t = 2.6) => texts.push({ x, y, text, t });
const onView = (x, y, m = 0) => x > camX - m && x < camX + W + m && y > camY - m && y < camY + H + m;
function boom(x, y, r, dmg, hurtsPlayer) {
  N2.noise(x, y, .8); OMB.blast(x, y, r);
  snd('boom', x); shake = Math.max(shake, 9); flashScreen = .12;
  const beau = OBJ.n('explosion'); parts.push({ ring: true, x, y, r, life: .3, max: .3 }); if (beau) { fx('explosion', x, y, { life: .62, s: Math.max(.8, r / 62) }); fx('explosion', x + r * .35, y - r * .3, { life: .8, s: Math.max(.5, r / 110) }); burst(x, y, 16, '#ffb03a', 170, 200, .5, 2); }
  else for (const [c, n, s] of [['#fff3b0', 14, 90], ['#ffb03a', 26, 160], ['#e0541c', 22, 130]]) burst(x, y, n, c, s, 80, .5, 4);
  if (!beau) burst(x, y, 14, '#4a4450', 60, -60, 1, 5);
  for (const e of enemies) if (!e.dead && Math.abs(e.x - x) < r + e.k.w / 2 && Math.abs((e.k.fly ? e.y : e.y - e.k.h / 2) - y) < r + e.k.h / 2) damage(e, dmg, x, true);
  if (dark > .3) dazzle(x, y);
  for (const w of cart.walls) if (w.hp > 0 && Math.abs(w.x - x) < r && Math.abs(cart_floor - 20 - y) < r) { w.hp = 0; breakWall(w); }
  for (const c of crates) if (Math.abs(c.x - x) < r && Math.abs(c.y - 16 - y) < r) c.hp = 0;
  for (const c of covers) if (c.hp > 0 && Math.abs(c.x - x) < r && Math.abs(c.y - 26 - y) < r) breakCover(c);
  for (const d of barrels) if (!d.gone && !d.fuse && Math.abs(d.x - x) < r + 14 && Math.abs(d.y - 18 - y) < r + 14) d.fuse = .14;
  if (!cage.open && Math.abs(cage.x - x) < r + 20 && Math.abs(cage.y - 50 - y) < r + 30) cage.hp = 0;
  const wall = crackAt(x, y, r * .8); if (wall) openSecret(wall);
  if (hurtsPlayer && Math.abs(P.x - x) < r * .8 && Math.abs(P.y - 40 - y) < r) hurt(1);
}

/* dans le noir, une explosion éclaire la salle : les Cousins s'enfuient, les gardes n'y voient plus */
function dazzle(x, y) {
  embers.push({ x, y, t: 1.8 });
  for (const e of enemies) {
    if (e.dead || Math.hypot(e.x - x, e.y - 40 - y) > 330) continue;
    if (e.type === 'cousin' && e.st !== 'perch') { e.st = 'flee'; e.s = 1.4 + Math.random() * .5; e.fleeDir = e.x < x ? -1 : 1; snd('squeak', e.x); }
    else if (e.type === 'gunner' || e.type === 'shield' || e.type === 'sniper') e.cd = Math.max(e.cd, 1.6);
  }
}

/* ---------- murs fissurés : quelques balles, la clé ou une grenade, et la réserve s'ouvre ---------- */
let secrets = [];
const crackAt = (x, y, m = 8) => secrets.find(s => !s.open && x > s.x - m && x < s.x + s.w + m && y > s.y - s.h - m && y < s.y + m);
function hitCrack(s, n, x, y) {
  s.hp -= n; s.flash = .08; burst(x, y, 6, '#b7a0ba', 110, 500, .4); snd('crack_hit', x);
  if (s.hp <= 0) openSecret(s);
}
function openSecret(s) {
  s.open = true; s.t = 0; carve(s.room, 0); stats.secrets.push(s.id);
  shake = Math.max(shake, 8); snd('secret_open', s.x);
  for (let i = 0; i < 26; i++) parts.push({ x: s.x + Math.random() * s.w, y: s.y - Math.random() * s.h, vx: (Math.random() - .5) * 240, vy: -60 - Math.random() * 190, g: 800, life: .6 + Math.random() * .7, color: ['#8a7c70', '#6d5a70', '#b7a0ba', '#3a2e38'][i % 4], size: 3 + i % 5 });
  burst(s.x + s.w / 2, s.y - 20, 16, '#6a5e68', 70, -40, 1.1, 6);
  for (const [c, kind] of s.loot) pickups.push({ x: px(c), y: s.y - 30, vy: -90, kind });
  say(s.x + s.w / 2, s.y - s.h - 14, 'RÉSERVE', 1.8);
}
/* ---------- dégâts ---------- */
/* la tête des hommes et des Cousins : [centre x, centre y, demi-largeur, demi-hauteur] */
function headOf(e) {
  if (N3.KINDS[e.type]) return N3.head(e);
  if (e.type === 'gunner' || e.type === 'shield') return [e.x + e.face * 4, e.y - 79, 13, 11];
  if (e.type === 'sniper') return [e.x + e.face * 4, e.y - 67, 13, 11];
  if (e.type === 'cousin') return e.st === 'perch' ? [e.x + e.face * 24, e.y - 4, 13, 11] : [e.x + e.face * 24, e.y - (e.leap ? 42 : 46), 13, 11];
  return null;
}
/* balle dans la tête : dégâts triplés, et un garde tombe toujours */
function headshot(e, b) {
  const [hx, hy] = headOf(e), man = e.type !== 'cousin';
  if (damage(e, man ? 9 : b.dmg * 3, P.x, false)) return true;
  stats.heads++; hitstop = Math.max(hitstop, .05); SND.play('head'); const cas = man && e.dead && (e.type === 'gunner' || e.type === 'sniper' || e.type === 'shield') && (!ATLAS.Ga_aim_0 || MAL.letter(e) === 'a'); if (cas) snd('helmet', hx);
  parts.push({ star: true, x: hx, y: hy, life: .22, max: .22 });
  burst(hx, hy, 9, e.k.blood, 170, 600, .45); burst(hx, hy, 5, '#fff3b0', 190, 300, .2);
  if (cas) parts.push({ helmet: true, x: hx, y: hy - 8, vx: Math.sign(b.vx || 1) * (70 + Math.random() * 60), vy: -260, g: 700, life: 1.5, spin: 0 });
}
function damage(e, dmg, fromX, heavy) {
  if (e.dead) return;
  e.awake = true; e.hit = true;
  // le bouclier arrête les balles de face : clé, grenade, glissade ou tir dans le dos
  if (e.type === 'shield' && !heavy && e.st !== 'shoot' && !(e.open > 0) && (fromX - e.x) * e.face > 0 && P.y > e.y - 90) { snd('shieldhit', e.x); burst(e.x + e.face * 20, e.y - 46, 4, '#d8f0ff', 140, 300, .25, 1); return true; }
  if (e.type === 'boss' && !heavy && !e.open) dmg *= .55;
  dmg *= OMB.sneak(e);
  if (N2.KINDS[e.type]) { dmg *= N2.armor(e, fromX); if (!dmg) return true; }
  if (N3.KINDS[e.type]) { dmg *= N3.armor(e, fromX, heavy, dmg); if (!dmg) return true; }
  const before = e.hp;
  e.hp -= dmg; if (e.type === 'eel') e.hp = Math.max(1, e.hp); e.flash = e.k.heavy ? .03 : .07;
  if (e.type === 'boss') for (const mark of [2 / 3, 1 / 3]) if (before > e.k.hp * mark && e.hp <= e.k.hp * mark) { pickups.push({ x: arena.x0 + (arena.x1 - arena.x0) * .3, y: arena.floor - 260, vy: 0, kind: 'heart' }); pickups.push({ x: arena.x0 + (arena.x1 - arena.x0) * .55, y: arena.floor - 260, vy: 0, kind: mark > .5 ? 'grenades' : 'smg' }); }
  if (!e.k.heavy && !e.k.fixed && heavy && !solidAt(e.x + Math.sign(e.x - fromX) * 24, e.y - 20)) e.x += Math.sign(e.x - fromX) * 8;
  if (e.hp <= 0) kill(e);
  else if (e.k.metal) snd('hit_metal', e.x), burst(e.x, e.y - (e.k.fly ? 0 : 30), 2, '#ffd050', 120, 400, .2, 1);
}
/* un corps du bestiaire qui finit au sol y reste un moment, puis s'efface */
const couche = e => !!N3.KINDS[e.type] && !e.k.fly && !e.k.fixed && !e.k.heavy;
function kill(e) {
  e.dead = true; e.die = 0; if (e.type === 'walker') stats.walkers++; else stats.kills++; if (e.blue) saveLate(null);
  e.vx = (e.x < P.x ? -1 : 1) * 60; e.vy = e.k.fly ? -180 : -90; texts = texts.filter(t => t.x === null || Math.abs(t.x - e.x) > 34 || Math.abs(t.y - e.y + 95) > 50);   // les mots s'arrêtent avec lui
  burst(e.x, e.y - (e.k.fly ? 0 : e.k.h * .55), e.k.heavy ? 90 : 16, e.k.blood, e.type === 'boss' ? 260 : 140);
  snd('die', e.x, { who: e.type });
  if (e.type === 'turret') boom(e.x, e.y, 34, 0, false);
  if (N3.KINDS[e.type]) N3.killed(e);
  if (e.type === 'draisine') { shake = 12; pickups.push({ x: e.x - 20, y: e.y - 60, vy: -200, kind: 'heart' }); }
  if (e.type === 'boss') { bossRef = e; hitstop = .25; shake = 14; SND.music(null); stats.kills--; foes = []; for (const o of enemies) if (o !== e && !o.dead && o.type === 'cousin' && arena && o.x > arena.x0) o.leave = true; }
  else if (e.drop) pickups.push({ x: e.x, y: e.y - 30, vy: -170, kind: e.drop });
  else if (e.loot) pickups.push({ x: e.x, y: e.y - 30, vy: -170, kind: 'grenades' });
  else if (e.type !== 'walker' && Math.random() < .1) pickups.push({ x: e.x, y: e.y - 30, vy: -150, kind: Math.random() < .5 ? 'grenades' : 'ammo' });
}
function hurt(n, force) {
  if (P.dead || ((P.inv > 0 || P.slide > 0) && !force) || state !== 'play') return;
  P.hp = Math.max(0, P.hp - Math.max(1, Math.round(n * D.hit))); P.inv = 1.1;   // n = force du coup : 1 = une morsure
 shake = Math.max(shake, 5); flashScreen = .08; SND.play('hurt');
  burst(P.x, P.y - 50, 10, '#e2443c', 120);
  if (P.hp <= 0) { P.dead = .001; P.vy = -260; P.vx = -P.face * 80; P.climb = null; stats.falls++; }
}

/* ---------- déplacements dans la roche ---------- */
/* b.x = centre, b.y = pieds. Les planches ne retiennent que par-dessus. */
function moveBody(b, dt, hw, h, oneWay) {
  const res = { wall: false, floor: null };
  if (b.vx) {
    b.x += b.vx * dt;
    const edge = b.x + Math.sign(b.vx) * hw, c = Math.floor(edge / TS);
    for (let r = Math.floor((b.y - h) / TS); r <= Math.floor((b.y - 1) / TS); r++) if (tileSolid(c, r)) {
      b.x = b.vx > 0 ? c * TS - hw - .01 : (c + 1) * TS + hw + .01; res.wall = true; break;
    }
  }
  const oldY = b.y;
  b.y += b.vy * dt;
  const c0 = Math.floor((b.x - hw + 1) / TS), c1 = Math.floor((b.x + hw - 1) / TS);
  if (b.vy >= 0) {
    const r = Math.floor(b.y / TS);
    if (oldY <= r * TS + 1) for (let c = c0; c <= c1; c++) if (tileSolid(c, r)) { b.y = r * TS; b.vy = 0; res.floor = 'rock'; break; }
    if (!res.floor && oneWay) for (const p of oneWay) if (b.x + hw * .6 > p.x && b.x - hw * .6 < p.x + p.w && oldY <= p.y + 1 - Math.min(0, p.dy || 0) && b.y >= p.y) { b.y = p.y; b.vy = 0; res.floor = p; break; }
  } else {
    const r = Math.floor((b.y - h) / TS);
    for (let c = c0; c <= c1; c++) if (tileSolid(c, r)) { b.y = (r + 1) * TS + h; b.vy = 0; break; }
  }
  return res;
}
const solids = () => platforms.concat(movers, lift, N2.solids(), N3.solids(), crumbles.filter(c => c.st === 'ok' || c.st === 'shake'));
/* y a-t-il quelque chose sous les pieds à cet endroit ? */
const footing = (x, y) => solidAt(x, y + 2) || platforms.some(p => x > p.x && x < p.x + p.w && Math.abs(p.y - y) < 3);

/* ---------- joueur ---------- */
const footOf = () => RIG.legs[legsName()];
function legsName() {
  if (P.climb) return Math.abs(P.vy) > 1 ? 'legs_cwalk' + (Math.floor(P.anim * 9) % 4) : 'legs_idle';
  if (!P.ground) return P.vy < 40 ? 'legs_jump' : 'legs_fall';
  if (P.crouch) return Math.abs(P.vx) > 10 ? 'legs_cwalk' + (Math.floor(P.anim * 7) % 4) : 'legs_crouch';
  if (Math.abs(P.vx) > 10) { const k = Math.floor(P.anim * 14) % 8; return 'legs_run' + (P.vx * P.face < 0 ? 7 - k : k); }
  return 'legs_idle';
}
const shoulder = () => ({ x: P.x + P.face * 2, y: P.y - footOf() - 20 });
/* au pouce ou à la manette, la visée glisse un peu vers le corps d'un ennemi proche de la ligne de tir ; jamais vers la tête */
function assist(a) {
  const s = shoulder(), off = (x, y) => { const d = Math.atan2(s.y - y, x - s.x) - a; return Math.atan2(Math.sin(d), Math.cos(d)); };
  let best = 0, bd = 1e9;
  for (const e of enemies) {
    if (e.dead || e.type === 'walker' || e.k.folk || !onView(e.x, e.y - 30, 10)) continue;
    const y = e.k.fly ? e.y : e.y - (e.type === 'boss' ? 70 : e.k.h * .48), dist = Math.hypot(e.x - s.x, y - s.y);
    if (dist < 40) continue;
    const h = headOf(e); if (h && Math.abs(off(h[0], h[1])) < h[3] / Math.hypot(h[0] - s.x, h[1] - s.y)) return a;   // le joueur vise la tête : on n'y touche pas
    const d = off(e.x, y); if (Math.abs(d) < Math.min(.22, .06 + 26 / dist) && Math.abs(d) < bd && los(s.x, s.y, e.x, y)) { bd = Math.abs(d); best = d; }
  }
  return a + best * .7;
}
/* direction visée en radians (0 = droite, PI/2 = haut), ou null sans visée libre */
function freeAim() {
  if (stickAim.on) return { a: assist(Math.atan2(-stickAim.y, stickAim.x)), fire: true };
  if (pad.x || pad.y) return { a: assist(Math.atan2(-pad.y, pad.x)), fire: true };
  if (mouse.on) { const s = shoulder(), tx = mouse.x + camX, ty = mouse.y + camY; return { a: Math.atan2(s.y - ty, tx - s.x), fire: mouse.down, tx, ty }; }
  return null;
}
function muzzle() {
  const m = RIG.muzzle[P.weapon + '_' + P.ang];
  return { x: P.x + P.face * m[0], y: P.y - footOf() + m[1] };
}
/* chargeur : P.ammo compte toutes les balles restantes, chargeur compris */
function fillClip() { P.clip = Math.min(WEAPONS[P.weapon].mag, P.ammo); P.reload = 0; }
function startReload() {
  if (P.reload > 0 || P.clip >= Math.min(WEAPONS[P.weapon].mag, P.ammo)) return;
  P.reload = WEAPONS[P.weapon].reload; SND.play('reload');
  /* le chargeur qui tombe : anim.js */
}
function fire() {
  const w = WEAPONS[P.weapon];
  if (N2.wrench(P.x + P.face * 34)) { P.knife = .24; P.cd = .3; return; }
  // ennemi au contact : coup de couteau
  const near = enemies.find(e => !e.dead && !e.k.fly && e.type !== 'walker' && !e.k.folk && (e.x - P.x) * P.face > -6 && Math.abs(e.x - P.x) < e.k.w / 2 + 34 && P.y > e.y - e.k.h && P.y - 40 < e.y);
  if (near && Math.abs(P.aim) <= 30) { P.knife = .24; P.cd = .26; SND.play('wrench'); snd(near.k.metal ? 'hit_metal' : 'hit_flesh', near.x); damage(near, LEVEL.claw || 4, P.x, true); burst(near.x - P.face * 8, P.y - 48, 6, near.k.blood, 110); return; }
  if (N3.nogun()) { P.knife = .24; P.cd = .3; SND.play('wrench'); return; }   // plus de balles : la clé
  if (P.reload > 0) return;
  if (P.clip <= 0) { startReload(); return; }
  P.cd = w.rate; P.recoil = .06; SND.play(w.sound); N2.noise(P.x, P.y, P.weapon === 'shotgun' ? .5 : P.weapon === 'smg' ? .13 : .38); OMB.shot(P.weapon === 'shotgun' ? 400 : 300);
  const m = muzzle(), a = P.aim * Math.PI / 180;
  for (let i = 0; i < w.n; i++) {
    const s = w.n > 1 ? (i / (w.n - 1) - .5) * w.spread : (Math.random() - .5) * w.spread;
    const dx = Math.cos(a + s) * P.face, dy = -Math.sin(a + s);
    shots.push({ x: m.x - dx * 14, y: m.y - dy * 14, vx: dx * w.speed + (P.ride ? cart.vx : 0), vy: dy * w.speed, d: 0, range: w.range ? w.range * (.85 + Math.random() * .3) : 900, dmg: 1, shell: P.weapon === 'shotgun' });
  }
  const dos = P.climb && !P.ride && RIG.muzzle['dos_' + P.weapon + '_' + P.ang]; parts.push({ muzzle: true, x: dos ? P.x + P.face * dos[0] : m.x, y: dos ? P.y - RIG.legs.legs_climb0 + dos[1] : m.y, a: P.face > 0 ? -a : Math.PI + a, life: .05, big: P.weapon === 'shotgun' });
  /* la douille : anim.js */
  if (P.weapon === 'shotgun') shake = Math.max(shake, 3);
  P.clip--;
  if (w.ammo !== Infinity && --P.ammo <= 0) { P.weapon = 'pistol'; P.ammo = Infinity; fillClip(); }
  else if (P.clip <= 0) startReload();
}
/* pierres et obus : un coup de clé au dernier moment les renvoie */
const chest = () => ({ x: P.x + P.face * 6, y: P.y - (P.crouch ? 28 : 46) });
function ripe(f) {
  if (!f.rock || f.back || f.fallIn > 0) return false;
  const c = chest(), dx = c.x - f.x, dy = c.y - f.y, d = Math.hypot(dx, dy), v = (f.vx * dx + f.vy * dy) / (d || 1);
  return d < 46 || (d < 150 && v > 60 && (d - 40) / v < .24);
}
function tryParry() {
  if (P.climb || !foes.some(ripe)) return false;
  P.knife = .24; P.parry = .26; P.cd = .26; SND.play('wrench');
  const w = crackAt(P.x + P.face * 34, P.y - 40, 10); if (w) hitCrack(w, 3, w.x < P.x ? w.x + w.w : w.x, P.y - 44);
  return true;
}
function sendBack(f) {
  const s = { x: f.x, y: f.y }, aim = P.aim * Math.PI / 180, ax = Math.cos(aim) * P.face, ay = -Math.sin(aim);
  let to = null, bs = 1e9;
  for (const e of enemies) if (!e.dead && e.type !== 'walker' && onView(e.x, e.y - 40, 40)) {
    const y = e.k.fly ? e.y : e.y - e.k.h * .5, d = Math.hypot(e.x - s.x, y - s.y), cos = ((e.x - s.x) * ax + (y - s.y) * ay) / (d || 1);
    const score = d - cos * 260 - (e.k.heavy ? 400 : 0); if (los(s.x, s.y, e.x, y) && score < bs) { bs = score; to = [(e.x - s.x) / d, (y - s.y) / d]; }
  }
  const [dx, dy] = to || [ax, ay];
  Object.assign(f, { back: true, g: 0, vx: dx * 700, vy: dy * 700, life: 1.4 }); if (dx) P.face = dx < 0 ? -1 : 1;
  stats.parries++; hitstop = Math.max(hitstop, .07); shake = Math.max(shake, 5); SND.play('parry');
  parts.push({ star: true, big: true, x: f.x, y: f.y, life: .28, max: .28 }); burst(f.x, f.y, 14, '#ffe9a0', 220, 300, .25);
}
const headBlocked = () => { for (const dx of [-9, 9]) if (solidAt(P.x + dx, P.y - 72)) return true; return false; };
/* la matière sous les pieds */
const floorSound = () => P.on === lift ? 'step_metal' : P.on && P.on !== 'rock' ? 'step_wood' : outside(P.x, P.y - 10) ? 'step_snow' : LEVEL.stations.some(s => s.tint >= 0 && P.x > px(s.col0) && P.x < px(s.col1) && Math.abs(P.y - px(s.row)) < 4) ? 'step_stone' : 'step_gravel';
/* le lieu où se trouve Vincent : son ambiance, sa musique */
const placeOf = () => { let z = 0; LEVEL.stations.forEach((s, i) => { if (P.x >= px(s.col0)) z = s.amb ?? i; }); return z; };
function playPlace() {
  const z = placeOf(); SND.amb(z);
  if (scene || P.dead || state === 'title') return;
  if (arena && bossRef && arena.def.boss) { SND.music(bossRef.dead ? null : 'boss'); return; }                      // le silence, puis la musique revient
  if (arena && enemies.some(e => e.type === 'draisine' && !e.dead)) { SND.music('boss'); return; }
  let m = LEVEL.music(z, denOpen, LEVEL.n === 2 ? N2.s : null);
  if (m === 'refuge') {                                   // le calme tient jusqu'au premier ennemi
    const cut = stats.loud ??= {}; if (!cut[z] && enemies.some(e => !e.dead && e.type !== 'walker' && !e.k.folk && Math.abs(e.x - P.x) < 300 && Math.abs(e.y - P.y) < 200)) cut[z] = true;
    if (cut[z]) m = LEVEL.track;
  }
  SND.music(m);
}
/* les sons qui durent, plus ou moins forts selon la distance */
function playLoops() {
  const near = (x, y, r = 420) => Math.max(0, 1 - Math.hypot(x - P.x, y - P.y) / r), on = (n, v) => SND.loop(n, v > .04, v);
  const foe = enemies.find(e => e.type === 'draisine' && !e.dead), live = !P.dead && !scene;
  SND.loop('dark_loop', dark > .3 && live, dark); SND.loop('gate_motor', live && !!arena && !!arena.def.hold, .8);
  SND.loop('breath', live && P.mask); SND.loop('lowair', live && P.mask && air < 12); SND.loop('heartbeat', live && P.hp <= 20);
  on('train', train.st === 'run' ? near(Math.max(train.x, Math.min(train.x + train.w, P.x)), px(LEVEL.train.row), 700) : 0);
  on('draisine', foe ? .4 + .6 * Math.min(1, Math.abs(foe.vx) / 250) : 0);
  SND.loop('cart_roll', !!P.ride && live, cart.y < cart_floor ? .15 : .35 + cart.vx / 600);
  on('flood', flood.on && flood.y > px(LEVEL.flood.top) ? near(P.x, flood.y, 500) : 0);
  on('elevator', lift.dy ? near(lift.x + 80, lift.y, 520) : 0);
  on('rail', Math.max(0, ...LEVEL.rails.map(r => r.ph > 1.9 ? near(px((r.col0 + r.col1) / 2), px(r.row), 340) : 0)) * .8);
  on('steam', Math.max(0, ...LEVEL.steam.map(q => q.ph > 1.9 ? near(px(q.col), px(q.row), 320) : 0)) * .7);
}
function roll(dir) {
  P.slide = .38; P.slideCd = .75; P.rollBuf = 0; P.slideDir = dir || P.face; P.face = P.slideDir; P.slid = new Set(); P.crouch = true; SND.play('slide');
}
/* aux commandes : droite pour pousser, gauche pour freiner, saut par-dessus les trous, bas sous les poutres */
function board() {
  P.ride = true; cart.st = 'run'; cart.vx = 60; P.climb = null; P.slide = 0; SND.play('cart_jump'); SND.play('lever');
  say(P.x, P.y - 110, 'EN ROUTE !', 1.4);
}
function updateRide(dt, dir, down) {
  const L = LEVEL.ride, floor = px(L.row), C = cart;
  const want = dir > 0 ? 335 : dir < 0 ? 145 : 250; C.vx += Math.max(-420 * dt, Math.min(240 * dt, want - C.vx)); C.t += dt; C.spin += C.vx * dt / 11;
  if (pressed.jump || pressed.hop) P.buffer = .14;
  const held_ = C.y >= floor && [-34, 34].some(o => solidAt(C.x + o, floor + 4));
  if (held_ && P.buffer > 0) { C.vy = -480; P.buffer = 0; SND.play('cart_jump'); burst(C.x, C.y, 10, '#ffd050', 120, 400, .3); }
  C.vy = Math.min(C.vy + 1300 * dt, 640);
  const up = C.y < floor; C.x += C.vx * dt; C.y += C.vy * dt;
  if (C.y >= floor && C.y < floor + 26 && [-34, 34].some(o => solidAt(C.x + o, floor + 4))) { if (up) { SND.play('clang', { vol: .6 }); shake = Math.max(shake, 4); burst(C.x + 34, floor, 8, '#ffd050', 130, 400, .3); } C.y = floor; C.vy = 0; }
  if (C.y > floor + 40) {                                // tombé dans le trou : la draisine repart de l'autre côté
    const g = L.gaps.find(([c, w]) => C.x > px(c) - 60 && C.x < px(c + w) + 60); burst(C.x, floor + 40, 30, '#7ab0bc', 230); shake = 12; SND.play('crack'); SND.play('splash'); hurt(1, true);
    if (g) C.x = px(g[0] + g[1]) + 46; C.y = floor; C.vy = 0; C.vx = 190; P.inv = 1.6;
  }
  if (Math.random() < C.vx / 700 && C.y === floor) parts.push({ x: C.x - 38, y: floor - 2, vx: -60 - Math.random() * 90, vy: -50 - Math.random() * 60, g: 400, life: .25, color: '#ffd050', size: 2 });
  const beat = Math.floor(C.t * (3 + C.vx / 40) / Math.PI); if (beat !== C.beat) { C.beat = beat; SND.play('cart_pump'); }
  P.crouch = down; P.ground = true; P.on = 'cart'; P.vx = 0; P.vy = 0; P.x = C.x - 8; P.y = C.y - 24; P.safe = { x: P.x, y: P.y };
  for (const w of C.walls) if (w.hp > 0 && C.x + 54 > w.x - 12 && C.x - 54 < w.x && C.y > floor - 42) { w.hp = 0; breakWall(w); C.vx *= .4; shake = 11; SND.play('cart_hit'); hurt(1); }
  for (const b of C.beams) if (!b.hit && Math.abs(b.x - P.x) < 16 && P.y - (P.crouch ? 50 : 76) < floor - 84) { b.hit = true; C.vx *= .7; shake = 9; SND.play('cart_hit'); SND.play('hit_metal'); hurt(1); burst(b.x, floor - 88, 10, '#ffd050', 150); }
  for (const e of enemies) if (!e.dead && !e.k.fly && Math.abs(e.x - C.x) < 58 && e.y > C.y - 34 && e.y < C.y + 20 && !(e.type === 'cousin' && !e.ground)) { damage(e, 9, C.x - 20, true); e.vx = 160; e.vy = -300; SND.play('cart_hit'); snd('hit_flesh', e.x); shake = Math.max(shake, 5); C.vx *= .93; }
  for (const c of crates) if (Math.abs(c.x - C.x - 40) < 26 && Math.abs(c.y - C.y) < 40) c.hp = 0;   // une caisse sur la voie : on la ramasse en passant
  const ch = L.chase[C.chase];
  if (ch && C.x > px(ch[0])) { C.chase++; SND.play('chatter'); for (let i = 0; i < ch[1]; i++) enemies.push(makeEnemy('cousin', camX - 30 - i * 80, floor, { awake: true, fast: true, face: 1, zone: 9, cd: .5 + i * .5 })); }
  if (C.x > px(L.end)) {                                 // le heurtoir : tout le monde descend
    P.ride = false; C.st = 'wreck'; C.t = 0; C.vx = 0; P.vy = -430; P.fling = .75; P.ground = false; P.on = null; P.inv = 1.4; shake = 14; SND.play('cart_break'); boom(C.x + 46, floor - 20, 60, 6, false);
  }
}
/* un couvert arrête les balles des deux camps, sauf celles tirées juste derrière */
const coverAt = (x, y, from) => covers.find(c => c.hp > 0 && Math.abs(x - c.x) < 15 && y > c.y - 58 && y < c.y && Math.abs(from - c.x) > 58);
function hitCover(c, n, x, y) { c.hp -= n; c.flash = .06; burst(x, y, 4, '#b09a70', 90, 500, .35); snd('cover_hit', x); if (c.hp <= 0) breakCover(c); }
function breakCover(c) { c.hp = 0; burst(c.x, c.y - 26, 26, '#b09a70', 170); burst(c.x, c.y - 14, 12, '#6a5a44', 120); snd('cover_break', c.x); }
const breakWall = w => { burst(w.x, px(LEVEL.ride.row) - 22, 26, '#a8743a', 190); burst(w.x, px(LEVEL.ride.row) - 12, 14, '#8a7c70', 130); snd('crate', w.x); };
function updatePlayer(dt) {
  if (P.dead) {
    if (P.ride) { P.ride = false; cart.st = 'wreck'; cart.t = 0; }
    P.dead += dt; P.vy = Math.min(P.vy + 1100 * dt, 620); moveBody(P, dt, 11, 30, solids()); P.vx *= .94;
    if (P.dead > 1.4) showOver();
    return;
  }
  P.inv -= dt; P.cd -= dt; P.recoil -= dt; P.knife -= dt; P.parry -= dt; P.rollBuf -= dt; P.throwT -= dt; P.drop -= dt; P.slide -= dt; P.slideCd -= dt; P.buffer -= dt; P.coyote -= dt; P.landed -= dt;
  const dir = (held('r') ? 1 : 0) - (held('l') ? 1 : 0), up = held('u'), down = held('d');

  // échelles
  let lad = P.climb;
  if (!lad && !P.ride) lad = ladders.find(l => Math.abs(P.x - l.x) < 20 && ((up && P.y > l.top + 2 && P.y <= l.bot + 4) || (down && P.y >= l.top - 2 && P.y < l.bot - 4)));
  if (lad && !P.climb && (up || down) && !pressed.jump && P.drop <= 0) { P.climb = lad; P.crouch = false; P.ground = false; P.vx = 0; P.vy = 0; if (down) P.y += 3; }

  P.crouch = !P.climb && ((down && P.ground) || (P.crouch && headBlocked()) || (P.slide > 0 && P.ground));
  // devant un conduit, Vincent se baisse tout seul
  if (!P.crouch && !P.climb && P.ground && dir && solidAt(P.x + dir * 15, P.y - 62) && !solidAt(P.x + dir * 15, P.y - 40) && !solidAt(P.x + dir * 15, P.y - 8)) P.crouch = true;
  P.vx = P.climb ? 0 : dir * (P.crouch ? 66 : 185);
  if ((P.fling -= dt) > 0) P.vx = 250;
  if (P.slide > 0) {                                    // glissade : rien ne le touche, il bouscule ce qu'il traverse
    P.vx = P.slideDir * (230 + 560 * P.slide);
    if (Math.random() < .6) parts.push({ x: P.x - P.slideDir * 10, y: P.y - 2, vx: -P.slideDir * 40, vy: -30 - Math.random() * 40, g: 200, life: .35, color: '#8a8090', size: 3 });
    for (const e of enemies) if (!e.dead && !e.k.fly && !e.k.fixed && !P.slid.has(e) && Math.abs(e.x - P.x) < e.k.w / 2 + 14 && Math.abs(e.y - P.y) < 30) { P.slid.add(e); damage(e, 2, P.x, true); SND.play('hit'); }
  }
  N3.move(dt, dir);
  const aim = freeAim();
  if (aim) {                                            // Vincent se tourne vers la cible, même en reculant
    const c = Math.cos(aim.a); if (Math.abs(c) > .06) P.face = c < 0 ? -1 : 1;
    P.aim = Math.asin(Math.max(-1, Math.min(1, Math.sin(aim.a)))) * 180 / Math.PI;
  } else {
    if (dir && !P.ride) P.face = dir; else if (P.ride && !(P.aim < 0)) P.face = 1;
    P.aim = mouse.on || P.climb ? 0 : up ? (dir ? 45 : 90) : (!P.ground && down) ? (dir ? -45 : -90) : 0;
  }
  P.ang = Math.round(P.aim / 15) * 15;

  if (pressed.reload) startReload();
  if (!P.ride && cart.st === 'idle' && P.x > cart.x - 30 && P.y > cart.y - 130 && P.x < cart.x + 200) board();
  if (P.ride) updateRide(dt, dir, down);
  else if (P.climb) {
    const l = P.climb;
    P.x += (l.x - P.x) * Math.min(1, dt * 20);
    P.vy = up ? -150 : down ? 170 : 0;
    P.y += P.vy * dt;
    if (pressed.jump) { P.climb = null; P.vy = -430; P.vx = dir * 185; P.drop = .25; }
    else if (P.y <= l.top) { P.y = l.top; P.vy = 0; P.climb = null; P.ground = true; }
    else if (P.y >= l.bot) { P.y = l.bot; P.vy = 0; P.climb = null; P.ground = true; }
    else if (dir && !up && !down) P.climb = null;
  } else {
    if (pressed.jump || pressed.hop) P.buffer = N2.haul() ? 0 : .12;
    if (pressed.roll) P.rollBuf = .16;
    if (P.ground) P.coyote = .1;
    if (P.buffer > 0 && P.coyote > 0) {
      if (down && P.on && P.on !== 'rock' && !(P.rollBuf > 0)) { P.drop = .25; P.y += 3; P.ground = false; P.on = null; }
      else if (down && P.ground && !(P.slideCd > 0)) roll(dir);
      else if (!(P.crouch && headBlocked())) { P.vy = -545; P.crouch = false; P.slide = 0; P.ground = false; P.on = null; }
      P.coyote = 0; P.buffer = 0;
    }
    if (P.rollBuf > 0 && P.ground && !(P.slideCd > 0)) roll(dir);
    P.vy = Math.min(P.vy + (!P.ground && Math.abs(P.vy) < 90 ? 750 : 1300) * dt, 620);
    const was = P.ground;
    if (P.on && P.on !== 'rock' && P.drop <= 0) { P.x += P.on.dx || 0; P.y += P.on.dy || 0; }
    if (arena) P.x = Math.max(arena.x0 + 14, Math.min(arena.x1 - 14, P.x));
    const res = moveBody(P, dt, 11, P.crouch ? 46 : 70, P.drop <= 0 ? solids() : null);
    P.ground = !!res.floor; P.on = res.floor;
    if (arena) P.x = Math.max(arena.x0 + 14, Math.min(arena.x1 - 14, P.x));
    if (!cage.open && Math.abs(P.x - cage.x) < 30 && Math.abs(P.y - cage.y) < 80) P.x = cage.x + (P.x < cage.x ? -30 : 30);
    if (P.ground && !was) { P.landed = .1; burst(P.x, P.y, 5, '#6a6272', 50, 200, .3); }
    if (P.on === 'rock' && footing(P.x - 24, P.y) && footing(P.x + 24, P.y)) P.safe = { x: P.x, y: P.y };
  }
  // l'eau qui monte
  for (const [c0, c1, row] of LEVEL.water) if (P.x > px(c0) && P.x < px(c1) && P.y > px(row) + 8) {
    burst(P.x, px(row), 24, '#8ac4cc', 170); SND.play('splash'); hurt(1, true);
    if (!P.dead) { P.x = P.safe.x; P.y = P.safe.y; P.vy = 0; P.inv = 1.6; }
  }
  P.anim += dt;
  // un pas par appui du pied, un barreau à la fois
  const beat = P.climb ? (P.vy ? Math.floor(P.anim * 4.5) : -1) : P.ground && !(P.slide > 0) && Math.abs(P.vx) > 10 ? Math.floor(P.anim * (P.crouch ? 7 / 2 : 14 / 4)) : -1;
  if (beat >= 0 && beat !== P.beat) SND.play(P.climb ? 'ladder' : floorSound()); P.beat = beat;
  if (P.reload > 0 && (P.reload -= dt) <= 0) { fillClip(); SND.play('ready'); }
  if (pressed.fire && tryParry()) {}
  else if (P.cd <= 0 ? held('fire') || pressed.fire || pad.fire || (aim && aim.fire) : pressed.fire && P.weapon === 'pistol' && P.cd <= WEAPONS.pistol.rate - .11) fire();
  if (pressed.bomb && P.bombs > 0 && P.throwT <= 0) {
    P.bombs--; P.throwT = .3; SND.play('throw');
    const gx = P.x + P.face * 6, gy = P.y - (P.crouch ? 40 : 70);
    let vx = P.face * (240 + Math.max(0, P.vx * P.face) * .7), vy = up && !mouse.on ? -430 : -250;
    if (aim && aim.tx !== undefined) {                  // à la souris, la grenade vise le curseur
      const d = Math.hypot(aim.tx - gx, aim.ty - gy), t = Math.max(.35, Math.min(.95, d / 330));
      vx = Math.max(-440, Math.min(440, (aim.tx - gx) / t)); vy = Math.max(-580, Math.min(320, (aim.ty - gy) / t - 450 * t));
    } else if (aim) { vx = Math.cos(aim.a) * 340; vy = -Math.sin(aim.a) * 340 - 150; }
    if (P.ride) vx += cart.vx;
    grenades.push({ x: gx, y: gy, vx, vy, t: 1.3, spin: 0 });
  }
}

/* ---------- ennemis ---------- */
function enemyShot(o) { foes.push(Object.assign({ vx: 0, vy: 0, g: 0, life: 4, r: 5 }, o)); }
/* tir droit vers Vincent */
function shootAt(x, y, speed, angle, o) { speed *= D.shot; N2.noise(x, y, .12); enemyShot(Object.assign({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed }, o)); }
const angleToP = (x, y) => Math.atan2(P.y - (P.crouch ? 26 : 42) - y, P.x - x);
function updateEnemy(e, dt) {
  const k = e.k;
  if (e.eaten && e.dead) { e.die = 9; return; }
  if (e.leave && !e.dead) { e.y -= 420 * dt; e.x += e.face * 60 * dt; e.leap = true; e.ground = false; e.t += dt; if ((e.gone = (e.gone || 0) + dt) > .9) { e.dead = true; e.die = 9; } return; }
  e.flash -= dt; e.t += dt; e.cd -= dt / D.wait; e.s -= dt; e.recoil -= dt;
  if (e.dead) {
    e.die += dt;
    if (e.type !== 'draisine' && e.type !== 'boss' && !k.fixed) { e.vy = Math.min(e.vy + (k.fly ? 700 : 1500) * dt, 560); if (k.fly) { e.x += e.vx * dt; e.y += e.vy * dt; } else { moveBody(e, dt, 8, 16, platforms); e.vx *= .95; } }
    return;
  }
  const dx = P.x - e.x, dy = P.y - e.y, ad = Math.abs(dx), dir = dx < 0 ? -1 : 1;
  const seen = onView(e.x, e.y - 30, -6);
  if (!e.awake) { if (!onView(e.x, e.y - 30, 20)) return; e.awake = true; e.cd = Math.max(e.cd, .7); }
  else if (!arena && !onView(e.x, e.y, 320)) return;
  const eyeY = k.fly ? e.y : e.y - 56;
  const sees = () => seen && !P.dead && los(e.x, eyeY, P.x, P.y - 40) && OMB.sees(e) && N3.sees(e);
  OMB.cousin(e);
  if (N2.KINDS[e.type]) N2.enemy(e, dt, dx, dy);
  else if (N3.KINDS[e.type]) { N3.enemy(e, dt, dx, dy); if (!k.body) return N3.touch(e); }
  else if (OMB.guard(e, dt, dx, dy)) {}
  else switch (e.type) {
    case 'walker':                                      // il tourne en rond et n'attaque pas : il bouscule
      if (N3.cur.march?.(e, dt, ad, dy, dir)) break;
      e.hx ??= e.x; if (!e.dirn) e.dirn = -1;
      if ((e.x - e.hx) * e.dirn > 58) e.dirn = -e.dirn;
      e.face = e.dirn; e.vx = e.dirn * 24;
      if (!P.dead && ad < 26 && Math.abs(dy) < 60 && !(P.slide > 0) && !solidAt(P.x + dir * 18, P.y - 30)) P.x += dir * 95 * dt;
      if (!e.said && !e.hit && ad < 70 && Math.abs(dy) < 60) { e.said = true; say(e.x, e.y - 96, '…Opéra.', 2.2); snd('present', e.x); }
      break;
    case 'rat': if (e.st === 'go') { e.face = dir; e.st = 'run'; } e.vx = e.face * 145; if ((e.x - P.x) * e.face > 190) e.face = -e.face; break;
    case 'cousin':                                      // babouin : il guette, bondit, vole et s'enfuit
      if (e.st === 'perch') { e.vx = e.vy = 0; if (ad < (P.ride ? 360 : 170) && dy > 0 && dy < 420) { e.st = 'go'; e.cd = .25; e.fast = P.ride; snd('chatter', e.x); burst(e.x, e.y - 40, 8, '#8c8a88', 60); } return; }
      if (e.st === 'flee') {
        e.face = e.fleeDir; e.vx = e.fleeDir * 215;
        if (e.ground && (solidAt(e.x + e.fleeDir * 30, e.y - 20) || !footing(e.x + e.fleeDir * 24, e.y))) { if (e.inArena || solidAt(e.x + e.fleeDir * 30, e.y - 120)) e.fleeDir = -e.fleeDir; else { e.vy = -480; e.ground = false; } }
        if (e.s <= 0) { if (!onView(e.x, e.y, 40) && !e.inArena) { e.dead = true; e.die = 9; return; } if (e.inArena) e.st = 'go'; }
      } else if (e.st === 'throw') {                        // il ramasse un caillou, se dresse et le lance
        e.vx = 0; e.face = dir;
        if (e.s <= 0) { const t = .85, y0 = e.y - 50; enemyShot({ x: e.x + dir * 20, y: y0, vx: (P.x - e.x - dir * 20) / t, vy: (P.y - 42 - y0 - 320 * t * t) / t, g: 640, rock: true, junk: 0, r: 8 }); snd('throw', e.x); e.st = 'go'; e.cd = 1.6 + Math.random(); }
      } else if (e.ground) {
        if (e.cd <= 0 && ad > 170 && ad < 420 && Math.abs(dy) < 220 && Math.random() < D.stones && sees()) { e.st = 'throw'; e.s = .5; snd('squeak', e.x); break; }
        if (e.cd <= 0 && ad > 170) e.cd = .8;
        e.face = dir; e.vx = Math.abs(dy) < 260 ? dir * (ad < 30 ? 0 : 165) : 0;
        if (e.fast && P.ride) { e.face = 1; e.vx = Math.max(60, cart.vx + dir * Math.min(120, ad * .9)); if (!footing(e.x + 30, e.y)) { e.vy = -470; e.ground = false; e.leap = true; break; } }
        const wall = solidAt(e.x + dir * 30, e.y - 20);
        if (e.cd <= 0 && ((ad < 150 && ad > 40 && Math.abs(dy) < 70) || ((dy < -60 || wall) && ad < 260))) { const high = dy < -60 || wall; e.vy = high ? -520 : -330; e.vx = dir * (high ? 150 : 270) + (e.fast && P.ride ? cart.vx : 0); e.cd = 1.3 + Math.random() * .7; e.leap = true; e.ground = false; snd('leap', e.x); }
      }
      break;
    case 'bat': {
      e.face = dir;
      const hy = e.home != null ? e.home : (e.home = e.y);
      if (e.st === 'go') {
        e.vx += (dir * (ad > 60 ? 88 : 20) - e.vx) * dt * 1.5;
        const want = Math.max(hy - 60, Math.min(hy + 90, P.y - 135)) + Math.sin(e.t * 3) * 22;
        e.vy = (want - e.y) * 2;
        if (e.cd <= 0 && ad < 240 && Math.abs(dy) < 260 && sees()) {
          if (Math.random() < .4) { e.st = 'dive'; e.s = .9; const a = angleToP(e.x, e.y); e.vx = Math.cos(a) * 220; e.vy = Math.sin(a) * 220; snd('bat', e.x); }
          else { shootAt(e.x, e.y, 200, angleToP(e.x, e.y), { color: '#d6dc7a', r: 5 }); snd('spit', e.x); e.cd = 1.9; }
        }
      } else { e.vy -= 260 * dt; if (e.s <= 0) { e.st = 'go'; e.cd = 1.4; } }
      if (!solidAt(e.x + e.vx * dt + Math.sign(e.vx) * 18, e.y)) e.x += e.vx * dt;
      if (!solidAt(e.x, e.y + e.vy * dt + Math.sign(e.vy) * 18)) e.y += e.vy * dt; else e.vy = 0;
      break;
    }
    case 'shield': {                                    // garde au bouclier : il avance, cogne, et ne se découvre que pour tirer
      e.turn = (e.turn || 0) - dt; if (dir !== e.face && e.turn <= 0) { e.face = dir; e.turn = .75; }
      if (e.open > 0) { e.open -= dt; e.vx = 0; break; }                // après son coup, il perd l'équilibre : son bouclier est baissé
      const near = Math.abs(dy) < 60;
      if (e.st === 'go') {
        e.vx = e.hop && !e.ground ? e.face * 130 : Math.abs(dy) < 100 && ad > 50 ? e.face * 42 : 0;
        if (e.ground) { e.hop = false; e.mur = e.vx && Math.abs(e.x - (e.px ?? e.x + 9)) < .2 ? (e.mur || 0) + dt : 0; if (e.mur > .8 && !tileSolid(Math.floor((e.x + e.face * 24) / TS), Math.floor((e.y - 60) / TS))) { e.mur = 0; e.hop = true; e.vy = -440; } } e.px = e.x;   // un muret l'arrête : il l'enjambe
        if (near && ad < 58 && dir === e.face && e.cd < .6) { e.st = 'bash'; e.s = .42; }
        else if (e.cd <= 0 && ad < 420 && sees()) { e.st = 'shoot'; e.s = .9; e.n = 0; snd('aim', e.x); }
      } else if (e.st === 'bash') { e.vx = e.s < .16 ? e.face * 170 : 0; if (e.s <= 0) { snd('shieldhit', e.x); if (near && Math.abs(dx) < 62) hurt(1); e.st = 'go'; e.cd = 1.1; e.open = .9; } }
      else {
        e.vx = 0; e.a = angleToP(e.x, e.y - 54);
        if (e.s < .45 && !e.n) { e.n = 1; e.recoil = .08; shootAt(e.x + Math.cos(e.a) * 24, e.y - 54 + Math.sin(e.a) * 24, 330, e.a, { bullet: true, r: 4 }); snd('rifle', e.x); }
        if (e.s <= 0) { e.st = 'go'; e.cd = 2.2; }
      }
      break;
    }
    case 'gunner':                                      // fusil : il épaule, puis lâche une rafale de trois balles
      if (e.st === 'go') {
        e.face = dir; e.vx = e.hold ? 0 : ad > Math.min(280, W * .4) && Math.abs(dy) < 100 ? dir * 55 : ad < 110 && Math.abs(dy) < 60 ? -dir * 45 : 0;
        e.a = angleToP(e.x, e.y - 54);
        if (e.cd <= 0 && Math.hypot(dx, dy) < 500 && sees()) { e.st = 'aim'; e.s = .5; snd('aim', e.x); }
      } else if (e.st === 'aim') { e.vx = 0; if (e.s <= 0) { e.st = 'burst'; e.burst = 3; e.s = 0; } }
      else {
        e.vx = 0;
        if (e.s <= 0) {
          shootAt(e.x + Math.cos(e.a) * 24, e.y - 54 + Math.sin(e.a) * 24, 330, e.a + (Math.random() - .5) * .08, { bullet: true, r: 4 });
          snd('rifle', e.x); e.recoil = .06; e.s = .13;
          if (--e.burst <= 0) { e.st = 'go'; e.cd = 1.7; }
        }
      }
      break;
    case 'sniper':
      e.vx = 0;
      if (e.st === 'go') { e.face = dir; if (e.cd <= 0 && sees()) { e.st = 'aim'; e.s = .85; snd('aim', e.x); } }
      else {
        if (e.s > .3) { e.a = angleToP(e.x, e.y - 64); e.face = dir; }
        if (e.s <= 0) { shootAt(e.x + Math.cos(e.a) * 34, e.y - 64 + Math.sin(e.a) * 34, 560, e.a, { tracer: true, r: 4 }); snd('snipe', e.x); e.st = 'go'; e.cd = 1.5; }
      }
      break;
    case 'turret': {
      const want = angleToP(e.x, e.y);
      let d = Math.atan2(Math.sin(want - e.a), Math.cos(want - e.a));
      e.a += Math.max(-1.7 * dt, Math.min(1.7 * dt, d));
      e.hot = Math.abs(d) < .18 && sees();
      if (e.cd <= 0 && e.hot) { shootAt(e.x + Math.cos(e.a) * 24, e.y + Math.sin(e.a) * 24, 290, e.a, { bullet: true, r: 4 }); snd('turret', e.x); e.cd = 1.35; e.recoil = .08; }
      return;
    }
    case 'boss': updateBoss(e, dt, dx, dir); break;
    case 'draisine': updateCart(e, dt); e.x += e.vx * dt; break;
  }
  if (e.type !== 'boss' && e.type !== 'draisine' && !k.fly && !N2.KINDS[e.type]) {
    if (e.leap && e.ground) e.leap = false;
    // ils ne se jettent pas dans le vide
    if (e.ground && e.vx && !e.leap && !footing(e.x + Math.sign(e.vx) * (arena && arena.def.garden ? 76 : 16), e.y)) e.vx = 0;   // au jardin, ils laissent la place de sauter le bassin
    e.vy = Math.min(e.vy + 1100 * dt, 600);
    const rat = e.type === 'rat', mv = moveBody(e, dt, rat ? 24 : 12, Math.min(70, k.h), platforms); e.ground = !!mv.floor;
    if (rat && mv.wall) e.face = -e.face;
    if (e.y > LH) e.dead = true, e.die = 9;
    for (const [c0, c1, row] of LEVEL.water) if (e.x > px(c0) && e.x < px(c1) && e.y > px(row) + 10) { e.dead = true; e.die = 9; burst(e.x, px(row), 20, '#8ac4cc', 150); }
  }
  // les renforts d'un combat fermé ne sortent pas de l'arène
  if (e.inArena && arena && e.type !== 'boss' && e.type !== 'draisine') e.x = Math.max(arena.x0 + 20, Math.min(arena.x1 - 20, e.x));
  if (N3.KINDS[e.type]) return N3.touch(e);
  // contact
  if (!P.dead && !k.fixed && e.type !== 'sniper' && e.type !== 'gunner' && e.type !== 'shield' && e.type !== 'walker' && e.type !== 'eel' && !(e.type === 'diver' && (e.st === 'stun' || e.st === 'under')) && e.st !== 'enter' && e.st !== 'flee' && !(e.type === 'boss' && (e.open || e.st === 'sit'))) {
    const ph = P.crouch ? 50 : 76, ey0 = k.fly ? e.y - k.h / 2 : e.type === 'draisine' ? e.y - 46 : e.type === 'boss' ? e.y - (e.st === 'dash' ? 84 : 116) : e.y - k.h, ey1 = k.fly ? e.y + k.h / 2 : e.y;
    if (Math.abs(e.x - P.x) < k.w / 2 + 6 && P.y > ey0 && P.y - ph < ey1) { if (e.type === 'cousin') grab(e, dir); else hurt({ rat: .6, bat: .6, fry: .6, diver: 1.3, boss: 1.6, draisine: 1.5 }[e.type] || 1); }
  }
}
/* un Cousin au contact : il arrache deux grenades et file, ou il mord */
function grab(e, dir) {
  if (P.inv > 0 || P.slide > 0) return;
  if (!e.loot && P.bombs > 0 && Math.random() < .6) {
    P.bombs = Math.max(0, P.bombs - 2); e.loot = true; e.st = 'flee'; e.s = 2.2; e.fleeDir = -dir; P.inv = .7;
    say(P.x, P.y - 100, 'VOLÉ !', 1.1); SND.play('steal'); burst(e.x, e.y - 30, 6, '#66884a', 90);
  } else { hurt(1.3); addHours(-1); stats.bites = (stats.bites || 0) + 1; }                      // sa morsure rapproche la fin
}
/* Le Préfet : immobile, puis il charge. Il est vulnérable quand il s'épuise. */
function updateBoss(e, dt, dx, dir) {
  const rage = e.hp < e.k.hp / 2, ad = Math.abs(dx), floor = arena ? arena.floor : e.y;
  if (!arena) return;
  const right = arena.x1 - 80, left = arena.x0 + 80;
  // trois temps : il charge ; puis il grimpe et lance le butin ; puis il charge dans le noir
  const ph = e.hp > e.k.hp * 2 / 3 ? 1 : e.hp > e.k.hp / 3 ? 2 : 3;
  if (ph !== (e.phase || 1)) { e.phase = ph; e.hung = 0; if (e.st !== 'leap' && e.st !== 'hang') { e.st = 'go'; e.cd = .5; } SND.play('boss_phase'); shake = 9; if (ph === 3) { SND.play('lights_out'); SND.music('boss_dark'); } }
  e.phase = ph;
  const wave = (v, life) => { for (const d of [-1, 1]) enemyShot({ x: e.x + d * 60, y: floor - 11, vx: d * v, wave: true, r: 11, life }); };
  e.open = false;
  if (e.st === 'sit') { e.vx = 0; e.face = dir; if (e.s <= 0) { e.st = 'dash'; e.s = 2.4; e.dash = dir; SND.play('charge'); } }
  else if (e.st === 'go') {
    e.face = dir; e.vx = ad > 150 ? dir * (rage ? 95 : 66) : 0;
    if (e.cd <= 0) {
      if (ph === 2 && !(e.hung > 0)) { e.hung = 2; e.st = 'climb'; e.side = P.x > (left + right) / 2 ? -1 : 1; e.vy = 0; SND.play('boss_climb'); return; }
      e.hung = (e.hung || 0) - 1;
      const r = ph === 3 ? Math.random() * .5 : Math.random();
      e.st = r < .36 ? 'sit' : r < .56 ? 'slam' : r < .78 ? 'rock' : 'leap'; e.s = e.st === 'sit' ? (rage ? .55 : .8) : e.st === 'leap' ? .6 : .7; e.done = false;
      if (e.st === 'leap') SND.play('roar'); if (e.st === 'sit') SND.play('aim');
    }
  } else if (e.st === 'dash') {                          // la charge : on glisse dessous ou on grimpe
    e.face = e.dash; e.vx = e.dash * (rage ? 470 : 390); shake = Math.max(shake, 2);
    if (Math.random() < .7) burst(e.x - e.dash * 50, floor, 2, '#8a7c70', 80, 300, .4);
    if ((e.dash > 0 && e.x >= right) || (e.dash < 0 && e.x <= left)) { e.x = e.dash > 0 ? right : left; e.vx = 0; if (ph === 3 && !e.twice) { e.twice = true; e.st = 'sit'; e.s = .5; shake = 10; SND.play('slam'); return; } e.twice = false; e.st = 'stun'; e.s = ph === 3 ? 2 : rage ? 1.3 : 1.7; shake = 12; SND.play('slam'); SND.play('stun'); burst(e.x + e.dash * 60, floor - 60, 24, '#8a7c70', 160); }
  } else if (e.st === 'climb') {                         // il court au mur et s'y hisse
    const wx = e.side > 0 ? right : left; e.face = e.side;
    if (Math.abs(e.x - wx) > 8) { e.vx = Math.sign(wx - e.x) * 330; }
    else { e.x = wx; e.vx = 0; e.y -= 300 * dt; if (Math.random() < .4) burst(e.x + e.side * 60, e.y - 60, 2, '#8a7c70', 80, 400, .4); if (e.y <= floor - 96) { e.y = floor - 96; e.st = 'hang'; e.s = 5.2; e.n = 0; SND.play('boss_hang'); if (enemies.filter(o => !o.dead && o !== e).length < 2) arena.queue.push({ t: .5, side: 't', type: 'cousin', x: (left + right) / 2, y: floor - 230 }); } }
  } else if (e.st === 'hang') {                          // accroché : une pluie de bagages, que la clé peut renvoyer
    e.vx = 0; e.face = -e.side; e.open = true;
    if (e.s < 4.6 - e.n * .95 && e.n < 4) {
      const t = .95, y0 = e.y - 90; e.n++; e.fling = .3;
      for (const o of e.n % 2 ? [0] : [-70, 70]) enemyShot({ x: e.x + e.face * 60, y: y0, vx: (P.x + o - e.x - e.face * 60) / t, vy: (P.y - 30 - y0 - 320 * t * t) / t, g: 640, rock: true, junk: e.n % 3, r: 9 });
      SND.play('luggage');
    }
    e.fling = (e.fling || 0) - dt;
    if (e.s <= 0) { e.st = 'leap'; e.done = true; e.vy = -260; e.vx = Math.max(-420, Math.min(420, (Math.max(left + 20, Math.min(right - 20, P.x)) - e.x) / .85)); SND.play('leap'); }
  } else if (e.st === 'slam') {
    e.vx = 0;
    if (e.s <= 0 && !e.done) { e.done = true; e.s = .85; shake = 11; SND.play('slam'); wave(rage ? 250 : 200, 2.4); burst(e.x + e.face * 60, floor, 22, '#8a7c70', 140); }
    else if (e.s <= 0) { e.st = 'go'; e.cd = rage ? .9 : 1.5; }
    if (e.done) e.open = true;
  } else if (e.st === 'rock') {                          // il lance ce que sa bande a volé
    e.vx = 0; e.face = dir;
    if (e.s <= 0 && !e.done) {
      e.done = true; e.s = .7;
      const t = 1.05, y0 = floor - 130, n = rage ? 4 : 3;
      for (let i = 0; i < n; i++) enemyShot({ x: e.x + e.face * 40, y: y0, vx: (P.x - e.x + (i - (n - 1) / 2) * 80) / t, vy: (P.y - 20 - y0 - 320 * t * t) / t, g: 640, rock: true, junk: i % 3, r: 9 });
      SND.play('luggage');
    } else if (e.s <= 0) { e.st = 'go'; e.cd = rage ? .8 : 1.3; }
    if (e.done) e.open = true;
  } else if (e.st === 'leap') {
    if (!e.done) { e.vx = 0; e.face = dir; if (e.s <= 0) { e.done = true; e.vy = -560; e.y -= 1; e.vx = Math.max(-360, Math.min(360, (Math.max(left + 20, Math.min(right - 20, P.x)) - e.x) / 1.12)); } }
    else {
      e.vy += 1000 * dt; e.y += e.vy * dt; e.face = e.vx < 0 ? -1 : 1;
      if (e.y >= floor) { e.y = floor; e.vx = 0; e.st = 'stun'; e.s = .9; shake = 13; SND.play('slam'); wave(200, rage ? 1.8 : 1); burst(e.x, floor, 34, '#8a7c70', 170); }
    }
  } else if (e.st === 'stun') {
    e.vx = 0; e.open = true;
    if (e.y < floor) { e.vy = Math.min(e.vy + 1100 * dt, 700); e.y = Math.min(floor, e.y + e.vy * dt); e.s = Math.max(e.s, 1.2); if (e.y >= floor) { shake = 13; SND.play('slam'); burst(e.x, floor, 30, '#8a7c70', 170); } }
    if (e.s <= 0) {
      e.st = 'go'; e.cd = rage ? .4 : .8;
      if (rage && enemies.filter(o => !o.dead && o !== e).length < 2) for (const x of [arena.x0 + 40, arena.x1 - 40]) enemies.push(makeEnemy('cousin', x, floor - 220, { awake: true, inArena: true, cd: 1 }));
    }
  }
  e.x = Math.max(left - 10, Math.min(right + 10, e.x + e.vx * dt));
}
/* demi-boss : une draisine blindée. Elle tire des obus (on peut les détruire) puis fonce : on saute par-dessus. */
function updateCart(e, dt) {
  const home = arena.x1 - 72, rage = e.hp < e.k.hp / 2;
  e.face = -1;
  if (e.st === 'enter') { e.vx = e.x > home ? -160 : 0; if (e.x <= home) { e.st = 'go'; e.cd = .9; e.n = 0; } }
  else if (e.st === 'go') {
    e.vx = (home - e.x) * 2;
    if (e.cd <= 0) {
      if (++e.n % 3 === 0) { e.st = 'rev'; e.s = .75; snd('horn', e.x); }
      else {
        const t = 1, y0 = e.y - 62;
        for (const o of rage ? [0, -90] : [0]) enemyShot({ x: e.x - 46, y: y0, vx: (P.x + o - e.x + 46) / t, vy: (P.y - 20 - y0 - 310 * t * t) / t, g: 620, rock: true, r: 9 });
        snd('cannon', e.x); shake = 3; e.cd = rage ? 1 : 1.4; e.recoil = .15;
      }
    }
  } else if (e.st === 'rev') { e.vx = 40; if (Math.random() < .5) burst(e.x + 30, e.y - 2, 2, '#ffd050', 110, 400, .3); if (e.s <= 0) e.st = 'ram'; }
  else if (e.st === 'ram') { e.vx = -(rage ? 350 : 290); if (Math.random() < .6) burst(e.x + 40, e.y - 2, 2, '#ffd050', 90, 400, .25); if (e.x <= arena.x0 - 90) { e.st = 'back'; e.x = arena.x1 + 130; } }
  else if (e.st === 'back') { e.vx = -180; if (e.x <= home) { e.st = 'go'; e.cd = .7; } }
}

function pullLever() {
  lever.on = true; lever.t = 0; stats.lever = true; SND.play('lever'); shake = 4;
  say(null, 0, 'LE COURANT REVIENT ↓', 2.4);
  for (const [type, c, r] of [['cousin', 272, 43], ['cousin', 280, 43]]) enemies.push(makeEnemy(type, px(c), px(r), { awake: true, zone: 4, home: px(r), hx: px(c) }));
}
/* captifs : on les libère d'un tir ou en les touchant */
function free(c) { if (!stats.saved.includes(c.id)) stats.saved.push(c.id);
  c.freed = true; c.t = 0; SND.play('pickup');
  say(c.x, c.y - 106, 'Merci !', 1.8);
  pickups.push({ x: c.x + 26, y: c.y - 40, vy: -170, kind: c.drop });
}

/* ---------- mécanismes ---------- */
function updateWorld(dt) {
  N2.update(dt); if (scene) return; N3.update(dt); if (scene) return;
  OMB.update(dt); if (state !== 'play') return;
  for (const m of movers) { m.t += dt; const x = m.cx + Math.sin(m.t * m.speed) * px(m.ax); m.dx = x - m.x; m.x = x; }
  // monte-charge : il part quand on monte dessus, et redescend tout seul
  const on = P.on === lift && !P.dead, L = lift;
  let vy = 0; L.t -= dt;
  if (L.st === 'bot') { if (on && L.t <= 0) { L.st = 'up'; snd('lift_start', L.x + 80); } else if (!on) L.t = .35; }
  else if (L.st === 'up') { vy = -(LEVEL.lift.speed || 210); if (L.y + vy * dt <= L.top) { vy = (L.top - L.y) / dt; L.st = 'top'; L.t = 1.4; snd('lift_stop', L.x + 80); } }
  else if (L.st === 'top') { if (on) L.t = 1.4; else if (L.t <= 0 || P.y > L.top + 80) L.st = 'down'; }
  else { vy = P.y > L.top + 80 ? 420 : 200; if (L.y + vy * dt >= L.bot) { vy = (L.bot - L.y) / dt; L.st = 'bot'; L.t = .35; } }
  L.dy = vy * dt; L.y += L.dy;
  // une ridelle empêche de tomber pendant la montée
  L.rider = L.st === 'up' && (on || (L.rider && P.y < L.y + 6)); if (L.rider && !P.dead) P.x = Math.max(L.x + 18, P.x);
  // planches pourries
  for (const c of crumbles) {
    if (c.st === 'ok' && P.on === c) { c.st = 'shake'; c.t = .5; SND.play('creak', { vol: .4 }); }
    else if (c.st === 'shake') { c.t -= dt; if (c.t <= 0) { c.st = 'fall'; c.t = 2.2; c.vy = 0; snd('plank_break', c.x); burst(c.x + c.w / 2, c.y, 10, '#8a6a48', 90); } }
    else if (c.st === 'fall') { c.t -= dt; c.vy += 900 * dt; c.y += c.vy * dt; if (c.t <= 0) { c.st = 'ok'; c.y = c.y0; } }
  }
  // rail électrique
  const cut = arena && arena.def.last && waves >= arena.def.waves.length;   // la draisine blindée passe : plus de courant
  for (const r of LEVEL.rails) {
    r.ph = cut ? 0 : (T + r.off) % 2.8;
    if (r.ph > 1.9 && !P.dead && P.x > px(r.col0) && P.x < px(r.col1) && P.y > px(r.row) - 8 && P.y < px(r.row) + 4) { hurt(1); P.vy = -300; P.ground = false; P.on = null; }
  }
  // vapeur
  for (const s of LEVEL.steam) {
    s.ph = (T + s.off) % 3;
    const x = px(s.col), y = px(s.row);
    if (s.ph > 1.9) { if (Math.random() < (OBJ.n('vapeur') ? .12 : .7) && onView(x, y, 40)) parts.push({ x: x + (Math.random() - .5) * 12, y: y - 4, vx: (Math.random() - .5) * 26, vy: -170 - Math.random() * 70, g: -40, life: .5 + Math.random() * .25, color: 'rgba(225,235,255,.55)', size: 7 }); if (!P.dead && Math.abs(P.x - x) < 18 && P.y > y - 108 && P.y < y + 8) hurt(1); }
  }
  // éboulis : la poussière prévient, puis la pierre tombe
  const rb = LEVEL.rubble;
  if (!P.dead && P.x > px(rb.col0) - 30 && P.x < px(rb.col1) + 30 && P.y > px(rb.ceil) + 120 && P.y < px(rb.floor)) {
    rocks -= dt;
    if (rocks <= 0) {
      rocks = 1.25;
      const x = Math.max(px(rb.col0) + 14, Math.min(px(rb.col1) - 14, P.x + (Math.random() - .5) * 150));
      const y = Math.max(px(rb.ceil) + 8, camY - 10);
      snd('rocks', x, { vol: .6 }); enemyShot({ x, y, vy: 0, g: 0, fallIn: .6, rock: true, r: 11, life: 4 });
    }
  }
  // le levier ouvre la porte du conduit (et réveille une embuscade)
  lever.t += dt;
  if (!lever.on && !P.dead && Math.abs(P.x - lever.x) < 30 && Math.abs(P.y - lever.y) < 60) pullLever();
  // le puits s'inonde : il faut monter plus vite que l'eau
  const fl = LEVEL.flood;
  if (!flood.on && !P.dead && P.x > px(fl.trigger) && P.x < px(fl.col1) && P.y > px(80)) { flood.on = true; malaise = 1.6; SND.play('water'); shake = 8; say(null, 0, 'L’EAU MONTE !', 2); }
  if (flood.on) {
    flood.y = Math.max(px(fl.top), flood.y - fl.speed * dt); if (flood.y > px(fl.top)) shake = Math.max(shake, 1);
    if (!P.dead && P.x > px(fl.col0) && P.x < px(fl.col1) && P.y > flood.y + 10) {
      burst(P.x, flood.y, 24, '#8ac4cc', 170); SND.play('splash'); hurt(1, true);
      if (!P.dead) { const [c, r] = LEVEL.checkpoints[5]; P.x = px(c); P.y = px(r); P.vy = 0; P.inv = 1.6; P.climb = null; flood = { y: px(fl.start), on: false }; }
    }
  }
  // dehors, le masque ne tient qu'un temps
  const wore = P.mask; P.mask = !P.dead && outside(P.x, P.y); if (!!wore !== P.mask && !P.dead) SND.play(P.mask ? 'mask_on' : 'mask_off');
  if (P.mask) { air -= dt; if (air <= 0) { air = 0; airT -= dt; if (airT <= 0) { airT = 2.6; hurt(1, true); say(P.x, P.y - 100, 'DE L’AIR !', 1); } } }
  else { air = Math.min(LEVEL.surface.air, air + dt * 14); airT = 0; }
  denT += dt;
  door.open += Math.sign(door.want - door.open) * Math.min(Math.abs(door.want - door.open), dt * .8);
  // passé la porte, elle se referme derrière lui
  if (door.want && P.x > px(LEVEL.door.col1) + 60 && !scene) playScene('fin');
  // la rame folle
  const tr = LEVEL.train, floor = px(tr.row), inZone = !P.dead && P.x > px(tr.col0) && P.x < px(tr.col1) && Math.abs(P.y - floor) < 150;
  if (train.st === 'idle') { if (inZone) { train.t -= dt; if (train.t <= 0) { train.st = 'warn'; train.t = 1.5; SND.play('horn'); } } }
  else if (train.st === 'warn') { train.t -= dt; shake = Math.max(shake, 1.5); if (train.t <= 0) { train.st = 'run'; train.x = px(tr.col1) + 60; } }
  else {
    train.x -= 520 * dt; shake = Math.max(shake, 2);
    const x0 = Math.max(train.x, px(208)), x1 = Math.min(train.x + train.w, px(tr.col1) + 40);
    if (!P.dead && P.x + 10 > x0 && P.x - 10 < x1 && P.y > floor - train.h + 6 && P.y - 60 < floor) { hurt(1); P.vy = -470; P.ground = false; P.on = null; }
    for (const e of enemies) if (!e.dead && !e.k.fly && e.x > x0 && e.x < x1 && Math.abs(e.y - floor) < 40) damage(e, 9, e.x + 1, true);
    if (train.x + train.w < px(208)) { train.st = 'idle'; train.t = 3.2; }
  }
}

/* ---------- monde ---------- */
function updateCamera(dt) {
  let tx = P.x - W * .5 + P.face * W * .1;
  let ty = P.y - H * (portrait ? .6 : .66);
  if (!P.ground && P.vy > 300) ty = P.y - H * .38;
  if (P.climb && P.vy > 0) ty = P.y - H * .45;
  if (P.ride) { tx = cart.x - W * .3 + cart.vx * .16; ty = px(LEVEL.ride.row) - H * .74; }
  if (arena) {
    const aw = arena.x1 - arena.x0;
    if (bossRef && !bossRef.dead) tx = Math.max(P.x - W * .78, Math.min(P.x - W * .22, (P.x + bossRef.x) / 2 - W / 2));   // Vincent reste toujours à l'écran
    const pad = arena.def.boss ? 60 : 0;                  // le Préfet s'accroche aux parois : on les montre
    tx = aw <= W ? arena.x0 + (aw - W) / 2 : Math.max(arena.x0 - pad, Math.min(arena.x1 + pad - W, tx));
    ty = arena.floor - H * (portrait ? .72 : document.body.classList.contains('touch') ? .7 : .8);
  }
  const afloat = N2.camera(); if (afloat) { tx = afloat[0] - W * .5; ty = afloat[1] - H * (portrait ? .62 : .74); }
  const led = N3.camera(); if (led) { tx = led[0] - W * .5; ty = led[1] - H * (led[2] || .66); }
  camX += (tx - camX) * Math.min(1, dt * 6);
  camY += (ty - camY) * Math.min(1, dt * 7);
  if (!P.dead) camY = Math.max(P.y - H + 36, Math.min(P.y - 110, camY));
  camX = Math.max(0, Math.min(LW - W, camX)); camY = Math.max(0, Math.min(LH - H, camY));
}
/* le prochain endroit à atteindre ; si le joueur tourne en rond, une flèche l'indique */
function updateGoal(dt) {
  const near = i => Math.abs(P.x - px(LEVEL.goals[i][0])) < 150 && Math.abs(P.y - px(LEVEL.goals[i][1])) < 120;
  for (let i = goal; i < LEVEL.goals.length - 1; i++) if (near(i) && (i !== LEVEL.leverGoal || lever.on)) { goal = i + 1; lost = 0; best = 1e9; }
  if (goal === LEVEL.leverGoal && lever.on) goal++;
  const d = Math.hypot(P.x - px(LEVEL.goals[goal][0]), P.y - px(LEVEL.goals[goal][1]));
  if (d < best - 40) { best = d; lost = 0; } else lost += dt;
}
/* une vague : [genre, d'où il vient, options]. 'l' / 'r' : les côtés ; 't' : le plafond ; [col, ligne] : une planche, un couvert */
function spawnWave(list, now) {
  if (arena.def.hold && D.hard) list = list.slice(0, 2);
  if (arena.def.last && D.hard && waves === 1) list = list.map((w, i) => i ? w : [w[0], w[1], { ...w[2], drop: 'heart' }]);   // en « dur », un cœur de plus à Nation
  if (D.pack) list = list.concat(list.filter(([t]) => t === 'cousin').slice(0, 2).map(() => ['cousin', 't']));
  list.forEach(([type, side, opt], i) => {
    const k = KINDS[type], off = i * 26;
    if (type === 'draisine') { const e = makeEnemy(type, arena.x1 + 90, arena.floor, { st: 'enter', awake: true, inArena: true }); SND.play('clang'); SND.play('brakes'); enemies.push(e); return; }
    if (type === 'boss') { const e = makeEnemy(type, arena.x1 - 170, arena.floor, { st: 'sit', s: 1.4, awake: true, inArena: true }); bossRef = e; SND.music('boss'); enemies.push(e); return; }   // il attend, assis
    if (k.boss) { const e = N3.spawn(type, arena); bossRef = e; enemies.push(e); banner = { text: k.label, t: 2.2 }; return; }
    let x, y = arena.floor - (k.fly ? 170 : 0);
    if (Array.isArray(side)) { x = px(side[0]); y = px(side[1]); }
    else if (side === 't') { const w = arena.x1 - arena.x0; x = arena.x0 + w * (.16 + .68 * ((i * .41 + waves * .29) % 1)); if (Math.abs(x - P.x) < 120) x += x < arena.x0 + w / 2 ? 170 : -170; y = arena.floor - 230; }
    else x = side === 'l' ? arena.x0 + 34 + off : arena.x1 - 34 - off;
    arena.queue.push({ t: now ? 0 : .45 + i * .22, side, type, x, y, opt });
    if (!now) snd('spawn_dust', x);
  });
  if (now) updateQueue(0);
}
/* chaque arrivée s'annonce : la poussière tombe, puis il saute */
function updateQueue(dt) {
  for (const q of arena.queue) {
    q.t -= dt;
    if (q.t > 0) { if (Math.random() < .5) parts.push({ x: q.x + (Math.random() - .5) * 34, y: q.side === 't' ? q.y - 40 : q.y - Math.random() * 70, vx: 0, vy: 50, g: 320, life: .5, color: '#b4a89c', size: 2 }); continue; }
    const top = q.side === 't', e = makeEnemy(q.type, q.x, q.y, Object.assign({ awake: true, inArena: true, cd: .9 + Math.random() * .6, ground: !top, hx: q.x, home: q.y }, q.opt));
    if (N3.KINDS[q.type]) N3.placed(e, q.opt?.chef ? 1 : 0);
    if (top && q.type === 'cousin') { e.leap = true; snd('chatter', q.x); }
    if (e.type === 'diver') bossRef = e;
    e.face = q.x < P.x ? 1 : -1; burst(q.x, e.y - 30, 14, '#8a7c90', 110); enemies.push(e); q.gone = true;
  }
  arena.queue = arena.queue.filter(q => !q.gone);
}
/* courtes scènes : on n'y touche à rien, une touche suffit pour les passer */
const SCENES = {
  depart: { dur: 6.4, cam: t => t < 2 ? [P.x / TS + 4, 86] : [12, 86], caption: t => t < 2.3 ? [BRIEF.ARRIVEE[1], ''] : null, low: true,
    at: [[.25, () => SND.play('drop')], [3, () => { npcs[0].said = true; say(npcs[0].x, npcs[0].y - 66, 'Tu siffles en rentrant ?', 1.9); }], [4.8, () => say(P.x, P.y - 100, 'Je siffle en rentrant.', 1.6)]] },
  marcheur: { dur: 3.2, cam: t => t < 2.6 ? [59, 41] : [54, 41],
    at: [[1.5, () => { const e = first(); if (e) { e.halt = 1; e.said = true; say(e.x, e.y - 96, '…Opéra.', 1.6); } }], [2.3, () => { const e = first(); if (e) e.halt = 0; }]] },
  yeux: { dur: 3.3, cam: () => [187, 52], dark: t => t < 2.4 ? .94 : .94 * (1 - (t - 2.4) / .5),
    at: [[0, () => SND.hush(1.5)], [.8, () => SND.play('chatter')], [1.7, () => SND.play('squeak')], [2.4, () => { SND.play('leap'); shake = 5; }]] },
  prefet: { dur: 4.2, cam: t => t < .5 ? [466, 88] : [489, 87], caption: t => t > 2.5 ? ['LE PRÉFET', ''] : null, low: true, still: { img: 'img/intro/prefet.png', t0: 1.7, t1: 2.3 },
    at: [[0, () => { SND.music(null); SND.hush(1.6); }], [1.7, () => { SND.play('roar'); shake = 6; }], [2.35, () => { shake = 10; SND.play('slam'); bossRef.pose = 'boss_up'; }]], end: () => { bossRef.pose = null; bossRef.s = .5; SND.music('boss'); } },
  /* le verre d'eau : un Mordu ne peut plus boire. world() dessine dans le décor, pendant la scène */
  nation: { dur: 8, cam: () => [P.x / TS + 3, 88], world: t => MAL.nation(t) || drawSorel(t), low: true,
    at: [[1.9, () => say(P.x + 74, P.y - 100, 'Bois.', 1.6)], [5.35, () => { shake = 3; }], [5.75, () => say(P.x + 80, P.y - 100, 'MORDU !', 1.6)]], end: () => say(null, 0, 'ATTEINDRE OPÉRA', 3) },
  /* plus de temps : il s'arrête, il se met à tourner */
  tard: { dur: 5, cam: () => [P.x / TS, P.y / TS - 2.5], world: t => { P.late = t; P.crouch = t > .7; if (t > 2.2) { P.crouch = false; P.face = MAL.turn(t) || (Math.floor((t - 2.2) / .7) % 2 ? 1 : -1); } },
    at: [[0, () => { P.climb = null; P.vx = 0; }], [1.2, () => say(P.x, P.y - 84, '…Zoé.', 1.8)]], end: () => showLate() },
  fin: { dur: 4.6, cam: () => [865, 88], caption: t => t > 1.7 ? ['LA PORTE EST FERMÉE.', ''] : null, low: true,
    at: [[.3, () => { door.want = 0; setBlock(LEVEL.door, true); SND.music(null); SND.play('door'); }], [1.5, () => { door.open = 0; SND.play('doorshut'); shake = 14; }]], end: () => showWin() },
};
const N2S = () => N2.s, folk2 = spr => N2S().folk.find(f => f.spr === spr);
Object.assign(SCENES, {
  foire: { dur: 5.4, cam: t => t < 2.6 ? [36, 26] : [30, 28], dark: t => Math.max(0, .96 - t * .6), caption: t => t < 2.6 ? [BRIEF.ARRIVEE[2], ''] : null, low: true,
    at: [[0, () => SND.play('doorshut')], [2.9, () => { npcs[0].said = true; say(npcs[0].x, npcs[0].y - 96, 'C’est par là. Je crois.', 2); }]] },
  marchetti: { dur: 5.4, cam: () => [106.5, 28],
    at: [[.4, () => SND.play('knock3')], [1.7, () => { folk2('marchetti').turn = true; }], [2.2, () => say(px(108), px(30) - 92, 'J’ai tout donné.', 1.4)], [3.7, () => say(px(108), px(30) - 92, 'N’y va pas.', 1.6)]] },
  regle: { dur: 4.7, cam: () => [217.5, 58], low: true, at: [], end: () => N2.lessonEnd() },
  marches: { dur: 5.4, cam: t => [262 + Math.max(0, Math.min(1, (t - .8) / 2.8)) * 12, t < .8 ? 86 : 86 - Math.min(1, (t - .8) / 2.8) * 46], caption: t => t < 2.4 ? ['REUILLY - DIDEROT', ''] : null, low: true,
    at: [[.2, () => SND.play('drop')], [3.6, () => say(px(276), px(38) - 66, 'Tu as bu, toi ?', 1.7)]] },
  awa: { dur: 5, cam: () => [563, 66], low: true,
    at: [[.3, () => SND.play('drop')], [1.7, () => say(P.x, P.y - 100, 'Personne ne nage.', 1.5)], [3.3, () => say(px(563), px(66) - 70, 'Moi, si.', 1.6)]], end: () => { N2S().awa.st = 'wait'; } },
  embarquement: { dur: 4.4, cam: t => [588 + t, 67], low: true,
    at: [[.3, () => SND.play('raft_creak')], [2.1, () => say(px(594), px(71) - 40, 'Rien qui pend. Pas un bruit.', 2.2)]] },
  silure: { dur: 4.8, cam: () => [600, 72], caption: t => t > 3.4 ? ['LE SILURE', ''] : null, low: true,
    at: [[0, () => { SND.music('silence'); SND.play('eel_pass'); }], [3.3, () => { const r = N2S().raft; shake = 10; SND.play('eel_bite'); burst(r.x - 168, px(71), 50, '#8ac4cc', 240, 700, .8, 3); }]] },
  /* Iris ouvre son sac pour compter. Milo voit le flacon avant tout le monde */
  finale: { dur: 8.2, cam: t => [t < 2.6 ? 814 : 816, 66], white: t => Math.max(0, (t - 6) / 1.6), world: t => MAL.theft(t) || drawTheft(t), low: true, caption: t => t > 6 ? ['MILO A PRIS L’ANTIDOTE.', ''] : null,
    at: [[0, () => { N2S().colas.on = false; }], [2.9, () => say(P.x, P.y - 100, 'MILO !', 1.2)], [4.3, () => say(N2S().awa.x, px(70) - 84, 'Après vingt heures, ça marche plus.', 2.4)]], end: () => showWin() },
});
Object.assign(SCENES, N3.scenes());
/* Sorel tend le verre, Vincent le lève, sa main tremble, le verre tombe */
function glass(x, y, full, rot = 0) { if (OBJ.mid(full ? 'verre_plein' : 'verre_vide', x, y - 1, { rot })) return; if (ATLAS.glass) return sprite(full ? 'glass' : ATLAS.glass_empty ? 'glass_empty' : 'glass', x, y, false, false, rot); ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); R(-4, -6, 8, 12, '#0d0b14'); R(-3, -5, 6, 10, '#c8e4ea'); if (full) R(-3, -2, 6, 7, '#5aa8c4'); R(-2, -4, 1, 8, '#ffffff'); ctx.restore(); }
function person(names, x, y, flip) { const n = names.find(k => ATLAS[k]); if (n) sprite(n, x, y, flip); }
/* dessin provisoire de la capitaine Sorel : manteau vert long, cheveux gris tirés, gants ; pieds en (x, y), 84 px de haut */
function sorelShape(x, y, dir, arm, walk) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(dir, 1); const s = walk ? Math.sin(T * 14) * 5 : 0, K = '#0d0b14';
  R(-8 + s, -16, 8, 16, K); R(1 - s, -16, 8, 16, K); R(-6 + s, -14, 5, 12, '#2a2630'); R(3 - s, -14, 5, 12, '#2a2630');
  R(-12, -62, 24, 50, K); R(-10, -60, 20, 46, '#2f5a3c'); R(-10, -60, 5, 46, '#24452e'); R(-10, -36, 20, 3, '#8a7450'); R(-2, -58, 2, 42, '#1c3624'); R(5, -34, 5, 8, '#8a7450'); R(-9, -61, 18, 5, '#3f7a50');
  R(-8, -83, 17, 22, K); R(-5, -78, 13, 15, '#d8b098'); R(-7, -82, 14, 7, '#a8a8b0'); R(-7, -78, 4, 11, '#a8a8b0'); R(-10, -76, 4, 6, '#8a8a94'); R(4, -74, 2, 2, K); R(3, -67, 4, 1, '#8a4a44');
  const a = arm === 'tend' ? [8, -54, 20, 7] : arm === 'ordre' ? [6, -60, 24, 7] : [4, -52, 8, 24]; R(a[0] - 1, a[1] - 1, a[2] + 2, a[3] + 2, K); R(...a, '#3f7a50'); if (arm) R(a[0] + a[2] - 5, a[1], 6, 7, '#1a1a1e'); else R(4, -30, 8, 5, '#1a1a1e');
  ctx.restore();
}
function drawSorel(t) {
  const y = P.y, out = Math.max(0, t - 4.3), x = P.x + 104 + out * 150, f = Math.floor(T * 9) % 6, tend = t > .5 && t < 1.7;
  if (!ATLAS.sorel0) sorelShape(x, y, out ? 1 : -1, out ? '' : t > 3.6 ? 'ordre' : tend ? 'tend' : '', out);
  else person(out ? ['sorel_w' + f, 'sorel_walk' + f, 'achard_r' + f] : t > 3.6 ? ['sorel_order0', 'sorel_order', 'achard_t0'] : tend ? ['sorel_glass0', 'sorel_glass', 'sorel_offer0', 'achard_t0'] : ['sorel0', 'sorel_i0', 'achard_i0'], x, y, !out);
  const k = Math.max(0, Math.min(1, (t - 1.7) / .5)), up = Math.max(0, Math.min(1, (t - 2.2) / .6)), sh = up > 0 && t < 3 ? Math.sin(T * 60) * 2 * up : 0, hx = P.x + 104 - 26, hy = y - 50, vx = P.x + 18, vy = y - 44 - up * 14;
  if (t < 1.7) glass(hx, hy, true); else if (t < 3) glass(hx + (vx - hx) * k + sh, hy + (vy - hy) * k + sh / 2, true); else if (t < 3.5) { const u = (t - 3) / .5; glass(vx, vy + (y - 6 - vy) * u * u, true, u * 2); }
  else for (let i = 0; i < 5; i++) R(P.x + 8 + i * 6, y - 3 - (i % 2) * 2, 4, 3, i % 2 ? '#c8e4ea' : '#8ac4cc');
}
function drawTheft(t) {
  const y = px(70), a = N2S().awa.x, bx = a - 14, f = Math.floor(T * 12) % 6;
  let x = px(800); if (t < 1.8) x = px(800); else if (t < 2.6) x = px(800) + (bx - 16 - px(800)) * (t - 1.8) / .8; else x = bx - 16 + (t - 2.6) * 210;
  person([t < 1.8 ? 'colas_i0' : 'colas_r' + f, 'colas0'], x, y, false);
  if (t > .6 && t < 2.6) { const k = Math.min(1, (t - .6) / .5), fy = y - 26 - k * 16; glowAt(BG.T.warm, bx, fy, k); flask(bx, fy); } else if (t >= 2.6) { flask(x + 14, y - 46); glowAt(BG.T.warm, x + 14, y - 46, .8); }
}
function flask(x, y) { if (ATLAS.it_antidote) return sprite('it_antidote', x, y); R(x - 4, y - 7, 8, 14, '#0d0b14'); R(x - 3, y - 4, 6, 10, '#f0e8d8'); R(x - 3, y - 1, 6, 7, '#d83a3a'); R(x - 2, y - 7, 4, 3, '#8a7450'); R(x - 2, y - 3, 1, 8, '#ffffff'); }
const first = () => enemies.find(e => e.type === 'walker' && !e.dead && Math.abs(e.x - px(60)) < 120);
const stills = {};
for (const d of Object.values(SCENES)) if (d.still) { const i = new Image(); i.src = d.still.img; stills[d.still.img] = i; }
function playScene(id) {
  const last = id === 'fin' || id === 'finale' || id === 'tard';
  if (stats.scenes.includes(id) && !last) return;
  if (!last) stats.scenes.push(id);
  document.body.classList.add('scene'); SND.stopLoops(); SND.play('bars');
  scene = { id, def: SCENES[id], t: 0, i: 0 }; P.vx = 0; P.climb = null; P.slide = 0; P.crouch = false; foes = []; shots = [];
}
function endScene() { const d = scene.def; scene = null; document.body.classList.remove('scene'); mouse.down = false; if (d.end) d.end(); }
function updateScene(dt) {
  const s = scene, d = s.def; s.t += dt; N2.lesson(s.t, dt);
  while (s.i < d.at.length && d.at[s.i][0] <= s.t) d.at[s.i++][1]();
  const [c, r] = d.cam(s.t), k = s.t <= dt && d.snap || d.cuts && d.cuts.some(q => s.t >= q && s.t - dt < q) ? 1 : Math.min(1, dt * 4);   // cuts : les instants où l'image change de lieu d'un coup
  camX += (Math.max(0, Math.min(LW - W, px(c) - W / 2)) - camX) * k; camY += (Math.max(0, Math.min(LH - H, px(r) - H * .5)) - camY) * k;
  P.anim += dt; P.inv = Math.max(P.inv, .3); if (P.ground) P.vy = 0;
  if (door) door.open += Math.sign(door.want - door.open) * Math.min(Math.abs(door.want - door.open), dt * .8);
  for (const e of enemies) {
    e.t += dt;
    if (s.id === 'marcheur' && e.type === 'walker' && !e.halt) { e.hx ??= e.x; e.dirn ||= -1; if ((e.x - e.hx) * e.dirn > 58) e.dirn = -e.dirn; e.face = e.dirn; e.vx = e.dirn * 24; e.x += e.vx * dt; } else if (s.id === 'marcheur') e.vx = 0;
  }
  if (s.t < .4) s.skip = false;
  if (d.prompt && !s.ok && s.t >= d.prompt[0]) {          // le jeu attend un geste : une touche, et la scène repart
    s.t = d.prompt[0]; s.wait = (s.wait || 0) + dt; if (s.wait > .35 && (pressed.jump || pressed.fire || pressed.bomb || s.skip) || d.auto && s.wait > d.auto) { s.ok = true; d.done?.(); } s.skip = false; return;
  }
  if (s.t > .4 && (pressed.jump || pressed.fire || pressed.bomb || s.skip) || s.t >= d.dur) { if (d.prompt && !s.ok) { s.t = d.prompt[0]; while (s.i < d.at.length && d.at[s.i][0] <= s.t) d.at[s.i++][1](); s.skip = false; } else endScene(); }
}
function updateArena(dt) {
  const a = arena.def; arena.t += dt; arena.clock += dt; updateQueue(dt);
  const left = arena.queue.length + enemies.filter(e => !e.dead && e.type !== 'fry' && !e.k.folk && ((e.inArena && Math.abs(e.y - arena.floor) < 420) || (!e.k.fixed && e.type !== 'walker' && e.x > arena.x0 && e.x < arena.x1 && Math.abs(e.y - arena.floor) < 120))).length;
  if (a.hold) { stats.gate = arena.clock; gateK = Math.min(1, arena.clock / a.hold); if (Math.random() < .12) burst(px(LEVEL.gate.col) + 12, px(LEVEL.gate.r0), 2, '#ffd050', 90, 400, .25); }
  const more = a.hold ? arena.clock < a.hold - 4 : waves < a.waves.length;
  // la vague suivante n'attend pas la fin de la précédente
  if (a.last) stats.wave = waves;                         // après une chute, on reprend une vague plus tôt, pas au début
  const alone = a.last && D.hard && waves === a.waves.length - 1;   // en « dur », la draisine arrive seule
  if (more && (left === 0 || !alone && ( (left === 1 && arena.t > 2) || (left <= (a.hold || a.last ? (D.hard ? 1 : 2) : 3) && arena.t > (a.hold ? 3.5 : a.pace || 9))))) { spawnWave(a.waves[waves % a.waves.length]); waves++; arena.t = 0; return; }
  if (a.hold ? arena.clock < a.hold : left > 0 || (a.boss && bossRef && !(bossRef.die > (a.valve || a.key ? 1 : 2)))) return;
  arenaDone.add(a); arena = null; goT = 3; if (LEVEL.n > 1 || a.keep) (stats.done ??= []).push(a.key ?? a.zone); SND.play('go');
  for (const e of enemies) e.inArena = false;             // ceux qui restent ne comptent pas dans le combat suivant
  if (a.hold) { gateK = 1; setGate(true); SND.play('gate_open'); say(null, 0, 'PORTE OUVERTE →', 2); }
  if (a.valve) { for (const e of enemies) if (e.type === 'fry' && e.x > px(a.col0) && e.x < px(a.col1)) kill(e); N2.openValve(); say(null, 0, 'VANNE OUVERTE →', 2.4); SND.play('gate_open'); }
  else if (a.key) {}
  else if (a.boss) { say(null, 0, 'LE PRÉFET S’ENFUIT', 2.4); denOpen = true; denT = 0; setBlock(LEVEL.den, false); SND.play('door'); }
  if (a.last) { door.want = 1; setBlock(LEVEL.door, false); SND.play('door'); shake = 8; }
}
function drawScene(k) {
  if (scene.def.white) R(0, 0, W, H, `rgba(240,246,255,${Math.min(1, scene.def.white(scene.t))})`);
  const s = scene, d = s.def, Wu = W / k, Hu = H / k, bar = Math.min(1, s.t * 5) * (portrait ? 34 : 26);
  if (d.dark) {                                         // le noir, puis les yeux qui s'allument un à un
    R(0, 0, W, H, `rgba(4,3,8,${Math.max(0, d.dark(s.t))})`);
    if (s.t < 2.5 && s.id === 'yeux') enemies.filter(e => e.type === 'cousin' && e.inArena && !e.dead).concat([[179, 50], [184, 47], [191, 49], [196, 46]].map(([c, r]) => ({ x: px(c), y: px(r) + 40, face: -1, fake: true }))).forEach((e, i) => {
      if (s.t < .4 + i * .22) return;
      const x = e.x - camX + (e.face || -1) * 22, y = e.y - camY - 40; if (Math.floor(s.t * 5 + i * 3) % 11 === 0) return;
      R(x - 7, y, 5, 5, '#ff9a20'); R(x + 3, y, 5, 5, '#ff9a20'); R(x - 5, y + 1, 2, 3, '#2a0a04'); R(x + 5, y + 1, 2, 3, '#2a0a04'); glowAt(BG.T.fire, x, y + 2, .4);
    });
  }
  const st = d.still, im = st && s.t >= st.t0 && s.t < st.t1 && stills[st.img];
  if (im && im.width) {                                 // gros plan, le temps d'un rugissement
    const u = (s.t - st.t0) / (st.t1 - st.t0), z = Math.max(W / im.width, H / im.height) * (1.05 + u * .35), jx = Math.sin(T * 70) * 4;
    R(0, 0, W, H, '#07060a'); ctx.drawImage(im, W / 2 - im.width * z / 2 + jx, H / 2 - im.height * z / 2, im.width * z, im.height * z);
  }
  ctx.save(); ctx.scale(k, k);
  R(0, 0, Wu, bar, '#000'); R(0, Hu - bar, Wu, bar, '#000');
  const c = d.caption && d.caption(s.t);
  if (c) { const y = d.low ? (c[1] ? Hu - bar + Math.min(18, bar * .56) : Hu - bar / 2 + 6) : Hu * .3; text(c[0], Wu / 2, y, 16, '#f4f1e6', 'center'); if (c[1]) text(c[1], Wu / 2, y + (d.low ? 11 : 20), 8, '#ffd860', 'center'); }
  if (d.prompt && s.t === d.prompt[0] && !s.ok) { const z = Math.floor(T * 3) % 3 ? 16 : 18; if (!OBJ.mid('ui_bandeau', Wu / 2, Hu * .3 - 5, { sx: .62 })) { R(Wu / 2 - 62, Hu * .3 - 17, 124, 25, '#0d0b14dd'); R(Wu / 2 - 62, Hu * .3 - 17, 124, 2, '#ff5a40'); R(Wu / 2 - 62, Hu * .3 + 6, 124, 2, '#ff5a40'); } text(d.prompt[1], Wu / 2, Hu * .3 + 1, z, '#ffd860', 'center'); }
  else if (s.t > .5) text('PASSER ›', Wu - 10 - safe.left / k, Hu - 10, 8, '#8a8494', 'right');
  ctx.restore();
}
function update(dt) {
  T += dt;
  if (scene) { for (const e of enemies) e.flash = Math.min(0, e.flash); updateScene(dt); return; }      // un garde touché ne reste pas tout blanc
  if (hitstop > 0) { hitstop -= dt; return; }
  stats.time += dt; runHours(dt); if (scene) return; runFear(dt);
  SND.listener(P.x); playPlace(); playLoops();
  updateWorld(dt);
  updatePlayer(dt);
  if (state !== 'play') return;
  updateCamera(dt);

  // combats fermés
  if (!arena) {
    for (const a of LEVEL.arenas) if (!arena && !arenaDone.has(a) && (!(a.hold || a.needLever) || lever.on) && P.ground && (a.valve ? P.y < px(a.row) + 4 : Math.abs(P.y - px(a.row)) < 4) && P.x > px(a.col0) + (a.boss ? 90 : a.zone === 6 ? 60 : 150) && P.x < px(a.col1) - (a.hold || a.valve ? 0 : 40)) {
      arena = { def: a, x0: px(a.col0), x1: px(a.col1), floor: px(a.row), queue: [], t: 0, clock: a.hold ? Math.min(stats.gate || 0, a.hold - 7) : 0 }; waves = a.last ? Math.max(0, (stats.wave || 0) - 2) : 0; goT = 0;   // la porte reste où elle en était
      if (a.zone > checkpoint) checkpoint = a.zone;   // on reprend à l'entrée du combat
      enemies = enemies.filter(e => e.dead || e.blue || e.k.fixed || Math.abs(e.y - arena.floor) > 200 || e.x < arena.x0 - 40 || e.x > arena.x1 + 40);
      if (a.hold) { SND.play('door'); shake = 5; say(null, 0, 'LA PORTE MONTE. TIENS !', 2.2); }
      if (a.scene && !stats.scenes.includes(a.scene)) { spawnWave(a.waves[waves++], true); playScene(a.scene); return; }
    }
  } else if (!P.dead) updateArena(dt);
  const want = Math.max(OMB.want(), arena ? (arena.def.dark ? .95 : bossRef && !bossRef.dead && bossRef.type === 'boss' && bossRef.phase === 3 ? (bossRef.st === 'stun' ? .35 : .93) : 0) : Math.max(N2.want(), N3.want()));
  embers = embers.filter(m => (m.t -= dt) > 0);
  if (want < .1 && wasDark && !P.dead) SND.play('lights_on');
  if (want > .1 && !wasDark && arena && arena.def.dark) SND.play('lights_out');
  wasDark = want > .1;
  dark = Math.max(0, Math.min(1, dark + Math.sign(want - dark) * Math.min(Math.abs(want - dark), dt * 2)));

  for (let i = checkpoint + 1; i < LEVEL.checkpoints.length; i++) { const z = LEVEL.checkpoints[i][2]; if (P.x >= px(z[0]) && P.x < px(z[2]) && P.y >= px(z[1]) && P.y <= px(z[3]) && P.ground) { checkpoint = i; say(P.x, P.y - 100, 'REPRISE', 1.2); SND.play('checkpoint'); } }
  for (const s of LEVEL.stations) if (P.x >= px(s.col0) && P.x < px(s.col1) && P.y <= px(s.row) + 10 && P.y > px(s.row) - (s.tall || 2.5) * TS && !bannerSeen.has(s)) { bannerSeen.add(s); banner = { text: s.name, t: 2.4 }; }
  for (const r of LEVEL.radio) if (!radioSeen.has(r) && Math.abs(P.x - px(r[0])) < 90 && Math.abs(P.y - px(r[1])) < 60) { radioSeen.add(r); texts = texts.filter(t => t.x !== null); say(null, 0, '📢 ' + r[2], 3.4); SND.play('megaphone'); }
  for (const n of npcs) if (!n.said && Math.abs(P.x - n.x) < 50 && Math.abs(P.y - n.y) < 40) { n.said = true; say(n.x, n.y - 100, n.line); }
  for (const n of npcs) if (n.said && n.reply && (n.rt += dt) > 2) { say(px(n.reply[0]), px(n.reply[1]) - 70, n.reply[2], 2); n.reply = null; }

  if (LEVEL.n === 1 && !arena && P.ground && P.x > px(52.5) && P.x < px(57) && Math.abs(P.y - px(44)) < 4 && !stats.scenes.includes('marcheur') && first()) { playScene('marcheur'); return; }
  updateGoal(dt);
  for (const e of enemies) updateEnemy(e, dt);
  const band = enemies.filter(e => e.type === 'cousin' && !e.dead && e.ground && e.st !== 'perch');
  for (const a of band) for (const b of band) if (a !== b && a.x <= b.x && Math.abs(a.x - b.x) < 44 && Math.abs(a.y - b.y) < 20) { const s = 70 * dt; if (!solidAt(a.x - 26, a.y - 20) && footing(a.x - 20, a.y)) a.x -= s; if (!solidAt(b.x + 26, b.y - 20) && footing(b.x + 20, b.y)) b.x += s; }
  enemies = enemies.filter(e => !e.dead || (e.type === 'boss' && arena) || e.die < (e.k.heavy ? 1.7 : couche(e) ? 1.6 : e.type === 'fry' || e.type === 'vautour' ? 1.2 : .8));

  // tirs du joueur
  for (const b of shots) {
      const steps = 3;
    for (let i = 0; i < steps && !b.gone; i++) {
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps; b.d += Math.hypot(b.vx, b.vy) * dt / steps;
      if (N2.bullet(b, true) || OMB.bullet(b) || N3.bullet(b)) { b.gone = true; break; }
      for (const e of enemies) {
        if (e.dead) continue;
        const k = e.k, y0 = k.fly ? e.y - k.h / 2 : e.y - k.h, y1 = k.fly ? e.y + k.h / 2 : e.y, hd = b.shell ? null : headOf(e);
        if (hd && Math.abs(b.x - hd[0]) < hd[2] && Math.abs(b.y - hd[1]) < hd[3] && onView(b.x, b.y, 4)) { b.gone = true; headshot(e, b); break; }
        if (b.x > e.x - k.w / 2 && b.x < e.x + k.w / 2 && b.y > y0 - 4 && b.y < y1 + 4 && onView(b.x, b.y, 4)) {
          b.gone = true; if (!damage(e, b.dmg, P.x, false)) { burst(b.x, b.y, 4, k.blood, 100, 500, .3); if (!k.metal) snd('hit_flesh', e.x); if (!e.dead && e.type in { gunner: 1, sniper: 1, shield: 1 }) snd('grunt', e.x); } break;
        }
      }
      for (const d of barrels) if (!b.gone && !d.gone && Math.abs(b.x - d.x) < 13 && b.y > d.y - 36 && b.y < d.y + 2) { b.gone = true; d.fuse = d.fuse || .01; }
      for (const c of crates) if (!b.gone && c.hp > 0 && Math.abs(b.x - c.x) < 16 && b.y > c.y - 34 && b.y < c.y + 2) { c.hp -= b.dmg; c.flash = .07; b.gone = true; burst(b.x, b.y, 4, '#a8743a', 90); snd('hit_wood', c.x); }
      if (!b.gone && !lever.on && Math.abs(b.x - lever.x) < 16 && b.y > lever.y - 50 && b.y < lever.y) { b.gone = true; pullLever(); }
      for (const w of cart.walls) if (!b.gone && w.hp > 0 && Math.abs(b.x - w.x) < 14 && b.y > cart_floor - 46) { b.gone = true; w.hp -= b.dmg; w.flash = .07; burst(b.x, b.y, 4, '#a8743a', 90); if (w.hp <= 0) breakWall(w); else snd('hit_wood', w.x); }
      for (const c of captives) if (!b.gone && !c.freed && Math.abs(b.x - c.x) < 20 && b.y > c.y - 84 && b.y < c.y) { b.gone = true; free(c); }
      if (!b.gone) { const c = coverAt(b.x, b.y, b.from ??= P.x); if (c) { b.gone = true; hitCover(c, b.dmg, b.x, b.y); } }
      if (!b.gone && !cage.open && Math.abs(b.x - cage.x) < 24 && b.y > cage.y - 96 && b.y < cage.y) { cage.hp -= b.dmg * .8; cage.flash = .07; b.gone = true; burst(b.x, b.y, 4, '#d8e0f0', 120, 500, .2, 1); snd('hit_metal', cage.x); }
      for (const f of foes) if (!b.gone && f.rock && !f.back && Math.hypot(b.x - f.x, b.y - f.y) < 14) { f.life = 0; b.gone = true; burst(f.x, f.y, 12, '#8a8078', 110); snd('hit_stone', f.x); }
      if (!b.gone && solidAt(b.x, b.y)) { b.gone = true; const w = crackAt(b.x, b.y, 6); if (w) { hitCrack(w, b.dmg, b.x, b.y); break; } burst(b.x - b.vx * .006, b.y - b.vy * .006, 3, '#8a7c70', 60); snd('hit_stone', b.x, { vol: .5 }); }
    }
    if (b.d > b.range || !onView(b.x, b.y, 30)) b.gone = true;
  }
  shots = shots.filter(b => !b.gone);

  // tirs ennemis
  for (const f of foes) {
    if (f.fallIn > 0) { f.fallIn -= dt; if (Math.random() < .5) parts.push({ x: f.x + (Math.random() - .5) * 16, y: f.y, vx: 0, vy: 60, g: 300, life: .5, color: '#b4a89c', size: 2 }); if (f.fallIn <= 0) f.g = 900; continue; }
    if (LEVEL.n === 2 && f.bullet && N2.bullet(f, false)) { f.life = 0; continue; }
    f.from ??= f.x; f.life -= dt; f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt;
    if (!f.wave && !f.back) { const c = coverAt(f.x, f.y, f.from); if (c) { f.life = 0; hitCover(c, f.rock ? 5 : 1, f.x, f.y); continue; } }
    if (P.parry > 0 && f.rock && !f.back && !P.dead) { const c = chest(); if (Math.hypot(f.x - c.x, f.y - c.y) < 50 + f.r) sendBack(f); }
    if (f.back) {                                         // la pierre repart d'où elle vient
      if (Math.random() < .8) parts.push({ x: f.x, y: f.y, vx: 0, vy: 0, g: 0, life: .2, color: '#ffd860', size: 4 });
      for (const e of enemies) if (!e.dead && e.type !== 'walker' && Math.abs(f.x - e.x) < e.k.w / 2 + f.r && f.y > (e.k.fly ? e.y - e.k.h / 2 : e.y - e.k.h) - f.r && f.y < (e.k.fly ? e.y + e.k.h / 2 : e.y) + f.r) {
        f.life = 0; damage(e, 7, f.x - f.vx * .1, true); burst(f.x, f.y, 16, '#8a8078', 150); snd('hit_stone', f.x); shake = Math.max(shake, 5);
        if (e.type === 'diver' && !e.dead) { e.st = 'stun'; e.s = 2.6; e.told = false; }
        if (e.type === 'boss' && !e.dead && e.st !== 'leap') { if (e.st === 'hang') e.vy = 0; e.st = 'stun'; e.s = 1; e.vx = 0; }
        break;
      }
      for (const c of crates) if (f.life > 0 && Math.abs(f.x - c.x) < 24 && Math.abs(f.y - c.y + 16) < 24) { c.hp = 0; f.life = 0; }
    }
    const ph = P.crouch || P.climb ? 50 : 72;
    if (!f.back && !P.dead && Math.abs(f.x - P.x) < f.r + 7 && f.y > P.y - ph - f.r + 3 && f.y < P.y + f.r - 3) { hurt(f.tracer || f.harpoon ? 1.4 : f.bullet ? .8 : 1); if (!f.wave) f.life = 0; }
    if (f.wave ? solidAt(f.x + Math.sign(f.vx) * 8, f.y) : solidAt(f.x, f.y)) {
      f.life = 0; burst(f.x - f.vx * dt, f.y - f.vy * dt, f.rock ? 14 : 5, f.rock ? '#8a8078' : f.color || '#ffd860', 90);
      if (f.rock) { shake = Math.max(shake, 3); snd('hit_stone', f.x); }
    }
  }
  foes = foes.filter(f => f.life > 0 && onView(f.x, f.y, 360));

  // grenades
  for (const g of grenades) {
    g.t -= dt; g.vy = Math.min(g.vy + 900 * dt, 640); g.spin += dt * 12;
    if (N2.grenade(g)) continue;
    const nx = g.x + g.vx * dt, ny = g.y + g.vy * dt;
    if (solidAt(nx, g.y)) g.vx *= -.4; else g.x = nx;
    if (solidAt(g.x, ny + Math.sign(g.vy) * 4)) { if (Math.abs(g.vy) > 90) snd('bounce', g.x); g.vy *= -.35; g.vx *= .6; } else g.y = ny;
    const hit = cart.walls.some(w => w.hp > 0 && Math.abs(g.x - w.x) < 14 && g.y > cart_floor - 46) || enemies.some(e => !e.dead && Math.abs(g.x - e.x) < e.k.w / 2 && (e.k.fly ? Math.abs(g.y - e.y) < e.k.h / 2 : g.y > e.y - e.k.h && g.y <= e.y));
    if (hit || g.t <= 0) { g.gone = true; N2.flare(g.x, g.y); boom(g.x, g.y - 6, 74, 9, false); }
  }
  grenades = grenades.filter(g => !g.gone);

  // pages du registre
  for (const p of pages) {
    if (p.got || P.dead || Math.abs(p.x - P.x) > 26 || Math.abs(p.y - (P.y - 34)) > 52) { p.m = 0; continue; }
    if (!N2.measure(p, dt)) continue;
    p.got = true; stats.pages.push(p.id); SND.play('page'); burst(p.x, p.y, 10, '#efe6c8', 70, 60, .7, 3);
    texts = texts.filter(t => t.x !== null); say(null, 0, `${p.line}  ${stats.pages.length}/${pages.length}`, 3.2);
  }
  // captifs, caisses, barils, cage, objets
  for (const d of barrels) if (d.fuse > 0 && !d.gone && (d.fuse -= dt) <= 0) { d.gone = true; snd('barrel', d.x); boom(d.x, d.y - 18, 84, 9, true); burst(d.x, d.y - 18, 10, '#c0262c', 190, 600, .8, 4); }
  for (const c of captives) { if (c.freed) c.t += dt; else if (!P.dead && Math.abs(c.x - P.x) < 26 && Math.abs(c.y - P.y) < 70) free(c); }
  for (const c of covers) c.flash -= dt;
  for (const s of secrets) { s.flash -= dt; s.t += dt; if (!s.open && onView(s.x, s.y - 40, 60) && Math.random() < .06) parts.push({ x: s.x + (s.x < P.x ? s.w + 1 : -1), y: s.y - Math.random() * s.h, vx: (s.x < P.x ? 1 : -1) * (8 + Math.random() * 16), vy: 4, g: 60, life: .9, color: '#b4a89c', size: 2 }); }
  for (const c of crates) { c.flash -= dt; if (c.hp <= 0) { c.gone = true; burst(c.x, c.y - 16, 18, '#a8743a', 130); snd('crate', c.x); pickups.push({ x: c.x, y: c.y - 20, vy: -180, kind: c.drop }); } }
  crates = crates.filter(c => !c.gone);
  cage.flash -= dt; cart.t += dt; for (const w of cart.walls) w.flash -= dt;
  if (!cage.open && cage.hp <= 0) { cage.open = true; stats.saved.push('colas'); burst(cage.x, cage.y - 50, 30, '#8b909c', 170); SND.play('cage'); say(cage.x, cage.y - 104, 'Me tuez pas. J’ai rien.', 3.4); pickups.push({ x: cage.x - 34, y: cage.y - 40, vy: -160, kind: 'smg' }); }
  if (cage.open) cage.t += dt;
  const holds = solids();
  for (const p of pickups) {
    p.vy = Math.min(p.vy + 500 * dt, 420);
    const oy = p.y; p.y += p.vy * dt;
    if (p.vy > 0) {
      if (solidAt(p.x, p.y + 10)) { p.y = Math.floor((p.y + 10) / TS) * TS - 10; p.vy = 0; }
      else for (const f of holds) if (p.x > f.x && p.x < f.x + f.w && oy + 10 <= f.y + 1 && p.y + 10 >= f.y) { p.y = f.y - 10; p.vy = 0; }
    }
    if (!P.dead && Math.abs(p.x - P.x) < 24 && Math.abs(p.y - (P.y - 30)) < 50) { take(p.kind); p.gone = true; }
  }
  pickups = pickups.filter(p => !p.gone && p.y < LH);
}
function take(kind) {
  SND.play({ smg: 'weapon', shotgun: 'weapon', filter: 'mask', pill: 'heart', ammo: 'take_ammo', grenades: 'take_grenade', heart: 'heart' }[kind] || 'pickup');
  let msg;
  if (kind === 'smg' || kind === 'shotgun') { P.weapon = kind; P.ammo = WEAPONS[kind].ammo; fillClip(); msg = WEAPONS[kind].name; }
  else if (kind === 'filter') { air = LEVEL.surface.air; msg = 'FILTRE NEUF'; }
  else if (kind === 'pill') { addHours(LEVEL.pill || 2); msg = 'CACHET'; }
  else if (kind === 'ammo') { if (P.weapon === 'pistol') { P.bombs += 2; msg = `+2 ${LEVEL.bomb || 'GRENADE'}S`; } else { P.ammo += P.weapon === 'smg' ? 60 : 12; msg = 'MUNITIONS'; } }
  else if (kind === 'grenades') { P.bombs += 4; msg = `+4 ${LEVEL.bomb || 'GRENADE'}S`; }
  else { const n = Math.min(PV - P.hp, 35); P.hp += n; msg = n ? `+${n} PV` : 'PV AU MAX'; }
  say(P.x, P.y - 104, msg, 1.2);
}
function tickEffects(dt) {
  for (const p of parts) { p.life -= dt; if (!p.ring && !p.muzzle && !p.star) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g > 0 && solidAt(p.x, p.y)) { p.y -= p.vy * dt; p.vy *= -.3; p.vx *= .6; } } }
  parts = parts.filter(p => p.life > 0).slice(-600);
  for (const t of texts) t.t -= dt;
  texts = texts.filter(t => t.t > 0);
  if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
  shake = Math.max(0, shake - dt * 30); flashScreen -= dt; goT -= dt;
}

/* ---------- dessin ---------- */
const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
let mots = false;                                         // vrai pendant l'affichage de l'état du joueur : au niveau 5, ces mots-là perdent des lettres
/* un texte à l'encre, sur du papier : sans contour noir */
function encre(s, x, y, size, color, align) { ctx.font = size + 'px Silkscreen, monospace'; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color; ctx.fillText(s, x, y); }
function text(s, x, y, size = 8, color = '#f4f1e6', align = 'left') {
  if (s.length === 1 && align === 'center' && OBJ.signe(s, x, y, size)) return;
  if (mots && N3.cur.eat) s = N3.cur.eat(s);
  ctx.font = size + 'px Silkscreen, monospace'; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0b0910'; ctx.fillText(s, x + 1, y + 1); ctx.fillText(s, x - 1, y + 1); ctx.fillText(s, x, y + 2);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function glowAt(img, x, y, a = 1) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }

/* la roche : une texture répétée, dessinée case par case */
let rockTex = null;
function makeRock() {
  rockTex = document.createElement('canvas'); rockTex.width = rockTex.height = 96;
  const g = rockTex.getContext('2d');
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#2a2129'; g.fillRect(0, 0, 96, 96);
  for (let y = 0; y < 96; y += 16) for (let x = (y / 16 % 2) * 12; x < 108; x += 24) {
    const k = rnd(), w = 18 + rnd() * 6 | 0;
    g.fillStyle = k < .3 ? '#372b35' : k < .7 ? '#312630' : '#2e242d';
    g.fillRect(x % 96, y + 1, w, 13); if (x % 96 + w > 96) g.fillRect(x % 96 - 96, y + 1, w, 13);
    g.fillStyle = '#44364266'; g.fillRect(x % 96 + 2, y + 2, w - 6, 2);
  }
  for (let i = 0; i < 90; i++) { g.fillStyle = rnd() < .5 ? '#1c151c' : '#4a3c48'; g.fillRect(rnd() * 94 | 0, rnd() * 94 | 0, 2, 2); }
}
function drawRock() {
  const c0 = Math.floor(camX / TS) - 1, c1 = Math.ceil((camX + W) / TS) + 1, r0 = Math.floor(camY / TS) - 1, r1 = Math.ceil((camY + H) / TS) + 1;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (!tileSolid(c, r)) continue;
    const x = c * TS, y = r * TS, sk = N3.skin(c, r);
    ctx.drawImage(sk ? DECOR.get(sk.img) || sk.tex : DECOR.get('tout_sol_roche') || rockTex, ((c % 4) + 4) % 4 * TS, ((r % 4) + 4) % 4 * TS, TS, TS, x, y, TS, TS);
    const up = !tileSolid(c, r - 1), dn = !tileSolid(c, r + 1), lf = !tileSolid(c - 1, r), rt = !tileSolid(c + 1, r);
    if (sk) { if (up && !(sk.edge && DECOR.edge(c, r, x, y, sk.edge)) && !(sk.bord && OBJ.bout(sk.bord, x, y - 3))) { R(x, y - 3 - (c * 7 % 3), TS, 7, sk.up); R(x, y + 4, TS, 2, sk.up2); } const t_ = sk.teinte || ''; if (dn) OBJ.bout('bord_dessous' + t_, x, y + TS - 8) || R(x, y + TS - 4, TS, 4, sk.dn); if (lf) OBJ.bout('bord_cote' + t_, x - 1, y, true, true) || R(x, y, 3, TS, sk.side); if (rt) OBJ.bout('bord_cote' + t_, x + TS - 7, y, true) || R(x + TS - 3, y, 3, TS, sk.side); continue; }
    if (up && !DECOR.edge(c, r, x, y)) { R(x, y, TS, 4, '#b7a0ba'); R(x, y + 4, TS, 3, '#6d5a70'); R(x + (c % 2) * 10 + 3, y + 8, 8, 2, '#00000055'); }
    if (dn && !OBJ.bout('bord_dessous', x, y + TS - 8)) { R(x, y + TS - 4, TS, 4, '#6d5a70'); R(x + ((c * 7) % 17), y + TS, 3, 3 + (c * 13) % 6, '#3a2e38'); }
    if (lf) OBJ.bout('bord_cote', x - 1, y, true, true) || R(x, y, 3, TS, '#8d7890');
    if (rt) OBJ.bout('bord_cote', x + TS - 7, y, true) || R(x + TS - 3, y, 3, TS, '#8d7890');
  }
}
/* plus on s'enfonce dans la terre, plus il fait noir : l'œil reste sur le bord où l'on marche */
let fond = null; const ENFOUIS = ['terre_os', 'terre_tuyau', 'terre_brique', 'terre_bouteille', 'terre_racine', 'terre_pave', 'terre_voie', 'terre_casque'];
function drawDepth() {
  const m = 5, c0 = Math.floor(camX / TS) - 1, r0 = Math.floor(camY / TS) - 1, w = Math.ceil(W / TS) + 3, h = Math.ceil(H / TS) + 3, w2 = w + m * 2, h2 = h + m * 2, d = new Uint8Array(w2 * h2);
  for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) d[j * w2 + i] = tileSolid(c0 + i - m, r0 + j - m) ? 9 : 0;
  for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) { const k = j * w2 + i; if (d[k]) d[k] = Math.min(d[k], (i ? d[k - 1] : 9) + 1, (j ? d[k - w2] : 9) + 1, i && j ? d[k - w2 - 1] + 1 : 9, j && i < w2 - 1 ? d[k - w2 + 1] + 1 : 9); }
  for (let j = h2 - 1; j >= 0; j--) for (let i = w2 - 1; i >= 0; i--) { const k = j * w2 + i; if (d[k]) d[k] = Math.min(d[k], (i < w2 - 1 ? d[k + 1] : 9) + 1, (j < h2 - 1 ? d[k + w2] : 9) + 1, i < w2 - 1 && j < h2 - 1 ? d[k + w2 + 1] + 1 : 9, j < h2 - 1 && i ? d[k + w2 - 1] + 1 : 9); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = c0 + i, r = r0 + j, k = (j + m) * w2 + i + m, q = (c * 73 + r * 151 + c * r * 7) % 41; if (d[k] === 2 && d[k - 1] > 1 && d[k + 1] > 1 && d[k + w2] > 1 && q < 2 && !N3.skin(c, r)) OBJ.mid(ENFOUIS[(c * 5 + r * 3) % ENFOUIS.length], c * TS + 12, r * TS + 14, { flip: c % 2 === 0 }); }
  if (!fond || fond.width !== w || fond.height !== h) { fond = document.createElement('canvas'); fond.width = w; fond.height = h; }
  const g = fond.getContext('2d'), id = g.createImageData(w, h), A = [0, 0, 78, 132, 172, 200, 214, 222, 226, 228];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * w + i) * 4; id.data[p] = 11; id.data[p + 1] = 9; id.data[p + 2] = 17; id.data[p + 3] = A[d[(j + m) * w2 + i + m]]; }
  g.putImageData(id, 0, 0); const s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.drawImage(fond, c0 * TS, r0 * TS, w * TS, h * TS); ctx.imageSmoothingEnabled = s;
}
/* sacs de ballast et tôle de la Régie ; la tôle se troue et les sacs se vident avec les coups */
function drawCover(c) {
  const x = Math.round(c.x), y = c.y, k = 1 - c.hp / 10, f = c.flash > 0, h = 58 - Math.round(k * 12);
  for (let r = 0; r < 4; r++) for (let i = 0; i < (r % 2 ? 2 : 3); i++) { if (r === 3 && k > .45) continue; const X = x - 26 + i * 17 + (r % 2 ? 9 : 0), Y = y - 11 - r * 10; R(X - 1, Y - 1, 20, 12, '#0d0b14'); R(X, Y, 18, 10, f ? '#fff' : (r + i) % 2 ? '#8a7850' : '#9c885e'); R(X + 1, Y, 15, 2, f ? '#fff' : '#bca878'); R(X + 8, Y + 4, 3, 3, '#6a5a3a'); }
  R(x - 15, y - h, 30, 20, '#0d0b14'); R(x - 14, y - h + 1, 28, 18, f ? '#fff' : '#35633f'); R(x - 14, y - h + 1, 28, 3, f ? '#fff' : '#5c9460'); R(x - 4, y - h + 6, 8, 8, '#e8e6de'); R(x - 2, y - h + 8, 4, 4, '#35633f');
  for (let i = 0; i < k * 9; i++) R(x - 12 + (i * 11) % 24, y - h + 3 + (i * 7) % 14, 3, 3, '#0d0b14');
}
/* où sont les yeux dans chaque image de Cousin et du Préfet : on cherche leur orange */
const EYES = {};
function findEyes() {
  if (RIG.eyes) { Object.assign(EYES, RIG.eyes); return; }
  const c = document.createElement('canvas'); c.width = atlas.width; c.height = atlas.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(atlas, 0, 0);
  for (const n in ATLAS) if (/^(boss|cousin)/.test(n)) {
    const [sx, sy, w, h, ax, ay] = ATLAS[n], d = g.getImageData(sx, sy, w, h).data; let X = 0, Y = 0, k = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && ((d[i + 1] === 154 && d[i + 2] === 32) || (d[i + 1] === 208 && d[i + 2] === 96))) { X += i / 4 % w; Y += Math.floor(i / 4 / w); k++; }
    if (k) EYES[n] = [ax - X / k, Y / k - ay];
  }
}
/* le noir : seule la lampe de Vincent perce, et les yeux */
let shade = null;
function drawDark() {
  if (dark < .02) return;
  const q = 4, w = Math.ceil(W / q), h = Math.ceil(H / q); if (!shade || shade.width !== w || shade.height !== h) { shade = document.createElement('canvas'); shade.width = w; shade.height = h; }
  const g = shade.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = `rgba(4,3,9,${dark})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a) => { x = (x - camX) / q; y = (y - camY) / q; r /= q; if (x < -r || y < -r || x > w + r || y > h + r) return; for (const [u, v] of [[1, .35], [.72, .45], [.45, .7]]) { g.fillStyle = `rgba(0,0,0,${a * v})`; g.beginPath(); g.arc(x, y, r * u, 0, 7); g.fill(); } };
  const cx = P.x, cy = P.y - 62, a = -P.aim * Math.PI / 180, L = 300;
  const off = OMB.lampOff; hole(P.x, P.y - 40, off ? 62 : 78, off ? .5 : .8);
  if (!P.dead && !off) { const dirX = P.face * Math.cos(a), dirY = Math.sin(a); const an = Math.atan2(dirY, dirX); for (const [s, l, al] of [[.32, 1, .35], [.24, .88, .45], [.14, .74, .6]]) { g.fillStyle = `rgba(0,0,0,${al})`; g.beginPath(); g.moveTo((cx - camX) / q, (cy - camY) / q); g.arc((cx - camX) / q, (cy - camY) / q, L * l / q, an - s, an + s); g.fill(); } }
  if (P.recoil > 0) hole(P.x + P.face * 40, P.y - 52, 130, .7);
  for (const f of foes) hole(f.x, f.y, f.wave ? 34 : 26, .8);
  for (const p of pickups) hole(p.x, p.y, 34, .7);
  for (const p of parts) if (p.ring) hole(p.x, p.y, p.r * 1.7, .9);
  for (const m of embers) hole(m.x, m.y - 20, 250 * Math.min(1, .45 + m.t * .4) + Math.sin(T * 31) * 5, Math.min(1, m.t * 1.1));
  for (const c of crates) hole(c.x, c.y - 16, 22, .25);
  V2.holes(hole); OMB.holes(g, q, camX, camY);
  ctx.drawImage(shade, 0, 0, w * q, h * q);
  ctx.save(); ctx.translate(-Math.round(camX), -Math.round(camY)); ctx.globalAlpha = Math.min(1, dark * 1.3);
  V2.eyes((x, y) => glowAt(BG.T.cold, x, y, .5)); OMB.glow();
  for (const e of enemies) if (!e.dead && onView(e.x, e.y - 40, 60)) {
    const boss = e.type === 'boss'; if (Math.floor(e.t * 3.1) % 13 === 0) continue;
    if (e.type === 'cousin' || boss) {
      const at = EYES[e.frame] || EYES[boss ? 'boss_sit' : 'cousin_sit'], ca = Math.cos(e.rot || 0), sa = Math.sin(e.rot || 0), dx = at[0] * e.face, x = Math.round(e.x + dx * ca - at[1] * sa), y = Math.round(e.y + dx * sa + at[1] * ca), s = boss ? 7 : 4, col = boss ? '#ff3a20' : '#ff9a20';
      R(x - s, y - s / 2, s, s, col); R(x + s * .8, y - s / 2, s, s, col); R(x - s + 1, y - s / 2 + 1, s / 2, s / 2, '#ffe0b0'); R(x + s * .8 + 1, y - s / 2 + 1, s / 2, s / 2, '#ffe0b0'); glowAt(boss ? BG.T.red : BG.T.fire, x, y, boss ? .9 : .3);
    }
    else if (e.type === 'gunner' || e.type === 'shield' || e.type === 'sniper') { const y = e.y - 82; R(e.x - 2, y, 5, 3, '#d8f0ff'); glowAt(BG.T.cold, e.x, y + 2, .4); }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
/* la fissure : elle s'élargit à chaque coup, une lueur passe au travers */
function drawCracks() {
  for (const s of secrets) {
    if (s.open || !onView(s.x + 24, s.y - s.h / 2, 90)) continue;
    const right = s.x > px((s.room[0] + s.room[2]) / 2), fx = right ? s.x + s.w : s.x, d = right ? -1 : 1, k = 1 - s.hp / 7, lit = s.flash > 0;   // fx = la face visible
    if (OBJ.has('pierres_mur')) { const c_ = ctx; c_.save(); c_.beginPath(); c_.rect(fx - 40, s.y - s.h + 4, 80, s.h - 4); c_.clip(); for (let y = s.y; y > s.y - s.h; y -= 92) OBJ.put('pierres_mur', fx + d * 13, y, { flip: d > 0, lit }); c_.restore(); } else for (let i = 0; i < 9; i++) { const y = s.y - 6 - i * 13; if (y < s.y - s.h + 8) break; const o = (i * 7) % 3 * 9 + 2; R(fx + (d > 0 ? o : -o - 15), y - 8, 15, 9, lit ? '#d8c8dc' : i % 2 ? '#4c3e4c' : '#5a4a58'); R(fx + (d > 0 ? o : -o - 15), y, 15, 1, '#1a141a'); }
    let x = fx + d * 7, y = s.y - s.h + 6; const glow = .65 + Math.sin(T * 2.3 + s.id) * .2;
    for (let i = 0; y < s.y - 6; i++) {
      const nx = fx + d * (7 + [0, 9, 3, 14, 6, 17, 8, 12, 4][i % 9] * (.7 + k * .5)), ny = y + 11, w = 2 + k * 4;
      for (let j = 0; j < 6; j++) { const u = j / 6, X = x + (nx - x) * u, Y = y + (ny - y) * u; R(X - w / 2 - 1, Y, w + 2, 3, '#0d0b14'); ctx.globalAlpha = glow; R(X - w / 2, Y, Math.max(1, w - 1), 2, '#ffb860'); ctx.globalAlpha = 1; }
      if (i % 3 === 1) for (let j = 0; j < 9 + k * 9; j++) R(nx + d * j, ny - j * (i % 2 ? .6 : -.5), 2, 2, '#0d0b14');
      x = nx; y = ny;
    }
    for (let i = 0; i < 4 + k * 5; i++) R(fx - d * (4 + (i * 11) % 26), s.y - 4 - i % 2 * 2, 6 - i % 3, 4, i % 2 ? '#6d5a70' : '#8a7c90');
    glowAt(BG.T.warm, fx, s.y - s.h * .45, .3 * glow + k * .3);
  }
}
let lamps = null;
function makeLamps() {
  lamps = [];
  for (let c = 8; c < COLS - 2; c += 9) for (let r = 2; r < ROWS; r++) {
    if (outside(px(c), px(r - 2)) || LEVEL.dark(c)) continue;
    if (tileSolid(c, r) && !tileSolid(c, r - 1) && !tileSolid(c, r - 6)) lamps.push({ x: c * TS, y: r * TS - 150 + (tileSolid(c, r - 7) ? 30 : 0), cold: (c / 9 | 0) % 3 === 0 });
  }
  for (const s of LEVEL.stations) { if (s.tint < 0) continue; const w = BG.sign(s.name).width, y = px(s.row) - 150; for (let x = px(s.col0) + 120; x < px(s.col1); x += w + 190) for (const l of lamps) if (Math.abs(l.y - y) < 60 && l.x > x - 20 && l.x < x + w + 20) l.x = l.x < x + w / 2 ? x - 22 : x + w + 22; }   // une lampe devant un nom de station se pousse à côté
  if (LEVEL.n === 5) for (const [n, a, r, h] of [['ECOLE MILITAIRE', 14, 60, 150], ['LA TOUR-MAUBOURG', 76, 57, 150], ['INVALIDES', 158, 62, 150], ['MADELEINE', 312, 46, 176], ['OPERA', 355, 46, 200]]) { const w = BG.sign(n).width / 2 + 26, x = px(a), y = px(r) - h + 14; for (const l of lamps) if (Math.abs(l.y - y) < 64 && Math.abs(l.x - x) < w) l.x = l.x < x ? x - w : x + w; }
  if (LEVEL.n === 5) lamps = lamps.filter(l => !(l.x > px(376) && l.x < px(446) && l.y > px(36) && l.y < px(46)));
  for (const l of lamps) for (const [k, c, r] of LEVEL.props || []) if (k === 'fan' && Math.abs(l.x - px(c)) < 44 && Math.abs(l.y - px(r)) < 90) l.x = px(c) + (l.x < px(c) ? -62 : 62);
  if (LEVEL.n === 3) for (const l of lamps) for (let i = 0; i < 9; i++) if (Math.abs(l.x - px(728) - i * 172) < 50) l.x = px(728) + i * 172 + 86;
}
/* un panneau de station glisse un peu de côté quand une lampe pend devant son nom */
function signSpot(x, w, y) {
  const hit = d => (lamps || []).filter(l => Math.abs(l.y - y) < 40 && l.x > x + d + 8 && l.x < x + d + w - 8).length;
  let best = 0, n = hit(0);
  for (let d = 5; d <= 50 && n; d += 5) for (const k of [-d, d]) { const h = hit(k); if (h < n) { n = h; best = k; } }
  return x + best;
}
function drawBack() {
  const B = BG.T;
  // mur de brique derrière tout, ancré au monde
  const tw = B.tunnel.width, th = B.tunnel.height;
  for (let y = Math.floor(camY / th) * th; y < camY + H; y += th) for (let x = Math.floor(camX / tw) * tw; x < camX + W; x += tw) ctx.drawImage(B.tunnel, x, y);
  for (const [c0, r0, c1, r1, c, a] of LEVEL.moods) {
    const x0 = Math.max(px(c0), camX), x1 = Math.min(px(c1), camX + W), y0 = Math.max(px(r0), camY), y1 = Math.min(px(r1), camY + H);
    if (x1 > x0 && y1 > y0) { ctx.globalAlpha = a; R(x0, y0, x1 - x0 + 1, y1 - y0 + 1, c); ctx.globalAlpha = 1; }
  }
  DECOR.walls(); drawOutside(); const noms = [];
  for (const s of LEVEL.stations) {
    const x0 = px(s.col0), x1 = px(s.col1), floor = px(s.row), top = floor - BG.WALL_H;
    if (x1 < camX || x0 > camX + W || floor < camY || top > camY + H) continue;
    if (s.tint < 0) continue;
    const img = B.st[s.tint], real = DECOR.get(DECOR.at((s.col0 + s.col1) / 2, s.row));
    ctx.save(); ctx.beginPath(); ctx.rect(x0, top, x1 - x0, BG.WALL_H); ctx.clip();
    if (!real) for (let x = x0; x < x1; x += img.width) ctx.drawImage(img, x, top);
    if (!B.signs[s.name]) B.signs[s.name] = BG.sign(s.name);
    const sg = B.signs[s.name];
    let dernier = -1e9; for (let x = x0 + 120, i = 0; x < x1; x += sg.width + 190, i++) {
      const po = OBJ.has('affiche_a') ? { n: 'affiche_' + 'adbecfg'[(i * 2 + s.tint * 3 + LEVEL.n) % 7], width: 72 } : B.posters[(i + s.tint) % 3], free = (a, w, y) => a + w < x1 && !solidAt(a + 2, y) && !solidAt(a + w / 2, y) && !solidAt(a + w - 2, y);   // jamais un panneau coupé par un mur
      const sx = signSpot(x, sg.width, floor - 140);
      if (sx - dernier > 620 && !LEVEL.platforms.some(p => p[1] * TS > floor - 230 && p[1] * TS < floor - 110 && px(p[0]) < sx + sg.width && px(p[2]) > sx) && free(sx, sg.width, floor - 140) && !(LEVEL.n === 2 && s.name === 'GARE DE LYON' && sx < px(516) && sx + sg.width > px(510))) { if (LEVEL.n === 2 && s.name === 'NATION') noms.push([sg, sx, floor - 164]); else ctx.drawImage(sg, sx, floor - 164); dernier = sx; }
      if (!(LEVEL.n === 1 && s === LEVEL.stations?.[0]) && free(x + sg.width + 60, po.width, floor - 80)) po.n ? OBJ.put(po.n, x + sg.width + 60 + 36, floor - 54) : ctx.drawImage(po, x + sg.width + 60, floor - 144);
    }
    for (let x = x0 + 250; x < x1; x += 330) bench(x, floor);
    ctx.restore();
  }
  drawDecor(); drawPlaces(); V2.back(); for (const n of noms) ctx.drawImage(...n); N3.back();
  for (const [k, c, r] of LEVEL.props) if (onView(px(c), px(r) - 40, 70)) PROPS[k](px(c), px(r));
  for (const s of secrets) if (s.open) for (const [k, c, r] of s.props) if (onView(px(c), px(r) - 40, 90)) PROPS[k](px(c), px(r));
  for (const [c, r, s] of LEVEL.graffiti) if (onView(px(c), px(r), 160)) { ctx.globalAlpha = .75; text(s, px(c), px(r), 16, '#c8b48a', 'center'); ctx.globalAlpha = 1; }
  for (const l of lamps) {
    if (!onView(l.x, l.y, 90)) continue;
    const flick = Math.sin(T * 13 + l.x) > .94 || Math.sin(T * 2.3 + l.x * 7) > .985 ? .35 : 1;
    if (ANIM.lamp(l, flick)) continue;
    if (OBJ.hang(flick < 1 ? 'lampe_off' : 'lampe', l.x, l.y - 6)) { glowAt(l.cold ? B.cold : B.warm, l.x, l.y + 14, flick * .8); continue; }
    R(l.x - 8, l.y - 5, 16, 4, '#3a3440'); R(l.x - 5, l.y - 1, 10, 4, flick < 1 ? '#8a7450' : '#ffe2a0');
    glowAt(l.cold ? B.cold : B.warm, l.x, l.y + 16, flick * .8);
  }
}
function bench(x, y) {
  if (OBJ.put('banc', x + 30, y + 1)) return;
  R(x, y - 30, 60, 5, '#6a4426'); R(x, y - 30, 60, 1, '#96663c'); R(x, y - 46, 60, 4, '#5a3a20'); R(x, y - 39, 60, 4, '#5a3a20');
  for (const o of [6, 50]) R(x + o, y - 46, 3, 46, '#2a2630');
}
function plank(x, y, w, c1 = '#6a4a34', c2 = '#c09060') {
  R(x, y, w, 9, c1); R(x, y, w, 2, c2); R(x, y + 7, w, 2, '#2c1c14');
  for (let i = 6; i < w - 3; i += 16) R(x + i, y + 3, 3, 3, '#c8c4d0');
}
function drawMechanisms() {
  for (const l of ladders) {
    if (!onView(l.x, (l.top + l.bot) / 2, (l.bot - l.top) / 2 + 30)) continue;
    if (PLATE.ladder(l.x, l.top, l.bot)) continue;
    R(l.x - 13, l.top - 8, 4, l.bot - l.top + 8, '#4a9ac8'); R(l.x + 9, l.top - 8, 4, l.bot - l.top + 8, '#4a9ac8');
    for (let y = l.top + 6; y < l.bot; y += 14) { R(l.x - 9, y, 18, 3, '#bfe9ff'); R(l.x - 9, y + 3, 18, 1, '#24506a'); }
  }
  for (const p of platforms) if (!p.hidden && onView(p.x + p.w / 2, p.y, p.w / 2 + 20)) {
    if (PLATE.draw(p.x, p.y + ANIM.dip(p), p.w, p.look ||= PLATE.style(p.x / TS, p.y / TS, (p.x + p.w) / TS))) continue;
    R(p.x + 6, p.y + 9, 3, 9, '#2a2632'); R(p.x + p.w - 9, p.y + 9, 3, 9, '#2a2632');
    DECOR.plank(p.x, p.y + ANIM.dip(p), p.w, LEVEL.fer && LEVEL.fer(p.x / TS, p.y / TS) || 'tout_planche_bois') || plank(p.x, p.y + ANIM.dip(p), p.w);
  }
  for (const m of movers) { if (PLATE.draw(m.x, m.y + ANIM.dip(m), m.w, m.w < 130 ? 'nacelle' : 'charge', true)) continue; DECOR.plank(m.x, m.y + ANIM.dip(m), m.w, 'tout_planche_fer') || plank(m.x, m.y + ANIM.dip(m), m.w, '#c86a1c', '#ffb050'); R(m.x + m.w / 2 - 1, camY, 2, m.y - camY, '#3a3440'); }
  for (const c of crumbles) if (c.st !== 'fall' || c.t > 1.2) { const s = c.st === 'shake' ? Math.sin(T * 60) * 2 : 0; for (let i = 0; i < c.w; i += 24) { if (PLATE.lame(c.x + i + s + 1, c.y + (i / 24 % 2), i / 24)) continue; R(c.x + i + s + 1, c.y + (i / 24 % 2), 21, 8, '#7a5a3a'); R(c.x + i + s + 1, c.y + (i / 24 % 2), 21, 2, '#b4895a'); R(c.x + i + s + 9, c.y + 3, 1, 5, '#2c1c14'); } }
  // monte-charge
  if (!DECOR.get(PLATE.SHEET)) { R(lift.x + 8, camY, 2, lift.y - camY, '#5a5662'); R(lift.x + lift.w - 10, camY, 2, lift.y - camY, '#5a5662'); }
  PLATE.draw(lift.x, lift.y + ANIM.dip(lift), lift.w, LEVEL.n === 4 ? 'ascenseur' : LEVEL.n === 5 ? 'contrepoids' : 'charge', true) || DECOR.plank(lift.x, lift.y + ANIM.dip(lift), lift.w, 'tout_planche_fer') || plank(lift.x, lift.y + ANIM.dip(lift), lift.w, '#c86a1c', '#ffb050');
  if (lift.st === 'up' && !OBJ.put('levier', lift.x + 8, lift.y + 1)) { R(lift.x + 2, lift.y - 34, 4, 34, '#0d0b14'); R(lift.x + 3, lift.y - 33, 2, 33, '#c86a1c'); R(lift.x + 2, lift.y - 34, 18, 4, '#0d0b14'); R(lift.x + 3, lift.y - 33, 16, 2, '#ffb050'); }
  if (!DECOR.get(PLATE.SHEET)) for (let i = 0; i < lift.w; i += 20) R(lift.x + i, lift.y + 9, 10, 4, '#1c1822');
  if (lift.st === 'bot' && Math.floor(T * 3) % 2) text('↑', lift.x + lift.w / 2, lift.y - 8, 16, '#ffd860', 'center');
  // rail électrique
  for (const r of LEVEL.rails) {
    const x0 = px(r.col0), x1 = px(r.col1), y = px(r.row), live = r.ph > 1.9, warn = r.ph > 1.3 && !live;
    if (!OBJ.rowX('rail3', x0, x1, y - OBJ.size('rail3')[1] + 2)) { R(x0, y - 7, x1 - x0, 7, '#ffd23a'); for (let x = x0; x < x1; x += 14) R(x, y - 7, 7, 7, '#c0262c'); }
    if (live && OBJ.has('arc_0')) { for (let x = x0 + 40, i = 0; x < x1 - 10; x += 84, i++) OBJ.mid(OBJ.frame('arc', 18, T + i * .13), x, y - 16); glowAt(BG.T.cold, (x0 + x1) / 2, y - 14, 1); }
    else if (live) { ctx.strokeStyle = '#bff0ff'; ctx.lineWidth = 2; ctx.beginPath(); for (let x = x0 + 4; x < x1 - 6; x += 18) { const j = Math.sin(T * 50 + x) * 4; ctx.moveTo(x, y - 7); ctx.lineTo(x + 6 + j, y - 18); ctx.lineTo(x + 1, y - 20); ctx.lineTo(x + 9 - j, y - 34); } ctx.stroke(); glowAt(BG.T.cold, (x0 + x1) / 2, y - 14, 1); }
    else if (warn && Math.floor(T * 16) % 2) for (let x = x0 + 12; x < x1; x += 40) R(x, y - 14, 3, 5, '#bff0ff');
  }
  for (const s of LEVEL.steam) { const x = px(s.col), y = px(s.row); if (!OBJ.put('buse', x, y + 2)) { R(x - 14, y - 6, 28, 6, '#4a4450'); R(x - 10, y - 6, 20, 2, '#8a8494'); } if (s.ph > 1.3 && s.ph <= 1.9 && Math.floor(T * 14) % 2) OBJ.n('fumee') ? OBJ.mid('fumee_2', x, y - 12) : R(x - 4, y - 14, 8, 6, '#e8f0ff99'); if (s.ph > 1.9 && OBJ.n('vapeur')) OBJ.put(OBJ.frame('vapeur', 16), x, y - 2, { sy: 1.05, a: .92 }); }
  drawGate();
  // l'eau qui monte
  for (const [c0, c1, row] of LEVEL.water) {
    const x0 = px(c0), x1 = px(c1), y = px(row);
    if (!onView((x0 + x1) / 2, y, (x1 - x0) / 2 + 20)) continue;
    R(x0, y, x1 - x0, 4 * TS, '#050b10'); if (OBJ.n('eau')) { OBJ.fill('eau_fond', x0, y + 20, x1, y + 4 * TS); OBJ.rowX(OBJ.frame('eau', 7), x0, x1, y - 1); for (let x = x0 + 120; x < x1; x += 230) glowAt(BG.T.cold, x, y + 4, .7); continue; }
    for (let x = x0; x < x1; x += 4) { const h = Math.round(Math.sin(x * .09 + T * 3) * 2); R(x, y + 4 + h, 4, 3 * TS - h, '#12343f'); R(x, y + 4 + h, 4, 2, '#9fdce4'); R(x, y + 14 + h, 4, 2, '#1c4c5a'); if ((x / 4 | 0) % 9 === 0) R(x + Math.sin(T + x) * 6, y + 24 + (x * 7 % 30), 12, 1, '#2c6a78'); }
    for (let x = x0 + 120; x < x1; x += 230) glowAt(BG.T.cold, x, y + 4, .7);
  }
}
function drawGate() {
  const g = LEVEL.gate, x = px(g.col), y0 = px(g.r0), y1 = px(g.r1);
  if (onView(x, y0, 80)) {
    const lift_ = gateK * (y1 - y0 - 6), ok = gateK >= 1;
    if (OBJ.has('grille')) { ctx.save(); ctx.beginPath(); ctx.rect(x - 20, y0 - 4, 64, y1 - y0 + 6 - lift_); ctx.clip(); OBJ.put('grille', x + 12, y1 - lift_ + 1); ctx.restore(); OBJ.put('moteur', x + 12, y0 + 6); OBJ.mid(ok ? 'voyant_vert' : lever.on ? (Math.floor(T * 4) % 2 ? 'voyant_jaune' : 'voyant_eteint') : 'voyant_rouge', x + 12, y0 - 12) || R(x + 9, y0 - 14, 6, 6, ok ? '#5ee07a' : lever.on ? (Math.floor(T * 4) % 2 ? '#ffb03a' : '#5a3010') : '#ff5a40'); glowAt(ok ? BG.T.green : lever.on ? BG.T.warm : BG.T.red, x + 12, y0 - 11, .7); } else {
    R(x - 6, y0 - 26, 36, 26, '#4a4450'); R(x - 6, y0 - 26, 36, 3, '#8a8494');
    for (let i = 2; i < 22; i += 6) R(x + i, y0, 3, y1 - y0 - lift_, '#8a8e9c');
    R(x, y1 - 10 - lift_, 24, 5, '#5a5e6a');
    R(x + 8, y0 - 18, 8, 8, ok ? '#5ee07a' : lever.on ? (Math.floor(T * 4) % 2 ? '#ffb03a' : '#5a3010') : '#ff5a40'); glowAt(ok ? BG.T.green : lever.on ? BG.T.warm : BG.T.red, x + 12, y0 - 14, .7); }
  }
  const l = lever;
  if (!onView(l.x, l.y - 30, 60)) return;
  if (OBJ.has('levier')) { OBJ.put(l.on ? 'levier_vert' : 'levier', l.x, l.y - 8, { rot: ANIM.lever(l) }); OBJ.put('levier_socle', l.x, l.y + 1); } else {
  R(l.x - 14, l.y - 12, 28, 12, '#4a4450'); R(l.x - 14, l.y - 12, 28, 3, '#8a8494');
  ctx.save(); ctx.translate(l.x, l.y - 12); ctx.rotate(ANIM.lever(l)); R(-3, -30, 6, 30, '#c8c4d0'); R(-6, -38, 12, 10, l.on ? '#5ee07a' : '#e2443c'); ctx.restore(); }
  if (!l.on) { glowAt(BG.T.warm, l.x, l.y - 34, .8); if (Math.floor(T * 3) % 2) text('LEVIER', l.x, l.y - 64, 8, '#ffd860', 'center'); }
}
function drawFlood() {
  const fl = LEVEL.flood, x0 = px(fl.col0), x1 = px(fl.col1), bottom = px(93);
  if (!flood.on || flood.y >= bottom) return;
  ctx.globalAlpha = .82; R(x0, flood.y + 4, x1 - x0, bottom - flood.y - 4, '#0d2a34'); ctx.globalAlpha = 1;
  if (OBJ.n('eau')) OBJ.rowX(OBJ.frame('eau', 9), x0, x1, flood.y - 2); else for (let x = x0; x < x1; x += 4) { const h = Math.round(Math.sin(x * .09 + T * 4) * 3); R(x, flood.y + h, 4, 6, '#1c4c5a'); R(x, flood.y + h, 4, 2, '#9fdce4'); }
  for (let x = x0 + 60; x < x1; x += 150) glowAt(BG.T.cold, x, flood.y + 4, .7);
}
/* ---------- les lieux de « La Relève » ---------- */
let skyline = null;
function makeSkyline() {                                 // Paris en ruine : deux rangées d'immeubles, tirées une fois
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  skyline = [[900, 330, '#8c7c78', '#7a6c6c', 0], [1200, 420, '#675c64', '#50474f', 1]].map(([w, h, body, dark, near]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    for (let x = 0; x < w;) {
      const bw = Math.min(w - x, 90 + rnd() * 80 | 0), top = (near ? 90 : 60) + rnd() * 130 | 0, cut_ = rnd() < .55;
      for (let i = 0; i < bw; i += 6) { const bite = cut_ ? Math.max(0, (i / bw - .45)) * 220 * rnd() : 0; g.fillStyle = body; g.fillRect(x + i, top + bite, 6, h); g.fillStyle = '#d8d4cc'; g.fillRect(x + i, top + bite, 6, 3); }
      g.fillStyle = dark; if (!cut_) g.fillRect(x + 4, top - 16, bw - 8, 16);
      for (let y = top + 22; y < h - 10; y += 34) for (let i = 10; i < bw - 14; i += 24) if (rnd() < .82) { g.fillStyle = dark; g.fillRect(x + i, y, 11, 20); if (near) { g.fillStyle = body; g.fillRect(x + i + 5, y, 1, 20); g.fillStyle = '#3e3640'; g.fillRect(x + i - 2, y + 20, 15, 2); } }
      x += bw + (rnd() < .3 ? 26 : 2);
    }
    return c;
  });
}
function bones(x, y) { if (OBJ.put('os', x + 20, y + 2)) return; R(x, y - 5, 22, 3, '#d8d0c0'); R(x - 2, y - 7, 4, 3, '#d8d0c0'); R(x - 2, y - 4, 4, 3, '#d8d0c0'); R(x + 20, y - 7, 4, 3, '#d8d0c0'); R(x + 30, y - 12, 13, 10, '#d8d0c0'); R(x + 33, y - 9, 3, 4, '#1a1420'); R(x + 38, y - 9, 3, 4, '#1a1420'); R(x + 33, y - 3, 8, 3, '#a89c8c'); }
/* le butin des Cousins, empilé : valises, réveil, parapluie, roue */
function loot(x, y, h = 3) {
  if (OBJ.put(h > 2 ? 'butin' : 'butin_petit', x + (h * 38 + 32) / 2, y + 2)) return;
  const cols = ['#7a3c30', '#4a5a6a', '#8a6a34', '#3f6a58', '#6a4a62'];
  for (let r = 0; r < h; r++) for (let i = 0; i < h - r; i++) { const X = x + i * 38 + r * 19 + (r * 7 % 5), Y = y - 22 - r * 22, c = cols[(i * 3 + r * 2 + (x / 24 | 0)) % 5]; R(X, Y, 36, 22, '#0d0b14'); R(X + 1, Y + 1, 34, 20, c); R(X + 1, Y + 1, 34, 3, '#ffffff33'); R(X + 13, Y - 3, 10, 4, '#2a2230'); R(X + 7, Y + 1, 3, 20, '#00000055'); R(X + 26, Y + 1, 3, 20, '#00000055'); }
  const cx = x + h * 38 + 16; ctx.strokeStyle = '#8b909c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, y - 18, 16, 0, 7); ctx.stroke(); ctx.lineWidth = 1; for (let a = 0; a < 6; a++) { ctx.beginPath(); ctx.moveTo(cx, y - 18); ctx.lineTo(cx + Math.cos(a) * 15, y - 18 + Math.sin(a) * 15); ctx.stroke(); }
}
function bike(x, y, i) {
  const v = DECOR.get('tout_velos');                  // vélo et cycliste dans la même image : huit poses, un tour de pédale, à fond
  if (v) { ctx.drawImage(v, (Math.floor(T * 16) + i * 3) % 8 * 96, i % 2 * 104, 96, 104, Math.round(x + 20 + i * 12) - 48, y + 1 - 104, 96, 104); return; }
  if (OBJ.has('velib')) { const r = ['egare_a_r', 'egare_b_r'][i % 2]; OBJ.put('velib', x + 20, y + 1); if (ATLAS[r + '5']) KIT.blit(r + (Math.floor((T * 6 + i) / 1.05) % 6), x + 15, y - 11, {}); return; }                                 // un Vélib' qui fait tourner la pompe, avec son pédaleur
  const a = T * 6 + i, col = ['#5a7050', '#6a5a72', '#86583e', '#4c6f8c'][i % 4];
  ctx.strokeStyle = '#8b909c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 34, y - 14, 12, 0, 7); ctx.stroke();
  R(x + 34 + Math.cos(a) * 9 - 1, y - 14 + Math.sin(a) * 9 - 1, 3, 3, '#e8e6de'); R(x + 34 - Math.cos(a) * 9 - 1, y - 14 - Math.sin(a) * 9 - 1, 3, 3, '#e8e6de');
  R(x + 4, y - 20, 28, 4, '#7a5a86'); R(x + 14, y - 32, 3, 14, '#7a5a86'); R(x + 9, y - 34, 13, 4, '#1a1620'); R(x + 30, y - 38, 3, 20, '#7a5a86'); R(x + 28, y - 40, 9, 3, '#1a1620'); R(x + 6, y - 4, 26, 4, '#3a3440');
  const rider = ['egare_a_r', 'egare_b_r'][i % 2]; if (ATLAS[rider + '5']) { KIT.blit(rider + (Math.floor(a / 1.05) % 6), x + 17, y - 9, {}); R(x + 30, y - 40, 3, 22, '#7a5a86'); R(x + 27, y - 42, 11, 3, '#1a1620'); return; }   // un vrai personnage : sa course fait tourner les pédales
  const f = Math.sin(a) * 5; R(x + 14, y - 34, 7, 12, '#2c3440'); R(x + 18, y - 26 + f, 6, 14, '#2c3440'); R(x + 11, y - 56, 13, 24, '#0d0b14'); R(x + 12, y - 55, 11, 22, col); R(x + 20, y - 50, 13, 4, col); R(x + 13, y - 68, 11, 12, '#c98a62'); R(x + 12, y - 70, 11, 6, ['#2a1a18', '#8e8c92', '#5a3020', '#1a1410'][i % 4]);
}
/* petit mobilier du métro : il donne une échelle et une vie à chaque couloir */
const PROPS = {
  bigdoor(x, y) { if (OBJ.has('grandeporte')) { OBJ.put('grandeporte', x, y - 2, { a: .6 }); OBJ.put('bidon_minium', x - 36, y + 1); return; }                                        // atelier : le tracé à la craie d'une très grande porte, du minium, du caoutchouc
    ctx.globalAlpha = .5; ctx.strokeStyle = '#d8d0c4'; ctx.lineWidth = 2; ctx.setLineDash([9, 5]); ctx.strokeRect(x - 66, y - 214, 132, 210); ctx.beginPath(); ctx.moveTo(x - 66, y - 214); ctx.lineTo(x + 66, y - 4); ctx.moveTo(x + 66, y - 214); ctx.lineTo(x - 66, y - 4); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(x, y - 109, 26, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    R(x - 74, y - 214, 3, 210, '#cfc8bc55'); for (let i = 0; i < 9; i++) R(x - 78, y - 214 + i * 26, 9, 2, '#cfc8bc88');
    R(x - 54, y - 17, 18, 17, '#0d0b14'); R(x - 53, y - 16, 16, 15, '#7a7e8c'); R(x - 53, y - 16, 16, 4, '#c0381c'); R(x - 47, y - 12, 4, 8, '#c0381c'); R(x - 38, y - 3, 26, 3, '#a83018');
    for (const [o, w] of [[14, 30], [30, 22], [22, 26]]) { R(x + o, y - 5 - (o === 22 ? 5 : 0), w, 5, '#0a0a0c'); R(x + o, y - 5 - (o === 22 ? 5 : 0), w, 1, '#3a3a40'); }
  },
  bunk(x, y) { if (OBJ.put('lits', x, y + 1)) return;                                           // lits superposés, couverture jetée
    for (const o of [-40, 37]) { R(x + o - 1, y - 74, 6, 74, '#0d0b14'); R(x + o, y - 73, 4, 73, '#5a5e6a'); }
    for (const o of [-24, -58]) { R(x - 38, y + o, 76, 8, '#0d0b14'); R(x - 37, y + o + 1, 74, 6, '#8a7a6a'); R(x - 37, y + o - 5, 18, 7, '#c8c0b4'); }
    R(x - 16, y - 66, 50, 9, '#4a3a5a'); R(x - 16, y - 66, 50, 2, '#6a5a80'); R(x + 4, y - 32, 32, 22, '#6a3a34'); R(x + 4, y - 32, 32, 2, '#96584c'); for (let i = 0; i < 4; i++) R(x + 6 + i * 8, y - 11, 4, 4 + i % 2 * 3, '#6a3a34');
  },
  tally(x, y) { if (OBJ.put('craie', x, y - 50, { a: .8 })) return;                                          // des jours comptés à la craie, le dernier paquet inachevé
    for (let g = 0; g < 11; g++) { const X = x - 54 + g % 6 * 19, Y = y - 92 + (g / 6 | 0) * 19, n = g === 10 ? 3 : 4; for (let i = 0; i < n; i++) R(X + i * 4, Y + i % 2, 1, 11, '#cfc8bc'); if (n === 4) for (let i = 0; i < 16; i += 2) R(X - 2 + i, Y + 9 - i * .5, 2, 1, '#cfc8bc'); }
  },
  larder(x, y) { if (OBJ.put('garde_manger', x, y + 2)) return;                                         // le garde-manger des Cousins : os et sacoches volées
    for (let i = 0; i < 9; i++) { const X = x - 42 + i * 10, Y = y - 3 - (i * 5) % 9; R(X - 1, Y - 1, 16, 5, '#0d0b14'); R(X, Y, 14, 3, '#cfc4ac'); R(X - 1, Y - 1, 3, 5, '#e8dfc8'); R(X + 12, Y - 1, 3, 5, '#e8dfc8'); }
    for (const [o, h, c] of [[-26, 14, '#6f4a18'], [6, 18, '#3d5666'], [26, 12, '#7c2f34']]) { R(x + o - 11, y - h - 12, 22, 19, '#0d0b14'); R(x + o - 10, y - h - 11, 20, 17, c); R(x + o - 10, y - h - 11, 20, 6, '#ffffff22'); R(x + o - 2, y - h - 6, 4, 4, '#c8a040'); }
    R(x - 6, y - 40, 12, 10, '#0d0b14'); R(x - 5, y - 39, 10, 8, '#e8dfc8'); R(x - 4, y - 37, 3, 3, '#0d0b14'); R(x + 2, y - 37, 3, 3, '#0d0b14');
  },
  door(x, y) { if (OBJ.put('porte_service', x, y + 1)) return;                                           // porte de service, un filet de lumière dessous
    R(x - 21, y - 82, 42, 82, '#0d0b14'); R(x - 18, y - 79, 36, 79, '#3a4048'); R(x - 15, y - 74, 30, 30, '#434a54'); R(x - 15, y - 38, 30, 32, '#434a54'); R(x + 9, y - 42, 5, 4, '#c8a040'); R(x - 18, y - 2, 36, 2, '#ffd86099');
    R(x - 12, y - 92, 24, 8, '#0d0b14'); R(x - 11, y - 91, 22, 6, '#2f6a48'); R(x - 3, y - 90, 6, 4, '#c8f0d0');
  },
  fan(x, y) { if (OBJ.mid('ventilo_' + Math.floor(T * 10 + x) % 4, x, y) || OBJ.mid('ventilo', x, y)) return;                                            // ventilateur de gaine
    R(x - 24, y - 24, 48, 48, '#0d0b14'); R(x - 22, y - 22, 44, 44, '#2e3038'); ctx.fillStyle = '#0a0a10'; ctx.beginPath(); ctx.arc(x, y, 19, 0, 7); ctx.fill();
    const a = T * 1.3 + x; ctx.fillStyle = '#5a5e6a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 17, a + i * 1.571, a + i * 1.571 + .62); ctx.fill(); }
    R(x - 3, y - 3, 6, 6, '#8a8e9c'); for (const o of [-20, 17]) for (const q of [-20, 17]) R(x + o, y + q, 3, 3, '#7a7e8c');
  },
  reel(x, y) { if (OBJ.put('touret', x, y + 1)) return;                                           // touret de câble
    ctx.fillStyle = '#0d0b14'; ctx.beginPath(); ctx.arc(x, y - 22, 23, 0, 7); ctx.fill(); ctx.fillStyle = '#7a5a3a'; ctx.beginPath(); ctx.arc(x, y - 22, 21, 0, 7); ctx.fill(); ctx.fillStyle = '#1c1a22'; ctx.beginPath(); ctx.arc(x, y - 22, 14, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a3844'; ctx.lineWidth = 1; for (const r of [6, 9, 12]) { ctx.beginPath(); ctx.arc(x, y - 22, r, 0, 7); ctx.stroke(); } R(x - 2, y - 24, 4, 4, '#a88a5a');
  },
  bags(x, y) { if (ATLAS.cover0 && ATLAS.cover0[2] > 60) { const a = ATLAS.cover0; ctx.drawImage(atlas, a[0], a[1], a[2], a[3], Math.round(x - a[4]), Math.round(y - a[5]), a[2], a[3]); return; } for (const [o, h, c] of [[-34, 0, '#6e6450'], [-10, 0, '#7a7058'], [14, 0, '#686048'], [-22, 12, '#7e745c'], [2, 12, '#726850'], [-10, 24, '#7a7058']]) { R(x + o, y - 13 - h, 26, 13, '#0d0b14'); R(x + o + 1, y - 12 - h, 24, 11, c); R(x + o + 2, y - 12 - h, 20, 2, '#ffffff22'); R(x + o + 11, y - 9 - h, 1, 7, '#00000055'); } },
  valve(x, y) { if (OBJ.put('vanne', x, y + 1)) { const k = (T * .7 + x * .013) % 1; if (k < .55) R(x + 8, y - 34 + k * k * 110, 2, 4, '#9ad0d8'); return; }                                          // conduite et volant, qui goutte
    R(x - 5, y - 96, 10, 96, '#0d0b14'); R(x - 4, y - 96, 8, 96, '#4e5a5e'); R(x - 3, y - 96, 2, 96, '#7a8a8e'); R(x - 9, y - 62, 18, 6, '#5a666a'); R(x - 9, y - 40, 18, 6, '#5a666a');
    if (!DECOR.put('tout_volant_objet', x, y - 35, { s: .52 })) { ctx.strokeStyle = '#a03a30'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 48, 11, 0, 7); ctx.stroke(); R(x - 10, y - 49, 20, 2, '#a03a30'); R(x - 1, y - 58, 2, 20, '#a03a30'); }
    const k = (T * .7 + x * .013) % 1; if (k < .55) R(x + 8, y - 34 + k * k * 110, 2, 4, '#9ad0d8'); R(x + 2, y - 2, 16, 2, '#4a788488');
  },
  tools(x, y) { if (OBJ.put('etabli', x, y + 1)) return;                                          // établi
    R(x - 34, y - 32, 68, 6, '#0d0b14'); R(x - 33, y - 31, 66, 4, '#7a5a3a'); for (const o of [-30, 26]) R(x + o, y - 27, 4, 27, '#3a2a1e'); R(x - 30, y - 12, 60, 3, '#3a2a1e');
    R(x - 26, y - 38, 14, 6, '#8a3a30'); R(x - 6, y - 35, 16, 3, '#9a9eac'); R(x + 14, y - 44, 9, 12, '#4a5a6a'); R(x - 24, y - 24, 18, 12, '#5a4a3a');
    for (const [o, h] of [[-26, 14], [-14, 20], [-2, 12], [10, 18], [22, 15]]) R(x + o, y - 74, 3, h, '#7a7e8c'); R(x - 32, y - 78, 64, 4, '#3a2a1e');
  },
  stove(x, y) { if (OBJ.has('brasero')) { OBJ.put('brasero', x, y + 1); OBJ.has('flamme_0') && OBJ.put(OBJ.frame('flamme', 12, T + x), x, y - 34); glowAt(BG.T.warm, x, y - 40, .9 + Math.sin(T * 9) * .1); return; }                                          // bidon transformé en brasero
    R(x - 12, y - 28, 24, 28, '#0d0b14'); R(x - 11, y - 27, 22, 26, '#4a3a34'); for (const h of [8, 16]) for (let i = 0; i < 3; i++) R(x - 8 + i * 6, y - h - 4, 4, 5, '#ff8a30');
    for (let i = 0; i < 4; i++) { const h = 8 + Math.sin(T * 11 + i * 2 + x) * 5; R(x - 10 + i * 5, y - 28 - h, 5, h, i % 2 ? '#ffb03a' : '#ff7a28'); } glowAt(BG.T.warm, x, y - 34, .9 + Math.sin(T * 9) * .1);
  },
  boat(x, y) { if (OBJ.put('barque', x, y + 3)) return;                                           // une barque de station, tirée au sec
    ctx.fillStyle = '#0d0b14'; ctx.beginPath(); ctx.moveTo(x - 44, y - 24); ctx.lineTo(x + 44, y - 24); ctx.lineTo(x + 30, y); ctx.lineTo(x - 32, y); ctx.fill(); ctx.fillStyle = '#5a4a3a'; ctx.beginPath(); ctx.moveTo(x - 41, y - 22); ctx.lineTo(x + 41, y - 22); ctx.lineTo(x + 28, y - 2); ctx.lineTo(x - 30, y - 2); ctx.fill(); R(x - 41, y - 22, 82, 3, '#8a7252'); R(x - 34, y - 12, 66, 1, '#2a2018'); R(x - 10, y - 27, 52, 3, '#a08860');
  },
};
/* la rame de Saint-Mandé : ses fenêtres allumées et sa cheminée, en pixels depuis son bord gauche */
const RAME = /*RAME*/[[60], [150], [240]], CHEMINEE = /*CHEM*/250;
function drawPlaces() {
  if (LEVEL.n !== 1) return;
  const see = (c0, r0, c1, r1) => px(c1) > camX && px(c0) < camX + W && px(r1) > camY && px(r0) < camY + H;
  // Saint-Mandé : la rame échouée devenue maisons, les champignons sur les livres, les huit Vélib'
  if (see(4, 80, 32, 93)) {
    const y = px(93), x = px(8);
    if (OBJ.has('rame')) {
      OBJ.put('rame', x + 150, y + 3); for (const [q, w] of RAME) glowAt(BG.T.warm, x + q, y - 74, .34 + Math.sin(T * 7 + q) * .04);
      for (let i = 0; i < 4; i++) { const k = (T * .4 + i / 4) % 1; if (OBJ.has('fumee_0')) OBJ.mid(OBJ.step('fumee', k), x + CHEMINEE + Math.sin(k * 6 + i) * 6, y - 136 - k * 50, { a: .5 * (1 - k) }); }
      OBJ.hang('linge', px(5.6), y - 152); OBJ.put('livres', px(21) + 25, y + 1); OBJ.put('livres', px(21) + 93, y + 1, { flip: true });
    } else {
    R(x, y - 116, 300, 104, '#15121c'); R(x + 3, y - 113, 294, 98, '#2f5a4c'); R(x + 3, y - 113, 294, 8, '#5c8a78'); R(x + 3, y - 44, 294, 10, '#e8e2cc');
    for (let i = 0; i < 5; i++) { const X = x + 16 + i * 58, on = i !== 3; R(X, y - 96, 42, 40, '#0f0d16'); R(X + 2, y - 94, 38, 36, on ? '#c88a40' : '#2a2434'); if (on) { R(X + 2, y - 94, 10, 36, ['#7c2f34', '#41596a', '#8a6a34'][i % 3]); R(X + 30, y - 94, 10, 36, ['#7c2f34', '#41596a', '#8a6a34'][i % 3]); glowAt(BG.T.warm, X + 21, y - 76, .35 + Math.sin(T * 7 + i * 2) * .04); } }
    R(x + 250, y - 146, 10, 32, '#3a3440'); for (let i = 0; i < 4; i++) { const k = (T * .4 + i / 4) % 1; ctx.globalAlpha = .3 * (1 - k); R(x + 250 + Math.sin(k * 6 + i) * 6, y - 150 - k * 50, 10 + k * 8, 8, '#8a8494'); } ctx.globalAlpha = 1;
    ctx.strokeStyle = '#8a8494'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px(4), y - 150); ctx.quadraticCurveTo(px(6.5), y - 138, x, y - 128); ctx.stroke(); for (let i = 0; i < 3; i++) R(px(4.6) + i * 22, y - 146 + i * 4, 14, 20, ['#c8c0b0', '#7c4a3e', '#5a7086'][i]);
    for (const X of [px(21), px(21) + 58]) { R(X, y - 58, 50, 58, '#2a1c14'); for (const h of [40, 22, 4]) { R(X + 3, y - h - 14, 44, 14, '#120d0a'); for (let i = 0; i < 9; i++) R(X + 5 + i * 5, y - h - 10 + i % 3, 4, 10 - i % 3, ['#7c2f34', '#41596a', '#8a7450', '#3f6a58'][i % 4]); for (let i = 0; i < 3; i++) { R(X + 9 + i * 14, y - h - 16, 2, 6, '#e8dcc8'); R(X + 6 + i * 14, y - h - 19, 8, 4, '#e8c8a0'); } } } }
  }
  if (see(26, 80, 50, 93)) {
    for (let i = 0; i < 4; i++) { bike(px(26.4) + i * 50, px(93), i); }
    const x = px(37), y = px(93);                        // la pompe et son volant
    const pompe = OBJ.put('pompe', x + 37, y + 1); if (!pompe) { R(x, y - 62, 74, 62, '#0d0b14'); R(x + 2, y - 60, 70, 58, '#4a5a56'); R(x + 2, y - 60, 70, 5, '#7a8e86'); } const wh = DECOR.get('tout_volant_objet'); if (pompe) OBJ.mid('volant', x + 78, y - 34, { rot: Math.floor(T * 8) / 8 * 2, s: .8 }); else if (wh) { ctx.save(); ctx.translate(x + 36, y - 34); ctx.rotate(Math.floor(T * 8) / 8 * 2); ctx.drawImage(wh, -wh.width / 2, -wh.height / 2); ctx.restore(); } else { ctx.strokeStyle = '#8a4a34'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x + 36, y - 38, 24, 0, 7); ctx.stroke(); }
  }
  // le local de la pompe : tuyau de fonte et règle en émail
  if (see(30, 26, 50, 93)) {
    const top = Math.max(px(27), camY - 40), bot = Math.min(px(91), camY + H + 40); if (bot > top) { const x = px(39.2); if (!OBJ.colY('conduite', x + 17, px(27), px(91))) { R(x, top, 34, bot - top, '#1a1c22'); R(x + 4, top, 10, bot - top, '#4e545e'); R(x + 24, top, 6, bot - top, '#0f1014'); for (let y = px(27); y < px(91); y += 118) { R(x - 5, y, 44, 14, '#5a606a'); R(x - 5, y + 14, 44, 3, '#0f1014'); for (const o of [0, 14, 28]) R(x + o, y + 5, 4, 4, '#23252c'); } } }
    text('CHAUFFERIE', px(36), px(84), 8, '#c8b48a', 'center');
    /* 26, y1 - y0 + 2, '#0d0b14'); R(x, y0, 22, y1 - y0, '#ece8dc'); R(x, y0, 3, y1 - y0, '#ffffff');
    for (let i = 0, y = y0 + 6; y < y1 - 4; y += 8, i++) R(x + (i % 5 ? 12 : 6), y, i % 5 ? 8 : 14, 2, '#23304a');
    for (let i = 0; i < 6; i++) text(String(220 - i * 10), x + 34, y0 + 12 + i * 40, 8, '#ece8dc', 'left'); R(x - 4, y0 + 138, 32, 4, '#c0262c'); */
  }
  // le barrage Ouest : tôles, ballast, une bougie
  if (see(50, 30, 58, 45)) { const y = px(44); if (OBJ.has('toles')) OBJ.put('toles', px(53), y + 2); else for (let i = 0; i < 5; i++) { const x = px(50.4) + i * 25, h = 96 + (i * 37 % 50); R(x, y - h, 24, h, '#0d0b14'); for (let j = 1; j < 23; j += 4) R(x + j, y - h + 1, 2, h - 1, i % 2 ? '#7a5a48' : '#5e6a70'); R(x + 1, y - h + 1, 22, h - 1, '#00000033'); } if (OBJ.nine('plaque', px(53) - 66, y - 196, 132, 26, [9, 8])) text('BARRAGE OUEST', px(53), y - 179, 8, '#e8f0f4', 'center'); else text('BARRAGE OUEST', px(53), y - 160, 8, '#c8b48a', 'center'); }
  for (const [c, r] of LEVEL.candles) if (onView(px(c), px(r), 60)) { const x = px(c), y = px(r), f = Math.sin(T * 13) * .1; if (OBJ.put('bougie', x, y + 1)) { glowAt(BG.T.warm, x, y - 18, .9 + f); continue; } R(x - 7, y - 3, 14, 3, '#8a7450'); R(x - 3, y - 14, 6, 12, '#ece8dc'); R(x - 1, y - 19, 3, 5, '#ffd860'); glowAt(BG.T.warm, x, y - 18, .9 + f); }
  // haut-parleurs de la Régie
  for (const [c, r] of LEVEL.radio) if (onView(px(c), px(r) - 140, 60)) { const x = px(c), y = px(r) - 150; if (OBJ.mid('hautparleur', x - 8, y)) continue; R(x - 2, y - 30, 4, 24, '#3a3440'); R(x - 12, y - 8, 24, 18, '#0d0b14'); R(x - 11, y - 7, 22, 16, '#35633f'); ctx.fillStyle = '#5c9460'; ctx.beginPath(); ctx.moveTo(x - 10, y + 1); ctx.lineTo(x - 26, y - 11); ctx.lineTo(x - 26, y + 13); ctx.fill(); }
  // la tanière : chaleur, os, objets volés, et des yeux au fond
  if (see(404, 30, 498, 93)) {
    ctx.save(); ctx.beginPath(); for (const [a, b, c, d] of [[404, 41, 414, 64], [404, 54, 454, 64], [442, 54, 454, 93], [454, 72, 506, 93]]) ctx.rect(px(a), px(b), px(c - a), px(d - b)); ctx.clip(); ctx.globalAlpha = .2; R(px(404), px(41), px(102), px(52), '#ff5a20'); ctx.restore();
    for (const c of [416, 431, 445, 458, 484, 494]) bones(px(c), px(c < 442 ? 64 : 93));
    loot(px(420), px(64), 2); loot(px(434.5), px(64), 2); loot(px(467), px(93), 4); loot(px(482), px(93), 3); loot(px(491), px(93), 3);
    for (let i = 0; i < 14; i++) { const x = px(457 + (i * 13) % 39), y = px(74 + (i * 5) % 9); if (Math.floor(T * 2 + i * 1.7) % 9 && !(bossRef && bossRef.dead)) { R(x, y, 3, 3, '#ff9a20'); R(x + 7, y, 3, 3, '#ff9a20'); } }
  }
  // Nation : bannières de la Régie
  if (see(806, 76, 858, 93)) for (const c of [812, 826, 840, 852]) { const x = px(c), y = px(77); if (OBJ.hang('banniere', x + 23, y - 2)) continue; R(x, y, 46, 118, '#0d0b14'); R(x + 1, y, 44, 116, '#e8e6de'); R(x + 1, y, 44, 10, '#35633f'); R(x + 1, y + 106, 44, 10, '#35633f'); wheel(x + 23, y + 56, 17, '#35633f'); }
}
/* dehors : ciel sale, avenue en ruine */
function drawOutside() {
  if (LEVEL.n !== 1) return;
  const S = LEVEL.surface, x0 = Math.max(px(S.col0), camX), x1 = Math.min(px(S.col1), camX + W), y0 = Math.max(px(4), camY), y1 = Math.min(px(50), camY + H);
  if (x1 <= x0 || y1 <= y0) return;
  if (!skyline) makeSkyline();
  const peint = DECOR.get('n1_dehors_loin'); ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  const bands = ['#6c686e', '#757076', '#7e797c', '#878082', '#8e8786', '#948c88'];
  bands.forEach((c, i) => R(x0, px(10) + i * 124 - (i ? 0 : 600), x1 - x0, i ? 124 : 724, c)); R(x0, px(41), x1 - x0, px(10), '#3a3238');
  if (peint) { R(x0, y0, x1 - x0, px(30) - y0, peint.top); DECOR.far('n1_dehors_loin', px(41) - 256, .3); R(x0, y0, x1 - x0, y1 - y0, 'rgba(40,40,48,.3)'); } else skyline.forEach((c, i) => { const f = i ? .35 : .65, off = px(S.col0) + (camX - px(S.col0)) * f, y = px(41) - c.height; for (let x = off - c.width; x < x1; x += c.width) if (x + c.width > x0) ctx.drawImage(c, Math.round(x), y); });
  for (let i = 0; i < 5; i++) { ctx.globalAlpha = .13; const y = px(12) + i * 118 + Math.sin(T * .3 + i) * 10; R(x0, y, x1 - x0, 90, '#b4aeb0'); } ctx.globalAlpha = 1;   // brume
  R(x0, px(40), x1 - x0, px(10), '#2a242a'); for (let x = Math.floor(x0 / 32) * 32; x < x1; x += 32) for (let r = 0; r < 14; r++) R(x + (r % 2) * 16, px(40) + r * 18, 30, 16, '#3a3236'); if (OBJ.fill('pierres', x0, px(40), x1, px(50))) R(x0, px(40), x1 - x0, px(10), 'rgba(16,10,22,.45)');   // mur de la tranchée
  ctx.restore();
  // mobilier : bouche de métro, bus, voitures, réverbères
  const y = px(40), lamp = x => { if (OBJ.put('reverbere', x + 2, y + 2)) return; R(x, y - 170, 5, 170, '#1f2a28'); R(x - 14, y - 172, 34, 5, '#1f2a28'); R(x - 16, y - 168, 10, 12, '#8a9a90'); };
  for (const c of [326, 349, 377, 401]) if (onView(px(c), y - 80, 60)) lamp(px(c));
  for (const [c, r, w] of [[329, 36, 168], [380, 36, 168]]) if (onView(px(c) + 80, y - 40, 120)) { const x = px(c); if (DECOR.put('n3_bus_objet', x + w / 2, y + 2)) continue; R(x, y - 94, w, 84, '#15121c'); R(x + 3, y - 91, w - 6, 78, '#5e6a60'); R(x + 3, y - 50, w - 6, 8, '#8a9a8a'); for (let i = 0; i < 4; i++) { R(x + 10 + i * 40, y - 84, 32, 28, '#1a1820'); R(x + 10 + i * 40, y - 58, 32, 4, '#d8d4cc'); } for (const o of [30, 136]) { ctx.fillStyle = '#15121c'; ctx.beginPath(); ctx.arc(x + o, y - 10, 13, 0, 7); ctx.fill(); } }
  for (const c of [341, 394]) if (onView(px(c), y, 90)) { const x = px(c); if (OBJ.put('voiture', x + 42, y + 2, { flip: c > 350 })) continue; R(x, y - 28, 84, 20, '#15121c'); R(x + 2, y - 26, 80, 16, '#6a4438'); R(x + 18, y - 42, 42, 16, '#15121c'); R(x + 20, y - 40, 38, 14, '#2a2630'); R(x + 18, y - 45, 42, 4, '#d8d4cc'); for (const o of [16, 66]) { ctx.fillStyle = '#0d0b14'; ctx.beginPath(); ctx.arc(x + o, y - 8, 9, 0, 7); ctx.fill(); } }
  if (onView(px(363), px(50), 300) && !OBJ.rowX('voie_neige', px(352), px(374), px(50) - OBJ.size('voie_neige')[1] + 6)) { for (let x = px(352); x < px(374); x += 24) R(x, px(50) - 4, 14, 4, '#4a3220'); R(px(352), px(50) - 7, px(22), 3, '#8a8894'); }   // les rails de la Petite Ceinture
}
/* neige grise : au sol, sur les toits, et qui tombe */
function drawSnow() {
  if (LEVEL.n !== 1) return;
  const S = LEVEL.surface, x0 = Math.max(px(S.col0), camX), x1 = Math.min(px(S.col1), camX + W);
  if (x1 <= x0 || camY > px(51)) return;
  const cap = (a, b, y) => { if (OBJ.rowX('bord_neige', Math.max(a, px(S.col0)), Math.min(b, px(S.col1)), y - 5)) return; a = Math.max(a, x0); b = Math.min(b, x1); for (let x = Math.floor(a / 8) * 8; x < b; x += 8) if (x >= a - 8) R(Math.max(a, x), y - 3 - (x * 7 / 8 % 3 | 0), Math.min(8, b - x), 6 + (x / 8 * 5 % 4 | 0), '#c8c6c8'); };
  cap(px(322), px(352), px(40)); cap(px(374), px(404), px(40)); cap(px(352), px(374), px(50));
  if (!DECOR.get(PLATE.SHEET)) for (const p of platforms) if (p.y < px(50) && p.x >= px(322) && p.x < px(404)) cap(p.x, p.x + p.w, p.y);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, camY, x1 - x0, px(50) - camY); ctx.clip();
  for (let i = 0; i < 90; i++) { const d = .5 + (i % 5) * .22, x = camX + (((i * 137.5 - camX * d * .4 + Math.sin(T * .7 + i) * 24 - T * 26 * d) % W) + W) % W, y = camY + ((i * 71.3 + T * 46 * d - camY * .2) % H + H) % H, s = d > 1 ? 3 : 2; if (!solidAt(x, y)) R(x, y, s, s, d > 1 ? '#e0dedc' : '#a8a4a8'); }
  ctx.restore();
}
/* l'issue de la tanière et la porte étanche de Nation */
function drawDoor() {
  const d = LEVEL.den;
  if (onView(px(d.col), px(90), 60)) { const k = denOpen ? Math.min(1, denT * 1.4) : 0, h = px(d.r1 - d.r0) * (1 - k), x = px(d.col), y = px(d.r0); if (OBJ.has('porte_planches')) { ctx.save(); ctx.beginPath(); ctx.rect(x - 8, y - 2, 40, h + 4); ctx.clip(); OBJ.put('porte_planches', x + 12, y + h + 1); ctx.restore(); } else for (let i = 0; i < 5; i++) if ((i + 1) * 24 <= h + 4) { R(x - 2, y + i * 24, 28, 23, '#0d0b14'); R(x - 1, y + i * 24 + 1, 26, 21, i % 2 ? '#6a4a30' : '#5e6a70'); } }
  const D = LEVEL.door, x = px(D.col0), w = px(D.col1 - D.col0), y0 = px(D.r0), h = px(D.r1 - D.r0);
  if (!onView(x + w / 2, y0 + h / 2, 160)) return;
  if (OBJ.has('porte_blindee')) { const hh = h * (1 - door.open); if (hh >= 3) { ctx.save(); ctx.beginPath(); ctx.rect(x - 14, y0, w + 28, hh + 2); ctx.clip(); OBJ.put('porte_blindee', x + w / 2, y0 + hh + 1); ctx.restore(); } OBJ.put('porte_linteau', x + w / 2, y0 + 4); return; }
  R(x - 26, y0 - 34, w + 52, 34, '#0d0b14'); R(x - 24, y0 - 32, w + 48, 30, '#6a727c'); R(x - 24, y0 - 32, w + 48, 4, '#a8b0b8'); for (let i = 0; i < w + 40; i += 20) R(x - 20 + i, y0 - 18, 10, 8, i % 40 ? '#0d0b14' : '#ffd23a');
  const hh = h * (1 - door.open); if (hh < 3) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y0, w, hh); ctx.clip(); const y = y0 + hh - h;
  R(x, y, w, h, '#0d0b14'); R(x + 2, y + 2, w - 4, h - 4, '#8a929c'); R(x + 2, y + 2, 5, h - 4, '#c0c8d0'); for (let r = 0; r < 4; r++) R(x + 2, y + 12 + r * 52, w - 4, 7, '#5a626c');
  for (let r = 0; r < 8; r++) for (const o of [14, w - 18]) R(x + o, y + 8 + r * 27, 5, 5, '#3a424c');
  wheel(x + w / 2, y + h / 2, 26, '#35633f');
  R(x + w - 7, y, 7, h, '#16161a'); R(x + w - 5, y, 2, h, '#3a3a40');   // le joint en caoutchouc, du côté de Paris
  ctx.restore();
}
function barrelShape(d) {
  if (OBJ.put(d.fuse > 0 ? 'baril_chaud' : 'baril', d.x, d.y + 1)) return;
  const x = d.x - 11, y = d.y - 32, hot = d.fuse > 0;
  R(x - 1, y - 1, 24, 34, '#0d0b14'); R(x, y, 22, 32, hot ? '#fff0c0' : '#a8322e'); R(x, y, 6, 32, hot ? '#fff' : '#c84a3a'); R(x + 17, y, 5, 32, hot ? '#e0c080' : '#7a2226');
  R(x - 1, y + 6, 24, 3, '#3a3440'); R(x - 1, y + 23, 24, 3, '#3a3440');
  R(x + 6, y + 12, 10, 8, '#ffd23a'); R(x + 10, y + 13, 2, 4, '#0d0b14'); R(x + 10, y + 18, 2, 1, '#0d0b14');
}
/* chaque nouvelle zone a son décor, pour qu'on sache où l'on est */
function drawDecor() {
  if (LEVEL.n !== 1) return;
  const see = (x0, x1, y0, y1) => x1 > camX && x0 < camX + W && y1 > camY && y0 < camY + H;
  // l'atelier : rames au garage, pont roulant et chaînes
  if (see(px(244), px(292), px(29), px(93))) {
    for (const [c, r, tone] of [[246, 93, '#3d5a52'], [276, 79, '#5a4a3a'], [252, 43, '#4a3f5a']]) {
      const x = px(c), y = px(r); if (DECOR.put('n1_grue_objet', x + 118, y)) continue;
      R(x, y - 92, 230, 80, '#15121c'); R(x + 3, y - 89, 224, 74, tone); R(x + 3, y - 89, 224, 5, '#ffffff22');
      for (let i = 14; i < 200; i += 44) { R(x + i, y - 74, 30, 30, '#0f0d16'); R(x + i + 4, y - 71, 8, 3, '#ffffff33'); }
      R(x + 3, y - 34, 224, 6, '#00000044');
      for (const o of [30, 62, 168, 200]) { ctx.fillStyle = '#0f0d16'; ctx.beginPath(); ctx.arc(x + o, y - 11, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#4a4654'; ctx.beginPath(); ctx.arc(x + o, y - 11, 4, 0, 7); ctx.fill(); }
    }
    if (!OBJ.rowX('pont_roulant', px(244), px(292), px(33) - 6)) { R(px(244), px(33), px(48), 9, '#6a5a2a'); R(px(244), px(33) + 9, px(48), 3, '#2a2410'); }
    for (const [c, len] of [[249, 130], [263, 210], [279, 90], [286, 260]]) {
      const x = px(c) + Math.sin(T * .9 + c) * 3; if (OBJ.has('crochet') && PLATE.rope('chaine', x, px(33) + 14, px(33) + 12 + len)) { OBJ.hang('crochet', x, px(33) + 6 + len); continue; }
      for (let y = 0; y < len; y += 9) R(x - 2, px(33) + 12 + y, 4, 6, y % 18 ? '#6a6672' : '#8a8694');
      R(x - 6, px(33) + 12 + len, 12, 5, '#c8a040'); R(x + 3, px(33) + 17 + len, 4, 9, '#c8a040'); R(x - 3, px(33) + 23 + len, 8, 4, '#c8a040');
    }
  }
  // le puits : grosses conduites, échelle de crue, reflet froid
  if (see(px(306), px(322), px(32), px(93))) {
    const top = Math.max(px(32), camY - 40), bot = Math.min(px(93), camY + H + 40);
    for (const c of [307.5, 319]) {
      const x = px(c); if (OBJ.colY('conduite_verte', x + 20, px(32), px(93))) continue;
      R(x, top, 40, bot - top, '#1c2a28'); R(x + 5, top, 10, bot - top, '#3a5c54'); R(x + 30, top, 6, bot - top, '#0f1a18');
      for (let y = px(32); y < px(93); y += 130) { R(x - 5, y, 50, 12, '#4a6a60'); R(x - 5, y + 12, 50, 3, '#0f1a18'); }
    }
    for (let r = 44, n = 1; r <= 92; r += 8, n++) { R(px(313.6), px(r), 22, 3, '#8a9a70'); text(String(n * 2) + ' M', px(313.6) + 44, px(r) + 4, 8, '#8a9a70', 'center'); }
    ctx.globalAlpha = .1; R(px(306), px(72), px(16), px(21), '#3ac0e0'); ctx.globalAlpha = 1;
  }
}
function crateShape(x, base, flash) {
  if (!(flash > 0)) { const q = Math.abs(Math.round(x * 7 + base * 3)) % 7; if (q > 2 && OBJ.put('caisse_' + 'bcdb'[q - 3], x, base + 1)) return; if (DECOR.put('tout_caisse_objet', x, base)) return; }
  R(x - 16, base - 32, 32, 32, '#0d0b14'); R(x - 15, base - 31, 30, 30, flash > 0 ? '#fff' : '#8a5a2c');
  if (flash > 0) return;
  R(x - 15, base - 31, 30, 4, '#b98446'); R(x - 15, base - 5, 30, 4, '#5f3c1c'); R(x - 15, base - 31, 4, 30, '#a06c36'); R(x + 11, base - 31, 4, 30, '#6e4622');
  for (let i = 0; i < 22; i += 2) R(x - 11 + i, base - 27 + i, 3, 2, '#5f3c1c');
}
function drawCaptive(c) {
  const x = c.x - (c.freed ? Math.max(0, c.t - .7) * 130 : 0);
  if (!onView(x, c.y - 40, 60) || (c.freed && c.t > 2.2)) return;
  sprite(c.spr + '0', x, c.y + (c.freed && c.t > .7 ? -Math.abs(Math.sin(c.t * 12)) * 5 : 0), c.freed && c.t > .7);
  if (c.freed) return;
  for (const h of [40, 29, 18]) { R(x - 19, c.y - h, 38, 4, '#0d0b14'); R(x - 18, c.y - h + 1, 36, 2, '#c9a860'); }
  if (Math.floor(T * 3) % 2) text('!', x, c.y - 104, 16, '#ffd860', 'center');
}
function drawCage() {
  const x = cage.x, y = cage.y; if (!onView(x, y - 50, 80)) return;
  const freed = cage.open ? Math.max(0, cage.t - .8) * 60 : 0;
  if (!cage.open || cage.t < 5) sprite('colas0', x + freed, y, false, false);
  if (cage.open) return;
  const c = cage.flash > 0 ? '#ffffff' : '#7a7e8c';
  R(x - 30, y - 98, 60, 6, '#4a4e5a'); R(x - 30, y - 4, 60, 4, '#4a4e5a');
  for (let i = -28; i <= 28; i += 11) { R(x + i - 1, y - 94, 3, 90, c); R(x + i + 2, y - 94, 1, 90, '#20222a'); }
  if (!OBJ.mid('cadenas', x - 30, y - 48)) { R(x - 36, y - 52, 12, 12, '#d8b040'); R(x - 33, y - 58, 6, 6, '#8b909c'); }
  if (Math.floor(T * 3) % 2) text('!', x, y - 108, 16, '#ffd860', 'center');
}
function drawPlayer() {
  const x = P.x, y = P.y;
  if (N3.cur.hero?.() || ANIM.hero()) return;
  if (P.dead) { const r = Math.min(1, P.dead * 2.5) * -1.5 * P.face; ctx.save(); ctx.translate(Math.round(x), Math.round(y - 10)); ctx.rotate(r); sprite('legs_idle', 0, -28, P.face < 0); sprite('t_free', 0, -28, P.face < 0); ctx.restore(); return; }
  if (P.inv > 0 && !scene && Math.floor(T * 16) % 2) return;
  const legs = ANIM.legs(legsName()) || legsName(), hy = y - RIG.legs[legs] + (legs === 'legs_idle' && Math.floor(T * 2) % 2 ? 1 : 0);
  let torso = `t_${P.weapon}_${P.ang}_${P.recoil > 0 ? 1 : 0}`;
  if (P.knife > 0) torso = 't_knife' + Math.min(2, Math.floor((.24 - P.knife) / .08));
  else if (P.throwT > 0) torso = 't_throw' + Math.min(2, Math.floor((.3 - P.throwT) / .1));
  torso = ANIM.torso(torso) || torso;
  sprite(legs, x, y - RIG.legs[legs], P.face < 0);
  sprite(torso, x, hy + (P.landed > 0 ? 2 : 0), P.face < 0);
  if (P.mask) {                                         // le masque à gaz, sur le visage
    const f = P.face, hx = x + f * 8, my = hy - (RIG.lamp ? 36 : 33); if (!OBJ.mid('masque_profil', hx + f, my + 2, { flip: f < 0 })) { R(hx - 6, my - 5, 12, 12, '#0d0b14'); R(hx - 5, my - 4, 10, 10, '#33393c'); R(hx - (f > 0 ? 1 : 4), my - 3, 5, 4, '#a8d0c0'); R(hx + f * 5 - 3, my + 2, 7, 7, '#0d0b14'); R(hx + f * 5 - 2, my + 3, 5, 5, '#8a7450'); }
  }
  if (!P.mask && !OMB.lampOff) glowAt(BG.T.warm, x + P.face * 16, hy - (RIG.lamp ? 44 : 42), .28);
  if (P.reload > 0 && !scene) {                                   // jauge au-dessus de la tête
    const k = 1 - P.reload / WEAPONS[P.weapon].reload, top = y - (P.crouch ? 68 : 96);
    if (OBJ.mid('ui_pv', x, top + 3, { sx: .22, sy: .55 })) R(x - 13, top + 1, 26 * k, 4, '#ffd860'); else { R(x - 15, top, 30, 6, '#0d0b14'); R(x - 14, top + 1, 28, 4, '#3a3440'); R(x - 14, top + 1, 28 * k, 4, '#ffd860'); }
  }
}
function drawTurret(e) {
  const hit = e.flash > 0, x = e.x, y = e.y;
  if (e.dead) ctx.globalAlpha = Math.max(0, 1 - e.die / .8);
  if (OBJ.mid('tourelle_platine', e.side ? x - e.side * 12 : x, e.side ? y : y - 12, { rot: e.side ? 0 : Math.PI / 2 })) ; else if (e.side === 1) R(x - 16, y - 16, 8, 32, '#4a4e5a'); else if (e.side === -1) R(x + 8, y - 16, 8, 32, '#4a4e5a'); else R(x - 16, y - 16, 32, 8, '#4a4e5a');
  if (OBJ.has('tourelle_base')) { ctx.save(); ctx.translate(x, y); ctx.rotate(e.a); OBJ.blit('tourelle_canon', -(e.recoil > 0 ? 4 : 0), 0, 0, .5, { lit: hit }); ctx.restore(); OBJ.mid('tourelle_base', x, y, { lit: hit }); if (e.hot) { R(x - 3, y - 3, 6, 6, '#ff3a30'); glowAt(BG.T.red, x, y, .8); } ctx.globalAlpha = 1; return; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(e.a);
  const kick = e.recoil > 0 ? 4 : 0;
  R(2 - kick, -5, 26, 10, '#0d0b14'); R(4 - kick, -3, 23, 6, hit ? '#fff' : '#7a7e8c'); R(24 - kick, -4, 4, 8, '#3a3d46');
  ctx.restore();
  ctx.fillStyle = '#0d0b14'; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill();
  ctx.fillStyle = hit ? '#fff' : '#8a5a4a'; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill();
  R(x - 3, y - 3, 6, 6, e.dead ? '#333' : e.hot ? '#ff3a30' : '#ffb03a');
  if (e.hot) glowAt(BG.T.red, x, y, .8);
  ctx.globalAlpha = 1;
}
function drawCart(e) {
  const x = e.x + (e.st === 'rev' ? Math.sin(T * 70) * 2 : 0), G = e.y, y = G + (e.dead ? Math.min(14, e.die * 20) : 0);
  if (e.dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, e.die - 1) / .7);
  const hit = e.flash > 0;
  R(x - 54, G - 1, 108, 3, '#00000066');
  if (!MAL.rider(e, x, y) && !e.dead) { sprite('g_idle', x + 16, y - 22 - RIG.guard.g_idle, false); sprite('g_gun_0_0', x + 16, y - 22 - RIG.guard.g_idle, false); }
  const blinde = OBJ.has('draisine'); if (blinde) { const kick = e.recoil > 0 ? 5 : 0; OBJ.mid('mitrailleuse', x - 40 + kick, y - 58, { lit: hit }); OBJ.put('draisine', x, y - 6, { lit: hit }); for (const o of [-34, 34]) OBJ.mid('draisine_roue', x + o, y - 11, { rot: e.x / 12, lit: hit }); } else {
  R(x - 54, y - 40, 108, 30, '#0d0b14'); R(x - 52, y - 38, 104, 26, hit ? '#f4ece0' : '#35633f');
  R(x - 52, y - 38, 104, 4, '#5c9460'); R(x - 52, y - 18, 104, 6, '#1d3a26');
  for (let i = -48; i < 50; i += 14) R(x + i, y - 31, 3, 3, '#c8c0b4');
  R(x - 30, y - 34, 26, 18, '#e8e6de'); wheel(x - 17, y - 25, 6, '#35633f');
  ctx.fillStyle = '#3a3640'; ctx.beginPath(); ctx.moveTo(x - 52, y - 40); ctx.lineTo(x - 66, y - 12); ctx.lineTo(x - 52, y - 12); ctx.fill();
  const kick = e.recoil > 0 ? 5 : 0;
  R(x - 66 + kick, y - 68, 40, 14, '#0d0b14'); R(x - 64 + kick, y - 66, 38, 10, '#5a5e6a'); R(x - 64 + kick, y - 66, 38, 3, '#8b909c'); R(x - 68 + kick, y - 70, 6, 18, '#3a3d46');
  R(x - 34, y - 56, 16, 18, '#2a2630');
  for (const o of [-34, 34]) { ctx.fillStyle = '#14121a'; ctx.beginPath(); ctx.arc(x + o, y - 11, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#8a8894'; ctx.beginPath(); ctx.arc(x + o, y - 11, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#2a2832'; const a = e.x / 12; ctx.fillRect(Math.round(x + o + Math.cos(a) * 4 - 2), Math.round(y - 13 + Math.sin(a) * 4), 4, 4); ctx.fillRect(Math.round(x + o - Math.cos(a) * 4 - 2), Math.round(y - 13 - Math.sin(a) * 4), 4, 4); }
  R(x - 59, y - 36, 7, 9, '#ffffff'); } glowAt(BG.T.cold, x - 60, y - 31, 1); glowAt(BG.T.cold, x - 110, y - 28, .5);
  ctx.globalAlpha = 1;
  if (e.st === 'rev') text('!', x, y - 132, 16, '#ff6a50', 'center');
  if (e.dead && Math.random() < .12) boom(e.x + (Math.random() - .5) * 90, e.y - 20 - Math.random() * 60, 26, 0, false);
}
/* la roue dentée de la Régie */
function wheel(x, y, r, c) {
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; R(x + Math.cos(a) * r - r * .22, y + Math.sin(a) * r - r * .22, r * .44, r * .44, c); }
  ctx.fillStyle = '#e8e6de'; ctx.beginPath(); ctx.arc(x, y, r * .42, 0, 7); ctx.fill();
}
/* gardes : jambes et buste séparés, le fusil suit vraiment la visée */
function drawGuard(e) {
  const x = e.x, y = e.y, walk = Math.abs(e.vx) > 5, legs = ANIM.glegs(e, e.type === 'sniper' ? 'g_kneel' : walk ? 'g_walk' + (Math.floor(e.t * 8) % 6) : 'g_idle') || 'g_idle';
  const lit = e.flash > 0 || (e.dead && e.die < .08), pitch = Math.asin(Math.max(-1, Math.min(1, -Math.sin(e.a)))) * 180 / Math.PI;
  const aiming = e.type !== 'shield' || e.st === 'shoot', ang = aiming ? Math.max(-75, Math.min(75, Math.round(pitch / 15) * 15)) : -30;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  if (MAL.falls(e)); else if (e.dead) { ctx.rotate(Math.min(1.5, e.die * 4) * (e.vx > 0 ? 1 : -1)); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, e.die - .45) / .35); }
  else R(-15, -1, 30, 3, '#00000066');
  const flip = e.face > 0, hy = -RIG.guard[legs] + (!walk && Math.floor(e.t * 2) % 2);
  const bust = ANIM.gtorso(e, `g_${e.type === 'sniper' ? 'sniper' : 'gun'}_${ang}_${e.recoil > 0 ? 1 : 0}`) || 'g_gun_0_0';
  const up_ = e.st === 'shoot' || e.open > 0; if (e.type === 'shield') e.bk = Math.max(0, Math.min(1, (e.bk ?? (up_ ? 1 : 0)) + (up_ ? .13 : -.13))); const shut = () => { const b = e.st === 'bash' ? (e.s < .16 ? 14 : -6) : 0, k = e.bk * e.bk * (3 - 2 * e.bk); sprite('shield0', e.face * (20 - 37 * k + b), 3 * k - Math.sin(k * Math.PI) * 5, flip, false, .14 * k); }, aside = !e.dead && e.type === 'shield' && e.bk > .5; if (aside) shut();
  if (!MAL.soldier(e, bust, ang, lit)) { dyeing = N3.uniform(e); sprite(legs, 0, -RIG.guard[legs], flip, lit); sprite(bust, 0, hy, flip, lit); dyeing = null; N3.hat(e, bust, hy, flip, lit); }
  if (e.type === 'shield' && !aside && !e.dead) shut();
  ctx.restore(); ctx.globalAlpha = 1;
  if (e.dead) return;
  if (e.st === 'aim' || e.st === 'bash') text('!', x, y - 98, 16, '#ff6a50', 'center');
  if (e.type === 'sniper' && e.st === 'aim') {
    let d = 30; const sy2 = y - 64; while (d < 600 && !solidAt(x + Math.cos(e.a) * d, sy2 + Math.sin(e.a) * d)) d += 12;
    ctx.globalAlpha = Math.floor(T * 20) % 2 ? .9 : .4; ctx.strokeStyle = '#ff3a30'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + Math.cos(e.a) * 48, sy2 + Math.sin(e.a) * 48); ctx.lineTo(x + Math.cos(e.a) * d, sy2 + Math.sin(e.a) * d); ctx.stroke(); ctx.globalAlpha = 1; glowAt(BG.T.red, x + Math.cos(e.a) * 48, sy2 + Math.sin(e.a) * 48, 1);
  }
}
function drawEnemy(e) {
  if (N2.KINDS[e.type]) return V2.enemy(e);
  if (N3.KINDS[e.type]) return N3.draw(e);
  if (!onView(e.x, e.y - 60, 180) || ANIM.enemy(e)) return;
  if (e.type === 'draisine') return drawCart(e);
  if (e.type === 'turret') return drawTurret(e);
  if (e.type === 'gunner' || e.type === 'sniper' || e.type === 'shield') return drawGuard(e);
  const x = e.x, y = e.y, k = e.k, flip = e.face > 0, boss = e.type === 'boss', moving = Math.abs(e.vx) > 5;
  let name, rot = 0, ox = 0, oy = 0;
  const run = v => Math.floor(e.t * v) % 6;
  if (e.type === 'bat') name = e.st === 'dive' ? 'bat_dive' : e.cd > 1.65 ? 'bat_spit' : 'bat' + Math.floor(e.t * (e.vy < -20 ? 17 : 12)) % 6;
  else if (e.type === 'rat') name = !moving ? 'rat_i' + Math.floor(e.t * 3) % 2 : Math.abs(e.x - P.x) < 46 && (P.x - e.x) * e.face > 0 && Math.abs(e.y - P.y) < 40 ? 'rat_up' : 'rat' + Math.floor(e.t * 15) % 6;
  else if (e.type === 'walker') name = 'walker' + run(4);
  else if (e.type === 'cousin') {
    if (e.st === 'perch') { name = 'cousin_sit'; rot = Math.PI; oy = -50; }
    else if (e.st === 'throw') { name = 'cousin_sit'; oy = e.s < .15 ? -4 : 0; }
    else { name = !e.ground || e.leap ? 'cousin_leap' : moving ? 'cousin' + run(13) : 'cousin_sit'; if (!e.ground) rot = e.vy * .0009 * e.face; }
  } else {
    if (e.st === 'climb' && e.y < arena?.floor - 4 || e.st === 'hang') { rot = (e.st === 'hang' ? .5 : 1.15) * (e.st === 'hang' ? e.side : -e.side) * -1; ox = e.side * 26; oy = -10; }
    name = e.pose || (e.st === 'hang' ? (e.fling > 0 ? 'boss_up' : 'boss_sit') : e.st === 'climb' ? 'boss' + run(13) : e.st === 'sit' || e.st === 'stun' ? 'boss_sit' : e.st === 'dash' ? 'boss' + run(13) : (e.st === 'slam' || e.st === 'rock') ? (e.done ? 'boss_slam' : 'boss_up') : e.st === 'leap' ? (e.done ? 'boss_leap' : 'boss_sit') : moving ? 'boss' + run(7) : 'boss_sit');
    if (e.st === 'sit' && !scene && e.s < .6) ox = Math.sin(T * 60) * 2;
    if (e.st === 'stun') oy = Math.floor(T * 6) % 2 * 2;
    const w_ = !e.pose && !e.dead && ANIM.wall(e); if (w_) { name = w_; rot = ox = oy = 0; }
  }
  if (e.dead) {
    if (boss) { const u = e.die - 1.1; name = u < 0 ? 'boss_sit' : 'boss_leap'; if (u < 0) ox = Math.sin(T * 50) * 3; else { oy = -u * 620 + u * u * 60; ox = -u * 120; } }   // blessé, il s'enfuit par le haut
    else { rot = Math.min(1.5, e.die * 4) * (e.vx > 0 ? 1 : -1) * (flip ? -1 : 1); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, e.die - .45) / .35); }
  }
  if (!k.fly && !e.dead && e.st !== 'perch' && !(boss && arena && y < arena.floor - 4)) R(x - k.w / 2, y - 1, k.w, 3, '#00000066');
  if (boss && arena && e.y < arena.floor - 20 && e.st !== 'leap') R(x - 50, arena.floor - 2, 100, 4, '#00000066');
  if (boss && e.st === 'leap' && e.done && arena) R(x - 60, arena.floor - 2, 120, 5, '#000000aa');
  const sy = y + oy + (k.fly ? 10 : 0), lit = e.flash > 0 || (e.dead && e.die < .08);
  name = ANIM.frame(e, name) || name; e.frame = name; e.rot = rot;
  sprite(name, x + ox, sy, e.st === 'perch' ? !flip : flip, lit && !k.heavy, rot);
  if (lit && k.heavy) { const a = ctx.globalAlpha; ctx.globalAlpha = a * .3; sprite(name, x + ox, sy, flip, true, rot); ctx.globalAlpha = a; }
  ctx.globalAlpha = 1;
  if (e.dead) return;
  if (e.type === 'cousin' && e.st === 'throw' && e.s < .32) OBJ.mid('pierre', x + e.face * 14, y - 61 + Math.min(0, -e.s * 10), { s: .6 }) || R(x + e.face * 14 - 5, y - 66 + Math.min(0, -e.s * 10), 11, 10, '#8a8078');
  if (e.type === 'cousin') { const d = e.face * 25; if (e.st === 'perch') glowAt(BG.T.fire, x + d, y - 12, .22); else glowAt(BG.T.fire, x + d, y - 42, .16); if (e.loot && !OBJ.mid('it_ammo', x + e.face * 34, y - 33, { s: .7 })) { R(x + e.face * 34 - 5, y - 38, 10, 10, '#0d0b14'); R(x + e.face * 34 - 4, y - 37, 8, 8, '#66884a'); } }
  if (boss && e.st === 'sit' && !scene) text('!', x + e.face * 118, y - 196 - Math.abs(Math.sin(T * 9)) * 8, 32, '#ff6a50', 'center');
  if (boss && e.open) { const b = Math.sin(T * 9) * 3; const Y = y - (e.st === 'hang' ? 224 : 168) + b; text('▼', x, Y + 6, 16, '#ffd860', 'center'); }
}
/* la voie de Nation : rails, trous signalés, barricades, poutres basses, heurtoir */
function drawTrack() {
  const L = LEVEL.ride, floor = px(L.row), x0 = Math.max(px(506), camX - 40), x1 = Math.min(px(806), camX + W + 40);
  if (x1 <= x0 || floor < camY - 40 || floor > camY + H + 200) return;
  const hole = x => L.gaps.some(([c, w]) => x >= px(c) - 6 && x < px(c + w));
  if (OBJ.has('voie')) { let a = px(506); for (const [c, w] of [...L.gaps, [806, 0]]) { OBJ.rowX('voie', a, px(c), floor - OBJ.size('voie')[1] + 5); if (w && onView(px(c + w / 2), floor, px(w))) { OBJ.put('voie_cassee', px(c) + 6, floor + 18); OBJ.put('voie_cassee', px(c + w) - 6, floor + 18, { flip: true }); } a = px(c + w); } }
  for (let x = Math.floor(x0 / 28) * 28; x < x1; x += 28) if (!OBJ.has('voie') && !hole(x) && !hole(x + 14)) R(x, floor - 4, 16, 5, '#4a3220');
  for (let x = Math.floor(x0 / 12) * 12; x < x1; x += 12) if (!OBJ.has('voie') && !hole(x)) { R(x, floor - 8, 12, 3, '#a8a4b0'); R(x, floor - 5, 12, 1, '#4a4654'); }
  const sign = (x, up) => { if (!onView(x, floor - 110, 40) || OBJ.put(up ? 'panneau_haut' : 'panneau_bas', x, floor + 1)) return; R(x - 2, floor - 96, 4, 96, '#3a3440'); R(x - 17, floor - 128, 34, 34, '#0d0b14'); R(x - 15, floor - 126, 30, 30, '#ffd23a'); ctx.fillStyle = '#0d0b14'; ctx.beginPath(); if (up) { ctx.moveTo(x, floor - 122); ctx.lineTo(x + 10, floor - 106); ctx.lineTo(x - 10, floor - 106); } else { ctx.moveTo(x, floor - 100); ctx.lineTo(x + 10, floor - 116); ctx.lineTo(x - 10, floor - 116); } ctx.fill(); };
  for (const [c, w] of L.gaps) { sign(px(c) - 130, true); if (onView(px(c + w / 2), floor, 120)) { if (!OBJ.has('voie_cassee')) { ctx.strokeStyle = '#a8a4b0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px(c) - 6, floor - 6); ctx.quadraticCurveTo(px(c) + 10, floor - 4, px(c) + 14, floor + 14); ctx.moveTo(px(c + w), floor - 6); ctx.quadraticCurveTo(px(c + w) - 12, floor - 6, px(c + w) - 16, floor - 18); ctx.stroke(); } const y = floor + 58; if (OBJ.n('eau')) { R(px(c) + 3, y, px(w) - 6, 5 * TS - 58, '#050b10'); OBJ.fill('eau_fond', px(c) + 3, y + 16, px(c + w) - 3, floor + 5 * TS); OBJ.rowX(OBJ.frame('eau', 7), px(c) + 3, px(c + w) - 3, y - 6); continue; } R(px(c) + 3, y, px(w) - 6, 5 * TS - 58, '#0a1418'); for (let x = px(c) + 3; x < px(c + w) - 6; x += 4) R(x, y + Math.round(Math.sin(x * .12 + T * 2.4) * 2), 4, 2, '#4a7884'); } }
  for (const b of cart.beams) { sign(b.x - 130, false); if (!onView(b.x, floor - 160, 60)) continue; const top = px(82); if (OBJ.has('poutre')) { OBJ.colY('poutre', b.x, top, floor - 96); OBJ.put('poutre_bout', b.x, floor - 82); glowAt(BG.T.warm, b.x, floor - 88, .35); continue; } R(b.x - 12, top, 24, floor - 84 - top, '#0d0b14'); R(b.x - 10, top, 20, floor - 86 - top, '#6a5a2a'); for (let y = top; y < floor - 96; y += 16) R(b.x - 10, y, 20, 8, '#8a7436'); R(b.x - 22, floor - 100, 44, 16, '#0d0b14'); for (let i = 0; i < 5; i++) R(b.x - 20 + i * 8, floor - 98, 8, 12, i % 2 ? '#0d0b14' : '#ffd23a'); glowAt(BG.T.warm, b.x, floor - 88, .35); }
  for (const w of cart.walls) if (w.hp > 0 && onView(w.x, floor, 60)) { const c = w.flash > 0; if (OBJ.put(w.hp > 1 ? 'barricade' : 'barricade_ab', w.x, floor + 1, { lit: c })) continue; R(w.x - 15, floor - 46, 30, 46, '#0d0b14'); for (let i = 0; i < 4; i++) R(w.x - 14 + (i % 2) * 2, floor - 45 + i * 11, 26, 10, c ? '#fff' : i % 2 ? '#7a5a3a' : '#9a7448'); R(w.x - 3, floor - 50, 6, 50, c ? '#fff' : '#5a3f28'); R(w.x - 18, floor - 14, 12, 14, '#8a8070'); R(w.x + 5, floor - 12, 14, 12, '#7a7064'); R(w.x - 5, floor - 38, 10, 10, '#e8e6de'); R(w.x - 3, floor - 36, 6, 6, '#35633f'); }
  if (onView(px(L.end) + 70, floor, 80)) { const x = px(L.end) + 62; if (OBJ.put('heurtoir', x + 6, floor + 1)) return; R(x, floor - 60, 14, 60, '#0d0b14'); R(x + 2, floor - 58, 10, 58, '#5a5e6a'); R(x - 6, floor - 46, 10, 18, '#c0262c'); R(x - 6, floor - 40, 10, 6, '#e8e6de'); }
}
function drawCartRide() {
  const C = cart; if (!onView(C.x, C.y - 30, 90)) return;
  const wreck = C.st === 'wreck', x = Math.round(C.x), y = Math.round(C.y + (C.st === 'run' && C.y >= cart_floor ? Math.sin(C.t * 40) * .6 : 0)), run = C.st === 'run';
  ctx.save(); ctx.translate(x, y); if (wreck) ctx.rotate(-.22); else if (C.vy < -20) ctx.rotate(-.06); else if (C.vy > 60) ctx.rotate(.05);
  if (OBJ.has('pompeur')) { const a = run ? Math.sin(C.t * (3 + C.vx / 40)) * .3 : -.2; OBJ.put('pilier_fer', 6, -24, { sx: .4, sy: .3 }); OBJ.mid('balancier', 6, -49, { rot: a }); OBJ.put('pompeur', 0, -9); for (const o of [-34, 34]) OBJ.mid('draisine_roue', o, -11, { rot: C.spin }); ctx.restore(); if (run) { glowAt(BG.T.cold, x + 62, y - 28, 1); glowAt(BG.T.cold, x + 120, y - 30, .6); glowAt(BG.T.cold, x + 190, y - 32, .35); } if (C.st === 'idle') { glowAt(BG.T.warm, x, y - 30, .6); if (Math.floor(T * 3) % 2 && !OBJ.mid('ui_fleche', x, y - 96)) text('→', x, y - 92, 16, '#ffd860', 'center'); } return; }
  // balancier : deux poignées qui montent et descendent
  const a = run ? Math.sin(C.t * (3 + C.vx / 40)) * .42 : -.25;
  R(20, -66, 6, 42, '#0d0b14'); R(21, -65, 4, 40, '#6a6e7a'); ctx.save(); ctx.translate(23, -64); ctx.rotate(a); R(-32, -3, 64, 6, '#0d0b14'); R(-31, -2, 62, 4, '#b0b4c0'); R(-34, -7, 5, 14, '#7a4a2a'); R(29, -7, 5, 14, '#7a4a2a'); ctx.restore();
  R(-54, -26, 108, 16, '#0d0b14'); R(-52, -24, 104, 12, '#35633f'); R(-52, -24, 104, 3, '#5c9460'); R(-52, -15, 104, 3, '#1d3a26');
  for (let i = -46; i < 50; i += 16) R(i, -20, 3, 3, '#c8c0b4');
  R(-24, -24, 20, 12, '#e8e6de'); wheel(-14, -18, 4, '#35633f');
  R(50, -34, 8, 12, '#0d0b14'); R(52, -32, 6, 8, run ? '#ffffff' : '#8a8494');
  for (const o of [-34, 34]) { ctx.fillStyle = '#14121a'; ctx.beginPath(); ctx.arc(o, -10, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#8a8894'; ctx.beginPath(); ctx.arc(o, -10, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#2a2832'; for (const q of [0, 1.57]) { const X = Math.cos(C.spin + q) * 5, Y = Math.sin(C.spin + q) * 5; ctx.fillRect(o + X - 2, -12 + Y, 4, 4); ctx.fillRect(o - X - 2, -12 - Y, 4, 4); } }
  ctx.restore();
  if (run) { glowAt(BG.T.cold, x + 62, y - 28, 1); glowAt(BG.T.cold, x + 120, y - 30, .6); glowAt(BG.T.cold, x + 190, y - 32, .35); }
  if (C.st === 'idle') { glowAt(BG.T.warm, x, y - 30, .6); if (Math.floor(T * 3) % 2) text('→', x, y - 92, 16, '#ffd860', 'center'); }
  if (wreck && Math.random() < .1) parts.push({ x: x + 20, y: y - 30, vx: 0, vy: -40, g: -30, life: 1, color: '#4a4450', size: 5 });
}
function drawPage(p) {
  if (p.got || !onView(p.x, p.y, 30)) return;
  const y = Math.round(p.y + Math.sin(T * 3 + p.id) * 3), x = Math.round(p.x), w = 8 + Math.round(Math.abs(Math.sin(T * 1.6 + p.id)) * 5);
  glowAt(BG.T.warm, x, y, .55);
  R(x - w / 2 - 1, y - 10, w + 2, 20, '#0d0b14'); R(x - w / 2, y - 9, w, 18, '#efe6c8'); R(x - w / 2, y - 9, 2, 18, '#4c8a5c');
  for (let i = 0; i < 4; i++) R(x - w / 2 + 3, y - 6 + i * 4, w - 5, 1, '#8a7c90');
}
function drawPickup(p) {
  const x = p.x, y = p.y + Math.sin(T * 5 + p.x) * 2;
  if (!onView(x, y, 30)) return;
  if (OBJ.has('it_' + (p.kind === 'ammo' || !OBJ.has('it_' + p.kind) ? 'ammo' : p.kind))) { glowAt(BG.T.cold, x, y, .5); OBJ.mid('it_' + (OBJ.has('it_' + p.kind) ? p.kind : 'ammo'), x, y); return; }
  glowAt(BG.T.cold, x, y, .5);
  R(x - 9, y - 9, 18, 18, '#0d0b14'); R(x - 8, y - 8, 16, 16, p.kind === 'heart' ? '#b8323a' : p.kind === 'grenades' ? '#3c5c2c' : '#c89030');
  R(x - 8, y - 8, 16, 2, '#ffffff66');
  if (p.kind === 'heart') { R(x - 1, y - 5, 3, 11, '#fff'); R(x - 5, y - 1, 11, 3, '#fff'); }
  else if (p.kind === 'pill') { R(x - 8, y - 8, 16, 16, '#3a5a6a'); R(x - 5, y - 3, 11, 7, '#0d0b14'); R(x - 4, y - 2, 5, 5, '#f4f1e6'); R(x + 1, y - 2, 4, 5, '#d8503c'); }
  else text(p.kind === 'smg' ? 'M' : p.kind === 'shotgun' ? 'P' : p.kind === 'grenades' ? 'G' : p.kind === 'filter' ? 'F' : '+', x, y + 4, 8, '#fff', 'center');
}
function drawShots() {
  for (const b of shots) {
    const l = b.shell ? 5 : 11, v = Math.hypot(b.vx, b.vy), dx = b.vx / v, dy = b.vy / v;
    if (OBJ.has('balle')) { OBJ.blit('balle', b.x, b.y, .8, .5, { rot: Math.atan2(b.vy, b.vx), s: b.shell ? .6 : 1 }); continue; }
    for (let i = 0; i < l; i++) R(b.x - dx * i - 1, b.y - dy * i - 1, i < 4 ? 3 : 2, i < 4 ? 3 : 2, i < 3 ? '#fffbe0' : i < 7 ? '#ffd050' : '#c8701c');
  }
  for (const f of foes) {
    const x = f.x, y = f.y;
    if (f.fallIn > 0) { if (Math.floor(T * 12) % 2) { R(x - 2, camY + 8, 4, 14, '#ff6a50'); R(x - 2, camY + 25, 4, 4, '#ff6a50'); } continue; }
    if (f.wave && OBJ.n('onde')) { OBJ.put(OBJ.frame('onde', 14, T + x * .01), x, y + 12, { flip: f.vx < 0 }); glowAt(BG.T.fire, x, y, .4); }
    else if (f.wave) { const s = Math.sin(T * 40) * 3, G = y + 11; ctx.fillStyle = '#e8b060'; ctx.beginPath(); ctx.moveTo(x - 16, G); ctx.lineTo(x - 4, G - 24 - s); ctx.lineTo(x + 2, G - 12); ctx.lineTo(x + 9, G - 20 + s); ctx.lineTo(x + 16, G); ctx.fill(); R(x - 6, G - 8, 12, 8, '#fff0c0'); }
    else if (f.harpoon) V2.harpoon(f);
    else if (f.rock && ANIM.rock(f, ripe(f))) ;
    else if (f.rock && OBJ.mid('pierre', x, y, { rot: T * 7, lit: ripe(f) || f.back })) ;
    else if (f.rock) { R(x - 10, y - 8, 20, 17, ripe(f) || f.back ? '#fff3b0' : '#0d0b14'); R(x - 9, y - 7, 18, 15, '#7a7068'); R(x - 9, y - 7, 10, 5, '#a89c90'); R(x + 1, y + 1, 7, 6, '#524a46'); }
    else if (f.blade && OBJ.mid('couteau', x, y, { rot: T * 22 * Math.sign(f.vx) })) ;
    else if (f.blade) { const a = T * 22; ctx.save(); ctx.translate(x, y); ctx.rotate(a * Math.sign(f.vx)); R(-9, -2, 18, 4, '#0d0b14'); R(-8, -1, 10, 2, '#e0e6f0'); R(2, -1, 6, 2, '#8a5a2c'); ctx.restore(); }
    else if ((f.tracer || f.bullet) && OBJ.has('balle_rouge')) { OBJ.blit('balle_rouge', x, y, .75, .5, { rot: Math.atan2(f.vy, f.vx), s: f.tracer ? 1.3 : 1 }); glowAt(BG.T.red, x, y, .7); }
    else if (f.tracer || f.bullet) {                     // balles ennemies : rouges, pour les repérer
      const v = Math.hypot(f.vx, f.vy), dx = f.vx / v, dy = f.vy / v, l = f.tracer ? 16 : 7;
      for (let i = l; i >= 0; i--) R(x - dx * i * 1.3 - 2, y - dy * i * 1.3 - 2, i < 3 ? 5 : 3, i < 3 ? 5 : 3, i < 2 ? '#ffffff' : i < 5 ? '#ff5a40' : '#c02030');
      glowAt(BG.T.red, x, y, .7);
    }
    else if (OBJ.has('crachat')) OBJ.mid('crachat', x, y, { rot: Math.atan2(f.vy || 0, f.vx || 1), s: Math.max(.7, f.r / 8) });
    else { R(x - f.r - 1, y - f.r + 1, f.r * 2 + 2, f.r * 2 - 2, '#0d0b14'); R(x - f.r, y - f.r + 2, f.r * 2, f.r * 2 - 4, f.color); R(x - 2, y - f.r + 2, 3, 2, '#fff'); }
  }
  for (const g of grenades) if (LEVEL.n === 2) { sprite('flare' + Math.floor(T * 12) % 2, g.x, g.y, false, false, g.spin); glowAt(BG.T.red, g.x, g.y, .5); } else if (!OBJ.mid('grenade', g.x, g.y, { rot: g.spin })) { ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.spin); R(-5, -5, 10, 10, '#0d0b14'); R(-4, -4, 8, 8, '#4a6a30'); R(-4, -4, 8, 2, '#86aa58'); R(-1, -7, 3, 3, '#c8c4d0'); ctx.restore(); }
}
function drawTrain() {
  const floor = px(LEVEL.train.row);
  if (train.st === 'warn') {
    const x = Math.min(camX + W - 24, px(LEVEL.train.col1));
    if (Math.floor(T * 8) % 2) { text('!', x, floor - 56, 32, '#ff6a50', 'center'); glowAt(BG.T.red, x, floor - 66, 1); }
    glowAt(BG.T.warm, x + 20, floor - 40, .8);
    return;
  }
  if (train.st !== 'run') return;
  const x0 = px(208), x = train.x, y = floor;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y - 100, px(LEVEL.train.col1) + 40 - x0, 100); ctx.clip();
  if (OBJ.has('train')) { const w = OBJ.size('train')[0], n = Math.max(1, Math.round(train.w / w)); for (let i = 0; i < n; i++) OBJ.blit('train', x + i * train.w / n, y + 1, 0, 1, { sx: train.w / n / w }); ctx.restore(); glowAt(BG.T.warm, x - 6, y - 30, 1); return; }
  R(x, y - train.h, train.w, train.h - 10, '#0d0b14'); R(x + 3, y - train.h + 3, train.w - 6, train.h - 16, '#35633f'); R(x + 3, y - train.h + 3, train.w - 6, 7, '#5c9460'); R(x + 3, y - 30, train.w - 6, 4, '#e8e6de');
  for (let i = 22; i < train.w - 40; i += 46) { R(x + i, y - train.h + 16, 32, 26, '#0f1418'); R(x + i + 3, y - train.h + 18, 10, 3, '#5a7a86'); }
  R(x, y - 36, 9, 14, '#fff3b0');
  for (const o of [26, 58, train.w - 58, train.w - 26]) { ctx.fillStyle = '#14121a'; ctx.beginPath(); ctx.arc(x + o, y - 11, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#7a7684'; ctx.beginPath(); ctx.arc(x + o, y - 11, 4, 0, 7); ctx.fill(); }
  ctx.restore();
  glowAt(BG.T.warm, x - 6, y - 30, 1);
}
function drawParts() {
  for (const p of parts) {
    const x = p.x, y = p.y;
    if (p.fx) { if (onView(x, y, 120)) { const u = 1 - p.life / p.max; OBJ[p.bas ? 'put' : 'mid'](OBJ.step(p.fx, p.vol ? u * .55 : u), x, y, { s: p.s, flip: p.flip, rot: p.rot, a: p.vol ? (p.a ?? 1) * Math.min(1, (1 - u) * 2.2) : p.a }); } continue; }
    if (p.ring && OBJ.has('parade')) { const k = 1 - p.life / p.max; OBJ.mid('parade', x, y, { s: p.r * 2 * (.3 + k * .8) / 76, a: .8 * (1 - k) }); glowAt(BG.T.fire, x, y, 1 - k); continue; }
    if (p.star && OBJ.has('croix_flash')) { const u = p.life / p.max; OBJ.mid(p.big ? 'croix_grande' : 'croix_flash', x, y, { s: 1.35 - u * .45, a: Math.min(1, u * 1.6) }); glowAt(BG.T.warm, x, y, u); continue; }
    if (p.helmet && OBJ.has('casque')) { p.spin += .3; OBJ.mid('casque', x, y, { rot: p.spin, a: Math.min(1, p.life * 3) }); continue; }
    if (p.muzzle && OBJ.has('feu_bouche')) { OBJ.blit(p.big ? 'feu_bouche_gros' : 'feu_bouche', x, y, p.big ? .36 : .12, .5, { rot: p.a, sy: Math.floor(T * 60) % 2 ? 1 : -1 }); glowAt(BG.T.warm, x, y, .9); continue; }
    if (p.ring) { const k = 1 - p.life / p.max; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.arc(x, y, p.r * (.3 + k * .8), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; glowAt(BG.T.fire, x, y, 1 - k); }
    else if (p.star) {                                     // éclat en croix : tête touchée, pierre renvoyée
      const u = p.life / p.max, l = (p.big ? 30 : 20) * (1.3 - u * .6), w = Math.max(1, Math.round((p.big ? 5 : 4) * u));
      R(x - l, y - w / 2, l * 2, w, '#fff3b0'); R(x - w / 2, y - l, w, l * 2, '#fff3b0'); R(x - w, y - w, w * 2, w * 2, '#ffffff'); glowAt(BG.T.warm, x, y, u);
    }
    else if (p.helmet) { p.spin += .3; ctx.save(); ctx.globalAlpha = Math.min(1, p.life * 3); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(p.spin); R(-9, -6, 18, 9, '#0d0b14'); R(-8, -5, 16, 5, '#3c6a44'); R(-10, 0, 20, 3, '#24452c'); R(-6, -5, 6, 2, '#6a9a70'); ctx.restore(); }
    else if (p.muzzle) { ctx.save(); ctx.translate(x, y); ctx.rotate(p.a); const s = p.big ? 1.7 : 1; R(0, -3 * s, 8 * s, 6 * s, '#ffd050'); R(8 * s, -1 * s, 8 * s, 3 * s, '#ffb030'); R(2, -5 * s, 4, 10 * s, '#ff9a20'); R(0, -2, 7 * s, 4, '#ffffff'); ctx.restore(); glowAt(BG.T.warm, x, y, .9); }
    else R(x, y - p.size, p.size, p.size, p.color);
  }
}
function drawSight() {
  if (mouse.on) {
    const x = Math.round(mouse.x), y = Math.round(mouse.y); if (OBJ.has('ui_viseur')) { if (P.reload > 0) OBJ.mid('ui_recharge', x, y, { rot: T * 7 }); else OBJ.mid('ui_viseur', x, y, { s: 1 + Math.max(0, P.recoil || 0) * 1.5 }); return; }
    for (const [c, o] of [['#0d0b14', 1], ['#ffd860', 0]]) { R(x - 8 - o, y - o, 5 + 2 * o, 1 + 2 * o, c); R(x + 4 - o, y - o, 5 + 2 * o, 1 + 2 * o, c); R(x - o, y - 8 - o, 1 + 2 * o, 5 + 2 * o, c); R(x - o, y + 4 - o, 1 + 2 * o, 5 + 2 * o, c); }
    R(x, y, 1, 1, '#fff');
  } else if (stickAim.on || pad.x || pad.y) {
    const a = freeAim().a, s = shoulder();
    for (let d = 60; d <= 124; d += 16) R(s.x - camX + Math.cos(a) * d - 1, s.y - camY - Math.sin(a) * d - 1, 3, 3, '#ffd860aa');
  }
}

const safe = { left: 0 };
/* la petite horloge, en haut à droite, sans aucun chiffre (demande de Robur). L'aiguille part du haut et fait un tour en 24 heures ; le dernier sixième est rouge : l'antidote n'y marche plus */
let dialAt = null; const RED = HOURS / 6;
function dial(g, x, y, r, f, o = {}) {
  const top = -Math.PI / 2, a = top + (1 - f) * Math.PI * 2, low = f <= RED / HOURS, beat = low && !o.calm ? Math.max(0, 1 - (T % .8) * 5) : 0, u = r / 14;
  const disc = (q, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); }, part = (b, e, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r - 2 * u, b, e); g.fill(); };
  g.save(); g.translate(x + (beat ? Math.sin(T * 60) * beat * .8 : 0), y); g.scale(1 + beat * .1, 1 + beat * .1);
  if (o.pop) { g.globalAlpha = Math.min(1, o.pop.t); disc(r + 3 + (1.6 - o.pop.t) * 5, o.pop.v > 0 ? '#5ee07a66' : '#ff4a3c88'); g.globalAlpha = 1; } else if (low) disc(r + 3 * u + beat * 3, `rgba(255,60,48,${.18 + beat * .4})`);
  if (OBJ.has('ui_horloge')) { const s = (r + 4 * u) / 24, q = r * .72, bord = (b, e, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, q, b, e); g.fill(); }; OBJ.mid('ui_horloge', 0, 0, { ctx: g, s }); g.globalCompositeOperation = 'multiply'; bord(top + Math.PI * 5 / 3, top + Math.PI * 2, low ? '#ff5a48' : '#e87060'); if (f < .999) bord(top, a, '#a89aa4'); g.globalCompositeOperation = 'source-over'; OBJ.blit('ui_aiguille', 0, 0, .5, .86, { ctx: g, rot: a + Math.PI / 2, s: r * .82 / 24 }); g.restore(); return; }
  disc(r + 2 * u, '#0d0b14'); disc(r + u, '#8a7450'); disc(r - .5 * u, '#0d0b14'); disc(r - 1.5 * u, '#ece0c4'); part(top + Math.PI * 5 / 3, top + Math.PI * 2, low ? '#ff4030' : '#c83a30'); if (f < .999) part(top, a, 'rgba(38,28,52,.62)');
  for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillStyle = '#2a2028'; g.fillRect(-.5 * u, -(r - 2 * u), u, (i % 3 ? 2 : 4) * u); g.restore(); }
  g.lineCap = 'round'; for (const [w, c] of [[3.6, '#ece0c4'], [2.2, low ? '#a01810' : '#1a141c']]) { g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); g.moveTo(-Math.cos(a) * 3 * u, -Math.sin(a) * 3 * u); g.lineTo(Math.cos(a) * (r - 4.5 * u), Math.sin(a) * (r - 4.5 * u)); g.stroke(); } disc(2 * u, '#1a141c'); g.restore();
}
function drawClock(x, y) { const f = Math.max(0, hours / HOURS); dialAt = dialAt === null || Math.abs(dialAt - f) > .3 ? f : dialAt + (f - dialAt) * .06; dial(ctx, x, y, 14, dialAt, { pop: hourPop }); }
function drawHUD(k) {
  const Wu = W / k, Hu = H / k, sa = safe.left / k;
  ctx.save(); ctx.scale(k, k);
  if (!fondPV) { fondPV = document.createElement('canvas'); fondPV.width = 24; fondPV.height = 16; const g = fondPV.getContext('2d'); for (let y = 0; y < 16; y++) for (let x = 0; x < 24; x++) { const u = x / 23, v = Math.max(0, (y - 9) / 6.5); g.fillStyle = `rgba(10,8,16,${(.74 * (1 - u * u) * Math.max(0, 1 - v * v)).toFixed(3)})`; g.fillRect(x, y, 1, 1); } }
  { const f = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.drawImage(fondPV, 0, 0, 200 + sa, P.mask ? 118 : 92); ctx.imageSmoothingEnabled = f; }
  pvLag = P.hp > pvLag ? P.hp : pvLag + (P.hp - pvLag) * .06;
  { const beau = OBJ.blit('ui_pv', 4 + sa, 3, 0, 0, {}), x = beau ? 17 + sa : 8 + sa, w = beau ? 132 : 104, low = P.hp <= 25, c = low ? (Math.floor(T * 4) % 2 ? '#ff4a3c' : '#c02a2a') : P.hp <= 55 ? '#e8a03c' : '#5ec46a'; if (!beau) { R(x - 1, 7, w + 2, 12, '#0d0b14'); R(x, 8, w, 10, '#3a1a22'); } R(x, 8, w * pvLag / PV, beau ? 8 : 10, '#f4e0c0'); R(x, 8, w * P.hp / PV, beau ? 8 : 10, c); R(x, 8, w * P.hp / PV, 2, '#ffffff55'); for (let i = 1; i < 10; i++) R(x + w * i / 10, 8, 1, beau ? 8 : 10, '#0d0b1455'); text('PV ' + Math.ceil(P.hp), x + 4, beau ? 15 : 16, 8, '#ffffff'); }
  const w = WEAPONS[P.weapon];
  if (!N3.cur.nogun?.()) {
  const arme = OBJ.has('ui_' + P.weapon) && OBJ.has('ui_cartouche'), dx = arme ? 28 : 0, mg = OBJ.has('ui_grenade') ? 12 : 0; if (arme) { const z = OBJ.size('ui_' + P.weapon), s = Math.min(24 / z[0], 20 / z[1]); OBJ.mid('ui_' + P.weapon, 19 + sa, 33, { s }); }
  text(w.name + (P.ammo === Infinity ? '' : ' ' + P.ammo), 8 + sa + dx, 30, 8, '#ffd860');
  // le chargeur, balle par balle ; pendant le rechargement il se remplit
  const n = P.reload > 0 ? Math.floor((1 - P.reload / w.reload) * w.mag) : P.clip, step = w.mag > 16 ? 3 : 5;
  if (!arme) R(7 + sa, 33, w.mag * step + 1, 9, '#0d0b14');
  if (arme) for (let i = 0; i < w.mag; i++) OBJ.blit('ui_cartouche', 8 + sa + dx + i * (step === 3 ? 3 : 4), 33, 0, 0, { a: i < n ? (P.reload > 0 ? .6 : 1) : .16 });
  else for (let i = 0; i < w.mag; i++) R(8 + sa + i * step, 34, step - 1, 7, i < n ? (P.reload > 0 ? '#8a8494' : '#ffd860') : '#3a3440');
  if (mg) OBJ.mid('ui_grenade', 12 + sa, 51, { s: .7 }); text((LEVEL.bomb || 'GRENADE') + ' ' + P.bombs, 8 + sa + mg, 54, 8, '#a8d880'); } OMB.hud(9 + sa, 60);
  if (P.mask) {                                         // l'air qui reste dans le masque
    const low = air < 12, c = low && Math.floor(T * 4) % 2 ? '#ff5a40' : '#a8d0c0';
    const mm = OBJ.mid('ui_masque', 13 + sa, 70, { s: .7 }) ? 15 : 0; text('MASQUE ' + Math.ceil(air), 8 + sa + mm, 69, 8, c); R(7 + sa + mm, 72, 62, 6, '#0d0b14'); R(8 + sa + mm, 73, 60 * air / LEVEL.surface.air, 4, c);
  }
  if (hours !== null && state !== 'pause' && !N3.cur.cured?.()) drawClock(Wu - sa - 21, 21);
  const top_ = portrait ? 62 : 38, boss = bossRef && !bossRef.dead && bossRef.st !== 'enter' ? bossRef : null, mid = enemies.find(e => e.type === 'draisine' && !e.dead);
  const big = boss || mid;
  if (big) { const bw = Math.min(200, Wu - 250), bx = (Wu - bw) / 2, by = top_; const cb = OBJ.has('ui_boss'), bs = cb ? .85 : 1, w0 = cb ? 184 * bs : bw, x0 = cb ? Wu / 2 - w0 / 2 : bx, z = cb ? 2 : 1; if (cb) OBJ.blit('ui_boss', x0 - 9.2 * bs, by - 13 * bs, 0, 0, { s: bs }); else R(bx - 2, by - 2, bw + 4, 10, '#0d0b14'); ctx.save(); ctx.translate(x0, by); ctx.scale(1, z); R(0, 0, w0, 6, '#3a1a1e'); ANIM.bar(big, 0, 0, w0); R(0, 0, w0 * big.hp / big.k.hp, 6, boss ? '#e2443c' : '#e89a3c'); R(0, 0, w0 * big.hp / big.k.hp, 1, '#ffffff44'); ctx.restore(); text(boss ? boss.k.label || 'LE PRÉFET' : '', Wu / 2, by + (cb ? 27 : 18), 8, '#f4f1e6', 'center'); }
  N3.hud(Wu, Hu, sa);
  if (arena && arena.def.hold) { const bw = OBJ.has('ui_pv') ? 132 : Math.min(200, Wu - 250), bx = (Wu - bw) / 2, by = top_; if (!OBJ.blit('ui_pv', bx - 13, by - 5, 0, 0, {})) { R(bx - 2, by - 2, bw + 4, 10, '#0d0b14'); R(bx, by, bw, 6, '#2a3a30'); } R(bx, by, bw * gateK, OBJ.has('ui_pv') ? 8 : 6, '#5ee07a'); text('LA PORTE', Wu / 2, by + 20, 8, '#f4f1e6', 'center'); }
  if (banner && !ANIM.banner(banner, Wu, portrait ? 96 : 76)) { ctx.globalAlpha = Math.min(1, banner.t); text(banner.text, Wu / 2, portrait ? 96 : 76, 16, '#f4f1e6', 'center'); ctx.globalAlpha = 1; }
  for (const t of texts) if (t.x === null) bubble(t.text, Wu / 2, portrait ? 116 : 94, '#7dff9a', '#b8ffc8');
  ctx.restore();
}
function bubble(s, x, y, edge, color) {
  s = ANIM.type(s) || s;
  ctx.font = '8px Silkscreen, monospace';
  const tw = ctx.measureText(s).width;
  if (OBJ.has('ui_bulle_p')) {
    if (edge !== '#f4f1e6') OBJ.nine('ui_bandeau', x - tw / 2 - 11, y - 15, tw + 22, 24, 8, { s: .6 });
    else {                                                // une bulle de papier, la pointe vers celui qui parle
      const q0 = .68, w = Math.max(34, tw + 14), l = Math.round(x - w / 2), top = y - 14, g = 15 * q0, u = (w - 2 * g - 14 * q0) / 2, o = { s: q0 };
      OBJ.blit('ui_bulle_g', l, top, 0, 0, o); OBJ.blit('ui_bulle_d', l + w - g, top, 0, 0, o); OBJ.blit('ui_bulle_p', l + g + u, top, 0, 0, o);
      if (u > 0) for (const q of [l + g, l + g + u + 14 * q0]) OBJ.blit('ui_bulle_m', q - .3, top, 0, 0, { sx: (u + .6) / 3, sy: q0 });
      encre(s, x, y, 8, '#2a161c', 'center'); return;
    }
  } else { R(x - tw / 2 - 6, y - 11, tw + 12, 17, '#0d0b14dd'); R(x - tw / 2 - 6, y - 11, tw + 12, 1, edge); }
  text(s, x, y, 8, color, 'center');
}
let fondPV = null, vignette = null, vigKey = '', fearImg = null, pvLag = 100;
function tunnelView() {
  if (fearImg) return fearImg; fearImg = document.createElement('canvas'); fearImg.width = 160; fearImg.height = 100; const g = fearImg.getContext('2d'); g.scale(1, .625);
  const gr = g.createRadialGradient(80, 80, 52, 80, 80, 112); gr.addColorStop(0, 'rgba(8,16,24,0)'); gr.addColorStop(.55, 'rgba(8,16,24,.5)'); gr.addColorStop(1, 'rgba(4,6,12,.96)'); g.fillStyle = gr; g.fillRect(0, 0, 160, 160); return fearImg;
}
function draw() {
  const k = document.body.classList.contains('touch') ? (portrait ? W / 340 : H / 268) : portrait ? W / 390 : H / 320;
  ctx.save();
  if (shake > 0) ctx.translate(Math.round((Math.random() - .5) * shake), Math.round((Math.random() - .5) * shake));
  R(-8, -8, W + 16, H + 16, '#0e0c13');
  ctx.save();
  ctx.translate(-Math.round(camX), -Math.round(camY));
  drawBack();
  drawRock(); drawDepth();
  drawCracks();
  drawMechanisms(); drawTrack();
  V2.mid(); OMB.mid(); N3.mid();
  ANIM.mid();
  ANIM.cage() || drawCage();
  if (LEVEL.n === 1 && onView(cage.x, cage.y - 20, 60)) glass(cage.x + 20, cage.y - 7, true);   // un gobelet plein : il n'y a pas touché
  for (const c of captives) ANIM.captive(c) || drawCaptive(c);
  for (const n of npcs) if (onView(n.x, n.y - 40, 80)) ANIM.npc(n) || sprite(n.spr + '0', n.x, n.y + (Math.floor(T * 1.5 + n.x) % 2), false);
  for (const c of crates) if (onView(c.x, c.y - 16, 30)) ANIM.crate(c) || crateShape(c.x, c.y, c.flash);
  for (const d of barrels) if (!d.gone && onView(d.x, d.y - 16, 30)) ANIM.barrel(d) || barrelShape(d);
  for (const c of covers) if (c.hp > 0 && onView(c.x, c.y - 30, 40)) ANIM.cover(c) || drawCover(c);
  for (const [x, y] of LEVEL.tuyaux || []) if (onView(x, y, 110) && !solidAt(x, y - 6) && OBJ.has('conduites_h')) { let h = y; while (h > y - 260 && !solidAt(x, h - 12)) h -= 12; for (const d of [-44, 44]) OBJ.along('cable', [[x + d, h], [x + d, y - 6]]); OBJ.mid('conduites_h', x, y - 1, { sx: .9, sy: .5 }); }
  for (const e of enemies) if (e.dead) drawEnemy(e);
  if (LEVEL.n === 5) for (const e of enemies) if (!e.dead && e.type !== 'walker' && onView(e.x, e.y - 40, 90)) glowAt(BG.T.cold, e.x, e.y - 48, .2);
  const lisere = LEVEL.n === 5; if (lisere) { ctx.save(); ctx.shadowColor = 'rgba(206,222,244,.95)'; ctx.shadowBlur = 3; }
  for (const e of enemies) if (!e.dead) { if (e.type === 'walker') MAL.wear(MAL.coat(e)); drawEnemy(e); MAL.wear(null); }
  if (lisere) ctx.restore();
  for (const p of pages) V2.page(p) || ANIM.page(p) || drawPage(p);
  for (const p of pickups) ANIM.pickup(p) || drawPickup(p);
  drawCartRide();
  if (state !== 'title') drawPlayer();
  if (scene && scene.def.world) scene.def.world(scene.t);
  if (P.redraw) { P.redraw = false; drawPlayer(); }        // une scène qui peint tout le fond redemande Vincent par-dessus
  const plein = N3.cur.plein?.();                         // une image plein cadre : ni lampe, ni poussière par-dessus
  if (!plein) { drawDoor(); drawSnow(); drawTrain(); drawFlood(); V2.front(); N3.front(); drawShots(); drawParts(); ANIM.front(); }
  for (const t of texts) if (t.x !== null) bubble(t.text, Math.max(camX + 60, Math.min(camX + W - 60, t.x)), t.y, '#f4f1e6', '#f4f1e6');
  ctx.restore();
  if (!plein) drawDark();
  if (state === 'play' && !P.dead && !scene) drawSight();
  // perdu depuis un moment : une flèche montre la direction
  if (state === 'play' && !scene && !arena && !P.dead && lost > 7 && !N3.camera()) {
    const gx = px(LEVEL.goals[goal][0]) - camX, gy = px(LEVEL.goals[goal][1]) - 40 - camY, px_ = P.x - camX, py_ = P.y - 40 - camY, a = Math.atan2(gy - py_, gx - px_), d = 74 + Math.sin(T * 6) * 5;
    ctx.save(); ctx.translate(px_ + Math.cos(a) * d, py_ + Math.sin(a) * d); ctx.rotate(a); if (!OBJ.mid('ui_fleche_verte', 0, 0)) { ctx.globalAlpha = .85; ctx.fillStyle = '#5ee07a'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-7, -11); ctx.lineTo(-2, 0); ctx.lineTo(-7, 11); ctx.fill(); } ctx.restore();
  }
  // combat fermé : une flèche rouge montre les ennemis hors de l'écran
  if (arena && state === 'play') for (const e of enemies) if (!e.dead && e.inArena && !onView(e.x, e.y - 30, -4)) {
    const x = Math.max(14, Math.min(W - 14, e.x - camX)), y = Math.max(e.x - camX < 150 * k ? 104 * k : 80, Math.min(H - 60, e.y - 40 - camY)), a = Math.atan2(e.y - 40 - camY - y, e.x - camX - x);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); if (!OBJ.mid('ui_fleche_rouge', 0, 0, { s: Math.floor(T * 4) % 2 ? 1 : .85 })) { ctx.fillStyle = Math.floor(T * 4) % 2 ? '#ff5a40' : '#ffb0a0'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -9); ctx.lineTo(-6, 9); ctx.fill(); } ctx.restore();
  }
  const key = W + 'x' + H;
  if (key !== vigKey) {
    vigKey = key; vignette = document.createElement('canvas'); vignette.width = W; vignette.height = H;
    const g = vignette.getContext('2d'), gr = g.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, Math.max(W, H) * .75);
    gr.addColorStop(0, 'rgba(6,4,12,0)'); gr.addColorStop(1, 'rgba(6,4,12,.66)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  ctx.drawImage(vignette, 0, 0);
  if (fear > 0 && state !== 'title') {                    // la peur de l'eau : deux battements, l'image se resserre
    const b = T % 1.05, beat = Math.max(0, 1 - Math.abs(b - .08) * 9) + Math.max(0, 1 - Math.abs(b - .3) * 9) * .7, z = 1 - beat * .06;
    ctx.globalAlpha = Math.min(1, fear * (.62 + beat * .38)); ctx.drawImage(tunnelView(), W / 2 - W * 1.12 * z / 2, H / 2 - H * 1.12 * z / 2, W * 1.12 * z, H * 1.12 * z); ctx.globalAlpha = 1;
  }
  ctx.restore();
  N3.over();
  if (flashScreen > 0) R(0, 0, W, H, P.inv > 1 ? 'rgba(150,16,24,.16)' : 'rgba(255,220,180,.12)');
  if (scene && state !== 'title') drawScene(k);
  else if (state !== 'title') { mots = true; drawHUD(k); mots = false; ANIM.hud(k, safe.left / k); if (goT > 0 && Math.floor(T * 5) % 2 && !OBJ.mid('ui_fleche', W - 48, H * .43, { s: 2 })) text('→', W - 34, H * .45, 32, '#ffd860', 'center'); }
}

/* ---------- écrans ---------- */
function screen(id) {
  for (const s of ['title', 'pause', 'over', 'win']) $(s).hidden = s !== id;
  document.body.classList.toggle('playing', !id);
}
function start(cp = 0, keep = null) { SND.init(); if (hours === null) setHours(LEVEL.hours); reset(cp, keep); state = 'play'; screen(null); keys.clear(); mouse.down = false; }
/* l'état du son : une ligne claire, et le détail en petit pour chercher une panne */
function showSound() {
  const [t, ok] = SND.etat(), i = SND.info, e = $('sound');
  e.textContent = 'SON : ' + t; e.classList.toggle('bad', !ok);
  $('soundmore').textContent = ok || SND.muted ? '' : [i.ctx || 'aucun', i.session, i.muet, i.playing || i.code || 'sans musique', 'banque ' + i.bank].join(' · ');
}
function togglePause() {
  if (state === 'play') { state = 'pause'; showSound(); $('goal').textContent = (LEVEL.goal || ''); showDial(); showBook(); screen('pause'); SND.pause(true); keys.clear(); mouse.down = false; }
  else if (state === 'pause') { state = 'play'; screen(null); SND.pause(false); SND.init(); }
}
function showDial() { const c = $('dial'), on = hours !== null && !N3.cur.cured?.(); c.hidden = !on; if (!on) return; const g = c.getContext('2d'); g.clearRect(0, 0, 132, 132); dial(g, 66, 66, 52, hours / HOURS, { calm: true }); }
/* les pages trouvées se relisent pendant la pause */
function showBook() {
  $('book').hidden = !stats.pages.length;
  $('book').replaceChildren(...[...stats.pages].sort((a, b) => a - b).map(i => Object.assign(document.createElement('span'), { textContent: N3.cur.book ? N3.cur.book(i) : LEVEL.pages[i][2] })));
}
let checkpointKit = null;
function showLate() {
  late = true; const y = Math.round(P.y); saveLate({ m: LEVEL.n, x: Math.round(P.x), y }); state = 'over'; screen('over'); SND.stopLoops(); SND.music('mort'); SND.play('death');
  $('overname').textContent = 'TROP TARD.'; $('overtime').textContent = ''; $('overgo').textContent = 'RECOMMENCER'; $('over').classList.add('late');
}
function showOver() {
  if (hours !== null && hours <= .02 - (LEVEL.death ?? -1)) { hours = 0; return showLate(); }
  addHours(LEVEL.death ?? -1); $('overname').textContent = 'LA FIÈVRE MONTE.'; $('overtime').textContent = ''; $('overgo').textContent = 'CONTINUER'; $('over').classList.remove('late');
  state = 'over'; screen('over'); SND.stopLoops(); SND.music('mort'); SND.play('death');
  // trois chutes de suite au même endroit : on repart mieux armé
  if (stats.stuck?.cp === checkpoint) stats.stuck.n++; else stats.stuck = { cp: checkpoint, n: 1 };
  checkpointKit = stats.stuck.n >= 3 ? { weapon: 'smg', ammo: 160, bombs: 10 } : { weapon: 'pistol', ammo: null, bombs: 8 };
}
function showWin() {
  try { const tot = JSON.parse(localStorage.getItem('rg_total') || '{}'); tot[LEVEL.n] = { w: stats.walkers, p: stats.pages }; if (!LEVEL.test) localStorage.setItem('rg_total', JSON.stringify(tot)); } catch (e) {}   // pour le générique : ce qu'on a ramassé et abattu, niveau par niveau
  state = 'win'; SND.music(null); setTimeout(() => { if (state === 'win') SND.music('victoire'); }, LEVEL.n === 2 ? 2000 : 0); SND.play('win'); setTimeout(() => { if (state === 'win') SND.play('ui_rank'); }, 700);
  const saved = stats.saved.length, total = LEVEL.captives.length + (LEVEL.n === 1 ? 1 : 0), got = stats.pages.length, all = LEVEL.pages.length, t = stats.time;
  const rank = saved === total && got === all && !stats.falls && t < 480 ? 'S' : saved >= total - 2 && got >= all / 2 && stats.falls <= 1 && t < 600 ? 'A' : saved + got >= 5 && stats.falls <= 4 ? 'B' : 'C';
  $('winname').textContent = LEVEL.win || 'LA PORTE EST FERMÉE.'; $('wingo').textContent = MAPS[LEVEL.n + 1] ? 'NIVEAU ' + (LEVEL.n + 1) : 'REJOUER'; document.body.classList.toggle('essai', !!LEVEL.test);
  const id = recordKey(), old = best_[id], had = unlocked(), order = 'CBAS', faster = !old || t < old.time;
  if (!LEVEL.test) best_[id] = { time: old ? Math.min(old.time, t) : t, rank: old && order.indexOf(old.rank) > order.indexOf(rank) ? old.rank : rank };
  try { localStorage.setItem('rg_best', JSON.stringify(best_)); } catch (e) {}
  showRecord();
  const extra = !had && unlocked() ? 'ui_unlock' : old && faster ? 'ui_record' : null;
  if (extra) setTimeout(() => { if (state === 'win') SND.play(extra); }, 1700);
  $('winrank').textContent = rank;
  $('winlevel').textContent = D.name + (old && faster ? ' · NOUVEAU RECORD' : old ? ' · RECORD ' + clock(old.time) : '') + (!had && unlocked() ? ' · RAGE OUVERTE' : '');
  const rows = [['Temps', clock(t)], ['Chutes', stats.falls], ['Flacons vides', `${got}/${all}`], ['Rescapés', `${saved}/${total}`], ...(LEVEL.secrets.length ? [['Réserves', `${stats.secrets.length}/${LEVEL.secrets.length}`]] : []), ['Tirs à la tête', stats.heads]];
  if (LEVEL.test) rows.splice(2, 9, ['Gardes surpris', stats.sneak || 0], ['Lampes cassées', OMB.s.bulbs.filter(b => !b.ok).length]);
  $('winstats').replaceChildren(...rows.flatMap(r => r.map(v => Object.assign(document.createElement('span'), { textContent: v }))));
  const miss = LEVEL.pages.filter((p, i) => !stats.pages.includes(i)).map(p => p[3]);
  $('winwalk').textContent = `Marcheurs abattus : ${stats.walkers}` + (miss.length && miss.length < all ? ` · Flacon oublié : ${miss[0]}` : '');
  screen('win');
}
/* un niveau ne commence pas tant que ses images ne sont pas là : sinon on verrait les dessins de secours */
let waiting = false;
function whenReady(go) {
  if (DECOR.loaded(LEVEL)) { go(); return; }
  const t0 = performance.now(), v = document.createElement('div'); v.textContent = 'CHARGEMENT…'; v.setAttribute('role', 'status'); v.style.cssText = 'position:fixed;inset:0;z-index:99;background:#0a0710;color:#f4f1e6;display:flex;align-items:center;justify-content:center;font:16px monospace;letter-spacing:2px'; document.body.append(v); waiting = true;
  const look = () => { if (DECOR.loaded(LEVEL) || performance.now() - t0 > 20000) { waiting = false; v.remove(); go(); } else setTimeout(look, 60); }; look();
}
/* les navigateurs ne laissent passer le son qu'après un premier geste : il lance le thème d'accueil */
function unlock() { SND.init(); $('title').classList.remove('locked'); }
function primary() {
  if (waiting) return;
  if (INTRO.active) { INTRO.press(); return; }
  if (BRIEF.active) { BRIEF.press(); return; }
  if (state === 'title' && $('title').classList.contains('locked')) unlock();
  else if (state === 'title') { SND.play('select'); stats = newStats(); if (!LEVEL.test) SND.music('refuge'); BRIEF.play(LEVEL.n, () => whenReady(() => { setHours(LEVEL.hours); start(0); })); }
  else if (state === 'pause') togglePause();
  else if (state === 'over' && late) { late = null; stats = newStats(); setMap(1); setHours(LEVEL.hours); start(0); }   // le temps est fini : tout recommence à Saint-Mandé
  else if (state === 'over') start(checkpoint, checkpointKit);
  else if (state === 'win') { setMap(LEVEL.test ? LEVEL.n : LEVEL.n + 1); stats = newStats(); setHours(LEVEL.n > 1 && hours ? Math.max(hours, LEVEL.hours * 2 / 3) : LEVEL.hours); if (LEVEL.test) start(0); else { SND.music('refuge'); BRIEF.play(LEVEL.n, () => whenReady(() => start(0))); } }
}
function setMap(n) { loadLevel(MAPS[n] ? n : 1); { const f = !!LEVEL.bomb; $('bbomb').textContent = f ? 'TORCHE' : 'GREN.'; $('bbomb').classList.toggle('red', f); $('kbomb').textContent = f ? 'TORCHE' : 'GREN.'; } for (const b of document.querySelectorAll('[data-map]')) b.setAttribute('aria-pressed', +b.dataset.map === LEVEL.n); showRecord(); }
for (const b of document.querySelectorAll('[data-map]')) b.addEventListener('click', e => { e.stopPropagation(); b.blur(); setMap(+b.dataset.map); reset(0); scene = null; document.body.classList.remove('scene'); SND.play('ui_move'); });
for (const b of document.querySelectorAll('[data-level]')) b.addEventListener('click', e => { e.stopPropagation(); b.blur(); setLevel(b.dataset.level); SND.play('ui_move'); });
function muteBtn() { SND.init(); $('mute').classList.toggle('off', SND.toggle()); }
$('title').addEventListener('click', unlock);
for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => { b.blur(); primary(); });
function goHome() { SND.pause(false); SND.stopLoops(); stats = newStats(); reset(0); scene = null; document.body.classList.remove('scene'); state = 'title'; screen('title'); showRecord(); SND.music('title'); }
for (const b of document.querySelectorAll('[data-home]')) b.addEventListener('click', () => { b.blur(); SND.play('ui_move'); goHome(); });
$('restart').addEventListener('click', () => { SND.pause(false); stats = newStats(); if (hours !== null) setHours(hours0); start(0); });
$('pausebtn').addEventListener('click', e => { e.currentTarget.blur(); togglePause(); });
function showSwitches() { const r = SND.reglages; for (const b of document.querySelectorAll('[data-son]')) { const k = b.dataset.son; b.textContent = (k === 'musique' ? 'MUSIQUE' : 'BRUITAGES') + (r[k] ? ' : OUI' : ' : NON'); b.setAttribute('aria-pressed', r[k]); } }
for (const b of document.querySelectorAll('[data-son]')) b.addEventListener('click', e => { e.stopPropagation(); b.blur(); const k = b.dataset.son, oui = !SND.reglages[k]; SND.regler(k, oui); if (oui && SND.muted) $('mute').classList.toggle('off', SND.toggle()); showSwitches(); if (state === 'pause') showSound(); });
showSwitches();
$('mute').addEventListener('click', e => { e.currentTarget.blur(); muteBtn(); });
$('mute').classList.toggle('off', SND.muted);
/* iPhone : le son ne démarre ou ne revient (appel, veille, page rechargée) qu'au moment où le doigt se lève */
for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(ev, () => SND.geste(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') togglePause(); else if (state !== 'pause') SND.pause(document.hidden); });

/* ---------- boucle ---------- */
let last = 0, acc = 0, manual = false;
const STEP = 1 / 60;
function tick() {
  pollPad();
  if (state === 'play') { const frozen = hitstop > 0 && !scene; update(STEP); tickEffects(STEP); if (!frozen) pressed.jump = pressed.hop = pressed.fire = pressed.bomb = pressed.reload = pressed.roll = false; }
  else if (state === 'title' || state === 'win' || state === 'over') { T += STEP; tickEffects(STEP); }
  if (state !== 'pause') ANIM.tick();
}
function frame(now) {
  requestAnimationFrame(frame);
  if (manual) return;
  acc += Math.min(.1, (now - last) / 1000 || 0); last = now;
  while (acc >= STEP) { tick(); acc -= STEP; }
  draw();
}

function bindAnim() {
/* couche d'animation (anim.js) : elle lit l'état du jeu, elle ne l'écrit pas */
ANIM.bind(Object.defineProperties({}, Object.getOwnPropertyDescriptors({
  get covers() { return covers; }, get arena() { return arena; },
  ctx, R, sprite, text, glowAt, solidAt, footing, outside, onView, muzzle, legsName, crateShape, barrelShape, atlas, BG, WEAPONS, get LH() { return LH; }, N2,
  get P() { return P; }, get state() { return state; }, get scene() { return scene; }, get camX() { return camX; }, get camY() { return camY; }, get W() { return W; }, get H() { return H; },
  get parts() { return parts; }, get shots() { return shots; }, get foes() { return foes; }, get enemies() { return enemies; }, get grenades() { return grenades; }, get crates() { return crates; }, get barrels() { return barrels; }, get pickups() { return pickups; }, get captives() { return captives; }, get cage() { return cage; },
  get hours() { return hours; }, get fear() { return fear; },
  get lever() { return lever; }, get door() { return door; }, get denOpen() { return denOpen; }, get flood() { return flood; }, get lift() { return lift; }, get movers() { return movers; }, get crumbles() { return crumbles; }, get platforms() { return platforms; }, get train() { return train; }, get checkpoint() { return checkpoint; }, get lamps() { return lamps; }, get cart() { return typeof cart === 'undefined' ? null : cart; }, get secrets() { return secrets; }, get pages() { return typeof pages === 'undefined' ? [] : pages; },
})));
}
function boot(saved) {
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
  addEventListener('touchstart', () => { if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); resize(); } }, { passive: true });
  const probe = $('safeprobe');
  const onSize = () => { resize(); safe.left = portrait ? 0 : Math.round((parseFloat(getComputedStyle(probe).paddingLeft) || 0) * W / Math.max(1, window.innerWidth)); };
  addEventListener('resize', onSize); onSize();
  setupTouch();
  N2.bind(Object.defineProperties({}, Object.getOwnPropertyDescriptors({
    ctx, R, sprite, text, glowAt, solidAt, footing, los, get embers() { return embers; }, win: () => showWin(), onView, burst, snd, say, hurt, damage, kill, makeEnemy, enemyShot, playScene, setBlock, BG, px, atlas, boom, shootAt, addHours, solids, aimAt: (x, y) => angleToP(x, y), guard: e => { e.a = e.face > 0 ? 0 : Math.PI; drawGuard(e); }, fear: t => { malaise = Math.max(malaise, t * .3); },
    dial: (x, y, r, f) => dial(ctx, x, y, r, f), get hours() { return hours; }, get pickups() { return pickups; }, get skyline() { if (!skyline) makeSkyline(); return skyline; }, get checkpoint() { return checkpoint; }, set checkpoint(v) { checkpoint = v; }, get pages() { return pages; }, get lift() { return lift; }, get air() { return air; }, set air(v) { air = v; }, get goalT() { return goT; }, set goalT(v) { goT = v; }, SND, get pressed() { return pressed; }, get waves() { return waves; }, get bannerT() { return banner; }, set banner(v) { banner = v; }, get shots() { return shots; }, set shots(v) { shots = v; }, set foes(v) { foes = v; }, set flashScreen(v) { flashScreen = v; }, set hitstop(v) { hitstop = v; },
    get P() { return P; }, get T() { return T; }, get W() { return W; }, get H() { return H; }, get camX() { return camX; }, get camY() { return camY; }, get D() { return D; }, get stats() { return stats; }, get scene() { return scene; }, get arena() { return arena; }, get enemies() { return enemies; }, get foes() { return foes; }, get parts() { return parts; }, get flood() { return flood; }, get dark() { return dark; }, get state() { return state; },
    get shake() { return shake; }, set shake(v) { shake = v; }, get bossRef() { return bossRef; }, set bossRef(v) { bossRef = v; },
  })));
  V2.bind(N2.view); OMB.bind(N2.view); N3.bind(N2.view); DECOR.bind(N2.view); DECOR.load(LEVEL); preloadNext(LEVEL);
  { let id = null; try { id = localStorage.getItem('rg_level'); } catch (e) {} setLevel(saved && saved.level || id); }
  atlas.onload = () => {
    white = document.createElement('canvas'); white.width = atlas.width; white.height = atlas.height;
    const g = white.getContext('2d'); g.drawImage(atlas, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, white.width, white.height);
    findEyes(); BG.build(); makeRock(); makeLamps();
    if (document.fonts) document.fonts.load('16px Silkscreen').then(() => BG.build()).catch(() => {});
    setMap(1); reset(0); bindAnim(); state = 'title'; screen('title'); $('loading').hidden = true;
    if (saved && saved.cp != null) SND.music('title'); else INTRO.play(() => {
      SND.music('title'); unlock(); let vu = true; try { vu = localStorage.getItem('rg_vu'); localStorage.setItem('rg_vu', '1'); } catch (e) {}
      if (!vu) primary();                                  // première visite : de l'intro au jeu sans menu ; ensuite, le menu
    });
    if (saved && saved.v === 3 && saved.cp != null) { stats = Object.assign(newStats(), saved.stats); setMap(saved.map || 1); setHours(saved.hours0 ?? LEVEL.hours); if (hours !== null && saved.hours) hours = saved.hours; reset(saved.cp, saved.kit); state = 'play'; togglePause(); }
    requestAnimationFrame(frame);
  };
  atlas.src = 'img/atlas.png';
  window.claude?.hot?.snapshot(() => (state === 'play' || state === 'pause') ? { v: 3, map: LEVEL.n, level: Object.keys(LEVELS).find(k => LEVELS[k] === D), cp: checkpoint, kit: { weapon: P.weapon, ammo: P.ammo === Infinity ? null : P.ammo, bombs: P.bombs }, stats, hours, hours0 } : {});
}

// poignée pour les essais automatiques
Object.defineProperties(DEBUG, Object.getOwnPropertyDescriptors({
  get state() { return state; }, get P() { return P; }, get camX() { return camX; }, get camY() { return camY; }, get enemies() { return enemies; }, get boss() { return bossRef; }, get stats() { return stats; }, get W() { return W; }, get H() { return H; },
  get arena() { return arena; }, get lever() { return lever; }, get flood() { return flood; }, get goal() { return goal; }, get barrels() { return barrels; }, get scene() { return scene; }, get door() { return door; }, get air() { return air; }, SCENES, playScene, N2, get lift() { return lift; }, get movers() { return movers; }, get crumbles() { return crumbles; }, get train() { return train; }, get checkpoint() { return checkpoint; },
  get hours() { return hours; }, set hours(v) { hours = v; }, get late() { return late; }, get fear() { return fear; },
  get pages() { return pages; }, get cage() { return cage; }, get train() { return train; }, get dark() { return dark; }, get covers() { return covers; }, get secrets() { return secrets; }, get cart() { return cart; }, headOf, setLevel, loadLevel: setMap, get hitstop() { return hitstop; }, start, touch, pressed, mouse, stickAim, los, solidAt, footing,
  get shots() { return shots; }, get foes() { return foes; },
  warp(c, r) { P.x = px(c); P.y = px(r); P.vy = 0; P.climb = null; camX = Math.max(0, P.x - W / 2); camY = Math.max(0, P.y - H * .66); arena = null; foes = []; },
  step(n = 1) { manual = true; for (let i = 0; i < n; i++) tick(); draw(); },
}));

window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
})();
