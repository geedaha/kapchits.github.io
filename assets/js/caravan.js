/* Караван внизу страницы (20.10.2026; дождь вместо солнца — 10.12.2026).
 * Пустыня в перспективе: пастух ведёт двух верблюдов по ложбине между барханами
 * туда, где у горизонта идёт дождь. Сомалийский кочевник — roob raac, «идущий за
 * дождём»: стада кочуют не к солнцу и не к миражу, а к пастбищу, где прошли дожди
 * gu' и dayr. Под тучей — акации и свежая трава.
 * Сцены (10.12.2026), при каждой загрузке одна наугад; для проверки — ?caravan=<имя>:
 *   graze   — выпас: юноша ведёт двух верблюдов с деревянными колоколами koor;
 *   migrate — откочёвка: женщина ведёт верблюдов, на первом разобранная хижина aqal
 *             (дуги жердей и циновки), на втором циновки и плетёные сосуды для воды;
 *   sahan   — разведчик один идёт к далёкой грозе искать, где прошёл дождь.
 * Карандашный эскиз на холсте, без библиотек. Рисует только пока полоса видна;
 * при prefers-reduced-motion — один неподвижный кадр. По нажатию на караван —
 * пословица о верблюдах (тексты из data/proverbs.json, см. partials/caravan.html).
 */
