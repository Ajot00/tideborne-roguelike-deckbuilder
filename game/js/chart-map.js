// TIDEBORNE chart-map.js — the map of rooms that ends a run: 3 numbered
// charts (1 The Shallows, 2 Reef Maze, 3 The Drowned Bell), each a
// branching node map of 5 rows ending in a boss node. Route choice is
// pre-visible risk: elite for a charm, rest to heal or upgrade, shop to
// buy or thin the deck. The whole chart is shown; the taken route is
// inked and the road ahead stays lit.
'use strict';
window.TB = window.TB || {};

TB.chart = (function () {
  var CHART_NAMES = ['CHART 1 · THE SHALLOWS', 'CHART 2 · REEF MAZE', 'CHART 3 · THE DROWNED BELL'];
  var ROWS = 5;

  var NODE_META = {
    battle: { icon: 'swords', label: 'Battle' },
    elite: { icon: 'skull', label: 'Elite — win a charm' },
    event: { icon: 'question', label: 'Event' },
    shop: { icon: 'coin', label: 'Shop — buy / remove' },
    rest: { icon: 'anchor', label: 'Rest — heal or upgrade' },
    treasure: { icon: 'chest', label: 'Treasure' },
    boss: { icon: 'bell', label: 'Boss' }
  };

  // Node-type recipe per row. Row 0 is always a battle so every run opens
  // with cards in hand; row 4 is the single boss node; middle rows mix
  // risk and recovery, with at least one rest or shop per chart.
  function rowTypes(run, chartIdx, row, count) {
    if (row === 0) return fill(count, 'battle');
    if (row === ROWS - 1) return ['boss'];
    var bag;
    if (row === 1) bag = ['battle', 'event', 'battle', 'treasure'];
    else if (row === 2) bag = ['elite', 'shop', 'battle', 'event'];
    else bag = ['rest', 'elite', 'battle', 'shop'];
    if (chartIdx === 2 && row === 3) bag = ['rest', 'battle', 'elite', 'rest'];
    var types = [];
    var shuffled = TB.deck.shuffle(run, bag.slice());
    for (var i = 0; i < count; i++) types.push(shuffled[i % shuffled.length]);
    return types;
  }

  function fill(n, v) {
    var out = [];
    for (var i = 0; i < n; i++) out.push(v);
    return out;
  }

  // Build one chart: rows of nodes with x positions spread across the
  // parchment, edges from each node to the nearest one or two nodes in
  // the next row, so routes branch and rejoin like channels in a reef.
  function buildChart(run, chartIdx) {
    var rows = [];
    var id = 0;
    for (var row = 0; row < ROWS; row++) {
      var count;
      if (row === ROWS - 1) count = 1;
      else if (row === 0) count = 3;
      else count = 3 + TB.deck.randInt(run, 2); // 3 or 4
      var types = rowTypes(run, chartIdx, row, count);
      var nodes = [];
      for (var i = 0; i < count; i++) {
        var spread = count === 1 ? 0.5 : 0.14 + (0.72 * i) / (count - 1);
        var jitter = count === 1 ? 0 : (TB.deck.rngNext(run) - 0.5) * 0.05;
        nodes.push({
          id: id++,
          chart: chartIdx,
          row: row,
          col: i,
          type: types[i],
          x: spread + jitter,
          y: 0.88 - row * 0.19,
          next: [],
          done: false,
          taken: false
        });
      }
      rows.push(nodes);
    }
    // Wire edges forward: nearest neighbour always, second-nearest often.
    for (var r = 0; r < ROWS - 1; r++) {
      rows[r].forEach(function (node) {
        var sorted = rows[r + 1].slice().sort(function (a, b) {
          return Math.abs(a.x - node.x) - Math.abs(b.x - node.x);
        });
        node.next.push(sorted[0].id);
        if (sorted[1] && TB.deck.rngNext(run) < 0.65) node.next.push(sorted[1].id);
      });
      // Guarantee every next-row node is reachable from somewhere.
      rows[r + 1].forEach(function (target) {
        var reachable = rows[r].some(function (n) { return n.next.indexOf(target.id) >= 0; });
        if (!reachable) {
          var nearest = rows[r].slice().sort(function (a, b) {
            return Math.abs(a.x - target.x) - Math.abs(b.x - target.x);
          })[0];
          nearest.next.push(target.id);
        }
      });
    }
    return { index: chartIdx, name: CHART_NAMES[chartIdx], rows: rows };
  }

  function buildAll(run) {
    return [buildChart(run, 0), buildChart(run, 1), buildChart(run, 2)];
  }

  function nodeById(chart, id) {
    for (var r = 0; r < chart.rows.length; r++) {
      for (var i = 0; i < chart.rows[r].length; i++) {
        if (chart.rows[r][i].id === id) return chart.rows[r][i];
      }
    }
    return null;
  }

  // Nodes the player may sail to next: row 0 at chart start, otherwise
  // the forward edges of the node just cleared.
  function availableNodes(run) {
    var chart = run.charts[run.chartIdx];
    if (run.nodeId === null || run.nodeId === undefined) return chart.rows[0].slice();
    var current = nodeById(chart, run.nodeId);
    if (!current) return [];
    return current.next.map(function (id) { return nodeById(chart, id); });
  }

  function currentRow(run) {
    if (run.nodeId === null || run.nodeId === undefined) return 0;
    var node = nodeById(run.charts[run.chartIdx], run.nodeId);
    return node ? node.row : 0;
  }

  function progressLabel(run) {
    return 'CHART ' + (run.chartIdx + 1) + ' · NODE ' + (currentRow(run) + 1) + '/' + ROWS;
  }

  return {
    CHART_NAMES: CHART_NAMES,
    ROWS: ROWS,
    NODE_META: NODE_META,
    buildAll: buildAll,
    buildChart: buildChart,
    nodeById: nodeById,
    availableNodes: availableNodes,
    currentRow: currentRow,
    progressLabel: progressLabel
  };
})();
