// TIDEBORNE combat.js — the turn engine. The tide dial alternates HIGH /
// LOW every turn; FLOOD cards surge on high tide, EBB cards hold on low,
// STORM cards bend the rules. Wind is the energy budget (3 a turn).
// Enemy intents resolve exactly as their badges promise. Statuses:
// Soaked (takes +50% from FLOOD), Barnacled (4 damage a turn on enemies;
// a curse card that eats next turn's Wind in your hand), Tailwind
// (draw +1). Powers: Thorns, Strength, Reef Armor block each turn.
'use strict';
window.TB = window.TB || {};

TB.combat = (function () {
  function startCombat(run, nodeType) {
    var chartNo = run.chartIdx + 1;
    var group;
    if (nodeType === 'elite') {
      group = [TB.enemies.ELITES[chartNo]];
    } else if (nodeType === 'boss') {
      group = [TB.enemies.BOSSES[chartNo]];
    } else {
      group = TB.deck.pick(run, TB.enemies.ENCOUNTERS[chartNo]);
    }
    var rng = function () { return TB.deck.rngNext(run); };
    var foes = group.map(function (id) {
      return TB.enemies.spawn(id, run.chartIdx, rng, nodeType === 'boss');
    });
    var combat = {
      nodeType: nodeType,
      foes: foes,
      piles: TB.deck.newPiles(run),
      tide: 'high',
      turn: 1,
      wind: 3,
      windNextBonus: 0,
      block: TB.charms.amount(run, 'blockFightStart'),
      thorns: 0,
      strength: 0,
      blockTurn: 0,
      tailwind: 0,
      cursesNetted: 0,
      reshuffled: false,
      over: false,
      won: false,
      log: []
    };
    combat.wind += TB.charms.amount(run, 'windTurn1');
    var openingDraw = 5 + TB.charms.amount(run, 'drawTurn1');
    TB.deck.drawCards(run, combat, openingDraw);
    log(combat, foes.map(function (f) { return f.name; }).join(' + ') +
      ' — HIGH TIDE. The dial is yours to spend.');
    return combat;
  }

  function log(combat, text) {
    combat.log.push(text);
    if (combat.log.length > 6) combat.log.shift();
  }

  function tideMatches(def, tide) {
    return (def.tide === 'flood' && tide === 'high') ||
           (def.tide === 'ebb' && tide === 'low');
  }

  // Merge base fx, tide bonus (when the dial favors the card) and the
  // upgrade bonus into the numbers that will actually resolve.
  function effectiveFx(inst, tide) {
    var def = TB.cards.byId[inst.id];
    var fx = {};
    var k;
    for (k in def.fx) fx[k] = def.fx[k];
    if (def.tideFx && tideMatches(def, tide)) {
      for (k in def.tideFx) fx[k] = (fx[k] || 0) + def.tideFx[k];
      fx.tideBonus = true;
    }
    if (inst.up) {
      if (fx.dmg) fx.dmg += 3;
      if (fx.block) fx.block += 3;
      if (fx.heal) fx.heal += 2;
    }
    return fx;
  }

  function canPlay(run, combat, handIndex) {
    if (combat.over) return false;
    var inst = combat.piles.hand[handIndex];
    if (!inst) return false;
    var def = TB.cards.byId[inst.id];
    if (def.type === 'curse') return false;
    return def.cost <= combat.wind;
  }

  function needsTarget(inst) {
    var def = TB.cards.byId[inst.id];
    return def.type === 'attack' && !def.fx.aoe;
  }

  // Damage to one enemy: Strength adds per hit, Soaked multiplies FLOOD
  // damage by 1.5 (rounded up), Block soaks first. Returns HP lost.
  function damageEnemy(combat, foe, base, tide) {
    var amount = base + combat.strength;
    if (tide === 'flood' && foe.soaked > 0) amount = Math.ceil(amount * 1.5);
    var blocked = Math.min(foe.block, amount);
    foe.block -= blocked;
    var hpLost = amount - blocked;
    foe.hp -= hpLost;
    if (foe.hp <= 0 && !foe.dead) {
      foe.hp = 0;
      foe.dead = true;
      log(combat, foe.name + ' goes under.');
    }
    return { amount: amount, blocked: blocked, hpLost: hpLost };
  }

  function livingFoes(combat) {
    return combat.foes.filter(function (f) { return !f.dead; });
  }

  // Play a card from hand. targetIndex indexes combat.foes for attacks.
  // Returns an event list the UI animates: hits, blocks, draws, flips.
  function playCard(run, combat, handIndex, targetIndex) {
    var events = [];
    if (!canPlay(run, combat, handIndex)) return events;
    var inst = combat.piles.hand[handIndex];
    var def = TB.cards.byId[inst.id];
    var fx = effectiveFx(inst, combat.tide);
    combat.wind -= def.cost;
    combat.piles.hand.splice(handIndex, 1);
    run.stats.cardsPlayed++;

    var targets = [];
    if (fx.aoe) targets = livingFoes(combat);
    else if (def.type === 'attack') {
      var foe = combat.foes[targetIndex];
      if (!foe || foe.dead) foe = livingFoes(combat)[0];
      if (foe) targets = [foe];
    }

    var killedAny = false;
    if (fx.dmg) {
      var hits = fx.hits || 1;
      for (var h = 0; h < hits; h++) {
        targets.forEach(function (foe) {
          if (foe.dead) return;
          var base = fx.dmg;
          if (fx.dmgIfSoaked && foe.soaked > 0) base += fx.dmgIfSoaked;
          var res = damageEnemy(combat, foe, base, def.tide);
          events.push({ type: 'hit', foe: foe, amount: res.amount, blocked: res.blocked });
          if (foe.dead) killedAny = true;
        });
      }
    }
    if (fx.soak) {
      targets.forEach(function (foe) {
        if (!foe.dead) {
          foe.soaked += fx.soak;
          events.push({ type: 'status', foe: foe, text: 'SOAKED ' + foe.soaked });
        }
      });
    }
    if (fx.barn) {
      targets.forEach(function (foe) {
        if (!foe.dead) {
          foe.barnacled += fx.barn;
          events.push({ type: 'status', foe: foe, text: 'BARNACLED ' + foe.barnacled });
        }
      });
    }
    if (fx.block) {
      combat.block += fx.block;
      events.push({ type: 'block', amount: fx.block });
    }
    if (fx.heal) {
      var healed = Math.min(run.maxHp - run.hp, fx.heal);
      run.hp += healed;
      events.push({ type: 'heal', amount: healed });
    }
    if (fx.thorns) {
      combat.thorns += fx.thorns;
      events.push({ type: 'power', text: 'THORNS ' + combat.thorns });
    }
    if (fx.str) {
      combat.strength += fx.str;
      events.push({ type: 'power', text: 'STRENGTH +' + combat.strength });
    }
    if (fx.blockTurn) {
      combat.blockTurn += fx.blockTurn;
      events.push({ type: 'power', text: 'REEF ARMOR ' + combat.blockTurn });
    }
    if (fx.tailwind) {
      combat.tailwind += fx.tailwind;
      events.push({ type: 'power', text: 'TAILWIND ' + combat.tailwind });
    }
    if (fx.gold) {
      run.gold += fx.gold;
      events.push({ type: 'gold', amount: fx.gold });
    }
    if (fx.scrape) {
      var scraped = 0;
      combat.piles.hand = combat.piles.hand.filter(function (held) {
        if (held.id === 'barnacle-curse') {
          combat.piles.exhaust.push(held);
          scraped++;
          return false;
        }
        return true;
      });
      var scrapeBlock = scraped * (fx.blockPerScrape || 0);
      combat.block += scrapeBlock;
      events.push({ type: 'scrape', count: scraped, amount: scrapeBlock });
    }
    if (fx.flip) {
      combat.tide = combat.tide === 'high' ? 'low' : 'high';
      var flipWind = TB.charms.amount(run, 'windOnFlip');
      if (flipWind) combat.wind += flipWind;
      events.push({ type: 'flip', tide: combat.tide });
      log(combat, 'The dial sweeps to ' + (combat.tide === 'high' ? 'HIGH TIDE' : 'LOW TIDE') + '.');
    }
    if (fx.wind) {
      combat.wind += fx.wind;
      events.push({ type: 'wind', amount: fx.wind });
    }
    if (fx.windNext) combat.windNextBonus += fx.windNext;
    if (fx.windOnKill && killedAny) {
      combat.wind += fx.windOnKill;
      events.push({ type: 'wind', amount: fx.windOnKill });
    }
    if (fx.draw) {
      var drew = TB.deck.drawCards(run, combat, fx.draw);
      events.push({ type: 'draw', amount: drew });
    }

    if (def.type === 'power' || fx.exhaust) combat.piles.exhaust.push(inst);
    else combat.piles.discard.push(inst);

    if (fx.tideBonus) log(combat, def.name + ' rides the ' +
      (combat.tide === 'high' ? 'HIGH' : 'LOW') + ' TIDE.');
    checkVictory(run, combat);
    return events;
  }

  function checkVictory(run, combat) {
    if (!combat.over && livingFoes(combat).length === 0) {
      combat.over = true;
      combat.won = true;
      log(combat, 'The water settles. You win the node.');
    }
  }

  // Player takes damage: Block first, HP second. Returns HP lost.
  function damagePlayer(run, combat, amount) {
    var blocked = Math.min(combat.block, amount);
    combat.block -= blocked;
    var hpLost = amount - blocked;
    run.hp -= hpLost;
    if (run.hp < 0) run.hp = 0;
    return { blocked: blocked, hpLost: hpLost };
  }

  function addCurses(run, combat, count, events) {
    var net = TB.charms.amount(run, 'netFirstCurse');
    var added = 0;
    for (var i = 0; i < count; i++) {
      if (combat.cursesNetted < net) {
        combat.cursesNetted++;
        events.push({ type: 'netted' });
        log(combat, 'The Glass Net discards a Barnacle curse.');
      } else {
        TB.deck.addCurseToDiscard(combat, 1);
        added++;
      }
    }
    if (added) events.push({ type: 'curse', count: added });
  }

  // End the player's turn: Barnacles in hand eat next turn's Wind, the
  // hand discards, then every living enemy resolves its telegraphed
  // intent exactly as shown, then a fresh turn begins on the other tide.
  function endTurn(run, combat) {
    var events = [];
    if (combat.over) return events;
    var barnaclesInHand = combat.piles.hand.filter(function (inst) {
      return inst.id === 'barnacle-curse';
    }).length;
    if (barnaclesInHand) {
      combat.windNextBonus -= barnaclesInHand;
      events.push({ type: 'barnacleTax', count: barnaclesInHand });
      log(combat, barnaclesInHand + ' Barnacle(s) drag: -' + barnaclesInHand + ' Wind next turn.');
    }
    TB.deck.discardHand(combat);

    combat.foes.forEach(function (foe) {
      if (foe.dead || run.hp <= 0) return;
      // Barnacled enemies take their damage before acting.
      if (foe.barnacled > 0) {
        foe.hp -= 4;
        events.push({ type: 'barnacleTick', foe: foe, amount: 4 });
        foe.barnacled--;
        if (foe.hp <= 0) {
          foe.hp = 0;
          foe.dead = true;
          log(combat, foe.name + ' is scraped clean by its own barnacles.');
          return;
        }
      }
      foe.block = 0;
      var intent = foe.intent;
      if (intent.kind === 'bite') {
        var res = damagePlayer(run, combat, intent.amt);
        events.push({ type: 'enemyHit', foe: foe, amount: intent.amt, hpLost: res.hpLost, blocked: res.blocked });
        if (combat.thorns > 0 && !foe.dead) {
          foe.hp -= combat.thorns;
          events.push({ type: 'thorns', foe: foe, amount: combat.thorns });
          if (foe.hp <= 0) { foe.hp = 0; foe.dead = true; }
        }
      } else if (intent.kind === 'shell') {
        foe.block += intent.amt;
        events.push({ type: 'enemyShell', foe: foe, amount: intent.amt });
      } else if (intent.kind === 'curse') {
        addCurses(run, combat, intent.amt, events);
      } else if (intent.kind === 'toll') {
        events.push({ type: 'toll', foe: foe, amount: intent.amt });
        addCurses(run, combat, intent.amt, events);
      } else if (intent.kind === 'steal') {
        var stolen = Math.min(run.gold, intent.amt);
        run.gold -= stolen;
        events.push({ type: 'steal', foe: foe, amount: stolen });
      } else if (intent.kind === 'summon') {
        var rng = function () { return TB.deck.rngNext(run); };
        for (var s = 0; s < intent.amt; s++) {
          if (livingFoes(combat).length < 4) {
            var eel = TB.enemies.spawn('lantern-eel', run.chartIdx, rng, false);
            combat.foes.push(eel);
            events.push({ type: 'summon', foe: eel });
          }
        }
      }
      if (foe.soaked > 0) foe.soaked--;
      TB.enemies.advanceIntent(foe);
    });

    checkVictory(run, combat);
    if (run.hp <= 0) {
      combat.over = true;
      combat.won = false;
      return events;
    }
    if (combat.over) return events;

    // Fresh turn: dial sweeps to the other tide, Wind refills, Block
    // resets (then powers and charms re-apply), draw a new hand.
    combat.turn++;
    run.stats.turns++;
    combat.tide = combat.tide === 'high' ? 'low' : 'high';
    combat.wind = Math.max(0, 3 + combat.windNextBonus);
    combat.windNextBonus = 0;
    combat.block = combat.blockTurn + TB.charms.amount(run, 'blockTurnStart');
    var drawCount = 5;
    if (combat.tailwind > 0) {
      drawCount += 1;
      combat.tailwind--;
    }
    TB.deck.drawCards(run, combat, drawCount);
    events.push({ type: 'newTurn', tide: combat.tide, turn: combat.turn });
    log(combat, 'Turn ' + combat.turn + ' — ' +
      (combat.tide === 'high' ? 'HIGH TIDE' : 'LOW TIDE') + '.');
    return events;
  }

  // Rewards for a won fight, before the draft.
  function rewards(run, combat) {
    var chartNo = run.chartIdx + 1;
    var gold = 12 + chartNo * 6 + TB.deck.randInt(run, 10);
    if (combat.nodeType === 'elite') gold += 25;
    if (combat.nodeType === 'boss') gold += 40;
    return { gold: gold };
  }

  return {
    startCombat: startCombat,
    canPlay: canPlay,
    needsTarget: needsTarget,
    playCard: playCard,
    endTurn: endTurn,
    damagePlayer: damagePlayer,
    livingFoes: livingFoes,
    effectiveFx: effectiveFx,
    tideMatches: tideMatches,
    rewards: rewards,
    log: log
  };
})();
