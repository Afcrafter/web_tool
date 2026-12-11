/**
 * AF·Tools 3D 翡翠粒子火箭升空 + SVG 轨迹规划 + 两侧划开揭幕动画
 *  - 零外部 3D 库（SVG getPointAtLength 预采样轨迹 + Canvas 3D 投影 + 线框骨架）
 *  - SVG 航迹预先隐匿 dashoffset，绝不出现首帧线条重叠或遮挡揭幕后的主页面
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

  /**
   * 构造大尺寸 3D 粒子火箭点阵 + 线框骨架（朝向 -Y 向上发射）：
   * 尖锥弹头 (y: -84..-30) -> 箭体环柱 (y: -30..+40) -> 4片三角尾翼 -> 喷口聚能环
   */
  function buildRocketGeometry() {
    var pts = [];
    var edges = [];

    // 1. 尖锥弹头 (y: -84 -> -30, r: 0 -> 19)
    for (var row = 0; row <= 6; row++) {
      var u = row / 6;
      var y = -84 + u * 54;
      var r = Math.pow(u, 0.85) * 19;
      var count = row === 0 ? 1 : Math.round(6 + u * 12);
      for (var k = 0; k < count; k++) {
        var a = (k / count) * Math.PI * 2 + row * 0.25;
        pts.push({
          x: Math.cos(a) * r,
          y: y,
          z: Math.sin(a) * r,
          kind: row <= 2 ? "mint" : "emerald",
          sz: row === 0 ? 3.2 : 2.1,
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
          kind: isGoldRing ? "gold" : "emerald",
          sz: isGoldRing ? 2.3 : 2.0,
        });
      }
    }

    // 纵向 6 条 3D 线框经线（增强立体机身轮廓）
    for (var rib = 0; rib < 6; rib++) {
      var ra = (rib / 6) * Math.PI * 2;
      var cx = Math.cos(ra) * 19, cz = Math.sin(ra) * 19;
      edges.push([{ x: 0, y: -84, z: 0 }, { x: cx, y: -30, z: cz }]);
      edges.push([{ x: cx, y: -30, z: cz }, { x: cx, y: 40, z: cz }]);
    }

    // 3. 4 片大展弦比对称三角尾翼
    for (var fin = 0; fin < 4; fin++) {
      var fa = (fin * Math.PI) / 2;
      var cosF = Math.cos(fa), sinF = Math.sin(fa);
      // 尾翼外轮廓线框
      edges.push([{ x: cosF * 19, y: 8, z: sinF * 19 }, { x: cosF * 44, y: 48, z: sinF * 44 }]);
      edges.push([{ x: cosF * 44, y: 48, z: sinF * 44 }, { x: cosF * 19, y: 40, z: sinF * 19 }]);
      for (var fy = 0; fy <= 5; fy++) {
        var t = fy / 5;
        var yPos = 8 + t * 40;
        var span = 20 + t * 24;
        for (var s = 0; s <= 3; s++) {
          var rad = 19 + ((span - 19) * s) / 3;
          pts.push({
            x: cosF * rad,
            y: yPos,
            z: sinF * rad,
            kind: s === 3 ? "mint" : "emerald",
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

  /** 预采样 SVG Path 轨迹点与切线倾角（帧循环零 DOM Reflow） */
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
      var dx = pAhead.x - pBehind.x;
      var dy = pAhead.y - pBehind.y;
      samples.push({ nx: p.x / 1000, ny: p.y / 1000, angle: Math.atan2(dy, dx) });
    }
    return { total: total, samples: samples };
  }

  function evalSample(sampled, t) {
    if (!sampled) return { nx: 0.5, ny: 0.84 - t * 0.74, angle: -Math.PI / 2 };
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

  function runIntro(forceReplay) {
    var root = document.getElementById("af-spatial-intro");
    if (!root) return;

    var params = new URLSearchParams(window.location.search);
    var force = forceReplay || params.get("intro") === "1";
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var seen = false;
    try {
      seen = sessionStorage.getItem("af_intro_v3") === "1";
    } catch (e) {}

    if (!force && (seen || reduced)) {
      root.remove();
      return;
    }

    root.style.display = "block";
    root.style.opacity = "1";

    var canvas = document.getElementById("af-intro-canvas");
    var svgLayer = document.getElementById("af-intro-svg");
    var leftCurtain = document.getElementById("af-curtain-left");
    var rightCurtain = document.getElementById("af-curtain-right");
    var flightPath = document.getElementById("af-flight-path");
    var guidePath = document.getElementById("af-guide-path");
    var seamGlow = document.getElementById("af-seam-glow");
    var pctEl = document.getElementById("af-intro-pct");
    var labelEl = document.getElementById("af-intro-label");
    var skipBtn = document.getElementById("af-intro-skip");

    if (!canvas || !canvas.getContext) {
      root.remove();
      return;
    }

    var ctx = canvas.getContext("2d", { alpha: true });
    var w = 0, h = 0, dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    /* 严格先设 dashoffset 再显示 SVG，避免首帧整条轨迹提前暴露或交叉重叠 */
    var sampledFlight = sampleSvgPath(flightPath, 64);
    var flightLen = sampledFlight ? sampledFlight.total : 800;
    if (flightPath) {
      flightPath.style.strokeDasharray = String(flightLen);
      flightPath.style.strokeDashoffset = String(flightLen);
      flightPath.style.opacity = "1";
    }
    if (guidePath) {
      guidePath.style.opacity = "0.55";
    }

    var rocketGeo = buildRocketGeometry();
    var MAX_PARTICLES = 260;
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

    var DURATION = 2900;
    var startTime = performance.now();
    var prevTime = startTime;
    var phaseNotified = 0;
    var finished = false;
    var burstFired = false;
    var rafId = 0;

    function finish(immediate) {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKey);
      try {
        sessionStorage.setItem("af_intro_v3", "1");
      } catch (e) {}

      if (immediate) {
        if (leftCurtain) leftCurtain.style.transform = "translate3d(-105%, 0, 0)";
        if (rightCurtain) rightCurtain.style.transform = "translate3d(105%, 0, 0)";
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
      var dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      var t = Math.min(1, (now - startTime) / DURATION);

      if (pctEl) {
        pctEl.textContent = String(Math.min(100, Math.floor(t * 105))).padStart(3, "0") + "%";
      }
      if (t > 0.20 && phaseNotified < 1) {
        phaseNotified = 1;
        scrambleText(labelEl, "SVG_PATH // ROCKET_LAUNCH", 220);
      } else if (t > 0.58 && phaseNotified < 2) {
        phaseNotified = 2;
        scrambleText(labelEl, "CURTAIN_SPLIT // PORTAL_OPEN", 220);
      }

      var igniteT = Math.min(1, t / 0.20);
      var flightRaw = t <= 0.20 ? 0 : Math.min(1, (t - 0.20) / 0.46);
      var flightEase = flightRaw < 0.5
        ? 2 * flightRaw * flightRaw
        : 1 - Math.pow(-2 * flightRaw + 2, 2) / 2;

      var splitRaw = t <= 0.58 ? 0 : Math.min(1, (t - 0.58) / 0.38);
      var splitEase = splitRaw === 0 ? 0 : 1 - Math.pow(1 - splitRaw, 3.2);

      /* 航迹仅在火箭后方推进，并在幕布划开后整体淡出，彻底避免居中线条遮挡主页面 */
      if (flightPath) {
        flightPath.style.strokeDashoffset = String(flightLen * (1 - flightEase));
      }
      if (svgLayer) {
        var svgOp = splitRaw > 0 ? Math.max(0, 1 - splitEase * 2.2) : 1;
        svgLayer.style.opacity = svgOp.toFixed(3);
      }
      if (seamGlow) {
        var seamOp = t < 0.50 ? 0 : t < 0.62 ? (t - 0.50) / 0.12 : Math.max(0, 1 - splitEase * 1.15);
        seamGlow.style.opacity = seamOp.toFixed(3);
      }

      /* 左右双幕布纯 GPU 划开 */
      if (leftCurtain && rightCurtain) {
        var slidePct = (splitEase * 106).toFixed(2);
        leftCurtain.style.transform = "translate3d(-" + slidePct + "%, 0, 0)";
        rightCurtain.style.transform = "translate3d(" + slidePct + "%, 0, 0)";
        var borderCol = splitEase > 0.01 ? "rgba(52, 211, 153, " + (0.85 * (1 - splitEase * 0.4)).toFixed(2) + ")" : "transparent";
        leftCurtain.style.borderRightColor = borderCol;
        rightCurtain.style.borderLeftColor = borderCol;
      }

      var sample = evalSample(sampledFlight, flightEase);
      var rxScreen = sample.nx * w;
      var ryScreen = sample.ny * h - (t > 0.66 ? ((t - 0.66) / 0.34) * h * 0.42 : 0);
      var tilt = sample.angle + Math.PI / 2;

      /* 放大火箭尺寸，保证桌面与移动端都有清晰醒目的 3D 箭体比例 */
      var scaleMul = (Math.min(w, h) / 520) * (0.9 + igniteT * 0.25) * (1 - splitEase * 0.25);
      scaleMul = Math.max(0.85, Math.min(1.75, scaleMul));

      var tailOffset = 46 * scaleMul;
      var dirX = Math.sin(tilt);
      var dirY = -Math.cos(tilt);
      var nozX = rxScreen - dirX * tailOffset;
      var nozY = ryScreen - dirY * tailOffset;

      if (t < 0.84) {
        var emitRate = t < 0.10 ? 2 : t < 0.66 ? 6 : 2;
        for (var e = 0; e < emitRate; e++) {
          var spread = (Math.random() - 0.5) * 115;
          var speed = 150 + Math.random() * 210;
          var pKind = Math.random() < 0.14 ? "gold" : Math.random() < 0.45 ? "mint" : "emerald";
          spawnParticle(
            nozX + (Math.random() - 0.5) * 12,
            nozY + (Math.random() - 0.5) * 12,
            (Math.random() - 0.5) * 30,
            -dirX * speed + spread,
            -dirY * speed + (Math.random() - 0.2) * 55,
            (Math.random() - 0.5) * 150,
            0.45 + Math.random() * 0.45,
            1.7 + Math.random() * 2.4,
            pKind
          );
        }
      }

      if (t >= 0.58 && !burstFired) {
        burstFired = true;
        for (var bi = 0; bi < 68; bi++) {
          var side = bi % 2 === 0 ? 1 : -1;
          var by = (0.08 + ((bi * 29) % 84) / 100) * h;
          spawnParticle(
            w * 0.5,
            by,
            (Math.random() - 0.5) * 32,
            side * (280 + Math.random() * 440),
            (Math.random() - 0.5) * 140,
            (Math.random() - 0.5) * 180,
            0.55 + Math.random() * 0.35,
            1.8 + Math.random() * 2.2,
            bi % 7 === 0 ? "gold" : "mint"
          );
        }
      }

      ctx.clearRect(0, 0, w, h);

      var pEm = [], pMint = [], pGold = [];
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
        else if (pt.kind === "mint") pMint.push(node);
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
      batchCircles(pEm, "rgba(16, 185, 129, 0.74)");
      batchCircles(pMint, "rgba(209, 250, 229, 0.92)");
      batchCircles(pGold, "rgba(234, 184, 103, 0.88)");

      /* 渲染大尺寸 3D 自旋粒子 + 线框骨架小火箭 */
      var rocketAlpha = t > 0.88 ? Math.max(0, 1 - (t - 0.88) / 0.12) : 1;
      if (rocketAlpha > 0.02 && ryScreen > -180) {
        var spin = now * 0.0044;
        var cosS = Math.cos(spin), sinS = Math.sin(spin);
        var cosT = Math.cos(tilt), sinT = Math.sin(tilt);
        var assembleSpread = t < 0.18 ? (1 - igniteT) * 1.9 : 0;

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

        /* 先画 1px 翡翠绿线框机身经线与尾翼骨架 */
        if (t > 0.10) {
          ctx.beginPath();
          for (var ei = 0; ei < rocketGeo.edges.length; ei++) {
            var e0 = projectRocketPt(rocketGeo.edges[ei][0]);
            var e1 = projectRocketPt(rocketGeo.edges[ei][1]);
            ctx.moveTo(e0[0], e0[1]);
            ctx.lineTo(e1[0], e1[1]);
          }
          ctx.strokeStyle = "rgba(52, 211, 153, 0.36)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        var rEm = [], rMint = [], rGold = [];
        for (var ri = 0; ri < rocketGeo.pts.length; ri++) {
          var rp = rocketGeo.pts[ri];
          var fp = projectRocketPt(rp);
          var rDot = [fp[0], fp[1], rp.sz * fp[2] * 0.95];
          if (rp.kind === "gold") rGold.push(rDot);
          else if (rp.kind === "mint") rMint.push(rDot);
          else rEm.push(rDot);
        }

        batchCircles(rEm, "#10b981");
        batchCircles(rMint, "#d1fae5");
        batchCircles(rGold, "#eab867");

        /* 尾部引擎高亮等离子光晕 */
        ctx.beginPath();
        ctx.arc(nozX, nozY, 15 * scaleMul, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(52, 211, 153, 0.30)";
        ctx.fill();
        ctx.restore();
      }

      if (t >= 1) {
        finish(false);
        return;
      }
      rafId = requestAnimationFrame(drawFrame);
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
