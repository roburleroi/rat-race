/* Intro façon console portable : allumage, logo, plans filmés, écran titre.
   INTRO.play(onDone) affiche l'intro par-dessus le jeu et appelle onDone quand le joueur appuie sur Start.
   INTRO.press() = clic / Entrée / Start de manette : allume, puis passe au titre, puis lance la suite.
   Images : img/intro/*.png (build_intro.py et intro_images.py). Sons : synthétisés ici via SND.scene(). */
'use strict';
const INTRO = (() => {
  const STUDIO = 'ROBUR';                    // nom provisoire du studio
  const W = 240, H = 160, FONT = 'Silkscreen, monospace';
  const NAMES = ['terrasse', 'attables', 'table', 'prefet', 'quai_depart', 'vincent_dos', 'vincent_marche0', 'vincent_marche1',
    'm_ciel', 'm_bombe', 'm_toi', 'm_zoe', 'm_signal', 'm_zoo', 'm_singes', 'm_note', 'm_horloge', 'm_plaque', 'm_antidote', 'tunnel', 'm_gens', 'm_bouche', 'm_portique', 'm_foule', 'm_freres', 'm_escalier', 'm_refuge', 'm_dehors', 'm_grille', 'm_bombes', 'm_coupe', 'm_voix', 'm_porte', 'm_garcon', 'm_flacon',
    'm_voiture', 'm_table', 'm_enfants', 'm_cuillere', 'm_lampion', 'm_vis', 'm_une_vis', 'm_zoe_dos', 'm_bras', 'm_rouge', 'm_infirmerie', 'm_main_flacon', 'm_main_sang', 'm_lampe', 'm_ombre', 'm_mon_bras',
    'm_place', 'm_cheffe', 'm_fusil', 'm_mur', 'm_verre', 'm_veste', 'm_flacon_vide', 'm_main_g', 'm_main_d', 'm_habitants'];
  const IMG = {};
  for (const n of NAMES) { const i = new Image(); i.src = `img/intro/${n}.png`; IMG[n] = i; }

  let box = null, cv = null, view = null, g = null, done = null, active = false;
  let phase = 'off', t = 0, last = 0, raf = 0, sfx = null, manual = false, titleAt = 0;
  const fired = new Set();

  /* ---------- outils de dessin ---------- */
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const draw = (n, x, y, w, h) => { const i = IMG[n]; if (!i.complete || !i.naturalWidth) return; w == null ? g.drawImage(i, Math.round(x), Math.round(y)) : g.drawImage(i, Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const seg = (u, a, b) => clamp((u - a) / (b - a));
  const veil = (c, a) => { if (a <= 0) return; g.globalAlpha = Math.round(clamp(a) * 8) / 8; R(0, 0, W, H, c); g.globalAlpha = 1; };   // fondu en 8 paliers, comme sur la console
  function glow(x, y, r, rgb, a) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 4; i > 0; i--) { g.fillStyle = `rgba(${rgb},${a / 4})`; g.beginPath(); g.arc(Math.round(x), Math.round(y), r * i / 4, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }
  function text(s, x, y, size, color, shadow = '#0d0b14') {
    g.font = `${size >= 16 ? 700 : 400} ${size}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; x = Math.round(x - g.measureText(s).width / 2);   // jamais de demi-pixel : le texte reste net
    if (shadow) { g.fillStyle = shadow; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 2]]) g.fillText(s, x + dx, y + dy); }
    g.fillStyle = color; g.fillText(s, x, y);
  }
  /* bruit pseudo-aléatoire stable : les particules ne sautent pas d'une image à l'autre */
  const rnd = i => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
  const shake = (u, at, dur, amp) => u > at && u < at + dur ? Math.round(Math.sin(u * 90) * amp * (1 - (u - at) / dur)) : 0;

  /* ---------- sons ---------- */
  const tone = (type, f0, f1, dur, vol, at = 0) => sfx && sfx.tone(type, f0, f1, dur, vol, at);
  const noise = (dur, vol, freq, type, at = 0, f1) => sfx && sfx.noise(dur, vol, freq, type, at, f1);
  const once = (id, u, at, fn) => { if (u >= at && !fired.has(id)) { fired.add(id); if (u < at + .4) fn(); } };
  const thump = (at = 0, v = .7) => { tone('sine', 120, 36, .22, v, at); noise(.08, .18, 500, 'lowpass', at); };
  const roar = () => { tone('sawtooth', 95, 42, 1, .5); tone('sawtooth', 102, 46, 1, .4); noise(.9, .35, 600, 'lowpass', 0, 120); };

  /* ---------- les plans : [durée, dessin(u secondes depuis le début du plan)] ----------
     Storyboard de « La Morsure » validé par Robur le 24/12/2026 (histoire/la-morsure/storyboard_intro.png).
     Rien des sections 12 et 13 de la fiche n'est montré. */
  function logo(u) {
    R(0, 0, W, H, '#08070c');
    const at = k => [-8 + 204 * k, 130 - 104 * Math.sin(k * Math.PI * .62)];
    const k = ease(u / 1.3);
    once('fl', u, .05, () => noise(1.2, .3, 500, 'bandpass', 0, 6000));
    for (let i = 0; i < 46; i++) {
      const j = k - i * .012; if (j < 0) break;
      const [x, y] = at(j), fade = 1 - i / 46;
      if (u < 1.3 || rnd(i) > seg(u, 1.3, 2.2)) R(x, y + seg(u, 1.3, 2.4) * 30 * rnd(i + 5), fade > .7 ? 2 : 1, fade > .7 ? 2 : 1, `rgb(${80 + 175 * fade | 0},${20 + 130 * fade * fade | 0},40)`);
      if (i % 3 === 0) R(x + rnd(i) * 12 - 6, y + rnd(i + 9) * 18 + seg(u, .3, 3) * 26, 1, 1, '#ffaa46');
    }
    const [x, y] = at(k);
    if (u < 2.4) { glow(x, y, 26 + 6 * Math.sin(u * 30), '255,80,50', .7 * (1 - seg(u, 1.6, 2.4))); R(x - 1, y - 1, 3, 3, '#fff0c8'); }
    once('ch', u, 1.3, () => { tone('square', 784, 784, .14, .12); tone('square', 1175, 1175, .5, .12, .13); tone('triangle', 392, 392, .6, .25, .13); });
    if (u > 1.3) {
      glow(120, 100, 70, '255,120,60', .25 * (1 - seg(u, 1.3, 2.4)));
      text(STUDIO, 120, 98, 32, '#f4f1e6');
      if (u > 1.7) text('S T U D I O', 120, 122, 8, '#ffd860');
    }
    veil('#fff', u > 1.3 && u < 1.45 ? .5 : 0);
    veil('#000', seg(u, 2.7, 3.2));
  }

  /* une pose d'une bande de poses de largeur w ; une image fixe marche aussi */
  const pose = (n, f, w, x, y, k = 1, kh = k) => { const i = IMG[n]; if (i.complete && i.naturalWidth) g.drawImage(i, (f % Math.max(1, Math.floor(i.naturalWidth / w))) * w, 0, w, i.naturalHeight, Math.round(x), Math.round(y), Math.round(w * k), Math.round(i.naturalHeight * kh)); };
  const clip = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); };
  /* la légende : une ou deux lignes sur une bande noire */
  function say(u, at, a, b) { const h = b ? 25 : 15; R(0, H - h, W, h, '#000'); if (u < at) return; text(a, 120, H - h + 8, 8, '#f4f1e6', null); if (b && u > at + .7) text(b, 120, H - 7, 8, '#f4f1e6', null); }
  const clang = (v = 1) => { for (const [f, a] of [[523, .2], [1187, .15], [1873, .1], [2741, .07]]) tone('sine', f, f * .995, 1.1, a * v); noise(.05, .4 * v, 4000, 'highpass'); };
  const siren = () => { tone('sawtooth', 210, 560, 1, .1); tone('sawtooth', 213, 566, 1, .07); tone('sawtooth', 560, 540, 6, .12, 1); tone('sawtooth', 566, 545, 6, .08, 1); };
  const forks = (u, n, v = .05) => { for (let i = 0; i < n; i++) once('fo' + i, u, .15 + i * .29, () => tone('sine', 2600 + rnd(i) * 1500, 2500 + rnd(i) * 1400, .09, v)); };
  const steps = (u, n, gap, v) => { for (let i = 0; i < n; i++) once('st' + i, u, .1 + i * gap, () => noise(.07, v, 320, 'lowpass')); };

  /* 2. Paris, midi : un jour comme un autre */
  function midi(u) {
    draw('terrasse', 0, 0); const at = IMG.attables;
    if (at.complete) for (let i = 0; i < 6; i++) { const x = [4, 62, 84, 142, 164, 214][i], y = 98 + (i % 4 < 2 ? 4 : 0), nod = Math.floor(u * 2.2 + rnd(i) * 5) % 3 === 0 ? 1 : 0; g.drawImage(at, i * 34, 0, 34, 30, x, y + nod, 34, 30); g.drawImage(at, i * 34, 30, 34, 18, x, y + 30, 34, 18); }
    draw('table', 35, 126); draw('table', 115, 124); draw('table', 192, 125);
    const px = u < 1.45 ? 0 : (u - 1.45) * 95;                                // les pigeons partent les premiers
    for (let i = 0; i < 4; i++) { const x = 74 + i * 27 + px * (1 + rnd(i) * .5), y = 142 - (i % 2) * 4 - px * (.75 + rnd(i + 4) * .6), up = Math.floor(u * 16 + i) % 2; R(x - 3, y - 2, 6, 3, '#6a7080'); R(x + 2, y - 4, 3, 3, '#4c6a72'); if (px) R(x - 3, up ? y - 6 : y, 5, 4, '#a4aab8'); }
    once('am', u, 0, () => noise(2.2, .1, 420, 'lowpass')); forks(u, 6); once('pg', u, 1.45, () => { for (let i = 0; i < 7; i++) noise(.05, .16, 900, 'bandpass', i * .07); });
    say(u, .25, 'PARIS. MIDI.'); veil('#000', 1 - seg(u, 0, .3));
  }
  /* 3. ils lèvent la tête, l'un après l'autre */
  const FALL = [[-6, -20, 74, 58, 4, .1], [40, -20, 120, 46, 5, .3], [104, -20, 150, 20, 3, .55], [150, -14, 226, 72, 4, 0], [-20, 20, 30, 84, 3, .45]];
  function ciel(u) {
    draw('m_ciel', 0, 0);
    for (const [x0, y0, x1, y1, w, at] of FALL) {
      const e = seg(u, at, at + 2.1); if (e <= 0) continue; const m = Math.ceil(e * 60);
      for (let i = 0; i < m; i++) { const k = i / 60, r = w * (1.25 - k) * (1 + (e - k) * .5), c = 206 + 49 * k | 0; g.fillStyle = `rgb(${c},${Math.min(255, c + 12)},${Math.min(255, c + 20)})`; g.fillRect(Math.round(x0 + (x1 - x0) * k - r + Math.sin(i + w) * .8), Math.round(y0 + (y1 - y0) * k - r), Math.round(r * 2), Math.round(r * 2)); }
      const x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e, a = Math.atan2(y1 - y0, x1 - x0); glow(x, y, w * 4, '255,180,80', .8); const bo = IMG.m_bombe; if (bo.complete && bo.naturalWidth) { const L = w * 7.5, h = L * bo.naturalHeight / bo.naturalWidth; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a - .62); g.drawImage(bo, -L / 2, -h / 2, L, h); g.restore(); continue; } R(x - w * .6, y - w * .6, w * 1.3, w * 1.3, '#ffaa3c'); g.fillStyle = '#28262f'; g.beginPath(); g.moveTo(x + Math.cos(a) * w * 2.8, y + Math.sin(a) * w * 2.8); g.lineTo(x - Math.sin(a) * w * .8, y + Math.cos(a) * w * .8); g.lineTo(x + Math.sin(a) * w * .8, y - Math.cos(a) * w * .8); g.fill();
    }
    [[-6, 1.05], [32, .84], [72, 1.15], [120, .92], [156, 1.1], [200, .96]].forEach(([x, k], i) => pose('m_gens', i + (u > .35 + rnd(i + 2) * .8 ? 6 : 0), 44, x, 164 - 54 * k, k));
    once('si', u, 0, siren);
  }
  /* 4. tout le monde descend : lui, dix ans, et son frère */
  function metro(u) {
    draw('m_bouche', 0, 0); glow(120, 60, 130 + Math.sin(u * 9) * 5, '255,120,50', .14);
    for (let i = 0; i < 12; i++) { const k = (u * .3 + i / 12) % 1, s = .72 - k * .34, x = 120 + (rnd(i) - .5) * (110 - k * 50), y = 128 - k * 6; g.globalAlpha = 1; pose('m_foule', i % 7, 34, x - 17 * s, y - 74 * s + Math.abs(Math.sin(u * 7 + i)) * 1.5 + k * 22, s); g.globalAlpha = Math.min(.92, k * 1.1); clip(x - 17 * s, 100, 34 * s, 60, () => 0); }
    g.globalAlpha = 1; const gr = g.createLinearGradient(0, 100, 0, 134); gr.addColorStop(0, 'rgba(12,10,16,0)'); gr.addColorStop(1, 'rgba(12,10,16,.92)'); g.fillStyle = gr; g.beginPath(); g.moveTo(74, 105); g.lineTo(166, 105); g.lineTo(184, 134); g.lineTo(56, 134); g.fill();
    for (let i = 0; i < 3; i++) R(56 - i * 4 + 3, 134 + i * 8, 128 + i * 8 - 6, 3, ['#4a4146', '#5a4f54', '#685a5c'][i]);
    draw('m_portique', 0, 0);
    [[-14, 78, 1], [22, 70, .9], [206, 76, 1], [172, 68, .9]].forEach(([x, y, k], i) => { const s = i < 2 ? 1 : -1, w = (u * 13 + i * 5) % 40; pose('m_foule', (i * 2 + 1) % 7, 34, x + s * w * .5, y + 10 + Math.abs(Math.sin(u * 6 + i * 2)) * 2, 1.05 * k); });
    const e = ease(seg(u, 0, 3)), k = 1.15 - e * .25; draw('m_freres', 120 - 30 * k, 166 - e * 16 - 80 * k + Math.abs(Math.sin(u * 5.5)) * 2, 60 * k, 80 * k);
    steps(u, 11, .26, .16); say(u, .5, 'TU AVAIS DIX ANS.'); veil('#000', seg(u, 2.8, 3));
  }
  /* 5. on ferme la grille sur ceux qui arrivent ; dehors, tout devient blanc */
  function grille(u) {
    draw('m_escalier', 0, 0); const shut = ease(seg(u, .15, .85)), white = ease(seg(u, 1.15, 2));
    clip(76, 8, 88, 62, () => { [84, 102, 124, 142].forEach((x, i) => pose('m_dehors', i, 26, x - 3 + Math.sin(u * 11 + i * 2) * 1.2, 14 + (1 - seg(u, 0, .7)) * 6)); draw('m_grille', 30 + shut * 46, 7); draw('m_grille', 164 - shut * 44, 7); g.globalAlpha = white; R(76, 8, 88, 62, '#fffef4'); g.globalAlpha = 1; });
    if (white) { glow(120, 40, 150 * white, '255,248,220', .8 * white); g.globalAlpha = white * .5; g.fillStyle = '#fff6dc'; g.beginPath(); g.moveTo(76, 70); g.lineTo(164, 70); g.lineTo(236, 160); g.lineTo(4, 160); g.fill(); g.globalAlpha = 1; }
    draw('m_refuge', 0, 0); once('gr', u, .8, () => { clang(.7); noise(.3, .6, 900, 'lowpass'); }); steps(u, 3, .22, .16);
    veil('#fff', seg(u, 1.75, 2)); if (u > 1.2 && !fired.has('mute')) { fired.add('mute'); if (sfx) { sfx.stop(); sfx = SND.scene(); } }          // la sirène s'arrête net
  }
  /* 6. les bombes : le silence, puis le grondement */
  function bombes(u) {
    const f = Math.min(7, Math.floor(seg(u, .25, 2.3) * 7.99)), sh = shake(u, .7, 2.2, 3); pose('m_bombes', f, W, 0, 0); if (sh) pose('m_bombes', f, W, sh, 0);
    const r = seg(u, .6, 2.6); if (r > 0 && r < 1) { g.strokeStyle = '#ffe2aa'; g.lineWidth = 2; g.globalAlpha = 1 - r; g.beginPath(); g.ellipse(122, 116, r * 190, r * 26, 0, Math.PI, 7 * .9); g.stroke(); g.globalAlpha = 1; }
    for (let i = 0; i < 40; i++) { const k = (u * .35 + rnd(i)) % 1; R(rnd(i + 60) * W + Math.sin(u * 2 + i) * 6 + sh, 140 - k * 130, 1 + i % 2, 1 + i % 2, i % 3 ? '#ffb45a' : '#fff0c0'); }
    once('b1', u, .7, () => { thump(0, .8); noise(2.2, .5, 420, 'lowpass', 0, 60); tone('sine', 48, 26, 2, .6); }); once('b2', u, 1.3, () => thump(0, .5));
    say(u, 1, 'LES BOMBES SONT TOMBÉES.'); veil('#fff', 1 - seg(u, .1, .55)); veil('#000', seg(u, 2.75, 3));
  }
  /* 7. la caméra descend, de la neige jusqu'au quai éclairé */
  function dessous(u) {
    const y = -110 * ease(seg(u, .7, 2.7)); draw('m_coupe', 0, y);
    clip(0, 0, W, Math.max(0, 152 + y), () => { for (let i = 0; i < 60; i++) R((rnd(i) * 250 + Math.sin(u + i) * 6 + 5) % W, (rnd(i + 80) * 170 + u * (16 + rnd(i) * 18)) % 170 + y * .9, 1 + (i % 5 === 0), 1 + (i % 5 === 0), '#f0f4fa'); });
    for (const [x, ly, j] of [[70, 196, 0], [120, 184, 1], [170, 196, 2]]) glow(x, ly + y, 24, '255,214,130', .22 + .05 * Math.sin(u * 8 + j * 2));
    once('wi', u, 0, () => noise(1.8, .1, 700, 'bandpass', 0, 300)); for (let i = 0; i < 2; i++) once('go' + i, u, 2 + i * .8, () => tone('sine', 900 + i * 60, 1500, .06, .12));
    if (u > 1.7) say(u, 1.9, 'VINGT ET UN ANS PLUS TARD.', 'ON VIT DANS LE MÉTRO.'); veil('#000', (1 - seg(u, 0, .4)) + seg(u, 3.75, 4));
  }
  /* 8. la Voix */
  function voix(u) {
    const j = u > .3 && u < 2.7 ? Math.floor(u * 20) % 2 : 0; draw('m_voix', 0, 0);
    if (u > .3) { glow(120, 102, 14, '255,70,40', .7); R(116, 100, 8, 3, '#ff5a40'); g.strokeStyle = '#ecd696'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { const r = 44 + ((u * 22 + i * 12) % 48); g.globalAlpha = Math.max(0, 1 - (r - 44) / 48); for (const a of [0, Math.PI]) { g.beginPath(); g.arc(120, 64, r, a - .5, a + .5); g.stroke(); } } g.globalAlpha = 1; if (j) { g.globalAlpha = .3; R(104, 50, 32, 28, '#5a6064'); g.globalAlpha = 1; } }
    once('v1', u, .3, () => { noise(.12, .2, 3800, 'bandpass'); for (let i = 0; i < 9; i++) tone('triangle', 392 - (i % 3) * 30, 380 - (i % 4) * 22, .16, .1, .15 + i * .24); });
    say(u, .3, '« MORDUS, MARCHEZ JUSQU’À OPÉRA.', 'L’ANTIDOTE VOUS ATTEND. »'); veil('#000', 1 - seg(u, 0, .2));
  }
  /* 9. la règle : un garçon mordu s'en va, Vincent tient la porte */
  function regle(u) {
    draw('m_porte', 0, 0); const k = 1 - ease(seg(u, .2, 2.6)) * .62, a = 1 - seg(u, 1.7, 2.7), x = 142 - 20 * k, y = 112 + 21 * k - 80 * k;
    clip(95, 43, 89, 90, () => { glow(150, y + 42 * k, 50 * k + 6, '255,190,90', .42 * a + .06); g.globalAlpha = a; pose('m_garcon', Math.floor(u * 4) % 2, 40, x, y, k); g.globalAlpha = 1; const fx = x + 33 * k, fy = y + 34 * k; R(fx, fy, 2, 3 + Math.floor(u * 9) % 2, a > .1 ? '#ffe2a0' : '#ff9a2e'); });
    draw('vincent_dos', 2, 30 + Math.sin(u * 2) * .5); steps(u, 6, .42, .12); once('cr', u, 2, () => { tone('sine', 70, 48, .9, .6); tone('square', 196, 185, .5, .08, .1); });
    say(u, .5, 'CEUX QUI SORTENT', 'NE REVIENNENT PAS.'); veil('#000', 1 - seg(u, 0, .2));
  }
  /* 10. le dernier flacon */
  function flacon(u) {
    const z = 1 + u * .06; g.save(); g.translate(137, 82); g.scale(z, z); g.translate(-137, -82); draw('m_flacon', 0, 0); g.restore();
    glow(137, 86, 40 + Math.sin(u * 3) * 4, '255,226,130', .2); if (Math.floor(u * 13) % 11 === 0) veil('#0a0e18', .25);
    for (let i = 0; i < 9; i++) { const k = (u * .3 + rnd(i)) % 1; g.globalAlpha = (1 - k) * .3; R(50 + rnd(i + 3) * 150 + u * 8, 40 + k * 90, 12, 2, '#d6e8ee'); } g.globalAlpha = 1;
    once('nf', u, .15, () => tone('sine', 880, 880, .8, .12)); say(u, .3, 'L’ANTIDOTE. IL EN RESTE UN.');
  }
  /* 11. la soupe, 13. les yeux */
  const KIDX = [-1, 45, 93, 141, 189], FACE = [[24, 44, 2], [48, 58, 2], [52, 36, 1], [100, 40, 2], [124, 50, 4], [108, 62, 1], [132, 34, 1], [180, 46, 2], [200, 60, 2], [208, 38, 1], [192, 34, 1]];
  function lampions(u) { for (const [x, i] of [[82, 0], [160, 1]]) { const a = Math.sin(u * 1.6 + i) * 2; R(x + a * .5, 0, 1, 10, '#0d0b14'); draw('m_lampion', x - 8 + a, 9); glow(x + a, 18, 20, '255,170,90', .3); } }
  function soupe(u) {
    draw('m_voiture', 0, 0); lampions(u); KIDX.forEach((x, i) => pose('m_enfants', i, 46, x, 66 + (i % 2) * 3 + (Math.floor(u * 2.4 + rnd(i) * 4) % 2)));
    draw('m_table', 0, 0); [40, 88, 186].forEach((x, i) => draw('m_cuillere', x - 6, 100 + Math.sin(u * 5 + i * 2) * 5));
    for (let i = 0; i < 9; i++) { const k = (u * .7 + rnd(i)) % 1; g.globalAlpha = (1 - k) * .5; R([22, 116, 164][i % 3] + Math.sin(k * 6 + i) * 3, 122 - k * 20, 2, 2, '#ece2d2'); } g.globalAlpha = 1;
    forks(u, 7, .06); say(u, .3, 'UN SOIR, À LA SOUPE.'); veil('#000', 1 - seg(u, 0, .2));
  }
  function yeux(u) {
    draw('m_voiture', 0, 0); FACE.forEach(([x, y, r], i) => { const at = .25 + (i === 4 ? 1.35 : i * .1), o = seg(u, at, at + .12); if (o <= 0 || (u > at + .8 && u < at + .88)) return; const h = Math.max(1, (r * 2 + 1) * o); for (const s of [0, r * 4 + 1]) { glow(x + s, y, r * 4, '255,130,30', .4 * o); R(x + s - r, y - h / 2, r * 2 + 1, h, '#ff9222'); if (r > 1) R(x + s, y - h / 2 + 1, 1, h - 2, '#0d0b14'); } });
    KIDX.forEach((x, i) => pose('m_enfants', i + (u > .3 + i * .12 ? 5 : 0), 46, x + (u > 1.6 ? Math.floor(u * 16 + i) % 2 : 0), 66 + (i % 2) * 3)); draw('m_table', 0, 0); g.globalAlpha = .28; R(0, 0, W, H, '#06050c'); g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) once('ey' + i, u, .25 + i * .18, () => tone('triangle', 92 - i * 4, 88 - i * 4, .5, .2)); once('pr', u, 1.6, () => { tone('sawtooth', 55, 50, .8, .3); tone('sine', 41, 39, 1, .6); }); say(u, .5, 'LES SINGES SONT LÀ.', 'NE MONTRE PAS LES DENTS.');
  }
  /* 12. quatre vis, posées une par une */
  function vis(u) {
    draw('m_vis', 0, 0); for (let i = 0; i < 4; i++) { const at = .15 + i * .3, k = seg(u, at - .1, at); if (k > 0) draw('m_une_vis', 35 + i * 24, 117 - (1 - k) * 16); once('vs' + i, u, at, () => tone('sine', 1650 + i * 90, 1640 + i * 90, .4, .1)); }
    const o = seg(u, 1.4, 1.5); if (o && !(u > 1.75 && u < 1.82)) { glow(121, 62, 16, '255,130,30', .4); for (const x of [115, 127]) { R(x - 2, 60, 5, 5 * o, '#ff8c1e'); R(x, 60, 1, 5 * o, '#0d0b14'); } }
    say(u, .4, 'QUELQU’UN DÉVISSE LA GRILLE.');
  }
  /* 14. le Préfet et Zoé, 15. le bras */
  function prefet(u) {
    R(0, 0, W, H, '#120a10'); glow(120, 60, 110, '170,46,34', .5); const k = 1 + .1 * ease(seg(u, 0, 1.1)) + .75 * Math.pow(seg(u, 1.2, 2), 2), sh = shake(u, 1.2, .8, 4);
    draw('prefet', 120 - 66 * k + sh, 46 - 68 * k, 132 * k, 136 * k); draw('m_zoe_dos', 85 + Math.floor(u * 18) % 2, 108); once('rr', u, 1.15, () => { roar(); tone('square', 620, 240, .5, .1); }); say(u, .3, 'LEUR CHEF SAUTE SUR ZOÉ.'); veil('#000', 1 - seg(u, 0, .12));
  }
  function bras(u) {
    if (u > 1.8) { draw('m_rouge', 0, 0); say(u, 0, 'TU METS TON BRAS DEVANT.'); veil('#000', seg(u, 2.3, 2.5)); return; }
    const k = 1.3 - .24 * ease(seg(u, 0, .15)), sh = shake(u, .1, .9, 6); g.save(); g.translate(120 + sh, 100); g.scale(k, k); g.translate(-120, -100); draw('m_bras', 0, 0);
    [[88, 118, 24], [94, 116, 13], [148, 112, 28], [154, 112, 15]].forEach(([x, y, l], i) => R(x, y, 3, l * seg(u, .15 + i * .1, 1.1), '#aa141a')); g.restore(); veil('#fff', u < .07 ? 1 : 0);
    once('gr', u, .02, () => { clang(.5); noise(.3, .6, 900, 'lowpass'); }); once('th', u, .3, () => thump(0, .6)); say(u, .3, 'TU METS TON BRAS DEVANT.');
  }
  /* 16. un flacon, deux mordus : il cache sa main */
  function deux(u) {
    draw('m_infirmerie', 0, 0); const e = ease(seg(u, .1, 1.1)), hide = ease(seg(u, 1.9, 2.5)); draw('m_main_sang', 184 + hide * 34, 46 - hide * 6);
    for (let i = 0; i < 3; i++) { const k = (u * 1.1 + i / 3) % 1; if (hide < .5) R(214 + i * 4, 132 + k * k * 28, 2, 3, '#b4161a'); } draw('m_main_flacon', -60 + e * 60, Math.sin(u * 2.4)); glow(62 - 60 + e * 60, 70, 34, '255,226,130', .22);
    once('fl', u, .2, () => tone('sine', 587, 587, .5, .14)); for (let i = 0; i < 3; i++) once('go' + i, u, .5 + i * .75, () => tone('sine', 900 + i * 60, 1500, .06, .12)); say(u, .4, 'UN ANTIDOTE, DEUX MORDUS.', 'TU LE DONNES À ZOÉ.'); veil('#000', 1 - seg(u, 0, .25));
  }
  /* 17. moi aussi : la lampe s'allume, les autres reculent */
  function lampe(u) {
    const on = u > .35; draw('m_lampe', 0, 0); if (!on) { R(0, 0, W, H, '#08060c'); return; } const b = ease(seg(u, .8, 1.3)); [-4, 26, 56, 166, 196, 226].forEach((x, i) => pose('m_ombre', i, 34, x - 6 + (i < 3 ? -1 : 1) * b * 9, 52 + (i % 2) * 5 - b * 4));
    draw('m_mon_bras', 0, (1 - ease(seg(u, .35, .7))) * 26); if (u > .7) [[104, 111, 24], [120, 109, 16], [128, 104, 28]].forEach(([x, y, l], i) => R(x, y, 2, l * seg(u, .7 + i * .15, 2.2), '#b0181c')); glow(120, 16, 40, '255,240,200', .3);
    once('sw', u, .35, () => { tone('square', 1200, 1200, .06, .1); noise(.05, .2, 3000, 'highpass'); }); once('bk', u, .85, () => { for (let i = 0; i < 5; i++) noise(.07, .16, 320, 'lowpass', i * .06); }); say(u, .7, 'PUIS TU L’AVOUES :', '« MOI AUSSI. »');
  }
  /* 18. le choix : elle lève le fusil */
  function choix(u) {
    draw('m_place', 0, 0); const up = ease(seg(u, .2, .6)), z = 1 + .05 * u; g.save(); g.translate(120, 70); g.scale(z, z); g.translate(-120, -70); draw('m_cheffe', 50, 2); draw('m_fusil', Math.sin(u * 9) * .8, (1 - up) * 90); g.restore();
    const k = seg(u, 1.3, 2.4); if (k > 0) R(111, 52 + k * 12, 1, 3, '#b0d6e8');                                      // une larme, une seule
    once('ck', u, .55, () => { tone('square', 900, 700, .05, .12); noise(.12, .2, 3000, 'bandpass'); }); once('lo', u, 1, () => tone('sine', 311, 294, .7, .16)); say(u, .6, '« LA BALLE OU LA PORTE. »'); veil('#000', 1 - seg(u, 0, .15));
  }
  /* 19. le verre */
  function verre(u) {
    draw('m_mur', 0, 0); const e = 1 - ease(seg(u, 0, .7)), up = ease(seg(u, 1.7, 2.8)) * 14, sh = u > .7 ? Math.round(Math.sin(u * 21) * .7) : 0; g.save(); g.translate(132, 80); const z = 1 + ease(seg(u, 1.7, 2.9)) * .25; g.scale(z, z); g.translate(-132, -80); draw('m_verre', e * 90 + sh, -up + e * 30);
    const w = 132 + e * 90, y = 50 - up + e * 30; g.globalAlpha = .7; R(w - 18 + Math.sin(u * 5) * 5, y, 16, 1, '#e6f4f6'); R(w + 4 + Math.sin(u * 4 + 2) * 5, y + 2, 12, 1, '#e6f4f6'); g.globalAlpha = 1; g.restore();
    once('v1', u, .3, () => tone('triangle', 196, 175, .2, .14)); once('go', u, .75, () => tone('sine', 900, 1500, .06, .12)); say(u, .4, '« BOIS TANT QUE TU PEUX. »', 'BIENTÔT, L’EAU TE FERA PEUR.'); veil('#000', (1 - seg(u, 0, .2)) + seg(u, 2.8, 3));
  }
  /* 20. Zoé lui passe le flacon vide autour du cou */
  function zoe(u) {
    draw('m_veste', 0, 0); const let_ = ease(seg(u, .9, 1.7)), a = u < .9 ? 0 : Math.sin((u - .9) * 6) * .16 * Math.exp(-(u - .9) * .9); g.strokeStyle = '#d6c496'; g.lineWidth = 2; g.save(); g.translate(120, -10); g.rotate(a); g.beginPath(); g.moveTo(-28, 4); g.lineTo(-4, 58); g.moveTo(28, 4); g.lineTo(4, 58); g.stroke(); draw('m_flacon_vide', -20, 54); g.restore();
    draw('m_main_g', -let_ * 46, let_ * 34); draw('m_main_d', let_ * 46, let_ * 34);
    once('nf', u, .9, () => { tone('sine', 587, 587, .5, .14); tone('sine', 880, 880, .8, .12, .22); }); once('v2', u, .4, () => tone('triangle', 392, 415, .14, .14)); say(u, .4, '« TU SIFFLES EN RENTRANT ? »'); veil('#000', (1 - seg(u, 0, .2)) + seg(u, 2.8, 3));
  }

  /* les six plans ajoutés pour qu'on comprenne du premier coup (25/12) */
  const plan = (n, u, d, k = .05) => { const z = 1 + k * ease(u / d); g.save(); g.translate(120, 70); g.scale(z, z); g.translate(-120, -70); draw(n, 0, 0); g.restore(); };
  const noir = (u, d) => veil('#000', (1 - seg(u, 0, .2)) + seg(u, d - .2, d));
  function toi(u) { plan('m_toi', u, 3); say(u, .3, 'TOI, C’EST VINCENT.', 'TU GARDES LA PORTE.'); noir(u, 3); }
  function niece(u) { plan('m_zoe', u, 3); say(u, .3, 'ZOÉ, TA NIÈCE.', 'C’EST TOI QUI L’ÉLÈVES.'); noir(u, 3); }
  function signal(u) {
    plan('m_signal', u, 3, .03); [[94, 40], [110, 28], [128, 20], [148, 24]].forEach(([x, y], i) => { const a = seg(u, .4 + i * .35, .55 + i * .35); if (a > 0) { g.globalAlpha = a; draw('m_note', x, y - a * 6 + Math.sin(u * 5 + i) * 1.5, 12, 16); g.globalAlpha = 1; } });
    say(u, .3, 'QUAND TU RENTRES, TU SIFFLES.', 'ELLE RECONNAÎT L’AIR.'); noir(u, 3);
  }
  function cousins(u) {
    draw('m_zoo', 0, 0); [[-50, 0, 1], [-118, 2, .9], [-190, 4, 1.1]].forEach(([x, f, k]) => pose('m_singes', Math.floor(u * 9) + f, 64, x + u * 62 * k, 136 - 56 * k, k));
    say(u, .4, 'LES SINGES DU ZOO RÔDENT.', 'LEUR MORSURE TUE.'); once('cz', u, 1, roar); noir(u, 3.5);
  }
  function regleDeux(u) {
    const e = ease(seg(u, 0, .5)), a = ease(seg(u, .9, 1.4)); R(0, 0, W, H, '#08070c');
    clip(0, 0, 119, H, () => { draw('m_mur', -(1 - e) * 120, 0); draw('m_fusil', -60 - (1 - e) * 120, 6 + Math.sin(u * 2)); });
    if (a) clip(121, 0, 119, H, () => draw('m_porte', 60 + (1 - a) * 120, -32));      // le panneau peint sort du cadre : la légende le dit
    R(119, 0, 2, H, '#f4f1e6'); once('r1', u, .1, () => thump(0, .5)); once('r2', u, .9, () => clang(.4));
    say(u, .3, 'UN MORDU A DEUX CHOIX :', 'LA BALLE, OU LA PORTE.'); noir(u, 3.5);
  }
  function but(u) {
    plan('tunnel', u, 3.5, .12); draw('m_plaque', 120 - 34, 22); text('OPÉRA', 120, 35, 8, '#f4f1e6', null);
    draw('vincent_dos', 24, 24 + Math.sin(u * 2) * .5, 90, 120);
    glow(178, 82, 26 + Math.sin(u * 4) * 3, '255,226,130', .35); const an = IMG.m_antidote, ah = 52; if (an.complete && an.naturalHeight) draw('m_antidote', 178 - an.naturalWidth * ah / an.naturalHeight / 2, 56, an.naturalWidth * ah / an.naturalHeight, ah);
    draw('m_horloge', 204, 6, 30, 30); const q = seg(u, 1.6, 3.2) * 1.4 - Math.PI / 2; g.strokeStyle = '#1a141c'; g.lineWidth = 2; g.beginPath(); g.moveTo(219, 21); g.lineTo(219 + Math.cos(q) * 9, 21 + Math.sin(q) * 9); g.stroke();
    say(u, .3, 'VA CHERCHER L’ANTIDOTE.', 'TU AS 24 HEURES.'); once('bt', u, 1, () => thump(0, .6)); noir(u, 3.5);
  }

  /* l'année du titre en chiffres dessinés un à un : le 4 gras de la police se lisait comme une tache */
  const CH = { 2: ['11111', '00001', '11111', '10000', '11111'], 0: ['11111', '10001', '10001', '10001', '11111'], 4: ['10010', '10010', '11111', '00010', '00010'], 8: ['11111', '10001', '11111', '10001', '11111'] };
  function an(x, y, c) {
    const d = [...'2048'], p = 3, w = d.length * 6 * p - p, x0 = Math.round(x - w / 2), y0 = Math.round(y - 7);
    const pose4 = (dx, dy, col) => { g.fillStyle = col; d.forEach((ch, i) => CH[ch].forEach((l, r) => [...l].forEach((b, k) => { if (b === '1') g.fillRect(x0 + i * 6 * p + k * p + dx, y0 + r * p + dy, p, p); }))); };
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 2]]) pose4(dx, dy, '#0d0b14'); pose4(0, 0, c);
  }

  /* 21. le titre : le quai s'écarte devant lui */
  const VP = [66, 62], far = (x, y, k) => [VP[0] + (x - VP[0]) * k, VP[1] + (y - VP[1]) * k];
  function titre(u) {
    draw('quai_depart', 0, 0); for (let i = 0; i < 3; i++) glow([104, 84, 75][i], [9, 35, 47][i], [22, 13, 8][i], '255,200,110', .35 + .05 * Math.sin(u * 9 + i * 2));
    [.2, .27, .36, .48, .64, .84].forEach((k, r) => [0, 1].forEach(s => { const e = ease(seg(u, .3 + (5 - r) * .16, 1 + (5 - r) * .16)), xw = s ? 172 + e * 44 : 84 - e * 40, [x, y] = far(xw, 150, k); pose('m_habitants', (r * 2 + s) % 6, 34, x - 17 * k, y - 77 * k - Math.sin(e * Math.PI) * 2, k * 1.02); }));
    const w = u < 2.2; draw(w ? 'vincent_marche' + Math.floor(u * 4) % 2 : 'vincent_dos', 82, 60 + (w ? (1 - ease(u / 2.2)) * 22 : Math.sin(u * 1.8) * .5), 66, 88);
    for (let i = 0; i < 11; i++) { g.globalAlpha = .7 * (1 - i / 11); R(0, i ? 46 + i * 3 : 0, W, i ? 3 : 49, '#06050c'); } g.globalAlpha = 1;   // le noir se fond vers le quai
    const k = seg(u, .1, .55), y = -20 + 40 * (k < .8 ? ease(k / .8) * 1.12 : 1.12 - .12 * (k - .8) / .2);   // le titre tombe et rebondit
    text('RAT RACE', 122, y - 1, 24, '#7c2f34', null); text('RAT RACE', 120, y - 3, 24, '#ffd860');   // titre choisi par Robur le 26/12
    an(122, y + 23, '#7c2f34'); an(120, y + 21, '#ffd860');
    if (u > .8) { const l = 60 * ease(seg(u, .8, 1.1)); R(120 - l, 52, l * 2, 1, '#96191f'); } if (u > 1.05) text('LA MORSURE', 120, 61, 8, '#f4f1e6');
    once('tt', u, .45, () => thump(0, .8)); once('t2', u, 1.05, () => clang(.4)); if (u > 1.6 && Math.floor(u * 1.8) % 3 < 2) text('APPUIE SUR START', 120, 151, 8, '#f4f1e6'); veil('#fff', .6 * (1 - seg(u, .42, .6)) * (u > .42 ? 1 : 0));
  }

  const SHOTS = [[3.2, logo], [2, midi], [2.4, ciel], [3, metro], [2, grille], [3, bombes], [4, dessous], [3, toi], [3, niece], [3, signal], [3.5, cousins], [3.5, regleDeux], [3, regle], [2.5, flacon], [2.5, soupe], [2.5, vis], [2.6, yeux], [2.5, prefet], [2.5, bras], [3.5, deux], [3, lampe], [2.8, choix], [3, verre], [3.5, voix], [3.5, but], [3, zoe]];
  const LENGTH = SHOTS.reduce((a, s) => a + s[0], 0);

  function boot(u) {
    R(0, 0, W, H, '#08070c');
    const p = .5 + .5 * Math.sin(u * 3);
    glow(120, 66, 18 + p * 10, '255,90,60', .5); R(117, 63, 6, 6, '#ff5a3c');
    text('CLIQUE OU APPUIE SUR ENTRÉE', 120, 110, 8, Math.floor(u * 1.6) % 4 === 3 ? '#8a8698' : '#f4f1e6');
  }

  /* ---------- déroulé ---------- */
  function render() {
    g.imageSmoothingEnabled = false;
    if (phase === 'off') boot(t);
    else if (phase === 'play') {
      let u = t;
      for (const [d, f] of SHOTS) { if (u < d) return f(u); u -= d; }
      toTitle(); titre(0);
    } else titre(t - titleAt);
  }
  function toTitle() {
    if (phase === 'title') return;
    phase = 'title'; titleAt = t; fired.clear();
    if (sfx) sfx.stop();
    sfx = SND.scene();
    SND.music('title');                        // le thème d'accueil démarre sur le titre
  }
  function press() {
    if (!active) return;
    if (phase === 'off') {
      SND.music(null); SND.init(); sfx = SND.scene();
      tone('square', 180, 180, .03, .25); tone('square', 1200, 1200, .12, .1, .05);
      phase = 'play'; t = -.35; fired.clear();   // un court noir après le clic
    } else if (phase === 'play') { if (t > 1.2) toTitle(); }
    else if (t - titleAt > .6) finish();
  }
  function finish() {
    active = false; cancelAnimationFrame(raf);
    if (sfx) { sfx.tone('square', 880, 880, .08, .14); sfx.tone('square', 1320, 1320, .16, .14, .08); const s = sfx; setTimeout(() => s.stop(), 500); sfx = null; }
    box.remove(); box = null;
    if (done) done();
  }
  /* plein écran net : l'image est agrandie d'un nombre entier, puis réduite en douceur à la taille de l'écran. Tous les pixels ont la même taille. */
  function size() {
    if (!box) return;
    const k = Math.min(box.clientWidth / W, box.clientHeight / H), n = Math.max(1, Math.ceil(k * (window.devicePixelRatio || 1) - .01));
    view.width = W * n; view.height = H * n; view.style.width = W * k + 'px'; view.style.height = H * k + 'px'; show();
  }
  function show() { const v = view.getContext('2d'); v.imageSmoothingEnabled = false; v.drawImage(cv, 0, 0, view.width, view.height); }
  function frame(now) {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (manual || document.hidden) return;
    t += dt; render(); if (active) show();
  }
  function play(onDone) {
    done = onDone; active = true; phase = 'off'; t = 0; last = 0; fired.clear();
    box = document.createElement('div'); box.id = 'intro';
    box.style.cssText = 'position:fixed;inset:0;z-index:5;background:#000;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:none';
    cv = document.createElement('canvas'); cv.width = W; cv.height = H; view = document.createElement('canvas'); view.style.imageRendering = 'auto';
    view.setAttribute('aria-label', 'Introduction de Rat Race 2048 : La Morsure. Entrée ou clic pour passer.');
    g = cv.getContext('2d'); box.appendChild(view); document.body.appendChild(box);
    box.addEventListener('click', press);      // « click » : le seul geste qui débloque le son partout, iPhone compris
    size(); addEventListener('resize', size);
    raf = requestAnimationFrame(frame);
  }
  return {
    play, press,
    get active() { return active; }, get phase() { return phase; }, get t() { return t; }, LENGTH,
    /* pour les essais : affiche l'instant s de l'intro, sans le temps réel */
    seek(s) { manual = true; fired.clear(); if (s < LENGTH) { phase = 'play'; t = s; } else { phase = 'title'; titleAt = LENGTH; t = s; } render(); show(); },
  };
})();
