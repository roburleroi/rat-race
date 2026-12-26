/* Moteur son de Sous Paris. Les bruitages et ambiances sont de vrais enregistrements (banque.mp3, table banque.js, chargée avant) ;
   sons.js (chargé avant) fournit les musiques, les jingles, l'interface, et le secours si la banque n'arrive pas.
   Musiques d'accueil et des niveaux : morceaux choisis par Robur (Suno, offre gratuite : prototype seulement, pas d'usage commercial).
   Mêmes fonctions qu'avant (init, play, music, pause, toggle, muted, info, scene) ; un nom inconnu reste sans effet.
   Réglages du joueur : SND.regler('bruitages' | 'musique', oui/non) et SND.reglages. */
'use strict';
const SND = (() => {
  const TRACK_VOL = .42;                                  // sous les bruitages
  let ac = null, master, musicBus, sfxBus, ambBus, duckBus, noiseBuf, timer = null, echoIn, echoDelay, echoFb, echoWet;
  let muted = false, theme = null, paused = false;
  try { muted = localStorage.getItem('rg_mute') === '1'; } catch (e) {}
  const reglages = { bruitages: true, musique: true };     // gardés d'une partie à l'autre
  for (const k in reglages) try { reglages[k] = localStorage.getItem('rg_' + k) !== '0'; } catch (e) {}
  /* Demande de Robur (24/12) : la musique du niveau devant, des tirs et des morts discrets, rien d'autre ;
     une autre musique pendant les boss. Mettre TOUS à true remet bruitages, ambiances et thèmes de lieu. */
  const TOUS = false;
  const DE_BOSS = /(?!)/;                                 // jamais de musique par code : seulement les morceaux de Robur
  const CODE_VOL = TOUS ? .32 : .55;                      // les thèmes de boss aussi forts que le morceau du niveau
  let sfxOut = null;
  /* les morceaux : téléchargés tout de suite, décodés au premier geste du joueur.
     Seuls les morceaux de Robur jouent. Si l'un d'eux ne se décode pas (téléphone à court de mémoire), il est lu en direct :
     jamais une musique par code à la place. */
  const piste = (f, vol = 1, once = 0) => ({ url: `music/${f}-16bits.mp3`, vol, once });   // once : joue une fois, ce nombre de secondes, puis s'éteint
  const TRACKS = { title: { url: 'music/accueil-sous-paris-16bits.mp3', vol: 1 }, run: { url: 'music/metro-run-16bits-sombre.mp3', vol: 1 }, refuge: piste('refuge', .92), tunnels: piste('tunnels-noyes'), boss: piste('boss', 1.2), mort: piste('mort', 1.05, 15), victoire: piste('victoire', 1, 20) };
  const AUTRE = { boss_dark: 'boss', eel_boss: 'boss', silence: null };                  // anciens noms
  /* téléchargé une fois ; décodé seulement quand on en a besoin : un téléphone manque vite de mémoire */
  const charger = n => TRACKS[n].data ??= fetch(TRACKS[n].url).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  let fond = null;                                        // la musique du niveau : elle reste décodée pendant un boss
  charger('title');
  let trackSrc = null, trackName = null, trackBus = null, synthSrc = null, synthName = null, synthT0 = 0;

  /* ---------- iPhone et iPad ----------
     Le bouton silencieux coupe le son des pages web, sauf si la page se déclare comme un lecteur :
     navigator.audioSession quand il existe, et toujours un fichier muet lu en boucle, lancé par un vrai toucher. */
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  let muet = null, muetEtat = IOS ? 'attente' : 'inutile', horloge = 0, essais = 0, probe = null, probeData = null, signalAt = -9;
  function lecteur() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
    if (!IOS) return;
    if (!muet) { muet = document.createElement('audio'); muet.src = 'silence.mp3'; muet.loop = true; muet.preload = 'auto'; muet.setAttribute('playsinline', ''); muet.setAttribute('x-webkit-airplay', 'deny'); muet.disableRemotePlayback = true; }
    if (muet.paused) { const p = muet.play(); if (p) p.then(() => { muetEtat = 'ok'; if (paused) muet.pause(); }).catch(e => { muetEtat = e.name; }); }
  }
  /* appelé à chaque toucher, clic ou touche : c'est le seul moment où un téléphone accepte de lancer le son */
  function geste() {
    if (paused) return;
    lecteur();
    if (ac && ac.state === 'closed') oublier();
    init();
    /* le contexte dit parfois « running » alors que son horloge est arrêtée : on en refait un au toucher suivant */
    const c = ac; if (!c) return;
    directs();
    if (horloge) { if (horloge === c && essais < 3) { essais++; horloge = 0; oublier(); init(); } return; }
    const t = c.currentTime; setTimeout(() => { horloge = c === ac && !paused && !document.hidden && c.currentTime === t ? c : 0; }, 1500);
  }
  function oublier() {
    const c = ac; clearInterval(timer); running.clear(); hits = [];
    ac = null; trackSrc = synthSrc = ambSrc = null; trackName = synthName = null; voices = 0; signalAt = -9;
    for (const k in enCours) enCours[k] = 0; for (const k in dernier) delete dernier[k];
    for (const k in last) delete last[k];
    try { c.close().catch(() => {}); } catch (e) {}
  }
  /* pour la pause : ce que le jeu envoie, en clair */
  function etat() {
    if (muted) return ['COUPÉ. TOUCHE LA NOTE EN HAUT.', false];
    if (!reglages.musique) return [reglages.bruitages ? 'MUSIQUE COUPÉE' : 'MUSIQUE ET BRUITAGES COUPÉS', true];
    if (!ac) return ['EN ATTENTE D’UN TOUCHER', false];
    if (TRACKS[theme] && TRACKS[theme].failed && TRACKS[theme].el?.paused) return ['MUSIQUE NON CHARGÉE', false];
    return performance.now() / 1000 - signalAt < 4 ? ['ACTIF', true] : ['BLOQUÉ', false];
  }
  function init() {
    if (ac) { if (ac.state !== 'running' && !paused) ac.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    const comp = ac.createDynamicsCompressor();           // explosion + tirs en même temps : pas de saturation
    comp.threshold.value = -14; comp.knee.value = 6; comp.ratio.value = 12; comp.attack.value = .002; comp.release.value = .18;
    comp.connect(ac.destination);
    probe = ac.createAnalyser(); probe.fftSize = 1024; probeData = new Uint8Array(1024); comp.connect(probe);
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(comp);
    duckBus = ac.createGain(); duckBus.connect(master);   // tout ce qui s'efface derrière un gros son
    musicBus = ac.createGain(); musicBus.gain.value = reglages.musique ? CODE_VOL : 0; musicBus.connect(duckBus);
    trackBus = ac.createGain(); trackBus.gain.value = reglages.musique ? TRACK_VOL : 0; trackBus.connect(duckBus);
    ambBus = ac.createGain(); ambBus.gain.value = .5; ambBus.connect(duckBus);
    sfxOut = ac.createGain(); sfxOut.gain.value = reglages.bruitages ? 1 : 0; sfxOut.connect(master);   // tout ce qui n'est pas musique
    sfxBus = ac.createGain(); sfxBus.gain.value = TOUS ? .62 : .4; sfxBus.connect(sfxOut);
    /* l'écho du lieu */
    echoIn = ac.createGain(); echoDelay = ac.createDelay(1); echoFb = ac.createGain(); echoWet = ac.createGain();
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900;
    echoIn.gain.value = 1; echoDelay.delayTime.value = .2; echoFb.gain.value = .25; echoWet.gain.value = .12;
    echoIn.connect(echoDelay); echoDelay.connect(lp); lp.connect(echoFb); echoFb.connect(echoDelay); lp.connect(echoWet); echoWet.connect(master);
    if (TOUS) sfxBus.connect(echoIn);                      // sans écho : chaque tir reste net et court
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(schedule, 120);
    if (paused) ac.suspend();
    if (theme) decode(theme); syncTrack(); loadBank(); warmup();
    if (ambName) { const a = ambName; ambName = null; amb(a); }
  }
  /* lecture directe du fichier, sans le décoder d'avance */
  function direct(name, oui) {
    const t = TRACKS[name];
    if (!oui) { if (t.el) t.el.pause(); return; }
    if (!t.el || t.ac !== ac) { if (t.el) t.el.pause(); t.el = new Audio(t.url); t.el.loop = !t.once; if (t.once) t.el.ontimeupdate = () => { if (t.el.currentTime > t.once) t.el.pause(); }; t.el.setAttribute('playsinline', ''); t.ac = ac; ac.createMediaElementSource(t.el).connect(trackBus); }
    if (t.once && t.el.currentTime > t.once) return;
    if (t.el.paused && !paused) { const p = t.el.play(); if (p) p.catch(() => {}); }        // refusé hors d'un toucher : geste() réessaie
  }
  const directs = () => { for (const k in TRACKS) if (TRACKS[k].failed) direct(k, k === theme && !paused); };
  function decode(name) {
    const t = TRACKS[name];
    if (!ac || !t || t.buf || t.busy || t.failed) return;
    t.busy = true;
    const fail = () => { t.busy = false; t.failed = true; syncTrack(); };   // on le lira en direct
    const ok = buf => { t.busy = false; if (name === theme || name === fond) t.buf = buf; syncTrack(); };
    charger(name).then(data => {
      if (!data) return fail();
      const direct = () => ac.decodeAudioData(data.slice(0), ok, fail);
      /* à 32 kHz : un tiers de mémoire en moins sur téléphone. Si le navigateur refuse, décodage normal */
      try { const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext; new Off(2, 1, 32000).decodeAudioData(data.slice(0), ok, direct); } catch (e) { direct(); }
    });
  }

  /* ---------- échantillons ---------- */
  const buffers = new Map();
  function toBuffer(key, make) {
    let b = buffers.get(key);
    if (!b) {
      const x = make(); if (!x) return null;
      b = ac.createBuffer(1, x.length, SONS.SR); b.getChannelData(0).set(x); buffers.set(key, b);
    }
    return b;
  }
  /* ---------- les vrais enregistrements ----------
     Un son présent dans la banque remplace sa version par code, qui reste le secours tant que le fichier n'est pas arrivé (ou s'il manque). */
  const BANK = typeof BANQUE !== 'undefined' ? BANQUE : null;
  const bankData = BANK && fetch(BANK.url).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  const bankN = {};                                       // nom -> nombre de variantes chargées
  let bankState = BANK ? 'attente' : 'absente';
  const inBank = key => bankState !== 'absente' && !!BANK.sons[key];
  function loadBank() {
    if (!BANK || bankState === 'ok') return;
    const fail = () => { if (bankState === 'ok') return; bankState = 'absente'; warmup(); };
    bankData.then(data => {
      if (!data) return fail();
      let dec = ac;                                       // à 22 050 Hz si possible : deux fois moins de mémoire
      try { const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext; dec = new Off(1, 1, BANK.sr); } catch (e) {}
      dec.decodeAudioData(data, useBank, fail);
    }).catch(fail);
  }
  function useBank(all) {
    const d = all.getChannelData(0), k = all.sampleRate / BANK.sr;
    let m = 0;                                            // le repère dit de combien le décodeur a décalé le fichier
    for (let i = 1, end = Math.min(d.length, (BANK.mark + 1800) * k); i < end; i++) if (Math.abs(d[i]) > Math.abs(d[m])) m = i;
    const off = m - BANK.mark * k;
    for (const [key, list] of Object.entries(BANK.sons)) {
      if (!utile(key)) continue;                          // moins de mémoire
      const solo = key.startsWith('loop:') || key.startsWith('amb:');
      list.forEach(([pos, len], i) => {
        const a = Math.max(0, Math.round(pos * k + off)), b = ac.createBuffer(1, Math.round(len * k), all.sampleRate);
        b.getChannelData(0).set(d.subarray(a, a + b.length));
        buffers.set(solo ? key : key + '#' + i, b);
      });
      if (!solo) { bankN[key] = list.length; for (let v = list.length; v < SONS.variants(key); v++) buffers.delete(key + '#' + v); }
    }
    bankState = 'ok';
    /* ce qui tournait déjà en version par code passe à l'enregistrement */
    for (const [name, s] of [...running]) if (BANK.sons['loop:' + name]) { const vol = s.gain_.gain.value; fadeOut(s); running.delete(name); loop(name, true, vol); }
    if (ambName && BANK.sons['amb:' + ambName]) { const a = ambName; ambName = null; amb(a); }
  }
  const variants = name => bankN[name] || SONS.variants(name);

  /* on calcule les sons par petits paquets, sans figer l'image */
  function warmup() {
    const first = ['pistol', 'smg', 'shotgun', 'jump', 'land', 'hit', 'die', 'hurt', 'wrench', 'reload', 'ready', 'boom', 'roar', 'throw', 'pickup'];
    const jobs = [...new Set([...first, ...SONS.names])].filter(n => utile(n) && !inBank(n)).flatMap(n => Array.from({ length: SONS.variants(n) }, (_, v) => () => toBuffer(n + '#' + v, () => SONS.render(n, v))));
    for (const n of Object.keys(SONS.MUSIC)) if (!TRACKS[n] && !L2_MUSIC.includes(n) && (TOUS || DE_BOSS.test(n))) jobs.push(() => toBuffer('music:' + n, () => SONS.renderMusic(n)));
    for (const n of SONS.loops) if (TOUS && !inBank('loop:' + n)) jobs.push(() => toBuffer('loop:' + n, () => SONS.renderLoop(n)));   // prêts avant d'y arriver : pas d'à-coup en jeu
    for (const n of ORDER) if (TOUS && !inBank('amb:' + n)) jobs.push(() => toBuffer('amb:' + n, () => SONS.renderAmb(n)));
    run(jobs);
  }
  /* le niveau 2 n'est préparé que lorsqu'on y arrive : moins de mémoire prise au niveau 1 */
  const L2_MUSIC = ['waltz', 'waltz_far', 'wet', 'garden', 'eel_boss'];
  let warmed2 = false;
  function warmup2() {
    if (warmed2) return; warmed2 = true;
    run([...L2_MUSIC.filter(n => TOUS || DE_BOSS.test(n)).map(n => () => toBuffer('music:' + n, () => SONS.renderMusic(n))), ...Object.keys(SONS.AMB).filter(n => TOUS && !ORDER.includes(n) && !inBank('amb:' + n)).map(n => () => toBuffer('amb:' + n, () => SONS.renderAmb(n)))]);
  }
  function run(jobs) {
    (function next() {
      const t0 = performance.now();
      while (jobs.length && performance.now() - t0 < 6) jobs.shift()();
      if (jobs.length) setTimeout(next, 30);
    })();
  }
  function source(buffer, bus, vol, { rate = 1, pan = 0, loop = false, at = 0, offset = 0 } = {}) {
    const s = ac.createBufferSource(); s.buffer = buffer; s.loop = loop; s.playbackRate.value = rate;
    const g = ac.createGain(); g.gain.value = vol; s.connect(g);
    let out = g;
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    out.connect(bus); s.start(ac.currentTime + at, offset); s.gain_ = g;
    return s;
  }
  const fadeOut = (s, t = .4) => { s.gain_.gain.setTargetAtTime(0, ac.currentTime, t / 4); s.stop(ac.currentTime + t); };

  /* ---------- bruitages ---------- */
  const TIRS = /^(pistol|smg|shotgun|rifle|snipe|turret|cannon|harpoon)$/, MORTS = /^(die|die_\w+|diver_die|death)$/;
  const garde = name => TOUS || TIRS.test(name) || MORTS.test(name);
  const utile = key => TOUS || garde(key);
  /* pas d'empilement : un écart par famille, et peu de voix à la fois. Les grandes morts passent toujours. */
  const FAMILLE = name => /^(die_boss|die_draisine|diver_die|death)$/.test(name) ? null : /^(pistol|smg|shotgun)$/.test(name) ? 'vincent' : TIRS.test(name) ? 'ennemi' : MORTS.test(name) ? 'mort' : null;
  const LIMITE = { vincent: { ecart: { pistol: .12, smg: .17, shotgun: .3 }, max: 2, vol: 1 }, ennemi: { ecart: .4, max: 2, vol: .6 }, mort: { ecart: .16, max: 2, vol: .85 } };
  const enCours = { vincent: 0, ennemi: 0, mort: 0 }, dernier = {};
  /* écart minimal entre deux fois le même son (secondes) */
  const GAP = { smg: .05, hit: .04, hit_flesh: .05, hit_stone: .05, hit_metal: .06, hit_wood: .05, tink: .05, casing: .09, drop: .12, die: .06, walker: .6, squeak: .22, chatter: 1.2, step: .14, step_stone: .14, step_gravel: .14, step_metal: .14, step_wood: .14, step_snow: .14, stepwater: .16, ladder: .14, grunt: .15, whisper: 2, present: 4, megaphone: 8, breath: 1.8, lowair: 1, heartbeat: .8, ui_count: .045, aim: .12, spawn_dust: .3, cover_hit: .05, crack_hit: .09, lights_out: .8, lights_on: .8, eel_rings: 1, eel_barbs: .6, mat_step: .12, diver_step: .3, fry_jump: .08, fry_plop: .08, raft_creak: 1.5, tape_out: .9 };
  /* sons discrets : abandonnés quand il y a déjà beaucoup à entendre */
  const MINOR = /^(step|casing|drop|ladder|rung|walker|mag_|hit_|spawn_|ui_(move|count))/;
  /* gros événements : la musique et l'ambiance s'effacent (niveau, durée) */
  const DUCK = { boom: [.55, .5], barrel: [.5, .6], roar: [.3, 1.3], slam: [.6, .4], doorshut: [.15, 2], clang3: [.35, 1.8], present: [.4, 1.5], siren: [.4, 3.5], death: [.12, 2.8], win: [.1, 3.8], die_boss: [.2, 2.5], lights_out: [.45, 1], boss_phase: [.3, 2], gate_open: [.5, 1], eel_barbs: [.45, 1], eel_bite: [.3, 1], eel_pass: [.08, 4], diver_die: [.4, 2], knock3: [.3, 1.3] };
  /* interface et jingles : ni écho ni variation de hauteur */
  const DRY = /^(ui_|select|pause|unpause|go|death|win|checkpoint|pickup|heart|page)/;
  const last = {}, lastVar = {};
  let voices = 0, lx = null;
  function play(name, opt = {}) {
    if (!ac || ac.state === 'closed') return;
    if (opt.who && SONS.has(name + '_' + opt.who)) name = name + '_' + opt.who;
    if (!garde(name) && !opt.recit) return;                // recit : l'intro et la mise en contexte gardent leurs sons
    name = SONS.ALIAS[name] || name;
    if (!SONS.has(name)) return;
    const now = ac.currentTime;
    if (now - (last[name] ?? -9) < (GAP[name] ?? .025)) return;
    if (voices >= 28 || (voices >= 14 && MINOR.test(name))) return;
    if (!reglages.bruitages) return;
    const fam = TOUS ? null : FAMILLE(name), lim = LIMITE[fam];
    if (lim && (enCours[fam] >= lim.max || now - (dernier[fam] ?? -9) < (lim.ecart[name] ?? lim.ecart))) return;
    let vol = opt.vol ?? 1, pan = 0;
    if (opt.x != null && lx != null) {                    // plus loin = plus faible, et du bon côté
      const dx = opt.x - lx; vol *= Math.max(0, 1 - Math.max(0, Math.abs(dx) - 220) / 700); pan = Math.max(-.7, Math.min(.7, dx / 500));
    }
    if (vol < .03) return;
    last[name] = now; if (lim) { dernier[fam] = now; vol *= lim.vol; }
    const n = variants(name);
    let v = Math.floor(Math.random() * n); if (n > 1 && v === lastVar[name]) v = (v + 1) % n; lastVar[name] = v;
    const b = toBuffer(name + '#' + v, () => SONS.render(name, v)); if (!b) return;
    const s = source(b, DRY.test(name) ? sfxOut : sfxBus, DRY.test(name) ? vol * .6 : vol, { rate: opt.rate ?? (DRY.test(name) ? 1 : .96 + Math.random() * .08), pan });
    voices++; if (lim) enCours[fam]++;
    const mine = ac; s.onended = () => { if (mine !== ac) return; voices--; if (lim) enCours[fam]--; };
    if (DUCK[name]) duck(...DUCK[name]);
  }
  function duck(level = .3, secs = 1) {
    if (!ac || !TOUS) return;                             // la musique ne baisse plus
    const g = duckBus.gain, t = ac.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(level, t, .03); g.setTargetAtTime(1, t + secs, .5);
  }

  /* ---------- sons qui durent (masque, rame, draisine, eau qui monte, monte-charge, rail, vapeur, cœur) ---------- */
  const running = new Map();
  function loop(name, on = true, vol = 1) {
    if (!ac || (on && (!TOUS || !reglages.bruitages))) return;
    const s = running.get(name);
    if (!on) { if (s) { fadeOut(s); running.delete(name); } return; }
    if (s) { s.gain_.gain.setTargetAtTime(vol, ac.currentTime, .1); return; }
    const b = toBuffer('loop:' + name, () => SONS.renderLoop(name));
    if (b) running.set(name, source(b, sfxBus, vol, { loop: true }));
  }
  const stopLoops = () => { for (const n of [...running.keys()]) loop(n, false); };

  /* ---------- ambiances ---------- */
  const ORDER = ['quai', 'pompe', 'barrage', 'noye', 'vincennes', 'atelier', 'puits', 'dehors', 'taniere', 'nation'];
  let ambName = null, ambSrc = null, hits = [];
  let level = 1;                                          // niveau de la musique dans ce lieu
  function amb(name) {
    if (typeof name === 'number') name = ORDER[name];
    if (name === ambName) return;
    ambName = name || null;
    if (!ac) return;
    if (ambSrc) { fadeOut(ambSrc, 1.6); ambSrc = null; }
    const a = TOUS ? SONS.AMB[ambName] : null, t = ac.currentTime;
    level = a ? Math.max(.6, a.music) : 1;                 // la musique s'entend partout, même sur un téléphone
    volumes(t, .6);
    const [dt, fb, wet] = a ? a.echo : [.2, .25, .12];
    echoDelay.delayTime.setTargetAtTime(dt, t, .3); echoFb.gain.setTargetAtTime(fb, t, .3); echoWet.gain.setTargetAtTime(wet, t, .3);
    hits = a ? a.hits.map(([n, lo, hi, vol]) => ({ n, lo, hi, vol, at: t + lo * (.3 + Math.random()) })) : [];
    if (!a) return;
    if (!ORDER.includes(ambName)) warmup2();
    if (!reglages.bruitages) return;
    const b = toBuffer('amb:' + ambName, () => SONS.renderAmb(ambName));
    ambSrc = source(b, ambBus, 0, { loop: true });
    ambSrc.gain_.gain.setTargetAtTime(1, t, .5);
  }
  function volumes(t = ac.currentTime, lisse = .05) {
    const m = reglages.musique ? level : 0;
    musicBus.gain.setTargetAtTime(CODE_VOL * m, t, lisse); trackBus.gain.setTargetAtTime(TRACK_VOL * m, t, lisse);
    sfxOut.gain.setTargetAtTime(reglages.bruitages ? 1 : 0, t, .02); ambBus.gain.setTargetAtTime(reglages.bruitages ? .5 : 0, t, .05);
  }
  function schedule() {
    if (!ac || ac.state !== 'running') return;
    probe.getByteTimeDomainData(probeData); for (const v of probeData) if (v > 129 || v < 126) { signalAt = performance.now() / 1000; break; }
    for (const h of hits) if (ac.currentTime >= h.at) {
      h.at = ac.currentTime + h.lo + Math.random() * (h.hi - h.lo);
      const id = SONS.ALIAS[h.n] || h.n, v = Math.floor(Math.random() * variants(id));
      const b = toBuffer(id + '#' + v, () => SONS.render(id, v));
      if (b) source(b, ambBus, h.vol, { rate: .85 + Math.random() * .3, pan: Math.random() * 1.2 - .6 });
    }
  }

  /* ---------- musique : le morceau choisi s'il existe, sinon la boucle par code ---------- */
  function syncTrack() {
    if (!ac) return;
    const t = TRACKS[theme], wantSynth = TOUS && theme && !t && SONS.MUSIC[theme] ? theme : null;
    directs();
    if (trackSrc && trackName !== theme) {
      if (t && !t.buf && !t.failed && theme !== 'mort') { decode(theme); return; }          // l'ancien morceau tient jusqu'à ce que le nouveau soit prêt
      const g = trackSrc.gain_.gain; g.cancelScheduledValues(ac.currentTime); g.setValueAtTime(g.value, ac.currentTime);
      fadeOut(trackSrc, theme === 'mort' ? .08 : trackName === 'refuge' ? 1.5 : trackName === 'boss' ? 1 : .6);
      trackSrc = null;
      for (const k in TRACKS) if (k !== theme && k !== fond) TRACKS[k].buf = null;          // un seul morceau décodé, plus celui du niveau
    }
    if (synthSrc && synthName !== wantSynth) { fadeOut(synthSrc, .5); synthSrc = null; }
    if (!wantSynth) synthName = null;
    if (wantSynth && !synthSrc) {
      const b = toBuffer('music:' + wantSynth, () => SONS.renderMusic(wantSynth));
      /* « boss » et « boss_dark » ont le même pas : on passe de l'un à l'autre sans reprendre au début */
      const twin = wantSynth.startsWith('boss') && synthName?.startsWith('boss');
      if (!twin) synthT0 = ac.currentTime;
      synthSrc = source(b, musicBus, 1, { loop: true, offset: (ac.currentTime - synthT0) % b.duration }); synthName = wantSynth;
    }
    if (trackSrc || !t || t.failed || t.fini) return;
    if (!t.buf) { decode(theme); return; }
    const d = t.buf.getChannelData(0); let a = 0, b = d.length - 1;
    while (a < b && Math.abs(d[a]) < .003) a++;              // on saute les blancs du début et de la fin
    while (b > a && Math.abs(d[b]) < .003) b--;
    trackSrc = ac.createBufferSource(); trackSrc.buffer = t.buf; trackSrc.loop = !t.once; trackName = theme;
    trackSrc.loopStart = a / t.buf.sampleRate; trackSrc.loopEnd = (b + 1) / t.buf.sampleRate;
    const fondu = ac.createGain(), now = ac.currentTime; fondu.gain.setValueAtTime(t.vol, now);
    if (t.once) { t.fini = true; fondu.gain.setValueAtTime(t.vol, now + t.once); fondu.gain.linearRampToValueAtTime(0, now + t.once + 3); }
    trackSrc.gain_ = fondu; trackSrc.connect(fondu); fondu.connect(trackBus); trackSrc.start(0, trackSrc.loopStart); if (t.once) trackSrc.stop(now + t.once + 3.1);
  }

  /* les deux briques d'origine, gardées pour les bruitages de l'intro */
  function tone(type, f0, f1, dur, vol, bus, t) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, type, bus, t, f1) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  return {
    init, geste, etat,
    scene() {                                              // bruitages de l'intro, coupés ensemble quand on la passe
      if (!ac) return null;
      const g = ac.createGain(), mine = ac; g.connect(sfxOut);   // muet si le contexte a été refait entre-temps
      return {
        tone: (type, f0, f1, dur, vol, at = 0) => mine === ac && tone(type, f0, f1, dur, vol, g, ac.currentTime + .01 + at),
        noise: (dur, vol, freq, type, at = 0, f1) => mine === ac && noise(dur, vol, freq, type, g, ac.currentTime + .01 + at, f1),
        stop() { g.gain.setTargetAtTime(0, mine.currentTime, .05); setTimeout(() => g.disconnect(), 400); },
      };
    },
    play, loop, amb, duck, stopLoops,
    listener(x) { lx = x; },                               // position de Vincent, pour que les sons viennent du bon côté
    at(name, x, opt = {}) { play(name, { ...opt, x }); },
    hush(secs = 2) { duck(.02, secs); },                   // le silence avant le Préfet
    music(name) {
      if (name in AUTRE) name = AUTRE[name];
      if (!TOUS && name !== null && !TRACKS[name]) name = 'run';
      if (theme === name) return;
      theme = name; if (TRACKS[name]) TRACKS[name].fini = false; if (TRACKS[name]?.once && TRACKS[name].el) TRACKS[name].el.currentTime = 0;
      if (/^(run|refuge|tunnels)$/.test(name)) fond = name; else if (name === 'title') fond = null;
      if (fond) for (const n of ['run', 'boss', 'mort', 'victoire']) charger(n);             // les fichiers arrivent pendant qu'on joue
      if (name === 'title' || name === null) { amb(null); if (ac) stopLoops(); }
      if (ac) syncTrack();
    },
    pause(p) {
      const was = paused; paused = p;
      if (muet) { if (p) muet.pause(); else if (!document.hidden) lecteur(); }
      if (ac) directs();
      if (!ac) return;
      if (!p) { ac.resume(); if (was && !document.hidden) play('unpause'); return; }
      if (document.hidden) { ac.suspend(); return; }
      play('pause'); setTimeout(() => { if (paused) ac.suspend(); }, 170);
    },
    regler(quoi, oui) {
      if (!(quoi in reglages)) return;
      reglages[quoi] = !!oui;
      try { localStorage.setItem('rg_' + quoi, oui ? '1' : '0'); } catch (e) {}
      if (!ac) return;
      volumes();
      if (quoi === 'bruitages' && !oui) stopLoops();
      if (quoi === 'bruitages' && oui && ambName) { const a = ambName; ambName = null; amb(a); }
    },
    get reglages() { return { ...reglages }; },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.8;
      try { localStorage.setItem('rg_mute', muted ? '1' : '0'); } catch (e) {}
      return muted;
    },
    get muted() { return muted; },
    get info() { return { ctx: ac && ac.state, session: navigator.audioSession ? navigator.audioSession.type : 'absente', muet: muetEtat, signal: performance.now() / 1000 - signalAt < 4, refaits: essais, bank: bankState, reglages: { ...reglages }, joues: Object.keys(last), theme, loaded: Object.keys(TRACKS).filter(k => TRACKS[k].buf), playing: trackSrc ? trackName : TRACKS[theme] && TRACKS[theme].failed && TRACKS[theme].el && !TRACKS[theme].el.paused ? theme + ' (en direct)' : null, code: synthSrc && synthName, amb: ambName, loops: [...running.keys()], voices, gain: master && master.gain.value, loop: trackSrc && [trackSrc.loopStart, trackSrc.loopEnd] }; },
  };
})();
