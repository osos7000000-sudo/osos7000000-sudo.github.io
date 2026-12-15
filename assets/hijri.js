(function () {
  "use strict";
  var gd = document.getElementById("hG");
  if (!gd) return;
  var AR_M = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
  var EN_M = ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Akhira", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhul Qada", "Dhul Hijja"];
  var ar = (document.documentElement.lang || "ar").slice(0, 2) !== "en";
  var fmt = null;
  try {
    fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC" });
  } catch (e) { fmt = null; }
  function hijriOf(d) {
    if (!fmt) return null;
    var p = fmt.formatToParts(d), o = {};
    p.forEach(function (x) { if (x.type !== "literal") o[x.type] = x.value; });
    return { y: parseInt(o.year, 10), m: parseInt(o.month, 10), d: parseInt(o.day, 10) };
  }
  function gregOf(hy, hm, hd) {
    var est = Date.UTC(622, 6, 19) + (hy - 1) * 354.367 * 86400000;
    for (var i = -420; i <= 420; i++) {
      var d = new Date(est + i * 86400000), h = hijriOf(d);
      if (h && h.y === hy && h.m === hm && h.d === hd) return d;
    }
    return null;
  }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function show() {
    var v = gd.value;
    if (!v) { document.getElementById("hOut").textContent = "—"; return; }
    var parts = v.split("-").map(Number);
    var d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    var h = hijriOf(d);
    var el = document.getElementById("hOut");
    if (!h) { el.textContent = ar ? "المتصفح ده مش بيدعم التحويل." : "This browser cannot convert."; return; }
    var m = ar ? AR_M[h.m - 1] : EN_M[h.m - 1];
    el.textContent = h.d + " " + m + " " + h.y + (ar ? " هـ" : " AH");
  }
  var hd = document.getElementById("hD"), hm = document.getElementById("hM"), hy = document.getElementById("hY");
  var go = document.getElementById("hGo");
  if (go) go.addEventListener("click", function () {
    var y = parseInt(hy.value, 10), m = parseInt(hm.value, 10), d = parseInt(hd.value, 10);
    var el = document.getElementById("hGOut");
    if (!y || !m || !d) { el.textContent = "—"; return; }
    var g = gregOf(y, m, d);
    el.textContent = g ? iso(g) : (ar ? "التاريخ ده مش موجود في التقويم." : "That date does not exist in the calendar.");
  });
  gd.addEventListener("change", show);
  show();
  var a = document.getElementById("dAgeA"), b = document.getElementById("dAgeB"), ageOut = document.getElementById("dAgeOut");
  if (a && b) {
    var calcAge = function () {
      if (!a.value || !b.value) { ageOut.textContent = "—"; return; }
      var d1 = new Date(a.value), d2 = new Date(b.value);
      if (d1 > d2) { var t = d1; d1 = d2; d2 = t; }
      var days = Math.round((d2 - d1) / 86400000);
      var y = d2.getFullYear() - d1.getFullYear();
      var m = d2.getMonth() - d1.getMonth();
      var d = d2.getDate() - d1.getDate();
      if (d < 0) { m--; d += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate(); }
      if (m < 0) { y--; m += 12; }
      ageOut.textContent = days + (ar ? " يوم" : " days") + " — " + y + (ar ? " سنة " : " y ") + m + (ar ? " شهر " : " m ") + d + (ar ? " يوم" : " d");
    };
    a.addEventListener("change", calcAge); b.addEventListener("change", calcAge); calcAge();
  }
})();
