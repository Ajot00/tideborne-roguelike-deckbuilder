// TIDEBORNE enemies.js — 12 enemy types: 8 reef beasts, 3 elites, and the
// Bellwarden who ends the run. Every enemy telegraphs an honest intent:
// the badge number is exactly what resolves at the end of your turn.
// Intent cycles are fixed lists the player can learn; chart depth scales
// HP and bite damage so Chart 3 bites harder than the Shallows.
'use strict';
window.TB = window.TB || {};

TB.enemies = (function () {
  // kind drives the canvas silhouette in render.js; accent is its one color.
  var DEFS = [
    {
      id: 'reef-crab', name: 'Reef Crab', kind: 'crab', accent: '#e4572e',
      hp: 26, chart: 1, elite: false,
      cycle: [
        { kind: 'bite', amt: 7 },
        { kind: 'shell', amt: 8 },
        { kind: 'bite', amt: 9 }
      ],
      flavor: 'It guards the shallows like it owns the tide.'
    },
    {
      id: 'lantern-eel', name: 'Lantern Eel', kind: 'eel', accent: '#f2c14e',
      hp: 22, chart: 1, elite: false,
      cycle: [
        { kind: 'bite', amt: 6 },
        { kind: 'bite', amt: 8 },
        { kind: 'curse', amt: 1 }
      ],
      flavor: 'Its light is a promise it never keeps.'
    },
    {
      id: 'gull-raider', name: 'Gull Raider', kind: 'gull', accent: '#e8e3d5',
      hp: 20, chart: 1, elite: false,
      cycle: [
        { kind: 'steal', amt: 12 },
        { kind: 'bite', amt: 7 },
        { kind: 'bite', amt: 7 }
      ],
      flavor: 'It wants your gold more than your life.'
    },
    {
      id: 'kelp-wraith', name: 'Kelp Wraith', kind: 'wraith', accent: '#7fb069',
      hp: 30, chart: 2, elite: false,
      cycle: [
        { kind: 'curse', amt: 1 },
        { kind: 'bite', amt: 9 },
        { kind: 'shell', amt: 10 }
      ],
      flavor: 'Drowned sailors, still holding the rigging.'
    },
    {
      id: 'shellback-brute', name: 'Shellback Brute', kind: 'turtle', accent: '#4e937a',
      hp: 44, chart: 2, elite: false,
      cycle: [
        { kind: 'shell', amt: 12 },
        { kind: 'bite', amt: 12 },
        { kind: 'bite', amt: 9 }
      ],
      flavor: 'Slow, patient, and built like a harbor wall.'
    },
    {
      id: 'storm-petrel', name: 'Storm Petrel', kind: 'petrel', accent: '#9db4c0',
      hp: 24, chart: 2, elite: false,
      cycle: [
        { kind: 'bite', amt: 5 },
        { kind: 'bite', amt: 5 },
        { kind: 'bite', amt: 11 }
      ],
      flavor: 'It rides the gust that is about to hit you.'
    },
    {
      id: 'drowned-chorister', name: 'Drowned Chorister', kind: 'chorister', accent: '#8e7cc3',
      hp: 34, chart: 3, elite: false,
      cycle: [
        { kind: 'curse', amt: 1 },
        { kind: 'bite', amt: 11 },
        { kind: 'curse', amt: 1 },
        { kind: 'bite', amt: 13 }
      ],
      flavor: 'It still sings the bell\'s part of the hymn.'
    },
    {
      id: 'barnacle-hulk', name: 'Barnacle Hulk', kind: 'hulk', accent: '#b08968',
      hp: 56, chart: 3, elite: false,
      cycle: [
        { kind: 'bite', amt: 13 },
        { kind: 'shell', amt: 14 },
        { kind: 'bite', amt: 10 }
      ],
      flavor: 'A wreck that refused to stay sunk.'
    },
    {
      id: 'captain-wreck', name: 'Captain Wreck', kind: 'captain', accent: '#d1495b',
      hp: 56, chart: 1, elite: true,
      cycle: [
        { kind: 'bite', amt: 11 },
        { kind: 'steal', amt: 20 },
        { kind: 'bite', amt: 14 },
        { kind: 'shell', amt: 12 }
      ],
      flavor: 'Elite. He taxed these waters for forty years.'
    },
    {
      id: 'mother-of-eels', name: 'Mother of Eels', kind: 'mother', accent: '#f2c14e',
      hp: 54, chart: 2, elite: true,
      cycle: [
        { kind: 'summon', amt: 1 },
        { kind: 'bite', amt: 12 },
        { kind: 'curse', amt: 1 },
        { kind: 'bite', amt: 15 }
      ],
      flavor: 'Elite. Every lantern in the maze is her child.'
    },
    {
      id: 'glass-leviathan', name: 'The Glass Leviathan', kind: 'leviathan', accent: '#7fd1d8',
      hp: 78, chart: 3, elite: true,
      cycle: [
        { kind: 'bite', amt: 16 },
        { kind: 'shell', amt: 18 },
        { kind: 'bite', amt: 12 },
        { kind: 'curse', amt: 2 }
      ],
      flavor: 'Elite. You can see the drowned fleet inside it.'
    },
    {
      id: 'bellwarden', name: 'THE BELLWARDEN', kind: 'bellwarden', accent: '#e9b44c',
      hp: 116, chart: 3, elite: false, boss: true,
      cycle: [
        { kind: 'bite', amt: 14 },
        { kind: 'summon', amt: 2 },
        { kind: 'toll', amt: 2 },
        { kind: 'shell', amt: 16 }
      ],
      flavor: 'It rings the flood in. Ring it silent, or drown.'
    }
  ];

  var byId = {};
  DEFS.forEach(function (d) { byId[d.id] = d; });

  // Encounter tables per chart: arrays of enemy-id groups. Chart bosses
  // guard the end of charts 1 and 2; the Bellwarden ends chart 3.
  var ENCOUNTERS = {
    1: [
      ['reef-crab'],
      ['lantern-eel', 'reef-crab'],
      ['gull-raider', 'lantern-eel'],
      ['reef-crab', 'reef-crab'],
      ['gull-raider']
    ],
    2: [
      ['kelp-wraith', 'storm-petrel'],
      ['shellback-brute'],
      ['storm-petrel', 'storm-petrel', 'lantern-eel'],
      ['kelp-wraith', 'reef-crab'],
      ['shellback-brute', 'storm-petrel']
    ],
    3: [
      ['drowned-chorister', 'barnacle-hulk'],
      ['barnacle-hulk', 'storm-petrel'],
      ['drowned-chorister', 'drowned-chorister'],
      ['barnacle-hulk'],
      ['kelp-wraith', 'drowned-chorister', 'storm-petrel']
    ]
  };

  var ELITES = { 1: 'captain-wreck', 2: 'mother-of-eels', 3: 'glass-leviathan' };
  var BOSSES = { 1: 'captain-wreck', 2: 'mother-of-eels', 3: 'bellwarden' };
  // Chart 1/2 boss nodes reuse the chart elite at boss scale; the run's
  // true end is always the Bellwarden on Chart 3.

  function intentLabel(intent) {
    if (!intent) return '';
    switch (intent.kind) {
      case 'bite': return 'BITE ' + intent.amt;
      case 'shell': return 'SHELL +' + intent.amt;
      case 'curse': return intent.amt > 1 ? 'CURSE x' + intent.amt : 'CURSE';
      case 'steal': return 'STEAL ' + intent.amt;
      case 'summon': return 'SUMMON ' + intent.amt;
      case 'toll': return 'TOLL: +' + intent.amt + ' Barnacles';
      default: return intent.kind.toUpperCase() + ' ' + intent.amt;
    }
  }

  function intentIcon(intent) {
    switch (intent.kind) {
      case 'bite': return 'fang';
      case 'shell': return 'shield';
      case 'curse': return 'swirl';
      case 'steal': return 'coin';
      case 'summon': return 'eel';
      case 'toll': return 'bell';
      default: return 'fang';
    }
  }

  function intentClass(intent) {
    if (intent.kind === 'bite') return 'intent-bite';
    if (intent.kind === 'shell') return 'intent-shell';
    if (intent.kind === 'curse' || intent.kind === 'toll') return 'intent-curse';
    if (intent.kind === 'steal') return 'intent-steal';
    return 'intent-summon';
  }

  // Build a live enemy instance scaled to the chart it is met on.
  function spawn(id, chartIdx, rng, bossScale) {
    var def = byId[id];
    var depth = Math.max(0, chartIdx - (def.chart - 1));
    var hpScale = 1 + depth * 0.18 + (bossScale ? 0.1 : 0);
    var maxHp = Math.round(def.hp * hpScale);
    var cycle = def.cycle.map(function (step) {
      var amt = step.amt;
      if (step.kind === 'bite') amt += depth + (bossScale ? 2 : 0);
      if (step.kind === 'shell') amt += depth * 2;
      return { kind: step.kind, amt: amt };
    });
    return {
      id: def.id,
      name: def.name,
      kind: def.kind,
      accent: def.accent,
      flavor: def.flavor,
      elite: !!def.elite,
      boss: !!def.boss,
      maxHp: maxHp,
      hp: maxHp,
      block: 0,
      soaked: 0,
      barnacled: 0,
      cycle: cycle,
      step: 0,
      intent: cycle[0],
      phase: rng ? rng() * Math.PI * 2 : 0,
      dead: false
    };
  }

  function advanceIntent(enemy) {
    enemy.step = (enemy.step + 1) % enemy.cycle.length;
    enemy.intent = enemy.cycle[enemy.step];
  }

  return {
    DEFS: DEFS,
    byId: byId,
    ENCOUNTERS: ENCOUNTERS,
    ELITES: ELITES,
    BOSSES: BOSSES,
    intentLabel: intentLabel,
    intentIcon: intentIcon,
    intentClass: intentClass,
    spawn: spawn,
    advanceIntent: advanceIntent
  };
})();
