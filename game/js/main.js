// TIDEBORNE main.js — screen flow and wiring: title, chart map, combat,
// draft, shop, rest, events, treasure, deck view, win and death. Owns
// the run state every other module renders or mutates. Keyboard: 1-5
// play a card, Space/E end turn, M map, D deck, Esc closes overlays.
'use strict';
window.TB = window.TB || {};

TB.main = (function () {
  var state = {
    screen: 'title',
    run: null,
    combat: null,
    selected: null,
    overlay: null,
    pendingAfterDraft: null,
    shop: null,
    removeMode: null,
    upgradeMode: false
  };

  function el(id) { return document.getElementById(id); }

  function newRun(seed) {
    var run = {
      seed: seed,
      rngState: (seed * 2654435761) >>> 0,
      hp: 75,
      maxHp: 75,
      gold: 60,
      deck: TB.cards.starterDeck(),
      charms: [],
      chartIdx: 0,
      nodeId: null,
      charts: null,
      stats: {
        turns: 0, cardsPlayed: 0, drafted: 0, skipped: 0,
        battlesWon: 0, elitesWon: 0, goldEarned: 0
      }
    };
    run.charts = TB.chart.buildAll(run);
    return run;
  }

  function showScreen(name) {
    state.screen = name;
    ['title', 'map', 'combat', 'end'].forEach(function (screen) {
      el('screen-' + screen).classList.toggle('screen-active', screen === name);
    });
    el('hud').classList.toggle('hud-hidden', name === 'title');
    if (state.run && name !== 'title') TB.ui.refreshHUD(state.run);
  }

  function openOverlay(html) {
    state.overlay = true;
    el('overlay-card').innerHTML = html;
    el('overlay').classList.remove('overlay-hidden');
  }

  function closeOverlay() {
    state.overlay = null;
    state.removeMode = null;
    state.upgradeMode = false;
    el('overlay').classList.add('overlay-hidden');
    el('overlay-card').innerHTML = '';
  }

  function startRun(seed) {
    TB.audio.ensure();
    state.run = newRun(seed);
    state.combat = null;
    state.selected = null;
    TB.save.saveRun(state.run);
    showScreen('map');
    TB.ui.renderMap(state.run);
    TB.ui.showBanner('CHART 1 · THE SHALLOWS',
      'Sail 3 charts. Ring the drowned bell. Seed ' + seed + '.');
    TB.audio.toll(true);
  }

  function resumeRun(saved) {
    state.run = saved;
    state.combat = null;
    state.selected = null;
    showScreen('map');
    TB.ui.renderMap(state.run);
    TB.ui.showBanner('VOYAGE RESUMED', TB.chart.CHART_NAMES[state.run.chartIdx] +
      ' · seed ' + state.run.seed);
  }

  // ---- Map routing -------------------------------------------------------
  function onNodeChosen(nodeId) {
    var run = state.run;
    var chart = run.charts[run.chartIdx];
    var node = TB.chart.nodeById(chart, nodeId);
    if (!node) return;
    TB.audio.ensure();
    TB.audio.splash();
    node.taken = true;
    run.nodeId = node.id;
    TB.save.saveRun(run);
    TB.ui.refreshHUD(run);
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      beginCombat(node.type);
    } else if (node.type === 'shop') {
      openShop();
    } else if (node.type === 'rest') {
      openRest();
    } else if (node.type === 'treasure') {
      openTreasure();
    } else if (node.type === 'event') {
      openEvent();
    }
  }

  function nodeCleared() {
    var run = state.run;
    var node = TB.chart.nodeById(run.charts[run.chartIdx], run.nodeId);
    if (node) node.done = true;
    TB.save.saveRun(run);
    // Boss of chart 1/2: heal a little, sail to the next chart.
    if (node && node.type === 'boss' && run.chartIdx < 2) {
      run.chartIdx++;
      run.nodeId = null;
      var healed = Math.min(run.maxHp - run.hp, 18);
      run.hp += healed;
      TB.save.saveRun(run);
      showScreen('map');
      TB.ui.renderMap(run);
      TB.ui.showBanner(TB.chart.CHART_NAMES[run.chartIdx],
        'Chart cleared. +' + healed + ' HP. The water deepens.');
      TB.audio.toll(true);
      return;
    }
    showScreen('map');
    TB.ui.renderMap(run);
  }

  // ---- Combat flow -------------------------------------------------------
  function beginCombat(nodeType) {
    var run = state.run;
    state.combat = TB.combat.startCombat(run, nodeType);
    state.selected = null;
    showScreen('combat');
    TB.ui.refreshCombat(run, state.combat, null);
    var foeNames = state.combat.foes.map(function (f) { return f.name; }).join(' + ');
    if (nodeType === 'boss') {
      TB.ui.showBanner(run.chartIdx === 2 ? 'THE BELLWARDEN' : 'CHART BOSS',
        foeNames + ' — read the intent badge, then plan the tide.');
      TB.audio.toll(false);
    } else if (nodeType === 'elite') {
      TB.ui.showBanner('ELITE', foeNames + ' — win a charm.');
    }
  }

  function onCardClicked(handIndex) {
    var run = state.run;
    var combat = state.combat;
    if (!combat || combat.over || state.overlay) return;
    TB.audio.ensure();
    var inst = combat.piles.hand[handIndex];
    if (!inst) return;
    if (!TB.combat.canPlay(run, combat, handIndex)) {
      var def = TB.cards.byId[inst.id];
      TB.ui.popup(def.type === 'curse' ? 'BARNACLE: UNPLAYABLE' : 'NOT ENOUGH WIND',
        'popup-curse', el('wind-plate'));
      return;
    }
    if (TB.combat.needsTarget(inst)) {
      // Click card, then click enemy. Clicking again deselects.
      state.selected = state.selected === handIndex ? null : handIndex;
      TB.ui.refreshCombat(run, combat, state.selected);
      if (state.selected !== null) {
        TB.ui.popup('CHOOSE A TARGET', 'popup-status', el('enemies'));
      }
      return;
    }
    playAndRefresh(handIndex, null);
  }

  function onEnemyClicked(foeIndex) {
    if (state.selected === null || !state.combat) return;
    var handIndex = state.selected;
    state.selected = null;
    playAndRefresh(handIndex, foeIndex);
  }

  function playAndRefresh(handIndex, foeIndex) {
    var run = state.run;
    var combat = state.combat;
    var inst = combat.piles.hand[handIndex];
    var def = TB.cards.byId[inst.id];
    if (def.tide === 'flood') TB.audio.splash();
    else if (def.tide === 'ebb') TB.audio.scrape();
    else TB.audio.play();
    var events = TB.combat.playCard(run, combat, handIndex, foeIndex);
    TB.ui.refreshCombat(run, combat, null);
    TB.ui.animateEvents(run, combat, events);
    if (combat.over) setTimeout(combatFinished, 900);
  }

  function endTurnClicked() {
    var run = state.run;
    var combat = state.combat;
    if (!combat || combat.over || state.overlay) return;
    TB.audio.ensure();
    state.selected = null;
    var events = TB.combat.endTurn(run, combat);
    TB.ui.refreshCombat(run, combat, null);
    TB.ui.animateEvents(run, combat, events);
    if (combat.over) setTimeout(combatFinished, 1100);
  }

  function combatFinished() {
    var run = state.run;
    var combat = state.combat;
    if (!combat.won) {
      endRun(false);
      return;
    }
    run.stats.battlesWon++;
    var reward = TB.combat.rewards(run, combat);
    run.gold += reward.gold;
    run.stats.goldEarned += reward.gold;
    var healAfter = TB.charms.amount(run, 'healAfterBattle');
    if (combat.nodeType === 'elite' || combat.nodeType === 'boss') {
      run.stats.elitesWon++;
      healAfter += TB.charms.amount(run, 'healAfterElite');
    }
    if (healAfter) run.hp = Math.min(run.maxHp, run.hp + healAfter);
    TB.audio.coin();

    var isFinalBoss = combat.nodeType === 'boss' && run.chartIdx === 2;
    var charm = null;
    if (combat.nodeType === 'elite' || combat.nodeType === 'boss') {
      charm = TB.charms.randomUnowned(run, function () { return TB.deck.rngNext(run); });
      if (charm) TB.charms.grant(run, charm.id);
    }
    state.combat = null;
    TB.save.saveRun(run);
    if (isFinalBoss) {
      endRun(true);
      return;
    }
    openDraft({
      title: combat.nodeType === 'elite' ? 'ELITE SUNK — DRAFT A CARD' :
        combat.nodeType === 'boss' ? 'BOSS SUNK — DRAFT A CARD' : 'VICTORY — DRAFT A CARD',
      sub: '+' + reward.gold + ' gold' +
        (healAfter ? ' · +' + healAfter + ' HP (charms)' : '') +
        (charm ? ' · Charm: ' + charm.name + ' — ' + charm.text : ''),
      after: nodeCleared
    });
  }

  // ---- Draft -------------------------------------------------------------
  function openDraft(opts) {
    var run = state.run;
    var count = 3 + TB.charms.amount(run, 'draftPlus');
    var choices = TB.deck.draftChoices(run, count);
    var tally = TB.deck.archetypeTally(run.deck);
    state.pendingAfterDraft = opts.after;
    var cardsHtml = choices.map(function (def, i) {
      return '<button class="draft-choice" data-draft-index="' + i + '">' +
        TB.ui.cardHTML({ id: def.id, up: false }, { big: true }) + '</button>';
    }).join('');
    openOverlay(
      '<h2 class="overlay-title">' + TB.ui.esc(opts.title) + '</h2>' +
      '<p class="overlay-sub">' + TB.ui.esc(opts.sub || '') + '</p>' +
      '<p class="overlay-meta">Deck ' + run.deck.length + ' cards · FLOOD ' + tally.FLOOD +
        ' · EBB ' + tally.EBB + ' · STORM ' + tally.STORM +
        ' · Skipping keeps the deck lean.</p>' +
      '<div class="draft-row">' + cardsHtml +
        '<button class="draft-choice draft-skip" id="draft-skip">' +
          '<span class="skip-word">SKIP</span>' +
          '<span class="skip-sub">Take no card.<br>A lean deck draws its best cards more often.</span>' +
        '</button></div>'
    );
    el('overlay-card').querySelectorAll('[data-draft-index]').forEach(function (node) {
      node.addEventListener('click', function () {
        var def = choices[Number(node.getAttribute('data-draft-index'))];
        TB.deck.addToDeck(run, def.id);
        TB.audio.play();
        finishDraft(def.name + ' joins the deck (' + run.deck.length + ' cards).');
      });
    });
    el('draft-skip').addEventListener('click', function () {
      run.stats.skipped++;
      finishDraft('Skipped. The deck stays at ' + run.deck.length + ' cards.');
    });
  }

  function finishDraft(message) {
    var after = state.pendingAfterDraft;
    state.pendingAfterDraft = null;
    closeOverlay();
    TB.save.saveRun(state.run);
    if (after) after();
    TB.ui.showBanner('DRAFT', message);
  }

  // ---- Shop / rest / treasure / event ------------------------------------
  function openShop() {
    var run = state.run;
    state.shop = TB.events.shopStock(run);
    renderShop('The Reef Trader lays out her wares on a turtle shell.');
  }

  function renderShop(message) {
    var run = state.run;
    var shop = state.shop;
    var cardsHtml = shop.cards.map(function (item, i) {
      return '<div class="shop-item">' +
        TB.ui.cardHTML({ id: item.def.id, up: false }, { big: true }) +
        '<button class="btn btn-buy" data-buy-index="' + i + '"' +
          (item.sold || run.gold < item.price ? ' disabled' : '') + '>' +
          (item.sold ? 'SOLD' : 'BUY · ' + item.price + ' GOLD') + '</button></div>';
    }).join('');
    openOverlay(
      '<h2 class="overlay-title">REEF TRADER</h2>' +
      '<p class="overlay-sub">' + TB.ui.esc(message) + '</p>' +
      '<p class="overlay-meta">You carry ' + run.gold + ' gold · Deck ' + run.deck.length + ' cards</p>' +
      '<div class="draft-row">' + cardsHtml + '</div>' +
      '<div class="overlay-actions">' +
        '<button class="btn" id="shop-remove"' +
          (shop.removeUsed || run.gold < shop.removePrice ? ' disabled' : '') + '>' +
          'REMOVE A CARD · ' + shop.removePrice + ' GOLD</button>' +
        '<button class="btn btn-primary" id="shop-leave">SAIL ON ▸</button>' +
      '</div>'
    );
    el('overlay-card').querySelectorAll('[data-buy-index]').forEach(function (node) {
      node.addEventListener('click', function () {
        var item = shop.cards[Number(node.getAttribute('data-buy-index'))];
        if (item.sold || run.gold < item.price) return;
        run.gold -= item.price;
        item.sold = true;
        TB.deck.addToDeck(run, item.def.id);
        TB.audio.coin();
        TB.ui.refreshHUD(run);
        renderShop(item.def.name + ' is yours. Deck: ' + run.deck.length + ' cards.');
      });
    });
    el('shop-remove').addEventListener('click', function () {
      if (shop.removeUsed || run.gold < shop.removePrice) return;
      openDeckPicker('REMOVE A CARD', 'Thinning is power: pick the card that leaves the deck forever.',
        function (deckIndex) {
          run.gold -= shop.removePrice;
          shop.removeUsed = true;
          var removed = TB.deck.removeFromDeck(run, deckIndex);
          TB.audio.scrape();
          TB.ui.refreshHUD(run);
          renderShop(TB.cards.byId[removed.id].name + ' cut away. Deck: ' + run.deck.length + ' cards.');
        });
    });
    el('shop-leave').addEventListener('click', function () {
      closeOverlay();
      nodeCleared();
    });
  }

  function openRest() {
    var run = state.run;
    var heal = TB.events.restHeal(run);
    openOverlay(
      '<h2 class="overlay-title">ANCHOR REST</h2>' +
      '<p class="overlay-sub">A calm eddy behind the reef. Mend the crew, or sharpen the deck.</p>' +
      '<p class="overlay-meta">HP ' + run.hp + ' / ' + run.maxHp + ' · Deck ' + run.deck.length + ' cards</p>' +
      '<div class="overlay-actions overlay-actions-big">' +
        '<button class="btn btn-primary" id="rest-heal">REST · HEAL ' + heal + ' HP</button>' +
        '<button class="btn" id="rest-upgrade">UPGRADE A CARD (+3)</button>' +
      '</div>'
    );
    el('rest-heal').addEventListener('click', function () {
      var healed = Math.min(run.maxHp - run.hp, heal);
      run.hp += healed;
      TB.audio.toll(true);
      closeOverlay();
      nodeCleared();
      TB.ui.showBanner('RESTED', '+' + healed + ' HP. HP ' + run.hp + ' / ' + run.maxHp + '.');
    });
    el('rest-upgrade').addEventListener('click', function () {
      openDeckPicker('UPGRADE A CARD', 'Upgraded cards deal +3 damage or gain +3 Block (heals +2).',
        function (deckIndex) {
          if (TB.deck.upgradeInDeck(run, deckIndex)) {
            TB.audio.play();
            closeOverlay();
            nodeCleared();
            TB.ui.showBanner('UPGRADED', TB.cards.displayName(run.deck[deckIndex]) + ' is ready.');
          }
        }, true);
    });
  }

  function openTreasure() {
    var run = state.run;
    var loot = TB.events.treasure(run);
    run.gold += loot.gold;
    run.stats.goldEarned += loot.gold;
    var charmLine = 'The chest holds only coin and a very smug crab.';
    if (loot.charm && TB.charms.grant(run, loot.charm.id)) {
      charmLine = 'Charm gained: ' + loot.charm.name + ' — ' + loot.charm.text;
    }
    TB.audio.coin();
    TB.ui.refreshHUD(run);
    openOverlay(
      '<h2 class="overlay-title">TREASURE</h2>' +
      '<p class="overlay-sub">A chest from a ship that did not make it. +' + loot.gold + ' gold.</p>' +
      '<p class="overlay-meta">' + TB.ui.esc(charmLine) + '</p>' +
      '<div class="charm-strip-overlay">' + TB.ui.charmStripHTML(run) + '</div>' +
      '<div class="overlay-actions"><button class="btn btn-primary" id="treasure-leave">SAIL ON ▸</button></div>'
    );
    el('treasure-leave').addEventListener('click', function () {
      closeOverlay();
      nodeCleared();
    });
  }

  function openEvent() {
    var run = state.run;
    var event = TB.events.randomEvent(run);
    var choicesHtml = event.choices.map(function (choice, i) {
      var disabled = choice.needsGold && run.gold < choice.needsGold;
      return '<button class="btn event-choice" data-event-index="' + i + '"' +
        (disabled ? ' disabled' : '') + '>' +
        '<span class="event-choice-label">' + TB.ui.esc(choice.label) + '</span>' +
        '<span class="event-choice-detail">' + TB.ui.esc(choice.detail) +
          (disabled ? ' (needs ' + choice.needsGold + ' gold)' : '') + '</span></button>';
    }).join('');
    openOverlay(
      '<h2 class="overlay-title">' + TB.ui.esc(event.title.toUpperCase()) + '</h2>' +
      '<p class="overlay-sub">' + TB.ui.esc(event.body) + '</p>' +
      '<div class="event-choices">' + choicesHtml + '</div>'
    );
    el('overlay-card').querySelectorAll('[data-event-index]').forEach(function (node) {
      node.addEventListener('click', function () {
        var choice = event.choices[Number(node.getAttribute('data-event-index'))];
        var result = TB.events.applyChoice(run, choice);
        TB.ui.refreshHUD(run);
        if (result.draft) {
          openDraft({ title: 'THE LETTER DRAFTS A CARD', sub: result.text, after: nodeCleared });
        } else if (result.remove) {
          openDeckPicker('REMOVE A CARD', result.text + 'Pick the card that leaves the deck.',
            function (deckIndex) {
              var removed = TB.deck.removeFromDeck(run, deckIndex);
              closeOverlay();
              nodeCleared();
              TB.ui.showBanner('DECK THINNED', TB.cards.byId[removed.id].name + ' removed.');
            });
        } else {
          closeOverlay();
          nodeCleared();
          TB.ui.showBanner(event.title.toUpperCase(), result.text);
        }
      });
    });
  }

  // Deck picker shared by removal and upgrade; deck view is read-only.
  function openDeckPicker(title, sub, onPick, upgradeOnly) {
    var run = state.run;
    var indexed = run.deck.map(function (inst, i) { return { inst: inst, i: i }; });
    indexed.sort(function (a, b) {
      var da = TB.cards.byId[a.inst.id];
      var db = TB.cards.byId[b.inst.id];
      return da.cost - db.cost || (da.name < db.name ? -1 : 1);
    });
    var cardsHtml = indexed.map(function (entry) {
      var disabled = upgradeOnly && (entry.inst.up || entry.inst.id === 'barnacle-curse');
      return '<button class="deck-pick' + (disabled ? ' deck-pick-disabled' : '') +
        '" data-deck-index="' + entry.i + '"' + (disabled ? ' disabled' : '') + '>' +
        TB.ui.cardHTML(entry.inst, {}) + '</button>';
    }).join('');
    openOverlay(
      '<h2 class="overlay-title">' + TB.ui.esc(title) + '</h2>' +
      '<p class="overlay-sub">' + TB.ui.esc(sub) + '</p>' +
      '<div class="deck-grid">' + cardsHtml + '</div>'
    );
    el('overlay-card').querySelectorAll('[data-deck-index]').forEach(function (node) {
      node.addEventListener('click', function () {
        onPick(Number(node.getAttribute('data-deck-index')));
      });
    });
  }

  function openDeckView() {
    var run = state.run;
    if (!run) return;
    var tally = TB.deck.archetypeTally(run.deck);
    var cardsHtml = TB.deck.sortedDeck(run.deck).map(function (inst) {
      return '<div class="deck-pick deck-pick-static">' + TB.ui.cardHTML(inst, {}) + '</div>';
    }).join('');
    openOverlay(
      '<h2 class="overlay-title">YOUR DECK · ' + run.deck.length + ' CARDS</h2>' +
      '<p class="overlay-sub">FLOOD ' + tally.FLOOD + ' · EBB ' + tally.EBB +
        ' · STORM ' + tally.STORM + ' · SAIL ' + tally.SAIL +
        (tally.CURSE ? ' · CURSE ' + tally.CURSE : '') +
        ' — 30 draftable cards, 10 charms, 12 enemy types, 3 charts.</p>' +
      '<div class="deck-grid">' + cardsHtml + '</div>' +
      '<div class="overlay-actions"><button class="btn btn-primary" id="deck-close">CLOSE (ESC)</button></div>'
    );
    el('deck-close').addEventListener('click', closeOverlay);
  }

  // ---- Run end -----------------------------------------------------------
  function endRun(won) {
    var run = state.run;
    var bests = TB.save.recordRun(run, won);
    TB.save.clearRun();
    state.combat = null;
    showScreen('end');
    el('end-title').textContent = won ? 'THE BELL RINGS CLEAR' : 'THE SEA KEEPS YOU';
    el('end-sub').textContent = won
      ? 'The Bellwarden sinks silent. The flood season breaks, and every drowned ' +
        'rooftop in the archipelago hears morning again.'
      : 'Your sails fold under ' + TB.chart.CHART_NAMES[run.chartIdx] +
        '. The tide dial keeps sweeping without you.';
    var rows = [
      ['Seed', run.seed],
      ['Chart reached', (run.chartIdx + 1) + ' of 3'],
      ['Turns sailed', run.stats.turns],
      ['Cards played', run.stats.cardsPlayed],
      ['Cards drafted / skipped', run.stats.drafted + ' / ' + run.stats.skipped],
      ['Deck size', run.deck.length + ' cards'],
      ['Charms carried', run.charms.length + ' of 10'],
      ['Battles won', run.stats.battlesWon],
      ['Elites & bosses sunk', run.stats.elitesWon],
      ['HP remaining', Math.max(0, run.hp) + ' / ' + run.maxHp],
      ['Gold in the hold', run.gold],
      ['Lifetime', bests.wins + ' bells rung in ' + bests.runs + ' runs']
    ];
    el('end-stats').innerHTML = rows.map(function (row) {
      return '<div class="stat-row"><span>' + row[0] + '</span><strong>' + row[1] + '</strong></div>';
    }).join('');
    el('end-charms').innerHTML = TB.ui.charmStripHTML(run);
    if (won) TB.audio.win();
    else TB.audio.lose();
  }

  // ---- Input -------------------------------------------------------------
  function onKey(event) {
    var key = event.key;
    if (key === 'Escape') {
      if (state.overlay && !state.pendingAfterDraft) closeOverlay();
      else if (state.selected !== null) {
        state.selected = null;
        if (state.combat) TB.ui.refreshCombat(state.run, state.combat, null);
      }
      return;
    }
    if (state.screen === 'title' && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      startRun(randomSeed());
      return;
    }
    if (!state.run) return;
    if (key === 'd' || key === 'D') {
      if (!state.overlay) openDeckView();
      return;
    }
    if ((key === 'm' || key === 'M') && state.screen === 'combat' && !state.overlay) {
      TB.ui.showBanner(TB.chart.CHART_NAMES[state.run.chartIdx],
        TB.chart.progressLabel(state.run) + ' — finish this fight to sail on.');
      return;
    }
    if (state.screen !== 'combat' || state.overlay) return;
    if (key >= '1' && key <= '5') {
      onCardClicked(Number(key) - 1);
    } else if (key === ' ' || key === 'e' || key === 'E') {
      event.preventDefault();
      endTurnClicked();
    }
  }

  function randomSeed() {
    return 1000 + Math.floor(Math.random() * 9000);
  }

  function refreshTitle() {
    var bests = TB.save.bests();
    var saved = TB.save.loadRun();
    el('title-bests').textContent = bests.runs
      ? 'Bells rung: ' + bests.wins + ' · Runs: ' + bests.runs +
        ' · Deepest chart: ' + bests.deepest + ' of 3'
      : 'No voyages yet. The bell is waiting.';
    el('resume-btn').classList.toggle('btn-hidden', !saved);
    if (saved) {
      el('resume-btn').textContent = 'RESUME VOYAGE · SEED ' + saved.seed +
        ' · CHART ' + (saved.chartIdx + 1);
    }
    var seedInput = el('seed-input');
    if (!seedInput.value) seedInput.value = TB.save.lastSeed() || randomSeed();
  }

  function init() {
    TB.render.initSea(el('sea'));
    refreshTitle();
    showScreen('title');
    el('start-btn').addEventListener('click', function () {
      var seed = parseInt(el('seed-input').value, 10);
      if (!seed || seed < 1) seed = randomSeed();
      startRun(seed);
    });
    el('resume-btn').addEventListener('click', function () {
      var saved = TB.save.loadRun();
      if (saved) resumeRun(saved);
    });
    el('sail-again-btn').addEventListener('click', function () {
      refreshTitle();
      showScreen('title');
    });
    el('end-turn-btn').addEventListener('click', endTurnClicked);
    el('deck-btn').addEventListener('click', openDeckView);
    el('map-btn').addEventListener('click', function () {
      if (state.screen === 'map' && state.run) TB.ui.renderMap(state.run);
      else if (state.run) {
        TB.ui.showBanner(TB.chart.CHART_NAMES[state.run.chartIdx],
          TB.chart.progressLabel(state.run));
      }
    });
    el('mute-btn').addEventListener('click', function () {
      var muted = TB.audio.setMuted(!TB.audio.isMuted());
      el('mute-btn').textContent = muted ? 'SOUND OFF' : 'SOUND ON';
    });
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', function () { TB.audio.ensure(); }, { once: true });
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    state: state,
    onCardClicked: onCardClicked,
    onEnemyClicked: onEnemyClicked,
    onNodeChosen: onNodeChosen,
    startRun: startRun
  };
})();
