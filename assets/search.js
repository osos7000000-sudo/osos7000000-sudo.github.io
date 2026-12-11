/* Site search — client side over a small JSON index. No dependencies, no tracking. */
(function () {
  "use strict";
  var forms = document.querySelectorAll("[data-search-form]");
  var pageForm = document.querySelector("[data-search-page-form]");
  if (!forms.length && !pageForm) return;

  var root = (function () {
    var s = document.currentScript;
    if (s && s.src) return s.src.replace(/assets\/search\.js.*$/, "");
    return "/";
  })();
  var lang = (document.documentElement.lang || "ar").slice(0, 2) === "en" ? "en" : "ar";
  var T = lang === "en"
    ? { none: "No results for", hint: "Try a shorter word.", loading: "Searching…", go: "Open" }
    : { none: "مفيش نتائج لـ", hint: "جرّب كلمة أقصر.", loading: "بيدوّر…", go: "افتح" };

  var index = null, loading = false, waiters = [];
  function load(cb) {
    if (index) return cb(index);
    waiters.push(cb);
    if (loading) return;
    loading = true;
    fetch(root + "assets/search-" + lang + ".json", { credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (d) { index = Array.isArray(d) ? d : []; })
      .catch(function () { index = []; })
      .then(function () { var w = waiters.slice(); waiters = []; w.forEach(function (f) { f(index); }); });
  }

  function norm(s) {
    s = (s || "").toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g, "");
    s = s.replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
    return s.replace(/\s+/g, " ").trim();
  }

  function run(q, limit) {
    var nq = norm(q);
    if (!nq) return [];
    var terms = nq.split(" "), out = [];
    for (var i = 0; i < index.length; i++) {
      var it = index[i], hay = it.h || norm(it.t + " " + (it.d || "")), title = norm(it.t), score = 0, ok = true;
      for (var j = 0; j < terms.length; j++) {
        var t = terms[j], p = hay.indexOf(t);
        if (p < 0) { ok = false; break; }
        score += (title.indexOf(t) >= 0 ? 6 : 1) + (p < 60 ? 1 : 0);
      }
      if (ok) out.push({ it: it, s: score });
    }
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, limit || 8).map(function (x) { return x.it; });
  }

  function snippet(it) {
    var d = (it.d || "").replace(/\s+/g, " ").trim();
    return d.length > 130 ? d.slice(0, 130) + "…" : d;
  }

  /* ---- dropdown for header / menu forms ---- */
  var active = -1, current = [];

  function panelFor(form) {
    var wrap = form.closest(".nav__search");
    if (wrap) return wrap.querySelector(".nav__results");
    var box = form.nextElementSibling;
    if (!box || !box.classList || !box.classList.contains("nav__results")) {
      box = document.createElement("div");
      box.className = "nav__results nav__results--inline";
      box.setAttribute("role", "region");
      form.parentNode.insertBefore(box, form.nextSibling);
    }
    return box;
  }

  function closeAll() {
    var ps = document.querySelectorAll(".nav__results");
    for (var i = 0; i < ps.length; i++) { ps[i].hidden = true; ps[i].innerHTML = ""; }
    active = -1; current = [];
  }

  function paint(panel, items, q) {
    panel.innerHTML = "";
    if (!items.length) {
      var em = document.createElement("p");
      em.className = "search-empty";
      em.textContent = T.none + " «" + q + "». " + T.hint;
      panel.appendChild(em);
      panel.hidden = false;
      return;
    }
    var list = document.createElement("ul");
    list.className = "search-list";
    items.forEach(function (it, i) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = it.u;
      a.innerHTML = "";
      var b = document.createElement("b"); b.textContent = it.t;
      var sp = document.createElement("span"); sp.textContent = snippet(it);
      a.appendChild(b); a.appendChild(sp);
      a.addEventListener("mouseenter", function () { setActive(list, i); });
      li.appendChild(a);
      list.appendChild(li);
    });
    panel.appendChild(list);
    panel.hidden = false;
    active = -1; current = items;
  }

  function setActive(list, i) {
    var links = list.querySelectorAll("a");
    for (var k = 0; k < links.length; k++) links[k].classList.toggle("is-active", k === i);
    active = i;
  }

  function bind(form) {
    var input = form.querySelector("input[type=search]");
    if (!input) return;
    var panel = panelFor(form);

    function update() {
      var q = input.value.trim();
      if (q.length < 1) { panel.hidden = true; panel.innerHTML = ""; return; }
      load(function () { paint(panel, run(q, 8), q); });
    }

    input.addEventListener("focus", function () { if (input.value.trim()) update(); else load(function () {}); });
    input.addEventListener("input", update);
    input.addEventListener("keydown", function (e) {
      var links = panel.querySelectorAll("a");
      if (e.key === "Escape") { panel.hidden = true; input.blur(); }
      else if (e.key === "ArrowDown" && links.length) { e.preventDefault(); setActive(panel.querySelector(".search-list"), Math.min(active + 1, links.length - 1)); }
      else if (e.key === "ArrowUp" && links.length) { e.preventDefault(); setActive(panel.querySelector(".search-list"), Math.max(active - 1, 0)); }
      else if (e.key === "Enter" && active >= 0 && links[active]) { e.preventDefault(); window.location.href = links[active].href; }
    });
    document.addEventListener("click", function (e) {
      if (!form.contains(e.target) && !panel.contains(e.target)) panel.hidden = true;
    });
  }

  for (var i = 0; i < forms.length; i++) bind(forms[i]);

  /* ---- dedicated search page ---- */
  if (pageForm) {
    var pInput = pageForm.querySelector("input[type=search]");
    var pOut = document.querySelector("[data-search-results]");
    var params = new URLSearchParams(window.location.search);
    var q0 = params.get("q") || "";

    function pageRun(q) {
      if (!pOut) return;
      q = (q || "").trim();
      if (!q) { pOut.innerHTML = ""; return; }
      pOut.innerHTML = '<p class="search-count">' + T.loading + "</p>";
      load(function () {
        var items = run(q, 40);
        pOut.innerHTML = "";
        if (!items.length) {
          var em = document.createElement("p");
          em.className = "search-empty";
          em.textContent = T.none + " «" + q + "». " + T.hint;
          pOut.appendChild(em);
          return;
        }
        var count = document.createElement("p");
        count.className = "search-count";
        count.textContent = lang === "en" ? items.length + " results" : items.length + " نتيجة";
        pOut.appendChild(count);
        var list = document.createElement("ul");
        list.className = "search-page-list";
        items.forEach(function (it) {
          var li = document.createElement("li");
          var a = document.createElement("a");
          a.href = it.u;
          var b = document.createElement("b"); b.textContent = it.t;
          var sp = document.createElement("span"); sp.textContent = it.d || "";
          a.appendChild(b); a.appendChild(sp);
          li.appendChild(a); list.appendChild(li);
        });
        pOut.appendChild(list);
      });
    }

    pageForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = pInput.value.trim();
      var url = new URL(window.location.href);
      if (q) url.searchParams.set("q", q); else url.searchParams.delete("q");
      window.history.replaceState(null, "", url);
      pageRun(q);
    });
    if (q0) { pInput.value = q0; pageRun(q0); }
  }
})();
