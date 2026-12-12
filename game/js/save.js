// TIDEBORNE save.js — localStorage persistence: the in-progress run (so a
// refresh mid-voyage resumes on the chart map), the last seed sailed, and
// best-run records shown on the title screen. Everything is optional:
// with storage unavailable the game simply plays session-only.
'use strict';
window.TB = window.TB || {};

TB.save = (function () {
  var RUN_KEY = 'tideborne.run.v1';
  var BEST_KEY = 'tideborne.bests.v1';
  var SEED_KEY = 'tideborne.seed.v1';

  function read(key) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function write(key, value) {
    try {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Storage full or blocked: play on without saving.
    }
  }

  // Only the serializable run fields; charts are plain data already.
  function saveRun(run) {
    if (!run) { write(RUN_KEY, null); return; }
    write(RUN_KEY, {
      seed: run.seed,
      rngState: run.rngState,
      hp: run.hp,
      maxHp: run.maxHp,
      gold: run.gold,
      deck: run.deck,
      charms: run.charms,
      chartIdx: run.chartIdx,
      nodeId: run.nodeId,
      charts: run.charts,
      stats: run.stats
    });
    write(SEED_KEY, run.seed);
  }

  function loadRun() {
    var data = read(RUN_KEY);
    if (!data || !data.charts || !data.deck) return null;
    if (data.hp <= 0) return null;
    return data;
  }

  function clearRun() {
    write(RUN_KEY, null);
  }

  function lastSeed() {
    return read(SEED_KEY);
  }

  function bests() {
    return read(BEST_KEY) || { wins: 0, runs: 0, deepest: 0, bestSeed: null };
  }

  // Record a finished run: wins, total runs, deepest chart reached.
  function recordRun(run, won) {
    var b = bests();
    b.runs++;
    if (won) {
      b.wins++;
      b.bestSeed = run.seed;
    }
    var depth = run.chartIdx + 1;
    if (depth > b.deepest) b.deepest = depth;
    write(BEST_KEY, b);
    return b;
  }

  return {
    saveRun: saveRun,
    loadRun: loadRun,
    clearRun: clearRun,
    lastSeed: lastSeed,
    bests: bests,
    recordRun: recordRun
  };
})();
