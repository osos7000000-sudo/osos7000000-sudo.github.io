/* one-time cleanup: /?resetsw=1 unregisters service workers and clears caches */
(function () {
  if (location.search.indexOf('resetsw=1') === -1) return;
  var done = function () {
    var u = location.pathname;
    location.replace(u + '?clean=1');
  };
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(function (rs) {
        Promise.all(rs.map(function (r) { return r.unregister(); })).then(function () {
          if (window.caches && caches.keys) {
            caches.keys().then(function (ks) {
              Promise.all(ks.map(function (k) { return caches.delete(k); })).then(done, done);
            }, done);
          } else { done(); }
        }, done);
      }, done);
    } else { done(); }
  } catch (e) { done(); }
})();
/* Osama Gamal — site behaviour. No dependencies, no external requests. */
(function () {
  "use strict";

  /* ---------- mobile nav ---------- */
  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- year ---------- */
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- assistant ---------- */
  var log = document.getElementById("chatLog");
  var form = document.getElementById("chatForm");
  var input = document.getElementById("chatInput");
  if (!log || !form || !input) return;

  // /api is the Pages Function in functions/api.js. If it fails or the daily AI quota is used up,
  // every question falls back to the built-in answers below.
  var AI_ENDPOINT = "/api";

  var KB = [
    [/^(اهلا|أهلا|هاي|hi|hello|السلام|سلام)/i,
      "أهلاً! أنا مساعد أسامة. اسألني عن القنوات، أو عن المقالات، أو إزاي تتواصل معاه."],
    [/يوم|النهاردة|اليوم|daily|آية اليوم|حديث اليوم/i,
      "صفحة «آية وحديث اليوم» بتتجدد كل يوم: آية قرآنية وحديث صحيح بمصدره ورقمه ورابطه. هتلاقيها على /islam/daily/ وفي أعلى القسم الإسلامي."],
    [/قرآن|قران|quran|مصحف|سورة|ايه|آية/i,
      "القرآن كامل على الموقع مع بحث بالعربي والإنجليزي: /quran/. وفي صفحة «آية وحديث اليوم» /islam/daily/ بتتجدد يوميًا."],
    [/أذكار|اذكار|أدعية|ادعية|دعاء|حصن المسلم|adhkar/i,
      "قسم الأذكار والأدعية منقول من «حصن المسلم» بمصدره: /islam/adhkar/ و/islam/duas/."],
    [/حديث|أحاديث|احاديث|hadith|صحيح|بخاري|مسلم/i,
      "قسم الأحاديث فيه مختارات من الصحيحين بالمصدر والرقم ورابط sunnah.com: /islam/hadith/. وكل يوم حديث جديد في /islam/daily/."],
    [/أخلاق|اخلاق|أركان|اركان|شهادة|صوم|حج|نابلسي|تفسير|حلم|أحلام|احلام|رؤيا|منام|dream/i,
      "القسم الإسلامي فيه صفحات عن الأخلاق وأركان الإسلام، وقسم تفسير الأحلام من كتاب النابلسي: /dreams/. المحتوى للاطلاع ومش فتوى."],
    [/أدوات|ادوات|tool|زكاة|زكاه|سبحة|تسبيح|مواقيت|قبلة|صلاة|وحدات|محول|هجري|تاريخ|صورة|صور|نص|حاسبة/i,
      "الأدوات كلها مجانية وبتشتغل على جهازك حتى بدون نت: مواقيت الصلاة والقبلة، حاسبة الزكاة، السبحة، محول الوحدات، أدوات النص، تصغير الصور، ومحول التاريخ الهجري: /tools/."],
    [/هجري|hijri/i,
      "محول التاريخ الهجري بيحوّل ميلادي لهجري والعكس، وبيحسب عمرك أو الفرق بين تاريخين: /tools/hijri/."],
    [/احفظ|حفظ|محفوظات|bookmark|saved/i,
      "أي صفحة فيها زرار «احفظ الصفحة» تحت العنوان. المحفوظات بتتخزن على جهازك بس وبتلاقيها في /saved/."],
    [/ليلي|نهاري|داكن|فاتح|ثيم|dark|light|وضع/i,
      "في زرار وضع ليلي/نهاري فوق في الهيدر جنب زرار اللغة، واختيارك بيتفضل محفوظ على جهازك."],
    [/نت|انترنت|أوفلاين|اوفلاين|offline/i,
      "معظم الموقع بيشتغل بدون إنترنت بعد أول زيارة، والأدوات بتنفذ كلها على جهازك: مفيش بيانات بتتبعت لأي سيرفر."],
    [/ذكاء|اصطناعي|\bAI\b|مولّد|مولد|صوت|voice/i,
      "الصوت والصور في بعض الفيديوهات مولّدة بالذكاء الاصطناعي، وده مكتوب بوضوح في وصف الفيديو. الفكرة والسكربت والمراجعة من أسامة."],
    [/مصدر|مصادر|source|دراس|مراجع|بحث|دليل/i,
      "كل فيديو في «يستاهل؟» مصادره مكتوبة في الوصف، وكل مقالة على الموقع فيها قسم مصادر بالروابط. لو مفيش مصدر، المعلومة مش بتتقال."],
    [/كولاجين|collagen|بشرة|مكمل/i,
      "فيديو الكولاجين اتبنى على مراجعة 23 تجربة على 1474 شخص. أهم حاجة: أقوى الأدلة جاية من تجارب ممولة من شركات بتصنع الكولاجين، والتجارب المستقلة ما أظهرتش نفس التأثير. التفاصيل والمصادر في المقالة، وده محتوى عام مش نصيحة طبية."],
    [/رعب|horror|static|ثيرتينث|13|floor|قصة|قصص|خيال/i,
      "Thirteenth Static قناة رعب خيالي بالإنجليزي، قصص من تأليف أسامة بأجواء مظلمة وصوت هادي. الحلقة الأولى The Night Shift Had 13 Floors، وهي قصة خيالية بالكامل."],
    [/قناة|قنوات|قناتين|channel|يوتيوب|youtube/i,
      "عند أسامة قناتين على يوتيوب:\n• «يستاهل؟» بالعربي: بيراجع منتج أو ترند من الدراسات المنشورة، والمصادر في وصف كل فيديو.\n• Thirteenth Static بالإنجليزي: قصص رعب خيالية.\nالروابط في قسم القنوات فوق."],
    [/مقال|مقالات|article|مدونة|قراية|أقرا/i,
      "في الموقع 3 مقالات: الكولاجين هل يستاهل فلوسه، الربح من أكتر من قناة يوتيوب، وليه عملت قناة رعب خيالي بالإنجليزي. كلهم في قسم المقالات."],
    [/تواصل|contact|ايميل|email|رسال|تعاون|اعلان|sponsor/i,
      "أسرع طريقة للتواصل: تعليق على أي فيديو في القناتين، أو رسالة على يوتيوب. الإيميل بيتضاف هنا لما أسامة يقرر ينشره."],
    [/مين|who|أسامة|اسامة|osama|سيرة|عن نفس/i,
      "أسامة جمال صانع محتوى من أسيوط، مصر. بيعمل فيديوهات عربية بتراجع منتجات وترندات من الدراسات، وقصص رعب خيالية بالإنجليزي."],
    [/شكرا|تسلم|thanks/i, "العفو! لو حابب تعرف أكتر، جرّب تسأل عن القنوات أو المقالات."]
  ];

  var FALLBACK = "مش لاقي إجابة للسؤال ده عندي. جرّب تسأل عن القنوات أو المقالات أو التواصل، أو سيب سؤالك في تعليق على يوتيوب.";

  function el(text, cls) {
    var d = document.createElement("div");
    d.className = "msg " + cls;
    d.textContent = text;
    return d;
  }

  function scroll() { log.scrollTop = log.scrollHeight; }

  function builtin(q) {
    for (var i = 0; i < KB.length; i++) if (KB[i][0].test(q)) return KB[i][1];
    return FALLBACK;
  }

  function remote(q) {
    return fetch(AI_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ q: q })
    }).then(function (r) {
      if (!r.ok) throw new Error("bad status");
      return r.json();
    }).then(function (j) {
      if (!j || typeof j.answer !== "string" || !j.answer.trim()) throw new Error("empty");
      return j.answer;
    });
  }

  var busy = false;
  function ask(q) {
    q = (q || "").trim();
    if (!q || busy) return;
    busy = true;
    log.appendChild(el(q, "msg--user"));
    var typing = el("بيكتب…", "msg--bot msg--typing");
    log.appendChild(typing);
    scroll();

    var done = function (text) {
      if (typing.parentNode) log.removeChild(typing);
      log.appendChild(el(text, "msg--bot"));
      scroll();
      busy = false;
    };

    if (AI_ENDPOINT) {
      remote(q).then(done, function () { done(builtin(q)); });
    } else {
      setTimeout(function () { done(builtin(q)); }, 260);
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value;
    input.value = "";
    ask(q);
  });

  var chips = document.querySelectorAll(".chips button");
  for (var i = 0; i < chips.length; i++) {
    chips[i].addEventListener("click", function () { ask(this.textContent); });
  }
})();


