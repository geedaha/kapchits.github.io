/* Караван внизу страницы (20.10.2026; дождь вместо солнца — 10.12.2026).
 * Пустыня в перспективе: пастух ведёт двух верблюдов по ложбине между барханами
 * туда, где у горизонта идёт дождь. Сомалийский кочевник — roob raac, «идущий за
 * дождём»: стада кочуют не к солнцу и не к миражу, а к пастбищу, где прошли дожди
 * gu' и dayr. Под тучей — акации и свежая трава.
 * Сцены (10.12.2026), при каждой загрузке одна наугад; для проверки — ?caravan=<имя>:
 *   graze   — выпас: юноша ведёт двух верблюдов с деревянными колоколами koor;
 *   migrate — откочёвка: женщина ведёт верблюдов, на первом разобранная хижина aqal
 *             (дуги жердей и циновки), на втором циновки и плетёные сосуды для воды;
 *   sahan   — разведчик один идёт к далёкой грозе искать, где прошёл дождь;
 *   well    — водопой в сухой сезон: двое мужчин тянут из колодца ёмкость на верёвке
 *             и с песней выливают воду в деревянное корыто на кольях, верблюд пьёт,
 *             второй ждёт очереди (A. A. Elmi, ODI 1989);
 *   fire    — вечер у огня: у хижины aqal старший рассказывает сказку двум детям,
 *             рядом лежит верблюд, над пустыней месяц и звёзды;
 *   camp    — вечер в стане: у хижины женщина с сосудом для молока, юноша гонит
 *             верблюдицу с верблюжонком к ограде из колючих веток (xero), за оградой
 *             лежит верблюд, из хижины тянется дымок;
 *   goats   — ребёнок с палкой пасёт коз (мелкий скот пасут женщины, дети и старики),
 *             козы щиплют траву и поднимают головы;
 *   rest    — полуденный отдых: в тени акации пастух спит на плетёной циновке с
 *             узором, голова на деревянном подголовнике barkin; рядом плетёный сосуд
 *             для молока, палка прислонена к стволу.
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
    camelDrink: new Path2D("M0,-30 C6,-40 14,-48 22,-48 C30,-48 34,-40 38,-34 C42,-31 47,-30 51,-27 C55,-24 58,-21 61,-19 L64,-16 C65,-14 63,-13 61,-14 C57,-15 53,-17 49,-18 C46,-19 44,-20 42,-20 C34,-18 18,-18 8,-20 C3,-22 1,-25 0,-30 Z"),
    camelRest: new Path2D("M84,-12 C88,-22 98,-26 106,-26 C114,-26 118,-20 122,-16 C126,-14 130,-18 134,-24 C136,-28 139,-30 143,-30 L148,-28 C149,-26 147,-25 145,-25 C142,-24 140,-20 137,-15 C134,-10 130,-6 124,-4 L114,-2 C104,-1 92,-1 86,-3 C84,-6 83,-9 84,-12 Z M98,-23 C102,-25 108,-25 112,-22"),
    /* хижина aqal: купол из жердей под циновками и тёмный вход */
    hut: new Path2D("M-86,0 C-86,-38 -26,-38 -26,0 M-80,-14 C-70,-22 -42,-22 -32,-14 M-84,-6 C-72,-12 -40,-12 -28,-6 M-66,-29 C-58,-31.5 -54,-31.5 -46,-29"),
    hutDoor: new Path2D("M-50,0 L-50,-12 C-50,-16 -40,-16 -40,-12 L-40,0 Z"),
    /* коза: туловище с поднятым хвостиком, ноги, голова на шее (шея крепится в точке 19,-11) */
    goat: new Path2D("M1,-12 C1,-15.5 4,-16.5 8,-16 C11,-15.5 14,-16.5 17,-16 C20,-15.5 21.5,-13.5 21,-11 C20.5,-8.5 18,-7.5 15,-8 C12,-7 8,-7 5,-7.5 C2.5,-8 1,-9.5 1,-12 Z M1.5,-14.5 L-1,-18"),
    goatLegs: new Path2D("M16,-8 L16.5,-4 L16,0 M18.5,-8.5 L19,-4 L18.5,0 M3,-8 L1.5,-4 L2.5,0 M5.5,-7.5 L4.5,-4 L5.5,0"),
    goatHead: new Path2D("M-2,1.5 L1.5,-6 M2.5,1 L4.5,-2.8 M1.5,-6 C4,-7.5 6,-6.5 9.5,-4 C10.5,-3 9.8,-1.8 8.5,-2 L4.5,-2.5 C3,-2.8 2,-4 1.5,-6 Z M2.5,-5 L-0.5,-2.5 M2,-6.5 C1.5,-9.5 -0.5,-11 -2.5,-10.5 M8.5,-2 L8,0.3"),
    /* сосуд для молока: плетёный, с крышкой */
    milkPot: new Path2D("M6.5,-24 L9.5,-24 L10,-21.5 C12,-19.5 12,-12.5 10.5,-11 L5.5,-11 C4,-12.5 4,-19.5 6,-21.5 Z M6.5,-24 L8,-25.5 L9.5,-24 M4.6,-16 L11.4,-16"),
    vessels: new Path2D("M24,-47 L24,-37 M22.5,-37 L25.5,-37 L25.5,-34 C30,-32 31,-24 29,-17 C27.5,-13 20.5,-13 19,-17 C17,-24 18,-32 22.5,-34 Z M19.5,-24 C22.5,-22.5 25.5,-22.5 28.5,-24")
  };
  var SCENES = {
    graze:   { lead: "man",   camels: [{ bell: 1 }, { bell: 1 }] },
    migrate: { lead: "woman", camels: [{ load: "aqal", bell: 1 }, { load: "water", bell: 1 }] },
    sahan:   { lead: "man",   camels: [], storm: true },
    well:    { still: "well", sky: "clear" },
    fire:    { still: "fire", sky: "night" },
    camp:    { still: "camp", sky: "dusk" },
    goats:   { still: "goats" },
    rest:    { still: "rest", sky: "clear" }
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
    buildTrack(); buildOasis(); placeStill();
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

    ctx.lineCap = "round"; ctx.lineJoin = "round";
    var SC = SCENES[SCENE];
    if (SC.sky === "night") drawNight(time, reveal);
    if (SC.sky === "dusk") drawDusk(reveal);
    /* туча с дождём над пастбищем — туда и идёт караван */
    if (!SC.sky) {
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
    }

    /* где караван сейчас */
    var walking = cycle < WALK, dMan = walking ? (cycle / WALK) * (L - 2) + GAP2 : L + 50;
    var tMan = clamp(dMan / L, 0, 1);
    var caravanA = (walking ? clamp(cycle / 3, 0, 1) * (1 - clamp((tMan - .86) / .12, 0, 1)) : 0) * clamp((reveal - .5) * 2, 0, 1);
    if (SC.still) caravanA = 0;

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
    if (SC.still && STILL) {
      var sa = clamp((reveal - .5) * 2, 0, 1), sp = proj(STILL.X, 0, STILL.z), su = sp.s * U * STILL.k, ext = STILL_EXT[SC.still];
      STILL.p = sp;
      items.push({ z: STILL.z, f: function () { DRAW_STILL[SC.still](sp, su, time, sa); } });
      hits = { x0: sp.x + ext[0] * su, x1: sp.x + ext[1] * su, y0: sp.y + ext[2] * su, y1: sp.y + 4,
               head: { x: sp.x + ext[3] * su, y: sp.y + ext[2] * su } };
    }
    items.sort(function (a, b) { return b.z - a.z; }).forEach(function (it) { it.f(); });
  }

  /* ---------- неподвижные сцены: водопой и вечер у огня ---------- */
  /* место сцены в мире: на ложбине пути, ближе к зрителю; ext — рамка в единицах фигур
     [левый край, правый край, верх, x пузыря с пословицей] */
  var STILL = null, STILL_EXT = { well: [-64, 188, -52, -40], fire: [-86, 150, -40, 2], camp: [-96, 262, -50, 60], goats: [-40, 136, -30, 40], rest: [-24, 96, -47, 20] },
      STILL_ZS = { camp: 12.5, goats: 9, rest: 9 }, STILL_SC = { goats: 1.6, rest: 2.6 },
      DRAW_STILL = { well: drawWell, fire: drawFire, camp: drawCamp, goats: drawGoats, rest: drawRest };
  function placeStill() {
    var sc = SCENES[SCENE]; if (!sc.still) { STILL = null; return; }
    var e = STILL_EXT[sc.still], mid = (e[0] + e[1]) / 2, sx = W * (W < 600 ? .5 : .42), z = STILL_ZS[sc.still] || 12, k = STILL_SC[sc.still] || 1;
    STILL = { z: z, k: k, X: (sx - vpX) * z / f - mid * U * k };
  }

  function ink(z) { var t = depthT(z); return { col: mix(INK, FAR, t), fill: mix(SAND, FAR, t) }; }

  /* человек: стоя или сидя; dir — куда смотрит; hands — точки кистей в единицах */
  function person(o, seed, lw, col, fill, a) {
    var s = o.s || 1, x = o.x, d = o.dir || 1, sit = o.sit;
    var hip = { x: x, y: (sit ? -6 : -17) * s }, sh = { x: x + (o.lean || 0) * d, y: (sit ? -19 : -30) * s },
        hd = { x: sh.x + (o.lean || 0) * .15 * d + (o.nod || 0), y: sh.y - 4.5 * s };
    var b = new Path2D();
    if (sit) {
      b.moveTo(hip.x, hip.y); b.lineTo(x + 7 * s * d, -8 * s); b.lineTo(x + 10 * s * d, -1);
      b.moveTo(hip.x, hip.y); b.lineTo(x + 5 * s * d, -2.5 * s); b.lineTo(x + 9 * s * d, -1);
      var cl = new Path2D("M" + (x - 3.5 * s * d) + ",-1 L" + (x + 9 * s * d) + ",-1 L" + (x + 7 * s * d) + "," + (-8.5 * s) + " L" + (x - 2.5 * s * d) + "," + (-10 * s) + " Z");
      pencil(cl, seed + 1, lw * .9, col, a, fill);
    } else {
      b.moveTo(hip.x, hip.y); b.lineTo(x - 3 * s, 0); b.lineTo(x - 1, 0);
      b.moveTo(hip.x, hip.y); b.lineTo(x + 3 * s, 0); b.lineTo(x + 5, 0);
      var sk = new Path2D("M" + (x - 3 * s) + "," + (-18 * s) + " L" + (x + 3.5 * s) + "," + (-18 * s) + " L" + (x + 4.5 * s) + "," + (-7 * s) + " L" + (x - 4 * s) + "," + (-7 * s) + " Z");
      pencil(sk, seed + 1, lw * .9, col, a, fill);
    }
    b.moveTo(hip.x, hip.y); b.lineTo(sh.x, sh.y);
    (o.hands || []).forEach(function (h) { b.moveTo(sh.x, sh.y + 1); b.lineTo((sh.x + h[0]) / 2, (sh.y + h[1]) / 2 + 2 * s); b.lineTo(h[0], h[1]); });
    pencil(b, seed + 2, lw, col, a);
    var hp = new Path2D(); hp.arc(hd.x, hd.y, 3 * s, 0, 7);
    pencil(hp, seed + 3, lw, col, a);
  }

  function group(p, u, z, fn) {
    var k = ink(z), lw = lerp(1.3, .55, depthT(z)) / u;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(u, u); ctx.lineCap = "round"; ctx.lineJoin = "round";
    fn(lw, k.col, k.fill); ctx.restore();
  }

  function camelAt(ox, mirror, path, lw, col, fill, a, seed, bellPh) {
    ctx.save(); ctx.translate(ox, 0); if (mirror) ctx.scale(-1, 1);
    [[40, -20, P.legF, 1], [11, -20, P.legH, 1], [37, -20, P.legF, .7], [8, -20, P.legH, .7]].forEach(function (L2) {
      ctx.save(); ctx.translate(L2[0], L2[1]); pencil(L2[2], seed + L2[0], lw, col, a * L2[3]); ctx.restore();
    });
    pencil(path, seed, lw, col, a, fill);
    pencil(P.camelX, seed + 5, lw * .75, col, a * .8);
    if (bellPh !== undefined) { ctx.save(); ctx.translate(path === P.camelDrink ? 50 : 49, path === P.camelDrink ? -21 : -24); ctx.rotate(Math.sin(bellPh) * .25); pencil(P.koor, seed + 9, lw * .8, col, a * .9, fill); ctx.restore(); }
    ctx.restore();
  }

  /* Водопой (Elmi, ODI 1989: ёмкость на верёвке тянут двое, по очереди; вода — в деревянное
     корыто на кольях высотой около метра; верблюдов поят по одному стаду, с песнями) */
  function drawWell(p, u, time, a) {
    if (a <= 0) return;
    var T = REDUCE ? 0 : time;
    group(p, u, STILL.z, function (lw, col, fill) {
      /* второй верблюд ждёт очереди, первый пьёт из корыта */
      camelAt(186, true, P.camel, lw, col, fill, a * .75, 41, T * 1.1);
      camelAt(114, true, P.camelDrink, lw, col, fill, a, 42, T * 1.7 + 1);
      /* корыто на скрещённых кольях */
      pencil(new Path2D("M22,-21 L54,-21 L51,-14 L25,-14 Z M26,-14 L30,0 M30,-14 L26,0 M46,-14 L50,0 M50,-14 L46,0"), 43, lw, col, a, fill);
      var wl = new Path2D(); wl.moveTo(24, -19.5); for (var x = 24; x <= 52; x += 2) wl.lineTo(x, -19.5 + Math.sin(T * 3 + x) * .35);
      pencil(wl, 44, lw * .6, "rgb(120,140,160)", a * .7);
      /* колодец: невысокий сруб */
      pencil(new Path2D("M-1,-3 L-1,0 M17,-3 L17,0 M-1,0 C-1,2 17,2 17,0 M-1,-3 C-1,-5.5 17,-5.5 17,-3 C17,-0.6 -1,-0.6 -1,-3 Z"), 45, lw, col, a, fill);
      /* ёмкость на верёвке: поднимается из колодца, её выливают в корыто, снова опускают */
      var per = 6, u2 = REDUCE ? .8 : (T % per) / per, hy = -26 + 5 * Math.sin(T * 3.2), hy2 = -26 - 5 * Math.sin(T * 3.2);
      var bx = 8, by = -3, tip = 0, show = u2 > .45;
      if (u2 > .45 && u2 <= .7) { var q = (u2 - .45) / .25; bx = lerp(8, 12, q); by = lerp(-3, -27, q); }
      else if (u2 > .7) { var q2 = clamp((u2 - .7) / .08, 0, 1); bx = lerp(12, 22, q2); by = lerp(-27, -25, q2); tip = q2 * 1.2; }
      var ropeEnd = show ? { x: bx, y: by - 4 } : { x: 8, y: -3 };
      var rope = new Path2D(); rope.moveTo(ropeEnd.x, ropeEnd.y); rope.lineTo(3, hy); rope.quadraticCurveTo(-14, -22, -37, -25);
      rope.quadraticCurveTo(-46, -12, -54, -1); rope.moveTo(-60, -1); rope.bezierCurveTo(-62, -3, -52, -3, -52, -1); rope.bezierCurveTo(-52, 0, -60, 0, -58, -2);
      pencil(rope, 46, lw * .6, col, a * .8);
      if (show) {
        ctx.save(); ctx.translate(bx, by); ctx.rotate(tip);
        pencil(new Path2D("M-2.5,-4 L2.5,-4 L2,1 L-2,1 Z M-2.5,-4 L0,-6 L2.5,-4"), 47, lw * .8, col, a, fill); ctx.restore();
        if (u2 > .76 && u2 < .95) {   // струя воды в корыто
          var wa = new Path2D(); for (var j = 0; j < 4; j++) { var yy = -25 + ((T * 30 + j * 2) % 6); wa.moveTo(24 + j * .6, yy); wa.lineTo(24.4 + j * .6, yy + 1.5); }
          pencil(wa, 48, lw * .6, "rgb(120,140,160)", a);
        }
      }
      /* двое мужчин тянут верёвку, перебирая руками; песня водопоя */
      person({ x: -6, lean: 3, hands: [[3, hy], [2, hy2]] }, 51, lw, col, fill, a);
      person({ x: -42, lean: -3, dir: 1, hands: [[-37, -25], [-35, -26]] }, 52, lw, col, fill, a);
      if (!REDUCE) for (var n = 0; n < 2; n++) {
        var nt = (T * .5 + n * .5) % 1, ny = -40 - nt * 14, nx = -30 + n * 22 + Math.sin(T * 2 + n) * 1.5;
        var note = new Path2D(), na = a * Math.sin(nt * Math.PI) * .8;
        note.ellipse(nx - 1.4, ny, 1.5, 1, -.4, 0, 7);
        ctx.globalAlpha = na; ctx.fillStyle = col; ctx.fill(note); ctx.globalAlpha = 1;
        note.moveTo(nx, ny); note.lineTo(nx, ny - 6); note.quadraticCurveTo(nx + 1, ny - 4, nx + 3, ny - 3.5);
        pencil(note, 53 + n, lw * .7, col, na);
      }
    });
  }

  /* Вечер у огня: старший рассказывает сказку детям у хижины aqal */
  function drawFire(p, u, time, a) {
    if (a <= 0) return;
    var T = REDUCE ? 0 : time;
    group(p, u, STILL.z, function (lw, col, fill) {
      /* хижина aqal: купол из жердей под циновками, тёмный вход */
      pencil(P.hut, 61, lw, col, a, fill);
      ctx.globalAlpha = a * .35; ctx.fillStyle = col; ctx.fill(P.hutDoor); ctx.globalAlpha = 1;
      /* верблюд лежит, подогнув ноги */
      pencil(P.camelRest, 62, lw, col, a * .85, fill);
      pencil(new Path2D("M92,-2 L96,0 L106,0 M118,-3 L122,0 L132,0"), 63, lw * .8, col, a * .8);
      /* огонь: свечение, камни, языки пламени, искры */
      var fx = 22, fl = REDUCE ? 1 : .85 + .15 * Math.sin(T * 7) + .08 * Math.sin(T * 13);
      var gl = ctx.createRadialGradient(fx, -6, 1, fx, -6, 42 * fl);
      gl.addColorStop(0, "rgba(232,170,90," + (.32 * a) + ")"); gl.addColorStop(1, "rgba(232,170,90,0)");
      ctx.fillStyle = gl; ctx.fillRect(fx - 46, -50, 92, 52);
      pencil(new Path2D("M15,0 L29,-3 M15,-3 L29,0 M13,0 a2,1.4 0 1 1 0.01,0.1 M30,0 a2,1.4 0 1 1 0.01,0.1"), 64, lw, col, a, fill);
      [[-3, 9, 0], [0, 13, 2.1], [3, 8, 4.2]].forEach(function (t, i) {
        var h = t[1] * (REDUCE ? 1 : .8 + .3 * Math.sin(T * (8 + i) + t[2])), x = fx + t[0];
        var fp = new Path2D("M" + (x - 2.5) + ",-2 Q" + (x - 3.5) + "," + (-2 - h * .55) + " " + (x + Math.sin(T * 5 + i) * 1.2) + "," + (-2 - h) + " Q" + (x + 3.5) + "," + (-2 - h * .55) + " " + (x + 2.5) + ",-2 Z");
        pencil(fp, 65 + i, lw * .8, "rgb(196,120,52)", a * .9, "rgb(236,170,80)");
      });
      if (!REDUCE) for (var k = 0; k < 4; k++) {
        var st = (T * .6 + k * .25) % 1, sp = new Path2D(), sx = fx + Math.sin(k * 2.3 + T) * 4, sy = -16 - st * 22;
        sp.moveTo(sx, sy); sp.lineTo(sx + .4, sy - 1);
        pencil(sp, 69 + k, lw * .7, "rgb(206,130,60)", a * (1 - st));
      }
      /* старший рассказывает: рука двигается, голова чуть кивает */
      var g1 = REDUCE ? 0 : Math.sin(T * 1.6), g2 = REDUCE ? 0 : Math.sin(T * .9);
      person({ x: -2, sit: 1, lean: 1, dir: 1, nod: g2 * .4, hands: [[9, -15 + g1 * 4], [6, -9]] }, 71, lw, col, fill, a);
      /* двое детей слушают по другую сторону огня */
      person({ x: 44, sit: 1, s: .72, dir: -1, lean: .5, hands: [[38, -7], [37, -8]] }, 72, lw, col, fill, a);
      person({ x: 56, sit: 1, s: .66, dir: -1, lean: .8, nod: REDUCE ? 0 : Math.sin(T * .7 + 1) * .3, hands: [[51, -6.5]] }, 73, lw, col, fill, a * .9);
    });
  }

  /* идущий человек лицом влево: ноги шагают, палка на плечах, как у пастухов каравана */
  function walkerAt(x, y, ph, lw, col, fill, a, seed) {
    var sw = Math.sin(ph);
    ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1);
    [[-1, -7, 1, 1], [1.5, -7, -1, .7]].forEach(function (L2) {
      ctx.save(); ctx.translate(L2[0], L2[1]); ctx.rotate(sw * .3 * L2[2]); pencil(P.manLeg, seed + L2[0], lw, col, a * L2[3]); ctx.restore();
    });
    ctx.translate(0, Math.abs(Math.cos(ph)) * -.7);
    pencil(P.macawiis, seed + 1, lw * .9, col, a, fill);
    pencil(P.manBody, seed + 2, lw, col, a);
    pencil(P.manHead, seed + 3, lw, col, a);
    ctx.restore();
  }

  /* идущий верблюд лицом влево; s — размер (верблюжонок меньше) */
  function walkCamelAt(ox, y, s, ph, lw, col, fill, a, seed, bell) {
    var sw = Math.sin(ph), l = lw / s;
    ctx.save(); ctx.translate(ox, y - Math.abs(Math.cos(ph)) * .6 * s); ctx.scale(-s, s);
    [[40, -20, 1, P.legF, 1], [11, -20, 1, P.legH, 1], [37, -20, -1, P.legF, .7], [8, -20, -1, P.legH, .7]].forEach(function (L2) {
      ctx.save(); ctx.translate(L2[0], L2[1]); ctx.rotate(sw * .2 * L2[2]); pencil(L2[3], seed + L2[0], l, col, a * L2[4]); ctx.restore();
    });
    pencil(P.camel, seed, l, col, a, fill);
    pencil(P.camelX, seed + 5, l * .75, col, a * .8);
    if (bell) { ctx.save(); ctx.translate(49, -24); ctx.rotate(Math.sin(ph * .5) * .3); pencil(P.koor, seed + 9, l * .8, col, a * .9, fill); ctx.restore(); }
    ctx.restore();
  }

  /* ограда xero из срубленных колючих кустов: ветки веером, с шипами, переплетены */
  function thorns(x0, x1, seed) {
    var r = rnd(seed), b = new Path2D(), x;
    for (x = x0 + 3; x < x1 - 3; x += 6 + r() * 4) {
      var h = 14 + r() * 9;
      for (var k = 0; k < 3; k++) {
        var ang = -.95 + k * .95 + (r() - .5) * .5, len = h * (.7 + r() * .4),
            ex = x + Math.sin(ang) * len, ey = -Math.cos(ang) * len, mx = x + Math.sin(ang) * len * .55, my = ey * .55;
        b.moveTo(x, 0); b.quadraticCurveTo(x + Math.sin(ang) * len * .2, ey * .6, ex, ey);
        b.moveTo(mx, my); b.lineTo(mx + (k - 1 || (r() < .5 ? -1 : 1)) * (2 + r() * 2), my - 1.5 - r() * 2);
      }
    }
    for (var row = 0; row < 2; row++) {
      var ry = -5 - row * 7;
      b.moveTo(x0, ry);
      for (x = x0; x < x1; x += 6) b.quadraticCurveTo(x + 3, ry - 3 * r(), x + 6, ry + r() * 2 - 1);
    }
    return b;
  }

  /* Вечер в стане: женщина у хижины с сосудом для молока, юноша гонит верблюдицу
     с верблюжонком к ограде xero, за оградой лежит верблюд, над хижиной дымок */
  function drawCamp(p, u, time, a) {
    if (a <= 0) return;
    var T = REDUCE ? 0 : time;
    group(p, u, STILL.z, function (lw, col, fill) {
      ctx.save(); ctx.translate(-10, 0);
      pencil(P.hut, 61, lw, col, a, fill);
      ctx.globalAlpha = a * .35; ctx.fillStyle = col; ctx.fill(P.hutDoor); ctx.globalAlpha = 1;
      var sm = new Path2D();
      for (var k = 0; k < 2; k++) {
        sm.moveTo(-56 + k * 3, -30);
        for (var yy = -32; yy >= -60 + k * 12; yy -= 2) sm.lineTo(-56 + k * 3 + Math.sin(yy * .25 + T * 1.3 + k) * 1.6 - (yy + 30) * .25, yy);
      }
      pencil(sm, 101, lw * .6, "rgb(150,150,160)", a * .35);
      ctx.restore();
      /* женщина у входа держит сосуд с молоком */
      ctx.save(); ctx.translate(-26, 0);
      pencil(new Path2D("M-1,-7 L-1.5,0 l2,0 M1.5,-7 L2,0 l2,0"), 102, lw, col, a);
      pencil(P.womanDress, 103, lw * .9, col, a, fill);
      pencil(P.manHead, 104, lw, col, a);
      pencil(P.womanScarf, 105, lw * .85, col, a);
      pencil(new Path2D("M2,-28.5 C4,-26 5.5,-23.5 7,-21.5"), 106, lw, col, a);
      pencil(P.milkPot, 107, lw * .8, col, a, fill);
      ctx.restore();
      /* ограда: дальняя сторона бледнее и выше, за ней лежит верблюд; в ближней — проход */
      ctx.save(); ctx.translate(0, -6); pencil(thorns(-8, 172, 109), 109, lw * .5, col, a * .4); ctx.restore();
      ctx.save(); ctx.translate(-66, -5); pencil(P.camelRest, 108, lw, col, a * .6, fill); ctx.restore();
      pencil(thorns(-14, 102, 110), 110, lw * .6, col, a * .8);
      pencil(thorns(124, 176, 111), 111, lw * .6, col, a * .8);
      /* юноша с палкой гонит верблюдицу с верблюжонком к проходу; потом всё сначала */
      var per = 24, q = REDUCE ? .45 : (T % per) / per, ox = lerp(208, 176, q), ph = (208 - ox) * .6;
      var da = a * clamp(q / .08, 0, 1) * clamp((1 - q) / .1, 0, 1);
      walkCamelAt(ox + 32, 3, .55, ph * 1.3 + 1, lw, col, fill, da, 113);
      walkCamelAt(ox, 2, 1, ph, lw, col, fill, da, 112, 1);
      walkerAt(ox + 44, 3, ph * 1.3 + 2, lw, col, fill, da, 114);
    });
  }

  /* Ребёнок пасёт коз: козы щиплют траву и время от времени поднимают головы */
  function drawGoats(p, u, time, a) {
    if (a <= 0) return;
    var T = REDUCE ? 0 : time;
    group(p, u, STILL.z, function (lw, col, fill) {
      var tf = new Path2D(), r = rnd(121);
      for (var x = -12; x < 138; x += 5 + r() * 5) {
        var gy = r() * 2;
        tf.moveTo(x - 1, gy); tf.lineTo(x - 1.8, gy - 2 - r() * 1.5); tf.moveTo(x, gy); tf.lineTo(x + .3, gy - 2.5 - r() * 1.5); tf.moveTo(x + 1, gy); tf.lineTo(x + 2, gy - 2 - r());
      }
      pencil(tf, 122, lw * .55, "rgb(118,140,96)", a * .8);
      /* [x, смотрит влево, размер, сдвиг ритма] — меньшая коза — козлёнок */
      [[0, 0, 1, 0], [30, 0, .95, 2.1], [66, 1, 1.05, 4.3], [90, 0, .7, 1.2], [112, 0, 1, 3.3]].forEach(function (g, i) {
        var per = 6 + i * 1.3, t = (T + g[3] * 3) % per;
        var up = clamp((t - per * .62) / .6, 0, 1) * clamp((per - t) / .6, 0, 1);
        var ang = REDUCE ? (i % 2 ? 1.5 : -.1) : lerp(1.5 + .08 * Math.sin(T * 7 + i), -.1, up);
        ctx.save(); ctx.translate(g[1] ? g[0] + 21 * g[2] : g[0], 0); ctx.scale(g[1] ? -g[2] : g[2], g[2]);
        var l = lw / g[2];
        pencil(P.goatLegs, 130 + i, l, col, a);
        pencil(P.goat, 135 + i, l, col, a, fill);
        ctx.save(); ctx.translate(18.5, -12); ctx.rotate(ang); pencil(P.goatHead, 140 + i, l * .9, col, a, fill); ctx.restore();
        ctx.restore();
      });
      /* ребёнок опирается на палку и смотрит за козами */
      pencil(new Path2D("M-21,0 L-18.5,-27"), 145, lw * .8, col, a);
      person({ x: -26, s: .7, dir: 1, nod: REDUCE ? 0 : Math.sin(T * .8) * .3, hands: [[-19.7, -14], [-19.4, -17]] }, 146, lw, col, fill, a);
    });
  }

  /* Полуденный отдых. Barkin — деревянный подголовник кочевника: плоское основание,
     ножка и выгнутая опора под голову; с ним спят, не сминая причёску, и носят его с собой.
     Циновка — плетёная, с полосами, зигзагом и ромбами, как у циновок хижины aqal. */
  var WEAVE = { straw: "rgb(214,190,138)", red: "rgb(166,76,52)", dark: "rgb(98,68,44)" };
  function drawRest(p, u, time, a) {
    if (a <= 0) return;
    var T = REDUCE ? 0 : time;
    group(p, u, STILL.z, function (lw, col, fill) {
      /* тень от кроны на песке */
      ctx.globalAlpha = a * .13; ctx.fillStyle = "rgb(120,96,64)";
      ctx.beginPath(); ctx.ellipse(38, .6, 50, 3, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      /* акация: ствол, развилка, плоская крона-зонтик, чуть колышется */
      var sw = REDUCE ? 0 : Math.sin(T * .6) * .6;
      ctx.save(); ctx.scale(1, .84);
      pencil(new Path2D("M66,0 C65,-10 63.5,-20 66,-30 M66,-30 C61,-37 52,-43 38,-48 M66,-30 C70,-38 77,-44 84,-48 M65.5,-24 C61,-33 56,-40 50,-47 M66,-30 C66,-38 66,-43 65,-49 M68,-12 l2.5,-1.5 M64.5,-19 l-2.5,-1.2"), 151, lw * 1.1, col, a);
      ctx.save(); ctx.translate(sw, 0);
      var cr = new Path2D(), r = rnd(152);
      cr.moveTo(-6, -47);
      for (var cx = -6; cx <= 88; cx += 6) cr.lineTo(cx + 3, -52.5 - r() * 3 + (cx < 6 || cx > 76 ? 2 : 0));
      cr.lineTo(92, -47.5); cr.bezierCurveTo(66, -45.5, 18, -45.5, -6, -47); cr.closePath();
      pencil(cr, 153, lw * .9, "rgb(108,128,88)", a, "rgb(140,164,110)");
      var lf = new Path2D(); r = rnd(154);
      for (var lx = -2; lx < 86; lx += 4 + r() * 4) { var ly = -47.2 + r() * 1.2; lf.moveTo(lx, ly); lf.lineTo(lx + 1.5, ly + 1.4); }
      pencil(lf, 155, lw * .5, "rgb(108,128,88)", a * .7);
      ctx.restore(); ctx.restore();
      /* палка прислонена к стволу */
      pencil(new Path2D("M71,0 L65.2,-22"), 156, lw * .8, col, a);
      /* плетёная циновка: прямоугольник, скошенный в перспективе */
      ctx.save(); ctx.transform(1, 0, -.55, 1, 1.1, 0);
      var mat = new Path2D("M-8,2 L52,2 L52,-3.6 L-8,-3.6 Z");
      ctx.globalAlpha = a * .75; ctx.fillStyle = WEAVE.straw; ctx.fill(mat); ctx.globalAlpha = 1;
      ctx.save(); ctx.clip(mat);
      var tick = new Path2D();
      for (var tx = -8; tx < 52; tx += 1.1) { tick.moveTo(tx, 2); tick.lineTo(tx, -3.6); }
      pencil(tick, 157, lw * .25, WEAVE.dark, a * .25);
      var dk = new Path2D("M-8,1.25 L52,1.25 M-8,-2.85 L52,-2.85"), rd = new Path2D("M-8,.65 L52,.65 M-8,-2.25 L52,-2.25");
      var zz = new Path2D(); zz.moveTo(-8, -.1);
      for (var zx = -8, up = 1; zx <= 52; zx += 1.5, up = 1 - up) zz.lineTo(zx + 1.5, up ? -1.5 : -.1);
      var dm = new Path2D();
      for (var mx = -5; mx < 52; mx += 6) { dm.moveTo(mx, -.8 - .75); dm.lineTo(mx + 1.2, -.8); dm.lineTo(mx, -.8 + .75); dm.lineTo(mx - 1.2, -.8); dm.closePath(); }
      pencil(dk, 158, lw * .55, WEAVE.dark, a * .9);
      pencil(rd, 159, lw * .5, WEAVE.red, a * .9);
      pencil(zz, 160, lw * .5, WEAVE.red, a * .9);
      ctx.globalAlpha = a * .8; ctx.fillStyle = WEAVE.dark; ctx.fill(dm); ctx.globalAlpha = 1;
      ctx.restore();
      pencil(mat, 161, lw * .7, col, a * .8);
      var fr = new Path2D();
      for (var fy = -3.2; fy <= 1.8; fy += .9) { fr.moveTo(-8, fy); fr.lineTo(-9.6, fy + .3); fr.moveTo(52, fy); fr.lineTo(53.6, fy + .3); }
      pencil(fr, 162, lw * .4, col, a * .7);
      ctx.restore();
      /* barkin: основание, ножка, выгнутая опора с резной насечкой */
      ctx.save(); ctx.translate(.5, -.6); ctx.scale(1.35, 1.35);
      pencil(new Path2D("M-3.2,0 L3.2,0 L2.4,-1 L-2.4,-1 Z M-.9,-1 C-.6,-2 -.6,-2.6 -.8,-3.2 M.9,-1 C.6,-2 .6,-2.6 .8,-3.2 M-3.9,-4.6 C-2,-3 2,-3 3.9,-4.6 L3.6,-3.6 C2,-2.4 -2,-2.4 -3.6,-3.6 Z"), 163, lw / 1.35, col, a, "rgb(150,106,62)");
      pencil(new Path2D("M-1.6,-.5 L-1.2,-.5 M-.2,-.5 L.2,-.5 M1.2,-.5 L1.6,-.5"), 164, lw * .5 / 1.35, col, a * .8);
      ctx.restore();
      /* спящий: лежит на боку, голова на barkin, рука на бедре; грудь поднимается */
      var br = REDUCE ? 0 : Math.sin(T * 1.3) * .35;
      var hd = new Path2D(); hd.arc(1.6, -10.2, 3, 0, 7);
      pencil(hd, 165, lw, col, a);
      pencil(new Path2D("M-1.2,-11.5 C-.5,-14 3.5,-14.2 4.6,-11.4"), 166, lw * .7, col, a * .7);
      pencil(new Path2D("M5,-" + (11.4 + br) + " C10,-" + (12.4 + br) + " 16,-" + (11.6 + br * .6) + " 21,-10.4 C24.5,-9.6 25.5,-6.4 24.5,-3.4 L6.5,-3.2 C4.8,-4.4 4,-9 5,-" + (11.4 + br) + " Z"), 167, lw, col, a, fill);
      pencil(new Path2D("M20.5,-10.4 C25,-10.6 30,-10.8 33.5,-9.4 L34,-3.4 L22.5,-3.2 Z"), 168, lw * .9, col, a, "rgb(232,224,206)");
      pencil(new Path2D("M33.6,-8.2 C36,-6.5 38,-4.5 40,-3.4 l1.6,-1.2 M33.8,-4.6 C36.4,-3.6 38.4,-3 40.6,-2.6 l1.7,-.5 M7.5,-" + (10.8 + br) + " C11,-" + (12.6 + br) + " 15,-12 18.5,-10.6 L23,-9.6"), 169, lw * .9, col, a);
      /* плетёный сосуд для молока dhiil — с полосами того же плетения */
      ctx.save(); ctx.translate(-24, 11);
      pencil(P.milkPot, 170, lw, col, a, WEAVE.straw);
      pencil(new Path2D("M4.8,-19 L11.2,-19 M4.4,-13.5 L11.6,-13.5"), 171, lw * .55, WEAVE.red, a * .9);
      ctx.restore();
    });
  }

  /* сумерки: тёплый свет у горизонта и вечерняя звезда */
  function drawDusk(reveal) {
    var g = ctx.createLinearGradient(0, 0, 0, horizon + 6);
    g.addColorStop(0, "rgba(150,140,170,0)"); g.addColorStop(.6, "rgba(226,170,120," + (.08 * reveal) + ")"); g.addColorStop(1, "rgba(232,160,100," + (.22 * reveal) + ")");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, horizon + 6);
    var sx = vpX - W * .22, sy = horizon - H * .2, st = new Path2D();
    st.moveTo(sx - 2.2, sy); st.lineTo(sx + 2.2, sy); st.moveTo(sx, sy - 2.2); st.lineTo(sx, sy + 2.2);
    pencil(st, 85, .7, "rgb(170,150,120)", .7 * reveal);
  }

  /* ночное небо: лёгкие сумерки, месяц и мерцающие звёзды */
  function drawNight(time, reveal) {
    var g = ctx.createLinearGradient(0, 0, 0, horizon + 8);
    g.addColorStop(0, "rgba(120,130,160,0)"); g.addColorStop(1, "rgba(120,130,160," + (.14 * reveal) + ")");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, horizon + 8);
    var mx = vpX - W * .08, my = horizon - H * .2, mr = H * .045, m = new Path2D();
    m.arc(mx, my, mr, -Math.PI * .62, Math.PI * .62, true);
    m.arc(mx + mr * .45, my, mr * .82, Math.PI * .58, -Math.PI * .58, false); m.closePath();
    pencil(m, 81, .8, "rgb(176,166,130)", .7 * reveal, "rgb(240,226,170)");
    var stars = new Path2D(), r = rnd(83);
    for (var k = 0; k < 14; k++) {
      var sx = r() * W, sy = r() * (horizon - 12) + 4, tw = REDUCE ? 1 : .5 + .5 * Math.sin(time * (1 + r()) + k);
      if (tw < .35) continue;
      stars.moveTo(sx - 1.6, sy); stars.lineTo(sx + 1.6, sy); stars.moveTo(sx, sy - 1.6); stars.lineTo(sx, sy + 1.6);
    }
    pencil(stars, 84, .6, "rgb(150,150,170)", .6 * reveal);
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
    if (STILL && STILL.z > z + .3) {
      var sq = proj(STILL.X, 0, STILL.z), su = sq.s * U * STILL.k, se = STILL_EXT[SCENES[SCENE].still];
      var j0 = Math.max(0, Math.floor((sq.x + se[0] * su - 6 + 20) / 7)), j1 = Math.min(n, Math.ceil((sq.x + se[1] * su + 6 + 20) / 7));
      for (i = j0; i <= j1; i++) floor[i] = Math.max(floor[i], sq.y + 1.5);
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
