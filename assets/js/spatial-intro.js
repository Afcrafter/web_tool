/**
 * AF·Tools 3D Spatial Wireframe & Emerald Particle Intro
 * Built under spatial-wireframe-3d-ui principles:
 * - Zero external 3D/model/texture dependencies (< 8 KB)
 * - Batched 2D Canvas 3D projection + DPR cap <= 1.5
 * - Auto-halts RAF & cleans DOM on finish (0% idle CPU after entry)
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

  function runIntro(forceReplay) {
    var root = document.getElementById("af-spatial-intro");
    if (!root) return;

    var params = new URLSearchParams(window.location.search);
    var force = forceReplay || params.get("intro") === "1";
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var seen = false;
    try {
      seen = sessionStorage.getItem("af_intro_seen") === "1";
    } catch (e) {}

    if (!force && (seen || reduced)) {
      root.remove();
      return;
    }

    root.style.display = "block";
    root.style.opacity = "1";
    root.style.transform = "scale(1)";

    var canvas = document.getElementById("af-intro-canvas");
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

    /* 180 颗 3D 翡翠绿主粒子（+ 金色点缀） */
    var particles = [];
    for (var i = 0; i < 180; i++) {
      var angle = (i / 180) * Math.PI * 6;
      var radius = 0.55 + ((i * 37) % 100) / 55;
      var heightY = (((i * 53) % 100) / 50 - 1) * 1.1;
      particles.push({
        a: angle,
        r: radius,
        y: heightY,
        isGold: i % 11 === 0,
        bright: i % 3 === 0,
        size: 1.2 + (i % 4) * 0.45,
      });
    }

    /* 3D 地形网格点 (9x9) */
    var G = 8, terrain = [];
    for (var gz = 0; gz <= G; gz++) {
      for (var gx = 0; gx <= G; gx++) {
        var nx = (gx / G - 0.5) * 4.6;
        var nz = (gz / G - 0.5) * 4.6;
        var ridge = Math.sin(nx * 1.3) * Math.cos(nz * 1.3) * 0.36;
        terrain.push([nx, 0.85 - ridge, nz]);
      }
    }

    /* 星座三角网节点 */
    var constPts = [
      [-1.9, -1.1, 0.3], [-1.2, -1.5, -0.6], [-1.6, -0.1, 0.8],
      [1.9, -1.0, -0.3], [1.3, -1.4, 0.7], [2.0, 0.2, 0.4],
      [-0.7, 1.1, 1.0], [1.0, 1.0, 1.2],
    ];
    var constEdges = [[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[0,6],[4,7],[6,7],[1,4]];

    var cubeVerts = [
      [-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
      [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],
    ];
    var cubeFaces = [
      [0,1,2,3], [4,5,6,7], [0,1,5,4], [2,3,7,6], [0,3,7,4], [1,2,6,5]
    ];

    var DURATION = 2750;
    var startTime = performance.now();
    var phaseNotified = 0;
    var finished = false;
    var rafId = 0;

    function finish(immediate) {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKey);
      try {
        sessionStorage.setItem("af_intro_seen", "1");
      } catch (e) {}

      if (immediate) {
        root.style.transition = "opacity 0.25s ease";
        root.style.opacity = "0";
        root.style.pointerEvents = "none";
        setTimeout(function () { if (root.parentNode) root.remove(); }, 270);
      } else {
        root.style.transition = "opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)";
        root.style.opacity = "0";
        root.style.transform = "scale(1.06)";
        root.style.pointerEvents = "none";
        setTimeout(function () { if (root.parentNode) root.remove(); }, 450);
      }
    }

    function onKey(e) {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        finish(true);
      }
    }
    window.addEventListener("keydown", onKey);
    if (skipBtn) skipBtn.addEventListener("click", function () { finish(true); });

    function proj(x, y, z, rx, ry, zoom, camZ) {
      var cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
      var x1 = x * cy - z * sy, z1 = x * sy + z * cy;
      var y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      var baseScale = Math.min(w, h) * 0.38 * zoom;
      var k = baseScale / Math.max(0.35, camZ + z2);
      return [w * 0.5 + x1 * k, h * 0.5 + y2 * k, z2, k];
    }

    function drawFrame(now) {
      if (finished) return;
      var elapsed = now - startTime;
      var t = Math.min(1, elapsed / DURATION);

      if (pctEl) {
        var pct = Math.min(100, Math.floor(t * 108));
        pctEl.textContent = String(pct).padStart(3, "0") + "%";
      }
      if (t > 0.28 && phaseNotified < 1) {
        phaseNotified = 1;
        scrambleText(labelEl, "EMERALD_WIREFRAME // UNFOLDING", 240);
      } else if (t > 0.66 && phaseNotified < 2) {
        phaseNotified = 2;
        scrambleText(labelEl, "AF·TOOLS // PORTAL ONLINE", 200);
      }

      /* 分段缓动：聚焦旋转 → 展开爆裂进入主页 */
      var unfoldT = t < 0.65 ? 0 : Math.min(1, (t - 0.65) / 0.35);
      var easeOut = 1 - Math.pow(1 - Math.min(1, t / 0.65), 3);
      var diveEase = unfoldT * unfoldT * (3 - 2 * unfoldT);

      var rx = -0.45 + easeOut * 0.14 + diveEase * 0.25;
      var ry = 0.2 + t * 2.15;
      var zoom = 0.72 + easeOut * 0.32 + diveEase * 1.45;
      var camZ = 4.4 - diveEase * 2.55;
      var sceneAlpha = t > 0.85 ? Math.max(0, 1 - (t - 0.85) / 0.15) : 1;

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalAlpha = sceneAlpha;

      /* 1. 透视地形线框 */
      var tAlpha = Math.max(0, 0.28 * easeOut * (1 - diveEase * 0.8));
      if (tAlpha > 0.01) {
        var tp = [];
        for (var ti = 0; ti < terrain.length; ti++) {
          var pt = terrain[ti];
          tp.push(proj(pt[0], pt[1], pt[2], rx, ry * 0.35, zoom, camZ));
        }
        ctx.beginPath();
        var stride = G + 1;
        for (var gz = 0; gz < G; gz++) {
          for (var gx = 0; gx < G; gx++) {
            var a = tp[gz * stride + gx], b = tp[gz * stride + gx + 1], c = tp[(gz + 1) * stride + gx];
            ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
            ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]);
          }
        }
        ctx.strokeStyle = "rgba(16, 185, 129, " + tAlpha.toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      /* 2. 星座三角网 + 金色十字准星 */
      var cAlpha = Math.max(0, 0.34 * easeOut * (1 - diveEase * 0.65));
      if (cAlpha > 0.01) {
        var cp = [];
        var spread = 1 + diveEase * 1.35;
        for (var ci = 0; ci < constPts.length; ci++) {
          var q = constPts[ci];
          cp.push(proj(q[0] * spread, q[1] * spread, q[2] * spread, rx, ry * 0.6, zoom, camZ));
        }
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        for (var ei = 0; ei < constEdges.length; ei++) {
          var e0 = cp[constEdges[ei][0]], e1 = cp[constEdges[ei][1]];
          ctx.moveTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]);
        }
        ctx.strokeStyle = "rgba(52, 211, 153, " + (cAlpha * 0.9).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        for (var ki = 0; ki < cp.length; ki++) {
          var kpt = cp[ki];
          ctx.moveTo(kpt[0] - 4, kpt[1]); ctx.lineTo(kpt[0] + 4, kpt[1]);
          ctx.moveTo(kpt[0], kpt[1] - 4); ctx.lineTo(kpt[0], kpt[1] + 4);
        }
        ctx.strokeStyle = "rgba(234, 184, 103, " + Math.min(0.85, cAlpha * 2).toFixed(3) + ")";
        ctx.stroke();
        ctx.restore();
      }

      /* 3. 核心 3D 立体方阵展开（面片随 diveEase 向法线外侧展开扩散） */
      var coreScale = 0.42 + easeOut * 0.32;
      var explode = diveEase * 1.45;
      var pVerts = [];
      for (var vi = 0; vi < cubeVerts.length; vi++) {
        var cv = cubeVerts[vi];
        pVerts.push(proj(cv[0] * coreScale * (1 + explode * 0.45), cv[1] * coreScale * (1 + explode * 0.45), cv[2] * coreScale * (1 + explode * 0.45), rx, ry, zoom, camZ));
      }
      var orderedFaces = [];
      for (var fi = 0; fi < cubeFaces.length; fi++) {
        var f = cubeFaces[fi];
        var zAvg = (pVerts[f[0]][2] + pVerts[f[1]][2] + pVerts[f[2]][2] + pVerts[f[3]][2]) * 0.25;
        orderedFaces.push({ f: f, z: zAvg });
      }
      orderedFaces.sort(function (a, b) { return b.z - a.z; });
      for (var ofi = 0; ofi < orderedFaces.length; ofi++) {
        var face = orderedFaces[ofi].f;
        ctx.beginPath();
        ctx.moveTo(pVerts[face[0]][0], pVerts[face[0]][1]);
        ctx.lineTo(pVerts[face[1]][0], pVerts[face[1]][1]);
        ctx.lineTo(pVerts[face[2]][0], pVerts[face[2]][1]);
        ctx.lineTo(pVerts[face[3]][0], pVerts[face[3]][1]);
        ctx.closePath();
        ctx.fillStyle = "rgba(6, 46, 32, " + (0.42 * (1 - diveEase * 0.65)).toFixed(3) + ")";
        ctx.strokeStyle = "rgba(52, 211, 153, " + (0.88 * (1 - diveEase * 0.5)).toFixed(3) + ")";
        ctx.lineWidth = 1.15;
        ctx.fill();
        ctx.stroke();
      }

      /* 4. 双轨黄金/翡翠外环 + 中心 AF 字徽 */
      var centerP = proj(0, 0, 0, rx, ry, zoom, camZ);
      ctx.save();
      ctx.translate(centerP[0], centerP[1]);
      var ringR = (52 + easeOut * 28) * (1 + diveEase * 1.1);
      for (var rk = 0; rk < 2; rk++) {
        ctx.save();
        ctx.rotate((rk === 0 ? 0.35 : -0.45) + t * 2.4 * (rk === 0 ? 1 : -1));
        ctx.beginPath();
        ctx.ellipse(0, 0, ringR, ringR * 0.34, 0, 0, Math.PI * 2);
        ctx.strokeStyle = rk === 0 ? "rgba(52, 211, 153, 0.72)" : "rgba(234, 184, 103, 0.62)";
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }
      ctx.font = "800 " + Math.round(24 * (1 + diveEase * 0.45)) + "px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#d1fae5";
      ctx.fillText("AF", 0, 0);
      ctx.restore();

      /* 5. 180 颗 3D 绿色粒子旋涡收束 → 径向爆裂展开（按色分 3 次批处理绘制） */
      var pFactor = t < 0.25 ? 1.8 - (t / 0.25) * 0.8 : 1 + diveEase * 2.6;
      var swirl = ry * 1.15;
      var dimPts = [], brightPts = [], goldPts = [];
      for (var pi = 0; pi < particles.length; pi++) {
        var pt3 = particles[pi];
        var rr = pt3.r * pFactor;
        var ang = pt3.a + swirl * (pt3.bright ? 1.1 : 0.75);
        var px = Math.cos(ang) * rr;
        var pz = Math.sin(ang) * rr;
        var py = pt3.y * (1 + diveEase * 1.4);
        var pp = proj(px, py, pz, rx, 0, zoom, camZ);
        if (pt3.isGold) goldPts.push([pp[0], pp[1], pt3.size]);
        else if (pt3.bright) brightPts.push([pp[0], pp[1], pt3.size + 0.5]);
        else dimPts.push([pp[0], pp[1], pt3.size]);
      }

      function drawDotBatch(arr, fill) {
        if (!arr.length) return;
        ctx.beginPath();
        for (var di = 0; di < arr.length; di++) {
          ctx.moveTo(arr[di][0], arr[di][1]);
          ctx.arc(arr[di][0], arr[di][1], arr[di][2], 0, Math.PI * 2);
        }
        ctx.fillStyle = fill;
        ctx.fill();
      }
      drawDotBatch(dimPts, "rgba(16, 185, 129, 0.58)");
      drawDotBatch(brightPts, "rgba(167, 243, 208, 0.92)");
      drawDotBatch(goldPts, "rgba(234, 184, 103, 0.86)");

      /* 6. 1px 工程引出线标注 */
      if (t > 0.22 && diveEase < 0.5) {
        var anchor = proj(coreScale * 0.95, coreScale * 0.45, coreScale * 0.95, rx, ry, zoom, camZ);
        var lx1 = anchor[0] + 18, ly1 = anchor[1] + 28;
        var lx2 = Math.min(w - 140, lx1 + 52);
        ctx.beginPath();
        ctx.moveTo(anchor[0], anchor[1]);
        ctx.lineTo(lx1, ly1);
        ctx.lineTo(lx2, ly1);
        ctx.strokeStyle = "rgba(209, 250, 229, 0.78)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.font = "600 11px ui-monospace, Menlo, Consolas, monospace";
        ctx.fillStyle = "#6ee7b7";
        ctx.fillText("AF·TOOLS // 3D", lx2 + 7, ly1 - 1);
      }

      ctx.restore();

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
