(function () {
  "use strict";
  var ayahBox = document.getElementById("dAyah");
  if (!ayahBox) return;
  var hadithBox = document.getElementById("dHadith");
  var dateLine = document.getElementById("dDate");
  var ar = (document.documentElement.lang || "ar").slice(0, 2) !== "en";
  var AR_M = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  var AR_D = ["الاتنين", "الثلاثا", "الأربعا", "الخميس", "الجمعة", "السبت", "الأحد"];
  var EN_M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var EN_D = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  var T = ar ? { v: "آية اليوم", h: "حديث اليوم", surah: "سورة ", verse: " — الآية ",
                 more: "اقرأها في صفحة السورة", base: "/quran/", dash: " — حديث " }
            : { v: "Today's verse", h: "Today's hadith", surah: "Surah ", verse: ", verse ",
                 more: "Read it in the surah page", base: "/en/quran/", dash: ", hadith " };
  var data = null, off = 0;

  function digits(n) { return ar ? String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); }) : String(n); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ordinal(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) + 719163; }
  function pick(list, n) { return list[((n % list.length) + list.length) % list.length]; }

  function label(d) {
    if (ar) return AR_D[(d.getDay() + 6) % 7] + " " + digits(d.getDate()) + " " + AR_M[d.getMonth()] + " " + digits(d.getFullYear());
    return EN_D[(d.getDay() + 6) % 7] + ", " + d.getDate() + " " + EN_M[d.getMonth()] + " " + d.getFullYear();
  }

  function draw() {
    if (!data) return;
    var d = new Date();
    d.setDate(d.getDate() + off);
    var n = ordinal(d);
    var a = pick(data.ayat, n), h = pick(data.hadith, n);
    if (dateLine) dateLine.textContent = label(d);
    var href = T.base + a.s + "/#a" + a.a;
    ayahBox.innerHTML =
      '<p class="daily__label">' + esc(T.v) + "</p>" +
      '<p class="daily__ar" lang="ar" dir="rtl">' + esc(a.ar) + "</p>" +
      '<p class="daily__en" lang="en" dir="ltr">' + esc(a.en) + "</p>" +
      '<p class="daily__src">' + esc(T.surah + (ar ? a.sn_ar : a.sn_en) + T.verse + digits(a.a)) +
      ' · <a href="' + href + '">' + esc(T.more) + "</a></p>";
    if (hadithBox) {
      var book = ar ? h.book_ar : h.book_en;
      var ref = (ar ? h.coll_ar : h.coll_en) + (book ? " — " + book : "") + T.dash + digits(h.no);
      hadithBox.innerHTML =
        '<p class="daily__label">' + esc(T.h) + "</p>" +
        '<p class="daily__ar" lang="ar" dir="rtl">' + esc(h.ar) + "</p>" +
        '<p class="daily__en" lang="en" dir="ltr">' + esc(h.en) + "</p>" +
        '<p class="daily__src">' + esc(ref) + ' · <a href="' + h.url + '" rel="nofollow noopener" target="_blank">' +
        esc(h.url.replace("https://", "")) + "</a></p>";
    }
  }

  function step(k) {
    if (!data) return;
    off += k;
    draw();
  }

  var p = document.getElementById("dPrev"), nx = document.getElementById("dNext");
  if (p) p.addEventListener("click", function () { step(-1); });
  if (nx) nx.addEventListener("click", function () { step(1); });

  fetch("/assets/daily.json").then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }).then(function (d) {
    if (!d || !d.ayat || !d.hadith || !d.ayat.length || !d.hadith.length) throw new Error("bad data");
    data = d;
    if (off !== 0) draw();
  }).catch(function (e) {
    if (window.console && console.warn) console.warn("daily:", e && e.message);
  });
})();
