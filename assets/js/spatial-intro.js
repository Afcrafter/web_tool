/**
 * AF·Tools 3D 空间火箭发射开场动画（无缝对称双层 + 略快→略慢高潮蓄力→略快冲刺揭幕）
 *  - 左右对称幕布零重合缝隙：各自裁剪 100vw 同心极光网格，合拢时与单图层完全一致
 *  - SVG getPointAtLength 预采样航迹 + 冰蓝/翡翠绿/流金科技配色 + 3D 线框粒子火箭
 *  - 火箭冲刺高潮同时触发能量冲击环与双幕布+主页 Z 轴景深协同展开，结束后完全卸载
 */
(function () {
  var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_#";

  function scrambleText(el, target, ms) {
    if (!el) return;
    var start = performance.now();
    function step(now) {
      var p = Math.min(1, (now - start) / ms);
      var locked = Math.floor(p * target.length);
      var out = "";
      for (var i = 0; i < target.length; i++) {
        out += i < locked || target[i] === " " ? target[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target;
    }
    requestAnimationFrame(step);
  }

  /** 三段式电影节奏曲线：0..1 -> 略快推进(0..0.32) -> 略慢高潮悬停蓄力(0.32..0.64) -> 略快爆发冲刺(0.64..1) */
  function speedRamp(u) {
    u = Math.max(0, Math.min(1, u));
    if (u <= 0.32) {
      var p1 = u / 0.32;
      return 0.42 * (1 - Math.pow(1 - p1, 2.1));
    }
    if (u <= 0.64) {
      var p2 = (u - 0.32) / 0.32;
      // 中段明显放缓速度形成"视频高潮呼吸点"（仅前进 0.14 路程，留给火箭旋转充能）
      return 0.42 + 0.14 * (p2 * p2 * (3 - 2 * p2));
    }
    var p3 = (u - 0.64) / 0.36;
    return 0.56 + 0.44 * (p3 * p3 * 0.75 + p3 * 0.25);
  }

  /** 构造大尺寸 3D 粒子火箭点阵 + 线框骨架（冰蓝尖锥 × 翡翠绿箭体 × 流金导流环） */
  function buildRocketGeometry() {
    var pts = [];
    var edges = [];

    // 1. 流线尖锥弹头 (y: -86 -> -30, r: 0 -> 19)
    for (var row = 0; row <= 6; row++) {
      var u = row / 6;
      var y = -86 + u * 56;
      var r = Math.pow(u, 0.85) * 19;
      var count = row === 0 ? 1 : Math.round(6 + u * 12);
      for (var k = 0; k < count; k++) {
        var a = (k / count) * Math.PI * 2 + row * 0.25;
        pts.push({
          x: Math.cos(a) * r,
          y: y,
          z: Math.sin(a) * r,
          kind: row <= 3 ? "ice" : "emerald",
          sz: row === 0 ? 3.4 : 2.1,
        });
      }
    }

    // 2. 箭体主舱环柱 (y: -30 -> +40, r = 19)
    for (var b = 1; b <= 7; b++) {
      var by = -30 + (b / 7) * 70;
      var isGoldRing = b === 2 || b === 6;
      for (var bk = 0; bk < 18; bk++) {
        var ba = (bk / 18) * Math.PI * 2 + b * 0.17;
        pts.push({
          x: Math.cos(ba) * 19,
          y: by,
          z: Math.sin(ba) * 19,
          kind: isGoldRing ? "gold" : b % 2 === 0 ? "ice" : "emerald",
          sz: isGoldRing ? 2.3 : 2.0,
        });
      }
    }

    // 6 条纵向机身 3D 线框经线
    for (var rib = 0; rib < 6; rib++) {
      var ra = (rib / 6) * Math.PI * 2;
      var cx = Math.cos(ra) * 19, cz = Math.sin(ra) * 19;
      edges.push([{ x: 0, y: -86, z: 0 }, { x: cx, y: -30, z: cz }]);
      edges.push([{ x: cx, y: -30, z: cz }, { x: cx, y: 40, z: cz }]);
    }

    // 3. 4 片大展弦比对称三角尾翼
    for (var fin = 0; fin < 4; fin++) {
      var fa = (fin * Math.PI) / 2;
      var cosF = Math.cos(fa), sinF = Math.sin(fa);
      edges.push([{ x: cosF * 19, y: 8, z: sinF * 19 }, { x: cosF * 45, y: 48, z: sinF * 45 }]);
      edges.push([{ x: cosF * 45, y: 48, z: sinF * 45 }, { x: cosF * 19, y: 40, z: sinF * 19 }]);
      for (var fy = 0; fy <= 5; fy++) {
        var t = fy / 5;
        var yPos = 8 + t * 40;
        var span = 20 + t * 25;
        for (var s = 0; s <= 3; s++) {
          var rad = 19 + ((span - 19) * s) / 3;
          pts.push({
            x: cosF * rad,
            y: yPos,
            z: sinF * rad,
            kind: s === 3 ? "ice" : "emerald",
            sz: s === 3 ? 2.4 : 1.8,
          });
        }
      }
    }

    // 4. 喷口聚能环 (y: +45)
    for (var n = 0; n < 12; n++) {
      var na = (n / 12) * Math.PI * 2;
      pts.push({ x: Math.cos(na) * 11, y: 45, z: Math.sin(na) * 11, kind: "gold", sz: 2.5 });
    }

    return { pts: pts, edges: edges };
  }

  function sampleSvgPath(pathEl, steps) {
    if (!pathEl || typeof pathEl.getTotalLength !== "function") return null;
    var total = pathEl.getTotalLength();
    if (!total) return null;
    var samples = [];
    for (var i = 0; i <= steps; i++) {
      var len = (i / steps) * total;
      var p = pathEl.getPointAtLength(len);
      var pAhead = pathEl.getPointAtLength(Math.min(total, len + 2));
      var pBehind = pathEl.getPointAtLength(Math.max(0, len - 2));
      samples.push({
        nx: p.x / 1000,
        ny: p.y / 1000,
        angle: Math.atan2(pAhead.y - pBehind.y, pAhead.x - pBehind.x),
      });
    }
    return { total: total, samples: samples };
  }

  function evalSample(sampled, t) {
    if (!sampled) return { nx: 0.5, ny: 0.88 - t * 0.84, angle: -Math.PI / 2 };
    var arr = sampled.samples;
    var idx = Math.max(0, Math.min(arr.length - 1.001, t * (arr.length - 1)));
    var i0 = Math.floor(idx);
    var frac = idx - i0;
    var a = arr[i0], b = arr[i0 + 1] || arr[i0];
    return {
      nx: a.nx + (b.nx - a.nx) * frac,
      ny: a.ny + (b.ny - a.ny) * frac,
      angle: a.angle + (b.angle - a.angle) * frac,
    };
  }

  var INTRO_HTML =
    '<div id="af-spatial-intro" aria-label="AF·Tools 3D 火箭发射开场动画">' +
      '<div id="af-curtain-left"><div class="af-intro-grid"></div></div>' +
      '<div id="af-curtain-right"><div class="af-intro-grid"></div></div>' +
      '<svg id="af-intro-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="af-trail-grad" x1="0" y1="1" x2="0" y2="0">' +
            '<stop offset="0%" stop-color="#82c5ff" stop-opacity="0" />' +
            '<stop offset="50%" stop-color="#34d399" stop-opacity="0.16" />' +
            '<stop offset="88%" stop-color="#bae6fd" stop-opacity="0.24" />' +
            '<stop offset="100%" stop-color="#d1fae5" stop-opacity="0" />' +
          '</linearGradient>' +
        '</defs>' +
        '<path id="af-guide-path" d="M 500 880 C 448 680, 552 440, 500 40" fill="none" stroke="rgba(130,197,255,0.06)" stroke-width="1" stroke-dasharray="3 10" vector-effect="non-scaling-stroke" />' +
        '<path id="af-flight-path" d="M 500 880 C 448 680, 552 440, 500 40" fill="none" stroke="url(#af-trail-grad)" stroke-width="1.1" vector-effect="non-scaling-stroke" />' +
      '</svg>' +
      '<canvas id="af-intro-canvas"></canvas>' +
      '<div class="af-intro-hud" id="af-intro-hud">' +
        '<div class="af-intro-top">' +
          '<span id="af-intro-label">////// AF·TOOLS // LAUNCH_SEQ</span>' +
          '<span id="af-intro-pct">000%</span>' +
        '</div>' +
        '<div class="af-intro-bottom">' +
          '<span>SPATIAL ROCKET // EMERALD × ICE-BLUE</span>' +
          '<div class="af-intro-actions">' +
            '<button type="button" id="af-intro-skip">[ 跳过 / SKIP ]</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  function ensureIntroRoot() {
    var existing = document.getElementById("af-spatial-intro");
    if (existing) return existing;
    var wrap = document.createElement("div");
    wrap.innerHTML = INTRO_HTML;
    var node = wrap.firstElementChild;
    if (node && document.body) {
      document.body.insertBefore(node, document.body.firstChild);
    }
    return node;
  }

  function runIntro(forceReplay) {
    try { localStorage.removeItem("af_intro_skip_forever"); } catch (e) {}
    var params = new URLSearchParams(window.location.search);
    var force = forceReplay || params.get("intro") === "1";
    var hasDeepLink = !!(window.location.hash && window.location.hash.length > 1);
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var seen = false;
    try {
      seen = sessionStorage.getItem("af_intro_v5") === "1";
    } catch (e) {}

    var root = document.getElementById("af-spatial-intro");
    if (!force && (seen || reduced || hasDeepLink)) {
      window.__afIntroFinished = true;
      if (root) root.remove();
      return;
    }
    if (force) {
      if (root) root.remove();
      root = ensureIntroRoot();
    }
    if (!root) return;

    window.__afIntroFinished = false;
    root.style.display = "block";
    root.style.opacity = "1";

    var canvas = document.getElementById("af-intro-canvas");
    var svgLayer = document.getElementById("af-intro-svg");
    var hudLayer = document.getElementById("af-intro-hud");
    var leftCurtain = document.getElementById("af-curtain-left");
    var rightCurtain = document.getElementById("af-curtain-right");
    var flightPath = document.getElementById("af-flight-path");
    var guidePath = document.getElementById("af-guide-path");
    var pctEl = document.getElementById("af-intro-pct");
    var labelEl = document.getElementById("af-intro-label");
    var skipBtn = document.getElementById("af-intro-skip");
    var pageContainer = document.querySelector(".page-container");

    if (!canvas || !canvas.getContext) {
      root.remove();
      return;
    }

    var ctx = canvas.getContext("2d", { alpha: true });
    var w = 0, h = 0, dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    var sampledFlight = sampleSvgPath(flightPath, 64);
    var flightLen = sampledFlight ? sampledFlight.total : 840;
    if (flightPath) {
      flightPath.style.strokeDasharray = String(flightLen);
      flightPath.style.strokeDashoffset = String(flightLen);
      flightPath.style.opacity = "1";
    }
    if (guidePath) {
      guidePath.style.opacity = "0.22";
    }

    /* 主页预备进场微缩景深：划开时同步回弹到 1.0，摆脱生硬感 */
    if (pageContainer) {
      pageContainer.style.transformOrigin = "50% 45%";
      pageContainer.style.willChange = "transform";
    }

    var rocketGeo = buildRocketGeometry();
    var MAX_PARTICLES = 180;
    var pool = [];
    for (var i = 0; i < MAX_PARTICLES; i++) {
      pool.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 2, kind: "emerald" });
    }
    var poolCursor = 0;

    function spawnParticle(x, y, z, vx, vy, vz, maxLife, size, kind) {
      var p = pool[poolCursor];
      poolCursor = (poolCursor + 1) % MAX_PARTICLES;
      p.active = true;
      p.x = x; p.y = y; p.z = z;
      p.vx = vx; p.vy = vy; p.vz = vz;
      p.life = 0; p.maxLife = maxLife;
      p.size = size; p.kind = kind;
    }

    var DURATION = 2200;
    var startTime = performance.now();
    var prevTime = startTime;
    var phaseNotified = 0;
    var finished = false;
    var burstFired = false;
    var rafId = 0;

    function cleanupPageStyle() {
      if (pageContainer) {
        pageContainer.style.transform = "";
        pageContainer.style.willChange = "";
        pageContainer.style.transformOrigin = "";
      }
    }

    function finish(immediate) {
      if (finished) return;
      finished = true;
      window.__afIntroFinished = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKey);
      try {
        sessionStorage.setItem("af_intro_v5", "1");
      } catch (e) {}

      cleanupPageStyle();
      if (immediate) {
        root.style.transition = "opacity 0.25s ease";
        root.style.opacity = "0";
        root.style.pointerEvents = "none";
        setTimeout(function () { if (root.parentNode) root.remove(); }, 270);
      } else {
        root.style.transition = "opacity 0.26s ease";
        root.style.opacity = "0";
        root.style.pointerEvents = "none";
        setTimeout(function () { if (root.parentNode) root.remove(); }, 280);
      }
    }

    function onKey(e) {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        finish(true);
      }
    }
    window.addEventListener("keydown", onKey);
    if (skipBtn) skipBtn.addEventListener("click", function () { finish(true); });

    function drawFrame(now) {
      if (finished) return;
      try {
      var dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      var t = Math.min(1, (now - startTime) / DURATION);

      if (pctEl) {
        pctEl.textContent = String(Math.min(100, Math.floor(t * 104))).padStart(3, "0") + "%";
      }
      if (t > 0.14 && phaseNotified < 1) {
        phaseNotified = 1;
        scrambleText(labelEl, "ASCENT // VELOCITY_UP", 200);
      } else if (t > 0.38 && phaseNotified < 2) {
        phaseNotified = 2;
        scrambleText(labelEl, "APOGEE_CHARGE // CLIMAX", 220);
      } else if (t > 0.64 && phaseNotified < 3) {
        phaseNotified = 3;
        scrambleText(labelEl, "OVERDRIVE // PORTAL_OPEN", 220);
      }

      var igniteT = Math.min(1, t / 0.12);
      var flightU = t <= 0.10 ? 0 : Math.min(1, (t - 0.10) / 0.78);
      /* 核心变速曲线：略快 -> 高潮悬停略慢 -> 略快爆发 */
      var flightProgress = speedRamp(flightU);

      /* 高潮蓄力脉冲强度 (峰值在 t = 0.48 左右) */
      var climaxWave = t > 0.32 && t < 0.68 ? Math.sin(((t - 0.32) / 0.36) * Math.PI) : 0;

      /* 揭示阶段（0.62 -> 1.00）：左右幕布有机缓动滑开 + 淡出 + 主页景深迎面推进 */
      var splitRaw = t <= 0.62 ? 0 : Math.min(1, (t - 0.62) / 0.34);
      var splitEase = splitRaw === 0 ? 0 : 1 - Math.pow(1 - splitRaw, 3.4);

      /* 航迹始终收束在火箭喷口后方、融入尾焰粒子流中，绝不穿过火箭箭体 */
      if (flightPath) {
        var wakeProgress = Math.max(0, flightProgress - 0.065);
        flightPath.style.strokeDashoffset = String(flightLen * (1 - wakeProgress));
      }
      if (svgLayer) {
        svgLayer.style.opacity = (splitRaw > 0 ? Math.max(0, 1 - splitEase * 2.6) : 1).toFixed(3);
      }
      if (hudLayer && splitRaw > 0.4) {
        hudLayer.style.opacity = Math.max(0, 1 - (splitRaw - 0.4) / 0.5).toFixed(3);
      }

      /* 左右对称幕布同步向两侧拉开 + 尾端羽化透明 + 轻微斜切张力 */
      if (leftCurtain && rightCurtain) {
        var slidePct = (splitEase * 102).toFixed(2);
        var curtainOp = splitEase > 0.45 ? Math.max(0, 1 - (splitEase - 0.45) / 0.55) : 1;
        leftCurtain.style.transform = "translate3d(-" + slidePct + "%, 0, 0)";
        rightCurtain.style.transform = "translate3d(" + slidePct + "%, 0, 0)";
        leftCurtain.style.opacity = curtainOp.toFixed(3);
        rightCurtain.style.opacity = curtainOp.toFixed(3);
        var edgeGlow = splitEase > 0.02
          ? "rgba(130, 197, 255, " + (0.65 * (1 - splitEase * 0.7)).toFixed(2) + ")"
          : "transparent";
        leftCurtain.style.borderRight = splitEase > 0.02 ? "1px solid " + edgeGlow : "none";
        rightCurtain.style.borderLeft = splitEase > 0.02 ? "1px solid " + edgeGlow : "none";
      }

      if (pageContainer) {
        var pageScale = splitRaw === 0 ? 0.96 : 0.96 + 0.04 * splitEase;
        pageContainer.style.transform = "scale(" + pageScale.toFixed(4) + ")";
      }

      var sample = evalSample(sampledFlight, flightProgress);
      var rxScreen = sample.nx * w;
      var ryScreen = sample.ny * h - (t > 0.72 ? ((t - 0.72) / 0.28) * h * 0.38 : 0);
      var tilt = sample.angle + Math.PI / 2;

      /* 高潮蓄力时火箭微微放大聚焦，冲刺阶段向远空飞去 */
      var scaleMul = (Math.min(w, h) / 510) * (0.92 + igniteT * 0.22 + climaxWave * 0.16) * (1 - splitEase * 0.22);
      scaleMul = Math.max(0.85, Math.min(1.85, scaleMul));

      var tailOffset = 46 * scaleMul;
      var dirX = Math.sin(tilt);
      var dirY = -Math.cos(tilt);
      var nozX = rxScreen - dirX * tailOffset;
      var nozY = ryScreen - dirY * tailOffset;

      if (t < 0.88) {
        var emitRate = climaxWave > 0.2 ? 4 : t > 0.62 ? 8 : 5;
        for (var e = 0; e < emitRate; e++) {
          var spread = (Math.random() - 0.5) * (t > 0.62 ? 150 : 95);
          var speed = (t > 0.62 ? 230 : 140) + Math.random() * 190;
          var rRoll = Math.random();
          var pKind = rRoll < 0.16 ? "gold" : rRoll < 0.48 ? "ice" : "emerald";
          spawnParticle(
            nozX + (Math.random() - 0.5) * 12,
            nozY + (Math.random() - 0.5) * 12,
            (Math.random() - 0.5) * 30,
            -dirX * speed + spread,
            -dirY * speed + (Math.random() - 0.2) * 55,
            (Math.random() - 0.5) * 150,
            0.42 + Math.random() * 0.45,
            1.7 + Math.random() * 2.3,
            pKind
          );
        }
      }

      /* 略快爆发瞬间：从高潮中心向左右爆出全向能量粒子波 */
      if (t >= 0.62 && !burstFired) {
        burstFired = true;
        for (var bi = 0; bi < 76; bi++) {
          var ang = (bi / 76) * Math.PI * 2;
          var spd = 240 + Math.random() * 440;
          spawnParticle(
            rxScreen,
            ryScreen,
            (Math.random() - 0.5) * 40,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd * 0.72,
            (Math.random() - 0.5) * 180,
            0.55 + Math.random() * 0.35,
            1.8 + Math.random() * 2.2,
            bi % 6 === 0 ? "gold" : bi % 2 === 0 ? "ice" : "emerald"
          );
        }
      }

      ctx.clearRect(0, 0, w, h);

      /* 高潮蓄力 & 冲刺爆发时的空间冲击能量环 */
      if (climaxWave > 0.04 || (splitRaw > 0 && splitEase < 0.85)) {
        ctx.save();
        if (climaxWave > 0.04) {
          ctx.beginPath();
          ctx.arc(rxScreen, ryScreen, (76 + climaxWave * 28) * scaleMul, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(130, 197, 255, " + (climaxWave * 0.38).toFixed(3) + ")";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        if (splitRaw > 0 && splitEase < 0.85) {
          var shockR = splitEase * Math.max(w, h) * 0.68;
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.46, shockR, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(52, 211, 153, " + (0.42 * (1 - splitEase)).toFixed(3) + ")";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.restore();
      }

      var pEm = [], pIce = [], pGold = [];
      for (var pi = 0; pi < MAX_PARTICLES; pi++) {
        var pt = pool[pi];
        if (!pt.active) continue;
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          pt.active = false;
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        var alpha = 1 - pt.life / pt.maxLife;
        var pk = 240 / (240 + pt.z * 0.4);
        var rad = Math.max(0.6, pt.size * pk * (0.4 + alpha * 0.85));
        var node = [pt.x, pt.y, rad];
        if (pt.kind === "gold") pGold.push(node);
        else if (pt.kind === "ice") pIce.push(node);
        else pEm.push(node);
      }

      function batchCircles(list, fill) {
        if (!list.length) return;
        ctx.beginPath();
        for (var li = 0; li < list.length; li++) {
          ctx.moveTo(list[li][0], list[li][1]);
          ctx.arc(list[li][0], list[li][1], list[li][2], 0, Math.PI * 2);
        }
        ctx.fillStyle = fill;
        ctx.fill();
      }
      batchCircles(pEm, "rgba(16, 185, 129, 0.76)");
      batchCircles(pIce, "rgba(186, 230, 253, 0.92)");
      batchCircles(pGold, "rgba(234, 184, 103, 0.90)");

      /* 渲染大尺寸 3D 粒子火箭（高潮蓄力段略慢自旋聚焦，冲刺段加速冲霄） */
      var rocketAlpha = t > 0.90 ? Math.max(0, 1 - (t - 0.90) / 0.10) : 1;
      if (rocketAlpha > 0.02 && ryScreen > -200) {
        var spin = now * (climaxWave > 0.2 ? 0.0056 : 0.0042);
        var cosS = Math.cos(spin), sinS = Math.sin(spin);
        var cosT = Math.cos(tilt), sinT = Math.sin(tilt);
        var assembleSpread = t < 0.12 ? (1 - igniteT) * 1.8 : 0;

        function projectRocketPt(rp) {
          var sx = rp.x * (1 + assembleSpread);
          var sy = rp.y * (1 + assembleSpread * 0.55);
          var sz = rp.z * (1 + assembleSpread);
          var rx1 = sx * cosS - sz * sinS;
          var rz1 = sx * sinS + sz * cosS;
          var k = (290 / (290 + rz1 * 0.65)) * scaleMul;
          var lx = rx1 * k;
          var ly = sy * k;
          return [rxScreen + (lx * cosT - ly * sinT), ryScreen + (lx * sinT + ly * cosT), k];
        }

        ctx.save();
        ctx.globalAlpha = rocketAlpha;

        if (t > 0.08) {
          ctx.beginPath();
          for (var ei = 0; ei < rocketGeo.edges.length; ei++) {
            var e0 = projectRocketPt(rocketGeo.edges[ei][0]);
            var e1 = projectRocketPt(rocketGeo.edges[ei][1]);
            ctx.moveTo(e0[0], e0[1]);
            ctx.lineTo(e1[0], e1[1]);
          }
          ctx.strokeStyle = "rgba(130, 197, 255, 0.38)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        var rEm = [], rIce = [], rGold = [];
        for (var ri = 0; ri < rocketGeo.pts.length; ri++) {
          var rp = rocketGeo.pts[ri];
          var fp = projectRocketPt(rp);
          var rDot = [fp[0], fp[1], rp.sz * fp[2] * 0.95];
          if (rp.kind === "gold") rGold.push(rDot);
          else if (rp.kind === "ice") rIce.push(rDot);
          else rEm.push(rDot);
        }

        batchCircles(rEm, "#10b981");
        batchCircles(rIce, "#bae6fd");
        batchCircles(rGold, "#eab867");

        var haloR = (22 + climaxWave * 8) * scaleMul;
        var grad = ctx.createRadialGradient(nozX, nozY, 1, nozX, nozY, haloR);
        grad.addColorStop(0, "rgba(234, 184, 103, 0.55)");
        grad.addColorStop(0.45, "rgba(52, 211, 153, 0.25)");
        grad.addColorStop(1, "rgba(130, 197, 255, 0)");
        ctx.beginPath();
        ctx.arc(nozX, nozY, haloR, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }

      if (t >= 1) {
        finish(false);
        return;
      }
      rafId = requestAnimationFrame(drawFrame);
      } catch (err) {
        finish(true);
      }
    }

    rafId = requestAnimationFrame(drawFrame);
  }

  window.__replaySpatialIntro = function () { runIntro(true); };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { runIntro(false); });
  } else {
    runIntro(false);
  }
})();