/* ============ theme toggle + saved pages (localStorage, no account) ============ */
(function () {
  "use strict";
  var ar = document.documentElement.lang === "ar";

  var themeBtn = document.getElementById("themeToggle");
  function paintTheme() {
    if (!themeBtn) return;
    var u = themeBtn.querySelector("use");
    var light = document.documentElement.getAttribute("data-theme") === "light";
    if (u) u.setAttribute("href", "/assets/icons.svg?v=20261129h#" + (light ? "i-sun" : "i-moon"));
    themeBtn.setAttribute("aria-pressed", light ? "true" : "false");
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("og-theme", next); } catch (e) {}
      paintTheme();
    });
    paintTheme();
  }

  var KEY = "og-saved";
  var marks;
  try { marks = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { marks = []; }
  if (!Array.isArray(marks)) marks = [];
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(marks.slice(0, 200))); } catch (e) {} }

  var h1 = document.querySelector("main h1");
  if (h1 && !document.getElementById("savedList")) {
    var url = location.pathname;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "save-btn";
    function idx() { for (var i = 0; i < marks.length; i++) if (marks[i].u === url) return i; return -1; }
    function paintSave() {
      var on = idx() > -1;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.innerHTML = '<svg class="ico" aria-hidden="true" focusable="false"><use href="/assets/icons.svg?v=20261129h#' +
        (on ? "i-bookmark-fill" : "i-bookmark") + '"></use></svg>' +
        (on ? (ar ? "محفوظة" : "Saved") : (ar ? "احفظ الصفحة" : "Save page"));
    }
    btn.addEventListener("click", function () {
      var i = idx();
      if (i > -1) { marks.splice(i, 1); }
      else {
        var t = document.title.replace(/\s*[—|\-]\s*(أسامة جمال|Osama Gamal)\s*$/, "");
        marks.unshift({ u: url, t: t, ts: Date.now() });
      }
      persist();
      paintSave();
    });
    paintSave();
    h1.insertAdjacentElement("afterend", btn);
  }
})();
