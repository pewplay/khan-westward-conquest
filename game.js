/* Khan: Westward Conquest — original PewPlay deck-building battler.
   Code, cards, enemies, texts, art and sounds written from scratch. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LS = 'khan-westward-conquest:';

  /* ---------- data ---------- */
  var MODES = {
    gentle:  { label: 'Gentle',  hp: 80, foeDmg: 0.8,  healStage: 8, scoreMul: 1 },
    classic: { label: 'Classic', hp: 70, foeDmg: 0.95, healStage: 4, scoreMul: 1 },
    warlord: { label: 'Warlord', hp: 60, foeDmg: 1.1, healStage: 0, scoreMul: 1.5 }
  };
  // kind: attack (needs target), all (all enemies), self
  var CARDS = {
    slash:    { name: 'Saber Slash',    cost: 1, kind: 'attack', icon: '⚔', text: 'Deal 7 damage.', dmg: 7 },
    guard:    { name: 'Steppe Guard',   cost: 1, kind: 'self',   icon: '🛡', text: 'Gain 8 block.', block: 8 },
    feint:    { name: 'Feint',          cost: 0, kind: 'attack', icon: '⚔', text: 'Deal 3 damage. Draw 1 card.', dmg: 3, draw: 1 },
    rally:    { name: 'Rally the Riders', cost: 1, kind: 'self', icon: '★', text: 'Draw 2 cards.', draw: 2 },
    crescent: { name: 'Crescent Cut',   cost: 2, kind: 'attack', icon: '⚔', text: 'Deal 15 damage.', dmg: 15 },
    twin:     { name: 'Twin Arrows',    cost: 1, kind: 'attack', icon: '⚔', text: 'Deal 4 damage twice.', dmg: 4, hits: 2 },
    rain:     { name: 'Arrow Rain',     cost: 2, kind: 'all',    icon: '⚔', text: 'Deal 6 damage to ALL enemies.', dmg: 6 },
    whirl:    { name: 'Banner Whirl',   cost: 2, kind: 'all',    icon: '⚔', text: 'Deal 5 damage to ALL enemies. Gain 5 block.', dmg: 5, block: 5 },
    wall:     { name: 'Shield Wall',    cost: 2, kind: 'self',   icon: '🛡', text: 'Gain 17 block.', block: 17 },
    sidestep: { name: 'Sidestep',       cost: 1, kind: 'self',   icon: '🛡', text: 'Gain 6 block. Draw 1 card.', block: 6, draw: 1 },
    warcry:   { name: 'War Cry',        cost: 1, kind: 'self',   icon: '★', text: 'Gain 2 Fury for this battle. Exhaust.', fury: 2, exhaust: true },
    hamstring:{ name: 'Hamstring',      cost: 1, kind: 'attack', icon: '⚔', text: 'Deal 5 damage. Apply 2 Weaken (attacks deal 2 less each).', dmg: 5, weaken: 2 },
    wound:    { name: 'Open Wound',     cost: 1, kind: 'attack', icon: '⚔', text: 'Deal 4 damage. Apply 4 Bleed.', dmg: 4, bleed: 4 },
    remedy:   { name: 'Field Remedy',   cost: 1, kind: 'self',   icon: '★', text: 'Heal 8 health. Exhaust.', heal: 8, exhaust: true },
    wind:     { name: 'Second Wind',    cost: 0, kind: 'self',   icon: '★', text: 'Gain 2 stamina. Exhaust.', stamina: 2, exhaust: true },
    scout:    { name: 'Scout Ahead',    cost: 1, kind: 'self',   icon: '★', text: 'Draw 3 cards. Exhaust.', draw: 3, exhaust: true },
    finish:   { name: 'Finishing Stroke', cost: 2, kind: 'attack', icon: '⚔', text: 'Deal 10 damage. Double if the target is below half health.', dmg: 10, execute: true },
    stance:   { name: 'Iron Stance',    cost: 1, kind: 'self',   icon: '🛡', text: 'Gain 6 block and 1 Fury for this battle.', block: 6, fury: 1 },
    trample:  { name: 'Trample',        cost: 3, kind: 'attack', icon: '⚔', text: 'Deal 22 damage.', dmg: 22 },
    archer:   { name: 'Horse Archer',   cost: 1, kind: 'attack', icon: '⚔', text: 'Deal 6 damage. Draw 1 card.', dmg: 6, draw: 1 },
    bulwark:  { name: 'Bulwark Oath',   cost: 1, kind: 'self',   icon: '🛡', text: 'Gain 5 block. Block is kept next turn. Exhaust.', block: 5, keepBlock: true, exhaust: true }
  };
  var POOL = ['crescent','twin','rain','whirl','wall','sidestep','warcry','hamstring','wound','remedy','wind','scout','finish','stance','trample','archer','bulwark'];
  var RELICS = {
    saddle:  { name: '🏺 Golden Saddle', text: '+12 max health and heal 12 now.' },
    banner:  { name: '🚩 War Banner', text: '+1 stamina every turn.' },
    quiver:  { name: '🏹 Deep Quiver', text: 'Draw 1 extra card every turn.' },
    kettle:  { name: '🍲 Camp Kettle', text: 'Heal 5 health after every stage.' },
    aegis:   { name: '🛡 Dawn Aegis', text: 'Start every battle with 10 block.' },
    drum:    { name: '🥁 War Drum', text: 'Start every battle with 1 Fury.' },
    purse:   { name: '🪙 Spoils Purse', text: '+25% score for the rest of the run.' }
  };
  // intent: [type, amount] type atk/guard/buff/debuff/heal ; atk may have hits
  var FOES = {
    viper:  { name: 'Steppe Viper',   hp: 22, color: '#3ddc84', moves: [['atk',6],['guard',7],['atk',8]] },
    jackal: { name: 'Ash Jackal',     hp: 27, color: '#c9a227', moves: [['atk',7],['atk',7],['buff',2]] },
    archer: { name: 'Cliff Archer',   hp: 25, color: '#4da3ff', moves: [['atk',8],['atk',4,2],['guard',8]] },
    boar:   { name: 'Thorn Boar',     hp: 40, color: '#b5651d', moves: [['atk',10],['buff',2],['atk',12]] },
    lancer: { name: 'Iron Lancer',    hp: 36, color: '#9aa5b1', moves: [['atk',11],['guard',10],['atk',9]] },
    shield: { name: 'Shieldbearer',   hp: 46, color: '#7db8ff', moves: [['atk',8],['guard',15],['atk',10]] },
    falcon: { name: 'Falconer',       hp: 31, color: '#c96f2e', moves: [['atk',9],['debuff',2],['atk',6,2]] },
    monk:   { name: 'Whirl Monk',     hp: 42, color: '#ffd166', moves: [['atk',6,2],['heal',10],['atk',11]] },
    elephant:{ name: 'War Elephant',  hp: 74, color: '#8d99c9', moves: [['atk',13],['buff',2],['atk',16],['guard',12]] },
    warden: { name: 'The Dusk Warden', hp: 118, color: '#8c3b2e', boss: true,
              moves: [['atk',12],['debuff',2],['atk',18],['guard',16],['atk',8,2]] }
  };
  var STAGES = [
    { name: 'The Steppe Gate', foes: ['viper'] },
    { name: 'Ash Flats', foes: ['jackal', 'viper'] },
    { name: 'Cliff Road', foes: ['archer', 'jackal'] },
    { name: 'Thornwood Edge', foes: ['boar', 'archer'] },
    { name: 'Lancer Ford', foes: ['lancer', 'viper', 'jackal'] },
    { name: 'The Shield Wall', foes: ['shield', 'archer'] },
    { name: 'Falcon Heights', foes: ['falcon', 'lancer'] },
    { name: 'Elephant Pass', foes: ['elephant', 'archer'] },
    { name: 'Monk\'s Crossing', foes: ['monk', 'shield', 'falcon'] },
    { name: 'The Dusk Throne', foes: ['warden'] }
  ];

  /* ---------- figures (original SVG shapes) ---------- */
  function fig(kind, color) {
    var c = color, d = 'rgba(0,0,0,.28)';
    var body = {
      viper: '<path d="M18 84 q30-26 52-6 q20 18 44 2" fill="none" stroke="' + c + '" stroke-width="13" stroke-linecap="round"/><circle cx="118" cy="72" r="13" fill="' + c + '"/><path d="M128 66 l16-6-6 10z" fill="#ff6b5e"/><circle cx="122" cy="68" r="3" fill="#3d2a12"/><path d="M40 74 l6-12 6 12M70 66 l6-12 6 12" fill="' + d + '"/>',
      jackal: '<ellipse cx="72" cy="66" rx="40" ry="20" fill="' + c + '"/><circle cx="110" cy="50" r="16" fill="' + c + '"/><path d="M100 38 l-4-18 14 10M116 36 l4-18 10 14" fill="' + c + '"/><path d="M122 54 l18 4-16 8z" fill="' + c + '"/><rect x="44" y="78" width="9" height="26" rx="4" fill="' + c + '"/><rect x="92" y="78" width="9" height="26" rx="4" fill="' + c + '"/><path d="M34 58 q-20 4-18 26 q14-10 24-8z" fill="' + c + '"/><circle cx="114" cy="47" r="3" fill="#3d2a12"/>',
      archer: '<circle cx="70" cy="30" r="13" fill="#ffd9a0"/><path d="M56 26 q14-18 28 0l-4-14H60z" fill="' + c + '"/><path d="M58 44 h24 l6 44 H52z" fill="' + c + '"/><rect x="56" y="86" width="10" height="24" rx="4" fill="#5d4630"/><rect x="76" y="86" width="10" height="24" rx="4" fill="#5d4630"/><path d="M96 22 q26 34 0 68" fill="none" stroke="#8a5a2b" stroke-width="6"/><path d="M96 22 v68M70 56 h44" stroke="#fff" stroke-width="2.5"/><path d="M114 50 l12 6-12 6z" fill="#dfe6ff"/>',
      boar: '<ellipse cx="74" cy="68" rx="46" ry="27" fill="' + c + '"/><circle cx="116" cy="62" r="19" fill="' + c + '"/><ellipse cx="132" cy="68" rx="9" ry="8" fill="#e8a0a0"/><path d="M124 52 q10-12 4-20M112 48 q2-16-6-22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M44 46 l8-16 8 14M70 42 l8-16 8 14" fill="' + d + '"/><rect x="42" y="86" width="10" height="22" rx="4" fill="' + c + '"/><rect x="96" y="86" width="10" height="22" rx="4" fill="' + c + '"/><circle cx="118" cy="56" r="3.2" fill="#3d2a12"/>',
      lancer: '<circle cx="66" cy="28" r="13" fill="#ffd9a0"/><path d="M52 26 a14 14 0 0 1 28 0z" fill="' + c + '"/><path d="M66 12 v-8" stroke="#ff6b5e" stroke-width="5" stroke-linecap="round"/><path d="M54 42 h24 l5 46 H49z" fill="' + c + '"/><rect x="52" y="86" width="10" height="24" rx="4" fill="#5d4630"/><rect x="72" y="86" width="10" height="24" rx="4" fill="#5d4630"/><path d="M40 108 L128 18" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><path d="M128 18 l14-12-2 18z" fill="#dfe6ff"/><path d="M92 52 h26 v34 q-13 12-26 0z" fill="#7d6a4a"/>',
      shield: '<circle cx="62" cy="28" r="13" fill="#ffd9a0"/><path d="M48 26 a14 14 0 0 1 28 0z" fill="' + c + '"/><path d="M50 42 h24 l5 46 H45z" fill="#7d6a4a"/><rect x="48" y="86" width="10" height="24" rx="4" fill="#5d4630"/><rect x="68" y="86" width="10" height="24" rx="4" fill="#5d4630"/><path d="M84 34 h44 v48 q-22 26-44 0z" fill="' + c + '"/><path d="M106 44 v52M92 60 h28" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
      falcon: '<circle cx="62" cy="34" r="13" fill="#ffd9a0"/><path d="M48 30 q14-16 28 0l-4-14H52z" fill="' + c + '"/><path d="M50 48 h24 l6 40 H44z" fill="' + c + '"/><rect x="50" y="86" width="10" height="24" rx="4" fill="#5d4630"/><rect x="70" y="86" width="10" height="24" rx="4" fill="#5d4630"/><path d="M84 52 q34-30 52-8 q-26 2-34 16 q-10-2-18-8z" fill="#8a5a2b"/><circle cx="126" cy="40" r="9" fill="#a9743f"/><path d="M134 38 l12 4-11 6z" fill="#ffd166"/><circle cx="128" cy="38" r="2.4" fill="#3d2a12"/>',
      monk: '<circle cx="74" cy="28" r="13" fill="#ffd9a0"/><path d="M60 24 a14 14 0 0 1 28 0z" fill="#e8e2d0"/><path d="M58 42 h32 l12 66 H46z" fill="' + c + '"/><path d="M58 42 l32 30M90 42 L58 72" stroke="#b98a2e" stroke-width="6"/><path d="M30 60 q-14 22 2 40M118 60 q14 22-2 40" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 9"/>',
      elephant: '<ellipse cx="72" cy="64" rx="50" ry="34" fill="' + c + '"/><circle cx="118" cy="54" r="24" fill="' + c + '"/><path d="M132 62 q16 22 4 44" fill="none" stroke="' + c + '" stroke-width="13" stroke-linecap="round"/><path d="M124 74 q14 10 8 24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><ellipse cx="104" cy="52" rx="13" ry="18" fill="' + d + '"/><rect x="36" y="88" width="13" height="26" rx="5" fill="' + c + '"/><rect x="92" y="88" width="13" height="26" rx="5" fill="' + c + '"/><path d="M52 34 h44 l-6-16 H58z" fill="#ff6b5e"/><circle cx="122" cy="48" r="3.4" fill="#3d2a12"/>',
      warden: '<path d="M44 118 L58 44 h44 l14 74z" fill="#4a2418"/><path d="M58 44 h44 l6 74H52z" fill="' + c + '"/><circle cx="80" cy="30" r="15" fill="#f3e2c0"/><path d="M62 22 l6-18 8 12 6-18 6 18 8-12 6 18z" fill="#ffd166"/><circle cx="74" cy="30" r="2.8" fill="#3d2a12"/><circle cx="87" cy="30" r="2.8" fill="#3d2a12"/><path d="M118 118 V30" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><circle cx="118" cy="24" r="10" fill="#ffb454"/><path d="M40 118 V52" stroke="#7a4e26" stroke-width="5"/><path d="M40 52 l26 8-26 10z" fill="#ff6b5e"/>'
    };
    return '<svg viewBox="0 0 150 118" aria-hidden="true">' + (body[kind] || body.jackal) + '</svg>';
  }
  var KHAN_FIG = '<svg viewBox="0 0 220 150" aria-hidden="true">' +
    '<ellipse cx="104" cy="102" rx="58" ry="27" fill="#f2f2f7"/>' +
    '<path d="M146 90 q34-22 40 2 q-18 16-42 10z" fill="#f2f2f7"/>' +
    '<path d="M52 94 q-30 8-24 42 q20-18 34-14z" fill="#b5341f"/>' +
    '<rect x="62" y="118" width="11" height="28" rx="5" fill="#f2f2f7"/><rect x="128" y="118" width="11" height="28" rx="5" fill="#f2f2f7"/>' +
    '<path d="M92 88 l12-40 18 14-10 30z" fill="#ff6b5e"/>' +
    '<circle cx="116" cy="40" r="13" fill="#ffd9a0"/>' +
    '<path d="M102 36 q14-16 28 0l-5-16h-18z" fill="#ffd166"/>' +
    '<path d="M120 56 l52-30-5 14-42 26z" fill="#dfe6ff"/>' +
    '<path d="M84 66 q-20 10-16 34 l14-6z" fill="#ff6b5e"/></svg>';

  /* ---------- sound ---------- */
  var audio = null, muted = false;
  try { muted = localStorage.getItem(LS + 'muted') === '1'; } catch (e) {}
  function tone(freq, dur, type, vol, slide) {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + dur);
    } catch (e) {}
  }
  function sfx(name) {
    if (name === 'hit') tone(190, 0.14, 'square', 0.07, 70);
    else if (name === 'guard') tone(320, 0.16, 'triangle', 0.1, 220);
    else if (name === 'card') tone(620, 0.07, 'triangle', 0.06, 840);
    else if (name === 'hurt') tone(140, 0.22, 'sawtooth', 0.08, 60);
    else if (name === 'win') { tone(523, .16, 'triangle', .11); setTimeout(function(){tone(659,.16,'triangle',.11);},130); setTimeout(function(){tone(784,.3,'triangle',.12);},260); }
    else if (name === 'lose') tone(300, 0.6, 'triangle', 0.1, 110);
    else if (name === 'pick') tone(880, 0.12, 'sine', 0.09, 1180);
  }

  /* ---------- state ---------- */
  var mode = 'classic';
  try { mode = localStorage.getItem(LS + 'mode') || 'classic'; } catch (e) {}
  if (!MODES[mode]) mode = 'classic';
  var S = null; // run state
  var busy = false, paused = false, selected = -1, overlayKind = null;

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function best(m) { try { return JSON.parse(localStorage.getItem(LS + 'best-' + m) || 'null'); } catch (e) { return null; } }
  function saveBest() {
    var b = best(S.mode);
    if (!b || S.score > b.score) {
      try { localStorage.setItem(LS + 'best-' + S.mode, JSON.stringify({ score: S.score, stage: S.stage, won: !!S.won })); } catch (e) {}
    }
  }
  function saveRun() {
    if (!S || S.over) { try { localStorage.removeItem(LS + 'run'); } catch (e) {} return; }
    try {
      localStorage.setItem(LS + 'run', JSON.stringify({
        mode: S.mode, stage: S.stage, hp: S.hp, maxHp: S.maxHp, deck: S.deck,
        relics: S.relics, score: S.score, turns: S.turns
      }));
    } catch (e) {}
  }
  function savedRun() { try { return JSON.parse(localStorage.getItem(LS + 'run') || 'null'); } catch (e) { return null; } }

  function newRun(m, resume) {
    var cfg = MODES[m];
    S = {
      mode: m, stage: 1, hp: cfg.hp, maxHp: cfg.hp, score: 0, turns: 0,
      deck: ['slash','slash','slash','slash','slash','guard','guard','guard','feint','rally'],
      relics: [], over: false, won: false,
      drawPile: [], hand: [], discard: [], exhaustPile: [],
      stamina: 3, block: 0, fury: 0, weakened: 0, keepBlock: false, foes: []
    };
    if (resume) {
      S.stage = resume.stage; S.hp = resume.hp; S.maxHp = resume.maxHp;
      S.deck = resume.deck.slice(); S.relics = resume.relics.slice();
      S.score = resume.score; S.turns = resume.turns || 0;
    }
    startStage();
  }
  function hasRelic(id) { return S.relics.indexOf(id) >= 0; }
  function maxStamina() { return 3 + (hasRelic('banner') ? 1 : 0); }
  function drawCount() { return 5 + (hasRelic('quiver') ? 1 : 0); }

  function startStage() {
    var def = STAGES[S.stage - 1];
    S.drawPile = shuffle(S.deck.slice()); S.hand = []; S.discard = []; S.exhaustPile = [];
    S.block = hasRelic('aegis') ? 10 : 0;
    S.fury = hasRelic('drum') ? 1 : 0;
    S.weakened = 0; S.keepBlock = false;
    S.foes = def.foes.map(function (id, i) {
      var f = FOES[id];
      var hp = Math.round(f.hp * (1 + (S.stage - 1) * 0.02));
      return { id: id, name: f.name, color: f.color, hp: hp, maxHp: hp, block: 0,
               fury: 0, weaken: 0, bleed: 0, moveIdx: i % f.moves.length, boss: !!f.boss, enraged: false };
    });
    selected = -1; busy = false;
    banner('Stage ' + S.stage + ' — ' + def.name);
    log('Stage ' + S.stage + ': ' + def.name + '. ' + S.foes.map(function (f) { return f.name; }).join(', ') + ' ahead. Your turn.');
    saveRun();
    startTurn(true);
  }
  function startTurn(first) {
    if (!first) { /* block reset handled at end of enemy phase */ }
    S.stamina = maxStamina();
    drawCards(drawCount());
    render();
  }
  function drawCards(n) {
    for (var i = 0; i < n; i++) {
      if (!S.drawPile.length) {
        if (!S.discard.length) break;
        S.drawPile = shuffle(S.discard); S.discard = [];
      }
      S.hand.push(S.drawPile.pop());
    }
  }
  function intentOf(foe) {
    var mv = FOES[foe.id].moves[foe.moveIdx % FOES[foe.id].moves.length];
    return { type: mv[0], amount: mv[1], hits: mv[2] || 1 };
  }
  function intentText(foe) {
    var it = intentOf(foe);
    if (it.type === 'atk') {
      var dmg = Math.max(0, Math.round((it.amount + foe.fury - foe.weaken * 2) * MODES[S.mode].foeDmg));
      return '⚔ ' + dmg + (it.hits > 1 ? ' ×' + it.hits : '') + ' attack';
    }
    if (it.type === 'guard') return '🛡 ' + it.amount + ' guard';
    if (it.type === 'buff') return '▲ +' + it.amount + ' fury';
    if (it.type === 'debuff') return '▼ weaken you';
    return '✚ heal ' + it.amount;
  }

  /* ---------- combat ---------- */
  function addScore(n) {
    var mul = MODES[S.mode].scoreMul * (hasRelic('purse') ? 1.25 : 1);
    S.score += Math.round(n * mul);
  }
  function damageFoe(foe, raw) {
    var dmg = Math.max(0, raw + S.fury - S.weakened * 2);
    var blocked = Math.min(foe.block, dmg);
    foe.block -= blocked; dmg -= blocked;
    foe.hp -= dmg;
    addScore(dmg);
    return { dmg: dmg, blocked: blocked };
  }
  function damageKhan(raw) {
    var blocked = Math.min(S.block, raw);
    S.block -= blocked;
    var dmg = raw - blocked;
    S.hp -= dmg;
    return { dmg: dmg, blocked: blocked };
  }
  function aliveFoes() { return S.foes.filter(function (f) { return f.hp > 0; }); }

  function playCard(handIdx, targetIdx) {
    if (busy || paused || !S || S.over) return false;
    var id = S.hand[handIdx]; if (!id) return false;
    var card = CARDS[id];
    if (card.cost > S.stamina) { log('Not enough stamina for ' + card.name + ' (needs ' + card.cost + '⚡).'); return false; }
    if (card.kind === 'attack') {
      var foe = S.foes[targetIdx];
      if (!foe || foe.hp <= 0) return false;
    }
    S.stamina -= card.cost;
    S.hand.splice(handIdx, 1);
    selected = -1;
    sfx('card');
    var notes = [];
    function hit(foe) {
      var base = card.dmg;
      if (card.execute && foe.hp < foe.maxHp / 2) base *= 2;
      var total = 0, blk = 0;
      for (var h = 0; h < (card.hits || 1); h++) {
        if (foe.hp <= 0) break;
        var r = damageFoe(foe, base); total += r.dmg; blk += r.blocked;
      }
      if (card.weaken) foe.weaken += card.weaken;
      if (card.bleed) foe.bleed += card.bleed;
      flashFoe(foe, total, blk);
      notes.push(foe.name + ' takes ' + total + (blk ? ' (' + blk + ' blocked)' : ''));
      if (foe.hp <= 0) { addScore(25); notes.push(foe.name + ' falls! +25'); }
    }
    if (card.kind === 'attack') hit(S.foes[targetIdx]);
    else if (card.kind === 'all') aliveFoes().slice().forEach(hit);
    if (card.block) { S.block += card.block; notes.push('+' + card.block + ' block'); sfx('guard'); }
    if (card.fury) { S.fury += card.fury; notes.push('+' + card.fury + ' Fury'); }
    if (card.heal) { var healed = Math.min(card.heal, S.maxHp - S.hp); S.hp += healed; notes.push('heal ' + healed); floatOnKhan('+' + healed, 'heal'); }
    if (card.stamina) { S.stamina += card.stamina; notes.push('+' + card.stamina + ' stamina'); }
    if (card.keepBlock) { S.keepBlock = true; notes.push('block kept next turn'); }
    if (card.draw) { drawCards(card.draw); notes.push('draw ' + card.draw); }
    if (card.exhaust) S.exhaustPile.push(id); else S.discard.push(id);
    if (card.dmg) { sfx('hit'); lungeKhan(); }
    log(card.name + ': ' + notes.join(', ') + '.');
    render();
    checkStageEnd();
    return true;
  }

  function endTurn() {
    if (busy || paused || !S || S.over) return;
    busy = true; selected = -1;
    S.discard = S.discard.concat(S.hand); S.hand = [];
    S.turns++;
    render();
    var foes = aliveFoes();
    var delay = REDUCED ? 60 : 520;
    var i = 0;
    function next() {
      if (S.over) return;
      if (i >= foes.length) { finishEnemyPhase(); return; }
      var foe = foes[i++];
      if (foe.hp <= 0) { next(); return; }
      // bleed ticks first
      if (foe.bleed > 0) {
        foe.hp -= foe.bleed;
        flashFoe(foe, foe.bleed, 0);
        log(foe.name + ' bleeds for ' + foe.bleed + '.');
        foe.bleed = Math.max(0, foe.bleed - 1);
        render();
        if (foe.hp <= 0) { addScore(25); log(foe.name + ' bleeds out! +25'); render(); if (checkStageEnd()) return; setTimeout(next, delay); return; }
      }
      var it = intentOf(foe);
      foe.moveIdx++;
      if (it.type === 'atk') {
        lungeFoe(foe);
        var per = Math.max(0, Math.round((it.amount + foe.fury - foe.weaken * 2) * MODES[S.mode].foeDmg));
        var tot = 0, blk = 0;
        for (var h = 0; h < it.hits; h++) { var r = damageKhan(per); tot += r.dmg; blk += r.blocked; }
        if (tot > 0) sfx('hurt'); else sfx('guard');
        floatOnKhan(tot > 0 ? '-' + tot : 'blocked', tot > 0 ? '' : 'blocked');
        shakeKhan();
        log(foe.name + ' attacks for ' + (per * it.hits) + ': you take ' + tot + (blk ? ' (' + blk + ' blocked)' : '') + '.');
      } else if (it.type === 'guard') {
        foe.block += it.amount; sfx('guard');
        log(foe.name + ' guards (+' + it.amount + ' block).');
      } else if (it.type === 'buff') {
        foe.fury += it.amount;
        log(foe.name + ' works itself into a fury (+' + it.amount + ').');
      } else if (it.type === 'debuff') {
        S.weakened += it.amount;
        log(foe.name + ' weakens you: your attacks deal ' + (S.weakened * 2) + ' less.');
      } else if (it.type === 'heal') {
        var healed = Math.min(it.amount, foe.maxHp - foe.hp);
        foe.hp += healed; flashFoe(foe, 0, 0, '+' + healed);
        log(foe.name + ' recovers ' + healed + ' health.');
      }
      if (foe.boss && !foe.enraged && foe.hp > 0 && foe.hp < foe.maxHp / 2) {
        foe.enraged = true; foe.fury += 3;
        banner('The Dusk Warden rages!');
        log('The Dusk Warden rages: +3 Fury.');
      }
      foe.weaken = Math.max(0, foe.weaken - 1);
      render();
      if (S.hp <= 0) { gameOver(false); return; }
      setTimeout(next, delay);
    }
    setTimeout(next, REDUCED ? 30 : 260);
  }
  function finishEnemyPhase() {
    if (!S.keepBlock) S.block = 0;
    S.keepBlock = false;
    S.weakened = Math.max(0, S.weakened - 1);
    busy = false;
    log('Your turn. Stamina refilled, new hand drawn.');
    startTurn(false);
  }

  function checkStageEnd() {
    if (!S || S.over || aliveFoes().length) return false;
    busy = true;
    addScore(100);
    sfx('win');
    if (S.stage >= 10) { gameOver(true); return true; }
    var heal = MODES[S.mode].healStage + (hasRelic('kettle') ? 5 : 0);
    if (heal) S.hp = Math.min(S.maxHp, S.hp + heal);
    banner('Stage conquered!');
    log('Stage ' + S.stage + ' conquered! +100' + (heal ? ', healed ' + heal : '') + '. Choose your spoils.');
    render();
    setTimeout(showReward, REDUCED ? 60 : 750);
    return true;
  }
  function gameOver(won) {
    S.over = true; S.won = won; busy = false;
    if (won) { addScore(300 + Math.max(0, S.hp) * 5); sfx('win'); }
    else sfx('lose');
    saveBest(); saveRun();
    render();
    showOverlay(won ? 'victory' : 'defeat');
  }

  /* ---------- rewards ---------- */
  function rewardChoices() {
    var choices = [];
    var cards = shuffle(POOL.slice());
    choices.push({ type: 'card', id: cards[0] });
    var relicsLeft = Object.keys(RELICS).filter(function (r) { return !hasRelic(r); });
    if (relicsLeft.length && Math.random() < 0.55) {
      choices.push({ type: 'relic', id: relicsLeft[Math.floor(Math.random() * relicsLeft.length)] });
    } else choices.push({ type: 'card', id: cards[1] });
    choices.push({ type: 'card', id: cards[2] });
    return shuffle(choices);
  }
  function takeReward(choice) {
    if (choice.type === 'card') {
      S.deck.push(choice.id);
      log(CARDS[choice.id].name + ' added to your deck (' + S.deck.length + ' cards).');
    } else {
      S.relics.push(choice.id);
      if (choice.id === 'saddle') { S.maxHp += 12; S.hp = Math.min(S.maxHp, S.hp + 12); }
      log(RELICS[choice.id].name + ' claimed: ' + RELICS[choice.id].text);
    }
    sfx('pick');
    S.stage++;
    hideOverlay();
    startStage();
  }

  /* ---------- rendering ---------- */
  function chips(list) {
    return list.filter(Boolean).map(function (c) {
      return '<span class="chip ' + c[0] + '">' + c[1] + '</span>';
    }).join('');
  }
  function render() {
    if (!S) return;
    $('hud-mode-name').textContent = MODES[S.mode].label + ' ride';
    $('hud-mode-sub').textContent = STAGES[S.stage - 1].name;
    $('stat-stage').textContent = S.stage + '/10';
    $('stat-score').textContent = S.score;
    $('stat-hp').textContent = Math.max(0, S.hp) + '/' + S.maxHp;
    $('hp-fill').style.width = Math.max(0, S.hp / S.maxHp * 100) + '%';
    var pips = '';
    for (var i = 0; i < maxStamina(); i++) pips += i < S.stamina ? '⚡' : '·';
    $('stat-stam').textContent = pips;
    $('stat-stam').title = S.stamina + ' stamina';
    $('stat-deck').textContent = S.drawPile.length + ' · out ' + S.discard.length;
    $('khan-status').innerHTML = chips([
      S.block ? ['block', '🛡 ' + S.block + ' block'] : null,
      S.fury ? ['fury', '▲ ' + S.fury + ' fury'] : null,
      S.weakened ? ['weaken', '▼ weakened ' + S.weakened] : null
    ]);
    var selCard = selected >= 0 ? CARDS[S.hand[selected]] : null;
    var targeting = selCard && selCard.kind === 'attack';
    $('enemies').innerHTML = S.foes.map(function (foe, idx) {
      var it = intentOf(foe);
      var dead = foe.hp <= 0;
      return '<button type="button" class="enemy' + (dead ? ' dead' : '') + (targeting && !dead ? ' targetable' : '') +
        '" data-foe="' + idx + '" ' + (targeting && !dead ? '' : 'tabindex="-1"') +
        ' aria-label="' + foe.name + ', ' + Math.max(0, foe.hp) + ' of ' + foe.maxHp + ' health' +
        (dead ? ', defeated' : ', next move: ' + intentText(foe)) + '">' +
        (dead ? '' : '<span class="intent ' + it.type + '">' + intentText(foe) + '</span>') +
        fig(foe.id, foe.color) +
        '<span class="plate"><span class="plate-name">' + foe.name + '</span>' +
        '<span class="ebar"><span style="width:' + Math.max(0, foe.hp / foe.maxHp * 100) + '%"></span></span>' +
        '<span class="plate-hp">♥ ' + Math.max(0, foe.hp) + ' / ' + foe.maxHp + '</span>' +
        '<span class="chips">' + chips([
          foe.block ? ['block', '🛡 ' + foe.block] : null,
          foe.fury ? ['fury', '▲ fury ' + foe.fury] : null,
          foe.weaken ? ['weaken', '▼ weaken ' + foe.weaken] : null,
          foe.bleed ? ['bleed', '🩸 bleed ' + foe.bleed] : null
        ]) + '</span></span></button>';
    }).join('');
    Array.prototype.forEach.call($('enemies').querySelectorAll('.enemy'), function (el) {
      el.addEventListener('click', function () {
        if (selected >= 0) playCard(selected, parseInt(el.getAttribute('data-foe'), 10));
      });
    });
    $('hand').innerHTML = S.hand.map(function (id, idx) {
      var c = CARDS[id];
      var kindLabel = c.kind === 'attack' ? '⚔ Attack' : c.kind === 'all' ? '⚔ Attack all' : (c.block ? '🛡 Guard' : '★ Skill');
      return '<button type="button" class="card' + (idx === selected ? ' selected' : '') + '" data-card="' + idx + '"' +
        (c.cost > S.stamina || busy ? ' disabled' : '') +
        ' aria-label="' + c.name + ', cost ' + c.cost + ' stamina. ' + c.text + '">' +
        '<span class="card-top"><span class="cost">' + c.cost + '</span><span class="card-name">' + c.name + '</span></span>' +
        '<span class="card-kind ' + (c.kind === 'self' && !c.block ? 'skill' : c.block && c.kind === 'self' ? 'guard' : 'attack') + '">' + kindLabel + '</span>' +
        '<span class="card-text">' + c.text + '</span>' +
        '<span class="card-key">key ' + (idx + 1) + '</span></button>';
    }).join('') || '<p class="card-text">No cards in hand — end the turn to draw.</p>';
    Array.prototype.forEach.call($('hand').querySelectorAll('.card'), function (el) {
      el.addEventListener('click', function () {
        if (suppressCardClick) return;
        pickCard(parseInt(el.getAttribute('data-card'), 10));
      });
    });
    wireCardDrag();
    $('btn-end').disabled = busy || S.over;
  }
  function pickCard(idx) {
    if (busy || paused || !S || S.over) return;
    var card = CARDS[S.hand[idx]];
    if (!card) return;
    if (card.cost > S.stamina) { log('Not enough stamina for ' + card.name + '.'); return; }
    if (card.kind === 'attack') {
      selected = selected === idx ? -1 : idx;
      log(selected >= 0 ? card.name + ' ready — tap an enemy to strike.' : 'Card put back.');
      render();
    } else {
      playCard(idx, -1);
    }
  }

  /* drag a card straight onto an enemy (attack/all) or drag it up
     (guard/skill); a plain tap still selects/plays as before */
  var cardDrag = null, suppressCardClick = false;
  function wireCardDrag() {
    Array.prototype.forEach.call($('hand').querySelectorAll('.card'), function (el) {
      el.addEventListener('pointerdown', function (e) {
        if (el.disabled || busy || paused || !S || S.over) return;
        cardDrag = { idx: parseInt(el.getAttribute('data-card'), 10), x0: e.clientX, y0: e.clientY,
                     ghost: null, id: e.pointerId, el: el };
      });
    });
  }
  document.addEventListener('pointermove', function (e) {
    if (!cardDrag || e.pointerId !== cardDrag.id) return;
    var dx = e.clientX - cardDrag.x0, dy = e.clientY - cardDrag.y0;
    if (!cardDrag.ghost && Math.hypot(dx, dy) > 14) {
      var r = cardDrag.el.getBoundingClientRect();
      var g = cardDrag.el.cloneNode(true);
      g.className = 'card drag-ghost'; g.removeAttribute('data-card');
      g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
      document.body.appendChild(g);
      cardDrag.ghost = g; cardDrag.w = r.width; cardDrag.h = r.height;
      cardDrag.el.classList.add('drag-src');
    }
    if (cardDrag.ghost) {
      cardDrag.ghost.style.left = (e.clientX - cardDrag.w / 2) + 'px';
      cardDrag.ghost.style.top = (e.clientY - cardDrag.h / 2) + 'px';
      var under = document.elementFromPoint(e.clientX, e.clientY);
      var foe = under && under.closest ? under.closest('.enemy') : null;
      Array.prototype.forEach.call(document.querySelectorAll('.enemy.drop-hot'), function (x) {
        if (x !== foe) x.classList.remove('drop-hot');
      });
      if (foe) foe.classList.add('drop-hot');
      cardDrag.foe = foe ? parseInt(foe.getAttribute('data-foe'), 10) : -1;
      e.preventDefault();
    }
  });
  function endCardDrag(e) {
    if (!cardDrag || (e && e.pointerId !== cardDrag.id)) return;
    var d = cardDrag; cardDrag = null;
    if (d.ghost) {
      d.ghost.remove();
      d.el.classList.remove('drag-src');
      Array.prototype.forEach.call(document.querySelectorAll('.enemy.drop-hot'), function (x) { x.classList.remove('drop-hot'); });
      suppressCardClick = true;
      setTimeout(function () { suppressCardClick = false; }, 60);
      var card = S && CARDS[S.hand[d.idx]];
      if (card && !busy && !paused && !S.over) {
        if (card.kind === 'attack') {
          if (d.foe >= 0 && S.foes[d.foe] && S.foes[d.foe].hp > 0) playCard(d.idx, d.foe);
          else log(card.name + ' put back — drag it onto an enemy to strike.');
        } else if (e.clientY < d.y0 - 50) playCard(d.idx, -1);
        else log(card.name + ' put back — drag it up to play it.');
      }
    }
  }
  document.addEventListener('pointerup', endCardDrag);
  document.addEventListener('pointercancel', endCardDrag);

  function log(msg) { $('log').textContent = msg; }
  var bannerTimer = null;
  function banner(msg) {
    var b = $('banner'); b.textContent = msg; b.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { b.classList.remove('show'); }, REDUCED ? 500 : 1400);
  }
  function foeEl(foe) {
    var idx = S.foes.indexOf(foe);
    return $('enemies').querySelector('[data-foe="' + idx + '"]');
  }
  function floatNum(el, text, cls) {
    if (!el || REDUCED) return;
    var field = $('field'), fr = field.getBoundingClientRect(), r = el.getBoundingClientRect();
    var s = document.createElement('span');
    s.className = 'floatnum ' + (cls || ''); s.textContent = text;
    s.style.left = (r.left - fr.left + r.width / 2 - 16) + 'px';
    s.style.top = (r.top - fr.top + 6) + 'px';
    field.appendChild(s);
    setTimeout(function () { s.remove(); }, 950);
  }
  function flashFoe(foe, dmg, blk, custom) {
    var el = foeEl(foe); if (!el) return;
    if (!REDUCED) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
    floatNum(el, custom || (dmg > 0 ? '-' + dmg : 'blocked'), custom ? 'heal' : dmg > 0 ? '' : 'blocked');
  }
  function floatOnKhan(text, cls) { floatNum($('khan'), text, cls); }
  function shakeKhan() { var el = $('khan'); if (REDUCED) return; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  function lungeKhan() { var el = $('khan'); if (REDUCED) return; el.classList.remove('lunge'); void el.offsetWidth; el.classList.add('lunge'); }
  function lungeFoe(foe) { var el = foeEl(foe); if (!el || REDUCED) return; el.classList.remove('lunge-l'); void el.offsetWidth; el.classList.add('lunge-l'); }

  /* ---------- overlays ---------- */
  function showOverlay(kind) {
    overlayKind = kind; paused = kind === 'pause';
    var ov = $('overlay');
    $('ov-choices').innerHTML = '';
    $('ov-alt').classList.add('hidden');
    if (kind === 'pause') {
      $('ov-title').textContent = 'Paused';
      $('ov-name').textContent = 'Stage ' + S.stage + ' — ' + STAGES[S.stage - 1].name;
      $('ov-text').textContent = 'Health ' + Math.max(0, S.hp) + '/' + S.maxHp + ' · Deck ' + S.deck.length +
        ' cards · Relics: ' + (S.relics.length ? S.relics.map(function (r) { return RELICS[r].name; }).join(', ') : 'none yet') +
        ' · Score ' + S.score + '. The run is saved at the start of this stage.';
      $('ov-main').textContent = 'Resume';
    } else if (kind === 'victory') {
      $('ov-title').textContent = 'Conquest complete';
      $('ov-name').textContent = 'The West is yours, Khan! 🏆';
      $('ov-text').textContent = 'The Dusk Warden falls and the road west lies open. Final score ' + S.score +
        ' with ' + Math.max(0, S.hp) + ' health to spare, a deck of ' + S.deck.length + ' cards and ' +
        S.relics.length + ' relics, in ' + S.turns + ' turns (' + MODES[S.mode].label + ').';
      $('ov-main').textContent = 'Ride again';
    } else if (kind === 'defeat') {
      $('ov-title').textContent = 'The ride ends';
      $('ov-name').textContent = 'Fallen at stage ' + S.stage;
      $('ov-text').textContent = 'The Khan falls at ' + STAGES[S.stage - 1].name + '. Score ' + S.score +
        ' (' + MODES[S.mode].label + '). Watch the intent signs, guard before big attacks, and draft block and draw early.';
      $('ov-main').textContent = 'Ride again';
    }
    ov.classList.remove('hidden');
    $('ov-main').focus();
  }
  function showReward() {
    overlayKind = 'reward'; paused = false;
    $('ov-title').textContent = 'Stage ' + S.stage + ' conquered';
    $('ov-name').textContent = 'Choose your spoils';
    $('ov-text').textContent = 'Health ' + Math.max(0, S.hp) + '/' + S.maxHp + ' · Deck ' + S.deck.length +
      ' cards · Score ' + S.score + '. Take one, or skip to rest and heal 6.';
    var box = $('ov-choices');
    box.innerHTML = '';
    rewardChoices().forEach(function (choice) {
      var b = document.createElement('button');
      b.type = 'button';
      if (choice.type === 'card') {
        var c = CARDS[choice.id];
        b.className = 'card';
        b.innerHTML = '<span class="card-top"><span class="cost">' + c.cost + '</span><span class="card-name">' + c.name + '</span></span>' +
          '<span class="card-kind ' + (c.kind === 'self' ? (c.block ? 'guard' : 'skill') : 'attack') + '">' + c.icon + ' ' + (c.kind === 'all' ? 'Attack all' : c.kind) + '</span>' +
          '<span class="card-text">' + c.text + '</span><span class="card-key">add to deck</span>';
        b.setAttribute('aria-label', 'Take card ' + c.name + ': ' + c.text);
      } else {
        var r = RELICS[choice.id];
        b.className = 'relic';
        b.innerHTML = '<span class="card-name">' + r.name + '</span><span class="card-kind skill">★ Relic</span>' +
          '<span class="card-text">' + r.text + '</span><span class="card-key">lasts the whole run</span>';
        b.setAttribute('aria-label', 'Take relic ' + r.name + ': ' + r.text);
      }
      b.addEventListener('click', function () { takeReward(choice); });
      box.appendChild(b);
    });
    $('ov-main').textContent = 'Rest instead (+6 health)';
    $('ov-alt').classList.add('hidden');
    $('overlay').classList.remove('hidden');
    var first = box.querySelector('button'); if (first) first.focus();
  }
  function hideOverlay() {
    $('overlay').classList.add('hidden');
    overlayKind = null; paused = false;
  }

  /* ---------- start screen ---------- */
  function refreshStart() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-mode-card]'), function (c) {
      c.classList.toggle('chosen', c.getAttribute('data-mode-card') === mode);
    });
    var run = savedRun();
    var cont = $('btn-continue');
    if (run && run.stage > 1) {
      cont.classList.remove('hidden');
      cont.textContent = 'Continue — stage ' + run.stage + ' (' + MODES[run.mode].label + ', ♥ ' + run.hp + '/' + run.maxHp + ')';
    } else cont.classList.add('hidden');
    var parts = Object.keys(MODES).map(function (m) {
      var b = best(m);
      return MODES[m].label + ': ' + (b ? b.score + (b.won ? ' 🏆' : ' (stage ' + b.stage + ')') : '—');
    });
    $('record').textContent = 'Best scores — ' + parts.join(' · ');
    updateSoundBtn();
  }
  function updateSoundBtn() {
    $('btn-sound').setAttribute('aria-label', muted ? 'Sound off' : 'Sound on');
    $('btn-sound').setAttribute('aria-pressed', muted ? 'false' : 'true');
    var wave = $('btn-sound').querySelector('.wave');
    if (wave) wave.style.opacity = muted ? '0.25' : '1';
  }
  function begin(m, resume) {
    mode = m;
    try { localStorage.setItem(LS + 'mode', mode); } catch (e) {}
    $('start').classList.add('hidden');
    $('play').classList.remove('hidden');
    hideOverlay();
    newRun(m, resume);
  }
  function toStart() {
    hideOverlay();
    $('play').classList.add('hidden');
    $('start').classList.remove('hidden');
    refreshStart();
  }

  /* ---------- wiring ---------- */
  $('khan-fig').innerHTML = KHAN_FIG;
  Array.prototype.forEach.call(document.querySelectorAll('.btn-mode-play'), function (b) {
    b.addEventListener('click', function () { begin(b.getAttribute('data-mode'), null); });
  });
  $('btn-continue').addEventListener('click', function () {
    var run = savedRun(); if (run) begin(run.mode, run);
  });
  $('btn-end').addEventListener('click', endTurn);
  $('btn-pause').addEventListener('click', function () { if (S && !S.over) showOverlay('pause'); });
  $('btn-sound').addEventListener('click', function () {
    muted = !muted;
    try { localStorage.setItem(LS + 'muted', muted ? '1' : '0'); } catch (e) {}
    updateSoundBtn();
  });
  $('ov-main').addEventListener('click', function () {
    if (overlayKind === 'pause') hideOverlay();
    else if (overlayKind === 'reward') {
      S.hp = Math.min(S.maxHp, S.hp + 6);
      log('You rest by the road and heal 6.');
      S.stage++; hideOverlay(); startStage();
    } else if (overlayKind === 'victory' || overlayKind === 'defeat') begin(S.mode, null);
  });
  $('ov-menu').addEventListener('click', toStart);
  document.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (k === 'escape' && fsElement()) return; // Esc leaves fullscreen, no pause
    if ($('play').classList.contains('hidden')) return;
    if (k === 'escape') {
      if (overlayKind === 'pause') hideOverlay();
      else if (!overlayKind && selected >= 0) { selected = -1; render(); }
      else if (!overlayKind && S && !S.over) showOverlay('pause');
      return;
    }
    if (overlayKind) return;
    if (k === 'm') { $('btn-sound').click(); return; }
    if (k === 'e' || k === 'enter' && document.activeElement === document.body) { endTurn(); return; }
    var n = parseInt(k, 10);
    if (n >= 1 && n <= 9 && S && n <= S.hand.length) pickCard(n - 1);
  });

  /* fullscreen: red button inside the game, also in the menu.
     iPhone Safari has no element fullscreen: the button stays hidden.
     If the request is refused (iframe without allowfullscreen) it hides. */
  var btnFs = $('btn-fullscreen');
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function fsSupported() {
    var el = document.documentElement;
    return !!((document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
              (el.requestFullscreen || el.webkitRequestFullscreen));
  }
  function syncFs() { btnFs.setAttribute('aria-label', fsElement() ? 'Exit fullscreen' : 'Enter fullscreen'); }
  if (!fsSupported()) btnFs.classList.add('hidden');
  document.addEventListener('fullscreenchange', syncFs);
  document.addEventListener('webkitfullscreenchange', syncFs);
  btnFs.addEventListener('click', function (e) {
    e.currentTarget.blur();
    try {
      var pr;
      if (fsElement()) pr = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen();
      else {
        var el = document.documentElement;
        pr = el.requestFullscreen ? el.requestFullscreen() : el.webkitRequestFullscreen();
      }
      if (pr && pr.catch) pr.catch(function () { btnFs.classList.add('hidden'); });
    } catch (err) { btnFs.classList.add('hidden'); }
  });
  refreshStart();

  /* hooks for screenshots and headless tests */
  window.Khan = {
    arrange: function (what) {
      begin('classic', null);
      if (what === 'boss') {
        S.stage = 10; S.hp = 41; S.deck = S.deck.concat(['crescent', 'rain', 'warcry', 'wall']);
        S.relics = ['banner', 'drum']; S.score = 1450;
        startStage();
        S.hand = ['crescent', 'slash', 'guard', 'hamstring', 'rally'];
        S.foes[0].hp = 84; S.foes[0].moveIdx = 2; S.fury = 2; S.block = 8;
        log('The Dusk Warden raises his staff — a heavy blow is coming. Guard, weaken, then strike.');
        render();
      } else if (what === 'reward') {
        S.stage = 4; S.hp = 38; S.score = 620; S.deck = S.deck.concat(['twin', 'sidestep']);
        startStage();
        S.foes.forEach(function (f) { f.hp = 0; });
        render(); showReward();
      } else {
        S.stage = 3; S.hp = 47; S.score = 340; S.deck = S.deck.concat(['twin', 'hamstring']);
        startStage();
        S.hand = ['slash', 'twin', 'guard', 'hamstring', 'feint'];
        S.foes[0].hp = 14; S.block = 8;
        log('The Cliff Archer nocks two arrows — guard or bring him down first.');
        render();
      }
    },
    state: function () {
      return S ? { stage: S.stage, hp: S.hp, maxHp: S.maxHp, score: S.score, stamina: S.stamina,
        hand: S.hand.slice(), deck: S.deck.length, relics: S.relics.slice(), over: S.over, won: S.won,
        foes: S.foes.map(function (f) { return { name: f.name, hp: f.hp, intent: intentText(f) }; }) } : null;
    },
    play: playCard, pick: pickCard, endTurn: endTurn, begin: begin
  };
})();
