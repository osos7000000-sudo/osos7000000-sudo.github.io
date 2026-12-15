(function () {
  "use strict";
  var form = document.getElementById("qForm");
  if (!form) return;
  var input = document.getElementById("qInput");
  var out = document.getElementById("qResults");
  var status = document.getElementById("qStatus");
  var ar = (document.documentElement.lang || "ar").slice(0, 2) !== "en";
  var T = ar ? {
    loading: "بجيب فهرس البحث…",
    slow: "الفهرس كبير شوية، وده بياخد لحظة على الشبكة البطيئة…",
    ready: "اكتب كلمة وابدأ البحث.",
    none: "مفيش آية فيها الكلمات دي.",
    found: function (n) { return "عدد الآيات: " + n; },
    more: function (n) { return "بعرض أول " + n + " نتيجة بس. قرّب البحث بكلمة زيادة."; },
    fail: "مش قادر أجيب فهرس البحث دلوقتي. اتأكد من الاتصال وجرّب تاني.",
    retry: "جرّب تاني",
    surah: "سورة ",
    verse: "الآية "
  } : {
    loading: "Loading the search index…",
    slow: "The index is a big file, so this can take a moment on a slow connection…",
    ready: "Type a word to start.",
    none: "No verse contains those words.",
    found: function (n) { return "Verses found: " + n; },
    more: function (n) { return "Showing the first " + n + " results. Add another word to narrow it down."; },
    fail: "Could not load the search index just now. Check your connection and try again.",
    retry: "Try again",
    surah: "Surah ",
    verse: "verse "
  };
  var index = null, names = null, loading = false, slowTimer = null, LIMIT = 50;

  function norm(s) {
    s = (s || "").toLowerCase();
    s = s.replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, "");
    var pairs = [["أ", "ا"], ["إ", "ا"], ["آ", "ا"], ["ٱ", "ا"], ["ى", "ي"], ["ة", "ه"], ["ؤ", "و"], ["ئ", "ي"]];
    for (var i = 0; i < pairs.length; i++) s = s.split(pairs[i][0]).join(pairs[i][1]);
    return s.replace(/\s+/g, " ").trim();
  }

  function label(sn, an) {
    var nm = (names && names[String(sn)]) || ["", ""];
    return T.surah + (ar ? nm[0] : nm[1]) + " — " + T.verse + an;
  }

  function render() {
    var q = norm(input.value);
    if (!q) { out.innerHTML = ""; status.textContent = T.ready; return; }
    if (!index) return;
    var words = q.split(" ").filter(Boolean);
    var hits = [], total = 0, i, w, ok, text;
    for (i = 0; i < index.length; i++) {
      text = index[i][2];
      ok = true;
      for (w = 0; w < words.length; w++) { if (text.indexOf(words[w]) === -1) { ok = false; break; } }
      if (!ok) continue;
      total++;
      if (hits.length < LIMIT) hits.push(index[i]);
    }
    if (!total) { out.innerHTML = ""; status.textContent = T.none; return; }
    status.textContent = T.found(total) + (total > LIMIT ? " — " + T.more(LIMIT) : "");
    var html = "";
    for (i = 0; i < hits.length; i++) {
      var sn = hits[i][0], an = hits[i][1];
      var href = (ar ? "/quran/" : "/en/quran/") + sn + "/#a" + an;
      html += '<a class="q-hit" href="' + href + '"><span class="q-hit__l">' + label(sn, an) +
              '</span><span class="q-hit__t">' + hits[i][2].slice(0, 160) + "</span></a>";
    }
    out.innerHTML = html;
  }

  function stopSlow() {
    if (slowTimer) { clearTimeout(slowTimer); slowTimer = null; }
  }

  function fail() {
    stopSlow();
    loading = false;
    status.textContent = T.fail;
    out.innerHTML = '<button class="btn" type="button" id="qRetry">' + T.retry + "</button>";
    var b = document.getElementById("qRetry");
    if (b) b.addEventListener("click", function () { load(); });
  }

  function getJSON(url) {
    var opts = {}, timer = null, ctrl = null;
    if (typeof AbortController === "function") {
      ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { ctrl.abort(); }, 25000);
    }
    function done() { if (timer) clearTimeout(timer); }
    return fetch(url, opts).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (d) { done(); return d; }, function (e) { done(); throw e; });
  }

  function load() {
    if (loading) return;
    if (index) { render(); return; }
    loading = true;
    out.innerHTML = "";
    status.textContent = T.loading;
    stopSlow();
    slowTimer = setTimeout(function () { if (loading) status.textContent = T.slow; }, 6000);
    var lang = ar ? "ar" : "en";
    getJSON("/quran/data/" + lang + "-index.json").then(function (d) {
      if (!Array.isArray(d) || !d.length || !Array.isArray(d[0])) throw new Error("unexpected index shape");
      index = d;
      loading = false;
      stopSlow();
      render();
      return getJSON("/quran/data/names.json").then(function (n) {
        if (n && typeof n === "object") { names = n; render(); }
      }, function () {});
    }).catch(function (e) {
      if (window.console && console.warn) console.warn("quran search:", e && e.message);
      fail();
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (index) { render(); } else { load(); }
  });
  input.addEventListener("input", function () { if (index) render(); });
  var initial = new URLSearchParams(location.search).get("q");
  if (initial) { input.value = initial; load(); } else { status.textContent = T.ready; }
})();
