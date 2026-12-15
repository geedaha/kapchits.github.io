/* Показ случайной пословицы на главной странице.
 *
 * Данные (константа PROVERBS) Hugo генерирует из site/data/proverbs.json и
 * подключает перед этим файлом. Правится файл данных, не этот и не тот.
 */
(function () {
  if (typeof PROVERBS === "undefined" || !PROVERBS.length) return;

  var slot = document.getElementById("proverb-somali");
  if (!slot) return;                     // на этой странице блока нет

  var p = PROVERBS[Math.floor(Math.random() * PROVERBS.length)];
  var put = function (id, text) {
    var el = document.getElementById(id);
    if (!el) return;
    // Русская строка есть не у всех: пустую прячем, а не показываем кавычки ни с чем
    if (!text) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = '“' + text + '”';
  };
  // Пояснение автора — не цитата, поэтому без кавычек (правка автора 12.09.2026)
  var putPlain = function (id, text) {
    var el = document.getElementById(id);
    if (!el) return;
    if (!text) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = text;
  };
  put("proverb-somali", p.somali);
  put("proverb-english", p.english);
  put("proverb-russian", p.russian);
  putPlain("proverb-note", p.note);
  putPlain("proverb-note-ru", p.note_ru);
})();

/* Сказка вместо пословицы: примерно при каждом четвёртом открытии главной.
 * Показывается только начало, как анекдот без концовки: конец — по ссылке.
 * Данные (константа TALES) Hugo собирает со страницы сказок этого же языка. */
(function () {
  if (typeof TALES === "undefined" || !TALES.length) return;
  var box = document.getElementById("tale-block"), prov = document.getElementById("proverb-block");
  if (!box || !prov) return;
  // ?tale=t17 показывает нужную сказку: для проверки и для ссылок
  var want = (location.search.match(/[?&]tale=(t\d+)/) || [])[1];
  if (!want && Math.random() >= 0.25) return;
  var t = TALES.filter(function (x) { return x.id === want; })[0] ||
          TALES[Math.floor(Math.random() * TALES.length)];

  var LIMIT = 75;                        // слов, примерно восемь строк
  var words = function (s) { return s.split(/\s+/).length; };
  // Длинный абзац обрываем по концу предложения
  var bySentence = function (s, max) {
    var out = "", parts = s.match(/[^.!?…]+[.!?…]+[’”»"']*\s*|[^.!?…]+$/g) || [s];
    for (var i = 0; i < parts.length && (!out || words(out + parts[i]) <= max); i++) out += parts[i];
    return out.trim();
  };
  // Конец не показываем никогда: последний абзац, а в длинных диалогах — два
  var total = t.text.reduce(function (k, s) { return k + words(s); }, 0);
  var last = t.text.length - (t.text.length >= 8 ? 2 : 1), shown = [], n = 0;
  if (last < 1) shown.push(bySentence(t.text[0], Math.min(LIMIT, total * 0.6)));
  for (var i = 0; i < last; i++) {
    n += words(t.text[i]);
    if (n > LIMIT) { if (!i) shown.push(bySentence(t.text[0], Math.min(LIMIT, total * 0.6))); break; }
    shown.push(t.text[i]);
  }

  document.getElementById("tale-title").textContent = t.title;
  var out = document.getElementById("tale-text");
  shown.forEach(function (s, k) {
    var p = document.createElement("p");
    p.textContent = k === shown.length - 1 && !/…$/.test(s) ? s + " …" : s;
    out.appendChild(p);
  });
  var a = document.getElementById("tale-link");
  a.href = a.getAttribute("href") + "#" + t.id;
  prov.hidden = true; box.hidden = false;
})();
