/* ── ASCII EYE ─────────────────────────────────────────
   Crimson cursor-tracking ASCII eye for the hero.
   Canvas 2D, procedural (no textures), pauses offscreen,
   static frame for prefers-reduced-motion.
   ─────────────────────────────────────────────────── */
(function () {
  var hero = document.getElementById('hero');
  if (!hero || !window.requestAnimationFrame) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var canvas = document.createElement('canvas');
  canvas.className = 'eye-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  hero.insertBefore(canvas, hero.firstChild);
  var ctx = canvas.getContext('2d');

  var RAMP = ' .:-=+*#%W@';
  var GLITCH = '#%@&$?/\\<>[]{}01';
  // 0 white, 1 dim white, 2 accent coral, 3 red, 4 deep red, 5 darkest
  var COLORS = [
    'rgba(255,255,255,0.95)',
    'rgba(232,220,216,0.72)',
    'rgba(255,80,53,0.95)',
    'rgba(200,38,26,0.85)',
    'rgba(124,20,15,0.75)',
    'rgba(78,12,9,0.6)'
  ];
  var buckets = [[], [], [], [], [], []];

  var W = 0, H = 0, dpr = 1, fs = 11, cw = 6.6, ch = 11, mobile = false;
  var cx = 0, cy = 0, scale = 1, cells = [];

  var gx = 0, gy = 0, tgx = 0, tgy = 0;
  var mx = null, my = null, lastMove = -1e9, nextSaccade = 0;
  var pupil = 0.42, threat = 0, glitch = 0, hoverHot = false;
  var lid = 1, blinkT = -1, nextBlink = 0;
  var visible = true, raf = 0, lastDraw = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(a, b, c) {
    var h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return h - Math.floor(h);
  }

  function resize() {
    W = hero.clientWidth;
    H = hero.clientHeight;
    if (!W || !H) return;
    mobile = window.innerWidth <= 900;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    fs = mobile ? 8 : (W > 1600 ? 12 : 11);
    ctx.font = fs + 'px "DM Mono", monospace';
    ctx.textBaseline = 'top';
    cw = ctx.measureText('W').width || fs * 0.6;
    ch = fs;

    var EW;
    if (mobile) {
      EW = Math.min(W * 0.95, 520); cx = W * 0.5; cy = Math.max(150, H * 0.2);
      var nm = hero.querySelector('.hero-name');
      if (nm) { var hr = hero.getBoundingClientRect(), nr = nm.getBoundingClientRect(); cy = nr.top - hr.top + nr.height / 2; }
    }
    else { EW = Math.min(W * 0.54, 980); cx = W * 0.68; cy = H * 0.42; }
    scale = EW / 2;

    cells = [];
    var bx0 = Math.max(0, cx - scale * 1.4), bx1 = Math.min(W, cx + scale * 1.4);
    var by0 = Math.max(0, cy - scale * 0.9), by1 = Math.min(H, cy + scale * 0.95);
    var c0 = Math.floor(bx0 / cw), c1 = Math.ceil(bx1 / cw);
    var r0 = Math.floor(by0 / ch), r1 = Math.ceil(by1 / ch);
    for (var row = r0; row < r1; row++) {
      for (var col = c0; col < c1; col++) {
        cells.push(col, row, (col * cw + cw / 2 - cx) / scale, (row * ch + ch / 2 - cy) / scale);
      }
    }
    if (reduce) draw(0);
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    for (var b = 0; b < 6; b++) buckets[b].length = 0;

    var R = 0.52;
    var ix = gx * 0.3, iy = gy * 0.13;
    var fx = 1 - 0.32 * Math.abs(gx), fy = 1 - 0.25 * Math.abs(gy);
    var rp = R * pupil;
    var openTop = 0.64 * lid, openBot = 0.52 * lid;
    var frameN = Math.floor(t * 12);
    var lidK = Math.max(lid, 0.2);

    for (var i = 0; i < cells.length; i += 4) {
      var col = cells[i], row = cells[i + 1], x = cells[i + 2], y = cells[i + 3];

      if (glitch > 0 && hash(row, frameN, 3.1) > 1 - glitch * 0.35) {
        x += (hash(row, frameN, 7.7) - 0.5) * glitch * 0.5;
      }

      var ax = Math.abs(x);
      var inX = ax < 1;
      var k = inX ? Math.pow(1 - x * x, 0.85) : 0;
      var top = -openTop * k;
      var bot = inX ? openBot * Math.pow(1 - x * x, 1.1) : 0;
      var lum = 0, c = -1, chr = '';

      if (inX && y > top && y < bot) {
        var dx = (x - ix) / fx, dy = (y - iy) / fy;
        var d = Math.sqrt(dx * dx + dy * dy);
        var edge = Math.min(y - top, bot - y) / (0.16 * lidK);
        var lidShade = edge < 1 ? edge : 1;

        if (d < rp) {
          var hx = dx + R * 0.16, hy = dy + R * 0.18;
          if (hx * hx + hy * hy < 0.0028) { lum = 1; c = 0; }
          else if (hash(col, row, Math.floor(t * 1.5)) > 0.988) { lum = 0.25; c = 4; }
          else continue;
        } else if (d < R) {
          var ang = Math.atan2(dy, dx);
          var tt = (d - rp) / (R - rp);
          var fib = 0.5 + 0.5 * Math.sin(ang * 34 + 2.6 * Math.sin(ang * 5 + t * 0.25) + tt * 5);
          var fib2 = 0.5 + 0.5 * Math.sin(ang * 13 - tt * 9 + 1.7);
          lum = 0.38 + 0.5 * Math.pow(fib, 1.4) + 0.12 * fib2;
          if (tt < 0.12) lum *= 0.45 + (tt / 0.12) * 0.55;
          if (tt > 0.82) lum *= 1 - ((tt - 0.82) / 0.18) * 0.75;
          var red = fib2 > 0.55 || (tt < 0.35 && fib > 0.4);
          if (red) c = lum > 0.55 ? 2 : 3;
          else c = lum > 0.7 ? 0 : 1;
          if (threat > 0.01 && !red && hash(col, row, frameN) < threat * 0.3) c = 2;
        } else {
          var rr = Math.sqrt(x * x + y * y);
          var va = Math.atan2(y, x);
          var dI = Math.sqrt((x - ix) * (x - ix) + (y - iy) * (y - iy));
          var nz = Math.sin(x * 9 + y * 13 + t * 0.2) * Math.sin(x * 17 - y * 7) * 0.5 + 0.5;
          lum = (0.46 - 0.3 * x * x - 0.1 * Math.max(0, -y) - 0.14 * Math.max(0, dI - R)) * (0.55 + 0.6 * nz);
          var vein = Math.abs(Math.sin(va * 7 + rr * 11 + 1.3 * Math.sin(rr * 23 + va * 3)));
          var vein2 = Math.abs(Math.sin(va * 17 - rr * 19 + 0.8));
          if (vein < 0.09 * (0.6 + rr) || (vein2 < 0.045 && rr > 0.6)) { c = rr > 0.8 ? 4 : 3; lum = 0.5; }
          else c = lum > 0.3 ? 1 : 4;
          if (d < R * 1.12) { lum *= 0.55; c = 4; }
          if (threat > 0.01 && c === 1 && hash(col, row, frameN + 9) < threat * 0.12) c = 3;
        }

        lum *= 0.25 + 0.75 * lidShade;
        if (lidShade < 0.35 && c <= 1) c = 4;
      } else {
        if (ax > 1.4) continue;
        if (inX && ax < 0.85 && Math.abs(y - (top - 0.12 * k - 0.04)) < 0.018) { lum = 0.35; c = 4; }
        else if (inX && ax < 0.95 && y < top && y > top - 0.05) { lum = 0.2; c = 5; }
        else {
          var rr2 = Math.sqrt(x * x * 0.6 + y * y * 1.8);
          var dens = Math.max(0, 1 - Math.abs(rr2 - 1.1) / 0.42);
          if (dens <= 0) continue;
          var cl = hash(Math.floor(col / 4), Math.floor(row / 2), 1.3);
          if (cl < dens * 0.13 && hash(col, row, Math.floor(t * 0.7 + cl * 5)) < 0.6) {
            chr = hash(col, row, 2.2) < 0.7 ? 'W' : 'w';
            c = hash(col, row, 5.5) < 0.55 ? 1 : 3;
          } else if (hash(col, row, 9.9) < dens * 0.03) { chr = '.'; c = 5; }
          else continue;
        }
      }

      if (!chr) {
        var idx = Math.round(clamp(lum, 0, 1) * (RAMP.length - 1));
        chr = RAMP.charAt(idx);
        if (chr === ' ') continue;
      }
      if (glitch > 0 && hash(col, row, frameN + 4) < glitch * 0.08) {
        chr = GLITCH.charAt(Math.floor(hash(col, row, frameN) * GLITCH.length));
        c = 2;
      }
      buckets[c].push(col * cw, row * ch, chr);
    }

    for (var bk = 5; bk >= 0; bk--) {
      var arr = buckets[bk];
      if (!arr.length) continue;
      ctx.fillStyle = COLORS[bk];
      for (var j = 0; j < arr.length; j += 3) ctx.fillText(arr[j + 2], arr[j], arr[j + 1]);
    }

    if (!mobile) {
      ctx.font = '9px "DM Mono", monospace';
      ctx.fillStyle = 'rgba(255,80,53,0.55)';
      var sg = function (v) { return (v >= 0 ? '+' : '') + v.toFixed(2); };
      ctx.fillText('[EYE] yaw=' + sg(gx) + '  pitch=' + sg(gy) + '  pupil=' + pupil.toFixed(2) +
        (threat > 0.5 ? '  [OVERDRIVE]' : ''), cx - scale * 0.95, cy - scale * 0.74);
      ctx.font = fs + 'px "DM Mono", monospace';
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!visible || !W) return;
    if (mobile && now - lastDraw < 32) return;
    lastDraw = now;
    var t = now / 1000;

    if (mx !== null && now - lastMove < 2500) {
      var rect = canvas.getBoundingClientRect();
      tgx = clamp((mx - (rect.left + cx)) / (window.innerWidth * 0.45), -1, 1);
      tgy = clamp((my - (rect.top + cy)) / (window.innerHeight * 0.5), -1, 1);
    } else if (now > nextSaccade) {
      tgx = (Math.random() * 2 - 1) * 0.7;
      tgy = (Math.random() * 2 - 1) * 0.5;
      nextSaccade = now + 900 + Math.random() * 2200;
    }
    gx += (tgx - gx) * 0.12;
    gy += (tgy - gy) * 0.12;

    var tp = hoverHot ? 0.62 : 0.4 + 0.04 * Math.sin(t * 1.3);
    pupil += (tp - pupil) * 0.08;
    threat += ((hoverHot ? 1 : 0) - threat) * 0.06;

    glitch *= 0.92;
    if (glitch < 0.01) glitch = 0;
    if (Math.random() < 0.0015) glitch = Math.max(glitch, 0.35);

    if (blinkT < 0 && now > nextBlink) blinkT = now;
    if (blinkT >= 0) {
      var p = (now - blinkT) / 280;
      if (p >= 1) { blinkT = -1; lid = 1; nextBlink = now + 2500 + Math.random() * 4000; }
      else lid = p < 0.4 ? 1 - (p / 0.4) * 0.97 : 0.03 + ((p - 0.4) / 0.6) * 0.97;
    }

    draw(t);
  }

  window.addEventListener('mousemove', function (e) {
    mx = e.clientX; my = e.clientY; lastMove = performance.now();
  }, { passive: true });

  document.addEventListener('mouseover', function (e) {
    hoverHot = !!(e.target.closest && e.target.closest('a, button, [onclick], .c-btn, .c-btn-nav'));
  });

  hero.addEventListener('click', function () {
    glitch = 1;
    if (blinkT < 0) blinkT = performance.now();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(hero);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
  else window.addEventListener('resize', resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);

  resize();
  nextBlink = performance.now() + 2500;
  if (!reduce) raf = requestAnimationFrame(frame);
})();
