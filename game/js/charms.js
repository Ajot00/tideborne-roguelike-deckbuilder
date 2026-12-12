// TIDEBORNE charms.js — 10 passive charms (the relic slot). Elites,
// treasure chests and chart bosses grant them; each one bends a rule the
// player already understands, so runs differ by charm as well as by draw.
// Hooks are read by combat.js / events.js / main.js at named moments.
'use strict';
window.TB = window.TB || {};

TB.charms = (function () {
  var DEFS = [
    {
      id: 'conch-second-wind', name: 'Conch of Second Wind', icon: 'conch',
      text: '+1 Wind on the first turn of every fight.',
      hook: 'windTurn1', amt: 1
    },
    {
      id: 'brass-compass', name: 'Brass Compass', icon: 'compass',
      text: 'The needle always finds coin: +40 gold when taken.',
      hook: 'goldOnTake', amt: 40
    },
    {
      id: 'salt-heart', name: 'Salt Heart', icon: 'heart',
      text: 'Heal 6 HP after defeating an elite or boss.',
      hook: 'healAfterElite', amt: 6
    },
    {
      id: 'glass-net', name: 'Glass Net', icon: 'net',
      text: 'The first Barnacle curse each fight is discarded free.',
      hook: 'netFirstCurse', amt: 1
    },
    {
      id: 'iron-anchor', name: 'Iron Anchor', icon: 'anchor',
      text: 'Start every fight with 8 Block.',
      hook: 'blockFightStart', amt: 8
    },
    {
      id: 'pearl-lens', name: 'Pearl Lens', icon: 'lens',
      text: 'Card drafts offer 4 cards instead of 3.',
      hook: 'draftPlus', amt: 1
    },
    {
      id: 'storm-bottle', name: 'Storm Bottle', icon: 'bottle',
      text: 'Gain 1 Wind whenever you flip the tide dial.',
      hook: 'windOnFlip', amt: 1
    },
    {
      id: 'kelp-rope', name: 'Kelp Rope', icon: 'rope',
      text: 'Draw 1 extra card on the first turn of every fight.',
      hook: 'drawTurn1', amt: 1
    },
    {
      id: 'coral-bell', name: 'Coral Bell', icon: 'bell',
      text: 'Heal 2 HP after every battle won.',
      hook: 'healAfterBattle', amt: 2
    },
    {
      id: 'wreckwood-shield', name: 'Wreckwood Shield', icon: 'shield',
      text: 'Gain 2 Block at the start of every turn.',
      hook: 'blockTurnStart', amt: 2
    }
  ];

  var byId = {};
  DEFS.forEach(function (d) { byId[d.id] = d; });

  function has(run, id) {
    return run.charms.indexOf(id) >= 0;
  }

  function amount(run, hook) {
    var total = 0;
    run.charms.forEach(function (id) {
      var def = byId[id];
      if (def && def.hook === hook) total += def.amt;
    });
    return total;
  }

  // Offer a charm the run does not own yet, chosen by the run's seeded RNG
  // so the same seed always offers the same charms.
  function randomUnowned(run, rng) {
    var pool = DEFS.filter(function (d) { return !has(run, d.id); });
    if (!pool.length) return null;
    return pool[Math.floor(rng() * pool.length)];
  }

  function grant(run, id) {
    if (has(run, id)) return false;
    run.charms.push(id);
    var def = byId[id];
    if (def.hook === 'goldOnTake') run.gold += def.amt;
    return true;
  }

  return {
    DEFS: DEFS,
    byId: byId,
    has: has,
    amount: amount,
    randomUnowned: randomUnowned,
    grant: grant
  };
})();
