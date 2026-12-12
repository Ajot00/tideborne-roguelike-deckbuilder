// TIDEBORNE events.js — the non-combat rooms: events with real choices,
// the shop (buy a card, or pay to thin the deck), rest (heal OR upgrade),
// and treasure. Prices and payouts scale with chart depth so gold stays
// a decision all the way to the Bellwarden.
'use strict';
window.TB = window.TB || {};

TB.events = (function () {
  var EVENTS = [
    {
      id: 'sunken-bell-buoy',
      title: 'The Sunken Buoy',
      body: 'A bell-buoy tolls under the surface, though nothing moves it. ' +
        'Something glints in the weed below: coin, or teeth.',
      choices: [
        { label: 'Dive for the glint', detail: 'Gain 35 gold, take 6 damage.', fx: { gold: 35, hurt: 6 } },
        { label: 'Ring it once and sail on', detail: 'Heal 5 HP.', fx: { heal: 5 } }
      ]
    },
    {
      id: 'wrecked-mail-boat',
      title: 'The Mail Boat',
      body: 'A wrecked mail boat rides the swell, letters still sealed in oilskin. ' +
        'One envelope is addressed to you, in your own hand.',
      choices: [
        { label: 'Open your letter', detail: 'Draft a card right now.', fx: { draft: true } },
        { label: 'Sell the salvage', detail: 'Gain 28 gold.', fx: { gold: 28 } }
      ]
    },
    {
      id: 'tide-shrine',
      title: 'Shrine of the Two Tides',
      body: 'Two stone dials face each other across a pool that never ripples. ' +
        'Offerings of shell and salt crust the rim.',
      choices: [
        { label: 'Offer 20 gold', detail: 'Upgrade a random card.', fx: { gold: -20, upgradeRandom: true }, needsGold: 20 },
        { label: 'Drink from the pool', detail: 'Heal 10 HP. Gain a Barnacle curse.', fx: { heal: 10, curse: true } }
      ]
    },
    {
      id: 'gull-parliament',
      title: 'The Gull Parliament',
      body: 'A hundred gulls debate on a drowned roof. Their speaker demands ' +
        'tribute, or entertainment.',
      choices: [
        { label: 'Pay the tribute', detail: 'Lose 15 gold. They bless the sails: heal 8.', fx: { gold: -15, heal: 8 }, needsGold: 15 },
        { label: 'Sing a storm-song', detail: 'Gain 22 gold from impressed gulls.', fx: { gold: 22 } }
      ]
    },
    {
      id: 'glass-reef',
      title: 'The Glass Reef',
      body: 'The reef here is blown glass, chiming in the swell. A perfect ' +
        'lens sits in a hollow, guarded by edges.',
      choices: [
        { label: 'Reach in bare-handed', detail: 'Take 8 damage. Gain a charm.', fx: { hurt: 8, charm: true } },
        { label: 'Chart it and move on', detail: 'Nothing happens. The chiming fades.', fx: {} }
      ]
    },
    {
      id: 'old-lighthouse',
      title: 'The Old Lighthouse',
      body: 'The lamp still turns, though the keeper is a coat on a hook. ' +
        'The logbook\'s last entry is tomorrow\'s date.',
      choices: [
        { label: 'Sleep in the lamp room', detail: 'Heal 14 HP.', fx: { heal: 14 } },
        { label: 'Read the logbook', detail: 'Remove a card from your deck.', fx: { remove: true } }
      ]
    }
  ];

  function randomEvent(run) {
    return TB.deck.pick(run, EVENTS);
  }

  // Apply an event choice; returns a result line plus flags the main
  // screen flow needs (open a draft, a removal picker, a charm banner).
  function applyChoice(run, choice) {
    var fx = choice.fx;
    var result = { text: '', draft: false, remove: false, charm: null };
    if (fx.gold) {
      run.gold = Math.max(0, run.gold + fx.gold);
      result.text += (fx.gold > 0 ? '+' + fx.gold + ' gold. ' : fx.gold + ' gold. ');
    }
    if (fx.heal) {
      var healed = Math.min(run.maxHp - run.hp, fx.heal);
      run.hp += healed;
      result.text += 'Healed ' + healed + ' HP. ';
    }
    if (fx.hurt) {
      run.hp = Math.max(1, run.hp - fx.hurt);
      result.text += 'Took ' + fx.hurt + ' damage. ';
    }
    if (fx.curse) {
      run.deck.push({ id: 'barnacle-curse', up: false });
      result.text += 'A Barnacle joins your deck. ';
    }
    if (fx.upgradeRandom) {
      var candidates = run.deck
        .map(function (inst, i) { return { inst: inst, i: i }; })
        .filter(function (x) { return !x.inst.up && x.inst.id !== 'barnacle-curse'; });
      if (candidates.length) {
        var chosen = TB.deck.pick(run, candidates);
        run.deck[chosen.i].up = true;
        result.text += TB.cards.displayName(run.deck[chosen.i]) + ' upgraded. ';
      }
    }
    if (fx.draft) result.draft = true;
    if (fx.remove) result.remove = true;
    if (fx.charm) {
      var charm = TB.charms.randomUnowned(run, function () { return TB.deck.rngNext(run); });
      if (charm && TB.charms.grant(run, charm.id)) {
        result.charm = charm;
        result.text += 'Charm gained: ' + charm.name + '. ';
      } else {
        run.gold += 30;
        result.text += 'No charm left to gain: +30 gold instead. ';
      }
    }
    if (!result.text) result.text = 'The sea keeps its counsel.';
    return result;
  }

  // Shop stock: three cards priced by rarity and chart, one removal
  // service. Thinning is power, so removal is priced like a card.
  function shopStock(run) {
    var chartNo = run.chartIdx + 1;
    var cards = TB.deck.draftChoices(run, 3).map(function (def) {
      var base = def.rarity === 'rare' ? 95 : def.rarity === 'uncommon' ? 65 : 45;
      return { def: def, price: base + chartNo * 5, sold: false };
    });
    return {
      cards: cards,
      removePrice: 55 + chartNo * 10,
      removeUsed: false
    };
  }

  function restHeal(run) {
    return Math.round(run.maxHp * 0.3);
  }

  function treasure(run) {
    var gold = 30 + (run.chartIdx + 1) * 15 + TB.deck.randInt(run, 20);
    var charm = TB.charms.randomUnowned(run, function () { return TB.deck.rngNext(run); });
    return { gold: gold, charm: charm };
  }

  return {
    EVENTS: EVENTS,
    randomEvent: randomEvent,
    applyChoice: applyChoice,
    shopStock: shopStock,
    restHeal: restHeal,
    treasure: treasure
  };
})();
