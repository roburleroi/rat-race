/* Banque de sons de Sous Paris : tout est fabriqué par calcul, rien n'est enregistré ni extrait.
   Grain « 16 bits » : synthèse FM, échantillons courts à 32 kHz, niveaux de quantification réduits.
   Aucun navigateur requis : le même fichier tourne dans Node pour être vérifié (verifier.js). */
'use strict';
const SONS = (() => {
  const SR = 32000, TAU = Math.PI * 2;
  let seed = 1;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const bi = () => rand() * 2 - 1;

  /* ---------- outils ---------- */
  const buf = d => new Float32Array(Math.ceil(d * SR));
  const fn = v => typeof v === 'function' ? v : () => v;
  const sweep = (a, b, d) => t => a * Math.pow(b / a, Math.min(1, t / d));
  const dec = (d, att = .002) => t => t < att ? t / att : Math.exp(-6 * (t - att) / Math.max(.001, d - att));
  const hold = (d, att = .02, rel = .05) => t => t < att ? t / att : t > d - rel ? Math.max(0, (d - t) / rel) : 1;
  const WAVE = {
    sine: p => Math.sin(p * TAU), square: p => (p % 1) < .5 ? 1 : -1, pulse: p => (p % 1) < .25 ? 1 : -1,
    saw: p => 2 * (p % 1) - 1, tri: p => 1 - 4 * Math.abs((p % 1) - .5),
  };
  function osc(out, at, d, freq, env, vol = 1, type = 'sine') {
    const f = fn(freq), e = fn(env), w = WAVE[type], i0 = Math.round(at * SR), n = Math.round(d * SR);
    let p = 0;
    for (let i = 0; i < n && i0 + i < out.length; i++) { const t = i / SR; p += f(t) / SR; if (i0 + i >= 0) out[i0 + i] += w(p) * e(t) * vol; }
    return out;
  }
  /* FM à deux opérateurs, façon Mega Drive : ratio du modulateur, indice qui évolue */
  function fm(out, at, d, freq, ratio, index, env, vol = 1) {
    const f = fn(freq), ix = fn(index), e = fn(env), i0 = Math.round(at * SR), n = Math.round(d * SR);
    let c = 0, m = 0;
    for (let i = 0; i < n && i0 + i < out.length; i++) {
      const t = i / SR, hz = f(t); c += hz / SR; m += hz * ratio / SR;
      if (i0 + i >= 0) out[i0 + i] += Math.sin(c * TAU + ix(t) * Math.sin(m * TAU)) * e(t) * vol;
    }
    return out;
  }
  /* filtre à deux pôles dont la fréquence peut glisser */
  function filter(x, type, freq, q = .8) {
    const f = fn(freq), y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    for (let i = 0; i < x.length; i++) {
      if (i % 32 === 0) {
        const w = TAU * Math.max(20, Math.min(SR * .45, f(i / SR))) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
        if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
        else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
        else { b0 = al; b1 = 0; b2 = -al; }
        b0 /= a0; b1 /= a0; b2 /= a0; a1 = -2 * c / a0; a2 = (1 - al) / a0;
      }
      const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  }
  function noise(out, at, d, env, vol = 1, type = 'lp', freq = 8000, q = .8) {
    const n = buf(d), e = fn(env);
    for (let i = 0; i < n.length; i++) n[i] = bi();
    const y = filter(n, type, freq, q);
    for (let i = 0; i < y.length; i++) y[i] *= e(i / SR);
    return mix(out, y, at, vol);
  }
  function mix(out, x, at = 0, vol = 1) {
    const i0 = Math.round(at * SR);
    for (let i = 0; i < x.length && i0 + i < out.length; i++) if (i0 + i >= 0) out[i0 + i] += x[i] * vol;
    return out;
  }
  const drive = (x, k) => { for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k); return x; };
  function echo(x, time, fb, wet, lp = 2500) {
    const n = Math.round(time * SR), line = new Float32Array(n), a = Math.exp(-TAU * lp / SR);
    let k = 0, z = 0;
    for (let i = 0; i < x.length; i++) { const v = line[k]; z = v * (1 - a) + z * a; line[k] = x[i] + z * fb; x[i] += z * wet; k = (k + 1) % n; }
    return x;
  }
  /* la « console » : on tient l'échantillon et on réduit la précision */
  function crush(x, bits = 9, step = 1) {
    const q = 1 << (bits - 1); let v = 0;
    for (let i = 0; i < x.length; i++) { if (i % step === 0) v = Math.round(x[i] * q) / q; x[i] = v; }
    return x;
  }
  function finish(x, peak = .9, o = {}) {
    let m = 0, dc = 0;
    for (const v of x) dc += v; dc /= x.length || 1;
    for (let i = 0; i < x.length; i++) { x[i] -= dc; if (Math.abs(x[i]) > m) m = Math.abs(x[i]); }
    if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m;
    crush(x, o.bits || 10, o.step || 1);
    const f = Math.min(x.length, Math.round((o.fade ?? .006) * SR));      // jamais de clic à la fin
    for (let i = 0; i < f; i++) x[x.length - 1 - i] *= i / f;
    return x;
  }

  /* ---------- matières réutilisées ---------- */
  /* métal frappé : partiels qui ne sont pas des multiples (le « rail » est celui de l'intro) */
  function metal(out, at, partials, d, vol = 1) {
    partials.forEach(([f, a], i) => osc(out, at, d * (1 - i * .12), f, dec(d * (1 - i * .12), .001), a * vol));
    return noise(out, at, .03, dec(.03), vol * .7, 'hp', 3500);
  }
  const RAIL = [[523, .5], [1187, .38], [1873, .25], [2741, .17]];
  const thud = (out, at, f = 120, d = .2, vol = 1) => { osc(out, at, d, sweep(f, f * .3, d), dec(d), vol); return noise(out, at, d * .4, dec(d * .4), vol * .5, 'lp', f * 4); };
  const drip = (out, at, f = 1400, vol = 1) => osc(out, at, .09, sweep(f, f * 1.9, .07), dec(.09, .004), vol);

  /* voix : source vibrante (ou souffle) passée dans trois formants */
  const VOW = { a: [750, 1200, 2500], e: [400, 2100, 2700], i: [280, 2250, 2900], o: [430, 800, 2500], u: [320, 700, 2300], an: [620, 920, 2400], eu: [450, 1400, 2400] };
  function voice(out, at, d, pitch, vowels, env, vol = 1, breath = 0) {
    const src = buf(d), p = fn(pitch); let ph = 0;
    for (let i = 0; i < src.length; i++) { ph += p(i / SR) / SR; src[i] = (1 - breath) * (2 * (ph % 1) - 1) * (1 + .15 * bi()) + breath * bi() * 1.4; }
    const at_ = (k, t) => { const u = Math.min(.999, t / d) * (vowels.length - 1), j = Math.floor(u), a = VOW[vowels[j]], b = VOW[vowels[Math.min(vowels.length - 1, j + 1)]]; return a[k] + (b[k] - a[k]) * (u - j); };
    const tmp = buf(d);
    [1, .7, .35].forEach((g, k) => mix(tmp, filter(src, 'bp', t => at_(k, t), 7 + k * 2), 0, g * 4));
    const e = fn(env);
    for (let i = 0; i < tmp.length; i++) tmp[i] *= e(i / SR);
    return mix(out, tmp, at, vol);
  }

  /* ---------- bruitages ---------- */
  const S = {};
  const def = (name, d, make, o = {}) => { S[name] = { d, make, o }; };

  /* Vincent */
  const gun = (b, { snap, body, low, tail }) => {
    noise(b, 0, .025, dec(.025, .0005), 1.1, 'hp', 2200);
    noise(b, 0, body, dec(body), 1, 'lp', sweep(snap, 300, body));
    osc(b, 0, low[1], sweep(low[0], 45, low[1]), dec(low[1]), .9, 'tri');
    drive(b, 2.2); echo(b, .085, .25, tail, 1800);
  };
  def('pistol', .3, b => gun(b, { snap: 5200, body: .11, low: [240, .09], tail: .22 }), { peak: .8, var: 3 });
  def('smg', .18, b => gun(b, { snap: 6500, body: .06, low: [200, .05], tail: .15 }), { peak: .62, var: 3 });
  def('shotgun', .7, b => { gun(b, { snap: 3600, body: .3, low: [150, .25], tail: .3 }); thud(b, 0, 90, .3, .9); noise(b, .34, .05, dec(.05), .35, 'bp', 1500, 3); noise(b, .46, .05, dec(.05), .4, 'bp', 2300, 3); }, { peak: .97 });
  def('empty', .08, b => { noise(b, 0, .02, dec(.02), 1, 'bp', 3200, 4); osc(b, 0, .03, 900, dec(.03), .3, 'square'); }, { peak: .4 });
  def('reload', .42, b => { noise(b, 0, .04, dec(.04), 1, 'bp', 1800, 3); osc(b, 0, .05, sweep(600, 250, .05), dec(.05), .35, 'square'); noise(b, .14, .1, dec(.1), .35, 'bp', sweep(900, 2600, .1), 2); noise(b, .3, .04, dec(.04), .9, 'bp', 2600, 4); }, { peak: .55 });
  def('ready', .16, b => { noise(b, 0, .03, dec(.03), 1, 'bp', 3800, 3); fm(b, .045, .1, 760, 2.7, 2, dec(.1), .6); }, { peak: .5 });
  /* la clé à griffe : un sifflement lourd, pas une lame */
  def('wrench', .26, b => { noise(b, 0, .2, t => Math.sin(Math.PI * Math.min(1, t / .2)) ** 2, 1, 'bp', sweep(350, 1900, .18), 2.5); metal(b, .12, [[310, .1], [742, .06]], .12, .6); }, { peak: .6, var: 3 });
  def('parry', .5, b => { metal(b, 0, [[880, .6], [2093, .45], [3322, .3]], .45); thud(b, 0, 200, .08, .7); }, { peak: .85 });
  def('jump', .14, b => { noise(b, 0, .1, dec(.1, .01), .8, 'bp', sweep(500, 1500, .1), 1.5); osc(b, 0, .09, sweep(130, 250, .09), dec(.09, .01), .35, 'tri'); }, { peak: .32 });
  def('land', .16, b => { thud(b, 0, 110, .13); noise(b, .01, .08, dec(.08), .5, 'bp', 1100, 1); }, { peak: .45, var: 2 });
  def('step', .08, b => { thud(b, 0, 95, .06, .8); noise(b, .012, .04, dec(.04), .6, 'bp', 900 + rand() * 600, 1.5); }, { peak: .2, var: 4 });
  def('stepwater', .2, b => { noise(b, 0, .16, dec(.16, .012), 1, 'bp', sweep(900 + rand() * 500, 2600, .1), 1.6); drip(b, .05 + rand() * .04, 900 + rand() * 700, .25); }, { peak: .3, var: 4 });
  def('ladder', .12, b => metal(b, 0, [[620 + rand() * 80, .5], [1490, .25]], .1, .8), { peak: .25, var: 3 });
  def('slide', .5, b => { noise(b, 0, .46, hold(.46, .03, .2), 1, 'bp', sweep(1900, 700, .46), 1.2); noise(b, 0, .46, hold(.46, .02, .2), .5, 'lp', 400); }, { peak: .45 });
  def('roll', .35, b => { thud(b, .02, 100, .12); noise(b, 0, .28, t => Math.sin(Math.PI * t / .28), .7, 'bp', 700, 1); thud(b, .2, 80, .12, .6); }, { peak: .45 });
  def('hurt', .42, b => { voice(b, 0, .24, sweep(190, 115, .24), ['a', 'eu'], dec(.24, .01), 1); thud(b, 0, 140, .18, .9); noise(b, 0, .07, dec(.07), .8, 'lp', 2500); drive(b, 1.8); }, { peak: .85, var: 2 });
  def('mask', .6, b => { noise(b, 0, .12, dec(.12), 1, 'lp', 900); noise(b, .16, .4, hold(.4, .1, .2), .8, 'bp', sweep(1300, 800, .4), 2); thud(b, .02, 90, .1, .5); }, { peak: .55 });
  def('breath', 2.2, b => { noise(b, .05, .75, t => Math.sin(Math.PI * t / .75) ** 1.5, .8, 'bp', sweep(900, 1500, .7), 3); noise(b, .9, .05, dec(.05), .5, 'bp', 700, 4); noise(b, 1.05, .95, t => Math.sin(Math.PI * t / .95), 1, 'bp', sweep(800, 420, .9), 3); }, { peak: .5 });
  def('lowair', .7, b => { for (const at of [0, .2]) fm(b, at, .14, 1180, 1.41, 3, hold(.14, .005, .03), .6); noise(b, .4, .28, dec(.28, .05), .7, 'bp', 1600, 3); }, { peak: .6 });
  def('cough', .7, b => { for (const [at, v] of [[0, 1], [.22, .8]]) { noise(b, at, .12, dec(.12, .008), v, 'bp', 900, 1.2); voice(b, at, .11, sweep(160, 100, .1), ['eu', 'o'], dec(.11, .008), v * .5, .5); } }, { peak: .5 });
  def('heartbeat', .7, b => { thud(b, 0, 75, .18, 1); thud(b, .24, 62, .2, .7); }, { peak: .75 });

  /* grenades et destructions */
  def('throw', .18, b => noise(b, 0, .15, t => Math.sin(Math.PI * t / .15), 1, 'bp', sweep(600, 2200, .14), 2), { peak: .38 });
  def('bounce', .15, b => metal(b, 0, [[410, .6], [980, .3]], .12), { peak: .35 });
  def('boom', 1.5, b => { noise(b, 0, .05, dec(.05, .001), 1.3, 'hp', 900); noise(b, 0, 1.1, dec(1.1, .004), 1, 'lp', sweep(2600, 90, .8)); osc(b, 0, .8, sweep(115, 26, .7), dec(.8), 1.1); for (let i = 0; i < 14; i++) noise(b, .2 + rand() * .7, .04, dec(.04), .18 * rand() + .05, 'bp', 900 + rand() * 3000, 3); drive(b, 1.9); echo(b, .14, .35, .3, 900); }, { peak: .98, var: 2 });
  def('barrel', 1.6, b => { metal(b, 0, [[196, .5], [463, .4], [811, .25]], .7, .8); noise(b, 0, 1.3, dec(1.3, .01), 1, 'lp', sweep(2000, 70, 1)); osc(b, 0, .9, sweep(90, 24, .8), dec(.9), 1); noise(b, .1, 1.3, dec(1.3, .1), .35, 'bp', 3200, .7); drive(b, 2); }, { peak: .98 });
  def('crate', .5, b => { for (let i = 0; i < 9; i++) { const at = i < 3 ? i * .012 : .03 + rand() * .25; noise(b, at, .05, dec(.05), 1 - at * 2, 'bp', 500 + rand() * 1400, 3); } thud(b, 0, 130, .15, .8); }, { peak: .65, var: 2 });
  def('cage', .8, b => { metal(b, 0, [[392, .5], [941, .35], [1710, .25]], .5); metal(b, .18, [[349, .4], [870, .3]], .5, .7); noise(b, .02, .4, dec(.4), .3, 'bp', 2600, 2); }, { peak: .65 });

  /* coups portés */
  def('hit', .12, b => { noise(b, 0, .07, dec(.07), 1, 'bp', 1200 + rand() * 700, 1.2); osc(b, 0, .07, sweep(230, 80, .07), dec(.07), .8, 'tri'); }, { peak: .5, var: 4 });
  def('head', .35, b => { noise(b, 0, .05, dec(.05, .0005), 1.2, 'bp', 2600, 1.5); thud(b, 0, 170, .12, .9); fm(b, .012, .3, 1760, 1.51, 1.2, dec(.3), .35); }, { peak: .75, var: 2 });
  def('tink', .2, b => metal(b, 0, [[1900 + rand() * 250, .5], [3110, .3]], .16, .9), { peak: .35, var: 3 });
  def('shieldhit', .35, b => { metal(b, 0, [[540, .5], [1320, .4], [2230, .25]], .28); thud(b, 0, 180, .08, .5); }, { peak: .55, var: 2 });

  /* les Cousins : cris aigus, rauques */
  const screech = (b, at, d, f0, f1, v = 1) => { fm(b, at, d, t => sweep(f0, f1, d)(t) * (1 + .09 * Math.sin(t * TAU * 27)), 1.5, t => 4 + 2 * Math.sin(t * 60), hold(d, .01, d * .4), v * .7); noise(b, at, d, hold(d, .01, d * .4), v * .35, 'bp', sweep(f0 * 2.4, f1 * 2.4, d), 3); };
  def('squeak', .4, b => { screech(b, 0, .12, 620, 900); screech(b, .17, .18, 700, 480); }, { peak: .45, var: 3 });
  def('chatter', .8, b => { let at = 0; for (let i = 0; i < 6; i++) { screech(b, at, .06 + rand() * .04, 380 + rand() * 260, 300 + rand() * 300, .7 + rand() * .3); at += .09 + rand() * .05; } echo(b, .11, .3, .3); }, { peak: .4, var: 3 });
  def('leap', .5, b => { screech(b, 0, .4, 480, 1250); noise(b, .05, .3, t => Math.sin(Math.PI * t / .3), .5, 'bp', sweep(500, 1700, .3), 2); }, { peak: .65, var: 2 });
  def('die_cousin', .55, b => { screech(b, 0, .42, 900, 230); thud(b, .3, 110, .2, .7); drive(b, 1.5); }, { peak: .55, var: 3 });
  def('steal', .5, b => { for (let i = 0; i < 3; i++) screech(b, i * .09, .055, 800 + i * 160, 1000 + i * 160); for (const [at, f] of [[.27, 988], [.34, 740], [.41, 523]]) fm(b, at, .08, f, 2, 1.5, dec(.08), .6); }, { peak: .55 });

  /* les marcheurs : des gens épuisés, pas des monstres. Pas de grognement. */
  def('walker', .7, b => { for (const [at, v] of [[0, 1], [.36, .7]]) { noise(b, at, .24, t => Math.sin(Math.PI * t / .24), v, 'bp', sweep(1100, 600, .24), 1); thud(b, at + .18, 70, .1, v * .6); } }, { peak: .26, var: 3 });
  /* « …présent », chuchoté : p, r, é, z, an */
  def('present', 1.25, b => {
    noise(b, .02, .025, dec(.025), .5, 'bp', 1400, 1);
    noise(b, .045, .07, hold(.07, .01, .02), .35, 'bp', 1150, 2);
    voice(b, .11, .2, 105, ['e', 'e'], hold(.2, .03, .05), .8, .96);
    noise(b, .3, .11, hold(.11, .025, .03), .22, 'hp', 4200);
    voice(b, .3, .11, 100, ['eu', 'eu'], hold(.11, .02, .03), .25, .7);
    voice(b, .4, .55, sweep(98, 82, .55), ['an', 'an', 'an'], hold(.55, .04, .38), .9, .93);
    echo(b, .19, .32, .28, 1600);
  }, { peak: .5, bits: 11 });
  def('die_walker', .9, b => { voice(b, 0, .5, sweep(120, 70, .5), ['an', 'u'], hold(.5, .04, .35), .8, .85); thud(b, .45, 80, .25, .8); noise(b, .45, .2, dec(.2), .4, 'lp', 800); }, { peak: .4, var: 2 });

  /* la Régie */
  def('rifle', .55, b => { gun(b, { snap: 4200, body: .14, low: [180, .12], tail: .4 }); }, { peak: .7, var: 2 });
  def('aim', .42, b => { noise(b, 0, .03, dec(.03), 1, 'bp', 2400, 5); noise(b, .11, .05, dec(.05), .8, 'bp', 1500, 5); metal(b, .11, [[1250, .2], [2900, .12]], .1, .8); fm(b, .18, .22, sweep(900, 1500, .22), 1, .5, hold(.22, .05, .05), .18); }, { peak: .42 });
  def('snipe', .9, b => { noise(b, 0, .04, dec(.04, .0005), 1.3, 'hp', 2800); noise(b, 0, .2, dec(.2), 1, 'lp', sweep(6000, 500, .2)); thud(b, 0, 170, .2, .9); drive(b, 2); echo(b, .17, .45, .4, 2200); }, { peak: .85 });
  def('turret', .4, b => { gun(b, { snap: 5000, body: .08, low: [300, .06], tail: .25 }); metal(b, 0, [[1480, .2], [2610, .12]], .1, .6); }, { peak: .55, var: 2 });
  def('grunt', .25, b => voice(b, 0, .2, sweep(150 + rand() * 30, 95, .2), ['eu', 'a'], dec(.2, .01), 1, .2), { peak: .4, var: 4 });
  def('die_gunner', .65, b => { voice(b, 0, .36, sweep(170 + rand() * 40, 75, .36), ['a', 'o'], hold(.36, .01, .2), 1, .2); thud(b, .32, 100, .25, .9); metal(b, .36, [[730, .15], [1610, .1]], .2, .7); }, { peak: .55, var: 3 });
  def('die_turret', .8, b => { noise(b, 0, .5, dec(.5), .8, 'lp', 1800); metal(b, 0, [[280, .5], [690, .35], [1450, .2]], .6); fm(b, .05, .7, sweep(700, 60, .7), 3.1, 5, dec(.7), .4); }, { peak: .65 });
  def('megaphone', 2.2, b => {                                                  // un haut-parleur : des syllabes sans mots
    const v = ['a', 'e', 'i', 'o', 'u', 'an', 'eu']; let at = .12;
    for (let i = 0; i < 11; i++) { const d = .1 + rand() * .09; voice(b, at, d, 135 + rand() * 45, [v[Math.floor(rand() * 7)], v[Math.floor(rand() * 7)]], hold(d, .015, .03), .8); at += d + (i === 4 ? .22 : .02); }
    noise(b, 0, .09, dec(.09), .5, 'bp', 2000, 1); noise(b, 0, 2.1, .05, 1, 'bp', 2500, 1);
    drive(b, 5);
    const y = filter(filter(b, 'hp', 600), 'lp', 2800); b.set(y); echo(b, .23, .4, .35, 1500);
  }, { peak: .5, bits: 8, step: 2 });
  /* la barre sur le rail : le motif de la Régie */
  def('clang', 1.6, b => { metal(b, 0, RAIL, 1.4); echo(b, .27, .3, .3, 2200); }, { peak: .75 });
  def('clang3', 2.6, b => { for (const [at, v] of [[0, .8], [.5, .9], [1, 1]]) metal(b, at, RAIL, 1.2, v); echo(b, .27, .35, .35, 2000); }, { peak: .85 });
  def('brakes', 1.4, b => { fm(b, 0, 1.3, sweep(2900, 1900, 1.3), 1.007, 2.5, hold(1.3, .05, .5), .4); noise(b, 0, 1.3, hold(1.3, .03, .5), .7, 'bp', sweep(4500, 2400, 1.3), 4); noise(b, 0, 1.2, dec(1.2), .5, 'lp', 300); }, { peak: .6 });
  def('cannon', 1, b => { gun(b, { snap: 2200, body: .4, low: [120, .4], tail: .3 }); metal(b, .02, [[240, .3], [610, .2]], .4, .7); }, { peak: .9 });
  def('die_draisine', 2.4, b => { for (const at of [0, .25, .62]) { noise(b, at, .9, dec(.9), .9, 'lp', sweep(2400, 90, .7)); osc(b, at, .6, sweep(100, 28, .5), dec(.6), .9); } metal(b, .7, [[210, .5], [517, .4], [1180, .3]], 1.4); drive(b, 1.6); echo(b, .2, .3, .25, 1200); }, { peak: .98 });

  /* le Préfet */
  const roar = (b, at, d, f, v = 1) => {
    const t_ = buf(d);
    fm(t_, 0, d, t => f * (1 + .25 * Math.sin(Math.PI * t / d)) * (1 + .03 * bi()), .5, t => 3 + 4 * Math.sin(Math.PI * t / d), hold(d, .06, d * .35), .7);
    voice(t_, 0, d, t => f * 1.02, ['o', 'a', 'a', 'o'], hold(d, .06, d * .35), .9, .3);
    noise(t_, 0, d, hold(d, .08, d * .4), .5, 'lp', sweep(1400, 400, d));
    for (let i = 0; i < t_.length; i++) t_[i] *= .72 + .28 * Math.sin(i / SR * TAU * 31);
    drive(t_, 2.6); mix(b, t_, at, v);
  };
  def('roar', 1.6, b => { roar(b, 0, 1.25, 78); echo(b, .16, .35, .3, 900); }, { peak: .95 });
  def('charge', .9, b => { roar(b, 0, .4, 105, .8); for (let i = 0; i < 4; i++) thud(b, .3 + i * .13, 90, .14, .6 + i * .12); }, { peak: .8 });
  def('slam', 1.1, b => { osc(b, 0, .6, sweep(90, 28, .5), dec(.6), 1.2); noise(b, 0, .6, dec(.6), 1, 'lp', sweep(1100, 80, .5)); for (let i = 0; i < 10; i++) noise(b, .08 + rand() * .4, .05, dec(.05), .3, 'bp', 600 + rand() * 1800, 3); drive(b, 1.7); echo(b, .13, .3, .3, 800); }, { peak: .97 });
  def('stun', 1.2, b => { thud(b, 0, 110, .35, 1); for (let i = 0; i < 5; i++) fm(b, .2 + i * .17, .14, 1250 - i * 90, 1.01, 1, dec(.14), .25); voice(b, .15, .7, sweep(90, 60, .7), ['o', 'u'], hold(.7, .1, .4), .5, .5); }, { peak: .75 });
  def('die_boss', 2.6, b => { roar(b, 0, .8, 120, .9); roar(b, .85, 1.1, 66, .7); for (let i = 0; i < 9; i++) thud(b, 1.5 + i * .11, 80, .1, .8 * Math.pow(.78, i)); echo(b, .24, .4, .4, 900); }, { peak: .95 });
  def('luggage', .45, b => { noise(b, 0, .2, t => Math.sin(Math.PI * t / .2), 1, 'bp', sweep(300, 900, .2), 2); noise(b, .2, .03, dec(.03), .5, 'bp', 2200, 5); noise(b, .26, .03, dec(.03), .4, 'bp', 2700, 5); }, { peak: .5 });

  /* petites bêtes */
  def('rat', .22, b => { for (const at of [0, .08]) fm(b, at, .06, sweep(2600, 3600 + rand() * 500, .05), 1.3, 1.5, dec(.06, .008), .8); }, { peak: .28, var: 3 });
  def('bat', .45, b => { for (let i = 0; i < 6; i++) noise(b, i * .06, .045, dec(.045, .012), 1 - i * .1, 'bp', 700, 1.2); fm(b, .1, .07, 5200, 1.2, 1, dec(.07), .25); }, { peak: .35, var: 2 });
  def('spit', .3, b => { noise(b, 0, .12, dec(.12, .02), 1, 'bp', sweep(2000, 500, .12), 2); drip(b, .1, 500, .4); }, { peak: .45 });
  def('die', .4, b => { thud(b, 0, 130, .28, 1); noise(b, 0, .2, dec(.2), .7, 'lp', sweep(1500, 200, .2)); drive(b, 1.6); }, { peak: .5, var: 3 });

  /* le décor */
  def('splash', .7, b => { noise(b, 0, .5, dec(.5, .02), 1, 'bp', sweep(2800, 500, .4), .8); thud(b, 0, 90, .2, .6); for (let i = 0; i < 7; i++) drip(b, .15 + rand() * .45, 800 + rand() * 1200, .22 * rand() + .05); }, { peak: .65, var: 2 });
  def('water', 3, b => { noise(b, 0, 3, hold(3, .9, 1), 1, 'lp', sweep(250, 900, 2.5)); noise(b, .2, 2.7, hold(2.7, 1, .8), .35, 'bp', 1600, .8); osc(b, 0, 3, sweep(38, 62, 3), hold(3, .8, .8), .5); for (let i = 0; i < 24; i++) drip(b, rand() * 2.8, 300 + rand() * 700, .12); }, { peak: .75 });
  def('drop', .9, b => { drip(b, 0, 950, 1); echo(b, .21, .45, .6, 3500); }, { peak: .45, var: 3 });
  def('lever', .7, b => { for (let i = 0; i < 4; i++) noise(b, i * .055, .025, dec(.025), .5, 'bp', 1700, 5); thud(b, .26, 150, .18); metal(b, .26, [[330, .4], [792, .25]], .35); }, { peak: .7 });
  def('door', 2, b => { fm(b, 0, 1.9, sweep(48, 62, 1.9), 2.01, t => 4 + Math.sin(t * 23), hold(1.9, .25, .3), .7); noise(b, 0, 1.9, hold(1.9, .2, .3), .5, 'lp', 260); for (let i = 0; i < 15; i++) noise(b, .1 + i * .12, .03, dec(.03), .35, 'bp', 900, 4); }, { peak: .65 });
  def('doorshut', 2.4, b => { thud(b, 0, 80, .6, 1.2); metal(b, 0, [[118, .6], [287, .45], [653, .25]], 1.6); noise(b, .55, .06, dec(.06), .8, 'bp', 1300, 4); thud(b, .72, 160, .12, .7); metal(b, .72, [[410, .25], [1005, .15]], .4); drive(b, 1.4); echo(b, .31, .42, .35, 1100); }, { peak: .97 });
  def('crack', .9, b => { for (const [at, v] of [[0, 1], [.09, .6], [.2, .8], [.45, 1]]) { noise(b, at, .05, dec(.05, .0005), v, 'bp', 1600 + rand() * 1600, 2); thud(b, at, 130, .1, v * .5); } noise(b, .4, .45, dec(.45), .5, 'lp', 700); }, { peak: .75 });
  def('rocks', 1.3, b => { for (let i = 0; i < 26; i++) { const at = Math.pow(rand(), 1.5) * 1; thud(b, at, 90 + rand() * 200, .08 + rand() * .1, .7 * rand() + .2); noise(b, at, .04, dec(.04), .4, 'bp', 700 + rand() * 2000, 3); } }, { peak: .7, var: 2 });
  def('creak', .7, b => { fm(b, 0, .6, t => 190 + 70 * Math.sin(t * 9) + 30 * bi(), 2.4, 3, hold(.6, .05, .2), .5); noise(b, .45, .12, dec(.12), .6, 'bp', 1100, 3); }, { peak: .4, var: 2 });
  def('horn', 1.5, b => { for (const f of [233, 277, 349]) fm(b, 0, 1.35, f, 1, t => 2.5 + t, hold(1.35, .04, .2), .35); echo(b, .29, .35, .4, 1800); }, { peak: .8 });
  def('steam', 1, b => { noise(b, 0, .9, hold(.9, .04, .4), 1, 'hp', sweep(1800, 3600, .9)); noise(b, 0, .2, dec(.2), .5, 'bp', 900, 1); }, { peak: .5 });
  def('spark', .35, b => { for (let i = 0; i < 14; i++) noise(b, rand() * .3, .012, dec(.012), .4 + rand(), 'hp', 2500); fm(b, 0, .3, 100, 7.03, 6, hold(.3, .005, .1), .35); }, { peak: .55, var: 3 });

  /* objets et interface */
  const notes = (b, list, step, d, ratio = 2, ix = 1.4) => list.forEach((n, i) => fm(b, i * step, d, 440 * 2 ** (n / 12), ratio, t => ix * Math.exp(-t * 12), dec(d), .5));
  def('pickup', .34, b => notes(b, [0, 7, 12, 19], .045, .14), { peak: .45 });
  def('heart', .6, b => { thud(b, 0, 90, .12, .5); notes(b, [-5, 2, 7], .1, .3, 1, .8); }, { peak: .5 });
  def('weapon', .5, b => { noise(b, 0, .03, dec(.03), .8, 'bp', 2400, 4); noise(b, .1, .05, dec(.05), 1, 'bp', 1400, 4); notes(b, [-12, -5, 0], .09, .2, 3, 2); }, { peak: .55 });
  def('page', .5, b => { noise(b, 0, .2, t => Math.sin(Math.PI * t / .2), .8, 'bp', sweep(2500, 6000, .2), 1.2); notes(b, [3, 10], .12, .25, 3, .6); }, { peak: .4 });
  def('whisper', 1, b => { for (const [at, d, v] of [[0, .22, 'i'], [.26, .16, 'a'], [.46, .34, 'u']]) voice(b, at, d, 110, [v, 'eu'], hold(d, .04, .08), .8, .97); echo(b, .17, .35, .4, 1600); }, { peak: .3, var: 3 });
  def('checkpoint', 1.1, b => { drip(b, 0, 1000, .9); notes(b, [-9, -2], .16, .5, 1, .7); echo(b, .2, .4, .45, 3000); }, { peak: .5 });
  def('go', .4, b => { fm(b, 0, .1, 660, 1, 2, hold(.1, .005, .02), .6); fm(b, .13, .24, 880, 1, 2, dec(.24), .7); }, { peak: .45 });
  def('select', .12, b => fm(b, 0, .1, 523, 2, 2, dec(.1), 1), { peak: .35 });
  def('pause', .3, b => notes(b, [7, 0], .09, .16, 1, 1), { peak: .4 });
  def('unpause', .3, b => notes(b, [0, 7], .09, .16, 1, 1), { peak: .4 });
  def('bars', .35, b => { noise(b, 0, .28, t => Math.sin(Math.PI * t / .28), 1, 'lp', sweep(300, 900, .28)); thud(b, .24, 70, .1, .7); }, { peak: .4 });
  def('siren', 4, b => { const f = t => t < 1.2 ? 220 + 240 * (t / 1.2) : t < 2.8 ? 460 : 460 - 200 * ((t - 2.8) / 1.2); fm(b, 0, 4, f, 1, 1.6, hold(4, .3, .8), .6); fm(b, 0, 4, t => f(t) * 1.006, 2, .8, hold(4, .3, .8), .3); echo(b, .33, .35, .35, 1600); }, { peak: .6 });
  /* mort : « L'eau monte. » — trois gouttes qui descendent et une nappe grave */
  def('death', 2.8, b => { [[0, 9], [.28, 5], [.56, 2]].forEach(([at, n]) => fm(b, at, .5, 220 * 2 ** (n / 12), 1, 1.2, dec(.5), .5)); for (const f of [55, 65.4, 82.4]) fm(b, .8, 1.9, f, 1, t => 2 - t * .7, hold(1.9, .15, 1.1), .35); noise(b, .8, 1.9, hold(1.9, .5, 1), .25, 'lp', sweep(900, 200, 1.9)); echo(b, .23, .35, .3, 2000); }, { peak: .7 });
  /* fin de niveau : pas une fanfare. La porte est fermée. */
  def('win', 4, b => { [0, 7, 10, 7, 3, 2].forEach((n, i) => fm(b, i * .3, i === 5 ? 2 : .42, 146.83 * 2 ** (n / 12), 2, t => 2.2 * Math.exp(-t * 4) + .4, dec(i === 5 ? 2 : .42, .01), .55)); for (const f of [73.4, 110]) fm(b, 1.5, 2.3, f, 1, 1, hold(2.3, .2, 1.2), .25); metal(b, 2.9, RAIL, 1, .25); echo(b, .29, .35, .3, 2200); }, { peak: .65 });

  /* ---------- détails d'animation (rechargement, pas, impacts, décor, menus) ---------- */
  def('mag_out', .2, b => { noise(b, 0, .03, dec(.03), 1, 'bp', 2100, 4); noise(b, .04, .12, dec(.12), .35, 'bp', sweep(1800, 700, .12), 2); }, { peak: .4 });
  def('mag_in', .18, b => { noise(b, 0, .05, dec(.05, .01), .4, 'bp', 900, 2); noise(b, .07, .035, dec(.035), 1, 'bp', 1700, 3); thud(b, .07, 160, .06, .5); }, { peak: .5 });
  def('rack', .28, b => { for (const [at, f] of [[0, 2300], [.12, 3300]]) { noise(b, at, .06, dec(.06), 1, 'bp', f, 3); metal(b, at, [[f * .53, .2]], .06, .5); } }, { peak: .5 });
  def('shell_in', .16, b => { noise(b, 0, .05, dec(.05, .008), .5, 'bp', 1100, 2); noise(b, .07, .025, dec(.025), 1, 'bp', 2600, 4); thud(b, .07, 190, .05, .4); }, { peak: .42, var: 3 });
  def('casing', .28, b => { for (const [at, v] of [[0, 1], [.09, .55], [.15, .3]]) osc(b, at, .08, 3900 + rand() * 1400, dec(.08), v); }, { peak: .12, var: 4 });
  const step = (name, freq, q, extra, peak = .18) => def(name, .14, b => { thud(b, 0, 90 + rand() * 20, .06, .7); noise(b, .008, .05, dec(.05, .004), .8, 'bp', freq + rand() * freq * .3, q); if (extra) extra(b); }, { peak, var: 3 });
  step('step_stone', 1900, 2, null);
  step('step_gravel', 1300, 1, b => { for (let i = 0; i < 6; i++) noise(b, .01 + rand() * .09, .012, dec(.012), .35, 'bp', 2000 + rand() * 3000, 3); });
  step('step_metal', 800, 1.5, b => metal(b, 0, [[540 + rand() * 90, .25], [1360, .12]], .11, .6), .2);
  step('step_wood', 500, 3, b => osc(b, 0, .07, 210 + rand() * 40, dec(.07), .4, 'tri'), .2);
  step('step_snow', 3200, .7, b => noise(b, .015, .11, t => Math.sin(Math.PI * t / .11), .7, 'bp', 4200, 1), .15);
  def('hit_stone', .18, b => { noise(b, 0, .03, dec(.03, .0005), 1, 'hp', 2500); noise(b, 0, .12, dec(.12), .6, 'bp', 1400 + rand() * 600, 2); }, { peak: .4, var: 3 });
  def('hit_metal', .35, b => metal(b, 0, [[1100 + rand() * 300, .5], [2650, .3], [3900, .15]], .3), { peak: .42, var: 3 });
  def('hit_wood', .16, b => { thud(b, 0, 200, .08); noise(b, 0, .09, dec(.09), .8, 'bp', 700 + rand() * 300, 3); }, { peak: .42, var: 3 });
  def('hit_flesh', .14, b => { thud(b, 0, 130, .1); noise(b, 0, .09, dec(.09), .7, 'lp', 900 + rand() * 500); }, { peak: .45, var: 3 });
  def('helmet', .9, b => { let at = 0; for (let i = 0; i < 7; i++) { metal(b, at, [[620, .5], [1530, .3], [2480, .15]], .2, Math.pow(.78, i)); at += .16 * Math.pow(.84, i); } }, { peak: .4, var: 2 });
  def('lamp_swing', .5, b => fm(b, 0, .45, t => 900 + 140 * Math.sin(t * 13), 1.41, 1.5, t => Math.sin(Math.PI * t / .45) ** 2, .8), { peak: .16, var: 2 });
  def('lamp_break', .7, b => { noise(b, 0, .12, dec(.12, .0005), 1, 'hp', 3000); for (let i = 0; i < 12; i++) osc(b, .02 + rand() * .4, .09, 2500 + rand() * 5000, dec(.09), .25 * rand() + .05); thud(b, 0, 200, .08, .5); }, { peak: .55 });
  def('plank_break', .8, b => { for (const [at, v] of [[0, 1], [.04, .8], [.11, .5]]) { noise(b, at, .07, dec(.07, .0005), v, 'bp', 700 + rand() * 900, 2); thud(b, at, 150, .12, v); } for (let i = 0; i < 6; i++) noise(b, .25 + rand() * .4, .04, dec(.04), .3, 'bp', 600 + rand() * 900, 3); }, { peak: .75 });
  def('lift_start', .6, b => { thud(b, 0, 110, .2); fm(b, .05, .5, sweep(35, 74, .4), 2, 2, hold(.5, .2, .1), .6); metal(b, 0, [[350, .2]], .25, .6); }, { peak: .5 });
  def('lift_stop', .7, b => { fm(b, 0, .25, sweep(74, 30, .25), 2, 2, dec(.25), .6); thud(b, .22, 90, .3); metal(b, .22, [[290, .3], [710, .18]], .4); }, { peak: .55 });
  def('lever_grab', .16, b => { noise(b, 0, .06, dec(.06, .008), .5, 'lp', 1500); metal(b, .03, [[470, .3]], .1, .5); }, { peak: .3 });
  def('chain', .7, b => { for (let i = 0; i < 11; i++) metal(b, i * .05 + rand() * .02, [[1500 + rand() * 1700, .4]], .08, .5 + rand() * .5); }, { peak: .35, var: 2 });
  def('take_ammo', .28, b => { for (const at of [0, .06, .11]) { noise(b, at, .025, dec(.025), .8, 'bp', 2400, 4); osc(b, at, .05, 3100 + rand() * 500, dec(.05), .25); } notes(b, [7, 14], .08, .12, 2, 1); }, { peak: .45 });
  def('take_grenade', .3, b => { metal(b, 0, [[520, .4], [1300, .25]], .15); notes(b, [-5, 2], .08, .16, 3, 1.5); }, { peak: .45 });
  def('mask_off', .5, b => { noise(b, 0, .25, t => Math.sin(Math.PI * t / .25), 1, 'bp', sweep(800, 1700, .25), 1.5); voice(b, .12, .34, sweep(150, 120, .34), ['a', 'eu'], hold(.34, .08, .2), .35, .97); }, { peak: .4 });
  def('ui_move', .07, b => fm(b, 0, .06, 392, 2, 1.2, dec(.06), 1), { peak: .22 });
  def('ui_count', .05, b => fm(b, 0, .04, 1046, 1, .8, dec(.04), 1), { peak: .2 });
  def('ui_rank', 1.4, b => { thud(b, 0, 80, .35, .9); metal(b, 0, RAIL, .9, .5); notes(b, [-12, -5, 0, 3], .13, .6, 2, 1); echo(b, .2, .3, .3, 2200); }, { peak: .7 });

  /* la draisine prise à la Régie, à bras : ferraille, bois, roulement */
  def('cart_pump', .42, b => { fm(b, 0, .2, sweep(300, 420, .2), 2.4, 2.5, hold(.2, .02, .08), .25); thud(b, .02, 105, .1, .8); noise(b, .02, .14, dec(.14, .02), .4, 'bp', 600, 1.5); metal(b, .2, [[370, .3], [910, .18]], .18, .7); }, { peak: .45, var: 3 });
  def('cart_hit', .7, b => { thud(b, 0, 130, .25, 1.1); metal(b, 0, [[233, .5], [590, .35], [1370, .25]], .45); for (let i = 0; i < 5; i++) noise(b, .05 + rand() * .25, .04, dec(.04), .35, 'bp', 700 + rand() * 1800, 3); drive(b, 1.7); echo(b, .12, .25, .2, 1400); }, { peak: .85, var: 2 });
  def('cart_break', 2.2, b => { thud(b, 0, 110, .4, 1.2); metal(b, 0, [[174, .55], [441, .4], [1020, .28], [2210, .15]], 1.2); noise(b, .02, .8, dec(.8, .01), .8, 'bp', sweep(4200, 1200, .8), 2); for (const [at, v] of [[.28, .9], [.55, .7], [.9, .5]]) { thud(b, at, 140, .18, v); metal(b, at, [[310, .3], [820, .2]], .35, v); } for (let i = 0; i < 14; i++) noise(b, .1 + rand() * 1.2, .05, dec(.05), .3 * rand() + .1, 'bp', 500 + rand() * 1600, 3); drive(b, 1.7); echo(b, .23, .35, .28, 1500); }, { peak: .98 });
  def('cart_jump', .5, b => { metal(b, 0, [[520, .3], [1290, .18]], .12); noise(b, 0, .42, t => Math.sin(Math.PI * t / .42), .8, 'bp', sweep(400, 1700, .42), 1.5); fm(b, .02, .3, sweep(180, 330, .3), 2.4, 1.5, dec(.3, .02), .2); }, { peak: .5 });

  /* le noir, la porte de l'atelier, les couverts, les murs fissurés */
  def('lights_out', 1.4, b => { thud(b, 0, 130, .14, .9); noise(b, 0, .03, dec(.03, .0005), .8, 'bp', 2400, 3); fm(b, .03, 1.1, sweep(230, 28, 1), 2.01, t => 3 * Math.exp(-t * 3), dec(1.1, .01), .7); noise(b, .03, .5, dec(.5), .25, 'lp', sweep(3000, 150, .5)); echo(b, .19, .3, .25, 1200); }, { peak: .75 });
  def('lights_on', .9, b => { for (const [at, v] of [[0, .5], [.11, .35], [.24, 1]]) { noise(b, at, .025, dec(.025), v, 'bp', 3400, 4); fm(b, at, .06, 100, 8, 3, dec(.06), v * .5); } fm(b, .26, .6, sweep(60, 118, .25), 2, 1.2, hold(.6, .08, .35), .4); }, { peak: .55 });
  def('gate_open', 2, b => { thud(b, 0, 100, .4, 1.2); metal(b, 0, [[147, .55], [362, .4], [804, .25], [1710, .12]], 1.3); noise(b, 0, .5, dec(.5), .5, 'lp', 700); thud(b, .34, 80, .3, .7); metal(b, .34, RAIL, .9, .35); echo(b, .27, .35, .3, 1600); }, { peak: .92 });
  def('cover_hit', .2, b => { thud(b, 0, 120, .1, .9); noise(b, 0, .1, dec(.1), .7, 'lp', 700 + rand() * 300); metal(b, .004, [[430 + rand() * 80, .18], [1190, .08]], .14, .7); }, { peak: .45, var: 3 });
  def('cover_break', .9, b => { noise(b, 0, .4, dec(.4, .01), 1, 'lp', sweep(2600, 300, .35)); thud(b, 0, 130, .2, 1); metal(b, .02, [[286, .35], [733, .25], [1640, .15]], .5); for (const [at, v] of [[.22, .6], [.4, .35]]) metal(b, at, [[350, .3], [900, .2]], .25, v); for (let i = 0; i < 10; i++) noise(b, .1 + rand() * .5, .03, dec(.03), .25, 'bp', 1500 + rand() * 2000, 3); }, { peak: .75, var: 2 });
  def('crack_hit', .35, b => { noise(b, 0, .025, dec(.025, .0005), 1, 'hp', 2200); thud(b, 0, 210, .07, .7); for (let i = 0; i < 6; i++) noise(b, .05 + rand() * .22, .02, dec(.02), .25 + rand() * .2, 'bp', 1800 + rand() * 2600, 3); }, { peak: .45, var: 3 });
  def('secret_open', 1.8, b => { noise(b, 0, 1.1, dec(1.1, .02), 1, 'lp', sweep(900, 120, 1)); for (let i = 0; i < 16; i++) { const at = Math.pow(rand(), 1.4) * .8; thud(b, at, 90 + rand() * 170, .1, .2 + rand() * .5); } for (const [at, n] of [[.75, 2], [.95, 9]]) fm(b, at, .8, 220 * 2 ** (n / 12), 3.5, t => 1.4 * Math.exp(-t * 5), dec(.8, .006), .3); echo(b, .21, .35, .3, 2000); }, { peak: .75 });
  def('spawn_dust', .55, b => { noise(b, 0, .5, t => Math.sin(Math.PI * t / .5), .6, 'bp', sweep(3800, 2200, .5), 1); for (let i = 0; i < 9; i++) noise(b, .08 + rand() * .4, .012, dec(.012), .5 * rand() + .2, 'bp', 2500 + rand() * 3000, 4); }, { peak: .16, var: 3 });

  /* le Préfet au mur, et son changement de phase */
  def('boss_climb', 1.2, b => { for (let i = 0; i < 5; i++) { const at = i * .19; noise(b, at, .12, dec(.12, .01), .7, 'bp', 1400 + i * 260, 3); thud(b, at, 85, .12, .8); } roar(b, .1, .5, 92, .55); }, { peak: .75 });
  def('boss_hang', 1.1, b => { thud(b, 0, 100, .25, 1.1); metal(b, 0, [[262, .3], [655, .2], [1480, .12]], .5); for (const at of [.03, .09, .16]) noise(b, at, .09, dec(.09), .5, 'bp', 2600, 3); roar(b, .28, .7, 66, .65); echo(b, .18, .3, .25, 1000); }, { peak: .82 });
  def('boss_phase', 2.3, b => { metal(b, 0, [[98, .6], [233, .4], [517, .25]], 1.1); thud(b, 0, 70, .5, 1.2); roar(b, .2, .45, 96, .7); roar(b, .72, 1.4, 70, 1); echo(b, .22, .4, .32, 900); }, { peak: .98 });

  /* écran de fin */
  def('ui_record', 1.3, b => { notes(b, [-9, -2, 3, 10], .11, .28, 2, 1.6); fm(b, .44, .8, 440 * 2 ** (15 / 12), 3.5, t => 1.2 * Math.exp(-t * 4), dec(.8), .35); echo(b, .17, .35, .35, 3000); }, { peak: .55 });
  def('ui_unlock', 1, b => { noise(b, 0, .025, dec(.025), .9, 'bp', 2100, 5); noise(b, .09, .04, dec(.04), 1, 'bp', 1300, 4); thud(b, .09, 150, .1, .7); metal(b, .09, [[520, .2], [1240, .12]], .25); notes(b, [-5, 7], .16, .55, 2, 1.2); echo(b, .2, .3, .3, 2400); }, { peak: .6 });

  /* ---------- niveau 2 : le bruit appelle le silure, la lumière le chasse ---------- */
  const bubbles = (b, at, d, n, f0, f1, v) => { for (let i = 0; i < n; i++) { const t = at + rand() * d, f = f0 + rand() * (f1 - f0); osc(b, t, .05, sweep(f, f * 1.8, .045), dec(.05, .008), v * (.4 + rand() * .6)); } };
  /* le silure ne crie jamais : on n'entend que l'eau qu'il déplace. Trois signes bien différents, dans l'ordre. */
  def('eel_rings', 1.1, b => { for (const [at, f, v] of [[0, 190, 1], [.28, 160, .7], [.56, 135, .5]]) { osc(b, at, .22, sweep(f, f * 1.5, .2), dec(.22, .03), v); noise(b, at + .02, .25, t => Math.sin(Math.PI * t / .25), v * .25, 'bp', 700, 1.5); } echo(b, .17, .35, .3, 1400); }, { peak: .38 });
  def('eel_barbs', .9, b => { for (const [at, f] of [[0, 1500], [.3, 1900]]) { noise(b, at, .42, t => Math.sin(Math.PI * t / .42) ** 1.5, 1, 'bp', sweep(f, f * 2.6, .4), 5); bubbles(b, at, .35, 6, 1200, 2600, .18); } }, { peak: .5 });
  def('eel_bite', 1.2, b => { noise(b, 0, .22, t => Math.min(1, t / .18), .7, 'bp', sweep(200, 1600, .2), 1.2); thud(b, .2, 85, .45, 1.3); noise(b, .2, .9, dec(.9, .01), 1, 'bp', sweep(3200, 300, .7), .7); for (let i = 0; i < 12; i++) noise(b, .22 + i * .016, .012, dec(.012), .45, 'bp', 1100 + rand() * 500, 3); bubbles(b, .35, .7, 22, 200, 900, .2); drive(b, 1.6); }, { peak: .97 });
  def('eel_flee', 1.4, b => { noise(b, 0, 1.3, dec(1.3, .05), 1, 'bp', sweep(1400, 180, 1.2), 1); bubbles(b, .1, 1, 24, 250, 800, .15); thud(b, 0, 70, .3, .7); }, { peak: .6 });
  def('eel_hurt', .8, b => { thud(b, 0, 150, .2, 1); noise(b, 0, .6, dec(.6, .005), 1, 'bp', sweep(2200, 350, .4), .8); for (const at of [.14, .29, .4]) { thud(b, at, 90, .15, .7); noise(b, at, .15, dec(.15), .6, 'bp', 900, 1); } bubbles(b, .1, .6, 14, 300, 1100, .2); }, { peak: .85, var: 2 });
  def('eel_pass', 4.2, b => { const e = t => Math.sin(Math.PI * Math.min(1, t / 4.1)) ** 2; noise(b, 0, 4.1, e, 1, 'lp', sweep(130, 420, 2.2), 1.4); fm(b, 0, 4.1, sweep(34, 46, 4.1), 1.5, 1.2, e, .7); noise(b, .8, 2.6, t => Math.sin(Math.PI * t / 2.6) ** 3, .18, 'bp', sweep(900, 350, 2.6), 2); bubbles(b, 1, 2.6, 16, 180, 500, .1); thud(b, 2.3, 55, .5, .6); }, { peak: .75 });

  def('flare_light', 1.2, b => { noise(b, 0, .06, dec(.06, .001), .7, 'bp', 1600, 2); noise(b, .09, .05, dec(.05), 1, 'hp', 3000); noise(b, .12, 1, t => Math.min(1, t / .12) * (1 - .5 * t), .9, 'bp', sweep(1800, 4200, .4), .8); fm(b, .12, .5, sweep(90, 60, .5), 3.7, 4, dec(.5, .05), .25); }, { peak: .65 });
  def('flare_water', 1.8, b => { noise(b, 0, .3, dec(.3, .005), 1, 'bp', sweep(2600, 600, .25), 1); noise(b, .05, 1.6, dec(1.6, .05), .8, 'hp', sweep(5000, 2200, 1.5)); bubbles(b, .08, 1.4, 30, 500, 1600, .14); thud(b, 0, 110, .15, .5); }, { peak: .6 });
  def('lamp_snap', .5, b => { noise(b, 0, .02, dec(.02, .0005), 1, 'hp', 3500); fm(b, 0, .35, sweep(1400, 380, .3), 1.41, 2.5, dec(.35), .35); metal(b, .01, [[760, .2], [2050, .12]], .2, .7); }, { peak: .5 });
  def('lamp_water', 1.1, b => { thud(b, 0, 130, .18, .9); noise(b, 0, .5, dec(.5, .004), 1, 'bp', sweep(3400, 500, .4), .8); for (let i = 0; i < 16; i++) noise(b, .06 + rand() * .5, .012, dec(.012), .5 * rand(), 'hp', 2500); fm(b, .04, .7, 100, 7.03, 5, dec(.7), .25); bubbles(b, .1, .7, 12, 300, 900, .18); }, { peak: .7 });
  def('mat_step', .22, b => { thud(b, 0, 75 + rand() * 15, .14, .9); noise(b, .01, .15, dec(.15, .01), .6, 'lp', 500 + rand() * 200); bubbles(b, .04, .12, 4, 250, 600, .2); }, { peak: .3, var: 4 });
  def('mat_sink', 2, b => { noise(b, 0, 1.8, t => Math.min(1, t / .5) * Math.max(0, 1 - t / 1.8), 1, 'lp', sweep(700, 160, 1.7)); bubbles(b, .15, 1.6, 34, 180, 700, .22); fm(b, 0, 1.5, sweep(80, 36, 1.5), 1.5, 2, hold(1.5, .3, .6), .25); }, { peak: .55 });
  def('fry_jump', .5, b => { noise(b, 0, .28, dec(.28, .004), 1, 'bp', sweep(900, 3200, .2), 1.2); bubbles(b, 0, .12, 7, 500, 1300, .3); noise(b, .2, .25, t => Math.sin(Math.PI * t / .25), .35, 'bp', 2200, 2); }, { peak: .5, var: 3 });
  def('fry_plop', .4, b => { osc(b, 0, .12, sweep(320, 90, .1), dec(.12, .004), 1); noise(b, .02, .25, dec(.25, .006), .6, 'bp', sweep(2000, 700, .2), 1.2); bubbles(b, .08, .2, 5, 600, 1400, .25); }, { peak: .45, var: 3 });

  /* le scaphandrier : cuivre, plomb et air comprimé */
  def('diver_step', .55, b => { thud(b, 0, 62, .3, 1.2); metal(b, .005, [[176, .25], [423, .14]], .35, .8); bubbles(b, .1, .3, 6, 200, 500, .15); }, { peak: .6, var: 3 });
  def('harpoon', .8, b => { noise(b, 0, .14, dec(.14, .001), 1.2, 'hp', sweep(2400, 900, .14)); thud(b, 0, 150, .14, .9); metal(b, .02, [[1320, .2], [2870, .12]], .3, .7); noise(b, .08, .45, t => Math.sin(Math.PI * t / .45), .4, 'bp', sweep(2600, 1100, .45), 6); }, { peak: .75 });
  def('diver_hurt', 1.1, b => { metal(b, 0, [[510, .35], [1230, .2]], .2); noise(b, .02, 1, hold(1, .02, .5), 1, 'hp', sweep(3800, 2200, 1)); bubbles(b, .1, .8, 20, 300, 1000, .2); voice(b, .05, .3, sweep(130, 90, .3), ['o', 'u'], hold(.3, .02, .15), .5, .3); }, { peak: .65, var: 2 });
  def('diver_die', 2.6, b => { metal(b, 0, [[220, .5], [530, .35], [1180, .18]], 1.1); thud(b, .45, 60, .6, 1.2); noise(b, .45, 1.6, dec(1.6, .05), .7, 'lp', sweep(1100, 120, 1.5)); bubbles(b, .5, 1.9, 60, 150, 900, .2); voice(b, .08, .6, sweep(120, 65, .6), ['o', 'u'], hold(.6, .02, .4), .6, .4); echo(b, .2, .3, .25, 900); }, { peak: .85 });

  /* mesurer l'eau : le mètre se déplie pendant une seconde */
  def('tape_out', 1, b => { noise(b, 0, .98, hold(.98, .05, .08), .3, 'bp', sweep(1600, 3200, .98), 3); for (let at = 0; at < .95; at += .07 - at * .03) noise(b, at, .012, dec(.012), .8, 'bp', 3200, 5); }, { peak: .32 });
  def('tape_done', .6, b => { noise(b, 0, .03, dec(.03), 1, 'bp', 2600, 4); thud(b, 0, 180, .05, .5); notes(b, [2, 9], .09, .35, 3, .8); echo(b, .18, .3, .3, 2600); }, { peak: .45 });
  def('raft_creak', .9, b => { fm(b, 0, .75, t => 130 + 45 * Math.sin(t * 7) + 20 * bi(), 2.4, 3, hold(.75, .1, .3), .5); metal(b, .1 + rand() * .3, [[290, .15], [670, .08]], .3, .7); bubbles(b, .2, .5, 8, 300, 700, .12); }, { peak: .35, var: 3 });
  /* une brassée de câble : la main qui tire, l'acier qui frotte, un cran sur l'anneau */
  def('cable_pull', .2, b => { noise(b, 0, .12, t => Math.sin(Math.PI * Math.min(1, t / .12)), 1, 'bp', sweep(700 + rand() * 300, 1900 + rand() * 500, .12), 3); fm(b, 0, .11, sweep(150 + rand() * 30, 230 + rand() * 40, .11), 2.4, 2, hold(.11, .02, .04), .22); metal(b, .11, [[520 + rand() * 120, .2], [1430 + rand() * 200, .1]], .08, .6); }, { peak: .4, var: 4 });
  /* le montant du lit, puis le tuyau : la façon de dire « je suis là » */
  def('knock3', 1.2, b => { for (const at of [0, .26, .52]) metal(b, at, [[610, .5], [1490, .22]], .22, .9); echo(b, .23, .3, .3, 1600); }, { peak: .5 });

  /* ---------- boucles : sons qui durent tant que le jeu le demande ---------- */
  const L = {};
  const loop = (name, d, make, peak = .5) => { L[name] = { d, make, peak }; };
  loop('breath', 2.4, b => mix(b, S.breath && render('breath'), 0, 1), .45);
  loop('draisine', 2, b => { for (let i = 0; i < 8; i++) { thud(b, i * .25, 70, .16, 1); noise(b, i * .25 + .12, .08, dec(.08), .35, 'bp', 1400, 2); } fm(b, 0, 2, 41, 2, 3, 1, .3); }, .55);
  loop('train', 2, b => { noise(b, 0, 2, 1, .9, 'lp', 220); for (const at of [0, .16, .5, .66, 1, 1.16, 1.5, 1.66]) { thud(b, at, 130, .12, .9); metal(b, at, [[380, .12], [1040, .08]], .1, .7); } fm(b, 0, 2, 33, 1.5, 4, 1, .45); }, .8);
  loop('flood', 3, b => { noise(b, 0, 3, 1, 1, 'lp', 600); noise(b, 0, 3, t => .5 + .4 * Math.sin(t * TAU / 1.5), .4, 'bp', 1800, .8); for (let i = 0; i < 30; i++) drip(b, rand() * 2.9, 300 + rand() * 800, .15); }, .45);
  loop('elevator', 2, b => { fm(b, 0, 2, 74, 2, 2, t => .8 + .2 * Math.sin(t * TAU * 6), .6); for (let i = 0; i < 12; i++) noise(b, i / 6, .02, dec(.02), .4, 'bp', 1900, 5); }, .35);
  loop('rail', 1.5, b => { fm(b, 0, 1.5, 100, 2.02, 2.5, 1, .4); for (let i = 0; i < 20; i++) noise(b, rand() * 1.45, .012, dec(.012), .3 + rand() * .7, 'hp', 3000); }, .3);
  loop('lowair', 1.2, b => { thud(b, 0, 75, .18, 1); thud(b, .22, 62, .2, .7); fm(b, .6, .12, 1180, 1.41, 3, hold(.12, .005, .03), .3); }, .6);

  /* roues sur les joints du rail : deux fois deux coups, puis recommence */
  loop('cart_roll', 1.6, b => { noise(b, 0, 1.6, 1, .5, 'lp', 320); noise(b, 0, 1.6, t => .6 + .4 * Math.sin(t * TAU * 2.5), .15, 'bp', 2400, 5); for (const at of [0, .13, .8, .93]) { thud(b, at, 115, .11, .9); metal(b, at, [[410, .1], [1130, .06]], .09, .7); } }, .45);
  /* le noir : un grondement, une note très haute à peine là, un souffle lent */
  loop('dark_loop', 4, b => { fm(b, 0, 4, 41, 1, 1.6, 1, .55); fm(b, 0, 4, 41.5, 1.5, 1, 1, .35); osc(b, 0, 4, 2637, t => .012 + .01 * Math.sin(t * TAU * .5), 1); noise(b, 0, 4, t => Math.sin(Math.PI * ((t / 2) % 1)) ** 3, .18, 'bp', 420, 3); }, .4);
  /* la porte de l'atelier qui monte : moteur fatigué et chaîne */
  loop('gate_motor', 2, b => { fm(b, 0, 2, 46, 2.02, t => 3 + .6 * Math.sin(t * TAU * 4), 1, .5); noise(b, 0, 2, 1, .16, 'lp', 240); for (let i = 0; i < 8; i++) { metal(b, i * .25, [[880 + (i % 2) * 190, .14], [1910, .07]], .07, .8); thud(b, i * .25, 75, .1, .35); } }, .42);
  loop('flare_loop', 2, b => { noise(b, 0, 2, t => .75 + .25 * Math.sin(t * TAU * 7) * Math.sin(t * TAU * 1.5), 1, 'bp', 3400, .7); for (let i = 0; i < 40; i++) noise(b, rand() * 1.95, .008, dec(.008), rand(), 'hp', 3000); }, .3);
  loop('diver_breath', 3, b => { noise(b, .1, .9, t => Math.sin(Math.PI * t / .9) ** 1.5, 1, 'bp', sweep(1700, 2500, .9), 2.5); noise(b, 1.25, .04, dec(.04), .7, 'bp', 900, 5); bubbles(b, 1.45, 1.2, 30, 200, 700, .35); noise(b, 2.8, .04, dec(.04), .5, 'bp', 1100, 5); }, .42);
  loop('raft_loop', 4, b => { noise(b, 0, 4, t => .45 + .55 * Math.sin(Math.PI * ((t / 2) % 1)) ** 2, .8, 'lp', 550); for (const at of [.3, 2.3]) { fm(b, at, .8, t => 150 + 40 * Math.sin(t * 9), 2.4, 2.5, hold(.8, .15, .35), .12); bubbles(b, at + .6, .6, 8, 350, 800, .1); } for (const at of [1.4, 3.4]) metal(b, at, [[186, .12], [455, .07]], .35, .8); }, .4);
  /* la foule dans l'escalier : des voix basses, aucun mot */
  loop('crowd_loop', 6, b => { const V = ['a', 'e', 'o', 'u', 'an', 'eu']; for (let i = 0; i < 70; i++) { const d = .12 + rand() * .2, at = rand() * (5.9 - d); voice(b, at, d, 90 + rand() * 130, [V[Math.floor(rand() * 6)], V[Math.floor(rand() * 6)]], hold(d, .04, .06), .15 + rand() * .2, .35); } noise(b, 0, 6, 1, .25, 'bp', 420, .8); b.set(filter(b, 'lp', 1700)); }, .32);
  loop('heartbeat', 1, b => { thud(b, 0, 75, .18, 1); thud(b, .24, 62, .2, .7); }, .7);
  loop('steam', 2, b => { noise(b, 0, 2, 1, 1, 'hp', 2600); noise(b, 0, 2, t => .5 + .2 * Math.sin(t * TAU * 3), .5, 'bp', 900, 1); }, .25);

  /* ---------- musiques par code : en attendant les morceaux Suno, et pour les lieux qui n'en auront pas ----------
     Des pas de doubles croches ; les notes sont des demi-tons au-dessus de ré1. null = silence. */
  const _ = null, N = n => 36.71 * 2 ** (n / 12);
  const bassN = (b, at, n, d) => fm(b, at, d, N(n), 1, t => 3.5 * Math.exp(-t * 14) + .6, dec(d, .004), .5);
  const leadN = (b, at, n, d) => { fm(b, at, d, N(n), 2, t => 2.2 * Math.exp(-t * 5) + .7, dec(d, .006), .22); fm(b, at, d, N(n) * 1.006, 1, 1, dec(d, .02), .1); };
  const bellN = (b, at, n, d) => fm(b, at, d, N(n), 3.5, t => 2 * Math.exp(-t * 3), dec(d, .003), .3);
  const kick = (b, at, v = 1) => osc(b, at, .14, sweep(150, 40, .12), dec(.14), .9 * v);
  const snare = (b, at, v = 1) => { noise(b, at, .11, dec(.11), .5 * v, 'bp', 1900, 1); osc(b, at, .06, sweep(220, 140, .06), dec(.06), .35 * v, 'tri'); };
  const tom = (b, at, f, v = 1) => osc(b, at, .2, sweep(f, f * .55, .18), dec(.2), .7 * v);
  const hat = (b, at, v = 1) => noise(b, at, .03, dec(.03), .18 * v, 'hp', 7500);
  const voile = (b, lo, hi) => { b.set(filter(filter(b, 'hp', lo), 'lp', hi)); for (let i = 0; i < 90; i++) noise(b, rand() * (b.length / SR - .1), .006, dec(.006), .1 * rand(), 'hp', 3000); };
  function valse(b, s) {
    const wow = (at, f) => t => f * (1 + .012 * Math.sin(TAU * .55 * (at + t)) + .004 * Math.sin(TAU * 5.3 * (at + t)));
    const note = (at, n, d, v) => fm(b, at, d, wow(at, N(n)), 2, 1.3, hold(d, .02, d * .4), v);
    const basses = [14, 14, 19, 14, 17, 19, 21, 14], accords = [[29, 33], [29, 33], [31, 34], [29, 33], [32, 36], [31, 34], [31, 37], [29, 33]];
    const air = [[[0, 45, 8], [8, 41, 4]], [[0, 38, 12]], [[0, 43, 8], [8, 46, 4]], [[0, 45, 12]], [[0, 48, 4], [4, 46, 4], [8, 44, 4]], [[0, 43, 8], [8, 41, 4]], [[0, 40, 4], [4, 43, 4], [8, 49, 4]], [[0, 50, 12]]];
    for (let m = 0; m < 8; m++) { const t0 = m * 12 * s; note(t0, basses[m], s * 3.5, .4); for (const k of [4, 8]) for (const n of accords[m]) note(t0 + k * s, n, s * 2, .09);
      for (const [k, n, d] of air[m]) note(t0 + k * s, n, d * s, .28); }
  }
  const MUSIC = {
    boss: { bpm: 150, bars: 4, vol: 1, make(b, s) {
      const bass = [12, 12, 24, 12, 13, 12, 24, 12, 12, 12, 24, 12, 18, 17, 15, 13];
      const lead = [[48, _, 49, _, 48, _, _, _, 54, _, 53, _, _, _, _, _], [48, _, 49, _, 51, _, 49, _, 48, _, _, _, 47, _, _, _]];
      for (let i = 0; i < 64; i++) { const at = i * s, k = i % 16; bassN(b, at, bass[k] + (i >= 48 ? -2 : 0), s * 1.2);
        const l = lead[(i >> 4) % 2][k]; if (l !== _) leadN(b, at, l, s * 2.6);
        if (k % 4 === 0 || k === 10) kick(b, at); if (k === 4 || k === 12) snare(b, at); hat(b, at, i % 2 ? .5 : 1);
        if (i >= 56) tom(b, at, 230 - (i - 56) * 18, .8); }
    } },
    boss_dark: { bpm: 150, bars: 4, vol: .75, make(b, s) {                // la phase dans le noir : même pas, presque rien
      for (let i = 0; i < 64; i++) { const at = i * s, k = i % 16;
        if (k % 8 === 0 || k === 10) kick(b, at, .9); if (i % 4 === 0) bassN(b, at, [12, 12, 13, 10][i >> 4], s * 3.5);
        if (k === 14) tom(b, at, 110, .5); }
      fm(b, 0, 64 * s, N(36), 1.003, .8, hold(64 * s, .4, .4), .07); leadN(b, 24 * s, 49, s * 7); leadN(b, 56 * s, 48, s * 7);
      echo(b, s * 3, .4, .35, 1400);
    } },
    /* la valse de la foire : trop lente, sur un haut-parleur à manivelle qui fatigue */
    waltz: { bpm: 66, bars: 8, steps: 12, vol: .75, make(b, s) { valse(b, s); voile(b, 500, 2600); } },
    waltz_far: { bpm: 66, bars: 8, steps: 12, vol: .3, make(b, s) { valse(b, s); voile(b, 350, 850); echo(b, .37, .55, .7, 800); } },
    wet: { bpm: 84, bars: 4, vol: .8, make(b, s) {                        // l'escalier et les matelas
      for (let i = 0; i < 64; i++) { const at = i * s, k = i % 16;
        if (k === 0 || k === 6 || k === 11) bassN(b, at, [12, 8, 10, 7][i >> 4], s * (k === 0 ? 5 : 3));
        if (k === 0 || k === 10) kick(b, at, .8); if (k === 8) snare(b, at, .6); if (k % 4 === 2) hat(b, at, .5);
        if (k === 4 || k === 13) bellN(b, at, [43, 46, 39, 41][(i >> 4)] + (k === 13 ? -5 : 0), s * 5); }
      fm(b, 0, 64 * s, N(24), 1.004, 1.2, hold(64 * s, .8, .8), .09); echo(b, s * 3, .45, .35, 1900);
    } },
    garden: { bpm: 76, bars: 4, vol: .75, make(b, s) {                    // l'arbre : chaud, et pas tout à fait normal
      const chords = [[15, 22, 31, 34], [17, 24, 33, 36], [15, 22, 31, 33], [13, 20, 29, 36]];
      chords.forEach((c, j) => { const at = j * 16 * s; bassN(b, at, c[0], s * 12); c.slice(1).forEach(n => fm(b, at, 17 * s, N(n + 12), 1, .7, hold(17 * s, 1, .9), .07));
        [0, 3, 6, 10, 13].forEach((k, i) => fm(b, at + k * s, s * 4, N(c[(i * 3 + j) % 4] + 24), 4, t => 1.3 * Math.exp(-t * 9), dec(s * 4, .004), .16)); });
      echo(b, s * 3, .4, .35, 2800);
    } },
    eel_boss: { bpm: 100, bars: 4, vol: 1, make(b, s) {                   // lourd, à contretemps, avec des trous : on guette l'eau
      for (let i = 0; i < 64; i++) { const at = i * s, k = i % 16, bar = i >> 4; if (bar === 3 && k >= 8 && k < 14) continue;
        if ([0, 3, 6, 10].includes(k)) bassN(b, at, [5, 5, 6, 3][bar] + (k === 10 ? 1 : 0), s * 2.6);
        if (k === 0 || k === 3) kick(b, at, 1); if (k === 8) { snare(b, at, 1); tom(b, at, 90, 1); }
        if (k % 2 === 0) noise(b, at, .05, dec(.05, .006), k % 4 ? .1 : .18, 'bp', 1300, 3);
        if (k === 0 && bar % 2 === 0) for (const n of [29, 30, 36]) fm(b, at, s * 10, N(n), 1, t => 3.5 * Math.min(1, t * 3), hold(s * 10, .12, .5), .1); }
      for (let i = 60; i < 64; i++) tom(b, i * s, 150 - (i - 60) * 20, .9); echo(b, s * 3, .3, .25, 1200);
    } },
    nation: { bpm: 112, bars: 4, vol: .9, make(b, s) {                    // marche : le rail frappé à chaque mesure
      for (let i = 0; i < 64; i++) { const at = i * s, k = i % 16;
        if (i % 2 === 0) bassN(b, at, k < 8 ? 10 : [10, 10, 13, 9][i >> 4], s * 1.6);
        if (k % 4 === 0) kick(b, at); if (k === 4 || k === 12 || k === 14 || k === 15) snare(b, at, k > 12 ? .5 : .9);
        if (k === 0) metal(b, at, RAIL, .8, .28);
        if (k === 8 && (i >> 4) % 2) leadN(b, at, 41, s * 7); if (k === 0 && i >> 4 === 2) leadN(b, at, 44, s * 12); }
    } },
    outside: { bpm: 72, bars: 4, vol: .7, make(b, s) {                    // la neige : une cloche désaccordée, un cœur lent
      fm(b, 0, 64 * s, N(14), 1.004, 1.4, hold(64 * s, 1.5, 1.5), .16);
      [[0, 50], [7, 53], [12, 52], [24, 48], [32, 50], [39, 57], [44, 55], [56, 53]].forEach(([i, n]) => bellN(b, i * s, n, s * 9));
      for (let i = 0; i < 64; i += 16) { kick(b, i * s, .7); kick(b, (i + 3) * s, .4); }
      echo(b, s * 6, .35, .35, 2500);
    } },
    den: { bpm: 80, bars: 4, vol: .8, make(b, s) {                        // la tanière : pas de mélodie, seulement l'attente
      const d = 64 * s; fm(b, 0, d, N(12), 1, t => 1.5 + Math.sin(TAU * t / d), hold(d, 1, 1), .25); fm(b, 0, d, N(13), 1.005, 1, t => .5 - .5 * Math.cos(TAU * t / d), .14);
      for (let i = 0; i < 64; i += 8) { kick(b, i * s, .8); kick(b, (i + 2) * s, .5); }
      tom(b, 30 * s, 90, .7); tom(b, 62 * s, 80, .7);
    } },
    run: { bpm: 130, bars: 4, vol: .9, make(b, s) {                       // secours si le morceau choisi ne charge pas
      for (let i = 0; i < 64; i++) { const at = i * s, k = i % 16; if (i % 2 === 0) bassN(b, at, [12, 12, 8, 10][i >> 4] + (k === 6 ? 12 : 0), s * 1.7);
        if (k % 8 === 0 || k === 10) kick(b, at); if (k % 8 === 4) snare(b, at); if (i % 2 === 0) hat(b, at);
        if (k % 4 === 0) leadN(b, at, [36, 39, 43, 41][(i >> 2) % 4], s * 3); }
    } },
  };
  function renderMusic(name) {
    const m = MUSIC[name]; if (!m) return null;
    const key = 'music:' + name;
    if (!cache.has(key)) {
      seed = seedOf(key); const s = 60 / m.bpm / 4, b = buf(m.bars * (m.steps || 16) * s + 1);
      m.make(b, s);
      const n = Math.round(m.bars * (m.steps || 16) * s * SR), out = b.slice(0, n);
      for (let i = n; i < b.length; i++) out[i - n] += b[i];                // la queue revient au début : boucle sans trou
      cache.set(key, finish(out, .8 * m.vol, { fade: 0, bits: 11 }));
    }
    return cache.get(key);
  }

  /* ---------- ambiances : une boucle de fond et des bruits isolés, l'écho du lieu, le niveau de la musique ---------- */
  const bed = (b, list) => list.forEach(([type, freq, q, vol, lfo = 0, depth = 0, ph = 0]) => { const d = b.length / SR; noise(b, 0, d, t => 1 - depth + depth * (.5 + .5 * Math.sin(TAU * (lfo * t + ph))), vol, type, freq, q); });
  const drone = (b, f, vol, ratio = 1.005, ix = 1.2) => { const d = b.length / SR, hz = Math.round(f * d) / d; fm(b, 0, d, hz, 1, ix, 1, vol); fm(b, 0, d, hz + 2 / d, ratio, ix * .6, 1, vol * .6); };
  const AMB = {
    quai: { d: 8, music: .45, echo: [.19, .32, .22], hits: [['drop', 2, 6, .5], ['ladder', 7, 16, .2]],
      make: b => { drone(b, 49, .12); bed(b, [['bp', 420, .7, .35, .25, .5], ['lp', 180, .7, .6]]);
        for (let t = 0; t < 8; t += 1.6) { thud(b, t, 62, .32, .9); noise(b, t + .42, .6, x => Math.sin(Math.PI * x / .6), .16, 'bp', 700, 1.4); }        // la pompe
        for (let i = 0; i < 32; i++) noise(b, i * .25 + .06, .03, dec(.03), .06 + (i % 4 ? 0 : .04), 'bp', 2100, 4); } },                                    // les huit Vélib'
    pompe: { d: 8, music: .45, echo: [.27, .45, .35], hits: [['drop', 1, 3.5, .8], ['creak', 8, 18, .35]],
      make: b => { drone(b, 41, .2, 1.51); bed(b, [['lp', 140, .7, .8, .25, .3], ['bp', 900, 2, .12, .375, .7]]); for (let t = .3; t < 8; t += 2) thud(b, t, 48, .5, .8); } },
    barrage: { d: 9, music: .65, echo: [.23, .3, .2], hits: [['creak', 4, 10, .4], ['drop', 3, 9, .4], ['rat', 7, 15, .5]],
      make: b => { drone(b, 55, .08); bed(b, [['bp', 520, 3, .5, 2 / 9, .8], ['bp', 1350, 6, .2, 3 / 9, .9, .4], ['lp', 200, .7, .4]]); } },
    noye: { d: 8, music: .7, echo: [.34, .5, .38], hits: [['drop', .5, 2.2, .7], ['rat', 4, 10, .5], ['chatter', 9, 20, .25]],
      make: b => { drone(b, 36.7, .18, 1.01); bed(b, [['lp', 500, .7, .4, .25, .6], ['bp', 1100, 1.5, .18, .5, .9, .3], ['bp', 2600, 3, .06, .625, 1]]); for (let i = 0; i < 26; i++) drip(b, rand() * 7.8, 250 + rand() * 500, .07); } },
    vincennes: { d: 10, music: .85, echo: [.41, .48, .4], hits: [['creak', 5, 12, .5], ['chatter', 6, 14, .35], ['drop', 3, 8, .4], ['clang', 18, 35, .12]],
      make: b => { drone(b, 32.7, .22, 1.5, 2); bed(b, [['lp', 260, .7, .7, .2, .5], ['bp', 760, 8, .2, .1, 1], ['bp', 1900, 10, .05, .3, 1, .5]]); } },
    atelier: { d: 8, music: .8, echo: [.17, .3, .2], hits: [['creak', 4, 9, .4], ['spark', 5, 12, .25], ['ladder', 6, 14, .25]],
      make: b => { drone(b, 50, .2, 2.01, .8); bed(b, [['lp', 300, .7, .5], ['bp', 3200, 4, .05, .5, .8]]); for (let t = 0; t < 8; t += .8) noise(b, t, .05, dec(.05), .14, 'bp', 1500, 5); } },
    puits: { d: 8, music: .7, echo: [.38, .55, .45], hits: [['drop', .4, 1.6, .8], ['creak', 7, 15, .3]],
      make: b => { drone(b, 43.6, .2); bed(b, [['lp', 700, .7, .35, .25, .4], ['bp', 320, 5, .3, .375, .8]]); for (let i = 0; i < 40; i++) drip(b, rand() * 7.8, 600 + rand() * 900, .05); } },
    dehors: { d: 12, music: .55, echo: [.09, .1, .08], hits: [['creak', 6, 13, .35], ['bat', 8, 18, .35], ['clang', 20, 40, .08]],
      make: b => { bed(b, [['bp', 380, 1.2, .9, 1 / 6, .7], ['bp', 720, 5, .35, 1 / 4, .9, .3], ['bp', 1650, 9, .12, 5 / 12, 1, .7], ['hp', 5000, .7, .05, 1 / 3, .6], ['lp', 130, .7, .6, 1 / 12, .4]]); } },
    taniere: { d: 9, music: .25, echo: [.21, .4, .3], hits: [['drop', 3, 9, .5], ['chatter', 7, 15, .2]],
      make: b => { drone(b, 34.6, .3, 1.02, 2.5); bed(b, [['lp', 120, .7, .8]]);
        for (const at of [.3, 4.8]) { noise(b, at, 1.6, x => Math.sin(Math.PI * x / 1.6) ** 2, .5, 'bp', 330, 2); noise(b, at + 2, 1.9, x => Math.sin(Math.PI * x / 1.9) ** 2, .65, 'bp', 190, 2); } } },   // quelque chose dort
    nation: { d: 8, music: .8, echo: [.29, .35, .28], hits: [['clang', 7, 15, .3], ['steam', 5, 12, .3], ['megaphone', 16, 30, .18]],
      make: b => { drone(b, 55, .2, 2, 1.5); bed(b, [['lp', 250, .7, .5], ['bp', 2200, 2, .07, .25, .5]]); for (let t = 0; t < 8; t += 1) thud(b, t, 55, .2, .45); } },
    /* niveau 2 */
    foire: { d: 9, music: 1, echo: [.11, .15, .1], hits: [['creak', 5, 12, .3], ['chain', 9, 20, .15], ['megaphone', 20, 40, .12]],
      make: b => { bed(b, [['bp', 340, 1, .5, 2 / 9, .6], ['bp', 1900, 8, .05, 1 / 3, 1], ['lp', 160, .7, .4]]); drone(b, 55, .05); } },
    infirmerie: { d: 8, music: .2, echo: [.07, .2, .1], hits: [['drop', 3, 7, .4], ['creak', 9, 18, .2]],
      make: b => { drone(b, 58, .1, 1.01, .5); bed(b, [['lp', 220, .7, .3]]); for (let t = 0; t < 8; t += 1) noise(b, t, .015, dec(.015), .09, 'bp', 2400, 6); } },
    pente: { d: 9, music: .8, echo: [.31, .46, .35], hits: [['drop', .8, 3, .7], ['rat', 6, 14, .35], ['eel_rings', 8, 18, .35]],
      make: b => { drone(b, 38.9, .2); bed(b, [['lp', 420, .7, .45, 1 / 9, .5], ['bp', 1250, 2, .14, 1 / 3, .9]]); for (let i = 0; i < 20; i++) drip(b, rand() * 8.8, 300 + rand() * 500, .06); } },
    escalier: { d: 12, music: .75, echo: [.4, .5, .4], hits: [['cough', 4, 9, .35], ['drop', 2, 6, .4], ['creak', 6, 12, .3], ['splash', 9, 18, .18]],
      make: b => { drone(b, 41, .12); bed(b, [['lp', 500, .7, .5, 1 / 6, .9], ['bp', 850, 1.5, .2, 1 / 6, 1, .2], ['bp', 420, .9, .12, 1 / 4, .4]]); } },   // l'eau monte et redescend
    matelas: { d: 8, music: .75, echo: [.33, .48, .36], hits: [['drop', 1, 3, .6], ['rat', 5, 11, .4], ['eel_rings', 7, 15, .3]],
      make: b => { drone(b, 36.7, .15); bed(b, [['lp', 380, .7, .5, .25, .7], ['bp', 900, 2.5, .12, .625, 1]]); for (let i = 0; i < 18; i++) drip(b, rand() * 7.8, 220 + rand() * 300, .09); } },
    vanne: { d: 8, music: .85, echo: [.19, .4, .3], hits: [['steam', 5, 11, .3], ['hit_metal', 4, 10, .25], ['drop', 2, 5, .5]],
      make: b => { drone(b, 46, .24, 2.01, 1.6); bed(b, [['bp', 190, 6, .5], ['bp', 2800, 3, .06, .375, .8], ['lp', 300, .7, .4]]); for (let t = 0; t < 8; t += 2) thud(b, t, 52, .4, .4); } },
    jardin: { d: 10, music: .9, echo: [.15, .25, .18], hits: [['drop', 1.5, 5, .5], ['bat', 8, 16, .25], ['creak', 6, 13, .3]],
      make: b => { bed(b, [['bp', 3100, 1, .16, .2, .7], ['bp', 5200, 3, .05, .5, 1, .3], ['bp', 700, 1, .12, .1, .5]]); drone(b, 100, .09, 2, .4);      // les projecteurs et les feuilles
        for (let i = 0; i < 20; i++) noise(b, rand() * 9.6, .25, t => Math.sin(Math.PI * t / .25), .08, 'hp', 3500); } },
    bassin: { d: 9, music: .5, echo: [.36, .45, .38], hits: [['drop', 1, 4, .8], ['creak', 8, 16, .25]],
      make: b => { drone(b, 43.6, .1); bed(b, [['lp', 300, .7, .4, 1 / 9, .6], ['bp', 620, 2, .1, 2 / 9, 1]]); } },
    radeau: { d: 12, music: .9, echo: [.45, .52, .45], hits: [['drop', 2, 7, .7], ['raft_creak', 5, 12, .35]],
      make: b => { drone(b, 30, .1, 1.01, .8); bed(b, [['lp', 200, .7, .4, 1 / 12, .6], ['bp', 480, 2, .07, 1 / 4, 1]]); } },                             // presque rien : c'est la règle
    bastille: { d: 8, music: .7, echo: [.28, .4, .3], hits: [['drop', 2, 5, .5]],
      make: b => { drone(b, 110, .1, 2, .5); bed(b, [['bp', 600, .8, .25, 1 / 4, .7], ['bp', 2400, 2, .06, 3 / 8, .8]]); } },
  };

  /* ---------- rendu ---------- */
  const cache = new Map();
  const seedOf = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 2147483000; return h + 1; };
  function render(name, v = 0) {
    name = ALIAS[name] || name;
    const def = S[name]; if (!def) return null;
    const key = name + '#' + v;
    if (!cache.has(key)) {
      const keep = seed; seed = seedOf(key);
      const b = buf(def.d); def.make(b);
      cache.set(key, finish(b, def.o.peak ?? .8, def.o));
      seed = keep;
    }
    return cache.get(key);
  }
  /* une boucle propre : la fin se fond dans le début */
  function seamless(x, f = .25) {
    const n = Math.round(f * SR), out = x.slice(0, x.length - n);
    for (let i = 0; i < n; i++) { const u = i / n; out[i] = x[i] * Math.sin(u * Math.PI / 2) + x[x.length - n + i] * Math.cos(u * Math.PI / 2); }
    return out;
  }
  function renderLoop(name) {
    const d = L[name]; if (!d) return null;
    const key = 'loop:' + name;
    if (!cache.has(key)) { seed = seedOf(key); const b = buf(d.d); d.make(b); cache.set(key, finish(b, d.peak, { fade: 0 })); }
    return cache.get(key);
  }
  function renderAmb(name) {
    const d = AMB[name]; if (!d) return null;
    const key = 'amb:' + name;
    if (!cache.has(key)) { seed = seedOf(key); const b = buf(d.d + .5); d.make(b); cache.set(key, finish(seamless(b, .5), .5, { fade: 0, bits: 11 })); }
    return cache.get(key);
  }

  /* plusieurs noms pour un même son : ceux du jeu, des animations et de l'ancienne version */
  const ALIAS = { knife: 'wrench', drip: 'drop', rung: 'ladder', step_water: 'stepwater', crate_break: 'crate', plank_creak: 'creak',
    take_weapon: 'weapon', take_heart: 'heart', mask_on: 'mask', ui_ok: 'select', ui_pause: 'pause', die_bat: 'bat', die_rat: 'rat', die_shield: 'die_gunner', die_sniper: 'die_gunner' };

  return {
    SR, render, renderLoop, renderAmb, renderMusic, AMB, MUSIC, ALIAS,
    names: Object.keys(S), loops: Object.keys(L),
    variants: n => S[ALIAS[n] || n]?.o.var || 1,
    has: n => !!S[ALIAS[n] || n],
    tools: { buf, osc, fm, noise, mix, drive, echo, crush, finish, seamless, metal, thud, drip, dec, hold, sweep, filter, RAIL, seed: s => { seed = s; }, rand },
  };
})();
if (typeof module !== 'undefined') module.exports = SONS;
