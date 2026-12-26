/* Décors du métro, dessinés une fois dans des tampons puis répétés. */
'use strict';
const BG = (() => {
  const WALL_H = 232;            // hauteur du mur au-dessus du sol
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };

  function tunnel() {
    const [c, g] = mk(384, WALL_H);
    R(g, 0, 0, 384, WALL_H, '#17141f');
    for (let y = 40, row = 0; y < WALL_H; y += 14, row++)
      for (let x = -(row % 2) * 14; x < 384; x += 28) {
        const k = rnd();
        const col = k < .12 ? '#2a2434' : k < .55 ? '#232030' : '#201d2b';
        R(g, x + 1, y + 1, 26, 12, col); R(g, x + 1, y + 1, 26, 1, '#332d40'); R(g, x + 1, y + 12, 26, 1, '#15121c');
        if (rnd() < .07) R(g, x + 4 + rnd() * 14, y + 3, 3 + rnd() * 6, 2, '#3b3148');
      }
    for (const x of [0, 128, 256]) {          // nervures de la voûte
      R(g, x, 0, 18, WALL_H, '#2b2638'); R(g, x + 2, 0, 3, WALL_H, '#3d354b'); R(g, x + 15, 0, 3, WALL_H, '#141119');
      for (let y = 12; y < WALL_H; y += 24) { R(g, x + 7, y, 4, 4, '#4a4158'); R(g, x + 8, y + 1, 2, 2, '#1a1622'); }
    }
    for (const [y, col] of [[62, '#4a3a34'], [70, '#2f4448'], [83, '#3a3540']]) {   // tuyaux et câbles
      R(g, 0, y, 384, 5, col); R(g, 0, y, 384, 1, '#ffffff22'); R(g, 0, y + 5, 384, 2, '#00000066');
      for (let x = 40; x < 384; x += 96) R(g, x, y - 2, 6, 9, '#211d2a');
    }
    g.strokeStyle = '#0c0a11'; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 100 + i * 7); for (let x = 0; x <= 384; x += 96) g.quadraticCurveTo(x - 48, 118 + i * 9, x, 100 + i * 7); g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = rnd() * 384, y = 120 + rnd() * 100; R(g, x, y, 1 + rnd() * 2, 8 + rnd() * 22, '#10252255'); }
    R(g, 0, WALL_H - 26, 384, 26, '#0e0c1388');
    return c;
  }

  function station(tint) {
    const [c, g] = mk(512, WALL_H);
    R(g, 0, 0, 512, WALL_H, '#1a1620');
    for (let y = 44, row = 0; y < WALL_H - 34; y += 9, row++)     // carreaux biseautés du métro
      for (let x = -(row % 2) * 9; x < 512; x += 18) {
        const k = rnd();
        const lum = k < .03 ? 0 : k < .2 ? 1 : 2;
        const base = [['#1a1620', '#1a1620', '#1a1620'], tint[1], tint[0]][lum];
        R(g, x + 1, y + 1, 16, 7, base[1]); R(g, x + 1, y + 1, 16, 1, base[0]); R(g, x + 1, y + 7, 16, 1, base[2]);
      }
    const sh = g.createLinearGradient(0, 44, 0, WALL_H);
    sh.addColorStop(0, 'rgba(10,8,18,.82)'); sh.addColorStop(.35, 'rgba(10,8,18,.28)'); sh.addColorStop(1, 'rgba(10,8,18,.55)');
    g.fillStyle = sh; g.fillRect(0, 44, 512, WALL_H - 44);
    R(g, 0, 40, 512, 6, '#3f3142'); R(g, 0, 40, 512, 1, '#6a5466'); R(g, 0, 46, 512, 2, '#0c0a11');
    for (let y = 0; y < 40; y += 10) R(g, 0, y + 9, 512, 1, '#262031');
    R(g, 0, WALL_H - 34, 512, 34, '#241d28'); R(g, 0, WALL_H - 34, 512, 2, '#4c3d4e');
    for (let i = 0; i < 9; i++) {             // fissures
      let x = rnd() * 512, y = 60 + rnd() * 120;
      for (let j = 0; j < 22; j++) { R(g, x, y, 1, 2, '#0c0a11cc'); x += rnd() < .5 ? -1 : 1; y += 1.6; }
    }
    return c;
  }

  function poster(kind) {
    const [c, g] = mk(70, 92);
    R(g, 0, 0, 70, 92, '#2a2230'); R(g, 3, 3, 64, 86, ['#b9a57c', '#7c2f34', '#27505a'][kind]);
    g.textAlign = 'center';
    const txt = (s, y, size, col) => { g.font = size + 'px Silkscreen, monospace'; g.fillStyle = col; g.fillText(s, 35, y); };
    if (kind === 0) {                       // affiche de la Régie
      R(g, 3, 3, 64, 86, '#e8e6de'); R(g, 3, 3, 64, 7, '#35633f'); R(g, 3, 82, 64, 7, '#35633f');
      g.fillStyle = '#35633f'; g.beginPath(); g.arc(35, 38, 14, 0, 7); g.fill(); for (let i = 0; i < 8; i++) R(g, 32 + Math.cos(i * .785) * 15, 35 + Math.sin(i * .785) * 15, 6, 6, '#35633f');
      g.fillStyle = '#e8e6de'; g.beginPath(); g.arc(35, 38, 6, 0, 7); g.fill(); txt('LA RÉGIE', 66, 8, '#23304a'); txt('BUVEZ.', 77, 11, '#23304a');
    } else if (kind === 1) {
      R(g, 3, 3, 64, 86, '#d8c23a'); txt('MORDUS', 18, 8, '#1a1620'); g.fillStyle = '#c98a62'; g.beginPath(); g.arc(35, 38, 8, 0, 7); g.fill(); R(g, 27, 46, 16, 22, '#625f68'); g.strokeStyle = '#c0262c'; g.lineWidth = 5; g.beginPath(); g.moveTo(14, 26); g.lineTo(56, 70); g.stroke(); txt('NE PAS', 78, 8, '#1a1620'); txt('TOUCHER', 86, 8, '#1a1620');
    } else {
      txt('LA MER', 18, 11, '#f0e2c0'); txt('EN 3 H', 30, 8, '#e0b040');
      g.fillStyle = '#e08a40'; g.beginPath(); g.arc(35, 52, 11, 0, 7); g.fill();
      for (let y = 56; y < 82; y += 6) { R(g, 6, y, 58, 4, '#4f93a0'); R(g, 6, y + 4, 58, 2, '#1c3a44'); }
    }
    for (let i = 0; i < 90; i++) R(g, 3 + rnd() * 62, 3 + rnd() * 84, 1 + rnd() * 3, 1 + rnd() * 2, '#1a162066');
    g.clearRect(56, 3, 11, 9); R(g, 56, 3, 11, 2, '#e8dcc0');
    return c;
  }

  function sign(name) {
    const w = Math.max(130, name.length * 12 + 34);
    const [c, g] = mk(w, 34);
    const peinte = OBJ.nine('plaque', 0, 0, w, 34, [9, 8], { ctx: g }); if (!peinte) { R(g, 0, 0, w, 34, '#b8b4a8'); R(g, 2, 2, w - 4, 30, '#16307a'); R(g, 4, 4, w - 8, 26, '#1c3d96'); R(g, 4, 4, w - 8, 2, '#4a6cc4'); }
    g.font = '16px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#f4f1e6'; g.fillText(name, w / 2, 18);
    if (!peinte) for (let i = 0; i < 18; i++) R(g, rnd() * w, rnd() * 34, 2, 2, '#3a2418aa');
    return c;
  }

  function floorStation() {
    const [c, g] = mk(256, 72);
    R(g, 0, 0, 256, 72, '#2b2630');
    R(g, 0, 0, 256, 3, '#c9bd94'); R(g, 0, 3, 256, 2, '#6e6450');
    for (let x = 0; x < 256; x += 8) R(g, x, 0, 1, 3, '#6e6450');
    for (let y = 6, row = 0; y < 72; y += 11, row++)
      for (let x = -(row % 2) * 16; x < 256; x += 32) { R(g, x + 1, y, 30, 10, rnd() < .5 ? '#332d3a' : '#2f2935'); R(g, x + 1, y, 30, 1, '#413a4a'); }
    for (let i = 0; i < 80; i++) R(g, rnd() * 256, 5 + rnd() * 66, 1 + rnd() * 3, 1, '#16121a');
    const sh = g.createLinearGradient(0, 8, 0, 72); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.75)');
    g.fillStyle = sh; g.fillRect(0, 8, 256, 64);
    return c;
  }
  function floorTunnel() {
    const [c, g] = mk(256, 72);
    R(g, 0, 0, 256, 72, '#17131a');
    for (let i = 0; i < 700; i++) { const y = rnd() * 72; R(g, rnd() * 256, y, 2 + rnd() * 4, 2, ['#2c2630', '#3a3238', '#231e27', '#41383a'][(rnd() * 4) | 0]); }
    for (let x = 6; x < 256; x += 32) { R(g, x, 6, 16, 16, '#3c2a1e'); R(g, x, 6, 16, 2, '#5a4030'); }
    R(g, 0, 1, 256, 4, '#8a8894'); R(g, 0, 1, 256, 1, '#c9c7d2'); R(g, 0, 5, 256, 2, '#3a3844');
    R(g, 0, 22, 256, 3, '#5c5a66'); R(g, 0, 25, 256, 2, '#2a2832');
    const sh = g.createLinearGradient(0, 16, 0, 72); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.8)');
    g.fillStyle = sh; g.fillRect(0, 16, 256, 56);
    return c;
  }

  function glow(r, color) {
    const [c, g] = mk(r * 2, r * 2);
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, `rgba(${color},.55)`); gr.addColorStop(.4, `rgba(${color},.2)`); gr.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
    return c;
  }

  let T = null;
  function build() {
    seed = 7;
    T = {
      tunnel: tunnel(),
      st: [
        station([['#e9e2cc', '#c9c2ae', '#8d877c'], ['#cfc7ae', '#aaa28f', '#736d62']]),
        station([['#cfe6da', '#a6c4b8', '#6f8880'], ['#b4ccc0', '#8fa89e', '#5c706a']]),
        station([['#ecd9b4', '#c9b48e', '#8c7a5c'], ['#d2bd96', '#ad9874', '#74654b']]),
      ],
      posters: [poster(0), poster(1), poster(2)],
      signs: {}, floorS: floorStation(), floorT: floorTunnel(),
      warm: glow(90, '255,190,100'), cold: glow(70, '140,190,255'), green: glow(46, '120,255,120'), fire: glow(110, '255,150,60'), red: glow(40, '255,70,50'),
    };
    return T;
  }
  return { build, sign, WALL_H, get T() { return T; } };
})();
