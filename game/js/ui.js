// TIDEBORNE ui.js — everything the player sees and touches in combat:
// the fanned hand with hover lift, enemy cards with honest intent
// badges, the brass tide dial, Wind pips, damage popups that pop and
// land, splash rings, and the chart-map parchment. State lives in
// main.js; this file renders it and reports clicks back.
'use strict';
window.TB = window.TB || {};

TB.ui = (function () {
  function el(id) { return document.getElementById(id); }

  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // One card face, used in hand, draft, shop and deck view alike so the
  // numbers a player drafts are the numbers they later play.
  function cardHTML(inst, opts) {
    opts = opts || {};
    var def = TB.cards.byId[inst.id];
    var tide = opts.tide;
    var glowing = tide && TB.combat.tideMatches(def, tide);
    var classes = ['card', 'card-' + def.tide, 'card-type-' + def.type];
    if (glowing) classes.push('card-glowing');
    if (opts.selected) classes.push('card-selected');
    if (opts.unplayable) classes.push('card-unplayable');
    if (opts.big) classes.push('card-big');
    var tideIcon = def.tide === 'flood' ? 'wave' :
      def.tide === 'ebb' ? 'shell' :
      def.tide === 'storm' ? 'storm' :
      def.tide === 'curse' ? 'curse' : 'sail';
    var keyHint = opts.keyHint ? '<span class="card-key">' + opts.keyHint + '</span>' : '';
    return '<div class="' + classes.join(' ') + '" data-hand-index="' +
      (opts.handIndex === undefined ? '' : opts.handIndex) + '">' +
      '<div class="card-cost" title="Wind cost">' + def.cost + '</div>' +
      keyHint +
      '<div class="card-name">' + esc(TB.cards.displayName(inst)) + '</div>' +
      '<div class="card-art">' + TB.render.icon(def.icon, 'card-art-icon') + '</div>' +
      '<div class="card-tide">' + TB.render.icon(tideIcon, 'tide-icon') +
        '<span>' + TB.cards.tideLabel(def.tide) + ' · ' + def.type.toUpperCase() + '</span></div>' +
      '<div class="card-text">' + esc(TB.cards.displayText(inst)) + '</div>' +
      '</div>';
  }

  function charmStripHTML(run) {
    if (!run.charms.length) {
      return '<span class="charm-empty">No charms yet — elites carry them</span>';
    }
    return run.charms.map(function (id) {
      var def = TB.charms.byId[id];
      return '<span class="charm" title="' + esc(def.name + ': ' + def.text) + '">' +
        TB.render.icon(def.icon, 'charm-icon') +
        '<span class="charm-name">' + esc(def.name) + '</span></span>';
    }).join('');
  }

  function refreshHUD(run) {
    el('hud-hp').textContent = run.hp + ' / ' + run.maxHp;
    el('hud-hp-fill').style.width = Math.max(0, (run.hp / run.maxHp) * 100) + '%';
    el('hud-gold').textContent = run.gold;
    el('hud-progress').textContent = TB.chart.progressLabel(run);
    el('hud-chart-name').textContent = TB.chart.CHART_NAMES[run.chartIdx];
    el('hud-seed').textContent = 'SEED ' + run.seed;
    el('hud-deck-count').textContent = run.deck.length;
    el('charm-strip').innerHTML = charmStripHTML(run);
  }

  // The brass dial: needle sweeps to FLOOD (left, blue) or EBB (right,
  // sand), label states the tide in words a screenshot can read.
  function refreshDial(combat) {
    var dial = el('tide-dial');
    dial.classList.toggle('dial-high', combat.tide === 'high');
    dial.classList.toggle('dial-low', combat.tide === 'low');
    el('dial-label').textContent = combat.tide === 'high' ? 'HIGH TIDE' : 'LOW TIDE';
    el('dial-sub').textContent = combat.tide === 'high'
      ? 'FLOOD cards surge' : 'EBB cards hold';
    el('dial-turn').textContent = 'TURN ' + combat.turn;
  }

  function refreshWind(combat) {
    el('wind-numeral').textContent = combat.wind;
    var pips = '';
    var total = Math.max(3, combat.wind);
    for (var i = 0; i < total; i++) {
      pips += '<span class="wind-pip' + (i < combat.wind ? ' wind-pip-on' : '') + '"></span>';
    }
    el('wind-pips').innerHTML = pips;
  }

  function statusBadges(foe) {
    var out = '';
    if (foe.block > 0) out += '<span class="status status-block">' +
      TB.render.icon('shield', 'status-icon') + foe.block + '</span>';
    if (foe.soaked > 0) out += '<span class="status status-soaked">SOAKED ' + foe.soaked + '</span>';
    if (foe.barnacled > 0) out += '<span class="status status-barn">BARNACLED ' + foe.barnacled + '</span>';
    return out;
  }

  function renderEnemies(run, combat, targeting) {
    var wrap = el('enemies');
    wrap.innerHTML = combat.foes.map(function (foe, i) {
      if (foe.dead) {
        return '<div class="enemy enemy-dead"><div class="enemy-sunk">SUNK</div>' +
          '<div class="enemy-name">' + esc(foe.name) + '</div></div>';
      }
      var intent = foe.intent;
      var hpPct = Math.max(0, (foe.hp / foe.maxHp) * 100);
      return '<div class="enemy' + (targeting ? ' enemy-targetable' : '') +
        (foe.boss ? ' enemy-boss' : '') + (foe.elite ? ' enemy-elite' : '') +
        '" data-foe-index="' + i + '">' +
        '<div class="intent-badge ' + TB.enemies.intentClass(intent) + '">' +
          TB.render.icon(TB.enemies.intentIcon(intent), 'intent-icon') +
          '<span>' + esc(TB.enemies.intentLabel(intent)) + '</span></div>' +
        '<canvas class="enemy-canvas" width="220" height="170" data-beast="' + i + '"></canvas>' +
        '<div class="enemy-name">' + esc(foe.name) +
          (foe.elite ? ' <span class="elite-tag">ELITE</span>' : '') + '</div>' +
        '<div class="enemy-hpbar"><div class="enemy-hpfill" style="width:' + hpPct + '%"></div>' +
          '<span class="enemy-hptext">' + foe.hp + ' / ' + foe.maxHp + ' HP</span></div>' +
        '<div class="enemy-status">' + statusBadges(foe) + '</div>' +
        '</div>';
    }).join('');
    // Paint each silhouette.
    var canvases = wrap.querySelectorAll('canvas[data-beast]');
    canvases.forEach(function (canvas) {
      var foe = combat.foes[Number(canvas.getAttribute('data-beast'))];
      if (foe && !foe.dead) TB.render.drawBeast(canvas, foe);
    });
    wrap.querySelectorAll('.enemy-targetable').forEach(function (node) {
      node.addEventListener('click', function () {
        TB.main.onEnemyClicked(Number(node.getAttribute('data-foe-index')));
      });
    });
  }

  function renderHand(run, combat, selectedIndex) {
    var wrap = el('hand');
    var count = combat.piles.hand.length;
    wrap.innerHTML = combat.piles.hand.map(function (inst, i) {
      var def = TB.cards.byId[inst.id];
      var playable = TB.combat.canPlay(run, combat, i);
      var angle = count > 1 ? (i - (count - 1) / 2) * 3.6 : 0;
      // Fan upward from the edges so no card text leaves the frame.
      var lift = Math.abs(i - (count - 1) / 2) * 6 - 16;
      return '<div class="hand-slot" style="transform:rotate(' + angle +
        'deg) translateY(' + lift + 'px);z-index:' + (10 + i) + '">' +
        cardHTML(inst, {
          tide: combat.tide,
          handIndex: i,
          selected: i === selectedIndex,
          unplayable: !playable,
          keyHint: i < 5 ? String(i + 1) : ''
        }) + '</div>';
    }).join('');
    wrap.querySelectorAll('.card').forEach(function (node) {
      node.addEventListener('click', function () {
        TB.main.onCardClicked(Number(node.getAttribute('data-hand-index')));
      });
    });
    el('pile-draw-count').textContent = combat.piles.draw.length;
    el('pile-discard-count').textContent = combat.piles.discard.length;
    el('pile-exhaust-count').textContent = combat.piles.exhaust.length;
  }

  function renderPlayerStatus(run, combat) {
    // The planning plate: exact incoming damage against current Block,
    // so the screenshot shows the decision, not just the hand.
    var plan = TB.voyage.planPlate(combat);
    var parts = [];
    parts.push('<span class="status plan-incoming' +
      (plan.safe ? ' plan-safe' : ' plan-danger') + '">INCOMING ' +
      plan.incoming + ' · BLOCK ' + plan.block +
      (plan.safe ? ' · COVERED' : ' · ' + plan.uncovered + ' THROUGH') +
      '</span>');
    if (plan.threats.length) {
      parts.push('<span class="status plan-threat">ALSO ' +
        plan.threats.join(' + ') + '</span>');
    }
    parts.push('<span class="status plan-tide">' + plan.tidePlan +
      ' · ' + plan.surging + ' SURGING</span>');
    if (combat.block > 0) parts.push('<span class="status status-block">' +
      TB.render.icon('shield', 'status-icon') + 'BLOCK ' + combat.block + '</span>');
    if (combat.thorns > 0) parts.push('<span class="status status-thorns">THORNS ' + combat.thorns + '</span>');
    if (combat.strength > 0) parts.push('<span class="status status-str">STRENGTH +' + combat.strength + '</span>');
    if (combat.tailwind > 0) parts.push('<span class="status status-tail">TAILWIND ' + combat.tailwind + '</span>');
    if (combat.blockTurn > 0) parts.push('<span class="status status-block">REEF ARMOR ' + combat.blockTurn + '</span>');
    el('player-status').innerHTML = parts.join('');
    el('combat-log').innerHTML = combat.log.slice(-4).map(function (line) {
      return '<div>' + esc(line) + '</div>';
    }).join('');
  }

  function refreshCombat(run, combat, selectedIndex) {
    refreshHUD(run);
    refreshDial(combat);
    refreshWind(combat);
    renderEnemies(run, combat, selectedIndex !== null && selectedIndex !== undefined);
    renderHand(run, combat, selectedIndex);
    renderPlayerStatus(run, combat);
    var endBtn = el('end-turn-btn');
    endBtn.disabled = combat.over;
    endBtn.textContent = combat.over ? '—' : 'END TURN ▸';
  }

  // Floating combat text: pops big, then lands and fades.
  function popup(text, cls, anchorEl) {
    var layer = el('popup-layer');
    var node = document.createElement('div');
    node.className = 'popup ' + (cls || '');
    node.textContent = text;
    var x = window.innerWidth / 2;
    var y = window.innerHeight * 0.38;
    if (anchorEl) {
      var rect = anchorEl.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height * 0.3;
    }
    node.style.left = (x + (Math.random() - 0.5) * 36) + 'px';
    node.style.top = y + 'px';
    layer.appendChild(node);
    setTimeout(function () { node.classList.add('popup-land'); }, 30);
    setTimeout(function () { node.remove(); }, 1150);
  }

  function splashRing(anchorEl) {
    if (!anchorEl) return;
    var rect = anchorEl.getBoundingClientRect();
    var node = document.createElement('div');
    node.className = 'splash-ring';
    node.style.left = (rect.left + rect.width / 2) + 'px';
    node.style.top = (rect.top + rect.height / 2) + 'px';
    el('popup-layer').appendChild(node);
    setTimeout(function () { node.remove(); }, 650);
  }

  function foeElement(combat, foe) {
    var idx = combat.foes.indexOf(foe);
    return document.querySelector('.enemy[data-foe-index="' + idx + '"]');
  }

  // Animate the events combat.js returned: numbers land on the right
  // beast, the dial tolls on a flip, gold chimes, curses hiss.
  function animateEvents(run, combat, events) {
    events.forEach(function (ev, i) {
      setTimeout(function () {
        switch (ev.type) {
          case 'hit':
            popup('-' + ev.amount, ev.amount >= 12 ? 'popup-big' : 'popup-dmg', foeElement(combat, ev.foe));
            splashRing(foeElement(combat, ev.foe));
            TB.audio.hit(ev.amount >= 12);
            if (ev.amount >= 14) TB.render.shake(9);
            break;
          case 'status':
            popup(ev.text, 'popup-status', foeElement(combat, ev.foe));
            break;
          case 'block':
            popup('+' + ev.amount + ' BLOCK', 'popup-block', el('player-plate'));
            TB.audio.block();
            break;
          case 'heal':
            popup('+' + ev.amount + ' HP', 'popup-heal', el('player-plate'));
            break;
          case 'power':
            popup(ev.text, 'popup-power', el('player-plate'));
            TB.audio.play();
            break;
          case 'gold':
            popup('+' + ev.amount + ' GOLD', 'popup-gold', el('hud-gold-wrap'));
            TB.audio.coin();
            break;
          case 'flip':
            TB.audio.toll(ev.tide === 'high');
            popup(ev.tide === 'high' ? 'HIGH TIDE' : 'LOW TIDE', 'popup-tide', el('tide-dial'));
            break;
          case 'wind':
            popup('+' + ev.amount + ' WIND', 'popup-wind', el('wind-plate'));
            break;
          case 'draw':
            TB.audio.draw();
            break;
          case 'scrape':
            popup('SCRAPED ' + ev.count + ' · +' + ev.amount + ' BLOCK', 'popup-block', el('player-plate'));
            TB.audio.scrape();
            break;
          case 'enemyHit':
            popup('-' + ev.hpLost + (ev.blocked ? ' (' + ev.blocked + ' blocked)' : ''),
              'popup-hurt', el('player-plate'));
            TB.audio.hurt();
            if (ev.hpLost >= 10) TB.render.shake(11);
            break;
          case 'enemyShell':
            popup('SHELL +' + ev.amount, 'popup-block', foeElement(combat, ev.foe));
            break;
          case 'curse':
            popup('+' + ev.count + ' BARNACLE CURSE', 'popup-curse', el('pile-discard'));
            TB.audio.curse();
            break;
          case 'toll':
            popup('TOLL!', 'popup-curse', foeElement(combat, ev.foe));
            TB.audio.toll(false);
            TB.render.shake(7);
            break;
          case 'netted':
            popup('GLASS NET: CURSE DISCARDED', 'popup-status', el('charm-strip'));
            break;
          case 'steal':
            popup('-' + ev.amount + ' GOLD STOLEN', 'popup-gold', el('hud-gold-wrap'));
            break;
          case 'summon':
            popup('SUMMONED!', 'popup-status', foeElement(combat, ev.foe));
            TB.audio.splash();
            break;
          case 'thorns':
            popup('THORNS -' + ev.amount, 'popup-dmg', foeElement(combat, ev.foe));
            break;
          case 'barnacleTick':
            popup('BARNACLES -' + ev.amount, 'popup-dmg', foeElement(combat, ev.foe));
            break;
          case 'barnacleTax':
            popup('BARNACLES: -' + ev.count + ' WIND NEXT TURN', 'popup-curse', el('wind-plate'));
            break;
          case 'newTurn':
            TB.audio.toll(ev.tide === 'high');
            break;
        }
      }, i * 130);
    });
  }

  // ---- Chart map parchment ----------------------------------------------
  function renderMap(run) {
    var chart = run.charts[run.chartIdx];
    var available = TB.chart.availableNodes(run);
    var availableIds = available.map(function (n) { return n.id; });
    var svg = '';
    // Edges first, under the nodes: inked where taken, lit where ahead.
    chart.rows.forEach(function (row) {
      row.forEach(function (node) {
        node.next.forEach(function (nextId) {
          var target = TB.chart.nodeById(chart, nextId);
          var cls = 'map-edge';
          if (node.taken && target.taken) cls += ' map-edge-inked';
          else if (availableIds.indexOf(nextId) >= 0 &&
                   (run.nodeId === node.id || run.nodeId === null)) cls += ' map-edge-lit';
          svg += '<line class="' + cls + '" x1="' + (node.x * 100) + '" y1="' + (node.y * 100) +
            '" x2="' + (target.x * 100) + '" y2="' + (target.y * 100) + '" />';
        });
      });
    });
    el('map-edges').innerHTML =
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none">' + svg + '</svg>';
    el('map-nodes').innerHTML = chart.rows.map(function (row) {
      return row.map(function (node) {
        var meta = TB.chart.NODE_META[node.type];
        var classes = ['map-node', 'map-node-' + node.type];
        if (node.taken) classes.push('map-node-taken');
        if (node.done) classes.push('map-node-done');
        if (availableIds.indexOf(node.id) >= 0) classes.push('map-node-available');
        if (run.nodeId === node.id) classes.push('map-node-here');
        var bossName = node.type === 'boss'
          ? (run.chartIdx === 2 ? 'THE BELLWARDEN' : 'CHART BOSS') : meta.label;
        return '<button class="' + classes.join(' ') + '" data-node-id="' + node.id +
          '" style="left:' + (node.x * 100) + '%;top:' + (node.y * 100) + '%" ' +
          'title="' + esc(bossName) + '">' +
          TB.render.icon(meta.icon, 'map-node-icon') +
          '<span class="map-node-label">' + esc(node.type === 'boss' ? bossName : meta.label.split(' —')[0]) + '</span>' +
          '</button>';
      }).join('');
    }).join('');
    el('map-nodes').querySelectorAll('.map-node-available').forEach(function (nodeEl) {
      nodeEl.addEventListener('click', function () {
        TB.main.onNodeChosen(Number(nodeEl.getAttribute('data-node-id')));
      });
    });
    el('map-title').textContent = chart.name;
    el('map-subtitle').textContent = run.chartIdx === 2
      ? 'Five rows to the drowned bell. The road ahead is lit. Chart 3 of 3 — the boss ends the run.'
      : 'Choose your channel: elites carry charms, rest heals or upgrades. 3 charts · 15 rows · boss ends each chart.';
  }

  function showBanner(text, sub) {
    var banner = el('banner');
    el('banner-text').textContent = text;
    el('banner-sub').textContent = sub || '';
    banner.classList.remove('banner-hidden');
    banner.classList.remove('banner-pop');
    void banner.offsetWidth;
    banner.classList.add('banner-pop');
    setTimeout(function () { banner.classList.add('banner-hidden'); }, 2100);
  }

  return {
    el: el,
    esc: esc,
    cardHTML: cardHTML,
    charmStripHTML: charmStripHTML,
    refreshHUD: refreshHUD,
    refreshDial: refreshDial,
    refreshWind: refreshWind,
    renderEnemies: renderEnemies,
    renderHand: renderHand,
    refreshCombat: refreshCombat,
    popup: popup,
    splashRing: splashRing,
    animateEvents: animateEvents,
    renderMap: renderMap,
    showBanner: showBanner
  };
})();
