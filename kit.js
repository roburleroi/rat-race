/* Boîte à dessin : recolorer un dessin de l'atlas, ou en fabriquer un à la volée (contour et lumière posés tout seuls).
   Un dessin de l'atlas qui porte le même nom passe toujours devant : les vrais sprites remplacent ceux-ci sans rien changer. */
'use strict';
const KIT = (() => {
  let G = null; const cut_ = {}, made = {}, recipes = {}, INK = [13, 11, 20];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  /* un dessin : { c: toile, ax, ay } */
  function cut(name) {
    if (cut_[name]) return cut_[name]; const f = ATLAS[name]; if (!f || !G.atlas.width) return null;
    const [sx, sy, w, h, ax, ay] = f, c = canvas(w, h); c.getContext('2d').drawImage(G.atlas, sx, sy, w, h, 0, 0, w, h); return cut_[name] = { c, ax, ay };
  }
  /* ce qu'on reconnaît dans une image : la peau, le vert de la Régie, le brun, le rouge, le bleu, le gris */
  const IS = {
    skin: (r, g, b) => r > 165 && r > g + 18 && g > b, green: (r, g, b) => g > r + 9 && g > b + 5, brown: (r, g, b) => r <= 165 && r > g + 8 && g > b + 4, red: (r, g, b) => r > g + 28 && b >= g - 6,
    blue: (r, g, b) => b > r + 9 && b > g + 4, gray: (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b) < 26, pink: (r, g, b) => r > g + 40 && r > 120, all: () => true,
  };
  /* rules : [[quoi, couleur, clarté], …] ; la première qui convient gagne ; le contour noir reste */
  function dye(name, key, rules) {
    const id = name + '|' + key; if (made[id]) return made[id]; const s = cut(name) || recipe(name); if (!s) return null;
    const c = canvas(s.c.width, s.c.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(s.c, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue; const r = d[i], v = d[i + 1], b = d[i + 2], l = (r * .3 + v * .55 + b * .15) / 255; if (l < .075) continue;
      for (const [what, col, k = 1.7] of rules) if (IS[what](r, v, b)) { const t = hex(col), m = Math.min(1.25, .22 + l * k); d[i] = Math.min(255, t[0] * m); d[i + 1] = Math.min(255, t[1] * m); d[i + 2] = Math.min(255, t[2] * m); break; }
    }
    g.putImageData(im, 0, 0); return made[id] = { c, ax: s.ax, ay: s.ay };
  }
  /* fabriquer : fn(p) pose des formes pleines ; bords nets, contour noir, liseré clair dessus, ombre dessous */
  function bake(w, h, ax, ay, fn) {
    const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
    const p = {
      g, E: (x, y, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); },
      P: (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); },
      L: (pts, wd, col) => { g.strokeStyle = col; g.lineWidth = wd; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); },
      B: (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), a, b); },
    };
    fn(p); const im = g.getImageData(0, 0, c.width, c.height), d = im.data, W = c.width, H = c.height, on = new Uint8Array(W * H);
    for (let i = 0; i < on.length; i++) { on[i] = d[i * 4 + 3] > 120 ? 1 : 0; if (on[i]) d[i * 4 + 3] = 255; else d[i * 4 + 3] = 0; }
    const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && on[y * W + x]; const out = new Uint8ClampedArray(d);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (!on[y * W + x]) { if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) { out[i] = INK[0]; out[i + 1] = INK[1]; out[i + 2] = INK[2]; out[i + 3] = 255; } continue; }
      let k = 1; if (!at(x, y - 1) || !at(x, y - 2)) k = 1.28; else if (!at(x, y + 1) || !at(x, y + 2) || !at(x, y + 3)) k = .66; else if (!at(x + 1, y) || !at(x + 2, y)) k = .82; if ((x * 7 + y * 13) % 11 === 0) k *= .93;
      for (let j = 0; j < 3; j++) out[i + j] = Math.min(255, d[i + j] * k);
    }
    im.data.set(out); g.putImageData(im, 0, 0); return { c, ax, ay };
  }
  const define = (name, w, h, ax, ay, fn) => { recipes[name] = [w, h, ax, ay, fn]; };
  const recipe = name => made[name] || (recipes[name] ? made[name] = bake(...recipes[name]) : null);
  const PLANCHE = { sac_p: 'n5_sac', decor_lune: 'decor_lune', decor_nuage: 'decor_nuage', decor_balcon: 'decor_balcon' };
  const get = name => cut(name) || (PLANCHE[name] && OBJ.toile(PLANCHE[name])) || recipe(name);
  const VIVANTS = { wet_a: 'wet_a', wet_a_1: 'wet_a', wet_b: 'wet_b', wet_b_1: 'wet_b', wet_c: 'wet_c', wet_c_1: 'wet_c', wet_d: 'wet_d', wet_d_1: 'wet_d', marchetti0: 'marchetti', antoine0: 'antoine', antoine1: 'antoine', donneur_p: 'donneur_p', castel0: 'castel', castel1: 'castel', awa_i0: 'awa_i', awa_i1: 'awa_i', seller0: 'seller' };
  const vivant = (n, x = 0) => { const v = VIVANTS[n]; if (!v || !ATLAS[v + '_v7'] || !G) return n; const k = (G.T * 5 + v.charCodeAt(v.length - 1) * 1.7 + (v === 'donneur_p' || v.startsWith('wet_') && LEVEL.n === 2 ? Math.floor(x / 60) * 3.3 : 0)) % 14; return v + '_v' + (k < 8 ? Math.floor(k) : 0); };      // un geste, puis un temps calme
  /* o : flip, rot, sx, sy, a (transparence), flash, dye: [clé, règles] */
  function blit(s, x, y, o = {}) {
    if (typeof s === 'string') s = vivant(s, x); if (typeof s === 'string') s = o.dye ? dye(s, o.dye[0], o.dye[1]) : get(s); if (!s) return false;
    const c = G.ctx, old = c.globalAlpha; let im = s.c;
    if (o.flash) { if (!s.w) { s.w = canvas(im.width, im.height); const g = s.w.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, im.width, im.height); } im = s.w; }
    c.save(); if (o.a != null) c.globalAlpha = old * o.a; c.translate(Math.round(x), Math.round(y)); c.scale((o.flip ? -1 : 1) * (o.sx ?? 1), o.sy ?? o.sx ?? 1); if (o.rot) c.rotate(o.rot); c.drawImage(im, -Math.round(s.ax), -Math.round(s.ay)); c.restore(); c.globalAlpha = old; return true;
  }
  return { bind: g => { G = g; }, cut, dye, bake, define, get, blit, vivant, has: n => !!(ATLAS[n] || recipes[n]), IS };
})();
