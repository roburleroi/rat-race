/* Les cinématiques d'ouverture : quelques plans avant chaque niveau, avec Vincent. Remplace contexte.js, même interface.
   BRIEF.play(niveau, onDone) ; BRIEF.press() = plan suivant (Entrée, clic) ; Échap ou le bouton PASSER saute tout ; BRIEF.ARRIVEE[niveau] = la légende du premier plan de jeu.
   Textes : histoire/la-morsure/cinematiques_ouverture.md. Cadres, durées, lumière : cinematiques/decoupage.md.
   Images : img/ouv/. Une image animée est une bande ; le nombre de poses vient de sa largeur, une image fixe marche donc aussi. */
'use strict';
const BRIEF = (() => {
  const W = 240, H = 160, TOP = 14, LOW = 134, FONT = 'Silkscreen, monospace', IMG = {};
  const load = (dir, names) => { for (const n of names.split(' ')) { const i = new Image(); i.src = `img/${dir}/${n}.png`; IMG[n] = i; } };
  load('ouv', 'n1_sol n1_bandage n1_cle n2_porte n2_comptoir n2_reflet n2_manege n3_sac n3_traces n3_ombre n3_masque n4_gant n4_statue n4_arche n4_seine n4_glace n5_paume n5_panneau n5_dos n5_vincent_dos vincent_neige botte pieds verre mains_verre garde_dos chaussures main_signe main_vincent main_veines carnet main_iris bottes_haut ciel colonne lanterne tour');
  load('intro', 'vincent_dos tunnel garde0');
  const sheet = new Image(); sheet.src = 'img/atlas.png';
  let box = null, g = null, cv = null, view = null, done = null, active = false, shots = [], n = 0, t = 0, last = 0, raf = 0, manual = false;

  /* ---------- outils ---------- */
  const ok = i => i && i.complete && i.naturalWidth, rnd = Math.round;
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(rnd(x), rnd(y), rnd(w), rnd(h)); };
  const seg = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a))), ease = k => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
  const alpha = (a, f) => { g.globalAlpha = a; f(); g.globalAlpha = 1; };
  const clip = (path, f) => { g.save(); g.beginPath(); path(); g.clip(); f(); g.restore(); };
  const poly = (...p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
  function draw(k, x, y, w, h) { const i = typeof k === 'string' ? IMG[k] : k; if (typeof k !== 'string' || ok(i)) g.drawImage(i, rnd(x), rnd(y), rnd(w || i.naturalWidth || i.width), rnd(h || i.naturalHeight || i.height)); }
  /* une pose d'une bande de poses de largeur w */
  function pose(k, f, w, x, y, scale = 1, flip) { const i = IMG[k]; if (!ok(i)) return; const c = Math.max(1, Math.floor(i.naturalWidth / w)), h = i.naturalHeight; g.save(); g.translate(rnd(x), rnd(y)); if (flip) { g.translate(rnd(w * scale), 0); g.scale(-1, 1); } g.drawImage(i, (Math.floor(f) % c) * w, 0, w, h, 0, 0, rnd(w * scale), rnd(h * scale)); g.restore(); }
  /* prolonge le haut d'une jambe ou d'une manche jusqu'au bord de l'image */
  function tall(k, f, w, x, y, flip) { const i = IMG[k]; if (!ok(i)) return; if (y > 0) { g.save(); g.translate(rnd(x), 0); if (flip) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(i, f * w, 2, w, 1, 0, 0, w, rnd(y) + 2); g.restore(); } pose(k, f, w, x, y, 1, flip); }
  /* image teintée, calculée une fois */
  const TINT = {};
  const MX = () => ok(IMG.main_vincent) && ok(IMG.main_veines) ? IMG.main_veines.naturalWidth - IMG.main_vincent.naturalWidth : 0;      // manche plus longue que le modèle : on cale sur la main
  function tint(k, rgb, a, f = 0, w = 0) { const id = `${k}|${rgb}|${a}|${f}`; if (TINT[id]) return TINT[id]; const i = IMG[k]; if (!ok(i)) return document.createElement('canvas'); w = w || i.naturalWidth; const c = document.createElement('canvas'); c.width = w; c.height = i.naturalHeight; const q = c.getContext('2d'); q.drawImage(i, f * w, 0, w, c.height, 0, 0, w, c.height); q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(${rgb},${a})`; q.fillRect(0, 0, w, c.height); return TINT[id] = c; }
  function glow(x, y, r, rgb, a) { g.globalCompositeOperation = 'lighter'; for (let i = 4; i > 0; i--) { g.fillStyle = `rgba(${rgb},${a / 4})`; g.beginPath(); g.arc(x, y, r * i / 4, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; }
  const shadow = (x, y, rx, a = .4) => alpha(a, () => { g.fillStyle = '#07060c'; g.beginPath(); g.ellipse(rnd(x), rnd(y), rx, rx * .22, 0, 0, 7); g.fill(); });
  const spr = (k, x, y, flip) => { if (!ATLAS[k]) return; const [sx, sy, w, h, ax, ay] = ATLAS[k]; g.save(); g.translate(rnd(x), rnd(y)); if (flip) g.scale(-1, 1); g.drawImage(sheet, sx, sy, w, h, -rnd(ax), -rnd(ay), w, h); g.restore(); };
  const hash = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  function text(s, x, y, color, size = 8) { g.font = `${size > 8 ? 700 : 400} ${size}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; x = Math.round(x - g.measureText(s).width / 2); g.fillStyle = color; g.fillText(s, x, y); }
  function snow(u, count, speed, size, a) { alpha(a, () => { for (let i = 0; i < count; i++) R((hash(i) * 260 + Math.sin(u + i) * 5 - u * speed * .3 + 520) % 260 - 10, (hash(i + 50) * 160 + u * speed * (.7 + hash(i + 9) * .6)) % 160, size, size, '#eef4ff'); }); }
  const grey = a => { g.globalCompositeOperation = 'saturation'; alpha(a, () => R(0, 0, W, H, '#808080')); g.globalCompositeOperation = 'source-over'; };

  /* ================= 1. LA PORTE ================= */
  function pieds(u) {                                                      // les siens s'écartent
    draw('n1_sol', 0, 0); const back = i => ease(seg(u, .35 + i * .3, .6 + i * .3)), hop = i => Math.sin(back(i) * Math.PI) * 3;
    [[52, 30, 0, 2], [150, 32, 1, 2], [14, 44, 2, 1], [186, 46, 0, 1], [-20, 58, 1, 0], [214, 60, 2, 0]].forEach(([x, y, f, i], j) => { const r = j % 2, X = x + (r ? 1 : -1) * back(i) * 9; shadow(X + 28, y + 82, 26); tall('pieds', f, 58, X, y - hop(i), r); });
    const w = seg(u, 0, 2.4) * 4, up = s => Math.max(0, Math.sin(w * Math.PI + s * Math.PI)) * 9, y = lerp(62, 34, ease(seg(u, 0, 2.4)));
    for (const s of [0, 1]) { shadow(97 + s * 46, y + 100, 22, .5); tall('botte', 0, 46, 74 + s * 46, y - up(s)); }
  }
  function bandage(u) {
    const f = u < 1.4 ? (u % .7 < .45 ? Math.floor(u * 11) % 4 : 0) : Math.min(7, 4 + Math.floor((u - 1.4) / .09)), j = u > 1.45 && u < 1.6 ? 1 : 0;
    pose('n1_bandage', f, W, -j, j);
    const d = seg(u, .5, 2.1), x = lerp(190, 172, d), y = lerp(16, 90, d * d); if (d > 0 && d < 1) { R(x, y, 2, 3, '#e4f2f4'); R(x, y + 3, 2, 1, '#8ab0bc'); }   // la sueur
  }
  function cle(u) {
    const x = u < 1.35 ? lerp(-12, 10, ease(seg(u, .1, .85))) : lerp(10, -14, ease(seg(u, 1.35, 1.8))), i = IMG.n1_cle; R(0, 0, W, H, '#120d14');
    if (ok(i)) g.drawImage(i, Math.round(x) - 15, -10, W + 30, H + 20);      // un peu agrandie : les manches touchent toujours le bord
    const k = seg(u, 1.7, 2.3); if (k > 0 && k < 1) { const sx = lerp(72, 206, k) + x, sy = lerp(88, 58, k), r = Math.sin(k * Math.PI) * 9; R(sx - r, sy, r * 2 + 1, 1, '#fff8e0'); R(sx, sy - r, 1, r * 2 + 1, '#fff8e0'); R(sx - 1, sy - 1, 3, 3, '#ffffff'); }
  }

  /* ================= 2. L'EAU ================= */
  function porte(u) {                                                      // la porte se referme derrière lui
    draw('n2_porte', 0, 0); const w = 66 * (1 - ease(seg(u, .25, 1.6))), b = Math.sin(u * 3) * .8, vy = 22 + b;
    if (w > 1) { g.fillStyle = 'rgba(236,226,190,.5)'; g.beginPath(); poly(120 - w * .28, 104, 120 + w * .28, 104, 120 + w * .95, H, 120 - w * .95, H); g.fill(); }
    draw(tint('vincent_dos', '6,8,16', .78), 65, vy);
    if (w > 1) clip(() => g.rect(rnd(122 - w / 2), 0, rnd(w), H), () => { draw('vincent_dos', 65, vy); g.globalCompositeOperation = 'lighter'; alpha(.25, () => draw(tint('vincent_dos', '255,240,200', 1), 65, vy)); g.globalCompositeOperation = 'source-over'; });
    for (let i = 0; i < 12; i++) { const x = 60 + hash(i) * 120 + Math.sin(u * 2 + i) * 4, y = Math.min(118 + hash(i + 7) * 14, 30 + hash(i + 3) * 60 + u * (26 + hash(i) * 20)), lit = Math.abs(x - 120) < w * .7; R(x, y, 2, 2, ['#c8483c', '#deb450', '#508ca0', '#d2ccbe'][i % 4]); if (!lit) alpha(.55, () => R(x, y, 2, 2, '#07080e')); }
    if (u > 1.9) glow(112, 40, 30, '255,206,90', .35 * seg(u, 1.9, 2));                                                 // sa frontale s'allume
  }
  function verres(u) {
    draw('n2_comptoir', 0, 0); clip(() => g.rect(0, 0, W, 98), () => { shadow(120, 96, 40); draw('garde_dos', 88, 20 + Math.sin(u * 2) * .6); });
    const LEFT = 6, come = ease(seg(u, .35, 1)), up = ease(seg(u, 1.25, 1.7)) * 40;
    for (let i = 0; i < 10; i++) { const x = 3 + i * 24, y = 86; if (i !== LEFT && come >= 1) continue; shadow(x + 9, y + 27, 9, .35); if (i === LEFT && u > 1.7) glow(x + 9, y + 12, 26, '120,200,230', .5 * seg(u, 1.7, 2.2)); draw('verre', x, y); }
    let j = 0; for (let i = 0; i < 10; i++) if (i !== LEFT) pose('mains_verre', j++, 30, -3 + i * 24, 80 + (1 - come) * 74 - up);
  }
  function reflet(u) {                                                     // sa main n'arrive pas à prendre le verre
    const beat = Math.max(0, 1 - Math.abs(u - 1.95) * 7), k = 1 + ease(seg(u, .3, 1.8)) * .1 + beat * .07; g.save(); g.translate(150, 78); g.scale(k, k); g.translate(-150, -78);
    draw('n2_reflet', 0, 0); const i = IMG.n2_reflet, a = seg(u, .9, 1.5) * (1 - seg(u, 2.5, 3.2)) * 3.2 + .4;
    if (ok(i)) for (let y = 48; y < 108; y++) { const o = rnd(Math.sin(y * .32 + u * 11) * a * seg(y, 48, 64)); if (o) g.drawImage(i, 140, y, 47, 1, 140 + o, y, 47, 1); }
    const near = u < 2.05 ? ease(seg(u, .2, 1.35)) : 1 - ease(seg(u, 2.05, 2.4)), x = lerp(-134, 1, near) + (near > .8 ? Math.floor(u * 18) % 2 : 0), y = 44; draw('main_vincent', x + MX(), y); alpha(.55, () => draw('main_veines', x, y)); g.restore();
    const v = g.createRadialGradient(150, 78, 60 - beat * 26, 150, 78, 150); v.addColorStop(0, 'rgba(6,8,14,0)'); v.addColorStop(1, `rgba(4,5,10,${.55 + beat * .4})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  function milo(u) {
    draw('n2_manege', 0, 0); const w = seg(u, .1, 1.1), st = w * 3, x = lerp(236, 104, w), hop = w < 1 ? Math.abs(Math.sin(st * Math.PI)) * 5 : 0, wig = u > 1.3 && u < 1.9 ? Math.floor(u * 9) % 2 : 0;
    clip(() => g.rect(0, 39, W, H), () => {
      shadow(x + 24, 126, 22); shadow(x + 66, 126, 22); pose('chaussures', wig, 96, x, 37 - hop);
      const c = ease(seg(u, 1.6, 2)); if (c > 0) pose('main_signe', u > 2.05 ? Math.floor(u * 5) % 2 : 0, 60, 48, lerp(-70, 20, c));
    });
    for (let i = 0; i < 9; i++) alpha(.5, () => R((hash(i) * 240 + u * 6) % 240, 46 + hash(i + 4) * 60 + Math.sin(u + i) * 3, 1, 1, '#d8c49a'));
    draw(tint('main_vincent', '8,8,16', .42), -28 + MX(), 84);                    // la sienne, par terre
  }

  /* ================= 3. LA LUMIÈRE ================= */
  function sac(u) {
    draw('n3_sac', 0, 0); const put = u < 1 ? ease(seg(u, .1, .9)) : 1, go = ease(seg(u, 1.15, 1.8)), cx = lerp(250, 184, put), f = u > 2.2 ? 1 : 0;
    alpha(.35, () => R(cx + 3, 40, 35, 44, '#1c2238')); draw('carnet', cx, 36);
    const hx = u < 1 ? cx + 18 : lerp(202, 150, go), hy = u < 1 ? 26 : lerp(26, 44, go); alpha(.3, () => draw(tint('main_iris', '20,26,44', 1, f, 100), hx + 4, hy + 5)); pose('main_iris', f, 100, hx, hy);
    alpha(.35, () => draw(tint('bottes_haut', '20,26,44', 1), 71, 105)); draw('bottes_haut', 68, 101);
  }
  function traces(u) { draw('n3_traces', 0, lerp(-120, -14, ease(seg(u, .3, 2.2)))); alpha(1 - seg(u, .35, .9), () => R(0, 0, W, H, '#ffffff')); snow(u, 14, 26, 1, .8); }
  function limite(u) {
    draw('n3_ombre', 0, 0); const x = u < 2.3 ? lerp(-110, 66, ease(seg(u, .2, 1.3))) : lerp(66, -60, ease(seg(u, 2.3, 2.45))), y = 30, burn = u < 1 ? 0 : Math.min(3, 1 + Math.floor((u - 1) / .4)), shake = burn > 1 && u < 2.9 ? Math.floor(u * 24) % 2 * 2 : 0;
    alpha(.35, () => draw(tint('main_vincent', '14,18,36', 1), x + 7 + MX(), y + 12)); draw(tint('main_vincent', '30,42,84', .42), x + shake + MX(), y); alpha(.7, () => draw('main_veines', x + shake, y));
    clip(() => poly(132 - 74 * .55, 0, W, 0, W, H, 132 + 86 * .55, H), () => { draw(tint('main_vincent', ['255,250,230', '226,90,66', '214,54,44', '196,30,34'][burn], [.12, .3, .45, .58][burn]), x + shake + MX(), y); if (burn) draw('main_veines', x + shake, y); if (burn > 1) draw('main_veines', x + shake, y + 1); });
    if (burn > 1) for (let i = 0; i < 7; i++) { const k = (u * .9 + i / 7) % 1; alpha((1 - k) * .55 * (1 - seg(u, 2.6, 3.2)), () => R(150 + i * 6 + Math.sin(k * 6 + i) * 4, 74 - k * 44, 3, 3, '#8a8a96')); }
  }
  function masque(u) {                                                     // le ciel, d'abord dans les verres
    R(0, 0, W, H, '#06050a'); const k = 1 + ease(seg(u, .8, 4)) * .15; g.save(); g.translate(120, 74); g.scale(k, k); g.translate(-120, -74 + (1 - ease(seg(u, 0, .4))) * 60); draw('n3_masque', 0, 0);
    const lit = seg(u, .55, 1.1), fog = Math.sin(seg(u, 1.5, 3.1) * Math.PI);
    for (const x of [88, 152]) clip(() => g.arc(x, 72, 21.5, 0, 7), () => {
      alpha(lit, () => { draw('ciel', x - 24 - 40 - u * 5, 48); draw('colonne', x - 22, 41); }); if (fog > .02) for (let y = 0; y < 44; y++) alpha(Math.max(0, fog * .85 - (44 - y) / 70), () => R(x - 22, 51 + y, 44, 1, '#dfe6ee'));
      g.strokeStyle = `rgba(20,26,40,${.5 * lit})`; g.lineWidth = 4; g.beginPath(); g.arc(x + 1, 73, 22, 5.6, 9.2); g.stroke(); R(x - 14, 58, 6, 2, '#ffffff'); R(x - 16, 61, 2, 5, '#ffffff');
    });
    g.restore();
  }

  /* ================= 4. LA TOUR ================= */
  function gant(u) { draw('n4_gant', 0, 0); const q = Math.min(4, Math.floor(u / .5)); alpha(q * .1, () => R(0, 0, W, H, '#c8d8f0')); for (let i = 0; i < q * 260; i++) { const s = 1 + Math.floor(hash(i + 31) * 3); R(hash(i) * W, hash(i + 500) * H, s + 1, s, i % 3 ? '#dfe9f8' : '#b9cbe6'); } snow(u, 26, 46, 2, 1); }
  function statue(u) {
    const y = lerp(0, -38, ease(seg(u, .3, 2))); R(0, 0, W, H, '#0e1226'); draw('n4_statue', 0, y); snow(u, 26, 20, 1, .6); draw('vincent_neige', 8, y + 86);      // du roi jusqu'à lui
    for (const a of [.25, .85, 1.65, 2.75]) { const k = seg(u, a, a + .9); if (k > 0 && k < 1) alpha((1 - k) * .6, () => { for (let i = 0; i < 5; i++) { const r = 2 + k * 5 * hash(i + 2); R(52 + k * 22 + i * 3 * k, y + 100 - k * 12 + (hash(i) - .5) * 10 * k, r, r, '#c8d6ee'); } }); }
    snow(u, 16, 40, 2, .9);
  }
  function arche(u) {
    draw('n4_arche', 0, 0); const a = Math.sin(u * 2.4) * .22, lx = 92 + Math.sin(a) * 46, ly = 14 + Math.cos(a) * 46; g.strokeStyle = '#1a1622'; g.lineWidth = 1; g.beginPath(); g.moveTo(92, 0); g.lineTo(lx, ly); g.stroke();
    glow(lx, ly + 14, 88 + Math.sin(u * 13) * 2, '255,170,80', .34); draw('lanterne', lx - 8, ly); glow(lx, ly + 14, 16, '255,220,140', .5);
    shadow(70 - a * 30, 124, 13); spr('awa_i' + Math.floor(u * 2) % 2, 70, 124); g.strokeStyle = '#a08a64'; g.beginPath(); g.moveTo(77, 104); g.quadraticCurveTo(94, 116, 111, 111); g.stroke(); snow(u, 8, 16, 1, .5);
  }
  function seine(u) {
    const y = lerp(-32, -14, ease(seg(u, .4, 4.2))), f1 = u > 1 && u < 1.22, f2 = u > 2.6 && u < 3.15, on = f1 || f2; draw('n4_seine', 0, y);
    if (on) clip(() => g.rect(0, 0, W, rnd(y) + 91), () => { if (f2) { glow(120, y + 14, 92, '200,40,40', .3); draw('tour', 92, y + 8); } glow(120, y + 9, f2 ? 22 : 12, '255,60,46', .8); R(119, y + 8, 3, 3, '#ffd0b8'); });
    if (on) { g.globalCompositeOperation = 'lighter'; alpha(f2 ? .28 : .14, () => { for (let i = 0; i < 9; i++) R(120 - 3 - i * 2, y + 128 + i * 7, 6 + i * 4, 2, '#ff3a2c'); }); g.globalCompositeOperation = 'source-over'; }
    snow(u, 22, 22, 1, .7); draw(tint('n5_vincent_dos', '8,10,24', .55, 0, 64), 26, 62); if (f2) alpha(.5, () => R(56, 71, 6, 1, '#ff6a50'));
  }
  function glace(u) {
    const hit = u > .55, j = hit && u < .68 ? 1 : 0; draw('n4_glace', 0, j); for (let i = 0; i < 4; i++) alpha(.3, () => { g.fillStyle = '#040a18'; g.beginPath(); g.ellipse(lerp(-60, 210, seg(u, 0, 2.4)) + i * 16, 92 + Math.sin(u * 2 + i) * 6, 46 - i * 9, 15 - i * 3, .1, 0, 7); g.fill(); });   // l'eau noire, dessous
    const y = lerp(-90, 18, ease(seg(u, .2, .55))); shadow(133, 118 + j, 12 + seg(u, .2, .55) * 14, .45);
    if (hit) { g.strokeStyle = '#f0f8ff'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { const a = i * .9 + .3, l = seg(u, .55, .95) * (22 + hash(i) * 34); g.beginPath(); g.moveTo(133 + Math.cos(a) * 14, 116 + Math.sin(a) * 6); g.lineTo(133 + Math.cos(a) * (14 + l * .6), 116 + Math.sin(a + .2) * (6 + l * .4)); g.lineTo(133 + Math.cos(a + .12) * (14 + l), 116 + Math.sin(a) * (6 + l * .6)); g.stroke(); } }
    tall('botte', 0, 46, 110, y + j); snow(u, 10, 40, 1, .7);
  }

  /* ================= 5. L'ANTIDOTE ================= */
  function paume(u) { const f = u < 1 ? 0 : Math.min(7, Math.floor((u - 1) / .1)), j = (u > .5 && u < .62) || (u > 1.9 && u < 2) ? 2 : 0; pose('n5_paume', f, W, 0, 0); if (j) pose('n5_paume', f, W, j, -j); }
  const SIGN = 'ÉCOLE MILITAIRE', GONE = { 4: .8, 9: 1.5, 13: 2.2 };
  function panneau(u) {
    draw('n5_panneau', 0, 0); alpha(.5, () => R(0, 0, W, H, '#070b20')); const cw = 12.6; [...SIGN].forEach((c, i) => { const a = GONE[i], k = a ? seg(u, a, a + .5) : 0; if (k >= 1 || (k > 0 && Math.floor(u * 16) % 3 === 0)) return; alpha(1 - Math.floor(k * 4) / 4, () => text(c, 121 + (i - 7) * cw, 73, '#f4f6f8', 16)); });
    const lx = 60 + seg(u, .2, 2.8) * 130; grey(seg(u, .8, 2.7) * .9); draw(tint('vincent_dos', '10,10,16', .5), 65, 92); glow(lx, 74, 58, '255,222,150', .2); glow(lx, 72, 30, '255,226,160', .2);
  }
  const ROWS = [[.26, [-1.2, -.5, .3, 1]], [.36, [-1.4, -.7, 0, .8, 1.4]], [.5, [-1.3, -.55, .25, 1.05]], [.72, [-1.25, -.4, .5, 1.3]], [1, [-1.15, 1.1]]];
  function crowd(u, rows, zoom) { rows.forEach(([k0, xs], r) => { const k = k0 * zoom * (1 - u * .025); xs.forEach((o, i) => { const f = Math.floor(u * 7 + r * 3 + i * 5) % 8, h = 96 * k, w = 64 * k; g.drawImage(tint('n5_dos', '10,12,20', Math.max(.2, .82 - k * .55).toFixed(2), f, 64), rnd(120 + o * 78 * k - w / 2), rnd(74 + 78 * k - h + 4), rnd(w), rnd(h)); }); }); }
  function dos(u) { draw('tunnel', 0, 0); glow(120, 68, 46, '190,206,230', .4); crowd(u, ROWS, 1); grey(.55); }
  function parmi(u) {
    draw('tunnel', 0, 0); glow(120, 66, 40, '190,206,230', .35); crowd(u, ROWS.slice(1, 4), 1.12); grey(.75);
    const q = u < 1 ? 0 : u < 2.5 ? Math.min(3, Math.floor((u - 1) / .4)) : 0, j = u > 2.5 && u < 2.65 ? 2 : 0; glow(120, 36, 44, '255,206,80', .34); pose('n5_vincent_dos', q, 64, 88 + j, 38 + Math.abs(Math.sin(u * 3.6)) * 1.5);
    g.save(); crowd(u + .4, [[1.18, [-1.02, 1.04]]], 1); g.restore(); glow(120, 47, 14, '255,214,100', .45);
  }

  /* ================= 9. l'essai de lumière ================= */
  function lampe() { R(0, 0, W, H, '#0a0912'); g.fillStyle = 'rgba(255,214,130,.35)'; g.beginPath(); poly(150, 22, 162, 22, 206, 122, 106, 122); g.fill(); R(142, 18, 28, 5, '#4a5a4a'); R(0, 122, W, 12, '#1c1826'); draw('garde0', 132, 42, 48, 80); alpha(.45, () => draw('vincent_dos', 14, 30)); }
  function noir(u) { R(0, 0, W, H, '#05040a'); for (const [x, y, a] of [[60, 44, .3], [118, 66, .7], [176, 40, 1], [92, 88, 1.3], [150, 96, 1.6]]) if (u > a && Math.floor(u * 4 + x) % 9) { glow(x, y, 10, '255,120,20', .4); R(x - 6, y, 4, 3, '#ff9a2e'); R(x + 4, y, 4, 3, '#ff9a2e'); } }

  const STORY = {
    1: [[2.6, pieds], [3.2, bandage, 'ON T’A MORDU.', 'IL TE RESTE 24 HEURES.'], [2.8, cle, 'GARDE-LA.', 'TU EN AURAS BESOIN.']],
    2: [[2.4, porte], [3.4, verres, 'UN MORDU À NATION.', 'BUVEZ DEVANT UN GARDE.'], [3.4, reflet, 'L’EAU TE FAIT PEUR.', 'C’EST LA MORSURE.'], [3.6, milo, 'PAR LÀ.', 'JE CONNAIS UN PASSAGE.']],
    3: [[3, sac, 'C’ÉTAIT POUR MA MÈRE.'], [2.2, traces], [3.4, limite, 'LA LUMIÈRE TE BRÛLE.', 'RESTE À L’OMBRE.'], [4, masque]],
    4: [[2.4, gant], [3.4, statue, 'LE FROID RALENTIT LE MAL.'], [3, arche, 'MA MÈRE A JUSQU’À MINUIT.'], [4.6, seine, 'L’ANTIDOTE EST LÀ-HAUT.'], [2, glace]],
    5: [[2.4, paume], [3.4, panneau], [3.2, dos, 'ILS VONT À OPÉRA.', 'COMME TOI.'], [3.6, parmi, 'C’EST TA DERNIÈRE NUIT.']],
    9: [[3.4, lampe, 'À LA LUMIÈRE, ILS TE VOIENT.', 'DANS L’OMBRE, NON.'], [3.4, noir, 'UNE BALLE ÉTEINT UNE LAMPE.', 'MAIS EUX AIMENT LE NOIR.']],
  };
  const ARRIVEE = { 1: 'ATTEINDRE OPÉRA.', 2: 'ATTEINDRE BASTILLE.', 3: 'RATTRAPER MILO.', 4: 'ATTEINDRE LA TOUR EIFFEL.', 5: 'OPÉR .' };

  /* ---------- déroulement ---------- */
  function render() {
    const [, f, a, b] = shots[n]; g.imageSmoothingEnabled = false; g.globalAlpha = 1; R(0, 0, W, H, '#000'); clip(() => g.rect(0, TOP, W, LOW - TOP), () => f(t));
    if (a && t > .2) text(a, 120, b ? 142 : 147, '#f4f1e6'); if (b && t > .9) text(b, 120, 152, '#ffd860');
    if (!n && t < .32) alpha(1 - Math.floor(t / .08) / 4, () => R(0, 0, W, H, '#000'));
  }
  function next() { if (n >= shots.length - 1) return finish(); n++; t = 0; }
  function press() { if (active && (n || t > .35)) next(); }
  function finish() { if (!active) return; active = false; manual = false; cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', keys, true); box.remove(); box = null; if (done) done(); }
  function keys(e) { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish(); } }
  /* plein écran net : l'image est agrandie d'un nombre entier, puis réduite en douceur à la taille de l'écran. Tous les pixels ont la même taille. */
  function size() { if (!box) return; const k = Math.min(box.clientWidth / W, box.clientHeight / H), m = Math.max(1, Math.ceil(k * (window.devicePixelRatio || 1) - .01)); view.width = W * m; view.height = H * m; view.style.width = W * k + 'px'; view.style.height = H * k + 'px'; show(); }
  function show() { const v = view.getContext('2d'); v.imageSmoothingEnabled = false; v.drawImage(cv, 0, 0, view.width, view.height); }
  function frame(now) { if (!active) return; raf = requestAnimationFrame(frame); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (manual || document.hidden) return; t += dt; if (t > shots[n][0]) next(); if (active) { render(); show(); } }
  function play(level, onDone) {
    if (active) return; if (!STORY[level]) return onDone();
    shots = STORY[level]; n = 0; t = 0; last = 0; done = onDone; active = true;
    box = document.createElement('div'); box.id = 'brief'; cv = document.createElement('canvas'); cv.width = W; cv.height = H; view = document.createElement('canvas'); view.style.imageRendering = 'auto'; view.setAttribute('role', 'img'); view.setAttribute('aria-label', shots.map(s => [s[2], s[3]].filter(Boolean).join(' ')).filter(Boolean).join(' '));
    const b = document.createElement('button'); b.textContent = 'PASSER (ÉCHAP)'; b.style.padding = '0 14px'; b.addEventListener('click', e => { e.stopPropagation(); finish(); });
    box.append(view, b); document.body.appendChild(box); g = cv.getContext('2d'); box.addEventListener('click', press); size(); addEventListener('resize', size); addEventListener('keydown', keys, true); raf = requestAnimationFrame(frame);
  }
  return { play, press, ARRIVEE, get active() { return active; }, get n() { return n; }, get count() { return shots.length; }, seek(i, u) { manual = true; n = i; t = u; render(); show(); } };
})();
