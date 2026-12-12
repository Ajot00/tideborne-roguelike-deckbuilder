// TIDEBORNE deck.js — draw / discard / exhaust piles, reshuffling, the
// post-battle draft (1 of 3, or skip), and deck thinning. The deck is the
// run: every draft, skip and removal is a decision about future draws.
'use strict';
window.TB = window.TB || {};

TB.deck = (function () {
  // Seeded RNG (mulberry32). The run carries rngState so a seed shown on
  // the HUD replays the same charts, drafts and encounters.
  function rngNext(run) {
    run.rngState = (run.rngState + 0x6D2B79F5) >>> 0;
    var t = run.rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function randInt(run, n) {
    return Math.floor(rngNext(run) * n);
  }

  function shuffle(run, arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = randInt(run, i + 1);
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  function pick(run, arr) {
    return arr[randInt(run, arr.length)];
  }

  // A fresh combat's piles: the whole run deck shuffled into the draw pile.
  function newPiles(run) {
    var draw = run.deck.map(function (inst) {
      return { id: inst.id, up: !!inst.up };
    });
    shuffle(run, draw);
    return { draw: draw, hand: [], discard: [], exhaust: [] };
  }

  function drawCards(run, combat, n) {
    var drawn = 0;
    while (drawn < n) {
      if (combat.piles.hand.length >= 10) break;
      if (!combat.piles.draw.length) {
        if (!combat.piles.discard.length) break;
        combat.piles.draw = shuffle(run, combat.piles.discard);
        combat.piles.discard = [];
        combat.reshuffled = true;
      }
      combat.piles.hand.push(combat.piles.draw.pop());
      drawn++;
    }
    return drawn;
  }

  function discardHand(combat) {
    while (combat.piles.hand.length) {
      combat.piles.discard.push(combat.piles.hand.pop());
    }
  }

  function addCurseToDiscard(combat, count) {
    for (var i = 0; i < count; i++) {
      combat.piles.discard.push({ id: 'barnacle-curse', up: false });
    }
  }

  // Draft choices: weighted by rarity, one card per archetype when the
  // roll allows, so the choice is a direction for the deck, not a coin
  // flip between near-identical attacks.
  function draftChoices(run, count) {
    var pool = TB.cards.DRAFTABLE;
    var chosen = [];
    var usedArch = {};
    var guard = 0;
    while (chosen.length < count && guard < 200) {
      guard++;
      var roll = rngNext(run);
      var wantRarity = roll < 0.55 ? 'common' : (roll < 0.88 ? 'uncommon' : 'rare');
      var candidates = pool.filter(function (c) {
        return c.rarity === wantRarity &&
          chosen.indexOf(c) < 0 &&
          (chosen.length >= 3 || !usedArch[TB.cards.archetypeOf(c)]);
      });
      if (!candidates.length) {
        candidates = pool.filter(function (c) { return chosen.indexOf(c) < 0; });
      }
      var card = pick(run, candidates);
      chosen.push(card);
      usedArch[TB.cards.archetypeOf(card)] = true;
    }
    return chosen;
  }

  function archetypeTally(deck) {
    var tally = { FLOOD: 0, EBB: 0, STORM: 0, SAIL: 0, CURSE: 0 };
    deck.forEach(function (inst) {
      var def = TB.cards.byId[inst.id];
      var arch = def.tide === 'curse' ? 'CURSE' : TB.cards.archetypeOf(def);
      tally[arch]++;
    });
    return tally;
  }

  function addToDeck(run, cardId) {
    run.deck.push({ id: cardId, up: false });
    run.stats.drafted++;
  }

  function removeFromDeck(run, index) {
    if (index < 0 || index >= run.deck.length) return null;
    return run.deck.splice(index, 1)[0];
  }

  function upgradeInDeck(run, index) {
    if (index < 0 || index >= run.deck.length) return false;
    if (run.deck[index].up) return false;
    run.deck[index].up = true;
    return true;
  }

  function sortedDeck(deck) {
    return deck.slice().sort(function (a, b) {
      var da = TB.cards.byId[a.id];
      var db = TB.cards.byId[b.id];
      if (da.cost !== db.cost) return da.cost - db.cost;
      return da.name < db.name ? -1 : 1;
    });
  }

  return {
    rngNext: rngNext,
    randInt: randInt,
    shuffle: shuffle,
    pick: pick,
    newPiles: newPiles,
    drawCards: drawCards,
    discardHand: discardHand,
    addCurseToDiscard: addCurseToDiscard,
    draftChoices: draftChoices,
    archetypeTally: archetypeTally,
    addToDeck: addToDeck,
    removeFromDeck: removeFromDeck,
    upgradeInDeck: upgradeInDeck,
    sortedDeck: sortedDeck
  };
})();
