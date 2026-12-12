// TIDEBORNE render.js — all drawing is code: the animated storm-sea
// canvas behind every screen, big readable enemy silhouettes with one
// accent color each, and the small icon set cards and badges share.
// No image assets, no fonts, nothing fetched: shapes and gradients only.
'use strict';
window.TB = window.TB || {};

TB.render = (function () {
  var seaCanvas = null;
  var seaCtx = null;
  var seaStart = 0;
  var shakeUntil = 0;
  var shakePower = 0;

  function initSea(canvas) {
    seaCanvas = canvas;
    seaCtx = canvas.getContext('2d');
    seaStart = performance.now();
    resizeSea();
    window.addEventListener('resize', resizeSea);
    requestAnimationFrame(drawSea);
  }

  function resizeSea() {
    if (!seaCanvas) return;
    seaCanvas.width = window.innerWidth;
    seaCanvas.height = window.innerHeight;
  }

  function shake(power) {
    shakePower = power || 8;
    shakeUntil = performance.now() + 320;
  }

  function drawSea(now) {
    requestAnimationFrame(drawSea);
    if (!seaCtx) return;
    var w = seaCanvas.width;
    var h = seaCanvas.height;
    var t = (now - seaStart) / 1000;
    var ctx = seaCtx;
    ctx.save();
    if (now < shakeUntil) {
      var remain = (shakeUntil - now) / 320;
      ctx.translate(
        (Math.random() - 0.5) * shakePower * remain,
        (Math.random() - 0.5) * shakePower * remain
      );
    }
    // Night storm sky into deep teal water.
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0a2436');
    sky.addColorStop(0.45, '#0d3a4a');
    sky.addColorStop(0.72, '#0a4a56');
    sky.addColorStop(1, '#062e3a');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, w + 40, h + 40);

    // Drowned moon and its broken reflection.
    var moonX = w * 0.82;
    var moonY = h * 0.14;
    var glow = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 130);
    glow.addColorStop(0, 'rgba(244,236,205,0.9)');
    glow.addColorStop(0.25, 'rgba(244,236,205,0.25)');
    glow.addColorStop(1, 'rgba(244,236,205,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(moonX - 140, moonY - 140, 280, 280);
    ctx.fillStyle = '#f4eccd';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,36,54,0.85)';
    ctx.beginPath();
    ctx.arc(moonX - 14, moonY - 6, 26, 0, Math.PI * 2);
    ctx.fill();

    // Far drowned rooftops and a lighthouse silhouette.
    ctx.fillStyle = 'rgba(6,32,44,0.9)';
    drawRoofs(ctx, w, h, t);
    drawLighthouse(ctx, w * 0.08, h * 0.62, h, t);

    // Layered wave bands, nearer bands darker and faster.
    for (var band = 0; band < 5; band++) {
      var baseY = h * (0.58 + band * 0.09);
      var amp = 5 + band * 2.4;
      var speed = 0.5 + band * 0.35;
      ctx.beginPath();
      ctx.moveTo(-20, h + 20);
      for (var x = -20; x <= w + 20; x += 14) {
        var y = baseY +
          Math.sin(x * 0.008 + t * speed + band * 1.7) * amp +
          Math.sin(x * 0.021 - t * speed * 1.4) * amp * 0.4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w + 20, h + 20);
      ctx.closePath();
      var alpha = 0.25 + band * 0.16;
      ctx.fillStyle = 'rgba(4,44,56,' + alpha + ')';
      ctx.fill();
      // Foam crest line.
      ctx.beginPath();
      for (var fx = -20; fx <= w + 20; fx += 14) {
        var fy = baseY +
          Math.sin(fx * 0.008 + t * speed + band * 1.7) * amp +
          Math.sin(fx * 0.021 - t * speed * 1.4) * amp * 0.4;
        if (fx === -20) ctx.moveTo(fx, fy);
        else ctx.lineTo(fx, fy);
      }
      ctx.strokeStyle = 'rgba(214,240,232,' + (0.10 + band * 0.07) + ')';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Rain streaks, slanted by the storm wind.
    ctx.strokeStyle = 'rgba(190,225,235,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var i = 0; i < 70; i++) {
      var rx = ((i * 173 + t * 420) % (w + 120)) - 60;
      var ry = ((i * 97 + t * 640) % (h + 60)) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 16);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawRoofs(ctx, w, h, t) {
    var base = h * 0.64;
    var roofs = [0.16, 0.26, 0.38, 0.55, 0.68, 0.9];
    roofs.forEach(function (fx, i) {
      var x = w * fx;
      var rw = 46 + (i % 3) * 18;
      var rh = 26 + (i % 2) * 16;
      var bob = Math.sin(t * 0.7 + i * 2.1) * 2;
      ctx.beginPath();
      ctx.moveTo(x - rw / 2, base + bob);
      ctx.lineTo(x, base - rh + bob);
      ctx.lineTo(x + rw / 2, base + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x - rw / 2 + 4, base + bob, rw - 8, 14);
    });
  }

  function drawLighthouse(ctx, x, baseY, h, t) {
    var towerH = h * 0.34;
    ctx.fillStyle = 'rgba(6,32,44,0.95)';
    ctx.beginPath();
    ctx.moveTo(x - 16, baseY);
    ctx.lineTo(x - 9, baseY - towerH);
    ctx.lineTo(x + 9, baseY - towerH);
    ctx.lineTo(x + 16, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 12, baseY - towerH - 14, 24, 14);
    // Rotating lamp beam.
    var lampY = baseY - towerH - 7;
    var angle = Math.sin(t * 0.35) * 0.5;
    var beam = ctx.createLinearGradient(x, lampY, x + Math.cos(angle) * 340, lampY + Math.sin(angle) * 340);
    beam.addColorStop(0, 'rgba(246,225,160,0.35)');
    beam.addColorStop(1, 'rgba(246,225,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, lampY);
    ctx.lineTo(x + Math.cos(angle - 0.09) * 340, lampY + Math.sin(angle - 0.09) * 340);
    ctx.lineTo(x + Math.cos(angle + 0.09) * 340, lampY + Math.sin(angle + 0.09) * 340);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f6e1a0';
    ctx.beginPath();
    ctx.arc(x, lampY, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- Enemy silhouettes -------------------------------------------------
  // Each beast is a bold dark shape with its accent color for eyes, lamps
  // or markings, drawn on its own small canvas inside the enemy card.
  function drawBeast(canvas, foe, now) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var t = (now || performance.now()) / 1000 + (foe.phase || 0);
    var bob = Math.sin(t * 1.6) * 4;
    ctx.clearRect(0, 0, w, h);
    // Waterline foam under the beast.
    ctx.fillStyle = 'rgba(190,230,225,0.35)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 16, w * 0.36, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(140,205,210,0.25)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 12, w * 0.46, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(w / 2, h / 2 + bob);
    var body = '#10222e';
    var accent = foe.accent;
    var s = Math.min(w, h) / 150;
    ctx.scale(s, s);
    ctx.fillStyle = body;
    ctx.strokeStyle = body;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (foe.kind) {
      case 'crab': drawCrab(ctx, accent, t); break;
      case 'eel': drawEel(ctx, accent, t, 1); break;
      case 'mother': drawEel(ctx, accent, t, 1.5); drawEelHeads(ctx, accent, t); break;
      case 'gull': drawBird(ctx, accent, t, false); break;
      case 'petrel': drawBird(ctx, accent, t, true); break;
      case 'wraith': drawWraith(ctx, accent, t); break;
      case 'turtle': drawTurtle(ctx, accent, t); break;
      case 'chorister': drawChorister(ctx, accent, t); break;
      case 'hulk': drawHulk(ctx, accent, t); break;
      case 'captain': drawCaptain(ctx, accent, t); break;
      case 'leviathan': drawLeviathan(ctx, accent, t); break;
      case 'bellwarden': drawBellwarden(ctx, accent, t); break;
      default: drawCrab(ctx, accent, t);
    }
    ctx.restore();
  }

  function eyes(ctx, accent, positions, r) {
    ctx.fillStyle = accent;
    positions.forEach(function (p) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], r || 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawCrab(ctx, accent, t) {
    ctx.beginPath();
    ctx.ellipse(0, 18, 52, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Claws raised.
    [-1, 1].forEach(function (side) {
      var lift = Math.sin(t * 2.2 + side) * 5;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(side * 38, 6);
      ctx.quadraticCurveTo(side * 66, -18 + lift, side * 58, -42 + lift);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(side * 58, -50 + lift, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(side * 58, -66 + lift);
      ctx.lineTo(side * 72, -44 + lift);
      ctx.lineTo(side * 46, -42 + lift);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#10222e';
      // Legs.
      for (var i = 0; i < 3; i++) {
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(side * 44, 26 + i * 8);
        ctx.lineTo(side * (66 + i * 4), 48 + i * 6);
        ctx.stroke();
      }
    });
    // Eye stalks.
    ctx.lineWidth = 6;
    [-14, 14].forEach(function (x) {
      ctx.beginPath();
      ctx.moveTo(x, -8);
      ctx.lineTo(x * 1.3, -30);
      ctx.stroke();
    });
    eyes(ctx, accent, [[-18, -34], [18, -34]], 6);
    // Shell ridges.
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 22, 34, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  function drawEel(ctx, accent, t, scale) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.lineWidth = 26;
    ctx.beginPath();
    for (var i = 0; i <= 24; i++) {
      var x = -58 + i * 5;
      var y = 26 + Math.sin(i * 0.55 + t * 3) * 16 - i * 1.5;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Head.
    ctx.beginPath();
    ctx.ellipse(56, -16, 24, 17, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Lantern lure.
    ctx.strokeStyle = '#10222e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(48, -30);
    ctx.quadraticCurveTo(66, -58, 84, -50 + Math.sin(t * 2.4) * 4);
    ctx.stroke();
    var glow = ctx.createRadialGradient(84, -50, 1, 84, -50, 22);
    glow.addColorStop(0, 'rgba(242,193,78,0.95)');
    glow.addColorStop(1, 'rgba(242,193,78,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(84, -50, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(84, -50 + Math.sin(t * 2.4) * 4, 6, 0, Math.PI * 2);
    ctx.fill();
    eyes(ctx, accent, [[62, -22]], 5);
    // Teeth.
    ctx.fillStyle = '#f4eccd';
    for (var j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.moveTo(64 + j * 6, -4);
      ctx.lineTo(67 + j * 6, 5);
      ctx.lineTo(70 + j * 6, -4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEelHeads(ctx, accent, t) {
    [-52, 40].forEach(function (x, i) {
      ctx.fillStyle = '#10222e';
      ctx.beginPath();
      ctx.ellipse(x, 44 + Math.sin(t * 2 + i * 2) * 4, 15, 11, 0.2, 0, Math.PI * 2);
      ctx.fill();
      eyes(ctx, accent, [[x + 6, 40 + Math.sin(t * 2 + i * 2) * 4]], 3.5);
    });
  }

  function drawBird(ctx, accent, t, dark) {
    var flap = Math.sin(t * 5) * 14;
    // Wings.
    [-1, 1].forEach(function (side) {
      ctx.beginPath();
      ctx.moveTo(side * 8, -6);
      ctx.quadraticCurveTo(side * 52, -34 - flap, side * 78, -14 - flap);
      ctx.quadraticCurveTo(side * 44, 2, side * 10, 10);
      ctx.closePath();
      ctx.fill();
    });
    // Body and head.
    ctx.beginPath();
    ctx.ellipse(0, 8, 30, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20, -16, 15, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = dark ? accent : '#e4572e';
    ctx.beginPath();
    ctx.moveTo(32, -20);
    ctx.lineTo(56, -12);
    ctx.lineTo(32, -6);
    ctx.closePath();
    ctx.fill();
    eyes(ctx, accent, [[24, -19]], 4);
    // Tail feathers.
    ctx.fillStyle = '#10222e';
    ctx.beginPath();
    ctx.moveTo(-24, 14);
    ctx.lineTo(-56, 30);
    ctx.lineTo(-20, 28);
    ctx.closePath();
    ctx.fill();
    if (!dark) {
      // Stolen coin in the talons.
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.arc(-2, 40, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#10222e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-2, 28);
      ctx.lineTo(-2, 36);
      ctx.stroke();
    }
  }

  function drawWraith(ctx, accent, t) {
    ctx.beginPath();
    ctx.moveTo(-30, 58);
    ctx.quadraticCurveTo(-38, -30, 0, -52);
    ctx.quadraticCurveTo(38, -30, 30, 58);
    for (var i = 0; i < 5; i++) {
      var x = 30 - i * 15;
      ctx.quadraticCurveTo(x - 7, 44 + Math.sin(t * 3 + i) * 5, x - 15, 58);
    }
    ctx.closePath();
    ctx.fill();
    // Kelp strands.
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    [-22, 0, 22].forEach(function (x, i) {
      ctx.beginPath();
      ctx.moveTo(x, -40);
      ctx.quadraticCurveTo(x + Math.sin(t * 2 + i) * 8, 0, x, 48);
      ctx.stroke();
    });
    eyes(ctx, accent, [[-11, -26], [11, -26]], 5);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(0, -8, 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTurtle(ctx, accent, t) {
    // Shell dome.
    ctx.beginPath();
    ctx.arc(0, 26, 56, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-56, 24, 112, 16);
    // Shell plates.
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    [-34, 0, 34].forEach(function (x) {
      ctx.beginPath();
      ctx.arc(x, 24, 20, Math.PI, 0);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(0, 24, 44, Math.PI, 0);
    ctx.stroke();
    // Head and flippers.
    ctx.fillStyle = '#10222e';
    ctx.beginPath();
    ctx.ellipse(62, 16, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    eyes(ctx, accent, [[68, 11]], 4);
    [-36, 30].forEach(function (x) {
      ctx.beginPath();
      ctx.ellipse(x, 48, 18, 9, 0.3, 0, Math.PI * 2);
      ctx.fill();
    });
    // Barnacles on the shell.
    ctx.fillStyle = accent;
    [[-24, -16], [16, -26], [36, -6]].forEach(function (p) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawChorister(ctx, accent, t) {
    // Robed figure with a bell-shaped hood.
    ctx.beginPath();
    ctx.moveTo(-34, 60);
    ctx.quadraticCurveTo(-30, -6, -16, -34);
    ctx.quadraticCurveTo(0, -58, 16, -34);
    ctx.quadraticCurveTo(30, -6, 34, 60);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -30, 17, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
    eyes(ctx, accent, [[-7, -30], [7, -30]], 4);
    // Song notes rising.
    ctx.fillStyle = accent;
    [-40, 42].forEach(function (x, i) {
      var y = -44 + Math.sin(t * 2 + i * 2.4) * 6;
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 4.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + 4, y - 18, 3, 18);
    });
    // Hymnal.
    ctx.fillStyle = accent;
    ctx.fillRect(-16, 16, 32, 22);
    ctx.fillStyle = '#10222e';
    ctx.fillRect(-2, 16, 4, 22);
  }

  function drawHulk(ctx, accent, t) {
    // A wreck hull walking on barnacle legs.
    ctx.beginPath();
    ctx.moveTo(-62, -18);
    ctx.lineTo(62, -18);
    ctx.quadraticCurveTo(48, 30, 0, 36);
    ctx.quadraticCurveTo(-48, 30, -62, -18);
    ctx.closePath();
    ctx.fill();
    // Broken mast and tattered sail.
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-8, -18);
    ctx.lineTo(-16, -74);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, -72);
    ctx.quadraticCurveTo(26, -58, 12, -26);
    ctx.quadraticCurveTo(-4, -40, -14, -30);
    ctx.closePath();
    ctx.fill();
    // Porthole eyes.
    eyes(ctx, accent, [[-30, 2], [0, 8], [30, 2]], 7);
    // Barnacle clusters.
    ctx.fillStyle = accent;
    [[-48, 18], [44, 20], [-12, 28], [20, 26]].forEach(function (p) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p[0] + 9, p[1] + 4, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    // Legs.
    ctx.strokeStyle = '#10222e';
    ctx.lineWidth = 10;
    [-34, 34].forEach(function (x) {
      ctx.beginPath();
      ctx.moveTo(x, 32);
      ctx.lineTo(x + Math.sign(x) * 10, 60);
      ctx.stroke();
    });
  }

  function drawCaptain(ctx, accent, t) {
    // Coat, hat, hook: the tax-collector of the shallows.
    ctx.beginPath();
    ctx.moveTo(-30, 60);
    ctx.quadraticCurveTo(-34, -8, -18, -28);
    ctx.lineTo(18, -28);
    ctx.quadraticCurveTo(34, -8, 30, 60);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -42, 17, 0, Math.PI * 2);
    ctx.fill();
    // Tricorn hat.
    ctx.beginPath();
    ctx.ellipse(0, -54, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -56, 17, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -66, 5, 0, Math.PI * 2);
    ctx.fill();
    eyes(ctx, accent, [[-7, -42], [7, -42]], 4);
    // Beard.
    ctx.fillStyle = '#10222e';
    ctx.beginPath();
    ctx.moveTo(-14, -34);
    ctx.quadraticCurveTo(0, -6, 14, -34);
    ctx.quadraticCurveTo(0, -24, -14, -34);
    ctx.fill();
    // Hook arm.
    ctx.strokeStyle = '#10222e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(26, -12);
    ctx.quadraticCurveTo(52, 2, 50, 24);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(44, 34, 11, Math.PI * 1.6, Math.PI * 0.4);
    ctx.stroke();
    // Cutlass arm.
    ctx.strokeStyle = '#10222e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-26, -12);
    ctx.quadraticCurveTo(-50, -26, -56, -48);
    ctx.stroke();
    ctx.strokeStyle = '#d9e6e2';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-56, -48);
    ctx.quadraticCurveTo(-72, -66, -64, -84);
    ctx.stroke();
  }

  function drawLeviathan(ctx, accent, t) {
    // A glass whale: translucent body, drowned fleet inside.
    ctx.fillStyle = 'rgba(127,209,216,0.30)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 74, 42, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    // Tail fluke.
    ctx.fillStyle = 'rgba(127,209,216,0.45)';
    ctx.beginPath();
    ctx.moveTo(-66, -6);
    ctx.quadraticCurveTo(-98, -34, -92, -2);
    ctx.quadraticCurveTo(-98, 26, -64, 16);
    ctx.closePath();
    ctx.fill();
    // Tiny ship inside.
    ctx.fillStyle = '#10222e';
    ctx.beginPath();
    ctx.moveTo(-16, 20);
    ctx.lineTo(20, 20);
    ctx.lineTo(12, 30);
    ctx.lineTo(-8, 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(0, -8, 3, 28);
    ctx.beginPath();
    ctx.moveTo(3, -8);
    ctx.lineTo(20, 16);
    ctx.lineTo(3, 16);
    ctx.closePath();
    ctx.fill();
    eyes(ctx, accent, [[52, -8]], 6);
    // Rib arcs.
    ctx.strokeStyle = 'rgba(127,209,216,0.6)';
    ctx.lineWidth = 3;
    [-30, -6, 18].forEach(function (x) {
      ctx.beginPath();
      ctx.arc(x, 6, 30, Math.PI * 0.25, Math.PI * 0.85);
      ctx.stroke();
    });
  }

  function drawBellwarden(ctx, accent, t) {
    var sway = Math.sin(t * 1.1) * 0.06;
    ctx.save();
    ctx.rotate(sway);
    // The great drowned bell as a body.
    ctx.beginPath();
    ctx.moveTo(-16, -66);
    ctx.quadraticCurveTo(-44, -58, -46, -6);
    ctx.quadraticCurveTo(-47, 34, -62, 48);
    ctx.lineTo(62, 48);
    ctx.quadraticCurveTo(47, 34, 46, -6);
    ctx.quadraticCurveTo(44, -58, 16, -66);
    ctx.closePath();
    ctx.fill();
    // Brass bands.
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    [-34, 2, 40].forEach(function (y) {
      ctx.beginPath();
      ctx.moveTo(-47, y);
      ctx.quadraticCurveTo(0, y + 10, 47, y);
      ctx.stroke();
    });
    // Crown loop and clapper.
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, -74, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 60, 13, 0, Math.PI * 2);
    ctx.fill();
    // Face in the bell mouth shadow.
    eyes(ctx, accent, [[-16, -16], [16, -16]], 6);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(0, 8, 14, 7, 0, 0, Math.PI);
    ctx.fill();
    // Rope arms.
    ctx.strokeStyle = '#10222e';
    ctx.lineWidth = 11;
    [-1, 1].forEach(function (side) {
      ctx.beginPath();
      ctx.moveTo(side * 44, -20);
      ctx.quadraticCurveTo(side * 76, 6, side * 68, 42 + Math.sin(t * 1.6 + side) * 5);
      ctx.stroke();
    });
    ctx.restore();
  }

  // ---- Small shared icons (inline SVG strings) ---------------------------
  var ICON_PATHS = {
    wave: 'M2 14 Q7 6 12 14 T22 14 M2 20 Q7 12 12 20 T22 20',
    shell: 'M12 3 L20 18 Q12 22 4 18 Z M12 3 L12 19 M7 6 L9 19 M17 6 L15 19',
    storm: 'M13 2 L5 13 L11 13 L9 22 L19 10 L13 10 Z',
    fang: 'M5 3 Q7 14 12 21 Q17 14 19 3 Q12 7 5 3 Z',
    shield: 'M12 3 L20 6 V12 Q20 19 12 22 Q4 19 4 12 V6 Z',
    swirl: 'M12 12 m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0',
    coin: 'M12 3 a9 9 0 1 0 0.001 0 M12 7 V17 M9 9.5 Q12 7.5 15 9.5 Q15 12 12 12.5 Q9 13 9 15 Q12 17 15 15',
    bell: 'M12 4 a7 7 0 0 1 7 7 c0 5 2 6 2 6 H3 s2 -1 2 -6 a7 7 0 0 1 7 -7 M10 20 a2 2 0 0 0 4 0',
    eel: 'M3 17 Q8 9 13 14 T21 8 M18 5 l3 3 M21 5 l-1 4',
    skull: 'M12 3 a8 7 0 0 1 8 7 c0 4 -2 5 -2 8 H6 c0 -3 -2 -4 -2 -8 a8 7 0 0 1 8 -7 M9 12 h.01 M15 12 h.01 M10 21 v-3 M14 21 v-3',
    anchor: 'M12 3 v14 M6 9 h12 M5 15 a7 7 0 0 0 14 0 M5 15 l-2 -3 M5 15 l4 -1 M19 15 l2 -3 M19 15 l-4 -1 M12 3 a2 2 0 1 0 0.001 0',
    chest: 'M4 10 h16 v9 H4 Z M4 10 a8 5 0 0 1 16 0 M10 13 h4 v4 h-4 Z',
    question: 'M9 9 a3 3 0 1 1 4.5 2.6 c-1 .5 -1.5 1 -1.5 2.4 M12 18.5 h.01',
    swords: 'M5 4 L17 16 M19 4 L7 16 M4 19 l3 -3 M20 19 l-3 -3',
    heart: 'M12 20 s-7 -4.5 -7 -10 a4 4 0 0 1 7 -2.5 A4 4 0 0 1 19 10 c0 5.5 -7 10 -7 10 Z',
    compass: 'M12 3 a9 9 0 1 0 0.001 0 M15 9 l-2 5 -4 1 2 -5 Z',
    conch: 'M5 17 a8 7 0 1 1 12 -9 a6 5 0 1 1 -8 7 a3.5 3 0 1 1 4 -3',
    lens: 'M12 4 a8 8 0 1 0 0.001 0 M12 8 a4 4 0 1 0 0.001 0',
    bottle: 'M10 3 h4 M10 3 v5 l-3 4 v8 a2 2 0 0 0 2 2 h6 a2 2 0 0 0 2 -2 v-8 l-3 -4 V3',
    rope: 'M6 5 q6 8 12 0 M6 5 v14 M18 5 v14 M6 19 q6 -8 12 0',
    net: 'M4 4 L20 20 M20 4 L4 20 M12 3 V21 M3 12 H21',
    wind: 'M3 8 h11 a3 3 0 1 0 -3 -3 M3 13 h15 a3 3 0 1 1 -3 3 M3 18 h8',
    harpoon: 'M4 20 L17 7 M17 3 l3 3 -6 2 1 -5 Z M8 16 l-3 1 1 -3',
    sail: 'M12 3 V21 M12 4 L20 16 H12 M12 8 L6 16 H12',
    dial: 'M12 12 L17 6 M5 19 a9 9 0 1 1 14 0',
    foam: 'M6 16 a4 4 0 1 1 3 -7 a5 5 0 0 1 9 1 a4 4 0 1 1 1 6 Z',
    reef: 'M4 20 V12 M9 20 V8 M14 20 V13 M19 20 V9 M2 20 H22',
    rider: 'M3 16 Q8 8 13 13 T21 10 M14 6 l4 -2 -1 4',
    lance: 'M4 20 L18 6 M18 3 l3 3 -5 1 0 -4 Z',
    spiral: 'M12 12 m-1.5 0 a1.5 1.5 0 1 1 3 0 a4 4 0 1 1 -8 0 a7 7 0 1 1 14 0',
    breaker: 'M3 18 Q6 6 14 5 Q20 5 19 11 Q18 15 14 14 M3 21 H21',
    song: 'M9 18 V6 l9 -2 v11 M9 18 a3 2.4 0 1 1 -0.001 0 M18 15 a3 2.4 0 1 1 -0.001 0',
    maelstrom: 'M4 6 Q12 2 20 6 M6 11 Q12 8 18 11 M9 16 Q12 14 15 16 M11 20 h2',
    pool: 'M3 15 Q7 11 12 15 T21 15 M3 19 Q7 15 12 19 T21 19',
    crab: 'M7 15 a5 4 0 0 1 10 0 M5 8 a3 3 0 1 1 3 3 M19 8 a3 3 0 1 0 -3 3 M6 19 l-3 2 M18 19 l3 2',
    grasp: 'M6 20 Q5 10 10 6 M12 20 V5 M18 20 Q19 10 14 6',
    still: 'M3 12 H21 M6 17 Q12 14 18 17 M9 7 Q12 5 15 7',
    barnacle: 'M7 18 a5 5 0 0 1 10 0 Z M12 10 v4 M9 12 l2 3 M15 12 l-2 3',
    mend: 'M12 5 v12 M6 11 h12 M5 20 Q12 17 19 20',
    scrape: 'M5 19 L16 5 M13 4 l6 2 -3 5 M4 21 h9',
    armor: 'M12 3 L19 6 V12 Q19 18 12 21 Q5 18 5 12 V6 Z M12 7 v9',
    gust: 'M3 9 h10 a3 3 0 1 0 -3 -3 M3 14 h13 a3 3 0 1 1 -3 3',
    kite: 'M12 3 L19 10 L12 17 L5 10 Z M12 17 q-2 3 1 5',
    tailwind: 'M4 7 h9 M4 12 h13 M4 17 h7 M17 9 l4 3 -4 3',
    squall: 'M6 15 a5 4 0 0 1 1 -9 a6 5 0 0 1 11 2 a4 4 0 0 1 -1 7 Z M8 19 l-1 2 M13 19 l-1 2 M18 19 l-1 2',
    lightning: 'M13 2 L5 13 L11 13 L9 22 L19 10 L13 10 Z',
    stormsong: 'M8 18 V7 l8 -2 v10 M8 18 a3 2.4 0 1 1 -0.001 0 M16 15 a3 2.4 0 1 1 -0.001 0',
    eye: 'M2 12 Q7 5 12 5 T22 12 Q17 19 12 19 T2 12 M12 9 a3 3 0 1 0 0.001 0',
    thunder: 'M7 14 a5 4 0 0 1 1 -9 a6 5 0 0 1 11 2 a4 4 0 0 1 -1 7 Z M12 14 l-3 5 h4 l-2 4',
    curse: 'M8 18 a6 5 0 0 1 8 -8 a5 4 0 0 1 3 6 M9 13 h.01 M14 11 h.01'
  };

  function icon(name, cls) {
    var path = ICON_PATHS[name] || ICON_PATHS.wave;
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
  }

  return {
    initSea: initSea,
    shake: shake,
    drawBeast: drawBeast,
    icon: icon
  };
})();
