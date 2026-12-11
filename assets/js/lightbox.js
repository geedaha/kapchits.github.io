/* Просмотр картинок поверх страницы (11.12.2026, по просьбе владельца: «не в новом окне,
 * а во всплывающем окне, с перелистыванием»).
 *
 * Берёт все ссылки страницы, которые ведут на файл картинки и сами содержат картинку
 * (фотографии, обложки книг, сканы), и открывает их по порядку в одном просмотре:
 * стрелки и клавиши ← →, свайп на телефоне, Esc, щелчок по фону и кнопка «Назад»
 * браузера закрывают. Пока грузится большой снимок, виден уже загруженный эскиз, слегка размытый.
 * Если у ссылки есть data-lb — в просмотре показывается этот файл (облегчённая копия фото
 * assets/photos/m/, до 1800 px), а сама ссылка по-прежнему ведёт на оригинал.
 * Ctrl/⌘/средняя кнопка — как раньше, открывают файл в новой вкладке.
 * Без сторонних библиотек; оформление — блок «Просмотр картинок» в main.css.
 */
(function () {
  "use strict";
  var IMG = /\.(jpe?g|png|gif|webp|avif)(\?.*)?$/i;
  var links = [].filter.call(document.querySelectorAll("a[href]"), function (a) {
    return IMG.test(a.getAttribute("href")) && a.querySelector("img");
  });
  if (!links.length) return;

  // Подписи кнопок для экранных дикторов; на сомалийских страницах — английские.
  var T = {
    ru: { close: "Закрыть", prev: "Предыдущая", next: "Следующая", dlg: "Просмотр изображения" },
    en: { close: "Close", prev: "Previous", next: "Next", dlg: "Image viewer" }
  }[(document.documentElement.lang || "").slice(0, 2) === "ru" ? "ru" : "en"];

  var items = links.map(function (a) {
    var img = a.querySelector("img");
    var fig = a.closest("figure");
    var cap = fig && fig.querySelector("figcaption");
    return {
      href: a.dataset.lb ? new URL(a.dataset.lb, location.href).href : a.href,
      thumb: img.currentSrc || img.src,
      caption: (cap ? cap.textContent : img.getAttribute("alt") || "").trim()
    };
  });

  var pushed = 0, box, stage, pic, capEl, countEl, prevBtn, nextBtn, closeBtn, cur = -1, lastFocus = null, loadToken = 0;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  }
  var ICON = function (d) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  };

  function build() {
    box = el("div", "lb");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", T.dlg);
    box.hidden = true;

    stage = el("div", "lb-stage");
    pic = el("img", "lb-img");
    pic.alt = "";
    stage.appendChild(pic);

    prevBtn = el("button", "lb-btn lb-prev", ICON("M15 5l-7 7 7 7"));
    nextBtn = el("button", "lb-btn lb-next", ICON("M9 5l7 7-7 7"));
    closeBtn = el("button", "lb-btn lb-close", ICON("M6 6l12 12M18 6L6 18"));
    prevBtn.type = nextBtn.type = closeBtn.type = "button";
    prevBtn.setAttribute("aria-label", T.prev);
    nextBtn.setAttribute("aria-label", T.next);
    closeBtn.setAttribute("aria-label", T.close);

    var foot = el("div", "lb-foot");
    countEl = el("div", "lb-count");
    capEl = el("div", "lb-cap");
    foot.appendChild(capEl);
    foot.appendChild(countEl);

    box.appendChild(stage);
    box.appendChild(prevBtn);
    box.appendChild(nextBtn);
    box.appendChild(closeBtn);
    box.appendChild(foot);
    document.body.appendChild(box);

    prevBtn.addEventListener("click", function (e) { e.stopPropagation(); go(-1); });
    nextBtn.addEventListener("click", function (e) { e.stopPropagation(); go(1); });
    closeBtn.addEventListener("click", function (e) { e.stopPropagation(); close(); });
    // Щелчок мимо снимка (по фону) закрывает; по самому снимку — листает вперёд.
    box.addEventListener("click", function (e) {
      if (e.target === pic) { if (items.length > 1) go(1); return; }
      if (e.target === box || e.target === stage) close();
    });

    // Свайп: влево/вправо — листать, вниз — закрыть.
    var x0 = null, y0 = null;
    box.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { x0 = null; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.3) close();
    }, { passive: true });
  }

  // Размер снимка задаём сами: эскиз растягиваем до итогового размера (без скачка, когда
  // догрузится большой файл), а маленькие картинки (обложки) увеличиваем не больше чем в 1,6 раза.
  var nat = null, same = false;                    // натуральный размер большого файла, когда известен
  function fit() {
    if (!pic.naturalWidth) return;
    var cs = getComputedStyle(stage);
    var W = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var H = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var w = nat ? nat[0] : pic.naturalWidth, h = nat ? nat[1] : pic.naturalHeight;
    var k = Math.min(W / w, H / h, nat || same ? 1.6 : Infinity);
    pic.style.width = Math.round(w * k) + "px";
    pic.style.height = Math.round(h * k) + "px";
  }
  window.addEventListener("resize", function () { if (box && !box.hidden) fit(); });

  function preload(i) {
    if (i < 0 || i >= items.length) return;
    var im = new Image();
    im.src = items[i].href;
  }

  function show(i) {
    cur = (i + items.length) % items.length;
    var it = items[cur], token = ++loadToken;
    box.classList.add("lb-loading");
    pic.classList.remove("lb-in");
    nat = null;
    same = it.href === it.thumb;                  // обложки: эскиз и есть сам файл
    pic.onload = fit;
    pic.src = it.thumb;                           // эскиз уже в кэше — показываем сразу
    if (pic.complete) fit();
    pic.alt = it.caption;
    capEl.textContent = it.caption;
    capEl.hidden = !it.caption;
    countEl.textContent = items.length > 1 ? (cur + 1) + " / " + items.length : "";
    var full = new Image();
    full.onload = function () {
      if (token !== loadToken) return;
      nat = [full.naturalWidth, full.naturalHeight];
      pic.src = it.href;
      fit();
      box.classList.remove("lb-loading");
    };
    full.onerror = function () { if (token === loadToken) box.classList.remove("lb-loading"); };
    full.src = it.href;
    // Плавное появление: класс снимаем и ставим на следующем кадре.
    requestAnimationFrame(function () { pic.classList.add("lb-in"); });
    preload(cur + 1); preload(cur - 1);
  }

  function go(d) { if (items.length > 1) show(cur + d); }

  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    else if (e.key === "Tab") {                    // фокус не уходит из окна просмотра
      var f = [prevBtn, nextBtn, closeBtn].filter(function (b) { return !b.hidden; });
      var k = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }

  function open(i) {
    if (!box) build();
    lastFocus = document.activeElement;
    prevBtn.hidden = nextBtn.hidden = items.length < 2;
    box.hidden = false;
    document.documentElement.classList.add("lb-lock");
    requestAnimationFrame(function () { box.classList.add("lb-on"); });
    show(i);
    closeBtn.focus({ preventScroll: true });
    document.addEventListener("keydown", onKey);
    // Кнопка «Назад» браузера (и жест «назад» на телефоне) закрывает просмотр, а не уводит со страницы.
    // Метка своя на каждое открытие: после перезагрузки страницы в истории может остаться чужая.
    pushed = Date.now();
    try { history.pushState({ kapLightbox: pushed }, ""); } catch (e) {}
  }

  function hide() {
    if (!box || box.hidden) return;
    box.classList.remove("lb-on");
    document.removeEventListener("keydown", onKey);
    document.documentElement.classList.remove("lb-lock");
    box.hidden = true;
    pic.removeAttribute("src");
    loadToken++;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function close() {
    if (history.state && history.state.kapLightbox === pushed) history.back();  // hide() — в popstate
    else hide();
  }
  window.addEventListener("popstate", hide);

  links.forEach(function (a, i) {
    a.classList.add("lb-link");
    a.addEventListener("click", function (e) {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(i);
    });
  });
})();
