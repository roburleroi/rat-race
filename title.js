/* Écran d'accueil (image PixelLab, img/titre.png) : Vincent face au tunnel. La lueur du fond respire, l'eau goutte des câbles, des yeux orange s'ouvrent dans le noir. */
'use strict';
(() => {
  const el = document.getElementById('title'), cv = document.getElementById('art'), g = cv.getContext('2d');
  const img = new Image(); img.src = 'img/titre.png';
  const EYES = [[51, 140, 2, 7, 1], [237, 118, 4.5, 8, 1], [47, 34, 6.5, 9, 1], [240, 30, 9, 11, 1], [44, 98, 12, 13, 1]], GOUTTES = [[29, 27], [49, 62], [40, 82], [257, 30], [268, 25], [274, 74], [84, 68]];   // x, y, début, période, taille
  const rnd = i => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
  let t = 0, last = 0;
  function glow(x, y, r, rgb, a) {
    for (let i = 4; i > 0; i--) { g.fillStyle = `rgba(${rgb},${a / 4})`; g.beginPath(); g.arc(x, y, r * i / 4, 0, 7); g.fill(); }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (el.hidden || !img.complete || !img.naturalWidth) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt;
    g.drawImage(img, 0, 0);
    GOUTTES.forEach(([x, y], i) => {                     // une goutte se forme, tombe, éclabousse
      const per = 2.6 + rnd(i) * 3, u = (t + rnd(i + 9) * per) % per, sol = 158 + rnd(i + 20) * 26; g.fillStyle = '#bfe6ee';
      if (u < .5) { g.globalAlpha = u * 2; g.fillRect(x, y, 1, 2); } else { const h = y + (u - .5) ** 2 * 260; if (h < sol) { g.globalAlpha = .9; g.fillRect(x, Math.round(h), 1, 3); } else { const v = u - .5 - Math.sqrt((sol - y) / 260); if (v < .25) { g.globalAlpha = 1 - v * 4; g.fillRect(x - 1 - Math.round(v * 14), Math.round(sol - v * 10), 1, 1); g.fillRect(x + 1 + Math.round(v * 14), Math.round(sol - v * 10), 1, 1); } } }
    });
    g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    glow(142, 86, 62, '150,214,226', .1 + .05 * Math.sin(t * .9) + .02 * Math.sin(t * 11) * Math.sin(t * 2.7));
    for (const [x, y, at, per, s] of EYES) {
      const w = (t - at) % per;
      if (t < at || w > 1.9 || (w > .8 && w < .9)) continue;
      glow(x, y, 5 * s, '255,120,20', .35); g.fillStyle = '#ff9a2e'; g.fillRect(x - 3 * s, y, 2 * s, s); g.fillRect(x + s, y, 2 * s, s);
    }
    g.globalCompositeOperation = 'source-over';
  }
  requestAnimationFrame(frame);
})();
