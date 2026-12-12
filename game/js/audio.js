// TIDEBORNE audio.js — WebAudio synthesis only, no assets: a bell toll
// when the tide dial sweeps, splashes for FLOOD cards, a dry scrape for
// EBB, thumps for damage, a coin chime for gold. Sound starts on the
// first user gesture, as browsers require; every call is safe muted.
'use strict';
window.TB = window.TB || {};

TB.audio = (function () {
  var ctx = null;
  var master = null;
  var muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch (e) {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted || !ensure()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, delay) {
    if (muted || !ensure()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 900;
    filter.Q.value = 0.8;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.25, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  // The drowned bell: two inharmonic partials, long decay.
  function toll(high) {
    var base = high ? 392 : 294;
    tone(base, 1.4, 'sine', 0.32);
    tone(base * 2.76, 0.9, 'sine', 0.14);
    tone(base * 5.4, 0.4, 'sine', 0.05);
    noise(0.25, 0.06, 2400);
  }

  function splash() {
    noise(0.35, 0.3, 700);
    noise(0.2, 0.18, 1600, 0.05);
    tone(220, 0.25, 'sine', 0.1, 90);
  }

  function scrape() {
    noise(0.22, 0.16, 320);
    tone(140, 0.18, 'triangle', 0.12, 90);
  }

  function hit(big) {
    noise(0.12, big ? 0.4 : 0.25, 500);
    tone(big ? 90 : 130, 0.22, 'sine', 0.35, 45);
  }

  function hurt() {
    tone(180, 0.3, 'sawtooth', 0.12, 70);
    noise(0.2, 0.2, 400);
  }

  function block() {
    tone(520, 0.12, 'triangle', 0.16, 380);
    noise(0.08, 0.1, 2000);
  }

  function coin() {
    tone(1320, 0.12, 'square', 0.07);
    tone(1760, 0.22, 'square', 0.07, null, 0.07);
  }

  function draw() {
    noise(0.09, 0.08, 2600);
  }

  function play() {
    noise(0.07, 0.1, 1800);
    tone(660, 0.08, 'triangle', 0.08, 880);
  }

  function curse() {
    tone(233, 0.5, 'sawtooth', 0.08, 110);
    tone(246, 0.5, 'sawtooth', 0.08, 116, 0.02);
  }

  function win() {
    [392, 494, 587, 784].forEach(function (f, i) {
      tone(f, 0.9, 'sine', 0.22, null, i * 0.16);
      tone(f * 2.76, 0.5, 'sine', 0.07, null, i * 0.16);
    });
  }

  function lose() {
    [294, 262, 220, 147].forEach(function (f, i) {
      tone(f, 0.8, 'triangle', 0.2, null, i * 0.22);
    });
  }

  function setMuted(value) {
    muted = !!value;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    ensure: ensure,
    toll: toll,
    splash: splash,
    scrape: scrape,
    hit: hit,
    hurt: hurt,
    block: block,
    coin: coin,
    draw: draw,
    play: play,
    curse: curse,
    win: win,
    lose: lose,
    setMuted: setMuted,
    isMuted: isMuted
  };
})();
