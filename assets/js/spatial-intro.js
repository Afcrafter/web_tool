/**
 * AF·Tools 3D 翡翠粒子火箭升空 + SVG 轨迹规划 + 两侧划开揭幕动画
 *  - 零外部 3D 库（纯 SVG getPointAtLength 预采样轨迹 + Canvas 3D 旋转投影内核 < 15 KB）
 *  - 火箭沿 SVG 三阶贝塞尔曲线发射升空，喷射物理 3D 绿色粒子尾焰
 *  - 突破天际后驱动左右双幕布通过纯 GPU translate3d 向两侧划开，露出主页面后彻底销毁释放资源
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

  /** 构造 3D 粒子小火箭点阵模型（朝向 -Y 向上发射）：弹头锥、圆柱箭体、4片三角尾翼、喷口环 */
  function buildRocketPoints() {
    var pts = [];
    // 1. 尖锥弹头 (y: -48 -> -18)
    for (var row = 0; row <= 5; row++) {
      var u = row / 5;
      var y = -48 + u * 30;
      var r = u * 11;
      var count = Math.max(1, Math.round(4 + u * 10));
      for (var k = 0; k < count; k++) {
        var a = (k / count) * Math.PI * 2 + row * 0.35;
        pts.push({ x: Math.cos(a) * r, y: y, z: Math.sin(a) * r, kind: row <= 2 ? "mint" : "emerald", sz: row === 0 ? 2.5 : 1.7 });
      }
    }
    // 2. 箭体环柱 (y: -18 -> +24)
    for (var b = 1; b <= 6; b++) {
      var by = -18 + (b / 6) * 42;
      var isGoldRing = b === 2 || b === 5;
      for (var bk = 0; bk < 14; bk++) {
        var ba = (bk / 14) * Math.PI * 2 + b * 0.22;
        pts.push({ x: Math.cos(ba) * 11, y: by, z: Math.sin(ba) * 11, kind: isGoldRing ? "gold" : "emerald", sz: isGoldRing ? 1.8 : 1.65 });
      }
    }
    // 3. 4片对称三角尾翼 (0, 90, 180, 270度)
    for (var fin = 0; fin < 4; fin++) {
      var fa = (fin * Math.PI) / 2;
      var cosF = Math.cos(fa), sinF = Math.sin(fa);
      for (var fy = 0; fy <= 4; fy++) {
        var t = fy / 4;
        var yPos = 6 + t * 22;
        var span = 12 + t * 14;
        for (var s = 0; s <= 2; s++) {
          var rad = 11 + ((span - 11) * s) / 2;
          pts.push({ x: cosF * rad, y: yPos, z: sinF * rad, kind: s === 2 ? "mint" : "emerald", sz: s === 2 ? 2.0 : 1.5 });
        }
      }
    }
    // 4. 引擎喷口聚能环 (y: +27)
    for (var n = 0; n < 10; n++) {
      var na = (n / 10) * Math.PI * 2;
      pts.push({ x: Math.cos(na) * 6.5, y: 27, z: Math.sin(na) * 6.5, kind: "gold", sz: 2.1 });
    }
    return pts;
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
    if (!sampled) return { nx: 0.5, ny: 0.9 - t * 0.82, angle: -Math.PI / 2 };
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
      seen = sessionStorage.getItem("af_intro_v2") === "1";
    } catch (e) {}

    if (!force && (seen || reduced)) {
      root.remove();
      return;
    }

    root.style.display = "block";
    root.style.opacity = "1";

    var canvas = document.getElementById("af-intro-canvas");
    var leftCurtain = document.getElementById("af-curtain-left");
    var rightCurtain = document.getElementById("af-curtain-right");
    var flightPath = document.getElementById("af-flight-path");
    var guidePath = document.getElementById("af-guide-path");
    var splitLeftPath = document.getElementById("af-split-left");
    var splitRightPath = document.getElementById("af-split-right");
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

    /* SVG 轨迹初始化与 Dash 长度绑定 */
    var sampledFlight = sampleSvgPath(flightPath, 64);
    var flightLen = sampledFlight ? sampledFlight.total : 900;
    if (flightPath) {
      flightPath.style.strokeDasharray = String(flightLen);
      flightPath.style.strokeDashoffset = String(flightLen);
    }
    var splitLenL = splitLeftPath && splitLeftPath.getTotalLength ? splitLeftPath.getTotalLength() : 520;
    var splitLenR = splitRightPath && splitRightPath.getTotalLength ? splitRightPath.getTotalLength() : 520;
    if (splitLeftPath) {
      splitLeftPath.style.strokeDasharray = String(splitLenL);
      splitLeftPath.style.strokeDashoffset = String(splitLenL);
    }
    if (splitRightPath) {
      splitRightPath.style.strokeDasharray = String(splitLenR);
      splitRightPath.style.strokeDashoffset = String(splitLenR);
    }

    var rocketPts = buildRocketPoints();
    /* 预分配粒子池（尾焰 + 划开冲击波，避免 GC 卡顿） */
    var MAX_PARTICLES = 240;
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

    var DURATION = 2950;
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
        sessionStorage.setItem("af_intro_v2", "1");
      } catch (e) {}

      if (immediate) {
        if (leftCurtain) leftCurtain.style.transform = "translate3d(-105%, 0, 0)";
        if (rightCurtain) rightCurtain.style.transform = "translate3d(105%, 0, 0)";
        root.style.transition = "opacity 0.25s ease";
        root.style.opacity = "0";
        root.style.pointerEvents = "none";
        setTimeout(function () { if (root.parentNode) root.remove(); }, 270);
      } else {
        root.style.transition = "opacity 0.28s ease";
        root.style.opacity = "0";
        root.style.pointerEvents = "none";
        setTimeout(function () { if (root.parentNode) root.remove(); }, 300);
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
      } else if (t > 0.60 && phaseNotified < 2) {
        phaseNotified = 2;
        scrambleText(labelEl, "CURTAIN_SPLIT // PORTAL_OPEN", 220);
      }

      /* 阶段计算：
         0.00-0.20 点火收敛
         0.20-0.64 沿 SVG 曲线加速发射升空
         0.60-1.00 中心光刃划开，左右幕布同时向两侧滑开揭幕主页 */
      var igniteT = Math.min(1, t / 0.20);
      var flightRaw = t <= 0.20 ? 0 : Math.min(1, (t - 0.20) / 0.48);
      var flightEase = flightRaw < 0.5
        ? 2 * flightRaw * flightRaw
        : 1 - Math.pow(-2 * flightRaw + 2, 2) / 2;

      var splitRaw = t <= 0.60 ? 0 : Math.min(1, (t - 0.60) / 0.36);
      var splitEase = splitRaw === 0 ? 0 : 1 - Math.pow(1 - splitRaw, 3.2);

      /* 驱动 SVG 轨迹描绘与两侧划开导轨 */
      if (flightPath) {
        flightPath.style.strokeDashoffset = String(flightLen * (1 - flightEase));
      }
      if (guidePath) {
        guidePath.style.opacity = String(Math.max(0, 0.45 * (1 - splitEase)));
      }
      if (splitLeftPath && splitRightPath && splitRaw > 0) {
        splitLeftPath.style.strokeDashoffset = String(splitLenL * (1 - splitEase));
        splitRightPath.style.strokeDashoffset = String(splitLenR * (1 - splitEase));
      }
      if (seamGlow) {
        var seamOp = t < 0.52 ? 0 : t < 0.64 ? (t - 0.52) / 0.12 : Math.max(0, 1 - splitEase * 1.1);
        seamGlow.style.opacity = seamOp.toFixed(3);
      }

      /* GPU 纯合成两侧划开幕布 */
      if (leftCurtain && rightCurtain) {
        var slidePct = (splitEase * 106).toFixed(2);
        leftCurtain.style.transform = "translate3d(-" + slidePct + "%, 0, 0)";
        rightCurtain.style.transform = "translate3d(" + slidePct + "%, 0, 0)";
        var borderCol = splitEase > 0.01 ? "rgba(52, 211, 153, " + (0.85 * (1 - splitEase * 0.4)).toFixed(2) + ")" : "transparent";
        leftCurtain.style.borderRightColor = borderCol;
        rightCurtain.style.borderLeftColor = borderCol;
      }

      /* 计算火箭在屏幕的实时 2D 锚点 & SVG 切线方向 */
      var sample = evalSample(sampledFlight, flightEase);
      var rxScreen = sample.nx * w;
      var ryScreen = sample.ny * h - (t > 0.68 ? ((t - 0.68) / 0.32) * h * 0.42 : 0);
      /* SVG 切线角（默认火箭 -Y 朝上，-PI/2 对齐 angle=0） */
      var tilt = sample.angle + Math.PI / 2;
      var scaleMul = (Math.min(w, h) / 760) * (0.85 + igniteT * 0.25) * (1 - splitEase * 0.35);
      scaleMul = Math.max(0.65, Math.min(1.45, scaleMul));

      /* 喷射 3D 翡翠绿粒子尾焰 */
      var emitRate = t < 0.10 ? 1 : t < 0.68 ? 5 : 2;
      var tailOffset = 30 * scaleMul;
      var dirX = Math.sin(tilt);
      var dirY = -Math.cos(tilt);
      var nozX = rxScreen - dirX * tailOffset;
      var nozY = ryScreen - dirY * tailOffset;

      if (t < 0.85) {
        for (var e = 0; e < emitRate; e++) {
          var spread = (Math.random() - 0.5) * 95;
          var speed = 130 + Math.random() * 190;
          var pKind = Math.random() < 0.14 ? "gold" : Math.random() < 0.45 ? "mint" : "emerald";
          spawnParticle(
            nozX + (Math.random() - 0.5) * 8,
            nozY + (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 24,
            -dirX * speed + spread,
            -dirY * speed + (Math.random() - 0.2) * 50,
            (Math.random() - 0.5) * 140,
            0.42 + Math.random() * 0.45,
            1.4 + Math.random() * 2.2,
            pKind
          );
        }
      }

      /* 在幕布两侧划开瞬间爆出一道对称冲击波粒子 */
      if (t >= 0.60 && !burstFired) {
        burstFired = true;
        for (var bi = 0; bi < 64; bi++) {
          var side = bi % 2 === 0 ? 1 : -1;
          var by = (0.1 + ((bi * 29) % 80) / 100) * h;
          spawnParticle(
            w * 0.5,
            by,
            (Math.random() - 0.5) * 30,
            side * (260 + Math.random() * 420),
            (Math.random() - 0.5) * 140,
            (Math.random() - 0.5) * 180,
            0.55 + Math.random() * 0.35,
            1.6 + Math.random() * 2.0,
            bi % 7 === 0 ? "gold" : "mint"
          );
        }
      }

      /* 清理 & 渲染 Canvas */
      ctx.clearRect(0, 0, w, h);

      /* 更新并分批绘制全部物理 3D 粒子 */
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
        var pk = 220 / (220 + pt.z * 0.4);
        var rad = Math.max(0.5, pt.size * pk * (0.4 + alpha * 0.8));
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
      batchCircles(pEm, "rgba(16, 185, 129, 0.72)");
      batchCircles(pMint, "rgba(209, 250, 229, 0.92)");
      batchCircles(pGold, "rgba(234, 184, 103, 0.88)");

      /* 渲染 3D 自旋粒子小火箭（沿 SVG 切线方向俯仰 + 绕轴 3D 自旋） */
      var rocketAlpha = t > 0.88 ? Math.max(0, 1 - (t - 0.88) / 0.12) : 1;
      if (rocketAlpha > 0.02 && ryScreen > -120) {
        var spin = now * 0.0048;
        var cosS = Math.cos(spin), sinS = Math.sin(spin);
        var cosT = Math.cos(tilt), sinT = Math.sin(tilt);
        var assembleSpread = t < 0.18 ? (1 - igniteT) * 2.2 : 0;

        var rEm = [], rMint = [], rGold = [];
        for (var ri = 0; ri < rocketPts.length; ri++) {
          var rp = rocketPts[ri];
          var sx = rp.x * (1 + assembleSpread);
          var sy = rp.y * (1 + assembleSpread * 0.6);
          var sz = rp.z * (1 + assembleSpread);
          // 绕自身 Y 轴 3D 自旋
          var rx1 = sx * cosS - sz * sinS;
          var rz1 = sx * sinS + sz * cosS;
          // 轻微 3D 俯仰透视
          var k = (260 / (260 + rz1 * 0.65)) * scaleMul;
          var lx = rx1 * k;
          var ly = sy * k;
          // 旋转对齐 SVG 飞行切线角度
          var fx = rxScreen + (lx * cosT - ly * sinT);
          var fy = ryScreen + (lx * sinT + ly * cosT);
          var rDot = [fx, fy, rp.sz * k * 0.95];
          if (rp.kind === "gold") rGold.push(rDot);
          else if (rp.kind === "mint") rMint.push(rDot);
          else rEm.push(rDot);
        }

        ctx.save();
        ctx.globalAlpha = rocketAlpha;
        batchCircles(rEm, "#10b981");
        batchCircles(rMint, "#d1fae5");
        batchCircles(rGold, "#eab867");

        /* 喷口尾部微光外环 */
        ctx.beginPath();
        ctx.arc(nozX, nozY, 10 * scaleMul, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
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