(function () {
  "use strict";
  var root = document.getElementById("caravan"), cv = root.querySelector("canvas"),
      ctx = cv.getContext("2d"), bubble = root.querySelector(".cv-bubble");
  var REDUCE = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Пословицы о верблюдах: {so, tr} из data/proverbs.json, кладёт partials/caravan.html */
  var PROVERBS = [];
  try { PROVERBS = JSON.parse(root.getAttribute("data-proverbs") || "[]").map(function (p) { return [p.so, p.tr]; }); } catch (e) {}

  /* ---------- случайность с семенем: штрих не «кипит» от кадра к кадру ---------- */
  function rnd(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function noise(i, s) { var x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x) - .5; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) { return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(lerp(c1[i], c2[i], t)); }).join(",") + ")"; }

  /* ---------- фигуры (контуры в условных единицах, 1 ед. ≈ 4,5 см; земля y=0) ---------- */
  var U = 0.045 * 1.5;   // фигуры чуть преувеличены, как на рисунке
  var P = {
    camel: new Path2D("M0,-30 C6,-40 14,-48 22,-48 C30,-48 34,-40 38,-34 C42,-31 46,-33 50,-38 C53,-42 55,-46 59,-46 L66,-44 C67,-42 66,-41 63,-41 C59,-40 57,-36 54,-31 C51,-26 47,-22 42,-20 C34,-18 18,-18 8,-20 C3,-22 1,-25 0,-30 Z"),
    camelX: new Path2D("M14,-44 C18,-46 24,-46 28,-43 M1,-28 C-2,-24 -2,-20 -1,-15"),
    legF: new Path2D("M0,0 L1.5,10 L0.5,20 l2,0"),
    legH: new Path2D("M0,0 L-1,10 L0.5,20 l2,0"),
    manBody: new Path2D("M0,-32 C0.5,-27 0.8,-22 0.5,-17 M-11,-30 L11,-27.5 c1.5,0 2,-1.5 1,-2.5 M0.3,-30 C-3,-29 -6,-29 -8,-29.6 M0.6,-29.5 C3,-28.5 5.5,-28 7.5,-28"),
    manHead: new Path2D("M3.5,-35 A3,3 0 1 1 3.49,-35.2"),
    macawiis: new Path2D("M-3,-18 L3.5,-18 L4.5,-7 L-4,-7 Z"),
    manLeg: new Path2D("M0,0 L0.5,7 l2,0"),
    /* женщина: платье до щиколоток, платок на голове и плечах, рука с верёвкой назад */
    womanDress: new Path2D("M-3,-31 L3.5,-31 C5,-24 6.5,-12 7.5,-4 L-6.5,-4 C-5.5,-12 -4.5,-24 -3,-31 Z"),
    womanScarf: new Path2D("M-3.2,-32 C-3.8,-38.5 4.5,-39.8 4.3,-33.5 C4.6,-30.5 5.2,-28.5 6,-26.5 M-3.2,-32 C-4.2,-30 -5,-28.5 -6,-26.5"),
    womanArm: new Path2D("M-2,-28.5 C-4.5,-26 -6.5,-24.5 -8,-23.5"),
    /* колокол koor под шеей верблюда: ремешок и деревянная трапеция */
    koor: new Path2D("M0,0 L0,4 M-2,4 L2,4 L2.8,9 L-2.8,9 Z"),
    /* поклажа (в координатах верблюда, горб ≈ (22,-48)) */
    aqal: new Path2D("M-3,-46 C7,-67 35,-67 47,-47 M1,-48 C10,-63 32,-63 43,-48 M9,-47 C9,-56 13,-59 23,-59 C33,-59 37,-56 37,-47 M15,-48 L17,-58 M29,-48 L27,-58"),
    mats: new Path2D("M11,-47 C12,-54 32,-54 34,-46 M16,-47 L18,-53 M28,-47 L27,-53"),
    vessels: new Path2D("M24,-47 L24,-37 M22.5,-37 L25.5,-37 L25.5,-34 C30,-32 31,-24 29,-17 C27.5,-13 20.5,-13 19,-17 C17,-24 18,-32 22.5,-34 Z M19.5,-24 C22.5,-22.5 25.5,-22.5 28.5,-24")
  };
  var SCENES = {
    graze:   { lead: "man",   camels: [{ bell: 1 }, { bell: 1 }] },
    migrate: { lead: "woman", camels: [{ load: "aqal", bell: 1 }, { load: "water", bell: 1 }] },
    sahan:   { lead: "man",   camels: [], storm: true }
  };
  var SCENE = (function () {
    var names = Object.keys(SCENES), q = (location.search.match(/[?&]caravan=(\w+)/) || [])[1];
    return SCENES[q] ? q : names[Math.floor(Math.random() * names.length)];
  })();
  root.setAttribute("data-scene", SCENE);
  var SAND = [200, 169, 106], INK = [91, 74, 51], FAR = [150, 164, 178];

  /* штрих карандашом: два прохода с небольшим сдвигом */
  function pencil(path, seed, lw, color, alpha, fill) {
    var r = rnd(seed);
    if (fill) { ctx.globalAlpha = alpha * .22; ctx.fillStyle = fill; ctx.fill(path); }
    ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.globalAlpha = alpha; ctx.save(); ctx.translate((r() - .5) * .6, (r() - .5) * .6); ctx.stroke(path); ctx.restore();
    ctx.globalAlpha = alpha * .45; ctx.lineWidth = lw * .7;
    ctx.save(); ctx.translate((r() - .5) * 1.4, (r() - .5) * 1.4); ctx.stroke(path); ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* ---------- сцена и перспектива ---------- */
  var W, H, dpr, horizon, vpX, f, HC = 6, camX = 0;
  var Z0 = 8, Z1 = 64, OASIS_Z = 88, track = [], L = 0, oasis = null;
  var RIDGES = [7.4, 10, 14, 20, 29, 42, 62, 95];

  function proj(X, h, z) { return { x: vpX + f * (X - camX) / z, y: horizon + f * (HC - h) / z, s: f / z }; }
  function ridgeH(X, z, k) {
    var amp = Math.min(4.5, 1.1 + .05 * z);
    var v = .5 + .38 * Math.sin(X * .06 + k * 1.7) + .12 * Math.sin(X * .19 + k * 4.1);
    var h = amp * v * v;   // квадрат — острые гребни и пологие ложбины, как у барханов
    var tx = trackX(z);    // вдоль пути каравана — ложбина, чтобы дюны его не заслоняли
    if (tx !== null) { var q = clamp((Math.abs(X - tx) - 2) / (6 + z * .25), 0, 1); h *= .08 + .92 * q * q * (3 - 2 * q); }
    return h;
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = root.clientWidth; H = root.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    horizon = H * .34; vpX = W * (W < 600 ? .74 : .8);
    f = (H - horizon) * 7 / HC;
    buildTrack(); buildOasis();
  }

  /* путь каравана в мире: из ближнего левого края к оазису, с плавными изгибами */
  var Xs = 0, Xe = -5;
  function trackX(z) {
    if (z < Z0 - 3 || z > Z1 + 6) return null;
    var t = clamp((z - Z0) / (Z1 - Z0), 0, 1);
    return Xs + (Xe - Xs) * (1 - Math.pow(1 - t, 1.7)) + 3.2 * Math.sin(t * Math.PI * 3) * (1 - t);
  }
  function buildTrack() {
    Xs = (W * .06 - vpX) * Z0 / f;
    track = []; L = 0;
    for (var i = 0; i <= 300; i++) {
      var t = i / 300, z = lerp(Z0, Z1, t), X = trackX(z);
      if (i) { var p = track[i - 1]; L += Math.hypot(X - p.X, z - p.z); }
      track.push({ X: X, z: z, d: L });
    }
  }
  function at(d) {
    d = clamp(d, 0, L);
    var lo = 0, hi = track.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (track[m].d < d) lo = m; else hi = m; }
    var a = track[lo], b = track[hi], t = (d - a.d) / ((b.d - a.d) || 1);
    return { X: lerp(a.X, b.X, t), z: lerp(a.z, b.z, t) };
  }

  /* пастбище под дождём рисуется один раз в отдельный холст: акации-зонтики и трава */
  function buildOasis() {
    var s = f / OASIS_Z, oW = Math.ceil(16 * s + 120), oH = Math.ceil(12 * s + 30), base = oH - 12;
    var c = document.createElement("canvas"); c.width = oW * dpr; c.height = oH * dpr;
    var o = c.getContext("2d"); o.scale(dpr, dpr); o.lineCap = "round";
    function acacia(x, hgt, wid, seed) {
      var r = rnd(seed), top = base - hgt;
      o.strokeStyle = "rgb(128,118,96)"; o.lineWidth = 1;
      o.beginPath(); o.moveTo(x, base); o.quadraticCurveTo(x + (r() - .5) * 3, base - hgt * .5, x, top + 2);
      o.moveTo(x, base - hgt * .55); o.lineTo(x - wid * .3, top + 2); o.moveTo(x, base - hgt * .6); o.lineTo(x + wid * .32, top + 2); o.stroke();
      o.strokeStyle = "rgb(112,132,92)"; o.lineWidth = .9;   // плоская крона-зонтик
      o.beginPath(); o.moveTo(x - wid / 2, top + 2);
      for (var k = 1; k <= 6; k++) o.lineTo(x - wid / 2 + k * wid / 6, top + 2 - (k % 2 ? 2.2 + r() : .8 + r() * .6));
      o.lineTo(x + wid / 2, top + 2.5); o.quadraticCurveTo(x, top + 4.5, x - wid / 2, top + 2); o.stroke();
    }
    var cx = oW / 2;
    acacia(cx - 6, 8 * s, 11 * s, 11); acacia(cx + 18, 6 * s, 8 * s, 12); acacia(cx - 28, 5 * s, 7 * s, 13);
    o.strokeStyle = "rgb(118,140,96)"; o.lineWidth = .7;   // трава после дождя
    var rg = rnd(21);
    for (var g = 0; g < 46; g++) {
      var gx = cx - 46 + rg() * 92, gy = base + rg() * 4, gh = 1.5 + rg() * 2.5;
      o.beginPath(); o.moveTo(gx - 1, gy); o.lineTo(gx - 1.6, gy - gh); o.moveTo(gx, gy); o.lineTo(gx + .4, gy - gh * 1.2); o.moveTo(gx + 1, gy); o.lineTo(gx + 1.8, gy - gh * .9); o.stroke();
    }
    oasis = { c: c, w: oW, h: oH, base: base };
  }

  /* ---------- состояние анимации ---------- */
  var WALK = 80, PAUSE = 6, GAP1 = 4.4, GAP2 = 10;   // метры между пастухом и верблюдами: верблюд с верёвкой ≈ 5 м
  var clock = 0, cycle = 0, last = 0, revealAt = -1, visible = false, steps = [], lastStep = 0, hits = null;

  function frame(now) {
    if (!visible || document.hidden) { last = 0; return; }
    requestAnimationFrame(frame);
    if (last && now - last < 28) return;           // ~35 кадров в секунду хватает
    var dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
    clock += dt; cycle += dt;
    if (cycle > WALK + PAUSE) { cycle = 0; steps = []; lastStep = 0; }
    draw(now / 1000);
  }

  function draw(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var reveal = REDUCE ? 1 : revealAt < 0 ? 0 : clamp((clock - revealAt) / 2.6, 0, 1);

    /* параллакс: пока полоса выезжает снизу экрана, «камера» чуть смещается */
    var rect = root.getBoundingClientRect();
    camX = clamp((rect.top + H - innerHeight) / innerHeight, 0, 1) * 4;

    /* небо и земля */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(251,247,239,0)"); g.addColorStop(horizon / H, "rgba(251,247,239,1)"); g.addColorStop(1, "rgb(243,232,210)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    /* туча с дождём над пастбищем — туда и идёт караван */
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    var rp = proj(0, 0, OASIS_Z), cw = Math.max(80, Math.min(160, W * .13)), ccx = rp.x + W * .01, cby = horizon - H * .15;
    /* туча — цепочка округлых клубов над плоским низом */
    var cloud = new Path2D(), puffs = [[-.5, .2], [-.3, .3], [-.06, .4], [.2, .32], [.42, .22]];
    cloud.moveTo(ccx - cw / 2, cby);
    puffs.forEach(function (b, i) {
      var x0 = ccx + b[0] * cw, x1 = ccx + (i < 4 ? puffs[i + 1][0] : .5) * cw, ht = b[1] * cw * .55;
      cloud.bezierCurveTo(x0 - cw * .02, cby - ht, x1 + cw * .02, cby - ht, x1, cby - (i < 4 ? ht * .45 : 0));
    });
    cloud.quadraticCurveTo(ccx, cby + 3, ccx - cw / 2, cby); cloud.closePath();
    pencil(cloud, 5, .8, "rgb(140,150,164)", .65 * reveal, "rgb(176,186,198)");
    /* завеса дождя: лёгкая тень от тучи до горизонта и редкие косые штрихи */
    var rg = ctx.createLinearGradient(0, cby, 0, horizon);
    rg.addColorStop(0, "rgba(150,164,178,.16)"); rg.addColorStop(1, "rgba(150,164,178,.04)");
    ctx.globalAlpha = reveal; ctx.fillStyle = rg;
    ctx.beginPath(); ctx.moveTo(ccx - cw * .4, cby); ctx.lineTo(ccx + cw * .4, cby); ctx.lineTo(ccx + cw * .34 - 10, horizon); ctx.lineTo(ccx - cw * .46 - 10, horizon); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    var rain = new Path2D(), n = Math.round(cw / 11), fall = REDUCE ? 0 : time * 30, span = horizon - cby;
    for (var k = 0; k < n; k++) {
      var rx = ccx - cw * .38 + (k + .5) * cw * .76 / n + noise(k, 7) * 4;
      for (var j = 0; j < 3; j++) {           // по три капли-штриха на струю, падают сверху вниз
        var y = cby + 3 + ((fall + j * span / 3 + noise(k, 9) * span) % span + span) % span, len = 6;
        if (y + len > horizon) continue;
        var sl = 10 / span;                   // косой ветер
        rain.moveTo(rx - (y - cby) * sl, y); rain.lineTo(rx - (y + len - cby) * sl, y + len);
      }
    }
    pencil(rain, 6, .6, "rgb(130,146,164)", .55 * reveal);
    /* в сцене разведчика — далёкая гроза: изредка молния из тучи */
    if (SCENES[SCENE].storm && !REDUCE) {
      var per = 5.5, tf = time % per, flash = tf < .12 || (tf > .22 && tf < .3);
      if (flash) {
        var bolt = new Path2D(), bi = Math.floor(time / per), bx = ccx + noise(bi, 4) * cw * .5, by = cby + 2, segs = 5;
        bolt.moveTo(bx, by);
        for (var b = 1; b <= segs; b++) { bx += (b % 2 ? 1 : -1) * (4 + 5 * Math.abs(noise(bi * 7 + b, 5))) - 2; by = cby + 2 + (horizon - cby - 3) * b / segs; bolt.lineTo(bx, by); }
        pencil(bolt, 8, 1.3, "rgb(196,170,96)", .85 * reveal);
      }
    }

    /* где караван сейчас */
    var walking = cycle < WALK, dMan = walking ? (cycle / WALK) * (L - 2) + GAP2 : L + 50;
    var tMan = clamp(dMan / L, 0, 1);
    var caravanA = (walking ? clamp(cycle / 3, 0, 1) * (1 - clamp((tMan - .86) / .12, 0, 1)) : 0) * clamp((reveal - .5) * 2, 0, 1);

    /* пастбище под дождём (не мираж — не дрожит и не тает) */
    if (oasis) {
      var op = proj(0, 0, OASIS_Z);
      ctx.globalAlpha = .85 * reveal;
      ctx.drawImage(oasis.c, op.x - oasis.w / 2, op.y - oasis.base, oasis.w, oasis.h);
      ctx.globalAlpha = 1;
    }

    /* горизонт */
    var hz = new Path2D(); hz.moveTo(0, horizon + 1);
    for (var x = 0; x <= W; x += 12) hz.lineTo(x, horizon + 1 + noise(x, 3) * .8);
    pencil(hz, 9, .6, "rgb(170,160,140)", .5 * reveal);

    /* всё, что стоит на земле, рисуем от дальнего к ближнему */
    var items = [];
    RIDGES.forEach(function (z, k) { items.push({ z: z, f: function () { drawRidge(z, k, reveal); } }); });
    steps.forEach(function (s) { items.push({ z: s.z, f: function () { drawStep(s); } }); });
    hits = null;
    if (caravanA > 0) {
      var sc = SCENES[SCENE], phase = dMan, fig = [];
      sc.camels.slice().reverse().forEach(function (c, i, arr) {
        var gap = GAP1 + (arr.length - 1 - i) * (GAP2 - GAP1);
        fig.push({ k: "camel", w: at(dMan - gap), seed: 31 + i, ph: phase * 3.9 + (arr.length - 1 - i) * 1.3, load: c.load, bell: c.bell });
      });
      fig.push({ k: sc.lead, w: at(dMan), seed: 33, ph: phase * 5.2 });
      if (walking && dMan - lastStep > .8) {
        lastStep = dMan;
        fig.forEach(function (F, i) { steps.push({ X: F.w.X + (i % 2 ? .4 : -.3), z: F.w.z, t: clock }); });
        if (steps.length > 150) steps.splice(0, fig.length);
      }
      fig.forEach(function (F) {
        F.p = proj(F.w.X, 0, F.w.z);
        items.push({ z: F.w.z, f: function () { drawFigure(F, caravanA); } });
      });
      for (var ri = 0; ri + 1 < fig.length; ri++) (function (A, B) {
        items.push({ z: Math.min(A.w.z, B.w.z) - .05, f: function () { rope(A, [66, -44], B, B.k === "camel" ? [1, -27] : B.k === "woman" ? [-8, -23.5] : [-8, -29.6], caravanA); } });
      })(fig[ri], fig[ri + 1]);
      var pu = function (F) { return F.p.s * U; }, half = function (F) { return F.k === "camel" ? 35 : 12; }, lead = fig[fig.length - 1];
      hits = {
        x0: Math.min.apply(null, fig.map(function (F) { return F.p.x - half(F) * pu(F); })),
        x1: Math.max.apply(null, fig.map(function (F) { return F.p.x + half(F) * pu(F); })),
        y0: Math.min.apply(null, fig.map(function (F) { return F.p.y - (F.load === "aqal" ? 64 : 48) * pu(F); })),
        y1: Math.max.apply(null, fig.map(function (F) { return F.p.y; })) + 4,
        head: { x: lead.p.x, y: lead.p.y - 38 * pu(lead) }
      };
    }
    items.sort(function (a, b) { return b.z - a.z; }).forEach(function (it) { it.f(); });
  }

  function depthT(z) { return clamp((z - 8) / 70, 0, 1); }

  function drawRidge(z, k, reveal) {
    var pts = [], n = Math.ceil((W + 40) / 7), upto = Math.ceil(n * clamp(reveal * 1.25 - k * .02, 0, 1));
    for (var i = 0; i <= n; i++) {
      var x = -20 + i * 7, X = (x - vpX) * z / f + camX, p = proj(X, ridgeH(X, z, k), z);
      pts.push({ x: p.x, y: p.y + noise(i, k) * .7, crest: ridgeH(X, z, k) > Math.min(4.5, 1.1 + .05 * z) * .28 });
    }
    /* Гребень не должен подниматься выше ног каравана, идущего за этой дюной:
       ложбина считается в экранных координатах по всему пути (он неподвижен),
       с пологими склонами, чтобы линия не ломалась уступом. */
    var floor = new Array(n + 1).fill(-1e9);
    for (var j = 0; j < track.length; j += 2) {
      var tp = track[j];
      if (tp.z <= z + .3) continue;
      var q = proj(tp.X, 0, tp.z), half = 40 * U * f / tp.z + 4;
      var i0 = Math.max(0, Math.floor((q.x - half + 20) / 7)), i1 = Math.min(n, Math.ceil((q.x + half + 20) / 7));
      for (i = i0; i <= i1; i++) floor[i] = Math.max(floor[i], q.y + 1.5);
    }
    for (i = 1; i <= n; i++) floor[i] = Math.max(floor[i], floor[i - 1] - 2.5);
    for (i = n - 1; i >= 0; i--) floor[i] = Math.max(floor[i], floor[i + 1] - 2.5);
    for (i = 0; i <= n; i++) if (pts[i].y < floor[i]) pts[i].y = floor[i];
    var t = depthT(z), fillC = mix([251, 246, 236], [243, 232, 210], clamp((pts[0].y - horizon) / (H - horizon), 0, 1));
    var body = new Path2D(); body.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) body.lineTo(pts[i].x, pts[i].y);
    body.lineTo(W + 20, H + 2); body.lineTo(-20, H + 2); body.closePath();
    ctx.fillStyle = fillC; ctx.fill(body);
    if (!upto) return;
    var line = new Path2D(), on = false;
    for (i = 0; i < upto; i++) {
      if (pts[i].crest) { if (on) line.lineTo(pts[i].x, pts[i].y); else line.moveTo(pts[i].x, pts[i].y); on = true; }
      else on = false;
    }
    var col = mix([138, 115, 80], FAR, t), lw = lerp(1.25, .5, t), a = lerp(.85, .35, t);
    pencil(line, 50 + k, lw, col, a);
    /* штриховка подветренных склонов — только у ближних барханов */
    if (z < 40) {
      var hatch = new Path2D(), r = rnd(70 + k), len = 2 + 9 * (8 / z);
      for (i = 1; i < upto - 1; i += 2) {
        var slope = (pts[i + 1].y - pts[i].y) / 7;
        if (pts[i].crest && slope > .08 && r() < .8) { hatch.moveTo(pts[i].x, pts[i].y + 1.2); hatch.lineTo(pts[i].x - len * .55, pts[i].y + 1.2 + len); }
      }
      pencil(hatch, 90 + k, lw * .55, col, a * .5);
    }
  }

  function drawStep(s) {
    var age = clock - s.t, a = clamp(1 - age / 14, 0, 1) * .5;
    if (a <= 0) return;
    var p = proj(s.X, 0, s.z), w = Math.max(.6, p.s * .16);
    ctx.globalAlpha = a; ctx.strokeStyle = mix([138, 115, 80], FAR, depthT(s.z)); ctx.lineWidth = Math.max(.4, w * .5);
    ctx.beginPath(); ctx.moveTo(p.x - w, p.y + .5); ctx.lineTo(p.x + w, p.y + .5); ctx.stroke(); ctx.globalAlpha = 1;
  }

  function drawFigure(F, alpha) {
    var p = F.p, ppu = p.s * U, t = depthT(F.w.z);
    if (ppu < .05) return;
    var col = mix(INK, FAR, t), a = alpha * lerp(.9, .45, t), lw = lerp(1.3, .55, t) / ppu, fill = mix(SAND, FAR, t);
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.scale(ppu, ppu);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    var sw = Math.sin(F.ph);
    if (F.k === "camel") {
      ctx.translate(-33, Math.abs(Math.cos(F.ph)) * -.6);
      [[40, -20, 1, P.legF, 1], [11, -20, 1, P.legH, 1], [37, -20, -1, P.legF, .7], [8, -20, -1, P.legH, .7]].forEach(function (L2) {
        ctx.save(); ctx.translate(L2[0], L2[1]); ctx.rotate(sw * .2 * L2[2]); pencil(L2[3], F.seed + L2[0], lw, col, a * L2[4]); ctx.restore();
      });
      pencil(P.camel, F.seed, lw, col, a, fill);
      pencil(P.camelX, F.seed + 5, lw * .75, col, a * .8);
      if (F.load === "aqal") pencil(P.aqal, F.seed + 7, lw * .85, col, a, fill);
      if (F.load === "water") { pencil(P.mats, F.seed + 7, lw * .85, col, a, fill); pencil(P.vessels, F.seed + 8, lw * .8, col, a, fill); }
      if (F.bell) { ctx.save(); ctx.translate(49, -24); ctx.rotate(Math.sin(F.ph * .5) * .3); pencil(P.koor, F.seed + 9, lw * .8, col, a * .9, fill); ctx.restore(); }
    } else {
      [[-1, -7, 1, 1], [1.5, -7, -1, .7]].forEach(function (L2) {
        ctx.save(); ctx.translate(L2[0], L2[1]); ctx.rotate(sw * .3 * L2[2]); pencil(P.manLeg, F.seed + L2[0], lw, col, a * L2[3]); ctx.restore();
      });
      ctx.translate(0, Math.abs(Math.cos(F.ph)) * -.7);
      if (F.k === "woman") {
        pencil(P.womanDress, F.seed + 1, lw * .9, col, a, fill);
        pencil(P.womanArm, F.seed + 2, lw, col, a);
        pencil(P.manHead, F.seed + 3, lw, col, a);
        pencil(P.womanScarf, F.seed + 4, lw * .85, col, a);
      } else {
        pencil(P.macawiis, F.seed + 1, lw * .9, col, a, fill);
        pencil(P.manBody, F.seed + 2, lw, col, a);
        pencil(P.manHead, F.seed + 3, lw, col, a);
      }
    }
    ctx.restore();
  }

  function rope(A, ap, B, bp, alpha) {
    function pt(F, lp) {
      var ppu = F.p.s * U, dx = F.k === "camel" ? -33 : 0;
      return { x: F.p.x + (lp[0] + dx) * ppu, y: F.p.y + lp[1] * ppu };
    }
    var a = pt(A, ap), b = pt(B, bp), t = depthT((A.w.z + B.w.z) / 2), path = new Path2D();
    path.moveTo(a.x, a.y); path.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 3 * A.p.s * U * 20 / 20, b.x, b.y);
    pencil(path, 77, lerp(.7, .35, t), mix(INK, FAR, t), alpha * lerp(.6, .3, t));
  }

  /* ---------- пословица по нажатию на караван ---------- */
  var pIdx = 0, hideT = 0;
  if (SCENES[SCENE].storm) PROVERBS.forEach(function (p, i) { if (/\bsahan\b/.test(p[0])) pIdx = i; });
  function hideBubble() { clearTimeout(hideT); bubble.classList.remove("on"); }
  function onCaravan(e) {
    if (!hits) return false;
    var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    return x > hits.x0 - 6 && x < hits.x1 + 6 && y > hits.y0 - 6 && y < hits.y1 + 6;
  }
  cv.addEventListener("mousemove", function (e) { cv.style.cursor = onCaravan(e) ? "pointer" : ""; });
  cv.addEventListener("click", function (e) {
    if (!onCaravan(e) || !PROVERBS.length) return;
    e.stopPropagation();               // клик по каравану — новая пословица; любой другой клик её прячет
    var pr = PROVERBS[pIdx++ % PROVERBS.length];
    bubble.innerHTML = "<i></i><span></span>";
    bubble.querySelector("i").textContent = pr[0]; bubble.querySelector("span").textContent = pr[1] || "";
    var bw = Math.min(300, W - 16);
    bubble.style.left = clamp(hits.head.x - bw / 2, 8, W - bw - 8) + "px";
    bubble.style.width = bw + "px";
    bubble.style.bottom = (H - hits.y0 + 8) + "px";
    bubble.classList.add("on");
    clearTimeout(hideT); hideT = setTimeout(hideBubble, 6000);
  });
  document.addEventListener("click", function () { if (bubble.classList.contains("on")) hideBubble(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hideBubble(); });

  /* ---------- запуск ---------- */
  function start() {
    if (REDUCE) { cycle = WALK * .42; clock = 100; revealAt = 0; draw(0); return; }
    if (!visible) return;
    if (revealAt < 0) revealAt = clock;
    requestAnimationFrame(frame);
  }
  new IntersectionObserver(function (es) {
    var was = visible; visible = es[0].isIntersecting;
    if (!visible) hideBubble();
    if (visible && !was) start();
  }).observe(root);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
  var ro = new ResizeObserver(function () { resize(); if (REDUCE || !visible) draw(0); });
  ro.observe(root);
  resize();
  if (REDUCE) start();

})();
