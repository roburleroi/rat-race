/* Niveau 3 : dehors la lumière brûle, sous terre les yeux mentent. Règles, décors et scènes ; les deux boss sont dans boss3.js. */
'use strict';
{
  const K = N3.kit, { px, rnd, clamp, INK, R } = K, G = () => K.G, on = () => LEVEL.n === 3, TS = 24, L = LEVEL3;
  let sun = 0, burnt = 0, tick = 0, cloud = -99, awn = [], spots = [], sign = null, choice = 0, milo = null, alarm = 0, crowd = [], pigeons = [], iv = 0, fade = 0, lamps = [], crackK = 0;
  const seen = id => G().stats.scenes.includes(id);
  /* ce que Vincent a choisi pour Milo : gardé pour la fin du jeu */
  const saveMilo = v => { try { localStorage.setItem('rg_milo', v); } catch (e) {} N3.milo = v; };

  /* ---------- l'ombre ---------- */
  function shaded(x, y) {
    if (y > px(46) && x > px(50) || x > px(452)) return true; const c = x / TS, r = y / TS;
    for (const [a, b, d, e] of L.shades) if (c >= a && c < d && r >= b && r < e) return true;
    if (c >= cloud && c < cloud + L.cloud.w && y > 0 && c < 124) return true;
    for (const a of awn) if (a.open > .5 && x > a.x0 && x < a.x1 && y > a.y - 4) return true;
    if (sign && sign.down && Math.abs(x - sign.x) < 74) return true;
    const [n0, n1] = L.nave; if (c >= n0 && c < n1 && r > 12) return !spots.some(s => Math.abs(x - s.x) < s.w);
    return false;
  }
  /* un boss ou un miroir peut faire du soleil sous terre : N3.burn, remis à zéro à chaque image */
  function burnRate() { const D = G().D; return D.easy ? 4 : D.hard ? 9 : D.pack ? 7 : 6; }
  function sunshine(dt) {
    const P = G().P, lit = !P.dead && (!shaded(P.x, P.y - 40) || N3.burn > 0); N3.burn = 0;
    sun = clamp(sun + (lit ? dt * 2.2 : -dt * 3), 0, 1);
    if (P.dead) { burnt = 0; return; }
    if (lit && sun > .75) { const n = burnRate() * dt; P.hp -= n; burnt = Math.min(24, burnt + n); if (Math.random() < .35) G().parts.push({ x: P.x + rnd(-10, 10), y: P.y - rnd(20, 80), vx: rnd(-10, 10), vy: -40, g: -30, life: .6, color: '#f4f0e8', size: 3 }); if (P.hp <= 1) { P.hp = 1; G().hurt(1, true); } }
    else if (!lit && burnt > 0) { const n = Math.min(burnt, 7 * dt); burnt -= n; P.hp = Math.min(100, P.hp + n); }   // à l'ombre, la brûlure s'apaise
    tick += dt; if (tick > .25) { tick = 0; P.hp = Math.round(P.hp * 4) / 4; }
  }

  function reset(cp) {
    sun = burnt = 0; N3.burn = 0; choice = 0; alarm = 0; pigeons = []; iv = 0; fade = 0; cloud = L.cloud.col0; crackK = 0; lamps = [];
    awn = L.awnings.map(([a, r, b]) => ({ x0: px(a), x1: px(b), y: px(r), on: false, open: 0 })); spots = L.spots.map(([c, w, v, o]) => ({ c, x: px(c), w: w * 12, v, o }));
    sign = { x: px(341), y: px(37), vy: 0, down: seen('toit'), fall: false }; milo = { gone: seen('milo') && cp >= 8, x: px(L.milo[0]), t: 0, st: seen('milo') ? 'wait' : 'sit' }; if (seen('milo') && cp < 8) choice = 1;
    LEVEL.goal = cp >= 8 ? 'Sortir de Châtelet.' : 'Rattraper Milo.';
    crowd = []; const kinds = ['wet_a', 'wet_b', 'wet_c', 'wet_d', 'egare_a', 'egare_b', 'ref_dame', 'ref_pecheur', 'ref_ado', 'ref_mere'], N = kinds.length;
    for (let c = 455, i = 0; c < 561; c += 1.5 + (i * 7 % 5) * .5, i++) crowd.push({ x: px(c), k: i === 8 ? 'seller' : i === 31 ? 'ferhat' : kinds[(i * 7 + (i / N | 0) * 3) % N], f: i % 3 ? 1 : -1, tint: i % 6, t: i * .7, back: i % 3 !== 0 });
    for (let c = 566, i = 0; c < 638; c += 5.5, i++) crowd.push({ x: px(c), k: kinds[(i * 3) % 6], f: i % 2 ? 1 : -1, tint: i % 6, t: i, back: true });
  }
  function update(dt) {
    if (!on()) return; const P = G().P, T = G().T, c = P.x / TS;
    cloud += L.cloud.speed / TS * dt; if (cloud > L.cloud.col1 + 6) cloud = L.cloud.col0 - 14;
    for (const s of spots) s.x = px(s.c) + Math.sin(T * s.v + s.o) * 62;
    for (const a of awn) if (a.on) a.open = Math.min(1, a.open + dt * 2.6);
    if (sign.fall && !sign.down) { sign.vy += 900 * dt; sign.y += sign.vy * dt; if (sign.y > px(44) - 34) { sign.y = px(44) - 34; sign.down = true; G().shake = 8; G().burst(sign.x, px(44), 26, '#e8e4dc', 200); } }
    sunshine(dt); alarm = Math.max(0, alarm - dt); if (milo) milo.t += dt; crackK = Math.max(0, crackK - dt);
    for (const p of pigeons) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 30 * dt; } pigeons = pigeons.filter(p => p.y > -50);
    if (P.dead || G().scene || G().arena) return;
    if (c > 334 && c < 340 && P.ground && !seen('toit')) return G().playScene('toit');
    if (c > 344 && c < 349 && P.ground && !seen('patineurs')) return G().playScene('patineurs');
    if (c > L.milo[0] - 5 && c < 440 && P.ground && P.y > px(43) && !seen('milo')) return G().playScene('milo');
    if (choice === 1) {
      if (P.x > px(436)) { choice = 2; saveMilo('porte'); G().playScene('porte'); }
      else for (const b of G().shots) if (Math.abs(b.x - milo.x) < 22 && b.y > px(44) - 58 && b.y < px(44)) { b.gone = true; choice = 2; saveMilo('balle'); G().playScene('balle'); return; }
    }
    if (c > 452 && P.y > px(68) && P.ground && !seen('chatelet')) { LEVEL.goal = 'Sortir de Châtelet.'; return G().playScene('chatelet'); }
    if (c > 463 && c < 470 && P.ground && P.y > px(68) && !seen('gaspard')) return G().playScene('gaspard');
    if (c > 648 && c < 660 && P.ground && P.y > px(68) && !seen('mur')) return G().playScene('mur');
  }
  /* sur la glace, on ne s'arrête pas net */
  function move(dt) {
    const P = G().P, c = P.x / TS; if (P.climb || P.slide > 0) { iv = P.vx; return; } if (c > L.rink[0] && c < L.rink[1] && P.y > px(42)) { iv += (P.vx * 1.12 - iv) * Math.min(1, dt * (P.vx ? 3.2 : 1.7)); P.vx = iv; } else iv = P.vx;
  }
  /* une vision touchée : c'était quelqu'un */
  function innocent(e) {
    const P = G().P, lines = ['Mais je vends des boutons !', 'Tirez pas !', 'Je fais la soupe !', 'Il est malade !']; if (!alarm) G().addHours(-.5); alarm = 4; G().shake = 4; G().say(e.x, e.y - 74, lines[Math.floor(e.hx / 24) % 4], 2.2);
    if (G().enemies.filter(o => o.alert && !o.dead).length < 1) { const d = P.x > e.x ? 1 : -1, x = P.x - P.face * 330; G().enemies.push(G().makeEnemy('gunner', G().solidAt(x, P.y - 30) ? P.x + d * 300 : x, P.y, { awake: true, zone: 99, alert: true, cd: 1.6 })); }
  }
  function bullet(b) {
    if (!on()) return false; for (const a of awn) if (!a.on && b.x > a.x0 && b.x < a.x1 && Math.abs(b.y - a.y - 6) < 14) { a.on = true; G().burst(b.x, a.y, 10, '#d8503c', 100); return true; }
    if (b.y < 0) return false; return false;
  }
  const want = () => { const c = G().P.x / TS; return c > 671 && c < 719 ? .62 : 0; };
  const sees = e => e.type !== 'sniper' || G().P.x > px(446) || !shaded(G().P.x, G().P.y - 40);

  /* ---------- décor peint une fois ---------- */
  const art = {};
  const paint = (id, w, h, f) => { if (art[id]) return art[id]; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f((x, y, a, b, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); }, g); return art[id] = c; };
  function seeded(s) { return () => (s = s * 16807 % 2147483647) / 2147483647; }
  /* deux images l'une sur l'autre : la façade, puis le dernier étage et son toit ; une maison sur trois a perdu son toit */
  const painted = n => paint('peint' + n % 6, 266, 512, (r, g) => { const f = n % 2; g.save(); if (f) { g.translate(266, 0); g.scale(-1, 1); } g.drawImage(DECOR.get('n3_toit_mur'), 0, 4); g.drawImage(DECOR.get('n3_immeuble_mur'), 0, 256); for (const [im, y] of [[DECOR.get('n3_toit_mur'), 4], [DECOR.get('n3_immeuble_mur'), 256]]) g.drawImage(im, 0, 0, 10, im.height, 256, y, 10, im.height); g.fillStyle = 'rgba(60,44,50,.16)'; g.fillRect(256, 60, 10, 452); g.restore(); if (n % 3 === 1) { const q = seeded(31 + n), t = 90 + q() * 90; for (let x = 0; x < 266; x += 7) { const h = t + Math.sin(x * .03 + n) * 50 + q() * 26; g.clearRect(x, 0, 7, h); r(x, h, 7, 4, '#f4f4f8'); r(x, h + 4, 7, 3, '#8a7a68'); } } });
  /* un immeuble haussmannien, plus ou moins écroulé */
  const house = n => DECOR.get('n3_immeuble_mur') && DECOR.get('n3_toit_mur') ? painted(n) : paint('house' + n, 264, 420, (r, g) => {
    const q = seeded(97 + n * 31), st = ['#d8cdb6', '#cbbfa8', '#d4c4b0', '#c4bcae'][n % 4], dk = '#a4967e', w = 264;
    r(0, 60, w, 360, st); for (let y = 66; y < 420; y += 12) r(0, y, w, 1, '#c0b49c'); r(0, 18, w, 44, '#7c8894'); r(4, 14, w - 8, 6, '#98a4b0'); for (let x = 0; x < w; x += 12) r(x, 20, 1, 40, '#6a7682'); r(0, 58, w, 7, '#e8dfcc'); r(0, 65, w, 3, dk);
    for (const x of [24, 104, 184]) { r(x, 28, 34, 32, '#e0d6c2'); r(x + 5, 33, 24, 27, '#2a2e38'); r(x - 2, 25, 38, 4, '#f4f4f6'); }
    for (let f = 0; f < 4; f++) { const y = 80 + f * 74; for (let i = 0; i < 4; i++) { const x = 16 + i * 62; r(x - 4, y - 5, 38, 4, '#ece4d2'); r(x - 2, y - 1, 34, 52, dk); r(x, y, 30, 50, q() < .5 ? '#2c3440' : '#3a4654'); if (q() < .6) { r(x + 14, y, 2, 50, '#d8d0c0'); r(x, y + 18, 30, 2, '#d8d0c0'); } if (q() < .5) r(x + 3 + q() * 12, y + 5 + q() * 20, 9, 13, '#8aa0b0'); if (q() < .25) { r(x - 10, y, 8, 50, '#7a8c7c'); r(x + 32, y, 8, 50, '#7a8c7c'); } } if (f === 0 || f === 2) { r(0, y + 50, w, 3, '#3a3a42'); for (let x = 3; x < w; x += 7) r(x, y + 34, 2, 17, '#3a3a42'); r(0, y + 33, w, 2, '#3a3a42'); r(0, y + 53, w, 6, '#ece4d2'); } }
    if (n % 3 === 1) { g.clearRect(150, 0, 114, 60); for (let x = 150; x < 264; x += 6) { const h = 60 + (x - 150) * .9 + q() * 26; g.clearRect(x, 0, 6, h); r(x, h, 6, 3, '#f0eef0'); } }
    if (n % 3 === 2) for (let i = 0; i < 26; i++) r(40 + q() * 80, 180 + q() * 110, 10 + q() * 20, 8 + q() * 12, q() < .5 ? '#2a2830' : '#6a6058');
  });
  const cityhall = () => paint('hall', 900, 420, r => {
    r(40, 130, 820, 290, '#d4c8b2'); for (let y = 136; y < 420; y += 12) r(40, y, 820, 1, '#bfb298'); r(40, 86, 820, 46, '#6c7886'); r(40, 126, 820, 7, '#ece4d2');
    for (const x of [40, 220, 600, 780]) { r(x, 60, 80, 360, '#dccfb8'); r(x - 4, 20, 88, 44, '#5c6876'); r(x + 10, 6, 60, 16, '#6c7886'); r(x - 4, 60, 88, 6, '#f0e8d6'); } r(390, 40, 120, 380, '#e0d4bc'); r(420, -4, 60, 50, '#5c6876'); r(424, 60, 52, 52, '#ece4d2'); r(432, 68, 36, 36, '#2a2e38'); r(449, 72, 3, 16, '#ece4d2'); r(449, 86, 12, 3, '#ece4d2');
    for (let f = 0; f < 3; f++) for (let x = 56; x < 850; x += 30) { const y = 152 + f * 88; r(x, y, 18, 56, '#a89a80'); r(x + 2, y + 3, 14, 53, (x * 7 + f * 13) % 5 ? '#2c3440' : '#8aa0b0'); r(x - 2, y - 5, 22, 4, '#ece4d2'); }
  });
  const jacques = () => paint('tower', 150, 760, r => {
    r(20, 60, 110, 700, '#cbbd9e'); r(14, 60, 10, 700, '#b4a588'); r(126, 60, 10, 700, '#a89878'); for (let y = 70; y < 760; y += 10) r(20, y, 110, 1, '#b8a98a'); for (const x of [14, 66, 120]) { r(x, 20, 14, 50, '#c0b08e'); r(x + 4, 4, 6, 18, '#d8c8a8'); } r(8, 58, 134, 8, '#e0d2b2');
    for (const [y, h] of [[110, 150], [300, 170]]) for (const x of [36, 84]) { r(x - 3, y - 6, 34, h + 8, '#a4957a'); r(x, y, 28, h, '#38343c'); r(x + 13, y, 3, h, '#a4957a'); for (let j = 0; j < h; j += 26) r(x, y + j, 28, 2, '#a4957a'); } for (let i = 0; i < 9; i++) { r(26 + (i % 2) * 88, 500 + i * 22, 12, 16, '#b0a080'); } r(44, 560, 62, 200, '#2a262e'); r(38, 552, 74, 8, '#dccfae'); for (let x = 48; x < 104; x += 8) r(x, 600, 3, 160, '#5a5a64');
  });
  /* l'église, vue de dedans : piliers, arcs, vitraux cassés, et le ciel */
  const nave = () => paint('nave', 816, 768, (r, g) => {
    r(0, 130, 816, 638, '#a89c88'); for (let y = 140; y < 768; y += 14) r(0, y, 816, 1, '#988c78'); for (let x = 0; x < 816; x += 6) { const h = 90 + Math.sin(x * .02) * 40 + (x * 7 % 13) * 4; g.clearRect(x, 0, 6, h); r(x, h, 6, 60, '#a89c88'); r(x, h, 6, 4, '#f0eef0'); }
    for (let i = 0; i < 5; i++) { const x = 60 + i * 150; r(x, 420, 96, 348, '#6c6258'); g.fillStyle = '#6c6258'; g.beginPath(); g.arc(x + 48, 422, 48, 0, 7); g.fill(); r(x + 10, 440, 76, 328, '#4a424a'); r(x + 26, 230, 44, 110, '#c4b8a2'); r(x + 30, 236, 36, 100, '#dfe8f0'); r(x + 46, 236, 3, 100, '#5a525a'); r(x + 30, 280, 36, 3, '#5a525a'); r(x + 31, 300, 14, 30, ['#c0503c', '#3c6ab0', '#c89a30', '#4a8a5a', '#8a4a8a'][i]); r(x - 34, 200, 20, 568, '#c8bca6'); r(x - 34, 200, 5, 568, '#e0d6c2'); r(x - 40, 400, 32, 12, '#dcd0ba'); }
  });
  const market = () => paint('market', 480, 288, r => {
    const q = seeded(41); r(0, 0, 480, 288, '#241c24'); for (let y = 0; y < 288; y += 12) for (let x = (y / 12 % 2) * 12; x < 480; x += 24) r(x, y, 22, 10, q() < .5 ? '#3a4a54' : '#34424c'); r(0, 120, 480, 3, '#5a6a72');
    for (let i = 0; i < 4; i++) { const x = 10 + i * 118, c = ['#b8443a', '#c89a30', '#3c7a8a', '#5a7a3c'][i]; r(x, 170, 100, 118, '#1c141c'); r(x + 4, 224, 92, 64, '#5a3c26'); r(x + 4, 224, 92, 5, '#8a6038'); for (let j = 0; j < 10; j++) r(x + j * 10, 160, 10, 18 + (j % 2) * 5, j % 2 ? '#e8e0cc' : c); for (let j = 0; j < 6; j++) r(x + 10 + j * 14, 206 + (j % 2) * 6, 10, 18 - (j % 2) * 6, ['#c8642c', '#d8c060', '#7a9a4a', '#a83c3c', '#c8b8a0', '#6a8aa0'][(i + j) % 6]); r(x + 46, 186, 8, 10, '#ffd98a'); }
    for (let i = 0; i < 20; i++) r(i * 24, 60 + Math.sin(i * .7) * 14, 7, 9, ['#ffd98a', '#ff9a5a', '#c8f0a0'][i % 3]);
  });
  const portraits = () => paint('mur', 600, 260, r => {
    const q = seeded(7); r(0, 0, 600, 260, '#7a6e5c'); const skin = ['#e0a080', '#8a5638', '#c08058', '#f0c0a0'], hair = ['#2a2028', '#6a4428', '#a8a8b0', '#c89048', '#b8482c'];
    for (let y = 6; y < 246; y += 25) for (let x = 4 + (y % 2) * 6; x < 590; x += 20) { const w = 15 + q() * 4, dy = q() * 5 - 2; r(x - 1, y + dy - 1, w + 2, 22, '#4a4034'); r(x, y + dy, w, 20, q() < .3 ? '#d8ccb0' : '#ece4d0'); const s = skin[q() * 4 | 0]; r(x + 4, y + dy + 5, w - 8, 8, s); r(x + 3, y + dy + 3, w - 6, 3, hair[q() * 5 | 0]); r(x + 2, y + dy + 13, w - 4, 5, ['#3a4a6a', '#6a3a3a', '#3a5a40', '#5a5a5a'][q() * 4 | 0]); }
  });
  function sky(x0, x1, y0, y1) {
    const c = G().ctx, bands = ['#a8bccc', '#b8c8d2', '#c8d4d8', '#dcdfd6', '#efe8d2', '#f8eed4']; bands.forEach((b, i) => R(x0, px(6) + i * 160 - (i ? 0 : 800), x1 - x0, i === 5 ? 700 : i ? 161 : 961, b));
    const sx = G().camX + G().W * .24, sy = G().camY + 46; G().glowAt(G().BG.T.warm, sx, sy, 1); if (!OBJ.mid('soleil', sx, sy)) { c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(sx, sy, 20, 0, 7); c.fill(); }
    for (let i = 0; i < 6; i++) { const w = 150 + i * 30, x = ((i * 310 - G().camX * .12 + G().T * (6 + i)) % (G().W + 400) + G().W + 400) % (G().W + 400) - 200 + G().camX, y = G().camY + 26 + (i * 37) % 90; c.globalAlpha = .5; R(x, y, w, 10, '#ffffff'); R(x + 20, y - 7, w - 60, 8, '#ffffff'); R(x + 14, y + 10, w - 20, 5, '#d0d8e0'); c.globalAlpha = 1; }
  }
  const tileH = (im, x0, x1, y, a, b) => { const c = G().ctx, v0 = G().camX, v1 = v0 + G().W; c.save(); c.beginPath(); c.rect(x0, y, x1 - x0, im.height); c.clip(); for (let x = x0, i = 0; x < x1; x += im.width, i++) if (x + im.width > v0 && x < v1) c.drawImage(im, Math.round(x), y); c.restore(); };

  function back() {
    if (!on()) return; const g = G(), c = g.ctx, v0 = g.camX, v1 = v0 + g.W, u0 = g.camY, u1 = u0 + g.H, vis = (a, b) => px(b) > v0 && px(a) < v1;
    if (v0 < px(452) && u0 < px(50)) {
      const x0 = Math.max(px(4), v0), x1 = Math.min(px(452), v1); c.save(); c.beginPath(); c.rect(x0, Math.max(px(6), u0), x1 - x0, px(44) - Math.max(px(6), u0)); if (vis(4, 50)) c.rect(px(4), px(44), px(46), px(6)); c.clip();
      sky(x0, x1, u0, u1); const S = g.skyline, ciel = DECOR.get('n3_ciel_loin'); if (ciel) { R(x0, u0, x1 - x0, px(44) - u0, ciel.top); DECOR.far('n3_ciel_loin', Math.min(px(44) - 256, u0 + g.H - 256 - (px(44) - u0 - g.H * .66) * -.12), .22); { const h = Math.min(px(44) - 256, u0 + g.H - 256 - (px(44) - u0 - g.H * .66) * -.12), a = c.globalAlpha; for (let i = 0; i < 12; i++) { c.globalAlpha = (1 - i / 12) ** 1.3; R(x0, h + i * 4, x1 - x0, 4, ciel.top); } c.globalAlpha = a; } R(x0, u0, x1 - x0, px(44) - u0, 'rgba(255,246,224,.34)'); } else if (S) { c.globalAlpha = .5; S.forEach((im, i) => { const f = i ? .35 : .65, off = (v0) * f, y = px(44) - im.height * (i ? .9 : 1.1); for (let x = off - im.width * 2; x < x1; x += im.width) if (x + im.width > x0) c.drawImage(im, Math.round(x), Math.round(y)); }); c.globalAlpha = 1; R(x0, px(30), x1 - x0, px(14), 'rgba(244,236,214,.45)'); }
      if (vis(4, 50)) quay(); if (vis(52, 122)) place();
      if (vis(120, 208)) for (let i = 0; i < 8; i++) { const h = house(i); c.drawImage(h, px(121) + i * 266, px(44) - h.height); } if (vis(250, 344)) for (let i = 0; i < 9; i++) { const h = house(i + 2); c.drawImage(h, px(251) + i * 252, px(44) - h.height); }
      if (vis(252, 342)) burned(); if (vis(208, 250)) { const e = DECOR.get('n3_eglise_mur'); if (e) for (let y = px(44) - 256; y > px(8); y -= 256) for (let x = px(212); x < px(246); x += 512) { c.save(); c.beginPath(); c.rect(px(212), px(12), px(34), px(32)); c.clip(); c.drawImage(e, x, y); c.restore(); if (x + 512 >= px(246) && y > px(12)) OBJ.rowX('n3_parapet', px(212), px(246), y - 14); } else c.drawImage(nave(), px(212), px(12)); } if (vis(344, 404)) { const h = DECOR.get('n3_hotel_mur'); if (h) for (let i = 0; i < 2; i++) c.drawImage(h, px(350) + i * 512, px(44) - 256); else c.drawImage(cityhall(), px(356), px(44) - 420); } if (vis(404, 446)) { if (OBJ.has('n3_grillemilo')) { OBJ.rowX('n3_grillemilo', px(404), px(446), px(44) - 62); OBJ.rowX('n3_parapet', px(404), px(446), px(44) - 27); } else { R(px(404), px(41), px(42), px(3), '#b8ac9a'); for (let x = px(404); x < px(446); x += 12) R(x, px(44) - 62, 3, 62, '#2f3a36'); R(px(404), px(44) - 60, px(42), 3, '#2f3a36'); } DECOR.put('n3_jacques_objet', px(L.tower), px(44), { s: 2 }) || c.drawImage(jacques(), px(L.tower) - 75, px(44) - 760); }
      for (const [q, h, s] of [[px(121), 420, 1], [px(251) + 2276, 420, -1], [px(350), 264, 1], [px(350) + 1024, 264, -1]]) if (g.onView(q, px(44) - 150, 420)) { const top = px(44) - h; OBJ.colY('chaine_pierre', q + s * 20, top, px(44)); R(q + s * 20 - 32, top - 8, 64, 8, '#8d8374'); R(q + s * 20 - 34, top - 13, 68, 6, '#f1f4f8'); for (let i = 0; i < 4; i++) R(s > 0 ? q - 8 + i * 3 : q + 5 - i * 3, top, 3, h, `rgba(30,26,40,${.5 - i * .1})`); }
      c.restore(); street();
    }
    if (vis(452, 562) && u1 > px(56)) { if (!DECOR.get('n3_marche_mur')) tileH(market(), px(452), px(562), px(70) - 288); alarmLamps(456, 560, 59); }
    if (vis(562, 640) && u1 > px(60)) { if (!DECOR.get('n3_tapis_mur')) for (let x = Math.max(px(562), Math.floor(v0 / 48) * 48); x < Math.min(px(640), v1); x += 48) { R(x, px(62), 47, 130, '#c8ccc4'); R(x, px(62), 47, 3, '#e4e8e0'); R(x + 46, px(62), 2, 130, '#8a9290'); R(x, px(66), 48, 10, '#c8642c'); } if (OBJ.has('n3_tapis')) { OBJ.rowX('n3_tapis', px(564), px(638), px(70) - 36); R(px(564), px(70) - 19, px(74), 19, 'rgba(20,20,28,.55)'); OBJ.rowX('n3_tapis', px(564), px(638), px(70) - 14); } else R(px(564), px(70) - 34, px(74), 4, '#1c1c22'); if (!OBJ.has('n3_tapis')) R(px(564), px(70) - 30, px(74), 26, '#4a5058'); if (!OBJ.has('n3_tapis')) { for (let x = px(564); x < px(638); x += 20) R(x, px(70) - 28, 10, 22, '#5a626c'); R(px(564), px(70) - 6, px(74), 6, '#2a2c34'); } alarmLamps(566, 638, 63); }
    if (vis(640, 668)) { if (!DECOR.get('n3_disparus_mur')) c.drawImage(portraits(), px(641.5), px(70) - 275); antoine(px(654), px(70) - 134); woman(); }
    if (vis(722, 792)) coins(); people(true); people(false);
  }
  function quay() {
    const y = px(50), b = px(4), im = DECOR.get('n1_vincennes_mur'); if (im) { const c = G().ctx; const h = y - 198; c.save(); c.beginPath(); c.rect(b, h, px(46), 198); c.clip(); for (let x = b; x < px(50); x += 256) c.drawImage(im, x, y - 256); R(b, h, px(46), 198, 'rgba(255,240,210,.16)'); c.restore(); R(b, h - 10, px(46), 14, '#3a3436'); R(b, h - 9, px(46), 11, '#a89c86'); R(b, h - 2, px(46), 2, '#7a6f60'); R(b, h - 13, px(46), 5, '#eef2f4'); for (let x = b + 40; x < px(50); x += 64) R(x, h - 8, 1, 9, '#6a6054'); } /* le mur du quai s'arrête à un parapet enneigé, le ciel est au-dessus */ else { R(b, px(38), px(46), px(12), '#b8b0a0'); for (let x = b; x < px(50); x += 48) R(x, px(38), 2, px(12), '#a49a88'); R(b, px(38), px(46), 6, '#e8e4dc'); R(b, y - 120, px(46), 40, '#e4e8ea'); } { const s = G().BG.T.signs['BASTILLE'] ||= G().BG.sign('BASTILLE'); G().ctx.drawImage(s, px(27.6) - s.width / 2, y - 150); }
    for (const p of [[18, 25], [31, 38]]) { if (DECOR.get(PLATE.SHEET)) { for (const q of [p[0] + 1, p[1] - 1]) if (!OBJ.put('n3_poteau_quai', px(q), y + 1)) R(px(q) - 3, px(45) + 20, 6, px(4) + 4, '#3a4a44'); continue; } R(px(p[0]) - 4, px(45) - 8, px(p[1] - p[0]) + 8, 12, '#5a6a62'); R(px(p[0]) - 4, px(45) - 11, px(p[1] - p[0]) + 8, 4, '#f4f4f8'); for (const q of [p[0] + 1, p[1] - 1]) R(px(q) - 3, px(45), 6, px(5), '#3a4a44'); }
    for (const q of [5, 13]) if (OBJ.has('n3_poteau_quai')) { OBJ.colY('n3_poteau_fut', px(q) + 3, px(40) + 16, y - 60); OBJ.put('n3_poteau_quai', px(q) + 3, y + 1); } else R(px(q), px(40), 6, px(10), '#3a4a44'); if (!PLATE.draw(px(4), px(40), px(10), 'neige')) { R(px(4), px(40), px(10), 14, '#5a6a62'); R(px(4), px(40) - 3, px(10), 5, '#f4f4f8'); }
  }
  function place() {
    const y = px(44), x = px(84); if (DECOR.put('n3_colonne_objet', x, px(36) + 4)) { DECOR.put('n3_genie_objet', px(101), y + 4); return; } R(x - 34, y - 460, 68, 280, '#5c7a68'); R(x - 34, y - 460, 10, 280, '#7a9a86'); for (let i = 0; i < 12; i++) R(x - 34 + (i * 11) % 60, y - 470 + (i * 7) % 16, 10, 20, '#5c7a68'); for (let i = 0; i < 6; i++) R(x - 36, y - 430 + i * 44, 72, 5, '#4a6656'); R(x - 44, y - 196, 88, 10, '#7a9a86');
    // le génie doré, la tête en bas dans la neige
    const q = px(101), c = G().ctx; c.save(); c.translate(q, y); c.rotate(.22); R(-8, -84, 16, 60, INK); R(-6, -82, 12, 58, '#d8a83c'); R(-6, -82, 4, 58, '#f4d878'); R(-3, -112, 5, 34, '#d8a83c'); R(5, -104, 5, 26, '#c08c2c'); for (const d of [-1, 1]) for (let i = 0; i < 5; i++) R(d > 0 ? 6 + i * 6 : -12 - i * 6, -48 + i * 3 - 6, 7, 26 - i * 3, i % 2 ? '#d8a83c' : '#f0c858'); c.restore(); R(q - 26, y - 14, 54, 14, '#f4f4f8'); R(q - 16, y - 20, 32, 8, '#ffffff');
  }
  /* les ombres brûlées par la bombe : un chien, un landau, deux passants bras dessus, bras dessous */
  function burned() { const y = px(44) - 6, D = 'rgba(38,30,34,.62)'; if (OBJ.has('n3_ombre_landau')) { const o = { a: .6 }; OBJ.put('n3_ombre_couple', px(259) + 10, y + 4, { a: .6, s: 1.6 }); OBJ.put('n3_ombre_chien', px(265) + 24, y + 4, o); OBJ.put('n3_ombre_landau', px(303) + 6, y + 4, o); OBJ.put('n3_ombre_homme', px(330), y + 4, o); return; } const man = (x, h) => { R(x - 7, y - h, 14, 15, D); R(x - 9, y - h + 15, 18, 34, D); R(x - 8, y - h + 49, 7, h - 49, D); R(x + 1, y - h + 49, 7, h - 49, D); }; man(px(259), 84); man(px(259) + 22, 78); R(px(259) + 6, y - 56, 12, 6, D); R(px(265), y - 26, 34, 14, D); R(px(265) - 8, y - 38, 12, 14, D); R(px(265) + 2, y - 12, 5, 12, D); R(px(265) + 26, y - 12, 5, 12, D); R(px(265) + 34, y - 32, 3, 10, D); R(px(303), y - 38, 40, 22, D); R(px(303) + 24, y - 52, 18, 16, D); R(px(303) + 4, y - 14, 9, 14, D); R(px(303) + 28, y - 14, 9, 14, D); man(px(303) - 18, 80); man(px(330), 82); }
  function street() {                                     // neige, lampadaires, voitures ; les bus et les pierres sont dessinés sur la roche
    const y = px(44), c = G().ctx; for (const q of [56, 121, 163, 185, 251, 274, 342, 409, 439]) if (G().onView(px(q), y - 80, 90)) { const x = px(q); if (OBJ.put('n3_lampadaire', x + 3, y + 3)) continue; R(x, y - 150, 5, 150, '#26302e'); R(x - 6, y - 10, 17, 10, '#26302e'); R(x - 8, y - 168, 21, 20, '#26302e'); R(x - 5, y - 165, 15, 14, '#dfe8ea'); R(x - 9, y - 171, 23, 4, '#f4f4f8'); }
    if (OBJ.has('n3_colonne_pub')) for (const [n, q, s] of [['n3_colonne_pub', 134, 1], ['n3_cabine', 172, 1.4], ['n3_kiosque', 324, 1.25], ['n3_colonne_pub', 290, 1], ['n3_cabine', 412, 1.4]]) if (G().onView(px(q), y - 60, 120)) OBJ.put(n, px(q), y + 3, { s });
    for (const q of [94, 163, 340]) if (G().onView(px(q), y, 100)) { const x = px(q); if (OBJ.put(q % 2 ? 'n3_voiture_b' : 'n3_voiture_a', x + 42, y + 3, { flip: q > 200 })) continue; R(x, y - 26, 84, 20, INK); R(x + 2, y - 24, 80, 16, ['#6a4438', '#4a5a6a', '#5a5a3c'][q % 3]); R(x + 18, y - 42, 42, 17, INK); R(x + 21, y - 39, 36, 13, '#3a4650'); R(x + 14, y - 46, 50, 6, '#f4f4f8'); R(x, y - 29, 18, 5, '#f4f4f8'); R(x + 62, y - 29, 22, 5, '#f4f4f8'); for (const o of [16, 66]) { c.fillStyle = INK; c.beginPath(); c.arc(x + o, y - 7, 9, 0, 7); c.fill(); } }
    // les patineurs pris dans la glace, encore en écharpe
    if (G().onView(px(374), y, 700)) { if (!OBJ.rowX('n3_glace', px(350), px(398), y - 3)) { R(px(350), y - 3, px(48), 6, '#cfe4f0'); R(px(350), y - 3, px(48), 2, '#ffffff'); } for (let i = 0; i < 17; i++) { const x = px(352) + i * 66 + (i * 13) % 20, k = ['egare_a', 'egare_b', 'wet_c', 'ferhat', 'egare_b', 'wet_a'][i % 6]; c.globalAlpha = .62; K.blit(k + (k[0] === 'w' ? '' : '0'), x, y - 2, { flip: i % 2 > 0, dye: ['glace', [['all', '#a8c8dc', 1.5]]], sy: .96, rot: (i % 3 - 1) * .06 }); c.globalAlpha = 1; if (OBJ.put('n3_glacon', x, y + 2, { flip: i % 2 > 0 })) continue; R(x - 14, y - 9, 28, 8, '#d8ecf6'); R(x - 10, y - 62, 18, 5, ['#d8503c', '#d8a83c', '#5a8ac8'][i % 3]); R(x - 12, y - 58, 5, 16, ['#d8503c', '#d8a83c', '#5a8ac8'][i % 3]); } }
    // les traces de Milo : il saigne moins, il marche
    for (const [a, b] of [[126, 204], [254, 342], [402, 422]]) for (let q = a; q < b; q += 1.6) if (G().onView(px(q), y, 10)) { R(px(q), y + 1 + (q * 5 % 2), 7, 2, '#9aa4b4'); if ((q * 7 | 0) % 9 === 0) R(px(q) + 10, y + 1, 3, 2, '#c0303a'); }
    // Milo contre la grille
    if (milo && !milo.gone && G().onView(milo.x, y, 90)) { if (milo.st === 'go') { const f = Math.floor(G().T * 10) % 6; K.blit('colas_r' + f, milo.x, y, {}); } else { if (!K.blit('colas_duck' + Math.floor(G().T * 1.4) % 2, milo.x, y, {})) K.blit('colas0', milo.x, y, {}); R(milo.x + 9, y - 60, 2, 9, '#2a2030'); R(milo.x + 5, y - 52, 2, 8, '#2a2030'); } }
    if (sign && G().onView(sign.x, sign.y, 120)) { const x = sign.x, sy = sign.y; if (OBJ.has('n3_enseigne')) { if (!sign.fall && !sign.down) for (const o of [-44, 44]) OBJ.along('cable', [[x + o, sy - 44], [x + o, sy - 14]]); OBJ.mid('n3_enseigne', x, sy + 2, { sx: 1.32 }); G().text('CHAUSSURES', x, sy + 15, 16, '#f0dcb0', 'center'); return; } if (!sign.fall && !sign.down) { R(x - 60, sy - 40, 3, 30, '#2a2a32'); R(x + 57, sy - 40, 3, 30, '#2a2a32'); } R(x - 66, sy - 14, 132, 46, INK); R(x - 64, sy - 12, 128, 42, '#8a2c34'); R(x - 60, sy - 8, 120, 34, '#a83842'); G().text('CHAUSSURES', x, sy + 13, 16, '#f0dcb0', 'center'); }
  }
  function alarmLamps(a, b, r) { for (let q = a; q < b; q += 13) { const x = px(q), y = px(r) + 4; if (!G().onView(x, y, 40)) continue; const hot = alarm > 0 && Math.floor(G().T * 6) % 2; if (!OBJ.hang(hot ? 'n3_alarme_on' : 'n3_alarme', x, y - 1)) { R(x - 6, y, 12, 8, INK); R(x - 5, y + 1, 10, 6, hot ? '#ff4a30' : '#5a2420'); } if (hot) G().glowAt(G().BG.T.red, x, y + 8, .9); } }
  /* les gens de Châtelet : ils cuisinent, se disputent, se baissent quand ça tire */
  const NUIT = ['nuit3', [['all', '#17111a', .7]]], TINT = [null, ['g1', [['red', '#4a7a8a', 2], ['brown', '#8a5a7a', 2]]], ['g2', [['red', '#c89a30', 2], ['brown', '#5a7a4a', 2], ['blue', '#a85a3c', 2]]], ['g3', [['brown', '#a8a29a', 2], ['blue', '#4a6a5a', 2]]], null, ['g4', [['red', '#6a6a8a', 2], ['brown', '#8c3c3c', 2]]]];
  function people(behind) {
    const T = G().T; for (const p of crowd) {
      if (p.back !== behind || !G().onView(p.x, px(70) - 40, 50)) continue; const scare = alarm > 0 || G().P.recoil > 0 && Math.abs(G().P.x - p.x) < 260; if (scare) p.low = 1.5; p.low = Math.max(0, (p.low || 0) - 1 / 60);
      const w = p.k[0] === 'w', r = p.k.startsWith('ref_'); if (r && OBJ.put(p.k, p.x, px(70) - (behind ? 7 : 0) + 1, { flip: p.f < 0, sy: p.low > 0 ? .78 : 1 + Math.round(Math.sin(T * 1.6 + p.t * 3)) * .011 })) { OBJ.put(p.k + '_ombre', p.x, px(70) - (behind ? 6 : -1), { flip: p.f < 0, a: behind ? .56 : .34, sy: p.low > 0 ? .78 : 1 + Math.round(Math.sin(T * 1.6 + p.t * 3)) * .011 }); continue; } const n = p.low > 0 && w ? p.k + '_duck' : w ? (Math.floor(T * .8 + p.t) % 4 ? p.k : p.k + '_1') : ATLAS[p.k + '_i0'] ? p.k + '_i' + Math.floor(T * 2 + p.t) % 4 : p.k + '0';
      K.blit(n, p.x, px(70) - (behind ? 7 : 0), { flip: p.f < 0, dye: TINT[p.tint], sy: p.low > 0 && !w ? .78 : 1 }); K.blit(n, p.x, px(70) - (behind ? 7 : 0), { flip: p.f < 0, dye: NUIT, a: behind ? .56 : .34, sy: p.low > 0 && !w ? .78 : 1 });
    }
  }
  function antoine(x, y) { if (OBJ.has('n3_portrait')) { OBJ.mid('n3_portrait', x, y - 16); OBJ.mid('n4_etiquette', x, y + 40, { sx: 1.62, sy: 1.12 }); { const c = G().ctx; c.save(); c.font = '8px Silkscreen, monospace'; c.textAlign = 'center'; c.fillStyle = '#6a1418'; c.fillText('ANTOINE', x, y + 39); c.fillText('PRUGNIAUD', x, y + 50); c.restore(); } return; } R(x - 27, y - 38, 54, 72, INK); R(x - 25, y - 36, 50, 68, '#efe6d0'); R(x - 10, y - 28, 20, 20, '#d0a088'); R(x - 11, y - 31, 22, 7, '#3a2a28'); R(x - 9, y - 14, 18, 8, '#4a3630'); R(x - 5, y - 21, 2, 2, INK); R(x + 4, y - 21, 2, 2, INK); R(x - 15, y - 6, 30, 14, '#4a5a7a'); G().text('ANTOINE', x, y + 19, 8, '#8a2020', 'center'); G().text('PRUGNIAUD', x, y + 29, 8, '#8a2020', 'center'); }
  function woman() { const x = px(650), y = px(70); K.blit('egare_b_i' + Math.floor(G().T * 2) % 4, x, y, { dye: ['femme', [['red', '#5a5a6a', 2], ['brown', '#b8b8c0', 2.2]]] }); OBJ.mid('n3_photo', x + 20, y - 55, { s: .8 }) || R(x + 14, y - 62, 12, 14, '#efe6d0'); }
  /* Pont Neuf : des pièces de monnaie géantes au mur, dont certaines sont tombées */
  const coin = (x, y, r, s) => { const im = DECOR.get('n3_piece_objet'); if (im) { const c = G().ctx, k = r * 2.3; c.drawImage(im, x - k * s / 2, y - k / 2, k * s, k); return; } const c = G().ctx; for (const [k, col] of [[r + 2, INK], [r, '#9a7a3c'], [r - 3, '#d8b45c'], [r - 7, '#b8923e']]) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, k * s, k, 0, 0, 7); c.fill(); } R(x - r * .3 * s, y - r * .5, r * .5 * s, r * .9, '#e8cc80'); R(x - r * .1 * s, y - r * .62, r * .5 * s, r * .3, '#e8cc80'); };
  function coins() { for (let i = 0; i < 9; i++) { const x = px(728) + i * 172; if (G().onView(x, px(63), 90)) coin(x, px(62) + (i % 2) * 26, 32 - (i % 3) * 6, 1); } }

  /* sur la roche : les bus, les stores, la neige, la patinoire */
  function mid() {
    if (!on()) return; const v0 = G().camX, y = px(44); if (v0 > px(452)) return;
    for (const [a, b] of [[60, 68], [106, 113]]) if (G().onView(px(a) + 90, y, 200)) { const x = px(a), w = px(b - a); if (DECOR.put('n3_bus_objet', x + w / 2, y + 2, { flip: a > 90 })) continue; R(x - 2, y - 74, w + 4, 74, INK); R(x, y - 72, w, 70, '#4a8a7a'); R(x, y - 72, w, 8, '#6aa898'); R(x, y - 18, w, 6, '#e8e6de'); for (let i = 0; i * 38 < w - 30; i++) { R(x + 8 + i * 38, y - 60, 30, 26, INK); R(x + 10 + i * 38, y - 58, 26, 22, '#2c3440'); R(x + 12 + i * 38, y - 56, 6, 12, '#8aa0b0'); } R(x - 2, y - 80, w + 4, 8, '#f4f4f8'); for (const o of [30, w - 34]) { G().ctx.fillStyle = INK; G().ctx.beginPath(); G().ctx.arc(x + o, y - 12, 13, 0, 7); G().ctx.fill(); } }
    for (const a of awn) if (G().onView(a.x0 + 70, a.y, 140)) { const w = a.x1 - a.x0, h = 8 + a.open * 26; if (OBJ.has('n3_auvent_o')) { const [ow, oh] = OBJ.size('n3_auvent_o'), [fw] = OBJ.size('n3_auvent_f'); if (a.open) OBJ.blit('n3_auvent_o', a.x0 - 4, a.y - 4, 0, 0, { sx: (w + 8) / ow, sy: (h + 10) / oh }); OBJ.blit('n3_auvent_f', a.x0 - 4, a.y - 12, 0, 0, { sx: (w + 8) / fw, sy: a.open ? .6 : 1 }); if (!a.open && Math.floor(G().T * 3) % 2) OBJ.hang('ui_fleche_bas', a.x0 + w / 2, a.y + 10, { s: .7 }); continue; } R(a.x0, a.y - 6, w, 14, INK); R(a.x0 + 2, a.y - 4, w - 4, 10, '#8a2c34'); if (a.open) { for (let i = 0; i < w / 12; i++) R(a.x0 + i * 12, a.y + 4, 12, h, i % 2 ? '#efe6d8' : '#c03a42'); R(a.x0, a.y + 4 + h, w, 3, '#8a2c34'); } else if (Math.floor(G().T * 3) % 2) R(a.x0 + w / 2 - 3, a.y + 9, 6, 6, '#ffd860'); }
    for (const x of [px(350), px(398)]) if (G().onView(x, y, 60)) { if (OBJ.put('n3_piquet', x, y + 3, { s: 1.2 })) continue; R(x - 5, y - 46, 10, 46, INK); R(x - 3, y - 44, 6, 44, '#c8d4dc'); R(x - 3, y - 44, 6, 8, '#d8503c'); }
    ombres(); sol();
  }
  /* sur le décor, derrière les personnages : l'ombre portée, bleue et nette, et le grand soleil */
  function ombres() {
    const v0 = G().camX, v1 = v0 + G().W, u0 = G().camY, c = G().ctx; if (v0 > px(452) || u0 > px(50)) return; if (sun > 0) { c.globalAlpha = 1; R(v0, u0, G().W + 1, Math.max(0, px(v0 < px(50) ? 50 : 44) - u0), `rgba(255,250,232,${(sun * .16).toFixed(3)})`); }
    const S = 'rgba(34,40,84,.36)';
    const u1 = u0 + G().H, air = (a, b, d, e, s) => { if (d <= v0 || a >= v1) return; b = Math.max(b, u0); e = Math.min(e, u1); for (let c = Math.floor(Math.max(a, v0) / TS); c * TS < Math.min(d, v1); c++) { const x0 = Math.max(a, c * TS, v0), x1 = Math.min(d, (c + 1) * TS, v1); let y = b; while (y < e) { const n = Math.min(e, (Math.floor(y / TS) + 1) * TS); if (!G().solidAt(c * TS + 12, (y + n) / 2)) { let m = n; while (m < e && !G().solidAt(c * TS + 12, m + 2)) m = Math.min(e, m + TS); R(x0, y, x1 - x0, m - y, s); y = m; } else y = n; } } };
    const shade = (a, b, d, e) => { if (d <= v0 || a >= v1) return; air(a + 20, b, d - 20, e, S); for (let i = 0; i < 10; i++) { const s = `rgba(34,40,84,${(.36 * (i + .5) / 10).toFixed(3)})`; air(a - 10 + i * 3, b, a - 7 + i * 3, e, s); air(d + 7 - i * 3, b, d + 10 - i * 3, e, s); } };
    for (const [a, b, d, e] of L.shades) shade(px(a), Math.max(px(b), u0), px(d), px(e)); { const a = Math.max(px(cloud), px(50)), d = Math.min(px(cloud + L.cloud.w), px(124)); if (d > a) shade(a, u0, d, px(44)); }
    for (const a of awn) if (a.open > .5) shade(a.x0, a.y, a.x1, px(44)); if (sign.down) shade(sign.x - 74, px(38), sign.x + 74, px(44));
    { const [a, b] = L.nave, cuts = spots.map(s => [s.x - s.w, s.x + s.w]).sort((p, q) => p[0] - q[0]); let x = px(a); for (const [p, q] of cuts) { if (p > x) R(x, px(12), p - x, px(32), S); x = Math.max(x, q); } if (x < px(b)) R(x, px(12), px(b) - x, px(32), S); c.globalCompositeOperation = 'lighter'; for (const s of spots) { c.fillStyle = 'rgba(255,238,190,.2)'; c.beginPath(); c.moveTo(s.x - s.w * .5 - 120, px(12)); c.lineTo(s.x + s.w * .5 - 120, px(12)); c.lineTo(s.x + s.w, px(44)); c.lineTo(s.x - s.w, px(44)); c.fill(); } c.globalCompositeOperation = 'source-over'; }
  }
  /* sous les pieds : doré là où le soleil brûle, bleu là où l'on est à l'abri ; même calcul que la blessure, donc jamais faux */
  const RAIS = [[-3, 5, 0, 'rgba(255,220,136,.6)', 'rgba(92,112,170,.46)'], ...[2, 5, 8, 11, 14, 17].map((y, i) => [y, 3, 4 + i * 4, `rgba(240,186,96,${(.29 - i * .042).toFixed(3)})`, `rgba(28,38,84,${(.44 - i * .06).toFixed(3)})`])];
  function sol() {
    const g = G(), v0 = g.camX, v1 = Math.min(v0 + g.W, px(446)), u0 = g.camY; if (v0 > px(446)) return;
    for (let c = Math.floor(v0 / TS); c * TS < v1; c++) for (let r = Math.max(2, Math.floor(u0 / TS)), e = Math.min(51, Math.ceil((u0 + g.H) / TS)); r < e; r++) {
      const x = c * TS, y = r * TS; if (!g.solidAt(x + 12, y + 12) || g.solidAt(x + 12, y - 12)) continue;
      for (const [dy, h, dx, o, b] of RAIS) { let a = 0, l = !shaded(x + 1 + dx, y - 40); for (let i = 2; i <= TS; i += 2) { const n = i < TS ? !shaded(x + i + 1 + dx, y - 40) : null; if (n === l) continue; R(x + a, y + dy, i - a, h, l ? o : b); a = i; l = n; } }
    }
  }
  /* devant tout : la neige qui tombe */
  function front() {
    if (!on()) return; const v0 = G().camX, v1 = v0 + G().W, u0 = G().camY, c = G().ctx; if (v0 > px(452) || u0 > px(50)) return;     for (const p of pigeons) { const w = Math.floor(G().T * 12 + p.x) % 2; R(p.x - 7, p.y - (w ? 5 : 0), 6, 3, '#ffffff'); R(p.x + 1, p.y - (w ? 5 : 0), 6, 3, '#ffffff'); R(p.x - 2, p.y, 5, 4, '#e8e4dc'); }
    c.save(); c.beginPath(); c.rect(v0, u0, Math.min(px(446), v1) - v0, px(44) - u0); c.clip(); for (let i = 0; i < 70; i++) { const d = .5 + (i % 5) * .22, x = v0 + (((i * 137.5 - v0 * d * .4 + Math.sin(G().T * .6 + i) * 24 - G().T * 18 * d) % G().W) + G().W) % G().W, y = u0 + ((i * 71.3 + G().T * 34 * d - u0 * .2) % G().H + G().H) % G().H; if (!G().solidAt(x, y)) R(x, y, d > 1 ? 3 : 2, d > 1 ? 3 : 2, '#ffffff'); } c.restore();
    if (choice === 1 && milo.st === 'wait') { const b = Math.sin(G().T * 5) * 3; for (const [x, s] of [[milo.x, 'LA BALLE'], [px(441), 'LA PORTE']]) { G().text(s, x, px(44) - 104 + b, 16, '#ffd860', 'center'); OBJ.mid('ui_fleche_bas', x, px(44) - 88 + b, { s: .8 }) || G().text('▼', x, px(44) - 88 + b, 8, '#ffd860', 'center'); } }
  }
  /* au soleil, l'image blanchit */
  function over() { if (!on()) return; const W = G().W, H = G().H, c = G().ctx; if (sun > 0) { const b = .5 + .5 * Math.sin(G().T * 9) * (sun > .75 ? 1 : 0), g = c.createRadialGradient(W / 2, H * .55, H * .6, W / 2, H * .55, Math.max(W, H) * .64); c.globalAlpha = 1; g.addColorStop(0, 'rgba(255,248,224,0)'); g.addColorStop(1, `rgba(255,248,224,${(sun > .75 ? .05 + b * .2 : 0).toFixed(3)})`); c.fillStyle = g; c.fillRect(0, 0, W, clamp(px(G().P.x < px(50) ? 50 : 44) - G().camY, 0, H)); } if (fade > 0) R(0, 0, W, H, `rgba(0,0,0,${fade})`); }

  /* ---------- pierre et neige à la place de la roche du métro ---------- */
  const skins = {};
  function skin(c, r) {
    if (!on() || c >= 446 && r >= 44 || r >= 56) return null;
    const pave = r >= 44; const id = pave ? 'pave' : 'pierre'; skins[id] ||= (() => { const cv = paint('skin' + id, 96, 96, rr => { const q = seeded(pave ? 5 : 9); rr(0, 0, 96, 96, pave ? '#565260' : '#a89a80'); if (pave) for (let y = 0; y < 96; y += 12) for (let x = (y / 12 % 2) * 8; x < 100; x += 16) rr(x % 96, y, 14, 10, ['#6a6674', '#625e6c', '#747080'][q() * 3 | 0]); else for (let y = 0; y < 96; y += 24) for (let x = (y / 24 % 2) * 24; x < 100; x += 48) { rr(x % 96, y + 1, 46, 21, ['#d4c8b0', '#ccbfa6', '#dacfb8'][q() * 3 | 0]); rr(x % 96, y + 1, 46, 2, '#e8dec8'); } }); return { tex: cv, up: '#fbfbff', up2: '#d4dcec', img: pave ? 'n3_pave_sol' : 'n3_pierre_sol', edge: 'n3_neige_bord', teinte: '_froid', dn: pave ? '#3a3844' : '#7a6c56', side: pave ? '#8a8698' : '#ece2cc' }; })();
    return skins[id];
  }

  /* ---------- scènes ---------- */
  const scenes = {
    quai3: { dur: 3.4, cam: () => [G().P.x / TS + 6, 45], caption: () => [BRIEF.ARRIVEE[3], ''], low: true, at: [] },
    toit: { dur: 4.4, cam: t => t < 2.9 ? [330, 26] : [340, 40], low: true, world: t => sorelRoof(t), at: [[2.8, () => { G().shake = 4; G().snd('snipe', px(330)); sign.fall = true; G().burst(sign.x, sign.y - 30, 16, '#ffd050', 160); }]], end: () => { sign.fall = true; } },
    patineurs: { dur: 3.6, cam: t => [354 + t * 5, 40], at: [] },
    milo: { dur: 12.5, cam: () => [L.milo[0] - 1, 40], low: true, world: () => { milo.st = 'talk'; }, at: [[.6, () => G().say(milo.x, px(44) - 78, 'Je l’ai bu.', 2)], [2.8, () => G().say(milo.x, px(44) - 78, 'Y avait pas d’aiguille.', 2.2)], [5.2, () => G().say(milo.x, px(44) - 78, 'Ça a le goût de quand on s’est mordu la langue.', 3)], [8.6, () => G().say(milo.x, px(44) - 78, 'Faites-le, monsieur Vincent. Avant que je coure.', 3.4)]], end: () => { milo.st = 'wait'; choice = 1; } },
    porte: { dur: 3.4, cam: () => [434, 40], low: true, world: t => { if (t > .5) { milo.st = 'go'; milo.x = px(L.milo[0]) - (t - .5) * 130; } }, at: [[1.3, () => G().say(milo.x, px(44) - 100, 'Le rail de droite.', 1.8)]], end: () => { milo.gone = true; } },
    balle: { dur: 3.6, cam: t => [t < .5 ? 430 : 418, t < .5 ? 40 : 30], low: true, dark: t => t < .35 ? 0 : Math.max(0, .9 - (t - .35) * .7), world: () => { milo.gone = true; }, at: [[.35, () => { G().snd('pistol', milo.x); for (let i = 0; i < 16; i++) pigeons.push({ x: px(412 + i * .8), y: px(40) - i * 7, vx: rnd(-70, 70), vy: -rnd(70, 150) }); }]], end: () => { milo.gone = true; } },
    chatelet: { dur: 5, cam: t => [458 + Math.min(1, t / 3.6) * 40, 65], low: true, caption: t => t > .5 ? ['QUATRE MILLE PERSONNES.', 'N’EN MORDS AUCUNE.'] : null, at: [] },
    gaspard: { dur: 7, cam: () => [467, 65], low: true, at: [[.3, () => G().say(px(466), px(70) - 100, 'Opéra est bouclé. Pour toi.', 2)], [2.5, () => G().say(px(466), px(70) - 100, 'Il y en a en haut de la tour Eiffel.', 2.2)], [4.8, () => G().say(px(466), px(70) - 100, 'Gratuit. Personne n’en est redescendu.', 2.1)]] },
    /* aucun texte : la femme touche le A, puis le P ; l'image passe sur le flacon au cou de Vincent */
    mur: { dur: 6.4, cam: t => t < 4.4 ? [653, 65.5] : [G().P.x / TS, 67.4], world: t => { const x = px(654), y = px(70) - 134; for (const [a, b, ox, oy] of [[1.4, 2.6, -21, 18], [2.8, 4, -27, 28]]) if (t > a && t < b) { R(x + ox - 1, y + oy - 9, 9, 11, 'rgba(255,216,96,.45)'); R(x + ox + 8, y + oy + 1, 7, 6, '#d8a888'); R(x + ox + 14, y + oy + 4, 14, 6, '#5a5a6a'); } if (t > 4.4) { const P = G().P, fx = P.x + P.face * 7, fy = P.y - 52; G().glowAt(G().BG.T.warm, fx, fy, 1); R(fx - 3, fy - 5, 7, 11, INK); R(fx - 2, fy - 4, 5, 9, '#e8f0f0'); R(fx - 2, fy, 5, 3, '#efe6d0'); } }, at: [] },
    morsure: { dur: 8.6, prompt: [1.5, 'MORDRE'], low: true, cam: () => [G().P.x / TS, 65], dark: t => t > 1.5 && t < 2.5 ? 1 : 0, world: t => N3.DEF.sorel.bitten(t), caption: t => t > 6.6 ? ['VINGT-QUATRE HEURES.', ''] : null, at: [[.2, () => G().say(G().P.x + 30, G().P.y - 104, 'Combien j’en ai enterré, tu crois ?', 1.6)]], end: () => G().win() },
  };
  function sorelRoof(t) { const x = px(333), y = px(28), lean = t > 1.6 ? 1 : 0; N3.DEF.sorel.figure(x, y, -1, 'aim', 0, true); if (t > 1 && t < 2.8) { const a = lean ? 2.55 : 2.35; const c = G().ctx; c.globalAlpha = .5; c.strokeStyle = '#ff3a30'; c.beginPath(); c.moveTo(x - 30, y - 56); c.lineTo(x + (lean ? 190 : 120), y + 250); c.stroke(); c.globalAlpha = 1; } }

  N3.level(3, { reset, update, move, bullet, want, sees, innocent, back, mid, front, over, skin, scenes, shaded, sunny: (x, y) => x < px(446) && !shaded(x, y), coin, nogun: () => N3.DEF.sorel.empty(), get sun() { return sun; }, get awn() { return awn; }, get choice() { return choice; }, set fade(v) { fade = v; } });
}
