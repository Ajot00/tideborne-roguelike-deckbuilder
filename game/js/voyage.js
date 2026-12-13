// TIDEBORNE voyage.js — the run at a glance. One job: turn the raw
// combat state into the planning numbers a player (and a screenshot)
// can read in three seconds — how much damage is coming in, how much
// of it the current Block already covers, and what the tide rewards
// this turn versus next. Pure functions over combat state; ui.js
// renders the result, combat.js owns the rules that produce it.
'use strict';
window.TB = window.TB || {};

TB.voyage = (function () {
  // Total telegraphed damage from every living foe whose intent is a
  // bite. Honest intents mean this sum is exact, not an estimate:
  // BITE 5 plus BITE 7 is 12 incoming unless a foe dies first.
  function incomingDamage(combat) {
    var total = 0;
    combat.foes.forEach(function (foe) {
      if (!foe.dead && foe.intent && foe.intent.kind === 'bite') {
        total += foe.intent.amt || 0;
      }
    });
    return total;
  }

  // Damage that would actually reach the hull if the turn ended now.
  function uncoveredDamage(combat) {
    return Math.max(0, incomingDamage(combat) - (combat.block || 0));
  }

  // Non-bite threats worth naming beside the damage total: curses,
  // summons, theft and shells change what "safe" means this turn.
  function sideThreats(combat) {
    var labels = {
      curse: 'CURSE', toll: 'TOLL', summon: 'SUMMON',
      steal: 'STEAL', shell: 'SHELL'
    };
    var out = [];
    combat.foes.forEach(function (foe) {
      if (foe.dead || !foe.intent) return;
      var label = labels[foe.intent.kind];
      if (label && out.indexOf(label) < 0) out.push(label);
    });
    return out;
  }

  // The tide plan in one line: what surges now, what holds next turn.
  // Holding a FLOOD combo through a low tide is the core decision, so
  // the readout always names both halves of the alternation.
  function tidePlan(combat) {
    return combat.tide === 'high'
      ? 'FLOOD surges now · EBB holds next turn'
      : 'EBB holds now · FLOOD surges next turn';
  }

  // How many hand cards the current tide is rewarding right now.
  function surgingCards(combat) {
    var count = 0;
    combat.piles.hand.forEach(function (inst) {
      var def = TB.cards.byId[inst.id];
      if (def && TB.combat.tideMatches(def, combat.tide)) count += 1;
    });
    return count;
  }

  // The planning plate model ui.js paints above the hand.
  function planPlate(combat) {
    var incoming = incomingDamage(combat);
    var uncovered = uncoveredDamage(combat);
    return {
      incoming: incoming,
      block: combat.block || 0,
      uncovered: uncovered,
      safe: uncovered === 0,
      threats: sideThreats(combat),
      tidePlan: tidePlan(combat),
      surging: surgingCards(combat)
    };
  }

  return {
    incomingDamage: incomingDamage,
    uncoveredDamage: uncoveredDamage,
    sideThreats: sideThreats,
    tidePlan: tidePlan,
    surgingCards: surgingCards,
    planPlate: planPlate
  };
})();
