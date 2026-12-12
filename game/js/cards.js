// TIDEBORNE cards.js — the card pool: a 10-card starter deck, 30 draftable
// cards in three combining archetypes (FLOOD aggro, EBB fortress, STORM
// combo), and the Barnacle curse enemies shuffle into your deck.
// A card's tide tag is its plan: FLOOD cards surge on HIGH TIDE, EBB cards
// hold on LOW TIDE, STORM cards ignore the dial and bend the rules.
// fx keys are interpreted by combat.js; tideFx is added when the card's
// tide matches the dial. Text always states the exact numbers.
'use strict';
window.TB = window.TB || {};

TB.cards = (function () {
  var STARTER = [
    {
      id: 'harpoon', name: 'Harpoon', cost: 1, tide: 'none', type: 'attack',
      icon: 'harpoon', rarity: 'starter',
      text: 'Deal 7 damage.',
      fx: { dmg: 7 }
    },
    {
      id: 'canvas-guard', name: 'Canvas Guard', cost: 1, tide: 'none', type: 'skill',
      icon: 'sail', rarity: 'starter',
      text: 'Gain 7 Block.',
      fx: { block: 7 }
    },
    {
      id: 'call-the-tide', name: 'Call the Tide', cost: 1, tide: 'storm', type: 'skill',
      icon: 'dial', rarity: 'starter',
      text: 'Flip the tide dial. Draw 1 card.',
      fx: { flip: true, draw: 1 }
    }
  ];

  // FLOOD archetype: multi-hit, draw, and Soaked payoffs on HIGH TIDE.
  var FLOOD = [
    {
      id: 'riptide-slash', name: 'Riptide Slash', cost: 1, tide: 'flood', type: 'attack',
      icon: 'wave', rarity: 'common',
      text: 'Deal 7 damage. HIGH TIDE: +4 damage.',
      fx: { dmg: 7 }, tideFx: { dmg: 4 }
    },
    {
      id: 'foam-daggers', name: 'Foam Daggers', cost: 1, tide: 'flood', type: 'attack',
      icon: 'foam', rarity: 'common',
      text: 'Deal 3 damage 3 times. HIGH TIDE: 4 times.',
      fx: { dmg: 3, hits: 3 }, tideFx: { hits: 1 }
    },
    {
      id: 'drown-the-reef', name: 'Drown the Reef', cost: 1, tide: 'flood', type: 'attack',
      icon: 'reef', rarity: 'common',
      text: 'Deal 4 damage. Apply 2 Soaked (takes +50% from FLOOD).',
      fx: { dmg: 4, soak: 2 }
    },
    {
      id: 'wave-rider', name: 'Wave Rider', cost: 0, tide: 'flood', type: 'attack',
      icon: 'rider', rarity: 'common',
      text: 'Deal 3 damage. HIGH TIDE: draw 1 card.',
      fx: { dmg: 3 }, tideFx: { draw: 1 }
    },
    {
      id: 'surge-net', name: 'Surge Net', cost: 1, tide: 'flood', type: 'attack',
      icon: 'net', rarity: 'common',
      text: 'Deal 5 damage, draw 1. HIGH TIDE: draw 1 more.',
      fx: { dmg: 5, draw: 1 }, tideFx: { draw: 1 }
    },
    {
      id: 'salt-lance', name: 'Salt Lance', cost: 1, tide: 'flood', type: 'attack',
      icon: 'lance', rarity: 'uncommon',
      text: 'Deal 9 damage. +7 against a Soaked enemy.',
      fx: { dmg: 9, dmgIfSoaked: 7 }
    },
    {
      id: 'undertow', name: 'Undertow', cost: 2, tide: 'flood', type: 'attack',
      icon: 'spiral', rarity: 'uncommon',
      text: 'Deal 8 damage. Apply 2 Barnacled (4 dmg a turn).',
      fx: { dmg: 8, barn: 2 }
    },
    {
      id: 'breaker', name: 'Breaker', cost: 2, tide: 'flood', type: 'attack',
      icon: 'breaker', rarity: 'uncommon',
      text: 'Deal 11 damage. HIGH TIDE: +6 damage.',
      fx: { dmg: 11 }, tideFx: { dmg: 6 }
    },
    {
      id: 'highwater-song', name: 'Highwater Song', cost: 1, tide: 'flood', type: 'skill',
      icon: 'song', rarity: 'uncommon',
      text: 'Draw 2 cards. HIGH TIDE: gain 1 Wind.',
      fx: { draw: 2 }, tideFx: { wind: 1 }
    },
    {
      id: 'maelstrom', name: 'Maelstrom', cost: 3, tide: 'flood', type: 'attack',
      icon: 'maelstrom', rarity: 'rare',
      text: 'Deal 9 damage to ALL enemies. HIGH TIDE: +5.',
      fx: { dmg: 9, aoe: true }, tideFx: { dmg: 5 }
    }
  ];

  // EBB archetype: block stacks, thorns, healing and thinning on LOW TIDE.
  var EBB = [
    {
      id: 'shell-wall', name: 'Shell Wall', cost: 1, tide: 'ebb', type: 'skill',
      icon: 'shell', rarity: 'common',
      text: 'Gain 9 Block. LOW TIDE: +5 Block.',
      fx: { block: 9 }, tideFx: { block: 5 }
    },
    {
      id: 'tidepool', name: 'Tidepool', cost: 0, tide: 'ebb', type: 'skill',
      icon: 'pool', rarity: 'common',
      text: 'Gain 4 Block. LOW TIDE: draw 1 card.',
      fx: { block: 4 }, tideFx: { draw: 1 }
    },
    {
      id: 'crab-guard', name: 'Crab Guard', cost: 1, tide: 'ebb', type: 'skill',
      icon: 'crab', rarity: 'common',
      text: 'Gain 7 Block and 1 Thorns this fight.',
      fx: { block: 7, thorns: 1 }
    },
    {
      id: 'ebbing-grasp', name: 'Ebbing Grasp', cost: 1, tide: 'ebb', type: 'attack',
      icon: 'grasp', rarity: 'common',
      text: 'Deal 5 damage. Gain 5 Block. LOW TIDE: +3 Block.',
      fx: { dmg: 5, block: 5 }, tideFx: { block: 3 }
    },
    {
      id: 'still-water', name: 'Still Water', cost: 1, tide: 'ebb', type: 'skill',
      icon: 'still', rarity: 'common',
      text: 'Heal 3 HP. Draw 1 card.',
      fx: { heal: 3, draw: 1 }
    },
    {
      id: 'barnacle-skin', name: 'Barnacle Skin', cost: 1, tide: 'ebb', type: 'power',
      icon: 'barnacle', rarity: 'uncommon',
      text: 'POWER: gain 3 Thorns. Attackers take 3 back.',
      fx: { thorns: 3 }
    },
    {
      id: 'lowtide-mend', name: 'Lowtide Mend', cost: 1, tide: 'ebb', type: 'skill',
      icon: 'mend', rarity: 'uncommon',
      text: 'Heal 4 HP, gain 4 Block. LOW TIDE: heal 3 more.',
      fx: { heal: 4, block: 4 }, tideFx: { heal: 3 }
    },
    {
      id: 'scrape-clean', name: 'Scrape Clean', cost: 1, tide: 'ebb', type: 'skill',
      icon: 'scrape', rarity: 'uncommon',
      text: 'Exhaust every Barnacle in hand. Gain 6 Block each.',
      fx: { scrape: true, blockPerScrape: 6 }
    },
    {
      id: 'anchor-stance', name: 'Anchor Stance', cost: 2, tide: 'ebb', type: 'skill',
      icon: 'anchor', rarity: 'uncommon',
      text: 'Gain 14 Block. LOW TIDE: +6 Block.',
      fx: { block: 14 }, tideFx: { block: 6 }
    },
    {
      id: 'reef-armor', name: 'Reef Armor', cost: 2, tide: 'ebb', type: 'power',
      icon: 'armor', rarity: 'rare',
      text: 'POWER: gain 4 Block at the start of every turn.',
      fx: { blockTurn: 4 }
    }
  ];

  // STORM archetype: 0-cost cantrips, Wind refunds, exhaust payoffs.
  var STORM = [
    {
      id: 'gust', name: 'Gust', cost: 0, tide: 'storm', type: 'attack',
      icon: 'gust', rarity: 'common',
      text: 'Deal 2 damage. Draw 1 card.',
      fx: { dmg: 2, draw: 1 }
    },
    {
      id: 'spark-kite', name: 'Spark Kite', cost: 0, tide: 'storm', type: 'attack',
      icon: 'kite', rarity: 'common',
      text: 'Deal 4 damage.',
      fx: { dmg: 4 }
    },
    {
      id: 'second-wind', name: 'Second Wind', cost: 0, tide: 'storm', type: 'skill',
      icon: 'wind', rarity: 'common',
      text: 'Gain 1 Wind. Exhaust.',
      fx: { wind: 1, exhaust: true }
    },
    {
      id: 'catch-the-gust', name: 'Catch the Gust', cost: 1, tide: 'storm', type: 'skill',
      icon: 'tailwind', rarity: 'common',
      text: 'Gain 2 Tailwind: draw +1 for 2 turns.',
      fx: { tailwind: 2 }
    },
    {
      id: 'squall', name: 'Squall', cost: 1, tide: 'storm', type: 'attack',
      icon: 'squall', rarity: 'common',
      text: 'Deal 4 damage to ALL enemies. Draw 1.',
      fx: { dmg: 4, aoe: true, draw: 1 }
    },
    {
      id: 'lightning-net', name: 'Lightning Net', cost: 2, tide: 'storm', type: 'attack',
      icon: 'lightning', rarity: 'uncommon',
      text: 'Deal 10 damage. Apply 1 Soaked.',
      fx: { dmg: 10, soak: 1 }
    },
    {
      id: 'storm-song', name: 'Storm Song', cost: 2, tide: 'storm', type: 'power',
      icon: 'stormsong', rarity: 'uncommon',
      text: 'POWER: your attacks deal +2 damage.',
      fx: { str: 2 }
    },
    {
      id: 'eye-of-the-storm', name: 'Eye of the Storm', cost: 2, tide: 'storm', type: 'skill',
      icon: 'eye', rarity: 'uncommon',
      text: 'Draw 3 cards. Gain 1 Wind next turn.',
      fx: { draw: 3, windNext: 1 }
    },
    {
      id: 'windfall', name: 'Windfall', cost: 1, tide: 'storm', type: 'skill',
      icon: 'coin', rarity: 'uncommon',
      text: 'Gain 18 gold. Draw 1 card. Exhaust.',
      fx: { gold: 18, draw: 1, exhaust: true }
    },
    {
      id: 'thunderhead', name: 'Thunderhead', cost: 3, tide: 'storm', type: 'attack',
      icon: 'thunder', rarity: 'rare',
      text: 'Deal 19 damage. If it kills, gain 1 Wind.',
      fx: { dmg: 19, windOnKill: 1 }
    }
  ];

  var CURSE = {
    id: 'barnacle-curse', name: 'Barnacle', cost: 1, tide: 'curse', type: 'curse',
    icon: 'curse', rarity: 'curse',
    text: 'CURSE. Unplayable weight: at turn end, lose 1 Wind next turn.',
    fx: {}
  };

  var ALL = STARTER.concat(FLOOD, EBB, STORM, [CURSE]);
  var byId = {};
  ALL.forEach(function (c) { byId[c.id] = c; });

  var DRAFTABLE = FLOOD.concat(EBB, STORM); // exactly 30

  function starterDeck() {
    var deck = [];
    var i;
    for (i = 0; i < 5; i++) deck.push({ id: 'harpoon', up: false });
    for (i = 0; i < 4; i++) deck.push({ id: 'canvas-guard', up: false });
    deck.push({ id: 'call-the-tide', up: false });
    return deck; // exactly 10
  }

  // Effective numbers for a card instance: upgrades add +3 to its main
  // damage or Block, +1 to healing; the name gains a +.
  function displayName(inst) {
    var def = byId[inst.id];
    return def.name + (inst.up ? '+' : '');
  }

  function displayText(inst) {
    var def = byId[inst.id];
    if (!inst.up) return def.text;
    var t = def.text;
    if (def.fx.dmg) t = t.replace('Deal ' + def.fx.dmg, 'Deal ' + (def.fx.dmg + 3));
    if (def.fx.block) t = t.replace('Gain ' + def.fx.block + ' Block', 'Gain ' + (def.fx.block + 3) + ' Block');
    if (def.fx.heal) t = t.replace('Heal ' + def.fx.heal, 'Heal ' + (def.fx.heal + 2));
    return t;
  }

  function tideLabel(tide) {
    if (tide === 'flood') return 'FLOOD';
    if (tide === 'ebb') return 'EBB';
    if (tide === 'storm') return 'STORM';
    if (tide === 'curse') return 'CURSE';
    return 'SAIL';
  }

  function archetypeOf(def) {
    if (def.tide === 'flood') return 'FLOOD';
    if (def.tide === 'ebb') return 'EBB';
    if (def.tide === 'storm') return 'STORM';
    return 'SAIL';
  }

  return {
    STARTER: STARTER,
    FLOOD: FLOOD,
    EBB: EBB,
    STORM: STORM,
    CURSE: CURSE,
    DRAFTABLE: DRAFTABLE,
    byId: byId,
    starterDeck: starterDeck,
    displayName: displayName,
    displayText: displayText,
    tideLabel: tideLabel,
    archetypeOf: archetypeOf
  };
})();
